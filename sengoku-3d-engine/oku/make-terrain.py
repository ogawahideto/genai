# 地理院タイル（標高タイル DEM10B・DEM5A）を加工して、奥の細道の地形データ terrain.js を作る
# 使い方: python make-terrain.py タイルのフォルダ   （t/{z}_{x}_{y}.png＝z9・z11・z14、t5/{x}_{y}.png＝z15 の DEM5A。象潟だけ）。元のタイルは Git に入れない
from dem import *
import json,heapq,zlib,base64
H=os.path.dirname(os.path.abspath(__file__));PL=json.load(open(H+'/places.json'))
def pack(h,st):   # 左隣（行頭は上）との差を st の刻みで丸めて並べ、deflate で縮める
    o=bytearray();nz,nx=h.shape;up=0.
    for j in range(nz):
        p=up
        for i in range(nx):
            q=int(round((h[j,i]-p)/st[j,i]));p+=q*st[j,i]
            if i==0:up=p
            z=(q<<1)^(q>>31)
            while z>=128:o.append(z&127|128);z>>=7
            o.append(z)
    c=zlib.compressobj(9,zlib.DEFLATED,-15);return base64.b64encode(c.compress(bytes(o))+c.flush()).decode()
N8=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]
# ---- 全体図 ----
B=(135.70,141.65,35.03,39.52);N=(760,700)
M,X,Y=mosaic(9,135.62,141.73,34.96,39.59);land=~np.isnan(M);L=blur(land.astype(float),1);Hz=blur(np.where(land,M,0),1)/np.maximum(L,.01)
def bil(A,lo,la,z=9,X=X,Y=Y):
    x,y=px(z,lo,la);x=x-X;y=y-Y;i=np.clip(np.floor(x).astype(int),0,A.shape[1]-2);j=np.clip(np.floor(y).astype(int),0,A.shape[0]-2);u=x-i;v=y-j
    return A[j,i]*(1-u)*(1-v)+A[j,i+1]*u*(1-v)+A[j+1,i]*(1-u)*v+A[j+1,i+1]*u*v
lo,la=np.meshgrid(np.linspace(B[0],B[1],N[0]),np.linspace(B[3],B[2],N[1]))
f=bil(blur(land.astype(float),2),lo,la);h=bil(Hz,lo,la);s=(f-.5)*80;V=np.where(f>=.5,np.maximum(np.minimum(s,8)*.6,h),s)
main={'b':B,'n':N,'s':8,'d':pack(V,np.full(V.shape,8.))}
# 川：500m ほどの格子で、低い所をたどって流れを計算
R=np.where(land,M,-5.)[::1,::1];h2,w2=R.shape[0]//2*2,R.shape[1]//2*2;R=np.minimum(np.minimum(R[:h2:2,:w2:2],R[1:h2:2,:w2:2]),np.minimum(R[:h2:2,1:w2:2],R[1:h2:2,1:w2:2]));nz,nx=R.shape
seen=np.zeros((nz,nx),bool);to={};order=[];q=[];RL=R.tolist()
for j in range(nz):
    for i in range(nx):
        if RL[j][i]<=-4 or j in(0,nz-1) or i in(0,nx-1):heapq.heappush(q,(RL[j][i],j,i));seen[j,i]=True
sn=seen.tolist()
while q:
    e,j,i=heapq.heappop(q);order.append((j,i))
    for a,b in N8:
        y,x=j+a,i+b
        if 0<=y<nz and 0<=x<nx and not sn[y][x]:sn[y][x]=True;to[(y,x)]=(j,i);heapq.heappush(q,(max(e,RL[y][x]),y,x))
cell=.25;acc={p:cell for p in order}
for p in reversed(order):
    if p in to:acc[to[p]]+=acc[p]
LL=lambda j,i:ll(9,X+i*2+.5,Y+j*2+.5)
big=[p for p in order if acc[p]>260 and RL[p[0]][p[1]]>-4];ups={to[p] for p in big if p in to};done=set();riv=[]
for p in sorted([p for p in big if p not in ups],key=lambda p:-acc[p]):
    l=[p]
    while l[-1] in to and l[-1] not in done:done.add(l[-1]);l.append(to[l[-1]])
    if len(l)<10:continue
    P=np.array([LL(*c) for c in l],float);A=[acc[c] for c in l]
    for _ in range(3):P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    k=list(range(0,len(P),3))+[len(P)-1];riv.append([[round(P[m][0]-138,4),round(P[m][1]-37,4),round(math.sqrt(A[m]))] for m in k])
lake=[]   # 湖：同じ高さの続く所
for a,b in ((136.08,35.25),(140.09,37.48),(139.47,36.74),(140.38,36.04)):
    x,y=[int(round(float(v))) for v in px(9,a,b)];x-=X;y-=Y;e=np.nan_to_num(M)[y,x];q=[(y,x)];S={(y,x)}
    while q:
        j,i=q.pop()
        for u,v in N8[:4]:
            c=(j+u,i+v)
            if c not in S and 0<=c[0]<M.shape[0] and 0<=c[1]<M.shape[1] and abs(np.nan_to_num(M[c])-e)<.35 and len(S)<16000:S.add(c);q.append(c)
    print('湖',a,b,e,len(S))
    if 50<len(S)<16000:
        for j in sorted({c[0] for c in S}):
            r=sorted(c[1] for c in S if c[0]==j);p0=r[0];pv=r[0]
            for t in r[1:]+[9**9]:
                if t!=pv+1:a0,la0=ll(9,X+p0-.5,Y+j);a1,_=ll(9,X+pv+.5,Y+j);lake.append([round(float(a0)-138,4),round(float(a1)-138,4),round(float(la0)-37,4)]);p0=t
                pv=t
# ---- 道 ---- 通る所だけ決め、間は傾きのきつい所を避けてつなぐ
def road(a,b,A=Hz,z=9,OX=X,OY=Y,low=0,pad=60,mask=land):
    ax,ay=[int(round(float(v))) for v in px(z,a[0],a[1])];bx,by=[int(round(float(v))) for v in px(z,b[0],b[1])];ax-=OX;bx-=OX;ay-=OY;by-=OY
    x0=max(0,min(ax,bx)-pad);x1=min(A.shape[1]-1,max(ax,bx)+pad);y0=max(0,min(ay,by)-pad);y1=min(A.shape[0]-1,max(ay,by)+pad);G=np.where(mask[y0:y1+1,x0:x1+1],A[y0:y1+1,x0:x1+1],-999).tolist()
    s=(ay-y0,ax-x0);g=(by-y0,bx-x0);W=x1-x0;HH=y1-y0;dx=156543.03*math.cos(math.radians(a[1]))/2**z;D_={s:0};pr={};q=[(0,s)]
    while q:
        c,p=heapq.heappop(q)
        if p==g:break
        if c>D_[p]:continue
        hp=G[p[0]][p[1]]
        for u,v in N8:
            y,x=p[0]+u,p[1]+v
            if 0<=y<=HH and 0<=x<=W:
                hh=G[y][x];l=dx*(1.4142 if u and v else 1)
                w=(60 if hh<-900 or hp<-900 else 1+(abs(hh-hp)/l*14)**2) if not low else 1+low*max(0,hh-min(a[2],1e9))**2
                e=c+l*w
                if e<D_.get((y,x),1e18):D_[(y,x)]=e;pr[(y,x)]=p;heapq.heappush(q,(e,(y,x)))
    L=[g]
    while L[-1]!=s:L.append(pr[L[-1]])
    P=[tuple(map(float,ll(z,OX+x0+i,OY+y0+j))) for j,i in L[::-1]];P[0]=a[:2];P[-1]=b[:2];return P
def smooth(P,n,st):
    P=np.array(P)
    for _ in range(n):P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    k=list(range(0,len(P)-1,st))+[len(P)-1];return P[k]
exec(open(H+'/route.py',encoding='utf-8').read())
def km(P):return sum(math.hypot((b[0]-a[0])*111.32*math.cos(math.radians(a[1])),(b[1]-a[1])*110.95) for a,b in zip(P,P[1:]))
out=[];tot=0
for who,d,pts in LEGS:
    segs=[]
    for a,b in zip(pts,pts[1:]):
        boat=len(b)>3 and b[3]=='舟'
        if boat and len(b)>4:P=road((*a[:2],0),b[:2],low=.02,pad=20)      # 川舟：低い所をたどる
        elif boat:P=[(a[0]+(b[0]-a[0])*t/8,a[1]+(b[1]-a[1])*t/8) for t in range(9)]
        else:P=road(a[:2],b[:2])
        P=smooth(P,6,3 if not boat else 2);k=km(P);tot+=k*(who!='s');segs.append([int(boat),[[round(float(x)-138,4),round(float(y)-37,4)] for x,y in P],b[2]])
        if k>1.7*km([a[:2],b[:2]])+4:print('遠回り',a,b,round(k,1),round(km([a[:2],b[:2]]),1))
    out.append([who,d,segs])
print('全行程 km',round(tot))
# ---- 名所 ---- 真ん中ほど細かい格子。x(u)=R(ku+(1-k)u^5)
PO={}
for n,(clo,cla,R,k) in PL.items():
    m=301 if n=='kisakata' else 241 if n in('matsushima','mogami','oyashirazu') else 201;u=np.linspace(-1,1,m);x=R*(k*u+(1-k)*u**5);kx=111.32*math.cos(math.radians(cla));lo,la=np.meshgrid(clo+x/kx,cla-x/110.95)
    r=np.maximum(np.abs(x)[None,:],np.abs(x)[:,None]);sp=np.gradient(x);cs=np.maximum(sp[None,:],sp[:,None])
    A9=bil(Hz*0+np.where(land,M,-12.),np.clip(lo,B[0],B[1]),np.clip(la,B[2],B[3]));RR=min(R,26);A=A9
    w=r<RR
    def sub(z,rad):
        ii=np.where(np.abs(x)<=rad)[0];s=slice(ii[0],ii[-1]+1);return s,samp(z,lo[s,s],la[s,s],-12.)
    s,a=sub(11,RR);A=A.copy();A[s,s]=a;rf=4.4 if n in('matsushima','mogami') else 3.
    s,a=sub(14,min(rf,R));t=np.clip((min(rf,R)-r[s,s])/.5,0,1);A[s,s]=A[s,s]*(1-t)+a*t
    if n=='kisakata':
        s,_=sub(14,2.3);M5,X5,Y5=mosaic(15,lo[s,s].min(),lo[s,s].max(),la[s,s].min(),la[s,s].max());ml=np.isnan(M5);base=samp(14,*np.meshgrid(ll(15,X5+np.arange(M5.shape[1]),0)[0],ll(15,0,Y5+np.arange(M5.shape[0]))[1]),-12.);M5=np.where(ml,base,M5);a=bil(M5,lo[s,s],la[s,s],15,X5,Y5);t=np.clip((2.3-r[s,s])/.3,0,1);A[s,s]=A[s,s]*(1-t)+a*t
    st=(.2 if n=='kisakata' else .5)*np.maximum(1,(cs/.02));PO[n]={'c':[clo,cla],'R':R,'k':k,'m':m,'q':.2 if n=='kisakata' else .5,'d':pack(A,st),'w':[]}
    for a,b,wd in RIVERS.get(n,[]):
        q=.02;Mz,X4,Y4=mosaic(14,min(a[0],b[0])-q,max(a[0],b[0])+q,min(a[1],b[1])-q,max(a[1],b[1])+q);P=smooth(road((*a,0 if n!='yamadera' and n!='nikko' else -1),b,np.nan_to_num(Mz),14,X4,Y4,low=.02,pad=200,mask=~np.isnan(Mz)) if n not in('yamadera','nikko') else road(a,b,np.nan_to_num(Mz)*1.,14,X4,Y4,pad=150,mask=~np.isnan(Mz)),8,4);PO[n]['w'].append([wd,[[round(float(p[0]-clo)*1e3,2),round(float(p[1]-cla)*1e3,2)] for p in P]])
    print(n,m,len(PO[n]['d']),'中心の間隔 m',round(float(sp[m//2])*1000,1),'高さ',round(float(A[m//2,m//2]),1),'最高',round(float(A.max())))
js='/* 自動生成（make-terrain.py）。出典：国土地理院ウェブサイト「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成。川筋と街道は、この標高から計算した概略 */\n'
js+='const TERRAIN='+json.dumps({'main':main,'rivers':riv,'lakes':lake,'legs':out,'places':PO},separators=(',',':'),ensure_ascii=False)+';\n'
open(H+'/terrain.js','w',encoding='utf-8',newline='\n').write(js);print(len(js),'main',len(main['d']),'川',len(riv),'道',len(json.dumps(out)))
