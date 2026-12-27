# 地理院タイル（標高 PNG）を読む小道具。make-terrain.py から使う
import numpy as np,math,os,sys
from PIL import Image
D=sys.argv[1];C={}
def rd(f):
    if not os.path.exists(f):return np.full((256,256),np.nan)
    p=np.asarray(Image.open(f).convert('RGB')).astype(np.int64);v=p[...,0]*65536+p[...,1]*256+p[...,2]
    return np.where(v<2**23,v*.01,np.where(v==2**23,np.nan,(v-2**24)*.01))
def tile(z,x,y):
    if (z,x,y) not in C:C[z,x,y]=rd(f'{D}/t5/{x}_{y}.png' if z==15 else f'{D}/t/{z}_{x}_{y}.png')
    return C[z,x,y]
def px(z,lo,la):
    n=2**z*256;r=np.radians(la);return (np.asarray(lo)+180)/360*n-.5,(1-np.log(np.tan(r)+1/np.cos(r))/math.pi)/2*n-.5
def ll(z,x,y):
    n=2**z*256;return (x+.5)/n*360-180,np.degrees(np.arctan(np.sinh(math.pi*(1-2*(y+.5)/n))))
def mosaic(z,a,b,c,d):
    x0,y1=px(z,a,c);x1,y0=px(z,b,d);X0,X1,Y0,Y1=[int(v//256) for v in (x0,x1,y0,y1)]
    M=np.vstack([np.hstack([tile(z,x,y) for x in range(X0,X1+1)]) for y in range(Y0,Y1+1)]);return M,X0*256,Y0*256
def samp(z,lo,la,sea=0.):
    M,X,Y=mosaic(z,lo.min(),lo.max(),la.min(),la.max());M=np.where(np.isnan(M),sea,M) if sea is not None else M
    x,y=px(z,lo,la);x=x-X;y=y-Y;i=np.clip(np.floor(x).astype(int),0,M.shape[1]-2);j=np.clip(np.floor(y).astype(int),0,M.shape[0]-2);u=np.clip(x-i,0,1);v=np.clip(y-j,0,1)
    return M[j,i]*(1-u)*(1-v)+M[j,i+1]*u*(1-v)+M[j+1,i]*(1-u)*v+M[j+1,i+1]*u*v
def blur(a,n):
    for _ in range(n):
        p=np.pad(a,1,mode='edge');a=(p[:-2,1:-1]+2*p[1:-1,1:-1]+p[2:,1:-1])/4;p=np.pad(a,1,mode='edge');a=(p[1:-1,:-2]+2*p[1:-1,1:-1]+p[1:-1,2:])/4
    return a
