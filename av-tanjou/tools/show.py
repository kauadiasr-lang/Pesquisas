import sys,re
pat=re.compile(rb'(?:[\x81-\x84\x88-\x9f\xe0-\xea][\x40-\x7e\x80-\xfc]|[\x20-\x7e\xa1-\xdf]){6,}')
d=open(sys.argv[1],'rb').read();k=0
for m in pat.finditer(d):
    try:t=m.group().decode('shift_jis')
    except:continue
    kana=sum(1 for c in t if '\u3040'<=c<='\u30ff')
    if kana>=4 and kana>=len(t)*0.5:
        print(hex(m.start()),t);k+=1
        if k>=int(sys.argv[2]):break
