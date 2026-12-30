# 地理院タイル（標高タイル DEM10B）を加工して、京都二千年の地形データ terrain.js を作る
# 使い方: python make-terrain.py タイルのフォルダ   （t/{z}_{x}_{y}.png＝z13）。元のタイルは Git に入れない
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
B=(135.635,135.845,34.885,35.105);N=(256,326)
M,X,Y=mosaic(13,*B);M=np.where(np.isnan(M),0,M);M=blur(M,4)
lo,la=np.meshgrid(np.linspace(B[0],B[1],N[0]),np.linspace(B[3],B[2],N[1]))
x,y=px(13,lo,la);x=x-X;y=y-Y;i=np.floor(x).astype(int);j=np.floor(y).astype(int);u=x-i;v=y-j
h=M[j,i]*(1-u)*(1-v)+M[j,i+1]*u*(1-v)+M[j+1,i]*(1-u)*v+M[j+1,i+1]*u*v
print(h.shape,h.min(),h.max());Z={'kyo':{'b':B,'n':N,'s':1.,'d':pack(h,1.)}}
s='/* make-terrain.py で作ったもの。地形：国土地理院「地理院タイル」（標高）を加工 */\nconst TERRAIN='+json.dumps(Z,separators=(',',':'))+';\n'
open(H+'/terrain.js','w',encoding='utf8',newline='\n').write(s);print(len(s)//1024,'KB')
np.save(sys.argv[1]+'/h.npy',h)
for n,a,b in [('御所',135.762,35.025),('東寺',135.747,34.980),('岡崎',135.783,35.013),('伏見',135.765,34.935),('清水',135.785,34.995),('巨椋',135.765,34.905),('上賀茂',135.752,35.060)]:print(n,h[int((B[3]-b)/(B[3]-B[2])*(N[1]-1)),int((a-B[0])/(B[1]-B[0])*(N[0]-1))])
