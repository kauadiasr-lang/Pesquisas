import sys,re,glob,os
# SJIS double-byte kana/kanji runs
pat=re.compile(rb'(?:[\x81-\x84\x88-\x9f\xe0-\xea][\x40-\x7e\x80-\xfc]|[\x20-\x7e\xa1-\xdf]){6,}')
for p in sorted(glob.glob('files/*.BIN')):
    d=open(p,'rb').read(); n=0; chars=0
    for m in pat.finditer(d):
        s=m.group()
        try: t=s.decode('shift_jis')
        except: continue
        jp=sum(1 for c in t if ord(c)>0x3000)
        if jp>=4: n+=1; chars+=jp
    print(os.path.basename(p),len(d),n,chars)
