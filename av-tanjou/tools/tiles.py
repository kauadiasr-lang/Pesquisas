import sys
from PIL import Image
def tiles4(d):  # PCE BG tile: 32 bytes, planes 0/1 interleaved rows (16B), planes 2/3 (16B)
    n=len(d)//32
    out=[]
    for t in range(n):
        b=d[t*32:t*32+32]; px=[]
        for y in range(8):
            p0,p1,p2,p3=b[y*2],b[y*2+1],b[16+y*2],b[16+y*2+1]
            px.append([((p0>>(7-x))&1)|(((p1>>(7-x))&1)<<1)|(((p2>>(7-x))&1)<<2)|(((p3>>(7-x))&1)<<3) for x in range(8)])
        out.append(px)
    return out
def tiles1(d):
    return [[[ (d[t*8+y]>>(7-x))&1 for x in range(8)] for y in range(8)] for t in range(len(d)//8)]
def sheet(ts,cols,pal):
    rows=(len(ts)+cols-1)//cols
    im=Image.new('L',(cols*8,rows*8))
    for i,t in enumerate(ts):
        for y in range(8):
            for x in range(8):
                im.putpixel(((i%cols)*8+x,(i//cols)*8+y),pal(t[y][x]))
    return im.resize((cols*16,rows*16),Image.NEAREST)
f,off,n,mode,out=sys.argv[1],int(sys.argv[2],0),int(sys.argv[3],0),sys.argv[4],sys.argv[5]
d=open(f,'rb').read()[off:off+n]
if mode=='4': sheet(tiles4(d),32,lambda v:v*17).save(out)
else: sheet(tiles1(d),32,lambda v:v*255).save(out)
