import sys
sys.path.insert(0,'tools')
from PIL import Image
exec(open('tools/tiles.py').read().split("f,off,n,mode,out")[0])
f,off,n,cols,out=sys.argv[1],int(sys.argv[2],0),int(sys.argv[3],0),int(sys.argv[4]),sys.argv[5]
d=open(f,'rb').read()[off:off+n]
ts=tiles4(d); rows=(len(ts)+cols-1)//cols
im=Image.new('L',(cols*8,rows*8))
px=im.load()
for i,t in enumerate(ts):
    for y in range(8):
        for x in range(8): px[(i%cols)*8+x,(i//cols)*8+y]=t[y][x]*17
im.save(out); print(im.size)
