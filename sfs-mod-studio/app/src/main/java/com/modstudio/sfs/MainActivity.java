package com.modstudio.sfs;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

/** Casca nativa: hospeda a interface web (assets/www) e expõe acesso a arquivos pelo seletor do sistema (SAF). */
public class MainActivity extends Activity {
    static final String GAME_PKG = "com.StefMorojna.SpaceflightSimulator";
    static final int REQ_TREE = 1, REQ_IMAGE = 2, REQ_IMPORT = 3, REQ_SAVE = 4;
    static final int MAX_READ = 24 * 1024 * 1024;

    private WebView web;
    private SharedPreferences prefs;
    private byte[] pendingSave;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("studio", MODE_PRIVATE);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "Android");
        web.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.onBack&&window.onBack())===true", v -> {
            if (!"true".equals(v)) finish();
        });
    }

    private void emit(String event, JSONObject payload) {
        final String js = "window.__native&&window.__native(" + JSONObject.quote(event) + "," + JSONObject.quote(payload.toString()) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    private static JSONObject obj(Object... kv) {
        JSONObject o = new JSONObject();
        try { for (int i = 0; i + 1 < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]); } catch (Exception ignored) { }
        return o;
    }

    private String displayName(Uri u) {
        try (Cursor c = getContentResolver().query(u, new String[]{"_display_name"}, null, null, null)) {
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Exception ignored) { }
        return u.getLastPathSegment();
    }

    private static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n, total = 0;
        while ((n = in.read(buf)) > 0) {
            total += n;
            if (total > MAX_READ) throw new Exception("Arquivo grande demais (limite 24 MB).");
            out.write(buf, 0, n);
        }
        return out.toByteArray();
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (res != RESULT_OK || data == null || data.getData() == null) {
            if (req == REQ_SAVE) { pendingSave = null; emit("saved", obj("ok", false, "msg", "Cancelado")); }
            return;
        }
        Uri uri = data.getData();
        try {
            if (req == REQ_TREE) {
                getContentResolver().takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                prefs.edit().putString("tree", uri.toString()).apply();
                emit("folder", obj("name", treeLabel(uri)));
            } else if (req == REQ_IMAGE) {
                byte[] bytes = readAll(getContentResolver().openInputStream(uri));
                String mime = getContentResolver().getType(uri);
                emit("image", obj("dataUrl", "data:" + (mime == null ? "image/png" : mime) + ";base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)));
            } else if (req == REQ_IMPORT) {
                byte[] bytes = readAll(getContentResolver().openInputStream(uri));
                emit("import", obj("name", displayName(uri), "b64", Base64.encodeToString(bytes, Base64.NO_WRAP)));
            } else if (req == REQ_SAVE) {
                try (OutputStream os = getContentResolver().openOutputStream(uri, "wt")) { os.write(pendingSave); }
                emit("saved", obj("ok", true, "msg", displayName(uri)));
                pendingSave = null;
            }
        } catch (Exception e) {
            emit("error", obj("msg", String.valueOf(e.getMessage())));
        }
    }

    private String treeLabel(Uri tree) {
        try { return Uri.decode(DocumentsContract.getTreeDocumentId(tree)); } catch (Exception e) { return tree.toString(); }
    }

    // ---- Funções de arquivo ----

    private byte[] buildZip(JSONObject pack) throws Exception {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        String root = pack.optString("root", "");
        try (ZipOutputStream zos = new ZipOutputStream(bos)) {
            JSONArray files = pack.getJSONArray("files");
            for (int i = 0; i < files.length(); i++) {
                JSONObject f = files.getJSONObject(i);
                String path = safePath(f.getString("path"));
                zos.putNextEntry(new ZipEntry(root.isEmpty() ? path : root + "/" + path));
                zos.write(bytesOf(f));
                zos.closeEntry();
            }
        }
        return bos.toByteArray();
    }

    private static byte[] bytesOf(JSONObject f) throws Exception {
        if (f.has("b64")) return Base64.decode(f.getString("b64"), Base64.DEFAULT);
        return f.optString("text", "").getBytes("UTF-8");
    }

    /** Impede "../" e caminhos absolutos vindos do conteúdo do projeto. */
    private static String safePath(String p) throws Exception {
        String q = p.replace('\\', '/');
        while (q.startsWith("/")) q = q.substring(1);
        for (String part : q.split("/")) if (part.equals("..") || part.isEmpty()) throw new Exception("Caminho inválido: " + p);
        return q;
    }

    private Uri findChild(Uri tree, String parentId, String name) {
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, parentId);
        try (Cursor c = getContentResolver().query(children, new String[]{DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            while (c != null && c.moveToNext()) {
                if (name.equals(c.getString(1))) return DocumentsContract.buildDocumentUriUsingTree(tree, c.getString(0));
            }
        } catch (Exception ignored) { }
        return null;
    }

    /** Resolve "A/B/C" dentro da árvore escolhida; null se algum trecho não existir. */
    private Uri resolve(Uri tree, String relPath) throws Exception {
        Uri cur = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
        if (relPath == null || relPath.isEmpty()) return cur;
        for (String part : safePath(relPath).split("/")) {
            cur = findChild(tree, DocumentsContract.getDocumentId(cur), part);
            if (cur == null) return null;
        }
        return cur;
    }

    private Uri ensureDir(Uri tree, Uri parent, String name) throws Exception {
        Uri found = findChild(tree, DocumentsContract.getDocumentId(parent), name);
        if (found != null) return found;
        Uri made = DocumentsContract.createDocument(getContentResolver(), parent, DocumentsContract.Document.MIME_TYPE_DIR, name);
        if (made == null) throw new Exception("Não foi possível criar a pasta '" + name + "'.");
        return made;
    }

    private static String mimeFor(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    private int writeToTree(JSONObject pack) throws Exception {
        String saved = prefs.getString("tree", null);
        if (saved == null) throw new Exception("Nenhuma pasta de destino escolhida.");
        Uri tree = Uri.parse(saved);
        ContentResolver cr = getContentResolver();
        Uri dir = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
        String root = pack.optString("root", "");
        if (!root.isEmpty()) dir = ensureDir(tree, dir, safePath(root));
        JSONArray files = pack.getJSONArray("files");
        int count = 0;
        for (int i = 0; i < files.length(); i++) {
            JSONObject f = files.getJSONObject(i);
            String[] parts = safePath(f.getString("path")).split("/");
            Uri parent = dir;
            for (int k = 0; k < parts.length - 1; k++) parent = ensureDir(tree, parent, parts[k]);
            String name = parts[parts.length - 1];
            Uri old = findChild(tree, DocumentsContract.getDocumentId(parent), name);
            if (old != null) DocumentsContract.deleteDocument(cr, old);
            Uri file = DocumentsContract.createDocument(cr, parent, mimeFor(name), name);
            if (file == null) throw new Exception("Falha ao criar '" + name + "'.");
            try (OutputStream os = cr.openOutputStream(file, "wt")) { os.write(bytesOf(f)); }
            count++;
        }
        return count;
    }

    private static String inspectZip(byte[] data) throws Exception {
        JSONArray entries = new JSONArray();
        try (ZipInputStream zis = new ZipInputStream(new java.io.ByteArrayInputStream(data))) {
            ZipEntry e;
            int guard = 0;
            while ((e = zis.getNextEntry()) != null && guard++ < 5000) {
                JSONObject o = new JSONObject();
                o.put("name", e.getName());
                byte[] content = readAll(zis);
                o.put("size", content.length);
                if (e.getName().toLowerCase().endsWith(".json") && content.length < 2 * 1024 * 1024) {
                    String txt = new String(content, "UTF-8").trim();
                    try {
                        if (txt.startsWith("{")) {
                            JSONObject j = new JSONObject(txt);
                            JSONArray keys = new JSONArray();
                            java.util.Iterator<String> it = j.keys();
                            while (it.hasNext()) { String k = it.next(); keys.put(k + ":" + j.get(k).getClass().getSimpleName()); }
                            o.put("keys", keys);
                        } else if (txt.startsWith("[")) o.put("array", new JSONArray(txt).length());
                    } catch (Exception ignored) { o.put("keys", "JSON inválido"); }
                }
                entries.put(o);
            }
        }
        return new JSONObject().put("entries", entries).toString();
    }

    class Bridge {
        @JavascriptInterface
        public String getInfo() {
            JSONObject o = obj("sdk", Build.VERSION.SDK_INT, "gamePackage", GAME_PKG);
            try {
                android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(GAME_PKG, 0);
                o.put("gameInstalled", true).put("gameVersion", pi.versionName);
            } catch (Exception e) { try { o.put("gameInstalled", false); } catch (Exception ignored) { } }
            try {
                String t = prefs.getString("tree", null);
                if (t != null) {
                    Uri tree = Uri.parse(t);
                    o.put("folder", treeLabel(tree));
                    // A pasta do jogo tem "Mods" e "Saving" (ou "Custom Translations")
                    boolean ok = (resolve(tree, "Saving") != null || resolve(tree, "Mods") != null) && resolve(tree, "Custom Translations") != null;
                    o.put("gameFolderOk", ok);
                }
            } catch (Exception ignored) { }
            return o.toString();
        }

        @JavascriptInterface
        public String readFile(String relPath) {
            try {
                String saved = prefs.getString("tree", null);
                if (saved == null) return obj("ok", false, "msg", "Nenhuma pasta escolhida").toString();
                Uri f = resolve(Uri.parse(saved), relPath);
                if (f == null) return obj("ok", false, "msg", "Arquivo não encontrado: " + relPath).toString();
                try (InputStream in = getContentResolver().openInputStream(f)) {
                    return obj("ok", true, "text", new String(readAll(in), "UTF-8")).toString();
                }
            } catch (Exception e) { return obj("ok", false, "msg", String.valueOf(e.getMessage())).toString(); }
        }

        @JavascriptInterface
        public String listDir(String relPath) {
            try {
                String saved = prefs.getString("tree", null);
                if (saved == null) return obj("ok", false, "msg", "Nenhuma pasta escolhida").toString();
                Uri tree = Uri.parse(saved);
                Uri d = resolve(tree, relPath);
                if (d == null) return obj("ok", false, "msg", "Pasta não encontrada: " + relPath).toString();
                Uri kids = DocumentsContract.buildChildDocumentsUriUsingTree(tree, DocumentsContract.getDocumentId(d));
                JSONArray items = new JSONArray();
                try (Cursor c = getContentResolver().query(kids, new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                        DocumentsContract.Document.COLUMN_MIME_TYPE, DocumentsContract.Document.COLUMN_SIZE, DocumentsContract.Document.COLUMN_LAST_MODIFIED}, null, null, null)) {
                    while (c != null && c.moveToNext()) {
                        JSONObject o = new JSONObject();
                        o.put("name", c.getString(0));
                        o.put("dir", DocumentsContract.Document.MIME_TYPE_DIR.equals(c.getString(1)));
                        o.put("size", c.isNull(2) ? -1 : c.getLong(2));
                        o.put("mtime", c.isNull(3) ? 0 : c.getLong(3));
                        items.put(o);
                    }
                }
                return obj("ok", true, "items", items).toString();
            } catch (Exception e) { return obj("ok", false, "msg", String.valueOf(e.getMessage())).toString(); }
        }

        @JavascriptInterface
        public void pickFolder() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                        | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
                startActivityForResult(i, REQ_TREE);
            });
        }

        @JavascriptInterface
        public void forgetFolder() { prefs.edit().remove("tree").apply(); }

        @JavascriptInterface
        public void exportToFolder(final String json) {
            new Thread(() -> {
                try {
                    int n = writeToTree(new JSONObject(json));
                    emit("exported", obj("ok", true, "count", n));
                } catch (Exception e) {
                    emit("exported", obj("ok", false, "msg", String.valueOf(e.getMessage())));
                }
            }).start();
        }

        @JavascriptInterface
        public void saveZip(final String json, final String fileName) {
            try {
                pendingSave = buildZip(new JSONObject(json));
                runOnUiThread(() -> {
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("application/zip");
                    i.putExtra(Intent.EXTRA_TITLE, fileName);
                    startActivityForResult(i, REQ_SAVE);
                });
            } catch (Exception e) { emit("saved", obj("ok", false, "msg", String.valueOf(e.getMessage()))); }
        }

        @JavascriptInterface
        public void pickImage() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("image/*");
                startActivityForResult(i, REQ_IMAGE);
            });
        }

        @JavascriptInterface
        public void pickImport() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                startActivityForResult(i, REQ_IMPORT);
            });
        }

        @JavascriptInterface
        public String inspectZip(String b64) {
            try { return MainActivity.inspectZip(Base64.decode(b64, Base64.DEFAULT)); }
            catch (Exception e) { return obj("error", String.valueOf(e.getMessage())).toString(); }
        }

        @JavascriptInterface
        public boolean openGame() {
            Intent i = getPackageManager().getLaunchIntentForPackage(GAME_PKG);
            if (i == null) return false;
            startActivity(i);
            return true;
        }

        @JavascriptInterface
        public void toast(String msg) { runOnUiThread(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show()); }
    }
}
