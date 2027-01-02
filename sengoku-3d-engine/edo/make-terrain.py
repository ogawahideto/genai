# 地理院タイルを加工して、江戸・東京の地形と水面のデータ terrain.js を作る
# 使い方: python make-terrain.py タイルのフォルダ   （t/ 標高 dem_png、sw/ 明治期の低湿地、pl/ 淡色地図。いずれも 14_x_y.png）。元のタイルは Git に入れない
import sys,os,json,zlib,base64,io,math,glob
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
class nd:   # 画像のならし（外部の計算ライブラリを増やさないための小さな代わり）
    def shift(a,f):
        o=a.copy()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):o=f(o,np.roll(a,(dy,dx),(0,1)))
        return o
    def binary_dilation(a,iterations=1):
        for _ in range(iterations):a=nd.shift(a,np.logical_or)
        return a
    def binary_closing(a,iterations=1):
        a=nd.binary_dilation(a,iterations)
        for _ in range(iterations):a=nd.shift(a,np.logical_and)
        return a
    def gaussian_filter(a,s):
        r=max(1,int(round(s*.87)));a=np.asarray(a,float)
        for _ in range(3):
            for x in (0,1):
                c=np.pad(a,[(r+1,r) if i==x else (0,0) for i in (0,1)],mode='edge').cumsum(x);n=a.shape[x];a=(np.take(c,range(2*r+1,n+2*r+1),x)-np.take(c,range(0,n),x))/(2*r+1)
        return a
    def map_coordinates(a,c,order=1):
        y,x=c;i=np.minimum(y.astype(int),a.shape[0]-2);j=np.minimum(x.astype(int),a.shape[1]-2);v=y-i;u=x-j
        return (a[i,j]*(1-u)+a[i,j+1]*u)*(1-v)+(a[i+1,j]*(1-u)+a[i+1,j+1]*u)*v
H=os.path.dirname(os.path.abspath(__file__));D=sys.argv[1]
B=(139.675,139.925,35.60,35.80);N=(416,410);n=2**14*256;CW=1800
def px(lo,la):return ((lo+180)/360*n,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
x0,y0=px(B[0],B[3]);x1,y1=px(B[1],B[2]);x0,y0=int(x0),int(y0);W,HH=int(x1)-x0,int(y1)-y0
def mos(d,fill):
    M=Image.new('RGBA',(W,HH),fill)
    for f in glob.glob(f'{D}/{d}/14_*.png'):
        _,x,y=os.path.basename(f)[:-4].split('_');M.paste(Image.open(f).convert('RGBA'),(int(x)*256-x0,int(y)*256-y0))
    return np.asarray(M).astype(int)
def pack(h,s):
    o=bytearray();q0=np.round(h/s).astype(int)
    for j in range(h.shape[0]):
        p=q0[j-1,0] if j else 0
        for v in q0[j]:
            d=int(v-p);p=v;z=(d<<1)^(d>>31)
            while z>=128:o.append(z&127|128);z>>=7
            o.append(z)
    c=zlib.compressobj(9,zlib.DEFLATED,-15);return base64.b64encode(c.compress(bytes(o))+c.flush()).decode()
t=mos('t',(128,0,0,255));v=t[...,0]*65536+t[...,1]*256+t[...,2];h=np.where(v<2**23,v,v-2**24)*.01;sea=v==2**23;h[sea]=0
s=mos('sw',(0,0,0,0));near=lambda a,c,d:(np.abs(a[...,:3]-np.array(c)).max(-1)<d)&(a[...,3]>120)
mw=near(s,(147,200,255),16);tide=near(s,(208,232,255),12);marsh=near(s,(251,247,176),14)|near(s,(170,255,170),22)|near(s,(160,222,160),24)|near(s,(170,200,145),24)|near(s,(122,230,205),24)|near(s,(138,155,95),24)
# 図のない沖は海。名札や枠線で欠けた所は、ならして埋める
Y,X=np.mgrid[0:HH,0:W];lo=B[0]+(X+.5)/W*(B[1]-B[0]);la=B[3]-(Y+.5)/HH*(B[3]-B[2])
empty=s[...,3]<20;cst=px(139.8,35.6405)[1]-y0;mw|=(empty&(la<35.6407)&(lo>139.7405))|(sea&(la<35.66))
mw=nd.binary_closing(mw,iterations=2)|mw;mw=nd.binary_dilation(mw,iterations=1)
p=mos('pl',(255,255,255,255));tw=near(p,(190,210,255),14);print('淡色地図の水の割合',tw.mean());tw=nd.binary_closing(tw,iterations=3);tw|=sea
tw=nd.binary_dilation(tw,iterations=1)
def png(w,g,f):
    a=np.zeros((HH,W),'uint8');a[g]=128;im=np.zeros((HH,W,3),'uint8');im[...,2]=w*255;im[...,1]=(g&~w)*255
    q=Image.fromarray(im).resize((CW,round(CW*HH/W)),Image.BOX);q=np.asarray(q)>127;ix=(q[...,2]*1+q[...,1]*2).astype('uint8');o=Image.fromarray(ix,'P');o.putpalette([0,0,0,0,0,255,0,255,0]);b=io.BytesIO();o.save(b,'PNG',bits=2,optimize=True);open(f,'wb').write(b.getvalue());print(f,len(b.getvalue())//1024,'KB',o.size);return base64.b64encode(b.getvalue()).decode()
M=png(mw,(marsh|tide)&~mw,D+'/M.png');T=png(tw,np.zeros_like(tw),D+'/T.png')
# 陸の高さ。地盤沈下でへこんだ所と、あとから埋めた所は、低い平らな土地に戻す
low=np.maximum(h,1.2);fill=mw&(la<35.70);low[fill]=np.minimum(low[fill],1.2);g=nd.gaussian_filter(low,2.2)
# 御茶ノ水：神田川を掘る前の、本郷から駿河台へ続く台地
im=Image.new('L',(W,HH));d=ImageDraw.Draw(im);L=[(139.7553,35.7019),(139.7575,35.7016),(139.7600,35.7016),(139.7620,35.7014),(139.7633,35.7004),(139.7655,35.6997),(139.7685,35.6990)];P=[(px(*q)[0]-x0,px(*q)[1]-y0) for q in L];d.line(P,255,int(W/226*1.7),'curve');hole=np.asarray(im)>0
k=np.where(hole,0.,1.);f=g.copy();f[hole]=0
for r in (30,14,6):
    a=nd.gaussian_filter(np.where(hole,0,g),r);b=nd.gaussian_filter(k,r);f=np.where(hole,a/np.maximum(b,1e-3),g) if r==30 else np.where(hole&(b>.25),a/np.maximum(b,1e-3),f)
f=np.where(hole,nd.gaussian_filter(f,5),g);f=np.maximum(f,g)
gx,gy=np.meshgrid(np.linspace(0,W-1,N[0]),np.linspace(0,HH-1,N[1]));sm=lambda a:nd.map_coordinates(a,[gy,gx],order=1)
h0=sm(g);h1=sm(f);print('標高',h0.min(),h0.max(),'掘る前との差',(h1-h0).max(),((h1-h0)>.3).sum())
Z={'edo':{'b':B,'n':N,'s':.2,'d':pack(h0,.2)},'cut':{'n':N,'s':.2,'d':pack(h1-h0,.2)},'M':M,'T':T}
o='/* make-terrain.py で作ったもの。国土地理院「地理院タイル」（標高、明治期の低湿地、淡色地図）を加工 */\nconst TERRAIN='+json.dumps(Z,separators=(',',':'))+';\n'
open(H+'/terrain.js','w',encoding='utf8',newline='\n').write(o);print(len(o)//1024,'KB')
