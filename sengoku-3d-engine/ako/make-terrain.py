# 地理院タイル（標高タイル DEM10B）を加工して、赤穂浪士の地形データ terrain.js を作る
# 使い方: python make-terrain.py タイルのフォルダ   （t/{z}_{x}_{y}.png＝z9・z14）。元のタイルは Git に入れない
import sys,os,json,zlib,base64
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H+'/../oku')
from dem import *
def pack(h,s):   # 左隣（行頭は上）との差を s の刻みで丸めて並べ、deflate で縮める
    o=bytearray();q0=np.round(h/s).astype(int)
    for j in range(h.shape[0]):
        p=q0[j-1,0] if j else 0
        for v in q0[j]:
            d=int(v-p);p=v;z=(d<<1)^(d>>31)
            while z>=128:o.append(z&127|128);z>>=7
            o.append(z)
    c=zlib.compressobj(9,zlib.DEFLATED,-15);return base64.b64encode(c.compress(bytes(o))+c.flush()).decode()
def bil(A,X,Y,lo,la,z):
    x,y=px(z,lo,la);x=x-X;y=y-Y;i=np.clip(np.floor(x).astype(int),0,A.shape[1]-2);j=np.clip(np.floor(y).astype(int),0,A.shape[0]-2);u=np.clip(x-i,0,1);v=np.clip(y-j,0,1)
    return A[j,i]*(1-u)*(1-v)+A[j,i+1]*u*(1-v)+A[j+1,i]*(1-u)*v+A[j+1,i+1]*u*v
def grid(B,N,z,n,s):
    M,X,Y=mosaic(z,B[0]-.02,B[1]+.02,B[2]-.02,B[3]+.02) if z==9 else mosaic(z,*B)
    land=~np.isnan(M);L=blur(land.astype(float),1);Hz=blur(np.where(land,M,0),n)/np.maximum(blur(land.astype(float),n),.01)
    lo,la=np.meshgrid(np.linspace(B[0],B[1],N[0]),np.linspace(B[3],B[2],N[1]));f=bil(blur(land.astype(float),2),X,Y,lo,la,z);h=bil(Hz,X,Y,lo,la,z);k=(f-.5)*(80 if z==9 else 6)
    V=np.where(f>=.5,np.maximum(np.minimum(k,8 if z==9 else 1)*.6,h),k) if z==9 else h
    print(z,V.shape,V.min(),V.max());return {'b':B,'n':N,'s':s,'d':pack(V,s)}
T={'map':grid((134.05,140.35,34.15,35.95),(720,254),9,1,10.),'edo':grid((139.717,139.822,35.618,35.708),(170,180),14,6,.5)}
s='/* make-terrain.py で作ったもの。地形：国土地理院「地理院タイル」（標高）を加工 */\nconst TERRAIN='+json.dumps(T,separators=(',',':'))+';\n'
open(H+'/terrain.js','w',encoding='utf8',newline='\n').write(s);print(len(s)//1024,'KB')
