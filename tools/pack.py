# Lossless packing of the car geometry, and WebP copies of the photographs.
import json,base64,gzip,pathlib,re
import numpy as np
from PIL import Image
import sys
S=sys.argv[1] if len(sys.argv)>1 else ''
src=pathlib.Path(f'car{S}.js').read_text();car=json.loads(src[src.index('window.CAR=')+11:].rstrip().rstrip(';'))
raw=base64.b64decode(car.pop('bin'))
def split(a):   # bytes of equal significance sit together, which gzip likes
    return np.ascontiguousarray(a.view(np.uint8).reshape(-1,a.itemsize).T).tobytes()
def zz(d): d=d.astype(np.int16); return ((d<<1)^(d>>15)).astype(np.uint16)
out=[];meta=[]
for m in car['meshes']:
    nv,ni,w=m['nv'],m['ni'],m['w']
    p=np.frombuffer(raw,np.int16,nv*3,m['p']).reshape(nv,3)
    n=np.frombuffer(raw,np.int8,nv*3,m['n']).reshape(nv,3)
    i=np.frombuffer(raw,np.uint16 if w==2 else np.uint32,ni,m['i']).astype(np.int64)
    u=np.frombuffer(raw,np.float32,nv*2,m['u']).reshape(nv,2) if 'u' in m else None
    # renumber vertices in the order the triangles use them (same triangles, much better compression)
    _,first=np.unique(i,return_index=True);order=i[np.sort(first)];new=np.full(nv,-1);new[order]=np.arange(len(order))
    rest=np.where(new<0)[0];new[rest]=np.arange(len(order),nv);order=np.concatenate([order,rest])
    p,n,i=p[order],n[order],new[i]
    zp=zz(np.diff(p,axis=0,prepend=np.zeros((1,3),np.int16)).T.ravel())
    dn=np.diff(n,axis=0,prepend=np.zeros((1,3),np.int8)).T.ravel().astype(np.uint8)
    # indices: how far each one is from the highest vertex seen so far
    hi=np.concatenate([[0],np.maximum.accumulate(i+1)[:-1]]);di=(hi-i).astype(np.uint32)
    assert di.max()<65536
    out+=[split(zp),dn.tobytes(),split(di.astype(np.uint16))]
    if u is not None: out.append(split(u[order].ravel().copy()))
    meta.append({k:m[k] for k in('layer','mat','nv','ni','w')}|({'u':1} if u is not None else {}))
car['meshes']=meta
blob=gzip.compress(b''.join(out),9,mtime=0)
NAME=S.lstrip('_') or '911'
OUT=pathlib.Path(__file__).resolve().parent.parent/'models'
(OUT/f'{NAME}.bin').write_bytes(blob);(OUT/f'{NAME}.json').write_text(json.dumps(car,separators=(',',':')))
print('car',len(src)//1024,'KB ->',(len(blob)+len(json.dumps(car)))//1024,'KB')
