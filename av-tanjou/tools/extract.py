import struct,sys
f=open('ext/game.bin','rb')
def rd(n):
    f.seek(n*2352+16); return f.read(2048)
root=struct.unpack('<I',rd(16)[158:162])[0]
data=rd(root);i=0
while i<len(data):
    l=data[i]
    if l==0: break
    nl=data[i+32];name=data[i+33:i+33+nl].decode().split(';')[0]
    lba,ln=struct.unpack('<I',data[i+2:i+6])[0],struct.unpack('<I',data[i+10:i+14])[0]
    if data[i+25]==0:
        open('files/'+name,'wb').write(b''.join(rd(lba+k) for k in range((ln+2047)//2048))[:ln])
    i+=l
