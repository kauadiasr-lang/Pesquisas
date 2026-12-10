#!/usr/bin/env python3
"""Gera app/src/main/assets/www/packtpl.js a partir de gen/tank_sf.bin + gen/tank_tpl.json.
Uso: python3 tools/build_assets.py <pasta_com_tank_sf.bin_e_tank_tpl.json>"""
import base64, json, sys, os
d = sys.argv[1]
meta = json.load(open(os.path.join(d, 'tank_tpl.json')))
b = open(os.path.join(d, 'tank_sf.bin'), 'rb').read()
js = 'window.PACK_TPL={tank:{meta:%s,b64:"%s"}};\n' % (json.dumps(meta, separators=(',', ':')), base64.b64encode(b).decode())
out = os.path.join(os.path.dirname(__file__), '..', 'app', 'src', 'main', 'assets', 'www', 'packtpl.js')
open(out, 'w').write(js)
print('ok', len(js))
