# 地理院タイル（標高タイル DEM10B PNG）を加工して、関ヶ原の地形データ terrain.js を作る。
# 使い方: python make-terrain.py タイルのフォルダ    （{z}_{x}_{y}.png。z14 x14400-14406 y6468-6472 と z12 x3599-3602 y1616-1618）
# 元のタイルは Git に入れない。出典の書き方は README の「関ヶ原」を参照
import sys,math,heapq,base64,json,os,numpy as np
from PIL import Image
D=sys.argv[1]
def mosaic(z,x0,x1,y0,y1):
    A=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            p=np.asarray(Image.open(f'{D}/{z}_{x}_{y}.png').convert('RGB')).astype(np.int64);v=p[...,0]*65536+p[...,1]*256+p[...,2]
            A[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=np.where(v<2**23,v*.01,np.where(v==2**23,0,(v-2**24)*.01))
    return A
def blur(a,n):
    for _ in range(n):
        p=np.pad(a,1,mode='edge');a=(p[:-2,1:-1]+2*p[1:-1,1:-1]+p[2:,1:-1])/4;p=np.pad(a,1,mode='edge');a=(p[1:-1,:-2]+2*p[1:-1,1:-1]+p[1:-1,2:])/4
    return a
def sampler(A,z,x0,y0):
    n=2**z*256
    def f(lo,la):
        px=(lo+180)/360*n-x0*256-.5;r=np.radians(la);py=(1-np.log(np.tan(r)+1/np.cos(r))/math.pi)/2*n-y0*256-.5
        i=np.clip(np.floor(px).astype(int),0,A.shape[1]-2);j=np.clip(np.floor(py).astype(int),0,A.shape[0]-2);u=px-i;v=py-j
        return A[j,i]*(1-u)*(1-v)+A[j,i+1]*u*(1-v)+A[j+1,i]*(1-u)*v+A[j+1,i+1]*u*v
    return f
core=sampler(blur(mosaic(14,14400,14406,6468,6472),2),14,14400,6468);far=sampler(mosaic(12,3599,3602,1616,1618),12,3599,1616)
def grid(f,B,nx,nz):
    lo,la=np.meshgrid(np.linspace(B[0],B[1],nx),np.linspace(B[3],B[2],nz));return f(lo,la)
def enc(h):   # 0.5m 刻み、左隣との差（行頭は上との差）を可変長で並べる
    q=np.round(h*2).astype(int);o=bytearray()
    for j in range(q.shape[0]):
        for i in range(q.shape[1]):
            d=int(q[j,i]-(q[j,i-1] if i else (q[j-1,0] if j else 0)));z=(d<<1)^(d>>31)
            while z>=128:o.append(z&127|128);z>>=7
            o.append(z)
    return base64.b64encode(bytes(o)).decode()
CB=(136.425,136.553,35.315,35.388);FB=(136.36,136.60,35.28,35.45);CN=(401,281);FN=(161,141)
C=grid(core,CB,*CN);F=grid(far,FB,*FN)
# 川：くぼ地を埋めながら低い方から広げ、流れの向きと集水面積を出す
RN=(560,480);R=grid(far,FB,*RN);nx,nz=RN;cell=(FB[1]-FB[0])*90.85/(nx-1)*(FB[3]-FB[2])*110.95/(nz-1)
seen=np.zeros((nz,nx),bool);to={};order=[];q=[]
for j in range(nz):
    for i in range(nx):
        if j in(0,nz-1) or i in(0,nx-1):heapq.heappush(q,(R[j,i],j,i));seen[j,i]=True
N8=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]
while q:
    h,j,i=heapq.heappop(q);order.append((j,i))
    for a,b in N8:
        y,x=j+a,i+b
        if 0<=y<nz and 0<=x<nx and not seen[y,x]:seen[y,x]=True;to[(y,x)]=(j,i);heapq.heappush(q,(max(h,R[y,x]),y,x))
acc=np.full((nz,nx),cell)
for p in reversed(order):
    if p in to:acc[to[p]]+=acc[p]
LL=lambda j,i:(FB[0]+(FB[1]-FB[0])*i/(nx-1),FB[3]-(FB[3]-FB[2])*j/(nz-1))
riv=[];done=set();cand=sorted([(j,i) for j in range(nz) for i in range(nx) if acc[j,i]>1.6],key=lambda p:acc[p])
ups=set(to[p] for p in cand if p in to)
for p in [c for c in cand if c not in ups]:
    L=[p];
    while L[-1] in to and L[-1] not in done:done.add(L[-1]);L.append(to[L[-1]])
    if len(L)<8:continue
    P=np.array([LL(*c) for c in L]);A=[acc[c] for c in L]
    for _ in range(4):P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    k=list(range(0,len(P),3));k+= [] if k[-1]==len(P)-1 else [len(P)-1]
    riv.append([[round(P[m][0]-136,5),round(P[m][1]-35,5),round(math.sqrt(A[m]),1)] for m in k])
# 街道：通る所だけ決め、間は傾きのきつい所を避けてつなぐ
def road(W):
    G=grid(core,CB,321,225);n,m=321,225;dx=(CB[1]-CB[0])*90850/(n-1);ix=lambda p:(round((CB[3]-p[1])/(CB[3]-CB[2])*(m-1)),round((p[0]-CB[0])/(CB[1]-CB[0])*(n-1)));out=[]
    for a,b in zip(W,W[1:]):
        s,g=ix(a),ix(b);dist={s:0};pr={};q=[(0,s)]
        while q:
            c,p=heapq.heappop(q)
            if p==g:break
            if c>dist[p]:continue
            for u,v in N8:
                y,x=p[0]+u,p[1]+v
                if 0<=y<m and 0<=x<n:
                    l=dx*math.hypot(u,v);e=c+l*(1+(abs(G[y,x]-G[p])/l*14)**2)
                    if e<dist.get((y,x),1e18):dist[(y,x)]=e;pr[(y,x)]=p;heapq.heappush(q,(e,(y,x)))
        L=[g]
        while L[-1]!=s:L.append(pr[L[-1]])
        out+=L[::-1][:-1]
    out.append(g);P=np.array([(CB[0]+(CB[1]-CB[0])*i/(n-1),CB[3]-(CB[3]-CB[2])*j/(m-1)) for j,i in out])
    for _ in range(12):P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    k=list(range(0,len(P),3));k+= [] if k[-1]==len(P)-1 else [len(P)-1]
    return [[round(P[t][0]-136,5),round(P[t][1]-35,5)] for t in k]
roads={'nakasendo':road([(136.552,35.3705),(136.53,35.369),(136.505,35.3677),(136.4870,35.3640),(136.470,35.3618),(136.4575,35.3597),(136.443,35.3585),(136.426,35.3555)]),
 'hokkoku':road([(136.470,35.3618),(136.4655,35.3665),(136.452,35.3725),(136.426,35.3790)]),
 'ise':road([(136.470,35.3618),(136.4775,35.3520),(136.4850,35.3425),(136.4900,35.3330),(136.4915,35.3160)])}
s='/* 自動生成（make-terrain.py）。出典：国土地理院ウェブサイト「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成。川筋と街道は、この標高から計算した概略 */\n'
s+='const TERRAIN='+json.dumps({'core':{'b':CB,'n':CN,'d':enc(C)},'far':{'b':FB,'n':FN,'d':enc(F)},'rivers':riv,'roads':roads},separators=(',',':'))+';\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'terrain.js'),'w',encoding='utf-8',newline='\n').write(s);print(len(s),'chars rivers',len(riv),{k:len(v) for k,v in roads.items()})
print(roads['ise'][::4]);print(roads['nakasendo'][::6])
