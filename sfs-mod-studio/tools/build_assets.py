#!/usr/bin/env python3
"""Gera app/src/main/assets/www/packtpl.js a partir de gen/<fam>_sf.bin + <fam>_tpl.json (tank, rcs).
Uso: python3 tools/build_assets.py <pasta_com_tank_sf.bin_e_tank_tpl.json>"""
import base64, json, sys, os
d = sys.argv[1]
items = []
for fam in ('tank', 'rcs'):
    meta = json.load(open(os.path.join(d, fam + '_tpl.json')))
    b = open(os.path.join(d, fam + '_sf.bin'), 'rb').read()
    items.append('%s:{meta:%s,b64:"%s"}' % (fam, json.dumps(meta, separators=(',', ':')), base64.b64encode(b).decode()))
js = 'window.PACK_TPL={%s};\n' % ','.join(items)
out = os.path.join(os.path.dirname(__file__), '..', 'app', 'src', 'main', 'assets', 'www', 'packtpl.js')
open(out, 'w').write(js)
print('ok', len(js))
