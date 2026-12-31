/* ---- 小道具 ---- */
const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search),SMALL=Math.min(innerWidth,innerHeight)<600;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},norm=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],angd=(a,b)=>((a-b)%360+540)%360-180;
const cv=$('#gl'),gl=cv.getContext('webgl2',{antialias:true});
if(!gl||!window.DecompressionStream){$('#load').textContent='このブラウザでは3D表示が使えません。新しい Chrome・Edge・Safari・Firefox で開いてください。';throw new Error('unsupported');}
function prog(vs,fs){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(p,o);}
  ['aP','iA','iB','iC'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const U={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name.replace('[0]','');U[k]=gl.getUniformLocation(p,k);}return {p,U};}

/* ---- 高さ ---- 1 = 10m。海は 0 */
// 地形は2枚。日本列島と、平戸から与那国島まで。格子の間隔は同じで、飛び立つときに入れかえる
const DLO=(TERRAIN.b[1]-TERRAIN.b[0])/(TERRAIN.n[0]-1),DLA=(TERRAIN.b[3]-TERRAIN.b[2])/(TERRAIN.n[1]-1),KA=111.0,KO=111.32,EXW=3,ER=6371;let EX=EXW;   // 山の高さの強調。引きの画は3倍、寄りの画は1倍（本当の高さ）
let B0,B1,B2,B3,GW,GH,HQ=null,texH,texL,REG=-1;const REGS=[];
function region(i){if(i===REG||!REGS[i])return;REG=i;({q:HQ,tex:texH,lamp:texL}=REGS[i]);[B0,B1,B2,B3]=REGS[i].b;[GW,GH]=REGS[i].n;}
const hAt=(lo,la)=>{const x=(lo-B0)/DLO,y=(B3-la)/DLA,i=Math.floor(x),j=Math.floor(y);if(i<0||j<0||i>=GW-1||j>=GH-1)return 0;const u=x-i,v=y-j,k=j*GW+i;return ((HQ[k]*(1-u)+HQ[k+1]*u)*(1-v)+(HQ[k+GW]*(1-u)+HQ[k+GW+1]*u)*v)*.01;};   // km
async function loadTerrain(D){const [GW,GH]=D.n,b=Uint8Array.from(atob(D.d),c=>c.charCodeAt(0)),z=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()),n=GW*GH,q=new Uint16Array(n);let e=n;
  for(let j=0,k=0;j<GH;j++)for(let i=0;i<GW;i++,k++){let v=z[k];if(v===255){v+=z[e]|z[e+1]<<8;e+=2;}const d=v&1?-(v+1>>1):v>>1,a=j?q[k-GW]:0,l=i?q[k-1]:0;q[k]=d+(a||l?a+l-(i&&j?q[k-GW-1]:0):0);}
  // 半精度の小数にして送る。縮めた絵も自分で作る
  const hf=new Uint16Array(4096);for(let v=1;v<4096;v++){const x=Math.floor(Math.log2(v));hf[v]=(x+15)<<10|(v/2**x-1)*1024;}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);let w=GW,h=GH,s=q;gl.texStorage2D(gl.TEXTURE_2D,6,gl.R16F,w,h);
  for(let l=0;l<6;l++){const o=new Uint16Array(w*h);for(let i=0;i<o.length;i++)o[i]=hf[s[i]];gl.texSubImage2D(gl.TEXTURE_2D,l,0,0,w,h,gl.RED,gl.HALF_FLOAT,o);const W=w>>1,H=h>>1,r=new Uint16Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=2*j*w+2*i;r[j*W+i]=(s[k]+s[k+1]+s[k+w]+s[k+w+1]+2)>>2;}s=r;w=W;h=H;}
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);REGS.push({q,tex:t,lamp:lampTex(D.b),b:D.b,n:D.n});}
function lampTex([B0,B1,B2,B3]){const c=document.createElement('canvas');c.width=1024;c.height=1024;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,1024);g.globalCompositeOperation='lighter';for(const [lo,la,w] of LAMPS){const x=(lo-B0)/(B1-B0)*1024,y=(B3-la)/(B3-B2)*1024,r=2.5+Math.sqrt(w)*2.3,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(255,255,255,${Math.min(1,.45+w/24)})`);q.addColorStop(.4,`rgba(255,255,255,${.2+w/60})`);q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);return t;}

/* ---- 空 ---- uK：x 太陽のふちの高さ（度、水平線で0）、y 時、z 水平線の下がり（ラジアン）、w 太陽の円の半径 */
const SKY=`uniform vec3 uCam,uTop,uHaz,uGlo,uSun,uAmb,uSD; uniform vec4 uK;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float daz(vec3 d){return acos(clamp(dot(normalize(d.xz),normalize(uSD.xz)),-1.0,1.0));}
vec3 skyc(float a,float z){ float g=exp(-z*z*1.1); vec3 c=mix(mix(uHaz,uGlo,g),uTop,1.0-exp(-max(a,0.0)*mix(6.5,4.6,g))); return c+uGlo*exp(-max(a,0.0)*17.0)*exp(-z*z*3.5)*0.42; }
vec3 tone(vec3 c){ c=max(c,0.0); c=c*(1.0+c*0.10)/(1.0+c*0.62)*1.28; return pow(c,vec3(1.0/1.12)); }`;
const PS=prog(`out vec2 vQ; void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*4.0-1.0;vQ=q;gl_Position=vec4(q,0.99999,1.0);}`,`in vec2 vQ; out vec4 o; uniform vec3 uF,uR,uU; uniform vec2 uTn; ${SKY}
void main(){ vec3 d=normalize(uF+uR*vQ.x*uTn.x+uU*vQ.y*uTn.y); float a=asin(d.y)+uK.z,z=daz(d); vec3 c=skyc(a,z); float az=atan(d.x,-d.z);
 if(a>0.0){ float b=a*57.3; vec2 q=vec2(az*9.0+uK.y*3.0,b*1.15); float n=ns(q)*0.5+ns(q*vec2(2.3,2.1)+4.0)*0.3+ns(q*vec2(6.0,4.0))*0.2; float m=smoothstep(0.50,0.78,n)*smoothstep(0.6,3.0,b)*smoothstep(26.0,9.0,b); vec3 lc=mix(uTop*1.1+uHaz*0.25,uGlo*1.25+uSun*0.10,exp(-z*z*1.6)*exp(-b*0.07)); c=mix(c,lc,m*0.62);
  vec2 g=vec2(az*70.0*cos(a),b*1.25); vec2 i=floor(g); float r=h2(i+3.0); c+=vec3(0.8,0.86,1.0)*step(0.86,r)*smoothstep(0.10,0.0,length(fract(g)-0.5-(vec2(h2(i+17.0),h2(i+41.0))-0.5)*0.6))*smoothstep(-0.4,-1.6,uK.x)*smoothstep(3.0,14.0,b)*(1.0-m);
  float t=acos(clamp(dot(d,uSD),-1.0,1.0)); float q1=smoothstep(-0.05,0.9,uK.x); c+=uSun*(exp(-t*26.0)*0.55+exp(-t*8.0)*0.20)*(0.12+0.88*q1)*smoothstep(-0.8,0.0,uK.x); c=mix(c,mix(vec3(3.4,1.12,0.40),vec3(4.5,3.2,1.9),smoothstep(0.25,1.8,uK.x)),smoothstep(uK.w+0.0010,uK.w-0.0010,t)); }
 o=vec4(tone(c),1.0); }`);

/* ---- 地面と海 ---- 歩く人のまわりほど細かい、入れ子の格子 */
const NG=SMALL?176:256;
const PT=prog(`in vec2 aP; uniform sampler2D uH; uniform mat4 uVP; uniform vec2 uC,uW; uniform float uS; uniform vec4 uG; uniform vec3 uCam; uniform float uEx,uZ; uniform vec2 uB; out vec3 vP; out vec2 vT;
void main(){ vec2 T=uC+aP*uS; vT=T; vec2 u=(T+0.5)/uG.xy; float h=(u.x<0.0||u.y<0.0||u.x>1.0||u.y>1.0)?0.0:textureLod(uH,u,log2(uS)).r*0.01; float la=uB.y-T.y*uG.w; vec2 p=vec2((T.x-uW.x)*uG.z*${KO}*cos(radians(la)),(T.y-uW.y)*uG.w*${KA.toFixed(1)}); h*=mix(1.0,smoothstep(0.7,1.9,length(p)),uZ); vP=vec3(p.x,(h-(dot(p,p)-2.0*dot(p,uCam.xz))/${(2*ER).toFixed(1)})*uEx,p.y); gl_Position=uVP*vec4(vP,1.0); }`,`in vec3 vP; in vec2 vT; out vec4 o; uniform sampler2D uH,uLm; uniform vec4 uG,uIn; uniform vec4 uE; uniform vec2 uKm; uniform float uZ,uKs; uniform vec2 uB; ${SKY}
float H(vec2 T){return texture(uH,(T+0.5)/uG.xy).r;} float HL(vec2 T,float l){return textureLod(uH,(T+0.5)/uG.xy,l).r;}
void main(){ if(abs(vT.x-uIn.x)<uIn.z&&abs(vT.y-uIn.y)<uIn.z)discard;
 vec3 e=vP-uCam; float D=length(e); vec3 v=e/D; float z=daz(v),px=length(fwidth(vT)); float l=max(0.0,log2(px)); bool in_=vT.x>1.0&&vT.y>1.0&&vT.x<uG.x-2.0&&vT.y<uG.y-2.0;
 vec2 jt=(vec2(ns(vT*2.1),ns(vT*2.1+31.0))-0.5)*0.8*smoothstep(1.2,0.3,px); float hq=in_?H(vT+jt):0.0; hq*=mix(1.0,smoothstep(0.7,1.9,length(vP.xz)),uZ); float land=smoothstep(0.42-0.1*min(px,2.0),0.58+0.1*min(px,2.0),hq);
 // その地点での太陽のふちの高さ。高い所ほど早く日が当たる
 float el=uK.x+dot(vP.xz,uE.xy); float hm=max(hq,0.0)*10.0; float ef=el+0.032*sqrt(hm); float lit=smoothstep(-0.05,0.75,ef);
 vec3 c;
 if(land>0.001){ float nl=max(l,mix(2.3,0.0,smoothstep(40.0,260.0,HL(vT,2.0)*10.0))),s=max(1.0,exp2(nl)); vec2 k=uKm*s*2.0; float hx=HL(vT+vec2(s,0),nl)-HL(vT-vec2(s,0),nl),hy=HL(vT+vec2(0,s),nl)-HL(vT-vec2(0,s),nl);
  float n1=ns(vT*0.9),n2=mix(0.5,ns(vT*3.1+9.0),smoothstep(0.42,0.16,px)),n3=mix(0.5,ns(vT*9.0+5.0),smoothstep(0.15,0.05,px)); vec2 g=vec2(hx/k.x,hy/k.y)*0.01*mix(4.05,2.2,uZ); float st=length(g); g+=(vec2(n2,mix(0.5,ns(vT*3.1+50.0),smoothstep(0.42,0.16,px)))-0.5)*min(st,0.6)*0.9; vec3 n=normalize(vec3(-g.x,1.0,-g.y));
  // 山のかげ：太陽のほうへ地形をたどる
  float sh=1.0; if(lit>0.0){ vec2 dT=uE.zw; float tn=tan(radians(max(el*0.9+0.32,0.12))); float q=1.0; for(int i=0;i<${SMALL?9:16};i++){ float t=0.7*q; q*=1.33; float hh=HL(vT+dT*t,max(l,log2(t*0.12+1.0)))*0.01-t*t/12742.0; float r=hm*0.001+tn*t; sh=min(sh,1.0-smoothstep(-0.02,0.10+t*0.002,hh-r)); } }
  float la=uB.y-vT.y*uG.w,lo=uB.x+vT.x*uG.z; float js=smoothstep(-0.4,0.9,(la-35.4)*0.75-(lo-135.5)*0.62+ (lo>140.0&&la>41.2?0.7:0.0)); float sl=mix(mix(1500.0,880.0,smoothstep(33.0,36.5,la)),mix(560.0,60.0,smoothstep(40.2,42.6,la)),smoothstep(37.0,40.5,la)); sl=mix(sl,sl*0.22,js*smoothstep(34.0,36.0,la)); float sn=smoothstep(sl*0.75,sl*1.25+60.0,hm+(n1-0.5)*sl*0.5+(n3-0.5)*80.0);
  vec3 plain=mix(vec3(0.33,0.30,0.20),vec3(0.24,0.27,0.17),n2),wood=mix(vec3(0.085,0.15,0.095),vec3(0.17,0.20,0.11),n1*0.6+n3*0.4); vec3 al=mix(plain,wood,smoothstep(0.03,0.16,st+(n2-0.5)*0.05)*0.95); al=mix(al,vec3(0.30,0.28,0.25),smoothstep(1900.0,2400.0,hm)); al=mix(al,mix(vec3(0.80,0.84,0.92),vec3(1.05,0.72,0.66),lit*smoothstep(6.0,2.0,el)),sn*(0.92-0.35*smoothstep(0.35,0.9,st)));
  float w=max(dot(n,normalize(uSD+vec3(0,0.05,0))),0.0),w2=max(dot(n,normalize(uSD*vec3(1,0,1)+vec3(0,0.5,0))),0.0); vec3 L=uAmb*(0.62+0.38*n.y+0.35*w2)+uGlo*w2*w2*0.22+uSun*lit*sh*(w*2.3+0.10); c=al*L;
  float lm=texture(uLm,vT/uG.xy).r; float tw=mix(0.55,pow(ns(vT*2.3),3.0)*2.6+pow(ns(vT*4.7+7.0),4.0)*3.0,smoothstep(0.30,0.10,px)); c+=vec3(1.0,0.66,0.30)*lm*(0.10+tw*0.75)*smoothstep(260.0,40.0,hm)*smoothstep(1.0,-1.0,el)*0.95;
  // 歩く人の長いかげ
  vec2 sd=-normalize(uSD.xz),q0=vP.xz/uKs; float al1=dot(q0,sd),ac=abs(dot(q0,vec2(-sd.y,sd.x))); c*=1.0-0.55*lit*smoothstep(0.75,0.25,ac)*smoothstep(-0.2,0.3,al1)*smoothstep(15.0,3.0,al1); }
 if(land<0.999){ vec2 w=vP.xz+uW2(); float f=1.0/(1.0+D*0.02); vec2 r=vec2(ns(w*0.55+uK.y*0.5)-0.5,ns(w*0.55-uK.y*0.45+40.0)-0.5)+0.6*vec2(ns(w*1.9+uK.y)-0.5,ns(w*1.9-uK.y+13.0)-0.5); float sp=ns(w*vec2(1.3)+uK.y*1.1)*ns(w*3.7-uK.y*1.7);
  // 寄りの画では、近いほど細かい波にする
  if(uZ>0.0){ float lv=log2(70.0/max(D,0.015)),l0=floor(lv),fr=lv-l0; vec2 rr=vec2(0.0); float ss=0.0; for(int i=0;i<2;i++){ vec2 q=vP.xz*exp2(l0+float(i))*vec2(1.0); float k=i==0?1.0-fr:fr,t=uK.y*0.8; rr+=k*(vec2(ns(q*0.55+t)-0.5,ns(q*0.55-t+40.0)-0.5)+0.7*vec2(ns(q*2.3+t*1.6)-0.5,ns(q*2.3-t*1.5+13.0)-0.5)); ss+=k*ns(q*1.7+t*1.3)*ns(q*4.6-t*2.0); } r=mix(r,rr,uZ); sp=mix(sp,ss*1.15,uZ); } float fr=pow(1.0-clamp(-v.y+abs(r.y)*0.10,0.0,1.0),4.2); float ra=0.05+0.10*abs(r.x)+max(0.0,-v.y)*0.55; vec3 S=mix(vec3(0.010,0.035,0.062)+uAmb*vec3(0.05,0.10,0.13),skyc(ra,z*0.92),0.16+0.72*fr);
  float sw=mix(0.05+0.16*max(0.0,-v.y)+0.05*f,0.030+1.1*max(0.0,-v.y),uZ); float gl=exp(-z*z/(sw*sw*2.0)); float sh2=smoothstep(-0.03,0.45,el)*0.9+0.1*smoothstep(-0.5,0.0,el); S+=uSun*gl*sh2*(0.30+3.2*smoothstep(0.20,0.62,sp)*(0.35+0.65*smoothstep(1.4,0.2,px*0.5)))*0.62; S+=vec3(0.5,0.55,0.6)*uAmb*smoothstep(0.10,0.34,hq)*smoothstep(2.0,0.6,px)*0.5*(0.5+ns(w*6.0+uK.y));
  c=mix(S,c,land); }
 float fg=1.0-exp(-pow(D/mix(330.0,210.0,uZ),1.7)); c=mix(c,skyc(0.004,z),fg); o=vec4(tone(c),1.0); }`.replace('uniform vec2 uKm;','uniform vec2 uKm,uOf; vec2 uW2(){return uOf;}'));

/* ---- 人と羊 ---- 太さの違う丸を両端に置いた棒だけで組み立てる。iA 端と太さ、iB もう一方の端と太さ、iC 色 */
const PB=prog(`in vec3 aP; in vec4 iA,iB; in vec4 iC; uniform mat4 uVP; uniform vec3 uO; out vec3 vN,vC,vP; flat out float vM; void main(){ vec3 d=iB.xyz-iA.xyz; float L=length(d); vec3 y=L>1e-5?d/L:vec3(0,1,0),x=normalize(cross(y,abs(y.y)>0.95?vec3(1,0,0):vec3(0,1,0))),z=cross(x,y); vec3 n=x*aP.x+y*aP.y+z*aP.z; bool t=aP.y>0.0; vec3 p=(t?iB.xyz:iA.xyz)+n*(t?iB.w:iA.w); vN=n;vC=iC.rgb;vM=iC.w;vP=p; gl_Position=uVP*vec4(p+uO,1.0); }`,`in vec3 vN,vC,vP; flat in float vM; out vec4 o; uniform float uLit; ${SKY}
void main(){ vec3 n=normalize(vN),v=normalize(vP-uCam); float w=max(dot(n,normalize(uSD+vec3(0,0.12,0))),0.0); if(vM>0.5)n=normalize(n+(vec3(ns(vP.xy*9.0),ns(vP.yz*9.0),ns(vP.zx*9.0))-0.5)*0.9); float r=pow(1.0-max(dot(n,-v),0.0),3.0); vec3 L=uAmb*(1.15+0.55*n.y)+uGlo*(0.14+0.30*max(dot(n,normalize(uSD*vec3(1,0,1)+vec3(0,0.4,0))),0.0))+uSun*uLit*w*1.7; o=vec4(tone(vC*L+uGlo*r*0.35*(0.3+w)+uSun*uLit*r*w*0.8),1.0); }`);
/* 歩いた道。太さは画面の画素で決める */
const PL=prog(`in vec3 aP; in vec4 iA,iB; uniform mat4 uVP; uniform vec4 uR; out float vA,vE; void main(){ vec4 a=uVP*vec4(iA.xyz,1.0),b=uVP*vec4(iB.xyz,1.0); if(a.w<1.0||b.w<1.0){gl_Position=vec4(2,2,2,1);return;} vec2 p=a.xy/a.w,q=b.xy/b.w,d=(q-p)*uR.xy; d=length(d)<1e-5?vec2(1,0):normalize(d); vec4 c=mix(a,b,aP.x); float W=uR.z*clamp(70.0/c.w,0.35,1.6); c.xy+=(vec2(-d.y,d.x)*(aP.y*2.0-1.0)+d*(aP.x*2.0-1.0)*0.4)*W/uR.xy*c.w; c.z-=0.0009*c.w; gl_Position=c; vA=mix(iA.w,iB.w,aP.x); vE=aP.y*2.0-1.0; }`,`in float vA,vE; out vec4 o; uniform float uBr,uA; void main(){ o=vec4(vec3(1.0,0.78,0.34)*uBr,uA*vA*smoothstep(1.0,0.35,abs(vE))); }`);
const buf=(d,t=gl.ARRAY_BUFFER,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b;},att=(l,n,st,of,div=0)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st*4,of*4);gl.vertexAttribDivisor(l,div);};
const NOV=gl.createVertexArray();
const GRID=(()=>{const a=[],n=NG,h=n/2,x=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)a.push(i-h,j-h);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i;x.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);}const v=gl.createVertexArray();gl.bindVertexArray(v);buf(new Float32Array(a));att(0,2,2,0);buf(new Uint32Array(x),gl.ELEMENT_ARRAY_BUFFER);return {v,n:x.length};})();
/* 寄りの画の足もと。岬の草地（実際の地面ではなく、想像） */
const PF=prog(`in vec2 aP; uniform mat4 uVP; uniform vec3 uO,uDr; uniform float uKs; out vec3 vL; out float vF; ${SKY}
float hg(vec2 p){ float f=dot(p,uDr.xy),s=dot(p,vec2(-uDr.y,uDr.x)); float e=7.5+1.6*sin(s*0.23+1.0)+0.8*sin(s*0.71); return 0.20*(ns(p*0.35+7.0)-0.5)+0.06*(ns(p*1.7)-0.5)-0.012*max(0.0,abs(s)-6.0)-0.55*pow(max(0.0,f-e),1.4); }
void main(){ vec2 p=vec2(cos(aP.x),sin(aP.x))*aP.y*aP.y*46.0; float b=smoothstep(0.4,1.6,length(p)); vL=vec3(p.x,hg(p)*b,p.y); vF=dot(p,uDr.xy); gl_Position=uVP*vec4(vL*uKs+uO,1.0); }`,`in vec3 vL; in float vF; out vec4 o; uniform float uA,uSn,uLit; uniform vec3 uDr; ${SKY}
void main(){ if(h2(floor(gl_FragCoord.xy))>uA||vL.y<-7.0)discard; vec2 p=vL.xz; float n=ns(p*1.3),m=ns(p*7.0),q=ns(p*23.0); vec3 g=mix(vec3(0.27,0.23,0.13),vec3(0.40,0.33,0.19),n)*(0.6+0.5*m+0.3*q); g=mix(g,vec3(0.22,0.20,0.18),smoothstep(-0.25,-0.9,vL.y)); g=mix(g,vec3(0.80,0.84,0.93)*(0.86+0.2*q),smoothstep(0.62-uSn*0.75,0.80-uSn*0.62,n*0.6+m*0.4)*step(0.01,uSn)*smoothstep(-1.2,-0.2,vL.y));
 vec3 c=g*(uAmb*0.95+uGlo*(0.10+0.35*max(0.0,m-0.4))+uSun*uLit*(0.10+0.55*max(0.0,m-0.45))); vec2 sd=-normalize(uSD.xz); float a=dot(p,sd),w=abs(dot(p,vec2(-sd.y,sd.x))); c*=1.0-0.55*uLit*smoothstep(0.30,0.10,w)*smoothstep(-0.1,0.2,a)*smoothstep(22.0,4.0,a); o=vec4(tone(c),1.0); }`);
const FOOT=(()=>{const a=[],x=[],U=96,V=44;for(let j=0;j<=V;j++)for(let i=0;i<=U;i++)a.push(i/U*Math.PI*2,j/V);for(let j=0;j<V;j++)for(let i=0;i<U;i++){const k=j*(U+1)+i;x.push(k,k+U+1,k+1,k+1,k+U+1,k+U+2);}const v=gl.createVertexArray();gl.bindVertexArray(v);buf(new Float32Array(a));att(0,2,2,0);buf(new Uint32Array(x),gl.ELEMENT_ARRAY_BUFFER);return {v,n:x.length};})();
const BMAX=420,BALL=(()=>{const a=[],U=14,V=12,P=(i,j)=>{const t=i/U*6.2832,f=(j/V-.5)*Math.PI;return [Math.cos(f)*Math.cos(t),j*2===V?1e-6:Math.sin(f),Math.cos(f)*Math.sin(t)];};for(let j=0;j<V;j++)for(let i=0;i<U;i++)a.push(...P(i,j),...P(i,j+1),...P(i+1,j),...P(i+1,j),...P(i,j+1),...P(i+1,j+1));const v=gl.createVertexArray();gl.bindVertexArray(v);buf(new Float32Array(a));att(0,3,3,0);const b=buf(BMAX*48,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);att(1,4,12,0,1);att(2,4,12,4,1);att(3,4,12,8,1);return {v,b,n:a.length/3};})();
const LMAX=700,LINE=(()=>{const v=gl.createVertexArray();gl.bindVertexArray(v);buf(new Float32Array([0,0,0,1,0,0,0,1,0,0,1,0,1,0,0,1,1,0]));att(0,3,3,0);const b=buf(LMAX*16,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);att(1,4,4,0,1);att(2,4,4,4,1);return {v,b};})();
