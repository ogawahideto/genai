# 地理院タイル（標高タイル DEM10B PNG）を加工して、小牧・長久手の地形データ terrain.js を作る。
# 使い方: python make-terrain.py タイルのフォルダ [確認用の絵を出すフォルダ]    （{z}_{x}_{y}.png。z14 と z12。足りないタイルがあれば止まる）
# 川は今の標高から水の流れを計算したもので、1584年の川筋ではない。道は通った所だけを決め、間は傾きのきつい所を避けてつないだ推定
import sys,math,heapq,base64,json,os,numpy as np
from PIL import Image,ImageDraw
D=sys.argv[1]
CB=(136.950,137.090,35.128,35.236);FB=(136.850,137.130,35.100,35.420);CN=(449,421);FN=(265,369)
def mosaic(z,B):
    n=2**z;fx=lambda lo:(lo+180)/360*n;fy=lambda la:(1-math.log(math.tan(math.radians(la))+1/math.cos(math.radians(la)))/math.pi)/2*n
    x0,x1,y0,y1=int(fx(B[0])),int(fx(B[1])),int(fy(B[3])),int(fy(B[2]));A=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            p=np.asarray(Image.open(f'{D}/{z}_{x}_{y}.png').convert('RGB')).astype(np.int64);v=p[...,0]*65536+p[...,1]*256+p[...,2]
            A[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=np.where(v<2**23,v*.01,np.where(v==2**23,0,(v-2**24)*.01))
    return A,z,x0,y0
def blur(a,n):
    for _ in range(n):
        p=np.pad(a,1,mode='edge');a=(p[:-2,1:-1]+2*p[1:-1,1:-1]+p[2:,1:-1])/4;p=np.pad(a,1,mode='edge');a=(p[1:-1,:-2]+2*p[1:-1,1:-1]+p[1:-1,2:])/4
    return a
def sampler(M,k):
    A,z,x0,y0=M;A=blur(A,k);n=2**z*256
    def f(lo,la):
        px=(lo+180)/360*n-x0*256-.5;r=np.radians(la);py=(1-np.log(np.tan(r)+1/np.cos(r))/math.pi)/2*n-y0*256-.5
        i=np.clip(np.floor(px).astype(int),0,A.shape[1]-2);j=np.clip(np.floor(py).astype(int),0,A.shape[0]-2);u=px-i;v=py-j
        return A[j,i]*(1-u)*(1-v)+A[j,i+1]*u*(1-v)+A[j+1,i]*(1-u)*v+A[j+1,i+1]*u*v
    return f
core=sampler(mosaic(14,CB),4);far=sampler(mosaic(12,FB),2)
def grid(f,B,nx,nz):
    lo,la=np.meshgrid(np.linspace(B[0],B[1],nx),np.linspace(B[3],B[2],nz));return f(lo,la)
def enc(h):   # 0.5m 刻み
    q=np.round(h*2).astype(int);o=bytearray()
    for j in range(q.shape[0]):
        for i in range(q.shape[1]):
            d=int(q[j,i]-(q[j,i-1] if i else (q[j-1,0] if j else 0)));z=(d<<1)^(d>>31)
            while z>=128:o.append(z&127|128);z>>=7
            o.append(z)
    return base64.b64encode(bytes(o)).decode()
C=grid(core,CB,*CN);F=grid(far,FB,*FN)
# 川：くぼ地を埋めながら低い方から広げ、流れの向きと集水面積を出す
RN=(620,860);R=blur(grid(far,FB,*RN),1);nx,nz=RN;cell=(FB[1]-FB[0])*91.0/(nx-1)*(FB[3]-FB[2])*110.95/(nz-1)
seen=np.zeros((nz,nx),bool);to={};order=[];q=[]
# 水の出口は西と南の端だけ。東と北の端から入る大きな川（庄内川・木曽川）は上流の広さを足す
for j in range(nz):
    for i in range(nx):
        if i==0 or j==nz-1:heapq.heappush(q,(R[j,i],j,i));seen[j,i]=True
N8=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]
while q:
    h,j,i=heapq.heappop(q);order.append((j,i))
    for a,b in N8:
        y,x=j+a,i+b
        if 0<=y<nz and 0<=x<nx and not seen[y,x]:seen[y,x]=True;to[(y,x)]=(j,i);heapq.heappush(q,(max(h,R[y,x]),y,x))
acc=np.full((nz,nx),cell)
LL=lambda j,i:(FB[0]+(FB[1]-FB[0])*i/(nx-1),FB[3]-(FB[3]-FB[2])*j/(nz-1));JI=lambda lo,la:(round((FB[3]-la)/(FB[3]-FB[2])*(nz-1)),round((lo-FB[0])/(FB[1]-FB[0])*(nx-1)))
j0,j1=JI(0,35.34)[0],JI(0,35.27)[0];p=(j0+int(np.argmin(R[j0:j1,nx-1])),nx-1);acc[p]+=520;i0,i1=JI(136.92,0)[1],JI(137.08,0)[1];p2=(0,i0+int(np.argmin(R[0,i0:i1])));acc[p2]+=4600
print('庄内川の入口',LL(*p),'木曽川の入口',LL(*p2))
for p in reversed(order):
    if p in to:acc[to[p]]+=acc[p]
riv=[];done=set();cand=sorted([(j,i) for j in range(nz) for i in range(nx) if acc[j,i]>3.2],key=lambda p:acc[p]);ups=set(to[p] for p in cand if p in to)
for p in [c for c in cand if c not in ups]:
    L=[p]
    while L[-1] in to and L[-1] not in done:done.add(L[-1]);L.append(to[L[-1]])
    if len(L)<10:continue
    P=np.array([LL(*c) for c in L]);A=[acc[c] for c in L]
    for _ in range(6):P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    k=list(range(0,len(P),4));k+=[] if k[-1]==len(P)-1 else [len(P)-1]
    riv.append([[round(P[m][0]-136,5),round(P[m][1]-35,5),round(min(60,math.sqrt(A[m])),1)] for m in k])
def road(W,f,B,n,m,st=14):
    G=grid(f,B,n,m);dx=(B[1]-B[0])*91000/(n-1);ix=lambda p:(round((B[3]-p[1])/(B[3]-B[2])*(m-1)),round((p[0]-B[0])/(B[1]-B[0])*(n-1)));out=[]
    for a,b in zip(W,W[1:]):
        s,g=ix(a),ix(b);dist={s:0};pr={};q=[(0,s)]
        while q:
            c,p=heapq.heappop(q)
            if p==g:break
            if c>dist[p]:continue
            for u,v in N8:
                y,x=p[0]+u,p[1]+v
                if 0<=y<m and 0<=x<n:
                    l=dx*math.hypot(u,v);e=c+l*(1+(abs(G[y,x]-G[p])/l*st)**2)
                    if e<dist.get((y,x),1e18):dist[(y,x)]=e;pr[(y,x)]=p;heapq.heappush(q,(e,(y,x)))
        L=[g]
        while L[-1]!=s:L.append(pr[L[-1]])
        out+=L[::-1][:-1]
    out.append(g);P=np.array([(B[0]+(B[1]-B[0])*i/(n-1),B[3]-(B[3]-B[2])*j/(m-1)) for j,i in out])
    for _ in range(12):P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    k=list(range(0,len(P),3));k+=[] if k[-1]==len(P)-1 else [len(P)-1]
    return [[round(P[t][0]-136,5),round(P[t][1]-35,5)] for t in k]
A=lambda L:[(x+136,y+35) for x,y in L]
cr=lambda L:road(A(L),core,CB,CN[0],CN[1]);fr=lambda L:road(A(L),far,FB,FN[0],FN[1])
roads={
 'ikuta':fr([(.9360,.3445),(.9690,.3126),(1.0000,.2990),(.9855,.2560)]),                      # 楽田→池之内→大草→篠木（7日）
 'kawado':fr([(.9822,.2431),(.9680,.2230),(.9900,.2120)])+cr([(.9900,.2120),(1.0105,.2100),(1.0140,.2050),(1.0260,.1990)])[1:],   # 上条→松河戸の渡し→印場→白山林（秀次）
 'noda':fr([(1.0040,.2480),(1.0050,.2400),(1.0080,.2300)])+cr([(1.0080,.2300),(1.0330,.2060),(1.0390,.1930),(1.0400,.1860),(1.0405,.1780),(1.0450,.1640)])[1:],   # 野田の渡し→長久手（堀）
 'dainichi':fr([(1.0284,.2588),(1.0330,.2480),(1.0400,.2320)])+cr([(1.0400,.2320),(1.0520,.2150),(1.0500,.1960),(1.0500,.1800),(1.0510,.1700),(1.0490,.1560),(1.0455,.1475)])[1:],   # 大日の渡し→長久手→岩崎（池田・森）
 'katsukawa':fr([(.9150,.2905),(.9300,.2560),(.9473,.2188),(.9575,.2090)])+cr([(.9575,.2090),(.9634,.2050)])[1:],   # 小牧山→勝川→小幡城
 'shitai':cr([(.9634,.2036),(.9946,.2030),(1.0120,.2010),(1.0230,.1990)]),                      # 小幡城→大森→白山林
 'hontai':cr([(.9634,.2050),(.9946,.2070),(1.0190,.2080),(1.0326,.2085),(1.0620,.2090),(1.0660,.2000),(1.0585,.1900),(1.0548,.1870)]),   # 小幡城→稲葉→権道寺山→色金山
 'hata':cr([(1.0548,.1862),(1.0520,.1820),(1.0450,.1800),(1.0425,.1790),(1.0436,.1768)]),       # 色金山→御旗山→前山
 'hiki':cr([(1.0455,.1475),(1.0490,.1560),(1.0480,.1650),(1.0465,.1705)]),                      # 岩崎→仏ヶ根
 'ryusen':fr([(.9360,.3445),(.9400,.3050),(.9510,.2743),(.9680,.2470),(.9760,.2300),(.9820,.2235)])}   # 楽田→龍泉寺（秀吉）
s='/* 自動生成（nagakute/make-terrain.py）。出典：国土地理院ウェブサイト「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成。川は今の標高から計算したもの、道は推定 */\n'
s+='const TERRAIN='+json.dumps({'core':{'b':CB,'n':CN,'d':enc(C)},'far':{'b':FB,'n':FN,'d':enc(F)},'rivers':riv,'roads':roads},separators=(',',':'))+';\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'terrain.js'),'w',encoding='utf-8',newline='\n').write(s);print(len(s),'chars rivers',len(riv),{k:len(v) for k,v in roads.items()})
if len(sys.argv)>2:
    for nm,H,B,wd in (('c',C,CB,1400),('f',F,FB,1000)):
        ht=round(wd*(B[3]-B[2])*110.95/((B[1]-B[0])*91.0));gy,gx=np.gradient(H);st=[(5,(110,160,90)),(30,(150,190,100)),(50,(200,200,120)),(70,(190,140,70)),(110,(140,90,50)),(200,(250,250,250))]
        I=np.stack([np.interp(H,[q[0] for q in st],[q[1][k] for q in st]) for k in range(3)],-1)*np.clip(1+(gx+gy)*.10,.5,1.4)[...,None];I=Image.fromarray(I.clip(0,255).astype('uint8')).resize((wd,ht));d=ImageDraw.Draw(I);W=lambda x,y:((x+136-B[0])/(B[1]-B[0])*wd,(B[3]-y-35)/(B[3]-B[2])*ht)
        for r in riv:d.line([W(p[0],p[1]) for p in r],fill=(30,80,200),width=max(1,round(r[-1][2]/4)))
        for k,r in roads.items():d.line([W(*p) for p in r],fill=(200,20,20),width=2)
        for n,x,y in [('iroganeyama',1.0545,.1865),('hatayama',1.0425,.1790),('maeyama',1.0436,.1768),('hinoki',1.0372,.1809),('shonyu',1.0478,.1746),('musashi',1.0442,.1728),('hakusan',1.0280,.1980),('iwasaki',1.0419,.1454),('obata',.9634,.2036),('ryusenji',.9839,.2237),('komakiyama',.9133,.2931),('gakuden',.9360,.3445),('inuyama',.9392,.3884),('odome',1.0284,.2588),('jojo',.9822,.2431),('gondoji',1.066,.205)]:
            x,y=W(x,y);d.ellipse([x-4,y-4,x+4,y+4],outline=(0,0,0),width=2);d.text((x+6,y-6),n,fill=(0,0,0))
        I.save(sys.argv[2]+'/ng_'+nm+'.png')
    lo=lambda x,y,f=core:round(float(f(np.array([x+136.]),np.array([y+35.]))[0]),1)
    for n,x,y in [('色金山',1.0545,.1865),('御旗山',1.0425,.1790),('前山',1.0436,.1768),('檜ヶ根',1.0372,.1809),('白山林',1.0280,.1980),('岩崎',1.0419,.1454),('小幡',.9634,.2036),('龍泉寺',.9839,.2237)]:
        b=max((lo(x+i*.0004,y+j*.0004),round(x+i*.0004,4),round(y+j*.0004,4)) for i in range(-9,10) for j in range(-9,10));print(n,lo(x,y),'近くの最高点',b)
