import UnityPy,struct,json,sys
FAM=sys.argv[1] if len(sys.argv)>1 else 'tank'
d=open(FAM+'_sf.bin','rb').read()
raw=json.load(open(FAM+'_raw.json'))
env=UnityPy.load(d); sf=env.file
H=sf.header; dataoff=H.data_offset
objs=list(env.objects)
info={}
prev_end=0
tbl=[]
for o in objs:
    pat=struct.pack('<qqI',o.path_id,o.byte_start-dataoff,o.byte_size)
    i=d.find(pat,0,dataoff); assert i>0 and d.find(pat,i+1,dataoff)<0, "ambiguous"
    rel=struct.unpack('<q',d[i+8:i+16])[0]; sz=struct.unpack('<I',d[i+16:i+20])[0]
    assert rel+dataoff==o.byte_start and sz==o.byte_size
    tbl.append(dict(id=o.path_id,table=i,start=rel,size=sz))
    info[o.path_id]=len(tbl)-1
# check ordering / alignment
for a,b in zip(tbl,tbl[1:]):
    assert b['start']>=a['start']+a['size'] and b['start']%8==0, (a,b)
    gap=b['start']-(a['start']+a['size'])
    assert gap<8
tail=len(d)-(dataoff+tbl[-1]['start']+tbl[-1]['size']); print("tail bytes after last obj",tail)
slots=[];seen=set()
for s in raw['slots']:
    key=(s['name'],s['obj'])
    if key in seen: continue
    seen.add(key)
    oi=info[s['obj']]; t=tbl[oi]; blob=d[dataoff+t['start']:dataoff+t['start']+t['size']]
    if s['kind']=='str':
        b=s['sent'].encode(); offs=[]; p=blob.find(b)
        while p>=0: offs.append(p-4); p=blob.find(b,p+1)
        for p in offs: assert struct.unpack('<i',blob[p:p+4])[0]==len(b)
    else:
        pk=struct.pack('<f' if s['kind']=='f32' else '<d',s['sent']); offs=[]; p=blob.find(pk)
        while p>=0: offs.append(p); p=blob.find(pk,p+1)
        assert len(offs)==1,(s,offs)
    assert offs,s
    slots.append(dict(name=s['name'],kind=s['kind'],obj=oi,offs=offs,**({'sentlen':len(s['sent'])} if s['kind']=='str' else {})))
out=dict(dataOffset=dataoff,fileSize=len(d),objects=tbl,slots=slots,header=dict(fileSizeOff=24,metaSizeOff=20,dataOffOff=32),unity=raw['unity'],tail=tail)
json.dump(out,open(FAM+'_tpl.json','w'),separators=(',',':'))
print(len(tbl),"objects",len(slots),"slots", sum(len(s['offs']) for s in slots),"occurrences")
