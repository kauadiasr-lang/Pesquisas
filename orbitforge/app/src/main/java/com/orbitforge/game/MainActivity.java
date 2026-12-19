package com.orbitforge.game;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/** Casca nativa: hospeda o jogo web (assets/www) e dá acesso à área de transferência (exportar/importar mods). */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        // Recorte de tela (notch/câmera): afasta o jogo só do recorte (não das barras do sistema, que ficam ocultas),
        // para a barra de abas e o HUD não ficarem atrás da câmera — obrigatório de verificar no Android 15+ (edge-to-edge).
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0B1020);
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        if (Build.VERSION.SDK_INT >= 28) {
            root.setOnApplyWindowInsetsListener((v, ins) -> {
                DisplayCutout c = ins.getDisplayCutout();
                if (c != null) v.setPadding(c.getSafeInsetLeft(), c.getSafeInsetTop(), c.getSafeInsetRight(), c.getSafeInsetBottom());
                else v.setPadding(0, 0, 0, 0);
                // o recorte já virou padding aqui: o WebView não recebe de novo (senão env(safe-area-inset-top) soma a mesma altura outra vez e abre um vão no topo)
                return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : ins.consumeDisplayCutout().consumeSystemWindowInsets();
            });
        }
        setContentView(root);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setBackgroundColor(0xFF0B1020);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);
        getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail d) { recreate(); return true; }
        });
        web.addJavascriptInterface(new Bridge(), "Android");
        web.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.onBack&&window.onBack())===true", v -> {
            if (!"true".equals(v)) finish();
        });
    }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); web.evaluateJavascript("window.onResumeApp&&window.onResumeApp()", null); }

    @Override
    protected void onDestroy() { if (web != null) { web.removeJavascriptInterface("Android"); web.destroy(); } super.onDestroy(); }

    @Override
    protected void onPause() { super.onPause(); web.evaluateJavascript("window.onPauseApp&&window.onPauseApp()", null); web.onPause(); }

    class Bridge {
        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                cm.setPrimaryClip(ClipData.newPlainText("orbitforge", text));
                Toast.makeText(MainActivity.this, "Copiado", Toast.LENGTH_SHORT).show();
            });
        }

        /** Fecha o app (botão Sair do menu inicial). */
        @JavascriptInterface
        public void exit() { runOnUiThread(() -> finish()); }

        /** Abre a folha de compartilhamento do Android (WhatsApp, Telegram...) com o texto do blueprint. */
        @JavascriptInterface
        public void share(String text) {
            runOnUiThread(() -> {
                android.content.Intent it = new android.content.Intent(android.content.Intent.ACTION_SEND);
                it.setType("text/plain"); it.putExtra(android.content.Intent.EXTRA_TEXT, text);
                startActivity(android.content.Intent.createChooser(it, "Compartilhar blueprint"));
            });
        }

        /** Texto da área de transferência (para importar mods colados de fora). */
        @JavascriptInterface
        public String paste() {
            final String[] out = {""};
            final Object lock = new Object();
            runOnUiThread(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip().getItemCount() > 0) {
                    CharSequence t = cm.getPrimaryClip().getItemAt(0).coerceToText(MainActivity.this);
                    if (t != null) out[0] = t.toString();
                }
                synchronized (lock) { lock.notifyAll(); }
            });
            synchronized (lock) { try { lock.wait(1500); } catch (InterruptedException ignored) { } }
            return out[0];
        }
    }
}
