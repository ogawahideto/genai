# 地理院タイル（標高タイル DEM10B・ズーム9）を加工して、日本列島の地形と海岸線 terrain.js を作る
# 使い方: python make-terrain.py タイルのフォルダ [nansei]   nansei をつけると南西諸島（平戸から与那国島まで）の terrain2.js だけを作る
#            （t/9_{x}_{y}.png）。元のタイルは Git に入れない
import sys,os,json,zlib,base64,math
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H+'/../oku')
from dem import *
B=(128.5,146.0,30.9,45.6);N=(3326,3412);S=10   # 経度・緯度の範囲、格子（約480m）、高さの刻み(m)
if NS:=sys.argv[2:]==['nansei']:   # 日本列島の格子を、同じ間隔のまま西と南へのばした所
    e,n=(B[1]-B[0])/(N[0]-1),(B[3]-B[2])/(N[1]-1);B=(B[0]-1121*e,B[0]+664*e,B[3]-5035*n,B[3]-2692*n);N=(1786,2344)
def pack(q):   # 上と左から予想した値との差を並べ、deflate で縮める
    p=np.pad(q,((1,0),(1,0)));pr=p[:-1,1:]+p[1:,:-1]-p[:-1,:-1];pr=np.where((p[:-1,1:]==0)&(p[1:,:-1]==0),0,pr);d=q-pr;z=np.where(d>=0,d*2,-d*2-1)
    lo=np.minimum(z,255).astype(np.uint8).ravel();hi=z.ravel()[z.ravel()>=255]-255;b=lo.tobytes()+hi.astype('<u2').tobytes()
    c=zlib.compressobj(9,zlib.DEFLATED,-15,9);return base64.b64encode(c.compress(b)+c.flush()).decode()
M,X,Y=mosaic(9,B[0]+.01,B[1]-.01,B[2]+.01,B[3]-.01);land=~np.isnan(M);L1=blur(land.astype(float),1);Hz=blur(np.where(land,M,0),1)/np.maximum(L1,.01)
lo=np.linspace(B[0],B[1],N[0]);la=np.linspace(B[3],B[2],N[1])
x,_=px(9,lo,36.);_,y=px(9,140.,la);x=x-X;y=y-Y;i=np.clip(np.floor(x).astype(int),0,M.shape[1]-2);j=np.clip(np.floor(y).astype(int),0,M.shape[0]-2);u=np.clip(x-i,0,1)[None];v=np.clip(y-j,0,1)[:,None]
def bil(A):
    t=A[j];b=A[j+1];return (t[:,i]*(1-u)+t[:,i+1]*u)*(1-v)+(b[:,i]*(1-u)+b[:,i+1]*u)*v
f=bil(L1);h=bil(np.where(L1>.02,Hz,0));q=np.where(f>=.5,np.maximum(1,np.round(h/S)),0).astype(int)
print('格子',q.shape,'最高',q.max()*S,'陸',round((q>0).mean(),3))
if __name__=='__main__' and NS:
    d=pack(q);print(len(d)//1024,'KB');open(H+'/terrain2.js','w',encoding='utf8',newline='\n').write('/* make-terrain.py で作った南西諸島の地形：国土地理院「地理院タイル」（標高）を加工 */\nconst TERRAIN2='+json.dumps({'b':B,'n':N,'s':S,'d':d},separators=(',',':'))+';\n')
elif __name__=='__main__':
    # 利根川の広い河口で銚子が島にならないよう、川をうめてからたどる
    gx,gy=np.meshgrid(lo,la);f=np.where((gx>140.55)&(gx<140.835)&(gy>35.74)&(gy<35.86+(140.835-gx)*.35),1.,f)
    np.save(D+'/f.npy',blur(f,5).astype('f4'));np.save(D+'/q.npy',q.astype('i2'))
    # 海岸線（なめらかにした陸の割合が 0.5 の線）をたどる
    F=np.load(D+'/f.npy')
    # なめらかにする前の細い半島が切れないよう、少し低い値で切る
    T=.46;G=F>T;seg={}
    def pt(e):
        a,b,h=e
        if h:t=(T-F[b,a])/(F[b,a+1]-F[b,a]);return (a+t,b)
        t=(T-F[b,a])/(F[b+1,a]-F[b,a]);return (a,b+t)
    c=G[:-1,:-1]*1+G[:-1,1:]*2+G[1:,1:]*4+G[1:,:-1]*8
    # 陸を右に見て進む向き。辺 0上 1右 2下 3左
    R={1:[(3,0)],2:[(0,1)],3:[(3,1)],4:[(1,2)],5:[(3,0),(1,2)],6:[(0,2)],7:[(3,2)],8:[(2,3)],9:[(2,0)],10:[(0,1),(2,3)],11:[(2,1)],12:[(1,3)],13:[(1,0)],14:[(0,3)]}
    for b,a in zip(*np.nonzero((c>0)&(c<15))):
        E=[(a,b,1),(a+1,b,0),(a,b+1,1),(a,b,0)]
        for s,t in R[int(c[b,a])]:seg[E[s]]=E[t]
    Ls=[]
    while seg:
        s=next(iter(seg));P=[];e=s
        while e in seg:P.append(pt(e));e=seg.pop(e)
        Ls.append(np.array(P))
    Ls.sort(key=len,reverse=True)
    o=[np.stack([B[0]+p[:,0]/(N[0]-1)*(B[1]-B[0]),B[3]-p[:,1]/(N[1]-1)*(B[3]-B[2])],1) for p in Ls[:12]]
    for p in o[:8]:print(len(p),p.min(0),p.max(0))
    np.save(D+'/coast.npy',np.array(o,dtype=object),allow_pickle=True)
    d=pack(q);print(len(d)//1024,'KB');json.dump({'b':B,'n':N,'s':S,'d':d},open(D+'/terrain.json','w'),separators=(',',':'))
