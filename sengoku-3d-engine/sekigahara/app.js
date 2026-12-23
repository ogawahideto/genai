const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search),SMALL=Math.min(innerWidth,innerHeight)<600;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
const mkCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const LON0=136.465,LAT0=35.362,KX=90.85,KZ=110.95,W=(lo,la)=>[(lo+136-LON0)*KX,-(la+35-LAT0)*KZ];
const rnd=(a,b=0)=>{let n=Math.imul(a+1,374761393)+Math.imul(b+7,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};

/* ---- 標高（実測データを加工したもの。単位は km） ---- */
function decode(g){const s=atob(g.d),[nx,nz]=g.n,h=new Float32Array(nx*nz);let p=0;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){let z=0,k=0,b;do{b=s.charCodeAt(p++);z|=(b&127)<<k;k+=7;}while(b&128);const d=(z>>>1)^-(z&1),q=j*nx+i;h[q]=(i?h[q-1]:j?h[q-nx]:0)+d;}
  for(let i=0;i<h.length;i++)h[i]/=2000;const [x0,z0]=W(g.b[0]-136,g.b[3]-35),[x1,z1]=W(g.b[1]-136,g.b[2]-35);return {nx,nz,h,x0,z0,x1,z1,dx:(x1-x0)/(nx-1),dz:(z1-z0)/(nz-1)};}
const CORE=decode(TERRAIN.core),FAR=decode(TERRAIN.far);
function gridH(G,x,z){const u=clamp((x-G.x0)/G.dx,0,G.nx-1.001),v=clamp((z-G.z0)/G.dz,0,G.nz-1.001),i=u|0,j=v|0,a=u-i,b=v-j,q=j*G.nx+i,h=G.h;return (h[q]*(1-a)+h[q+1]*a)*(1-b)+(h[q+G.nx]*(1-a)+h[q+G.nx+1]*a)*b;}
for(let j=0;j<CORE.nz;j++)for(let i=0;i<CORE.nx;i++){const e=Math.min(i,j,CORE.nx-1-i,CORE.nz-1-j);if(e<10)CORE.h[j*CORE.nx+i]=lerp(gridH(FAR,CORE.x0+i*CORE.dx,CORE.z0+j*CORE.dz),CORE.h[j*CORE.nx+i],e/10);}
const inCore=(x,z)=>x>CORE.x0&&x<CORE.x1&&z>CORE.z0&&z<CORE.z1;
const heightAt=(x,z)=>inCore(x,z)?gridH(CORE,x,z):gridH(FAR,x,z);
// 地面にさえぎられずに見えるか（木は考えない）
function sees(ex,ey,ez,x,y,z){const d=Math.hypot(x-ex,z-ez),n=Math.ceil(d/.035);for(let i=1;i<n;i++){const k=i/n;if(k*d<.06)continue;if(heightAt(lerp(ex,x,k),lerp(ez,z,k))>lerp(ey,y,k))return false;}return true;}

/* ---- WebGL ---- */
const cv=$('#gl'),gl=cv.getContext('webgl2',{antialias:true});
if(!gl){$('#intro .card').innerHTML='<p>このブラウザでは3D表示（WebGL2）が使えません。別のブラウザで開いてください。</p>';throw new Error('no webgl2');}
function prog(vs,fs){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(p,o);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const U={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);U[a.name]=gl.getUniformLocation(p,a.name);}return {p,U,a:n=>gl.getAttribLocation(p,n)};}
const LIGHT=`uniform vec3 uCam,uSun,uSunC,uAmb,uHaze; uniform vec4 uFg;
vec3 air(vec3 c,vec3 p){ float d=length(p-uCam); c=mix(c,uHaze,1.0-exp(-pow(d/uFg.w,1.6)));
 float a=exp(-clamp((uCam.y-uFg.y)/uFg.z,-1.2,30.0)),b=exp(-clamp((p.y-uFg.y)/uFg.z,-1.2,30.0)),k=(p.y-uCam.y)/uFg.z;
 float s=abs(k)<0.02?0.5*(a+b):abs((a-b)/k); return mix(c,uHaze*1.04,1.0-exp(-uFg.x*d*max(s,min(a,b)*0.6))); }
vec3 lit(vec3 c,vec3 n){ return c*(uAmb*(0.72+0.28*n.y)+uSunC*max(dot(n,uSun),0.0)); }`;
const PT=prog(`in vec3 aP,aN; uniform mat4 uVP; out vec3 vP,vN; void main(){vP=aP;vN=aN;gl_Position=uVP*vec4(aP,1.0);}`,
`in vec3 vP,vN; out vec4 o; uniform sampler2D uOv,uVs; uniform vec4 uOB,uCB; uniform float uSee; ${LIGHT} uniform vec4 uLt[8]; vec3 fl(vec3 p){vec3 s=vec3(0.0);for(int i=0;i<8;i++){vec3 d=p-uLt[i].xyz;s+=vec3(1.0,0.56,0.22)*uLt[i].w/(1.0+dot(d,d)*700.0);}return s;}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){ vec3 n=normalize(vN); vec2 q=vP.xz; float d=length(vP-uCam),a=ns(q*3.1),b=ns(q*11.0+7.0),c=ns(q*46.0),e=mix(0.5,ns(q*210.0),smoothstep(3.0,0.4,d));
 float sl=1.0-n.y, fo=smoothstep(0.012,0.040,sl+(b-0.5)*0.018);
 vec2 w2=vec2(ns(q*1.7+3.0),ns(q*1.7+19.0))*1.3; vec2 g=mat2(0.94,0.34,-0.34,0.94)*(q+w2*0.35)*15.0; float cell=h2(floor(g*vec2(1.0,1.7))); vec2 ed=abs(fract(g*vec2(1.0,1.7))-0.5); float edge=smoothstep(0.46,0.5,max(ed.x,ed.y))*smoothstep(5.0,1.5,d);
 vec3 fld=mix(vec3(0.53,0.49,0.27),vec3(0.45,0.46,0.24),cell); fld=mix(fld,vec3(0.58,0.52,0.32),step(0.85,cell)*0.55); fld=mix(fld,vec3(0.36,0.40,0.20),smoothstep(0.45,0.75,a)*0.75); fld*=0.86+0.22*c+0.10*e; fld=mix(fld,vec3(0.33,0.36,0.18),edge*0.35);
 vec3 wd=mix(vec3(0.13,0.23,0.11),vec3(0.24,0.32,0.13),b*0.7+c*0.4); wd=mix(wd,vec3(0.42,0.27,0.11),smoothstep(0.66,0.9,ns(q*23.0+31.0))*0.55); wd*=0.72+0.5*c*e+0.12;
 vec3 col=mix(fld,wd,fo);
 vec4 ov=texture(uOv,(q-uOB.xy)*uOB.zw); col=mix(col,ov.rgb/max(ov.a,0.001),ov.a);
 col=lit(col,normalize(n+vec3(c-0.5,0.0,b-0.5)*0.22*fo))+col*fl(vP);
 if(uSee>0.0){vec2 v=(q-uCB.xy)*uCB.zw; {float s=v.x>0.0&&v.x<1.0&&v.y>0.0&&v.y<1.0?texture(uVs,v).r:0.0; col=mix(mix(col,vec3(dot(col,vec3(0.33)))*vec3(0.26,0.28,0.40),uSee*0.86),col*vec3(1.14,1.08,0.86)+vec3(0.03,0.02,0.0),smoothstep(0.35,0.65,s));}}
 o=vec4(air(col,vP),1.0); }`);
const PI_=prog(`in vec3 aP,aN; in float aK; in vec4 iP; in vec4 iC; uniform mat4 uVP; uniform float uT; out vec3 vP,vN,vC; void main(){ float lv=floor((iP.w+10.0)/20.0),hd=iP.w-20.0*lv,t=lv*0.171,ct=cos(t),sn=sin(t); float c=cos(hd),s=sin(hd); vec3 p=aP*iC.w,aM=vec3(aN.x,aN.y*ct+aN.z*sn,aN.z*ct-aN.y*sn); p=vec3(p.x,p.y*ct+p.z*sn,p.z*ct-p.y*sn); p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); vN=vec3(c*aM.x+s*aM.z,aM.y,-s*aM.x+c*aM.z);
 vC=aK<0.5?mix(vec3(0.13,0.11,0.11),iC.rgb,0.34):aK<1.5?iC.rgb:aK<2.5?vec3(0.30,0.24,0.17):vec3(0.74,0.60,0.47); vP=p+iP.xyz; gl_Position=uVP*vec4(vP,1.0);}`,`in vec3 vP,vN,vC; out vec4 o; ${LIGHT} uniform vec4 uLt[8]; vec3 fl(vec3 p){vec3 s=vec3(0.0);for(int i=0;i<8;i++){vec3 d=p-uLt[i].xyz;s+=vec3(1.0,0.56,0.22)*uLt[i].w/(1.0+dot(d,d)*700.0);}return s;} void main(){o=vec4(air(lit(vC,normalize(vN))*1.1+vC*fl(vP),vP),1.0);}`);
const PTR=prog(`in vec3 aP,aN; in vec4 iP; in vec4 iC; uniform mat4 uVP; uniform vec4 uNr; out vec3 vP,vN,vC; void main(){float k=distance(iP.xyz,uNr.xyz)<uNr.w?0.0:iC.w;vP=aP*vec3(k*0.62,k,k*0.62)+iP.xyz;vN=aN;vC=iC.rgb*(0.75+0.4*aP.y);gl_Position=uVP*vec4(vP,1.0);}`,`in vec3 vP,vN,vC; out vec4 o; ${LIGHT} void main(){o=vec4(air(lit(vC,normalize(vN)),vP),1.0);}`);
const PF=prog(`in vec2 aQ; uniform mat4 uVP; uniform vec3 uO,uR,uUp; uniform vec4 uD; out vec2 vQ; out vec3 vP; out float vS; void main(){ vQ=aQ; float a=aQ.x*3.4-uD.w*3.0+aQ.y*1.6; float wv=uD.z<0.0?0.0:aQ.x; vec3 F=cross(uR,uUp); vec3 p=uD.z<0.0?uO+uR*((aQ.x-0.5)*uD.x)+uUp*((1.0-aQ.y)*uD.y):uO+uR*(aQ.x*uD.x)+uUp*(uD.y-aQ.y*uD.z)+F*sin(a)*wv*uD.x*0.16; vS=1.0-cos(a)*wv*0.15; vP=p; gl_Position=uVP*vec4(p,1.0);}`,
`in vec2 vQ; in vec3 vP; in float vS; out vec4 o; uniform sampler2D uTex; uniform vec3 uHem; uniform float uPole,uAs,uG; ${LIGHT}
void main(){ if(uPole>0.5){o=vec4(air(vec3(0.14,0.10,0.08),vP),1.0);return;} vec3 c=texture(uTex,vQ).rgb; float e=min(min(vQ.x,1.0-vQ.x),min(vQ.y,1.0-vQ.y)*uAs); c=mix(uHem,c,smoothstep(0.075,0.095,e)); c=mix(c,vec3(dot(c,vec3(0.33))),uG); c*=vS*(uAmb*0.9+uSunC*0.42+0.22); o=vec4(mix(c,air(c,vP),0.55),1.0);}`);
const PS=prog(`in vec2 aQ; in vec4 iP; in vec4 iC; uniform mat4 uVP; uniform vec3 uR,uU; out vec2 vQ; out vec4 vC; out vec3 vP; out float vD; void main(){vQ=aQ*2.0-1.0;vC=iC;vD=floor(iP.w);vP=iP.xyz+(uR*vQ.x+uU*vQ.y)*fract(iP.w);gl_Position=uVP*vec4(vP,1.0);}`,`in vec2 vQ; in vec4 vC; in vec3 vP; in float vD; out vec4 o; ${LIGHT}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float r=dot(vQ,vQ); if(r>1.0)discard; float a; vec3 c; if(vC.r>1.0){a=vC.a*pow(1.0-r,1.8);c=vC.rgb;}else{vec2 q=vQ+vD*vec2(3.7,5.3);float n=ns(q*1.7)*0.62+ns(q*3.9)*0.38;a=min(1.0,vC.a*1.45*(1.0-r)*smoothstep(1.05,0.25,r+(0.5-n)*1.5));c=vC.rgb*(uAmb+uSunC*0.6)*(0.80+0.30*n+0.10*vQ.y);} o=vec4(vC.r>1.0?c:air(c,vP),a);}`);
const PSKY=prog(`in vec2 aQ; out vec2 vQ; void main(){vQ=aQ*2.0-1.0;gl_Position=vec4(vQ,0.9999,1.0);}`,`in vec2 vQ; out vec4 o; uniform vec3 uF,uRt,uUp2,uTop,uHaze,uSun,uSunC; uniform vec4 uTn; void main(){vec3 d=normalize(uF+uRt*(vQ.x-uTn.z)*uTn.x+uUp2*(vQ.y-uTn.w)*uTn.y); float h=max(d.y,0.0); vec3 c=mix(uHaze,uTop,1.0-exp(-h*4.2)); float s=max(dot(d,uSun),0.0); c+=uSunC*(pow(s,350.0)*1.3+pow(s,9.0)*0.16); o=vec4(d.y<0.0?uHaze*mix(1.0,0.62,smoothstep(0.0,-0.35,d.y)):c,1.0);}`);
const buf=(d,t=gl.ARRAY_BUFFER,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b;};
const att=(P,n,sz,st,of,div=0)=>{const l=P.a(n);if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,sz,gl.FLOAT,false,st*4,of*4);gl.vertexAttribDivisor(l,div);};
function tex(src,o={}){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!o.pre);if(o.r8){gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,o.w,o.h,0,gl.RED,gl.UNSIGNED_BYTE,src);}else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  if(!o.r8)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.r8?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}

/* 地面 */
function groundMesh(G,skip){const v=new Float32Array(G.nx*G.nz*6),ix=[];for(let j=0;j<G.nz;j++)for(let i=0;i<G.nx;i++){const x=G.x0+i*G.dx,z=G.z0+j*G.dz,k=(j*G.nx+i)*6,q=j*G.nx+i,h=G.h,nx=(h[i?q-1:q]-h[i<G.nx-1?q+1:q])/(G.dx*2),nz=(h[j?q-G.nx:q]-h[j<G.nz-1?q+G.nx:q])/(G.dz*2),l=Math.hypot(nx,1,nz),in_=skip&&x>CORE.x0+.05&&x<CORE.x1-.05&&z>CORE.z0+.05&&z<CORE.z1-.05;
    v.set([x,h[q]-(in_?.06:0),z,nx/l,1/l,nz/l],k);if(i<G.nx-1&&j<G.nz-1){if(skip&&x>CORE.x0+.2&&x+G.dx<CORE.x1-.2&&z>CORE.z0+.2&&z+G.dz<CORE.z1-.2)continue;ix.push(q,q+G.nx,q+1,q+1,q+G.nx,q+G.nx+1);}}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);buf(v);att(PT,'aP',3,6,0);att(PT,'aN',3,6,3);buf(new Uint32Array(ix),gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(null);return {vao,n:ix.length};}
const MESH=[groundMesh(CORE),groundMesh(FAR,true)];
const OVT=(()=>{const w=SMALL?2048:3584,k=w/(FAR.x1-FAR.x0),h=Math.round((FAR.z1-FAR.z0)*k),c=mkCanvas(w,h),x=c.getContext('2d'),P=(lo,la)=>{const p=W(lo,la);return [(p[0]-FAR.x0)*k,(p[1]-FAR.z0)*k];};x.lineCap=x.lineJoin='round';
  const line=(L,wd,col)=>{x.strokeStyle=col;for(let i=1;i<L.length;i++){x.lineWidth=wd(L[i])*k;x.beginPath();x.moveTo(...P(...L[i-1]));x.lineTo(...P(...L[i]));x.stroke();}};
  for(const r of TERRAIN.rivers)line(r,p=>.010+.0035*p[2]+.012,'rgba(150,146,112,.55)');for(const r of TERRAIN.rivers)line(r,p=>.006+.0032*p[2],'rgb(62,98,118)');
  for(const r of Object.values(TERRAIN.roads)){line(r,()=>.030,'rgba(120,96,60,.45)');line(r,()=>.017,'rgb(196,168,118)');}return tex(c,{pre:true});})();

/* 兵・木・旗・煙 */
function boxTris(L){const o=[];for(const [cx,cy,cz,sx,sy,sz,k] of L)for(const [n,u,v] of [[[1,0,0],[0,0,1],[0,1,0]],[[-1,0,0],[0,0,-1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,1]],[[0,0,1],[-1,0,0],[0,1,0]],[[0,0,-1],[1,0,0],[0,1,0]]])for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const p=[0,1,2].map(i=>n[i]+u[i]*a+v[i]*b);o.push(cx+p[0]*sx/2,cy+p[1]*sy/2,cz+p[2]*sz/2,...n,k);}return new Float32Array(o);}
// 大きさ1＝背の高さ。前は -z
const MAN=boxTris([[-.09,.20,.02,.13,.40,.15,2],[.09,.20,-.03,.13,.40,.15,2],[0,.60,0,.36,.44,.22,0],[0,.42,0,.42,.10,.27,1],[0,.89,0,.17,.17,.17,3],[0,.985,0,.36,.05,.36,0],[0,1.03,0,.18,.07,.18,0],[.25,.95,-.08,.03,1.9,.03,2],[0,1.15,.15,.025,1.1,.025,2],[.12,1.45,.15,.24,.50,.02,1]]);
const NMAN=MAN.length/7,PER=SMALL?60:30,MAXM=SMALL?9000:17000;
const inst=(P,mesh,st,A,n)=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);buf(mesh);for(const [a,s,o] of A)att(P,a,s,st,o);const b=buf(new Float32Array(n*8),gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);att(P,'iP',4,8,0,1);att(P,'iC',4,8,4,1);gl.bindVertexArray(null);return {vao,b,d:new Float32Array(n*8),n:0};};
const MEN=inst(PI_,MAN,7,[['aP',3,0],['aN',3,3],['aK',1,6]],MAXM);
const TREE=(()=>{const o=[],n=5;for(const [y0,y1,r] of [[.12,.75,.5],[.45,1.05,.36]])for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,m=(a+b)/2,N=[Math.cos(m)*.86,.5,Math.sin(m)*.86];o.push(Math.cos(a)*r,y0,Math.sin(a)*r,...N,0,y1,0,...N,Math.cos(b)*r,y0,Math.sin(b)*r,...N);}return new Float32Array(o);})();
const WOOD=inst(PTR,TREE,6,[['aP',3,0],['aN',3,3]],SMALL?7000:20000);
const SMC=SMALL?1800:4200,SMK=inst(PS,new Float32Array([0,0,1,0,1,1,0,0,1,1,0,1]),2,[['aQ',2,0]],SMC);
const QV=(()=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);buf(new Float32Array([0,0,1,0,1,1,0,0,1,1,0,1]));att(PSKY,'aQ',2,2,0);gl.bindVertexArray(null);return vao;})();
const FV=(()=>{const v=[];for(let i=0;i<8;i++)for(let j=0;j<3;j++)for(const [a,b] of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]])v.push((i+a)/8,(j+b)/3);const vao=gl.createVertexArray();gl.bindVertexArray(vao);buf(new Float32Array(v));att(PF,'aQ',2,2,0);gl.bindVertexArray(null);return vao;})();
const flagTex={};function getFlag(id){if(flagTex[id])return flagTex[id];const F=id.startsWith('t:')?{t:[id.slice(2)],bg:'#f2eee2'}:FLAGS[id],r=F.t&&F.t[0].length>2?2.9:F.t&&F.t[0].length===2?2.3:1.9,h=256,w=Math.round(h/r),c=mkCanvas(w,h),x=c.getContext('2d'),fg=F.fg||'#1c1712';x.fillStyle=F.bg;x.fillRect(0,0,w,h);
  if(F.m){x.save();x.translate(w/2,h*.48);const R=w*(F.m==='dot3'?.32:.38);x.scale(R,R);MOTIF[F.m](x,fg,F.bg);x.restore();}
  if(F.t){x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';F.t.forEach((s,i)=>{const cw=w*.82/F.t.length,sz=Math.min(cw*.96,h*.88/s.length);x.font=`700 ${sz}px ${FLAG_FONT}`;[...s].forEach((q,j)=>x.fillText(q,w*.91-cw*(i+.5),s.length>1?h*.06+h*.88*(j+.5)/s.length:h*.46));});}
  return flagTex[id]={t:tex(c),r};}

/* ---- 部隊 ---- */
const st={t:4,th:'a',play:false,sp:1,sc:-1,guide:true,sel:null,eye:null,rt:0,see:false},SPEEDS=[.5,1,2,4],T0=4,T1=17;
const cam={tx:0,tz:0,d:13,yaw:0,p:.85,ey:0,ep:-.06};let fly=null;
const FOE={ieyasu:'ishida',honda:'mori',arima:'mori',yamauchi:'mori',asano:'mori',ikeda:'mori',mori:'yamauchi',kikkawa:'asano',ankokuji:'ikeda',natsuka:'ikeda',chosokabe:'ikeda',kobayakawa:'otani',wakisaka:'todo',kutsuki:'todo',ogawa:'todo',akaza:'todo',shimazu:'tsutsui',toyohisa:'tsutsui'};
const BY={};UNITS.forEach((u,i)=>{BY[u.id]=u;u.i=i;u.V={};for(const th of 'ab'){const o={...u,...(th==='b'?u.b:{})};if(th==='b'&&u.b&&!('dead' in u.b))o.dead=u.dead;const P=o.path.map(p=>[p[0],...W(p[1],p[2]),p[3]]),S=[0],M=[];for(let i=1;i<P.length;i++){S.push(S[i-1]+Math.hypot(P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]));if(P[i][3]&&P[i-1][3]){const m=M[M.length-1];if(m&&m[1]===P[i-1][0])m[1]=P[i][0];else M.push([P[i-1][0],P[i][0]]);}}o.P=P;o.S=S;o.M=M;u.V[th]=o;}});
function along(v,s){const S=v.S,P=v.P;let i=1;while(i<S.length-1&&S[i]<s)i++;if(P.length<2)return [P[0][1],P[0][2]];const k=S[i]>S[i-1]?clamp((s-S[i-1])/(S[i]-S[i-1]),0,1):1;return [lerp(P[i-1][1],P[i][1],k),lerp(P[i-1][2],P[i][2],k)];}
function arcAt(v,t){const P=v.P;if(P.length<2||t<=P[0][0])return 0;for(let i=1;i<P.length;i++)if(t<=P[i][0]){let k=(t-P[i-1][0])/(P[i][0]-P[i-1][0]);if(!P[i][3])k=k*k*(3-2*k);return lerp(v.S[i-1],v.S[i],k);}return v.S[v.S.length-1];}
function state(u,t){const v=u.V[st.th],s=arcAt(v,t),p=along(v,s),q=along(v,Math.min(s+.05,v.S[v.S.length-1])),r=along(v,Math.max(0,s-.05));let c=0;for(const m of v.M)c=Math.max(c,sstep(m[0]-.08,m[0]+.04,t)*(1-sstep(m[1],m[1]+.3,t)));
  const e=(v.eng||[]).find(e=>t>=e[0]&&t<e[1]),ro=v.rout?sstep(v.rout,v.rout+.35,t):0,moving=(arcAt(v,t+.02)-arcAt(v,t-.02))/.04,th=v.thin;
  let fr=1;for(const g of v.eng||[])fr-=.10*sstep(g[0],g[1]+.01,t);if(v.rout)fr*=lerp(1,v.dead?0:.35,sstep(v.rout+.05,v.rout+(v.dead?.7:1.3),t));if(th)fr*=lerp(1,th[2],sstep(th[0],th[1],t));
  let en=0;for(const g of v.eng||[])en=Math.max(en,sstep(g[0]-.03,g[0]+.05,t)*(1-sstep(g[1]-.02,g[1]+.07,t)));en*=1-ro;c*=1-en;
  return {u,v,s,en,x:p[0],z:p[1],dx:q[0]-r[0],dz:q[1]-r[1],col:c,eng:e&&!ro?e:null,ro,fr,moving,side:v.turn!=null&&t>=v.turn?EAST:u.side,turned:v.turn!=null&&t>=v.turn,here:t>=v.P[0][0]||v.P[0][0]<=3.01,gone:fr<.05};}
const SHOTS=BY.shimazu.V;SHOTS.a.thin=[14,15.6,.15];SHOTS.b.thin=[11.3,12.8,.15];
const C_E=rgb('#3f86dd'),C_W=rgb('#d8432f'),C_T=rgb('#b06be0'),sideCol=s=>s.turned?C_T:s.side===EAST?C_E:C_W;
let NOW=[],NM={};
function compute(){NOW=UNITS.map(u=>state(u,st.t));NM={};NOW.forEach(s=>NM[s.u.id]=s);for(const s of NOW){const f=NM[s.eng?s.eng[2]:s.en>.01?s.v.eng.reduce((a,g)=>Math.abs(g[0]-st.t)<Math.abs(a[0]-st.t)||Math.abs(g[1]-st.t)<.08?g:a)[2]:FOE[s.u.id]||(s.v.eng&&s.v.eng[0]&&s.v.eng[0][2])];let a=f?Math.atan2(-(f.x-s.x),-(f.z-s.z)):0;const mv=Math.hypot(s.dx,s.dz)>1e-4?Math.atan2(-s.dx,-s.dz):a;s.hd=(s.ro>.2||(s.moving>1.1&&!s.eng))?mv:a;s.mv=mv;s.foe=f;s.y=heightAt(s.x,s.z);}}
const CONTACT=.17,SP=PER===60?.030:.0215;
// 隊の並び。N 体数、nc 横の数、hw・hz 横と奥行きの半分
const GEO={};UNITS.forEach(u=>{const N=Math.max(3,Math.round(u.tr/PER)),nc=Math.max(3,Math.ceil(Math.sqrt(N*2.1))),rows=Math.ceil(N/nc);GEO[u.id]={N,nc,rows,hw:nc*SP/2,hz:rows*SP/2};});
// 相手とぶつかる線までの距離。押し引きで前後に揺れる
function frontOf(s,f){const a=GEO[s.u.id],b=GEO[f.u.id],D=Math.hypot(f.x-s.x,f.z-s.z),mut=f.eng&&f.eng[2]===s.u.id,gap=D-a.hz-b.hz;return gap<0?D*a.hz/(a.hz+b.hz):mut?a.hz+Math.min(gap/2,CONTACT):Math.min(D-b.hz*.9,a.hz+CONTACT);}
const sway=(s,f)=>{const q=(s.u.i+1)*(f.u.i+1),d=s.u.i<f.u.i?1:-1;return d*(.016*Math.sin(st.rt*.31+q)+.009*Math.sin(st.rt*.83+q*2));};
// 倒れた兵。戦った場所にとどまる
const FALL={};function fallen(u,i){const k=st.th+u.id+i;if(FALL[k])return FALL[k];const e=u.V[st.th].eng[i],t=Math.min(e[0]+.25,(e[0]+e[1])/2),s=state(u,t),f=state(BY[e[2]],t);s.eng=e;f.eng=(f.v.eng||[]).find(g=>t>=g[0]&&t<g[1]);return FALL[k]={x:s.x,z:s.z,hd:Math.atan2(-(f.x-s.x),-(f.z-s.z)),fr:frontOf(s,f),n:Math.round(Math.min(GEO[u.id].N*.16,60)),col:sideCol(state(u,e[0]+.01))};}
function fillMen(){const D=MEN.d,eye=eyePos(),ES=st.eye,close=ES?1:sstep(1.9,1.2,cam.d),cx=ES?eye[0]:cam.tx,cz=ES?eye[2]:cam.tz;let n=0;const sz=ES?.0031:clamp(cam.d*.0043,.0078,.0195);
  for(const s of NOW){if(!s.here||s.gone)continue;const u=s.u,{N,nc,rows}=GEO[u.id],c=Math.cos(s.hd),q=Math.sin(s.hd),col=sideCol(s),run=s.moving>.4?1:0,f=s.foe,hit=s.en>.02&&f,fr=hit?frontOf(s,f)+sway(s,f):0;const ex=close>.02&&s.col<.02&&(hit||s.ro>0)&&Math.hypot(s.x-cx,s.z-cz)<(ES?.7:1.1)?(SMALL?1:2):0;
    for(let g=0;g<=ex;g++){let lr=-1,lp=null,lh=0;const zg=g?close*Math.max(s.en,s.ro>0?1:0):1;
    for(let k=0;k<N&&n<MAXM;k++){const a=rnd(k,u.i+g*1000),b=rnd(k,u.i+50+g*1000);if(rnd(k,u.i+90+g*1000)>s.fr)continue;const i=k%nc,j=k/nc|0;let lx=(i-(nc-1)/2+(a-.5)*.5)*SP,lz=(j-(rows-1)/2+(b-.5)*.5)*SP+(g?(g*2-3)*SP*.33:0),go=0,pit=0,hop=0;
      // 前の列から順に駆け出し、ぶつかって斬り結び、いったん下がる
      if(hit&&!s.ro){const w=sstep(rows*.75+1,rows*.2,j)*s.en;if(b<w*1.15){const p0=st.rt*(.035+.02*a)+b*7+a*3,ph=p0-Math.floor(p0),up=sstep(0,.26,ph),dn=sstep(.84,1,ph);go=up*(1-dn);const r=rnd(k,u.i+130+g*1000);lx=lerp(lx,lx*.94+(r-.5)*.02,go);lz=lerp(lz,-fr+(r-.5)*.034,go);
          if(go>.95){const m=st.rt*(4.5+3*a)+a*40;lx+=Math.sin(m*.7)*.0022;lz-=Math.max(0,Math.sin(m))*.0042;pit=Math.sin(m)>.35?2:Math.sin(m)>-.2?1:0;}else if(ph<.26){pit=2;hop=1;}else hop=1;}else lz-=.006*s.en*(1+Math.sin(st.rt*.8+a*6));}
      if(s.ro){const g=s.ro*(.12+.013*Math.sqrt(N));lx=lx*(1-.4*s.ro)+(a-.5)*g*2.2;lz+=(b-.35)*g*2.8;if(s.ro<1||run){pit=2;hop=1;}}
      let x=s.x+c*lx+q*lz,z=s.z-q*lx+c*lz,hd=s.hd+(a-.5)*(s.ro?1.2:go>.95?.9:.2);
      if(s.col>0){const w=6,r=k/w|0,sr=s.s-r*SP*.95;if(sr<0){if(s.col>.5&&s.v.P[0][3])continue;}else{if(r!==lr){lr=r;lp=along(s.v,sr);const l2=along(s.v,sr+.03);lh=Math.atan2(-(l2[0]-lp[0]),-(l2[1]-lp[1]));}const o=((k%w)-2.5+(a-.5)*.6)*.0085;x=lerp(x,lp[0]+Math.cos(lh)*o,s.col);z=lerp(z,lp[1]-Math.sin(lh)*o,s.col);if(s.col>.5)hd=lh;}}
      if(ES&&Math.hypot(x-eye[0],z-eye[2])<.05)continue;
      const y=heightAt(x,z)+(run||hop?Math.abs(Math.sin(st.rt*7+a*20))*sz*.09:0),m=.86+.28*b;hd=Math.atan2(Math.sin(hd),Math.cos(hd));const o=n*8;D[o]=x;D[o+1]=y;D[o+2]=z;D[o+3]=hd+20*pit;D[o+4]=col[0]*m;D[o+5]=col[1]*m;D[o+6]=col[2]*m;D[o+7]=sz*(.92+.16*a)*zg;n++;}}}
  for(const u of UNITS)(u.V[st.th].eng||[]).forEach((e,i)=>{if(st.t<=e[0])return;const F=fallen(u,i),m=F.n*clamp((st.t-e[0])/Math.min(e[1]-e[0],2.5),0,1),c=Math.cos(F.hd),q=Math.sin(F.hd),w=GEO[u.id].hw;for(let k=0;k<m&&n<MAXM;k++){const a=rnd(k,u.i*7+i+300),b=rnd(k,u.i*7+i+340),lx=(a-.5)*2*w,lz=-F.fr+(b-.4)*.10,x=F.x+c*lx+q*lz,z=F.z-q*lx+c*lz;if(ES&&Math.hypot(x-eye[0],z-eye[2])<.03)continue;D.set([x,heightAt(x,z)+sz*.07,z,(a*37%1-.5)*6.2+180,F.col[0]*.5,F.col[1]*.5,F.col[2]*.5,sz*.9],n*8);n++;}});
  MEN.n=n;}
(function plant(){const D=WOOD.d,cap=D.length/8,keep=UNITS.filter(u=>!u.path[0][3]).map(u=>W(u.path[0][1],u.path[0][2]));let n=0;for(let k=0;k<cap*6&&n<cap;k++){const x=lerp(CORE.x0,CORE.x1,rnd(k,1)),z=lerp(CORE.z0,CORE.z1,rnd(k,2)),h=heightAt(x,z),e=.03,g=Math.hypot(heightAt(x+e,z)-heightAt(x-e,z),heightAt(x,z+e)-heightAt(x,z-e))/(2*e);if(g<.2)continue;if(keep.some(p=>Math.hypot(p[0]-x,p[1]-z)<.26))continue;
  const a=rnd(k,3),r=rnd(k,4),au=r>.86;D.set([x,h-.001,z,0,au?.50:.15+.10*a,au?.30+.1*a:.25+.10*a,au?.12:.12,.014+.013*a],n*8);n++;}
  WOOD.n=n;gl.bindBuffer(gl.ARRAY_BUFFER,WOOD.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,D);})();
// 鉄砲の一斉撃ち。隊ごとに間をおいて、横へ走るように火を吹く
const VOL=s=>4.6+2.6*rnd(s.u.i,71),volley=s=>{const c=st.rt/VOL(s)+rnd(s.u.i,72);return [Math.floor(c),(c-Math.floor(c))*VOL(s)];};
const LT=new Float32Array(32);
function fillSmoke(){const L=[],H=[],fr=v=>v-Math.floor(v),big=st.eye?.6:clamp(cam.d*.17,.42,1.15),few=SMALL?.5:1,wide=clamp(cam.d*.020-.012,.008,.085),al=st.eye?.62:1,near=clamp(.35+cam.d*.25,.45,.9),thin=clamp(.62+cam.d*.2,.72,1);
  for(const s of NOW){if(!s.here||s.gone)continue;const G=GEO[s.u.id],c=Math.cos(s.hd),q=Math.sin(s.hd),at=(lx,lz)=>[s.x+c*lx+q*lz,s.z-q*lx+c*lz];
    // 走る隊と、崩れる隊の土ぼこり
    const du=s.col<.5&&(s.moving>.5||(s.ro>.05&&s.ro<.98))?1:0;if(du&&!s.v.P[0][3]||s.ro>.05&&s.ro<.98){const n=Math.round((4+G.hw*30)*few);for(let k=0;k<n;k++){const p0=st.rt*.28+rnd(k,s.u.i+60),f=fr(p0),g=Math.floor(p0),[x,z]=at((rnd(k+g*17,s.u.i+61)-.5)*2*G.hw,(rnd(k+g*17,s.u.i+62)-.2)*G.hz*1.6);L.push([x,heightAt(x,z)+.004+f*.022,z,(.014+f*.045)*big,.66,.57,.42,.34*al*(1-f)*Math.min(1,f*8),rnd(k,g)]);}}
    if(s.en<.05||!s.foe)continue;const F=frontOf(s,s.foe)+sway(s,s.foe),[g0,age0]=volley(s),m=Math.round((5+Math.sqrt(s.u.tr)/4.2)*few),front=-Math.min(F-.012,G.hz+.02);
    for(let v=0;v<2;v++){const age=age0+v*VOL(s),g=g0-v;for(let k=0;k<m;k++){const r=rnd(k+g*29,s.u.i+20),r2=rnd(k+g*29,s.u.i+21),u=(k+.5)/m,a=age-(rnd(g,s.u.i)>.5?u:1-u)*.55-r*.3;if(a<0||a>9)continue;const f=a/9,out=.030*(1-Math.exp(-a*3.2)),[x,z]=at((u-.5+(r-.5)/m)*2*G.hw,front-out+(r2-.5)*wide),y=heightAt(x,z);
        L.push([x+f*.10,y+.007+f*.050,z-f*.03,(.011+.016*(1-Math.exp(-a*4))+f*.055)*big*(.75+.5*r2),.90,.90,.88,.72*thin*al*s.en*(1-f)**1.5*Math.min(1,a*12),r]);if(a<.16){const [hx,hz]=at((u-.5+(r-.5)/m)*2*G.hw,front-.006),j=1-a/.16;H.push([hx,y+.0065,hz,(.011+.006*r2)*big*(.6+.4*j),3.4,2.5,1.15,j*.95],[hx,y+.0065,hz,.030*big,2.6,.92,.16,j*.34]);}}}
    {const [x,z]=at(0,front);LL.push([x,heightAt(x,z)+.014,z,Math.min(3.2,.7+s.u.tr/5000)*s.en*(age0<.1?age0*10:Math.exp(-(age0-.1)*3.2))]);}
    // ぶつかる線の土ぼこりと、刃や槍の打ち合う火花
    const mix=s.foe.en>.05?1:.35,nd=Math.round((5+G.hw*46)*few*mix);for(let k=0;k<nd;k++){const p0=st.rt*(.22+.1*rnd(k,s.u.i+9))+rnd(k,s.u.i+10),f=fr(p0),g=Math.floor(p0),[x,z]=at((rnd(k+g*31,s.u.i+20)-.5)*2*G.hw,-F+(rnd(k+g*31,s.u.i+22)-.5)*.05),y=heightAt(x,z);L.push([x+f*.03,y+.004+f*.020,z,(.012+f*.036)*big,.64,.55,.41,.40*al*s.en*(1-f)*Math.min(1,f*8),rnd(k,g)]);
      if(cam.d<2.4&&!st.eye&&k%2){const p1=st.rt*2.1+rnd(k,s.u.i+12),e=fr(p1),h=Math.floor(p1),[x1,z1]=at((rnd(k+h*13,s.u.i+23)-.5)*2*G.hw,-F+(rnd(k+h*13,s.u.i+24)-.5)*.03);if(e<.14)H.push([x1,heightAt(x1,z1)+.006,z1,.0030,2.6,2.3,1.7,.9*(1-e/.14)]);}}
    // 戦場の上にたまる煙
    for(let k=0;k<Math.round(5*few);k++){const p0=st.rt*.030+rnd(k,s.u.i+40),f=fr(p0),g=Math.floor(p0),[x,z]=at((rnd(k+g*7,s.u.i+41)-.5)*2*G.hw,-F),y=heightAt(x,z);L.push([x+f*.22,y+.030+f*.075,z-f*.07,.065+f*.12,.74,.73,.70,.26*al*near*s.en*Math.sin(f*3.14),rnd(k,g+5)]);}}
  LL.sort((a,b)=>b[3]-a[3]);LT.fill(0);LL.slice(0,8).forEach((v,i)=>LT.set(v,i*4));LL.length=0;
  for(const [th,a,b,lo,la,kind] of MARKS)if(th===st.th&&kind==='smoke'&&st.t>=a&&st.t<=b){const [x,z]=W(lo,la),y=heightAt(x,z),al=sstep(a,a+.1,st.t)*(1-sstep(b-.2,b,st.t));for(let k=0;k<34;k++){const f=fr(st.rt*.055+k/34);L.push([x+f*f*.16+Math.sin(k*2.4+f*5)*.012*f,y+.01+f*.42,z-f*.05,.012+f*.075,.42+f*.25,.41+f*.25,.40+f*.25,al*.62*(1-f),rnd(k,3)]);}L.push([x,y+.012,z,.022,2.6,1.3,.45,al*.8]);}
  // 遠いものから描く。画面の奥や後ろにあるものは省く
  const e=eyePos(),R=[];for(const v of L.concat(H)){const dx=v[0]-e[0],dy=v[1]-e[1],dz=v[2]-e[2],w=dx*cF[0]+dy*cF[1]+dz*cF[2];if(w<-v[3])continue;const d=Math.hypot(dx,dy,dz);v[7]*=sstep(v[3]*.5,v[3]*2.2,d);v[9]=d-(v[4]>1?.02:0);R.push(v);}R.sort((a,b)=>b[9]-a[9]);const S=R.slice(-SMC);SMK.n=S.length;for(let i=0;i<SMK.n;i++)for(let k=0;k<8;k++)SMK.d[i*8+k]=k===3?Math.floor((S[i][8]||0)*60)+Math.min(.99,S[i][3]):S[i][k];}
const LL=[];

/* ---- 空と霧。日の出は計算上6時すぎ、日の入りは17時すぎ ---- */
const fogK=()=>{const K=st.th==='a'?[[4,.75],[5.5,1],[7.4,1],[8.2,.62],[9.2,.34],[10,.08],[10.6,0]]:[[4,.75],[5.5,1],[8.4,1],[9.4,.6],[10,.15],[10.4,0]];if(st.t>=K[K.length-1][0])return 0;let i=1;while(i<K.length-1&&K[i][0]<st.t)i++;return lerp(K[i-1][1],K[i][1],clamp((st.t-K[i-1][0])/(K[i][0]-K[i-1][0]),0,1));};
function env(){const la=35.36*Math.PI/180,de=-10.9*Math.PI/180,H=(st.t-11.64)*15*Math.PI/180,sy=Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(H),se=-Math.cos(de)*Math.sin(H),sn=Math.sin(de)*Math.cos(la)-Math.cos(de)*Math.sin(la)*Math.cos(H),day=sstep(-.14,.12,sy),lo=sstep(-.12,.02,sy)*(1-sstep(.05,.36,sy)),f=fogK(),mix=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k)),sun=sstep(-.01,.14,sy)*(1-f*.8);
  let hz=mix([.17,.20,.28],[.73,.80,.86],day),top=mix([.06,.085,.17],[.30,.49,.75],day);hz=mix(hz,[.93,.70,.50],lo*.55*(1-f*.7));hz=mix(hz,[.72,.745,.76].map(v=>v*lerp(.30,1,day)),f*.85);top=mix(top,hz,f*.55);const l=Math.max(sy,.05),m=Math.hypot(se,l,-sn);
  return {sun:[se/m,l/m,-sn/m],sunC:mix([1.0,.62,.36],[.98,.94,.84],sstep(.05,.4,sy)).map(v=>v*sun),amb:mix([.52,.60,.84],[.50,.54,.60],day).map(v=>v*(1+f*.18)),hz,top,f,day};}
let E=env();

/* ---- カメラ ---- */
let VP=new Float32Array(16),VW=1,VH=1,FOV=.72,cF,cR,cU,cE=[0,1,0],OX=0,OY=0;
function eyePos(){if(st.eye){const s=NM[st.eye];return [s.x,heightAt(s.x,s.z)+.007,s.z];}const c=Math.cos(cam.p),y=heightAt(cam.tx,cam.tz),e=[cam.tx+cam.d*Math.sin(cam.yaw)*c,y+cam.d*Math.sin(cam.p),cam.tz+cam.d*Math.cos(cam.yaw)*c];e[1]=Math.max(e[1],heightAt(e[0],e[2])+.03);return e;}
function setCam(){cE=eyePos();let f;if(st.eye){const c=Math.cos(cam.ep);f=[-Math.sin(cam.ey)*c,Math.sin(cam.ep),-Math.cos(cam.ey)*c];}else{const y=heightAt(cam.tx,cam.tz);f=[cam.tx-cE[0],y-cE[1],cam.tz-cE[2]];const l=Math.hypot(...f);f=f.map(v=>v/l);}
  const r0=Math.hypot(f[0],f[2])||1,r=[-f[2]/r0,0,f[0]/r0],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];cF=f;cR=r;cU=u;FOV=st.eye?(VW<VH?1.05:.86):.72;
  const ty=1/Math.tan(FOV/2),tx=ty*VH/VW,n=st.eye?.004:Math.max(.02,cam.d*.02),fa=60,I=$('#info').getBoundingClientRect(),ph=VW<700;OX=ph?0:-(VW-I.left)/VW;OY=ph&&!document.body.classList.contains('min')?Math.min(.5,(VH-I.top)/VH*.9):ph?.2:.08;
  const V=[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-(r[0]*cE[0]+r[1]*cE[1]+r[2]*cE[2]),-(u[0]*cE[0]+u[1]*cE[1]+u[2]*cE[2]),f[0]*cE[0]+f[1]*cE[1]+f[2]*cE[2],1],P=[tx,0,0,0,0,ty,0,0,-OX,-OY,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0];
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=P[k*4+j]*V[i*4+k];VP[i*4+j]=s;}}
function project(x,y,z){const m=VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=.001)return null;return [(m[0]*x+m[4]*y+m[8]*z+m[12])/w*VW/2+VW/2,VH/2-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*VH/2,w];}
function flyTo(c,dur=2.6){st.bt=null;const p=W(c[0],c[1]),k=VW<700?1.5:1;let dy=c[3]-cam.yaw;dy-=Math.round(dy/6.2832)*6.2832;fly={k:0,dur,a:{...cam},b:{tx:p[0],tz:p[1],d:Math.min(24,c[2]*k),yaw:cam.yaw+dy,p:c[4]}};}

/* ---- 見える範囲（標高から計算） ---- */
let VS={key:'',t:tex(new Uint8Array(CORE.nx*CORE.nz),{r8:1,w:CORE.nx,h:CORE.nz})},seeId='ieyasu';
function viewshed(){const s=NM[seeId],key=seeId+s.x.toFixed(2)+s.z.toFixed(2);if(VS.key===key)return;VS.key=key;const d=new Uint8Array(CORE.nx*CORE.nz),ey=heightAt(s.x,s.z)+.007;for(let j=0;j<CORE.nz;j++)for(let i=0;i<CORE.nx;i++){const x=CORE.x0+i*CORE.dx,z=CORE.z0+j*CORE.dz,v=sees(s.x,ey,s.z,x,CORE.h[j*CORE.nx+i]+.006,z)?255:0;d[j*CORE.nx+i]=v;}
  gl.bindTexture(gl.TEXTURE_2D,VS.t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,CORE.nx,CORE.nz,0,gl.RED,gl.UNSIGNED_BYTE,d);}

/* ---- 描画 ---- */
function common(P){gl.useProgram(P.p);const U=P.U;if(U.uVP)gl.uniformMatrix4fv(U.uVP,false,VP);if(U.uCam)gl.uniform3fv(U.uCam,cE);if(U.uNr)gl.uniform4f(U.uNr,...cE,st.eye?.16:st.bt?cam.d*.78:0);if(U['uLt[0]'])gl.uniform4fv(U['uLt[0]'],LT);if(U.uSun)gl.uniform3fv(U.uSun,E.sun);if(U.uSunC)gl.uniform3fv(U.uSunC,E.sunC);if(U.uAmb)gl.uniform3fv(U.uAmb,E.amb);if(U.uHaze)gl.uniform3fv(U.uHaze,E.hz);if(U.uFg)gl.uniform4f(U.uFg,E.f*(st.eye?15:5.5),.125,.042,st.eye?17:34);return U;}
function render(){const r=Math.min(devicePixelRatio||1,SMALL?1.6:1.75),w=Math.round(innerWidth*r),h=Math.round(innerHeight*r);VW=innerWidth;VH=innerHeight;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  E=env();setCam();fillMen();fillSmoke();gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  let U=common(PSKY);gl.depthMask(false);gl.uniform3fv(U.uF,cF);gl.uniform3fv(U.uRt,cR);gl.uniform3fv(U.uUp2,cU);gl.uniform3fv(U.uTop,E.top);const tn=Math.tan(FOV/2);gl.uniform4f(U.uTn,tn*VW/VH,tn,OX,OY);gl.bindVertexArray(QV);gl.drawArrays(gl.TRIANGLES,0,6);gl.depthMask(true);
  if(st.see&&!st.eye)viewshed();U=common(PT);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,VS.t);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,OVT);gl.uniform1i(U.uOv,0);gl.uniform1i(U.uVs,1);gl.uniform1f(U.uSee,st.see&&!st.eye?1:0);
  gl.uniform4f(U.uOB,FAR.x0,FAR.z0,1/(FAR.x1-FAR.x0),1/(FAR.z1-FAR.z0));gl.uniform4f(U.uCB,CORE.x0,CORE.z0,1/(CORE.x1-CORE.x0),1/(CORE.z1-CORE.z0));for(const m of MESH){gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0);}
  common(PTR);gl.bindVertexArray(WOOD.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,TREE.length/6,WOOD.n);
  common(PI_);gl.bindVertexArray(MEN.vao);gl.bindBuffer(gl.ARRAY_BUFFER,MEN.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,MEN.d,0,MEN.n*8);gl.drawArraysInstanced(gl.TRIANGLES,0,NMAN,MEN.n);
  drawFlags();
  U=common(PS);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform3fv(U.uR,cR);gl.uniform3fv(U.uU,cU);gl.bindVertexArray(SMK.vao);gl.bindBuffer(gl.ARRAY_BUFFER,SMK.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,SMK.d,0,SMK.n*8);gl.drawArraysInstanced(gl.TRIANGLES,0,6,SMK.n);gl.depthMask(true);gl.bindVertexArray(null);labels();}
let FB=[];
function drawFlags(){const U=common(PF);gl.bindVertexArray(FV);gl.uniform1i(U.uTex,0);gl.activeTexture(gl.TEXTURE0);const up=st.eye?[0,1,0]:(()=>{const v=[cU[0]*.6,cU[1]*.6+.4,cU[2]*.6],l=Math.hypot(...v);return v.map(q=>q/l);})();gl.uniform3fv(U.uR,cR);gl.uniform3fv(U.uUp,up);FB=[];
  for(const s of NOW){if(!s.here||s.gone||(s.v.dead&&st.t>s.v.dead+.5)||st.eye===s.u.id||(st.eye&&fogHide(s)))continue;const d=st.eye?Math.hypot(s.x-cE[0],s.z-cE[2]):cam.d,L=(st.eye?clamp(d*.040,.012,.11):clamp(d*.052,.05,.46))*(s.u.big?1:.70)*(VW<700?.8:1),g=getFlag(s.u.fl),fh=L*.72,o=[s.x,s.y,s.z],hem=sideCol(s);
    gl.uniform3fv(U.uO,o);gl.uniform1f(U.uPole,1);gl.uniform4f(U.uD,L*.022,L,-1,0);gl.drawArrays(gl.TRIANGLES,0,144);gl.uniform1f(U.uPole,0);gl.uniform3fv(U.uHem,hem);gl.uniform1f(U.uAs,g.r);gl.uniform1f(U.uG,s.ro*.8);gl.bindTexture(gl.TEXTURE_2D,g.t);gl.uniform4f(U.uD,fh/g.r,L*.98,fh,st.rt+s.u.i);gl.drawArrays(gl.TRIANGLES,0,144);
    const p=project(o[0]+up[0]*L,o[1]+up[1]*L,o[2]+up[2]*L);if(p)FB.push({s,x:p[0],y:p[1],w:p[2]});}}

/* ---- 名札 ---- */
const pool={};function tag(k){let e=pool[k];if(!e){e=pool[k]=document.createElement('div');$('#labels').append(e);if(k[0]==='u'){e.onclick=()=>pick(k.slice(1));}}return e;}
function labels(){const on={},B=[],I=$('#info').getBoundingClientRect(),H=$('#hud').getBoundingClientRect(),C=$('#ctl').getBoundingClientRect(),A=$('#cr').getBoundingClientRect(),ph=VW<700,hit=(b)=>b[0]<4||b[2]>VW-4||b[1]<4||b[3]>C.top-2||[I,H,A].some(r=>r.width&&b[0]<r.right&&b[2]>r.left&&b[1]<r.bottom&&b[3]>r.top)||B.some(r=>b[0]<r[2]&&b[2]>r[0]&&b[1]<r[3]&&b[3]>r[1]);
  const put=(k,cls,html,x,y,w,h)=>{const b=[x-w/2,y-h,x+w/2,y];if(hit(b))return false;B.push(b);on[k]=1;const e=tag(k);if(e._h!==html)e.innerHTML=e._h=html;if(e.className!==cls)e.className=cls;e.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;e.style.display='block';return true;};
  const vis=x=>!st.eye||sees(cE[0],cE[1],cE[2],x.s.x,x.s.y+.006,x.s.z);
  for(const f of FB.filter(vis).sort((a,b)=>(b.s.u.id===st.sel)-(a.s.u.id===st.sel)||(b.s.u.big||0)-(a.s.u.big||0)||b.s.u.tr-a.s.u.tr)){const s=f.s,ds=s.ro>.3?(s.v.dead?'討死':'敗走'):s.turned&&st.t<s.v.turn+1?'東軍へ':'';const n=s.u.n,sm=!s.u.big;if(st.eye&&fogHide(s))continue;put('u'+s.u.id,`tg ${s.turned?'t':s.side===EAST?'e':'w'}${sm?' sm':''}${s.u.id===st.sel?' on':''}`,n+(ds?`<i>${ds}</i>`:''),f.x,f.y-2,n.length*(sm?11:13)+14+(ds?26:0),sm?17:21);}
  for(const m of MARKS)if(m[0]===st.th&&st.t>=m[1]&&st.t<=m[2]){const p=W(m[3],m[4]),q=project(p[0],heightAt(...p)+(st.eye?.03:.05),p[1]);if(q&&(!st.eye||sees(cE[0],cE[1],cE[2],p[0],heightAt(...p)+.02,p[1])))put('m'+m[6],'mk',m[6],q[0],q[1],m[6].length*13+14,22);}
  PLACES.forEach((p,i)=>{const [x,z]=W(p[1],p[2]),y=heightAt(x,z);if(st.eye&&!sees(cE[0],cE[1],cE[2],x,y+.012,z))return;if(st.eye&&!p[3])return;const q=project(x,y+.01,z);if(q&&(!st.eye||fogT(x,y+.01,z)>.12))put('p'+i,'pl'+(p[3]?' mt':''),(p[3]?'▲':'')+p[0],q[0],q[1]+(st.eye?-4:20),p[0].length*12+12,16);});
  for(const k in pool)if(!on[k])pool[k].style.display='none';}
// 霧を通して残る光の割合（画面の計算と同じ式）
function fogT(x,y,z){const d=Math.hypot(x-cE[0],y-cE[1],z-cE[2]),Y=.125,H=.042,D=E.f*15,ex=v=>Math.exp(-clamp((v-Y)/H,-1.2,30)),a=ex(cE[1]),b=ex(y),k=(y-cE[1])/H,s=Math.abs(k)<.02?(a+b)/2:Math.abs((a-b)/k);return Math.exp(-D*d*Math.max(s,Math.min(a,b)*.6));}
const fogHide=s=>fogT(s.x,s.y+.006,s.z)<.12;

/* ---- 画面の文字 ---- */
const SC=()=>SCENES[st.th],num=n=>n.toLocaleString();
function clock(t){const h=Math.floor(t),m=Math.floor((t-h)*60+1e-6);return [h<12?'午前':'午後',`${h>12?h-12:h}:${String(m).padStart(2,'0')}`];}
let _hud='';
function hud(){const [a,b]=clock(st.t),W_=NOW.filter(s=>s.u.side===WEST),q={fight:0,still:0,turn:0,broke:0};for(const s of W_){if(s.turned)q.turn+=s.u.tr;else if(s.ro>.3||s.v.thin&&st.t>s.v.thin[0])q.broke+=s.u.tr;else if(s.eng)q.fight+=s.u.tr;else q.still+=s.u.tr;}
  const tot=q.fight+q.still+q.turn+q.broke,f=E.f,wx=st.t<6.1&&f<.9?'夜明け前':f>.7?'濃い霧':f>.3?'霧が薄れる':f>.02?'霧が晴れてくる':st.t>16.4?'夕暮れ':'晴れ間',key=[a,b,wx,q.fight,q.turn,q.broke,st.th].join();if(key===_hud)return;_hud=key;
  $('#ck').innerHTML=`<small>${a}</small>${b}`;$('#wx').textContent=wx;$('#bar').innerHTML=[['fight','戦っている'],['still','動いていない'],['turn','東軍へ寝返り'],['broke','崩れた・退いた']].map(([k])=>`<i class="${k}" style="width:${q[k]/tot*100}%"></i>`).join('');
  $('#lg').innerHTML=[['fight','戦う'],['still','動かず'],['turn','寝返り'],['broke','崩れ']].map(([k,n])=>`<span class="${k}">${n} <b>${q[k]?(q[k]/1e4).toFixed(1)+'万':'0'}</b></span>`).join('');$('#sl').value=st.t;$('#sl').style.setProperty('--p',(st.t-T0)/(T1-T0)*100+'%');}
function pick(id){st.sel=id;panel();}
function eyeList(){E=env();setCam();const seen=[],fog=[],hid=[];for(const s of NOW){if(s.u.id===st.eye||!s.here||s.gone)continue;(!sees(cE[0],cE[1],cE[2],s.x,s.y+.006,s.z)?hid:fogHide(s)?fog:seen).push(s);}return {seen,fog,hid};}
let _p='';
// 朝の陣から離れていたら、陣の名前を出さない
function whereNow(s){const c=state(s.u,st.th==='b'?9:7.9);if(Math.hypot(s.x-c.x,s.z-c.z)<.25)return s.u.id==='ieyasu'?'桃配山':s.u.place.split(' ')[0];if(s.u.id==='ieyasu'){const j=W(.470,.3658);if(Math.hypot(s.x-j[0],s.z-j[1])<.3)return '陣場野';}return st.t<9&&s.moving?'陣へ向かう途中':'陣を離れたところ';}
function panel(){let h='';const u=st.sel&&BY[st.sel],chip=s=>`<button class="c ${s.turned?'t':s.side===EAST?'e':'w'}" data-u="${s.u.id}">${s.u.n}</button>`;
  if(st.eye){const s=NM[st.eye],L=eyeList(),lo=136+(s.x/KX+LON0-136);h=`<div class="hd"><span>武将の目</span><button id="xE">地図へ戻る</button></div><h2>${s.u.n}が見た戦場</h2><p class="mt">${whereNow(s)}　標高 約${Math.round(s.y*1000)}m</p>
<p>見えている隊 <b>${L.seen.length}</b></p><div class="cs">${L.seen.map(chip).join('')||'<em>なし</em>'}</div>${L.fog.length?`<p>霧に隠れた隊 <b>${L.fog.length}</b></p><div class="cs dim">${L.fog.map(chip).join('')}</div>`:''}<p>地形にさえぎられた隊 <b>${L.hid.length}</b></p><div class="cs dim">${L.hid.map(chip).join('')||'<em>なし</em>'}</div><p class="nt">ドラッグで見回せます。今の標高データからの計算で、木立ちや建物は考えていません（すぐ手前の木は描いていません）。当時は森に隠れて見えなかった所もあるはずです。</p>`;}
  else if(u){const s=NM[u.id],v=s.v,ev=[];if(v.eng)v.eng.forEach(e=>ev.push([e[0],`${BY[e[2]].n}と戦う`]));if(v.turn)ev.push([v.turn,'東軍につく']);if(v.rout)ev.push([v.rout,v.dead?'崩れ、討たれる':'崩れて退く']);ev.sort((a,b)=>a[0]-b[0]);
    h=`<div class="hd"><span class="${s.turned?'t':s.side===EAST?'e':'w'}">${u.side}${v.turn?' → 東軍':''}</span><button id="xU">場面の説明へ</button></div><h2>${u.n}</h2><p class="mt">${u.place}　約${num(u.tr)}人（諸説あり）</p><p>${u.txt}</p>${ev.length?`<div class="ev">${ev.map(e=>`<button data-t="${e[0]}"><b>${clock(e[0]).join('')}</b>${e[1]}</button>`).join('')}</div>`:'<p class="mt">この日、戦いには加わらなかった。</p>'}<div class="ac"><button id="toE">この武将の目で見る</button><button id="toC">近くへ寄る</button></div>`;}
  else{const s=SC()[Math.max(0,st.sc)];h=`<div class="hd"><span>${st.th==='a'?'通説':'新説'}　${st.sc+1} / ${SC().length}</span></div><h2>${s.ti}</h2><p class="mt">${s.h}</p><p>${s.x}</p><div class="ac"><button id="pv" ${st.sc<1?'disabled':''}>← 前</button><button id="nx" ${st.sc>=SC().length-1?'disabled':''}>次 →</button></div>`;}
  if(h===_p)return;_p=h;const B=$('#body'),key=(st.eye?'e':'')+(st.sel||'')+st.sc+st.th;B.innerHTML=h;if(B._k!==key){B.scrollTop=0;B._k=key;}const on=(q,f)=>{const e=$(q);if(e)e.onclick=f;};
  on('#xE',()=>setEye(null));on('#xU',()=>pick(null));on('#toE',()=>setEye(u.id));on('#toC',()=>{const s=NM[u.id];free();flyTo([s.x/KX+LON0-136,-s.z/KZ+LAT0-35,1.8,cam.yaw,.5],1.6);});on('#pv',()=>goScene(st.sc-1));on('#nx',()=>goScene(st.sc+1));
  B.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{const s=NM[b.dataset.u];if(st.eye){cam.ey=Math.atan2(-(s.x-cE[0]),-(s.z-cE[2]));cam.ep=clamp(Math.atan2(s.y-cE[1],Math.hypot(s.x-cE[0],s.z-cE[2])),-.6,.4)-.02;}});B.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>seek(+b.dataset.t+.05));}

/* ---- 操作 ---- */
const sceneAt=t=>{let i=0;SC().forEach((s,k)=>{if(t>=s.t-1e-6)i=k;});return i;};
function seek(t){st.t=clamp(t,T0,T1);const i=sceneAt(st.t);if(i!==st.sc){st.sc=i;if(st.guide&&!st.eye)flyTo(SC()[i].cam);}compute();panel();}
function goScene(i){st.bt=null;st.sel=null;st.guide=true;st.sc=clamp(i,0,SC().length-1);st.t=SC()[st.sc].t;if(st.sc===SC().length-1&&!st.play)st.t+=.3;compute();if(!st.eye)flyTo(SC()[st.sc].cam);sync();panel();}
// 戦いの一覧（大きい順）と、そこへ寄る視点
const pairs=()=>{const seen={},R=[];for(const s of NOW)if(s.eng&&s.en>.2&&s.foe){const k=[s.u.id,s.foe.u.id].sort().join();if(seen[k]||s.foe.gone)continue;seen[k]=1;R.push([s.u.id,(s.u.tr+s.foe.u.tr)*(s.foe.eng&&s.foe.eng[2]===s.u.id?1:.35)]);}return R.sort((a,b)=>b[1]-a[1]).map(r=>r[0]);};
function battleView(id){const s=NM[id];if(!s||!s.foe)return null;const F=frontOf(s,s.foe),x=s.x-Math.sin(s.hd)*F,z=s.z-Math.cos(s.hd)*F,y=heightAt(x,z),d=clamp(.42+GEO[id].hw*1.25,.5,.95)*(VW<700?1.25:1);let best=null;for(const o of [1.05,-1.05,.7,-.7,1.6,-1.6])for(const p of [.27,.38,.52]){const w=s.hd+Math.PI+o,ex=x+d*Math.sin(w)*Math.cos(p),ez=z+d*Math.cos(w)*Math.cos(p),ey=y+d*Math.sin(p),ok=ey>heightAt(ex,ez)+.05&&sees(ex,ey,ez,x,y+.012,z);let t=w-cam.yaw;t-=Math.round(t/6.2832)*6.2832;const c=(ok?0:9)+p*5+Math.abs(t)*.25;if(!best||c<best.c)best={c,tx:x,tz:z,d,yaw:cam.yaw+t,p};}return best;}
function toBattle(id,dur=2.2){const b=battleView(id);if(!b)return false;st.bt=id;fly={k:0,dur,a:{...cam},b};return true;}
function nextBattle(){if(st.eye)setEye(null);if(st.see)$('#bV').click();const L=pairs();if(!L.length){const e=UNITS.flatMap(u=>(u.V[st.th].eng||[]).map(g=>g[0])).filter(t=>t>st.t).sort((a,b)=>a-b)[0];seek((e||(st.th==='a'?8:10))+.12);const M=pairs();if(M.length){st.guide=false;st.sel=null;panel();toBattle(M[0]);sync();}return;}st.guide=false;st.sel=null;panel();toBattle(L[(L.indexOf(st.bt)+1)%L.length]);sync();}
function free(){st.guide=false;st.bt=null;fly=null;sync();}
function setPlay(v){st.play=v;if(v&&st.t>=T1-.01){seek(T0);}sync();}
function setEye(id){st.bt=null;st.eye=id;st.sel=null;$('#menu').classList.remove('open');if(id){seeId=id;fly=null;const s=NM[id],f=s.foe||NM.ishida,far=id==='mori'||id==='kobayakawa';const LK={mori:[.468,.364],kobayakawa:[.460,.364],ishida:[.466,.360],ieyasu:st.t<11?[.462,.364]:null,otani:[.460,.359],shimazu:st.t<14?[.470,.366]:null}[id],g=LK?W(...LK):[f.x,f.z];cam.ey=Math.atan2(-(g[0]-s.x),-(g[1]-s.z));cam.ep=far?-.12:-.03;}else if(st.guide)flyTo(SC()[st.sc].cam,1.4);setCam();sync();panel();}
function setTh(v){if(st.th===v)return;st.bt=null;st.th=v;st.sc=-1;_hud='';ticks();seek(st.t);sync();panel();}
function sync(){$('#bP').textContent=st.play?'⏸ 停止':'▶ 再生';$('#bP').classList.toggle('on',st.play);$('#bS').textContent='×'+st.sp;$('#bG').classList.toggle('on',st.guide);$('#bB').classList.toggle('on',!!st.bt&&!st.guide);$('#tA').classList.toggle('on',st.th==='a');$('#tB').classList.toggle('on',st.th==='b');$('#bE').classList.toggle('on',!!st.eye);$('#bV').classList.toggle('on',st.see);$('#bN').classList.toggle('on',SND.on);document.body.classList.toggle('eye',!!st.eye);}
function ticks(){$('#tk').innerHTML=SC().map((s,i)=>`<i style="left:${(s.t-T0)/(T1-T0)*100}%" title="${s.ti}" data-i="${i}"></i>`).join('');$('#tk').querySelectorAll('i').forEach(e=>e.onclick=()=>goScene(+e.dataset.i));}
// 音。鉄砲は一斉撃ちに合わせ、遠いほど小さく、こもって遅れて届く
const SND={on:false,ac:null,g:{},cry:null,nd:0,
  noise(t,len,type,fq,q,v,out){const o=this.ac.createBufferSource(),f=this.ac.createBiquadFilter(),g=this.ac.createGain();o.buffer=this.nb;f.type=type;f.frequency.value=fq;f.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0004,t+len);o.connect(f).connect(g).connect(out||this.out);o.start(t,Math.random()*1.4,len+.05);},
  thump(t,f0,len,v){const o=this.ac.createOscillator(),g=this.ac.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f0*.45,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0004,t+len);o.connect(g).connect(this.out);o.start(t);o.stop(t+len+.05);},
  go(){if(!this.ac)return;const T=this.ac.currentTime,play=this.on&&st.play;let mel=0;
    if(play)for(const s of NOW){if(s.en<.2||!s.here)continue;const d=Math.hypot(s.x-cE[0],s.y-cE[1],s.z-cE[2]),k=1/(1+d*d*.7);mel+=s.u.tr/9000*k;const g=volley(s)[0];if(this.g[s.u.id]===g)continue;const old=this.g[s.u.id]!=null;this.g[s.u.id]=g;if(!old)continue;const n=Math.min(9,3+s.u.tr/1500|0),t0=T+Math.min(d,4)*.22,fc=2600/(1+d*.9);for(let i=0;i<n;i++)this.noise(t0+i/n*.55+Math.random()*.12,.10+.10*Math.random(),'lowpass',fc*(.7+.6*Math.random()),.6,.30*k);this.noise(t0+.05,1.1,'lowpass',240,.5,.34*k);this.thump(t0,95,.32,.30*k);}
    const v=play?Math.min(.16,mel*.05)*(.75+.25*Math.sin(T*.9)):0;for(const c of this.cry)c.gain.setTargetAtTime(v,T,.35);
    if(play&&mel>.05&&T>this.nd){this.nd=T+(this.b=((this.b||0)+1)%4,this.b===3?.95:this.b===2?.32:.62);this.thump(T+.02,74,.42,Math.min(.30,.10+mel*.06));}},
  toggle(){this.on=!this.on;if(this.on){if(!this.ac){const A=this.ac=new (window.AudioContext||window.webkitAudioContext)();this.nb=A.createBuffer(1,A.sampleRate*3,A.sampleRate);const d=this.nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const c=A.createDynamicsCompressor(),m=A.createGain();m.gain.value=.8;m.connect(c).connect(A.destination);this.out=m;
      // 鬨の声：雑音を声の高さの帯で通し、ゆっくり揺らす
      this.cry=[[330,5,1.3],[620,6,1],[1050,7,.45]].map(([f,q,w],i)=>{const o=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain(),x=A.createGain(),l=A.createOscillator(),lg=A.createGain();o.buffer=this.nb;o.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;l.frequency.value=.35+i*.17;lg.gain.value=f*.12;l.connect(lg).connect(b.frequency);l.start();x.gain.value=w*2.2;g.gain.value=0;o.connect(b).connect(x).connect(g).connect(m);o.start();return g;});}this.ac.resume();}else if(this.ac)this.ac.suspend();sync();}};
$('#bP').onclick=()=>setPlay(!st.play);$('#bS').onclick=()=>{st.sp=SPEEDS[(SPEEDS.indexOf(st.sp)+1)%SPEEDS.length];sync();};$('#bG').onclick=()=>{if(st.guide)free();else{st.guide=true;if(st.eye)setEye(null);flyTo(SC()[st.sc].cam);sync();}};$('#tA').onclick=()=>setTh('a');$('#tB').onclick=()=>setTh('b');$('#bE').onclick=()=>st.eye?setEye(null):$('#menu').classList.toggle('open');
$('#bV').onclick=()=>{st.see=!st.see;if(st.see&&st.eye)setEye(null);if(st.see&&st.sel)seeId=st.sel;$('#vn').textContent=BY[seeId].n;document.body.classList.toggle('see',st.see);sync();};$('#bN').onclick=()=>SND.toggle();$('#bB').onclick=nextBattle;$('#mn').onclick=()=>document.body.classList.toggle('min');
$('#sl').oninput=e=>{if(st.play)setPlay(false);seek(+e.target.value);};
$('#menu').innerHTML='<b>だれの目で見る？</b>'+['ieyasu','ishida','kobayakawa','mori','otani','ukita','shimazu','fukushima'].map(id=>`<button data-e="${id}">${BY[id].n}<small>${BY[id].place}</small></button>`).join('')+'<p>地図の名札を押すと、ほかの武将も選べます</p>';$('#menu').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(st.see){st.see=false;document.body.classList.remove('see');}setEye(b.dataset.e);});
const PTRS=new Map();let pd=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);PTRS.set(e.pointerId,[e.clientX,e.clientY]);pd=0;$('#menu').classList.remove('open');});
cv.addEventListener('pointermove',e=>{const p=PTRS.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(PTRS.size===1){if(st.eye){cam.ey+=dx*.0032;cam.ep=clamp(cam.ep+dy*.0032,-1.1,.7);return;}free();if(e.buttons===2||e.shiftKey)pan(dx,dy);else{cam.yaw-=dx*.005;cam.p=clamp(cam.p+dy*.005,.1,1.5);}}
  else if(PTRS.size===2){const [a,b]=[...PTRS.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(!st.eye){free();if(pd)cam.d=clamp(cam.d*pd/d,.35,24);pan(dx/2,dy/2);}pd=d;}});
for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,e=>{PTRS.delete(e.pointerId);pd=0;});cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();if(st.eye)return;free();cam.d=clamp(cam.d*Math.exp(e.deltaY*.0011),.35,24);},{passive:false});
function pan(dx,dy){const k=cam.d*.0011,c=Math.cos(cam.yaw),s=Math.sin(cam.yaw);cam.tx=clamp(cam.tx-(c*dx+s*dy)*k,FAR.x0+3,FAR.x1-3);cam.tz=clamp(cam.tz-(-s*dx+c*dy)*k,FAR.z0+3,FAR.z1-3);}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'&&e.key.startsWith('Arrow'))return;if(e.key===' '){e.preventDefault();if(document.activeElement)document.activeElement.blur();setPlay(!st.play);}else if(e.key==='ArrowRight')goScene(st.sc+1);else if(e.key==='ArrowLeft')goScene(st.sc-1);else if(e.key==='Escape'){if(st.eye)setEye(null);else pick(null);}});
$('#go').onclick=()=>{$('#intro').style.display='none';if(!SND.on)SND.toggle();setPlay(true);};$('#go2').onclick=()=>{$('#intro').style.display='none';setPlay(true);};$('#look').onclick=()=>{$('#intro').style.display='none';};

/* ---- 毎コマ ---- */
let last=performance.now(),pt=0;
function update(dt){st.rt+=dt;if(st.play&&$('#intro').style.display==='none'){const t=st.t+dt*.045*st.sp;if(t>=T1){st.t=T1;setPlay(false);}else st.t=t;const i=sceneAt(st.t);if(i!==st.sc){st.sc=i;if(!st.sel&&st.guide&&!st.eye)flyTo(SC()[i].cam);panel();}}
  compute();if(fly){fly.k=Math.min(1,fly.k+dt/fly.dur);const k=fly.k<.5?4*fly.k**3:1-(-2*fly.k+2)**3/2;for(const q of ['tx','tz','yaw','p'])cam[q]=lerp(fly.a[q],fly.b[q],k);cam.d=Math.exp(lerp(Math.log(fly.a.d),Math.log(fly.b.d),k));if(fly.k>=1)fly=null;}else if(st.guide&&st.play&&!st.eye&&!st.bt)cam.yaw+=dt*.012;
  if(st.play&&st.guide&&!st.eye&&!st.sel&&!st.see){const w=(CUTS[st.th]||[]).find(c=>st.t>=c[0]&&st.t<c[1]);if(w&&st.bt!==w[2]&&!(st.bt&&fly))toBattle(w[2],1.8);else if(!w&&st.bt)flyTo(SC()[st.sc].cam,2.2);}
  if(st.bt&&!fly){const s=NM[st.bt];if(s.en<.05){const L=pairs();if(st.guide)flyTo(SC()[st.sc].cam);else if(L.length)toBattle(L[0]);else st.bt=null,sync();}else if(s.foe){const F=frontOf(s,s.foe),k=1-Math.exp(-dt*.8);cam.tx=lerp(cam.tx,s.x-Math.sin(s.hd)*F,k);cam.tz=lerp(cam.tz,s.z-Math.cos(s.hd)*F,k);cam.yaw+=dt*.022;}}
  hud();if(st.eye&&st.rt-pt>.5){pt=st.rt;panel();}SND.go();}
function frame(n){const dt=Math.min(.05,(n-last)/1000);last=n;update(dt);render();requestAnimationFrame(frame);}
compute();ticks();if(Q.get('v')==='b'){st.th='b';ticks();}seek(+Q.get('t')||T0);fly=null;{const c=SC()[st.sc].cam,p=W(c[0],c[1]);Object.assign(cam,{tx:p[0],tz:p[1],d:Math.min(24,c[2]*(innerWidth<700?1.5:1)),yaw:c[3],p:c[4]});}
if(Q.has('t'))$('#intro').style.display='none';render();if(Q.get('eye'))setEye(Q.get('eye'));sync();panel();requestAnimationFrame(frame);
