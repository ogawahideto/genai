# terrain.json と coast.npy から歩く道をえらび、terrain.js を書き出す： python make-route.py タイルのフォルダ
import sys,os,json,base64
D=sys.argv[1];H=os.path.dirname(os.path.abspath(__file__));os.chdir(D);sys.path.insert(0,D)
import numpy as np,math
A=[np.array(c,float) for c in np.load('coast.npy',allow_pickle=True)]
def near(P,p):
    d=(P[:,0]-p[0])**2*.65+(P[:,1]-p[1])**2;i=int(d.argmin());return i,math.sqrt(d[i])*111
def sub(P,a,b,via):
    i,j=near(P,a)[0],near(P,b)[0];f=[np.vstack([P[i:],P[:j+1]]) if j<i else P[i:j+1],(np.vstack([P[j:],P[:i+1]]) if i<j else P[j:i+1])[::-1]];return min(f,key=lambda q:near(q,via)[1])
def sm(P,k):
    Q=P.copy()
    for _ in range(k):Q[1:-1]=(Q[:-2]+2*Q[1:-1]+Q[2:])/4
    return Q
def res(P,h):
    d=np.hypot(np.diff(P[:,0])*np.cos(np.radians(P[1:,1]))*111.32,np.diff(P[:,1])*111);s=np.r_[0,d.cumsum()];n=int(s[-1]/h)+1;t=np.linspace(0,s[-1],n);return np.c_[np.interp(t,s,P[:,0]),np.interp(t,s,P[:,1])]
hk=sub(A[1],(145.83,43.385),(140.235,41.44),(143.25,41.93));hs=sub(A[0],(140.345,41.26),(129.54,33.22),(140.87,35.7))
R=res(np.vstack([res(sm(hk,40),1),res(sm(hs,40),1)]),1.);n0=len(R)
# 神崎鼻から平戸大橋を渡り、平戸島の西の端をまわって、朝日の見える岬の丘（標高約50m）まで。間隔は1km、それまでの地点はずらさない
hw=sub(A[0],(129.549,33.223),(129.3490,33.1826),(129.572,33.358));hw=np.vstack([hw[:(hw[:,1]>33.315).argmax()],[[129.566,33.325],[129.575,33.345],[129.579,33.3585],[129.567,33.3585],[129.558,33.335]],hw[len(hw)-(hw[::-1,1]>33.315).argmax():],[[129.3490,33.1826]],[[129.3500,33.1900]],[[129.3562,33.2055]]]);X=res(np.vstack([sm(np.vstack([R[-1:],hw]),12)]),1.);R=np.vstack([R,X[1:]]);np.save('route.npy',R)
print('神崎鼻',n0-1,'平戸の終点',len(R)-1)
T=json.load(open('terrain.json'));B=T['b'];q=np.c_[np.round((R[:,0]-B[0])*3000),np.round((R[:,1]-B[2])*3000)].astype('<u2');T['r']=base64.b64encode(q.tobytes()).decode()
s='/* make-terrain.py と make-route.py で作ったもの。地形：国土地理院「地理院タイル」（標高）を加工。d 高さ、r 歩く道（1kmごと） */\nconst TERRAIN='+json.dumps(T,separators=(',',':'))+';\n'
open(H+'/terrain.js','w',encoding='utf8',newline='\n').write(s);print(len(R),'km',len(s)//1024,'KB')
