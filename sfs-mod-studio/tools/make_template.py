# Dev-time tool: builds the Tank template (serialized file with sentinel slots) from a sample bundle.
import UnityPy,sys,json,struct
src=sys.argv[1]; outdir=sys.argv[2]; FAM=sys.argv[3] if len(sys.argv)>3 else 'tank'
ROOTNAME={'tank':'Hydrazine Tank','rcs':'Single RCS Liquid'}[FAM]
env=UnityPy.load(src)
sf=[v for v in env.file.files.values() if type(v).__name__=="SerializedFile"][0]
res={k:v for k,v in env.file.files.items() if k.endswith(".resS")}
objs={o.path_id:o for o in env.objects}
scripts={o.path_id:o.read().m_ClassName for o in env.objects if o.type.name=="MonoScript"}
LIQ=[o.path_id for o in env.objects if o.type.name=="MonoBehaviour" and o.read_typetree().get("m_Name")=="Liquid_Fuel"][0]
HYD=[o.path_id for o in env.objects if o.type.name=="MonoBehaviour" and o.read_typetree().get("m_Name")=="Hydrazine"][0]
root=[o.path_id for o in env.objects if o.type.name=="GameObject" and o.read().m_Name==ROOTNAME][0]
def cls(o):
    return scripts.get(o.read_typetree()["m_Script"]["m_PathID"]) if o.type.name=="MonoBehaviour" else o.type.name
# 1. swap resource type to Liquid_Fuel
for o in env.objects:
    if cls(o)=="ResourceModule":
        t=o.read_typetree()
        if t["resourceType"]["m_PathID"]==HYD:
            t["resourceType"]["m_PathID"]=LIQ; o.save_typetree(t)
def ptrs(x,out):
    if isinstance(x,dict):
        if "m_PathID" in x and "m_FileID" in x and x["m_FileID"]==0 and x["m_PathID"]!=0: out.add(x["m_PathID"])
        for v in x.values(): ptrs(v,out)
    elif isinstance(x,list):
        for v in x: ptrs(v,out)
packdata=[o.path_id for o in env.objects if o.type.name=="MonoBehaviour" and "DisplayName" in o.read_typetree()][0]
_pt=objs[packdata].read_typetree(); _pt["ShowIcon"]=0; _pt["Icon"]={"m_FileID":0,"m_PathID":0}; objs[packdata].save_typetree(_pt)
seen=set();q=[root,packdata]
while q:
    p=q.pop()
    if p in seen: continue
    seen.add(p); s=set(); _t=objs[p].read_typetree()
    if cls(objs[p])=="ResourceModule": _t["resourceType"]["m_PathID"]=LIQ
    if p==packdata: _t["Icon"]={"m_FileID":0,"m_PathID":0}
    ptrs(_t,s); q+=[r for r in s if r in objs]
ab=[o.path_id for o in env.objects if o.type.name=="AssetBundle"][0]
keep=seen|{packdata,ab}
for p in keep:
    o=objs[p]
    if o.type.name=="Texture2D":
        t=o.read_typetree(); sd=t["m_StreamData"]
        if sd["size"]>0:
            r=res[sd["path"].split("/")[-1]]; r.seek(sd["offset"]); data=r.read(sd["size"])
            t["image data"]=data; t["m_StreamData"]={"offset":0,"size":0,"path":""}; o.save_typetree(t)
for p in list(sf.objects):
    if p not in keep: del sf.objects[p]

slots=[]   # {name,kind,obj,sent}
def sent_str(name): return "@@"+name+"@@"
fcount=[0]
def sent_f32():
    fcount[0]+=1; return 1000000.0+fcount[0]*7.0   # exactly representable f32
def sent_f64():
    fcount[0]+=1; return 5000000.0+fcount[0]*13.0
# --- Part
for o in env.objects:
    if o.path_id not in keep: continue
    c=cls(o)
    if c=="Part":
        t=o.read_typetree()
        t["displayName"]["TranslatableName"]=sent_str("part_name"); slots.append(dict(name="part_name",kind="str",obj=o.path_id,sent=sent_str("part_name")))
        t["description"]["TranslatableName"]=sent_str("part_desc"); slots.append(dict(name="part_desc",kind="str",obj=o.path_id,sent=sent_str("part_desc")))
        for vi,v in enumerate(t["variants"][0]["variants"]):
            s=sent_f64(); v["cost"]=s; slots.append(dict(name=f"cost{vi}",kind="f64",obj=o.path_id,sent=s))
        if FAM=='rcs':
            t["mass"]["input"]=sent_str("part_mass"); slots.append(dict(name="part_mass",kind="str",obj=o.path_id,sent=sent_str("part_mass")))
        o.save_typetree(t)
    if c=="RcsModule" and FAM=='rcs':
        t=o.read_typetree()
        for k,n in (("thrust","rcs_thrust"),("ISP","rcs_isp")):
            sv=sent_f32(); t[k]=sv; slots.append(dict(name=n,kind="f32",obj=o.path_id,sent=sv))
        o.save_typetree(t)
# PackData identified separately (script class name resolved from this bundle)
o=objs[packdata]; t=o.read_typetree(); t["ShowIcon"]=0; t["Icon"]={"m_FileID":0,"m_PathID":0}
for k,n in (("DisplayName","pack_name"),("Version","pack_version"),("Description","pack_desc"),("Author","pack_author"),("m_Name","pack_id")):
    t[k]=sent_str(n); slots.append(dict(name=n,kind="str",obj=packdata,sent=sent_str(n)))
o.save_typetree(t)
# root GO name
g=objs[root]; t=g.read_typetree(); t["m_Name"]=sent_str("part_id"); g.save_typetree(t)
slots.append(dict(name="part_id",kind="str",obj=root,sent=sent_str("part_id")))
# colours: each PipeMesh main colorBasic; variant A = under RedTank, B = under Dark Blue Tank
goname={p:objs[p].read().m_Name for p in keep if objs[p].type.name=="GameObject"}
def owner_variant(pid):
    # climb transforms to find which variant root
    t=objs[pid].read_typetree(); gid=t["m_GameObject"]["m_PathID"]
    tr=[c.path_id for c in objs[gid].read().m_Components if objs[c.path_id].type.name=="Transform"][0]
    while True:
        tt=objs[tr].read_typetree(); gname=goname[tt["m_GameObject"]["m_PathID"]]
        if gname in("RedTank","Dark Blue Tank"): return "A" if gname=="RedTank" else "B"
        f=tt["m_Father"]["m_PathID"]
        if f==0: return None
        tr=f
for p in (keep if FAM=='tank' else []):
    o=objs[p]
    if cls(o)=="PipeMesh":
        v=owner_variant(p)
        if v is None: continue
        t=o.read_typetree(); cb=t["colors"]["color"]["colorBasic"]
        for ch in "rgba":
            s=sent_f32(); cb[ch]=s; slots.append(dict(name=f"color{v}_{ch}",kind="f32",obj=p,sent=s,multi=True))
        o.save_typetree(t)
# variables doubles (wetmass, dry_mass_percent) inside binary save blobs
for p in (keep if FAM=='tank' else []):
    o=objs[p]
    if cls(o)=="VariablesModule":
        t=o.read_typetree()
        for e in t["doubleVariables"]["saves"]:
            if e["name"] in("wetmass","dry_mass_percent","resource_percent") :
                d=bytes(e["data"]); assert d[-9:-1] and d[-1]==11 and len(d)>=9
                s=sent_f64(); d=d[:-9]+struct.pack("<d",s)+d[-1:]; e["data"]=list(d)
                slots.append(dict(name="var_"+e["name"],kind="f64",obj=p,sent=s))
        o.save_typetree(t)
# AssetBundle
o=objs[ab]; t=o.read_typetree()
t["m_Name"]=sent_str("pack_id"); t["m_AssetBundleName"]=sent_str("pack_id")
slots.append(dict(name="pack_id",kind="str",obj=ab,sent=sent_str("pack_id")))
slots.append(dict(name="pack_id",kind="str",obj=ab,sent=sent_str("pack_id"),dup=True))
pre=[{"m_FileID":0,"m_PathID":p} for p in sorted(keep-{ab})]
idx={p["m_PathID"]:i for i,p in enumerate(pre)}
t["m_PreloadTable"]=pre
t["m_Container"]=[["assets/pack/pack.asset",{"preloadIndex":idx[packdata],"preloadSize":1,"asset":{"m_FileID":0,"m_PathID":packdata}}],
                  ["assets/pack/part.prefab",{"preloadIndex":0,"preloadSize":len(pre),"asset":{"m_FileID":0,"m_PathID":root}}]]
t["m_Dependencies"]=[]
o.save_typetree(t)
data=sf.save()
open(outdir+"/%s_sf.bin"%FAM,"wb").write(data)
json.dump(dict(slots=slots,root=root,packdata=packdata,ab=ab,unity="6000.1.17f1"),open(outdir+"/%s_raw.json"%FAM,"w"),indent=1)
print("serialized",len(data),"slots",len(slots))
