# 地理院タイル（標高タイル DEM10B PNG）を加工して、桶狭間の地形データ terrain.js を作る。
# 使い方: python make-terrain.py タイルのフォルダ    （{z}_{x}_{y}.png。z14 x14423-14428 y6484-6487 と z12 x3604-3608 y1618-1622）
# 今の埋め立て地と干拓地は、COAST の線（推定した1560年ごろの岸）の外側を干潟と海に置き換える
import sys,math,heapq,base64,json,os,numpy as np
from PIL import Image,ImageDraw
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
CB=(136.925,137.030,35.035,35.097);FB=(136.79,137.09,34.99,35.24);CN=(401,289);FN=(221,225)
# 推定した岸の線（経度-136, 緯度-35）。今の標高に残る台地と丘のすそ、江戸時代の干拓地の内側をたどった
COAST=[(.70,.128),(.80,.130),(.84,.132),(.87,.130),(.885,.128),(.897,.1215),(.905,.1172),(.912,.1195),(.916,.128),(.9185,.134),(.921,.128),(.924,.121),(.930,.1165),(.9285,.110),(.9275,.100),(.931,.092),(.935,.0868),(.9395,.090),(.9425,.0985),(.9445,.0980),(.9468,.090),(.9486,.084),(.9490,.0803),(.9512,.0785),(.9505,.0765),(.946,.0750),(.9415,.0738),(.9395,.0697),(.9385,.0668),(.934,.0660),(.928,.0636),(.920,.0606),(.912,.056),(.905,.048),(.900,.040),(.898,.028),(.893,.015),(.890,0),(.880,-.03),(.70,-.03)]
BB=(136.70,137.10,34.97,35.26);BW,BH=2400,int(2400*(BB[3]-BB[2])*110.95/((BB[1]-BB[0])*91.1))
im=Image.new('L',(BW,BH),0);ImageDraw.Draw(im).polygon([((x+136-BB[0])/(BB[1]-BB[0])*BW,(BB[3]-y-35)/(BB[3]-BB[2])*BH) for x,y in COAST],fill=1)
SEA=np.asarray(im)>0;px=(BB[1]-BB[0])*91.1/BW
def dist(M):   # M の外側にいるときの、M までの距離（km）。2回なぞる近似
    d=np.where(M,0.,1e9);H,Wd=d.shape
    for _ in range(2):
        for j in range(1,H):
            r=np.minimum(d[j],d[j-1]+1);r[1:]=np.minimum(r[1:],d[j-1,:-1]+1.414);r[:-1]=np.minimum(r[:-1],d[j-1,1:]+1.414);i=np.arange(Wd);d[j]=np.minimum.accumulate(r-i)+i
        d=d[::-1,::-1]
        for j in range(1,H):
            r=np.minimum(d[j],d[j-1]+1);r[1:]=np.minimum(r[1:],d[j-1,:-1]+1.414);r[:-1]=np.minimum(r[:-1],d[j-1,1:]+1.414);i=np.arange(Wd);d[j]=np.minimum.accumulate(r-i)+i
        d=d[::-1,::-1]
    return d*px
rg=np.random.RandomState(5)
def wob(n):return np.asarray(Image.fromarray(rg.uniform(-1,1,(n,n)).astype('float32')).resize((BW,BH),Image.BICUBIC))
sd=blur(np.where(SEA,dist(~SEA),-dist(SEA)),4)+wob(45)*.10+wob(130)*.045   # 正＝海側
def bil(A,lo,la):
    u=np.clip((lo-BB[0])/(BB[1]-BB[0])*BW-.5,0,BW-2);v=np.clip((BB[3]-la)/(BB[3]-BB[2])*BH-.5,0,BH-2);i=u.astype(int);j=v.astype(int);u=u-i;v=v-j
    return A[j,i]*(1-u)*(1-v)+A[j,i+1]*u*(1-v)+A[j+1,i]*(1-u)*v+A[j+1,i+1]*u*v
def fix(f):
    def g(lo,la):
        h=f(lo,la);s=bil(sd,lo,la);land=np.maximum(h,1.7+np.clip(-s,0,9)*.3);sea=np.interp(s,[0,.15,.6,1.5,3,6,12],[1.3,.8,.1,-.7,-1.7,-3.5,-6]);k=np.clip((s+.06)/.10,0,1);k=k*k*(3-2*k);return land*(1-k)+sea*k
    return g
core=fix(sampler(blur(mosaic(14,14423,14428,6484,6487),4),14,14423,6484));far=fix(sampler(blur(mosaic(12,3604,3608,1618,1622),1),12,3604,1618))
def grid(f,B,nx,nz):
    lo,la=np.meshgrid(np.linspace(B[0],B[1],nx),np.linspace(B[3],B[2],nz));return f(lo,la)
def enc(h):   # 0.1m 刻み（岸の低い所のため）。陸の高い所は 0.4m 刻みに丸めて小さくする
    q=np.where(h>4,np.round(h*2.5)*4,np.round(h*10)).astype(int);o=bytearray()
    for j in range(q.shape[0]):
        for i in range(q.shape[1]):
            d=int(q[j,i]-(q[j,i-1] if i else (q[j-1,0] if j else 0)));z=(d<<1)^(d>>31)
            while z>=128:o.append(z&127|128);z>>=7
            o.append(z)
    return base64.b64encode(bytes(o)).decode()
C=grid(core,CB,*CN);F=grid(far,FB,*FN)
# 川：くぼ地を埋めながら低い方から広げ、流れの向きと集水面積を出す
RN=(700,720);R=blur(grid(far,FB,*RN),2);nx,nz=RN;cell=(FB[1]-FB[0])*91.1/(nx-1)*(FB[3]-FB[2])*110.95/(nz-1)
seen=np.zeros((nz,nx),bool);to={};order=[];q=[]
for j in range(nz):
    for i in range(nx):
        if j in(0,nz-1) or i in(0,nx-1) or R[j,i]<.9:heapq.heappush(q,(R[j,i],j,i));seen[j,i]=True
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
riv=[];done=set();cand=sorted([(j,i) for j in range(nz) for i in range(nx) if acc[j,i]>2.2 and R[j,i]>=.9],key=lambda p:acc[p])
ups=set(to[p] for p in cand if p in to)
for p in [c for c in cand if c not in ups]:
    L=[p];
    while L[-1] in to and L[-1] not in done and R[L[-1]]>=.9:done.add(L[-1]);L.append(to[L[-1]])
    if len(L)<8:continue
    P=np.array([LL(*c) for c in L]);A=[acc[c] for c in L]
    for _ in range(4):P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    k=list(range(0,len(P),3));k+= [] if k[-1]==len(P)-1 else [len(P)-1]
    riv.append([[round(P[m][0]-136,5),round(P[m][1]-35,5),round(math.sqrt(A[m]),1)] for m in k])
# 街道：通る所だけ決め、間は傾きのきつい所を避けてつなぐ
def road(W,f,CB,n,m,st=14):
    G=grid(f,CB,n,m);dx=(CB[1]-CB[0])*91100/(n-1);ix=lambda p:(round((CB[3]-p[1])/(CB[3]-CB[2])*(m-1)),round((p[0]-CB[0])/(CB[1]-CB[0])*(n-1)));out=[]
    for a,b in zip(W,W[1:]):
        s,g=ix(a),ix(b);dist={s:0};pr={};q=[(0,s)]
        while q:
            c,p=heapq.heappop(q)
            if p==g:break
            if c>dist[p]:continue
            for u,v in N8:
                y,x=p[0]+u,p[1]+v
                if 0<=y<m and 0<=x<n:
                    l=dx*math.hypot(u,v);e=c+l*(1+(abs(G[y,x]-G[p])/l*st)**2+(30 if G[y,x]<1.25 else 0))
                    if e<dist.get((y,x),1e18):dist[(y,x)]=e;pr[(y,x)]=p;heapq.heappush(q,(e,(y,x)))
        L=[g]
        while L[-1]!=s:L.append(pr[L[-1]])
        out+=L[::-1][:-1]
    out.append(g);P=np.array([(CB[0]+(CB[1]-CB[0])*i/(n-1),CB[3]-(CB[3]-CB[2])*j/(m-1)) for j,i in out])
    for _ in range(12):P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    k=list(range(0,len(P),3));k+= [] if k[-1]==len(P)-1 else [len(P)-1]
    return [[round(P[t][0]-136,5),round(P[t][1]-35,5)] for t in k]
A=lambda L:[(x+136,y+35) for x,y in L]
cr=lambda L:road(A(L),core,CB,331,239);fr=lambda L:road(A(L),far,FB,341,346)
roads={'kiyosu':fr([(.8445,.2140),(.866,.190),(.889,.171),(.9005,.150),(.9078,.1275),(.9078,.1225)]),
 'kamite':fr([(.9078,.1225),(.9205,.1385),(.932,.1225),(.9420,.1160),(.9495,.1010),(.9515,.0905),(.9512,.0868)]),
 'toride':cr([(.9512,.0868),(.9535,.0835),(.9575,.0822),(.9560,.0795),(.9540,.0769)]),
 'tokaido':cr([(.9540,.0769),(.9600,.0718),(.9700,.0668),(.9820,.0610),(.9930,.0520),(1.0050,.0440),(1.0180,.0365)]),
 'odaka':cr([(1.0205,.0692),(1.0010,.0625),(.9905,.0560),(.9808,.0590),(.9716,.0540),(.9600,.0530),(.9475,.0585),(.9375,.0632)]),
 'kamakura':cr([(.9515,.0905),(.9700,.0835),(.9880,.0830),(1.0050,.0800),(1.0205,.0692)])}
P=np.array([(.9078,.1225),(.921,.1130),(.9305,.1050),(.9335,.0960),(.9352,.0885),(.9410,.0830),(.9490,.0800)]);t=np.linspace(0,len(P)-1,40)
roads['hama']=[[round(float(np.interp(k,range(len(P)),P[:,0])),5),round(float(np.interp(k,range(len(P)),P[:,1])),5)] for k in t]
s='/* 自動生成（okehazama/make-terrain.py）。出典：国土地理院ウェブサイト「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成。1560年ごろの岸と干潟、川筋、道は推定 */\n'
s+='const TERRAIN='+json.dumps({'core':{'b':CB,'n':CN,'s':10,'d':enc(C)},'far':{'b':FB,'n':FN,'s':10,'d':enc(F)},'rivers':riv,'roads':roads},separators=(',',':'))+';\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'terrain.js'),'w',encoding='utf-8',newline='\n').write(s);print(len(s),'chars rivers',len(riv),{k:len(v) for k,v in roads.items()})
if len(sys.argv)>2:   # 確認用の絵
    for nm,H,B,wd in (('c',C,CB,1300),('f',F,FB,1000)):
        ht=round(wd*(B[3]-B[2])*110.95/((B[1]-B[0])*91.1));gy,gx=np.gradient(H);st=[(-6,(20,40,120)),(-1.3,(60,110,180)),(-1.2,(190,180,150)),(1.1,(220,210,170)),(1.2,(120,170,90)),(6,(170,200,100)),(20,(190,140,70)),(60,(250,250,250))]
        I=np.stack([np.interp(H,[q[0] for q in st],[q[1][k] for q in st]) for k in range(3)],-1)*np.clip(1+(gx+gy)*.12,.6,1.3)[...,None];I=Image.fromarray(I.clip(0,255).astype('uint8')).resize((wd,ht));d=ImageDraw.Draw(I);W=lambda x,y:((x+136-B[0])/(B[1]-B[0])*wd,(B[3]-y-35)/(B[3]-B[2])*ht)
        for r in riv:d.line([W(p[0],p[1]) for p in r],fill=(30,80,200),width=max(1,round(r[-1][2]/2.5)))
        for k,r in roads.items():d.line([W(*p) for p in r],fill=(200,20,20) if k!='hama' else (200,0,200),width=2)
        I.save(sys.argv[2]+'/'+nm+'.png')
