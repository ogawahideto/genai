/* =====================================================================
   地図（MAP）と武将（HERO）を受け取る。ここから下に特定の武将の情報は書かない
   座標系：経緯度 → km（東 +x、南 +z、上 +y）
===================================================================== */
const [LON0,LAT0]=MAP.origin,[KX,KZ]=MAP.kmPerDeg,[LONMIN,LONMAX]=MAP.bounds.lon,[LATMIN,LATMAX]=MAP.bounds.lat;
const XMIN=(LONMIN-LON0)*KX, XMAX=(LONMAX-LON0)*KX, ZMIN=-(LATMAX-LAT0)*KZ, ZMAX=-(LATMIN-LAT0)*KZ;
const VE=2.6;            // 高さ強調
const LAKE=MAP.lakeLevel;
const W=(lon,lat)=>[(lon-LON0)*KX, -(lat-LAT0)*KZ];
const FAC=HERO.factions;for(const k in FAC)FAC[k].rgb=hex2rgb(FAC[k].c);
// 主役。ふつうは1人。HERO.heads があれば「家」の物語で、年とともに代替わりする（出来事の head:'id' で、その場面だけ別の人にもできる）
const CLAN=!!HERO.heads, HEADS=(HERO.heads||[{...HERO,from:-1e9}]).map(h=>({...h,sides:h.sides||[h.side],side:h.side||h.sides[0]}));
const headAt=dt=>{let h=HEADS[0];for(const x of HEADS)if(x.from<=dt+1e-6)h=x;return h;};
const headOf=e=>!e?headAt(HERO.start):(e.head?HEADS.find(h=>h.id===e.head):null)||headAt(e.date);
const isHeroSide=(s,h=headOf(EVENTS[st.idx]))=>h.sides.includes(s);
const teamOf=side=>isHeroSide(side)||(HERO.allies||[]).includes(side)?0:(side==='neutral'?2:1);
const {castles:CASTLES,residences:RES,domains:DOM,eras:ERAS,events:EVENTS}=HERO;
const PLACES=[...MAP.places,...(HERO.places||[])];
const CBYID={};CASTLES.forEach(c=>{CBYID[c.id]=c;c.w=W(...c.ll);});
const resAt=d=>{let r=RES[0];for(const x of RES) if(x[0]<=d+1e-6) r=x; return r;};
const resOf=e=>e.res?[e.date,e.res,'']:resAt(e.date);   // 出来事の res:'城の id' で、その場面の主役の居城を指定できる
DOM.forEach(d=>{d.w=W(d[1],d[2]);d.a=0;});
const TYPES={life:{n:'生涯',c:'#c9b98f'},castle:{n:'居城',c:'#e3b22b'},battle:{n:'合戦',c:'#d23a32'},siege:{n:'攻城戦',c:'#e0702a'},politics:{n:'政治',c:'#4da3d6'},legend:{n:'伝承',c:'#9a9a9a'},epilogue:{n:'その後',c:'#7b6cf0'}};
EVENTS.forEach((e,i)=>{e.i=i;e.w=W(...e.loc);if(!e.dur)e.dur=10;
  // 主人公の位置
  if(e.after) e.heroW=null;
  else if(e.heroAt) e.heroW=W(...e.heroAt);
  else if(e.absent){const r=resOf(e);e.heroW=CBYID[r[1]].w.slice();e.absentAt=CBYID[r[1]].n;}
  else e.heroW=e.w.slice();
  e.era=ERAS.findIndex(x=>e.date>=x.a&&e.date<x.b);
});

/* =====================================================================
   WebGL 初期化
===================================================================== */
const cv=document.getElementById('gl');
const gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:false});
if(!gl){document.getElementById('err').style.display='flex';throw new Error('WebGL2 not supported');}

function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(s));throw new Error('shader');}return s;}
function prog(vs,fs){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.error(gl.getProgramInfoLog(p));throw new Error('link');}
  const U={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);const nm=a.name.replace('[0]','');U[nm]=gl.getUniformLocation(p,a.name);}
  return {p,U};}

const COMMON_FS=`
uniform vec3 uCam; uniform float uFogD; uniform vec3 uFogC;
vec3 fogit(vec3 c, vec3 w){ float d=length(w-uCam); float f=1.0-exp(-pow(d/uFogD,2.0)); return mix(c,uFogC,clamp(f,0.0,0.85)); }
const vec3 SUN=normalize(vec3(-0.45,0.78,0.42));
`;
const TERR_VS=`#version 300 es
in vec2 aXZ; in float aH; in vec3 aN; in float aL; in float aO; in float aF;
uniform mat4 uVP; uniform float uVE; uniform ivec2 uG;
out float vF; out vec3 vW; out vec3 vN; out float vH; out float vL; out float vO; out vec2 vUV;
void main(){ float y=max(aH,0.0)*uVE; vec3 p=vec3(aXZ.x,y,aXZ.y); vW=p; vN=aN; vH=aH; vF=aF; vL=aL; vO=aO;
 vUV=vec2(float(gl_VertexID%uG.x)/float(uG.x-1),float(gl_VertexID/uG.x)/float(uG.y-1)); gl_Position=uVP*vec4(p,1.0); }`;
const TERR_FS=`#version 300 es
precision highp float;
in float vF; in vec3 vW; in vec3 vN; in float vH; in float vL; in float vO; in vec2 vUV;
uniform sampler2D uTex; uniform sampler2D uRiv; uniform vec4 uDom[40]; ${CLAN?'uniform vec3 uDomC[40]; ':''}uniform int uDomN; uniform vec4 uAlly[8]; uniform int uAllyN; uniform float uTime; uniform float uShowDom; uniform float uCamD; uniform float uSnow;
out vec4 o;
${COMMON_FS}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*0.5+vn(p*2.1+7.3)*0.27+vn(p*4.3+3.1)*0.15+vn(p*8.9)*0.08;}
void main(){
 vec4 t=texture(uTex,vUV);
 vec3 n=normalize(vN);
 float h=vH; float slope=1.0-n.y;
 float hilly=smoothstep(0.012,0.10,slope);
 float near=1.0-smoothstep(12.0,60.0,uCamD);
 float mid=1.0-smoothstep(60.0,260.0,uCamD);
 // 細かな起伏（法線の揺らぎ）：遠景では消して、ちらつきを防ぐ
 vec2 q=vW.xz*2.6; float e=0.12;
 float b0=fb(q); vec2 g1=vec2(fb(q+vec2(e,0.0))-b0,fb(q+vec2(0.0,e))-b0)/e;
 n=normalize(n+vec3(-g1.x,0.0,-g1.y)*(0.10+0.55*hilly)*mid);
 float dif=max(dot(n,SUN),0.0);
 float big=fb(vW.xz*0.11), sm=fb(vW.xz*0.9+13.0);
 // 平野：草地と田畑
 vec3 grass=mix(vec3(0.47,0.53,0.29),vec3(0.58,0.58,0.36),big);
 float ang=floor(vn(vW.xz*0.35+5.0)*5.0)*0.55; vec2 wp=vW.xz+(vec2(vn(vW.xz*1.6),vn(vW.xz*1.6+9.0))-0.5)*0.35;
 vec2 fp=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*wp*vec2(7.0,11.0); fp.x+=hash(vec2(floor(fp.y),3.0))*0.8; vec2 fc=floor(fp), fr=fract(fp);
 float fh=hash(fc);
 vec3 paddy=fh<0.4?vec3(0.46,0.54,0.28):(fh<0.7?vec3(0.56,0.57,0.33):(fh<0.9?vec3(0.41,0.50,0.27):vec3(0.53,0.50,0.36)));
 float bank=smoothstep(0.0,0.07,min(min(fr.x,1.0-fr.x),min(fr.y,1.0-fr.y)));
 paddy*=0.80+0.20*bank;
 float isField=(1.0-smoothstep(0.004,0.02,slope))*smoothstep(0.38,0.50,sm+0.10);
 grass=mix(grass,paddy,isField*(1.0-smoothstep(8.0,30.0,uCamD))*0.7);
 // 山林：標高と斜面で樹種を変える
 vec3 wood=mix(vec3(0.17,0.29,0.15),vec3(0.30,0.38,0.20),sm);
 wood=mix(wood,vec3(0.36,0.37,0.22),smoothstep(0.7,1.5,h+big*0.4-0.2));
 float forest=clamp(smoothstep(0.05,0.20,vF+(big-0.5)*0.10)+hilly,0.0,1.0);
 forest=max(forest,smoothstep(0.60,0.66,sm)*0.7*mid);
 vec3 col=mix(grass,wood,forest);
 col*=1.0-0.30*near*forest*vn(vW.xz*22.0);
 // 岩肌と残雪
 vec3 rock=mix(vec3(0.42,0.39,0.34),vec3(0.56,0.53,0.48),sm);
 col=mix(col,rock,smoothstep(1.55,2.15,h-uSnow+slope*0.5+(sm-0.5)*0.5));
 col=mix(col,vec3(0.94,0.96,0.99),smoothstep(2.15,2.6,h-uSnow-slope*0.35+(big-0.5)*0.4));
 // 川の砂州
 float sd=texture(uRiv,vUV).r;
 float minw=uCamD*0.0011;
 col=mix(col,vec3(0.68,0.63,0.50),(1.0-smoothstep(0.02,0.16,sd))*near*(1.0-hilly)*0.7);
 // 勢力圏
 float f=0.0; vec3 gold=vec3(0.98,0.74,0.18);${CLAN?' float br=1e9;':''}   // 家の物語では、重なったら狭い範囲の色を優先する
 for(int i=0;i<40;i++){ if(i>=uDomN) break; vec4 d=uDom[i]; float dd=length(vW.xz-d.xy); f=max(f,(1.0-smoothstep(d.z*0.86,d.z,dd))*d.w);${CLAN?' if(dd<d.z&&d.w>0.3&&d.z<br){br=d.z;gold=uDomC[i];}':''} }
 float g=0.0;
 for(int i=0;i<8;i++){ if(i>=uAllyN) break; vec4 d=uAlly[i]; float dd=length(vW.xz-d.xy); g=max(g,(1.0-smoothstep(d.z*0.86,d.z,dd))*d.w); }
 float dk=uShowDom*(0.15+0.85*smoothstep(10.0,60.0,uCamD));
 vec3 lit=col*(vec3(0.36,0.41,0.50)+vec3(0.88,0.82,0.70)*dif)*mix(1.0,vO,0.85);
 // 川
 float aa=max(fwidth(sd),0.004);
 float river=1.0-smoothstep(minw-aa,minw+aa,sd);
 vec3 VR=normalize(uCam-vW);
 float rip=vn(vW.xz*9.0+vec2(uTime*0.5,uTime*0.3));
 vec3 rn=normalize(vec3((rip-0.5)*0.12,1.0,(rip-0.5)*0.10));
 vec3 rc=mix(vec3(0.13,0.31,0.38),vec3(0.52,0.68,0.76),0.25+0.45*pow(1.0-max(dot(VR,vec3(0,1,0)),0.0),2.0))+pow(max(dot(reflect(-SUN,rn),VR),0.0),40.0)*0.4;
 lit=mix(lit,rc,river*0.95);
 // 水域
 float land=t.r; float lake=t.g;
 float wat=max(1.0-smoothstep(0.42,0.58,land),smoothstep(0.42,0.58,lake));
 vec3 sea=mix(vec3(0.09,0.24,0.38),vec3(0.24,0.48,0.60),smoothstep(0.05,0.5,vL));
 vec3 wc=mix(sea,vec3(0.22,0.46,0.58),step(0.5,lake));
 vec3 V=normalize(uCam-vW);
 float wave=sin(vW.x*1.7+uTime*0.8)*sin(vW.z*1.3-uTime*0.6);
 vec3 wn=normalize(vec3(wave*0.05,1.0,wave*0.04));
 float spec=pow(max(dot(reflect(-SUN,wn),V),0.0),60.0)*0.55;
 wc=wc*(0.85+0.15*dot(wn,SUN))+spec;
 // 勢力の色
 vec3 ally=vec3(0.30,0.70,0.90);
 float edgeF=smoothstep(0.05,0.35,f)*(1.0-smoothstep(0.55,0.95,f));
 float edgeG=smoothstep(0.05,0.35,g)*(1.0-smoothstep(0.55,0.95,g));
 lit=mix(lit,gold*(0.5+0.6*dif),f*${CLAN?'0.40':'0.20'}*dk)+gold*edgeF*${CLAN?'0.36':'0.24'}*dk;
 lit=mix(lit,ally*(0.5+0.6*dif),g*0.18*(1.0-f)*dk)+ally*edgeG*0.18*(1.0-f)*dk;
 wc=mix(wc,gold,f*0.12*dk);
 vec3 c=mix(lit,wc,wat);
 o=vec4(fogit(c,vW),1.0);
}`;
const OBJ_VS=`#version 300 es
in vec3 aP; in vec3 aN;
uniform mat4 uVP; uniform mat4 uM; uniform vec3 uS;
out vec3 vN; out vec3 vW;
void main(){ vec4 w=uM*vec4(aP,1.0); vW=w.xyz; vN=mat3(uM)*(aN/(uS*uS)); gl_Position=uVP*w; }`;
const OBJ_FS=`#version 300 es
precision highp float;
in vec3 vN; in vec3 vW;
uniform vec3 uC; uniform float uE; uniform float uA;
out vec4 o;
${COMMON_FS}
void main(){ vec3 n=normalize(vN); float dif=max(dot(n,SUN),0.0)+0.25*max(dot(n,-SUN),0.0);
 vec3 c=uC*(0.45+0.65*dif); c=mix(c,uC,uE); o=vec4(fogit(c,vW),uA); }`;
const FLAT_VS=`#version 300 es
in vec3 aP; in vec4 aC; uniform mat4 uVP; out vec4 vC; out vec3 vW;
void main(){ vC=aC; vW=aP; gl_Position=uVP*vec4(aP,1.0); }`;
const FLAT_FS=`#version 300 es
precision highp float; in vec4 vC; in vec3 vW; out vec4 o;
${COMMON_FS}
void main(){ o=vec4(fogit(vC.rgb,vW),vC.a); }`;

const P_T=prog(TERR_VS,TERR_FS), P_O=prog(OBJ_VS,OBJ_FS), P_F=prog(FLAT_VS,FLAT_FS);

/* =====================================================================
   地形の生成
===================================================================== */
const SMALL=Math.min(screen.width,screen.height)<600;   // スマホは格子を粗くする
const [NX,NZ]=MAP.grid.map(n=>SMALL?(n-1)/2+1:n), DX=(XMAX-XMIN)/(NX-1), DZ=(ZMAX-ZMIN)/(NZ-1);
/* 格子の番号 ⇔ 座標(km)。MAP.warp があると場所によって格子の細かさを変える（合戦の多い所を細かく、遠方を粗く）
   warp:{lon:[[経度の終わり, 相対的な粗さ],...], lat:[[緯度の終わり（北から）, 粗さ],...]} */
const axis=(warp,n,min,max,D,km)=>{
  if(!warp)return {at:i=>min+i*D,ix:x=>(x-min)/D,cell:()=>D};
  let a=min,t=0;const K=[[min,0]];for(const [e,c] of warp){const b=clamp(km(e),min,max);t+=(b-a)/c;K.push([b,t]);a=b;}
  if(Math.abs(a-max)>0.01)throw new Error('MAP.warp が地図の端まで届いていない');
  const I=K.map(k=>k[1]/t*(n-1)),X=K.map(k=>k[0]),m=K.length-1;
  const seg=(A,v)=>{let s=0;while(s<m-1&&v>A[s+1])s++;return s;};
  return {at:i=>{const s=seg(I,i);return X[s]+(i-I[s])/(I[s+1]-I[s])*(X[s+1]-X[s]);},ix:x=>{const s=seg(X,x);return I[s]+(x-X[s])/(X[s+1]-X[s])*(I[s+1]-I[s]);},cell:i=>{const s=seg(I,i);return (X[s+1]-X[s])/(I[s+1]-I[s]);}};};
const WARP=MAP.warp,AX=axis(WARP&&WARP.lon,NX,XMIN,XMAX,DX,v=>(v-LON0)*KX),AZ=axis(WARP&&WARP.lat,NZ,ZMIN,ZMAX,DZ,v=>-(v-LAT0)*KZ);
const texH=w=>Math.round(WARP?w*NZ/NX:w*(ZMAX-ZMIN)/(XMAX-XMIN)),MAXDIST=MAP.maxDist||900;
const dispH=new Float32Array(NX*NZ);
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
// 海岸線・湖岸：概略の点の間をフラクタルに細分して、入り江や岬のある自然な線にする
function roughen(arr){let P=[];for(let i=0;i<arr.length;i+=2)P.push(W(arr[i],arr[i+1]));
  for(let g=0;g<6;g++){const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];o.push(a);const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<0.5)continue;
      const q=hash2(Math.round((a[0]+b[0])*50),Math.round((a[1]+b[1])*50))*Math.min(0.11,1.6/l);o.push([(a[0]+b[0])/2-dz*q,(a[1]+b[1])/2+dx*q]);}P=o;}
  return P;}
const _rough=new Map();
function polyPath(ctx,arr,w,h){if(!_rough.has(arr))_rough.set(arr,roughen(arr));ctx.beginPath();_rough.get(arr).forEach((p,i)=>{const px=AX.ix(p[0])/(NX-1)*w,py=AZ.ix(p[1])/(NZ-1)*h;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);});ctx.closePath();}
function drawLand(ctx,w,h){
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='rgb(255,0,0)';for(const p of MAP.land){polyPath(ctx,p,w,h);ctx.fill();}
  ctx.globalCompositeOperation='lighter';
  ctx.fillStyle='rgb(0,255,0)';for(const [p] of MAP.lakes){polyPath(ctx,p,w,h);ctx.fill();}
  ctx.globalCompositeOperation='source-over';
}
function boxBlur(src,w,h,r,passes=3){let a=Float32Array.from(src),b=new Float32Array(w*h);const n=2*r+1;
  for(let p=0;p<passes;p++){
    for(let y=0;y<h;y++){const o=y*w;let s=0;for(let x=-r;x<=r;x++)s+=a[o+clamp(x,0,w-1)];for(let x=0;x<w;x++){b[o+x]=s/n;s+=a[o+Math.min(w-1,x+r+1)]-a[o+Math.max(0,x-r)];}}
    for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=b[clamp(y,0,h-1)*w+x];for(let y=0;y<h;y++){a[y*w+x]=s/n;s+=b[Math.min(h-1,y+r+1)*w+x]-b[Math.max(0,y-r)*w+x];}}
  }return a;}
function hash2(i,j){let n=(Math.imul(i,374761393)+Math.imul(j,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);n^=n>>>16;return ((n>>>0)%65536)/32768-1;}
function vnoise(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
  const a=hash2(i,j),b=hash2(i+1,j),c=hash2(i,j+1),e=hash2(i+1,j+1);return a+(b-a)*ux+(c-a)*uy+(a-b-c+e)*ux*uy;}
function fbm(x,y,oct=5){let s=0,a=0.5,f=1;for(let o=0;o<oct;o++){s+=a*vnoise(x*f,y*f);f*=2.03;a*=0.5;}return s;}

function segDist(px,pz,ax,az,bx,bz){const vx=bx-ax,vz=bz-az,wx=px-ax,wz=pz-az;const L=vx*vx+vz*vz;let t=L>0?(wx*vx+wz*vz)/L:0;t=clamp(t,0,1);const dx=wx-vx*t,dz=wz-vz*t;return Math.sqrt(dx*dx+dz*dz);}
let terrain=null, skirt=null, overTex=null, rivTex=null;
const HI=!!MAP.highland;   // 盆地の標高が高い地図：川の点を [経,緯,標高km] で持ち、谷底の高さをそこから決める
/* ---- 川筋：制御点を滑らかにつなぎ、点の間だけ蛇行させる ---- */
const LAKES=MAP.lakes.map(([a,h])=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<a.length;i+=2){const w=W(a[i],a[i+1]);x0=Math.min(x0,w[0]);x1=Math.max(x1,w[0]);z0=Math.min(z0,w[1]);z1=Math.max(z1,w[1]);}return {h,x0:x0-3,x1:x1+3,z0:z0-3,z1:z1+3};});
const lakeH=(x,z)=>{for(const l of LAKES)if(x>l.x0&&x<l.x1&&z>l.z0&&z<l.z1)return l.h;return LAKE;};
function riverLines(){return MAP.rivers.map(([wd,a,base,cap],ri)=>{const P=[];for(let i=0;i<a.length;i+=HI?3:2){const w=W(a[i],a[i+1]);if(HI)w.push(a[i+2]);P.push(w);}const o=[];
  for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];const len=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),n=Math.max(2,Math.ceil(len/0.25));
    const tx=(p2[0]-p1[0])/len,tz=(p2[1]-p1[1])/len,amp=Math.min(1.7,len*0.09);
    for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;const c=d=>0.5*(2*p1[d]+(p2[d]-p0[d])*t+(2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*t2+(3*p1[d]-p0[d]-3*p2[d]+p3[d])*t3);
      const q=Math.sin(Math.PI*t)*amp*2.2*fbm(t*len*0.16+ri*17.3,i*5.1+ri,3);o.push([c(0)-tz*q,c(1)+tx*q]);if(HI)o[o.length-1].push(lerp(p1[2],p2[2],t));}}
  o.push(P[P.length-1]);return {w:wd,pts:o,ri,base:base||0,cap};});}
/* ---- 浸食：雨水の集まる所ほど深く削れる、という規則で尾根と谷を彫る ----
   h を目標の高さ T へ持ち上げつつ、下流のマスへ向けて流量に応じて削る（陰解法なので安定）。 */
function erode(h,T,fix,soft,nx,nz,dx,iters,cell){   // cell：格子の大きさが場所で違うときの1辺(km)
  const N=nx*nz,rec=new Int32Array(N),A=new Float32Array(N),cnt=new Uint8Array(N),order=new Int32Array(N);
  const nb=[-1,1,-nx,nx,-nx-1,-nx+1,nx-1,nx+1],ds=[1,1,1,1,Math.SQRT2,Math.SQRT2,Math.SQRT2,Math.SQRT2];
  for(let it=0;it<iters;it++){
    cnt.fill(0);if(cell)for(let k=0;k<N;k++)A[k]=cell[k]*cell[k];else A.fill(dx*dx);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;rec[k]=k;if(fix[k]||i===0||j===0||i===nx-1||j===nz-1)continue;
      let best=0;for(let d=0;d<8;d++){const m=k+nb[d],g=(h[k]-h[m])/ds[d];if(g>best){best=g;rec[k]=m;}}
      if(rec[k]!==k)cnt[rec[k]]++;}
    let q=0;for(let k=0;k<N;k++)if(cnt[k]===0)order[q++]=k;
    for(let p=0;p<q;p++){const k=order[p],r=rec[k];if(r!==k){A[r]+=A[k];if(--cnt[r]===0)order[q++]=r;}}
    for(let p=q-1;p>=0;p--){const k=order[p];if(fix[k])continue;const r=rec[k];
      if(r===k){h[k]=(h[k]+T[k])*0.5;continue;}
      const F=0.42*soft[k]*Math.pow(A[k],0.8)/(cell?cell[k]:dx);h[k]=(h[k]+T[k]+F*h[r])/(2+F);}
  }
  return {rec,A};}
function upsample(a,nx,nz){const mx=nx*2-1,mz=nz*2-1,o=new Float32Array(mx*mz);
  for(let j=0;j<mz;j++)for(let i=0;i<mx;i++){const i0=i>>1,j0=j>>1,i1=i0+(i&1),j1=j0+(j&1);o[j*mx+i]=(a[j0*nx+i0]+a[j0*nx+i1]+a[j1*nx+i0]+a[j1*nx+i1])*0.25;}
  return o;}
// 谷底の高さの面：川の標高・海岸（0m）・湖面を、距離の重みで滑らかにつなぐ（高地の地図だけ）
function floorField(RL){
  const S=[];for(const r of RL)for(let i=0;i<r.pts.length;i+=10)S.push(r.pts[i]);
  for(const p of MAP.land)roughen(p).forEach((q,i)=>{if(i%8===0&&q[0]>XMIN-25&&q[0]<XMAX+25&&q[1]>ZMIN-25&&q[1]<ZMAX+25&&!(MAP.dryEdge||[]).some(e=>q[0]>W(e[0],0)[0]&&q[0]<W(e[1],0)[0]&&q[1]>W(0,e[3])[1]&&q[1]<W(0,e[2])[1]))S.push([q[0],q[1],0]);});
  for(const [p,h] of MAP.lakes)for(let i=0;i<p.length;i+=2)S.push([...W(p[i],p[i+1]),h]);
  const c=3,gx=Math.ceil((XMAX-XMIN)/c)+2,gz=Math.ceil((ZMAX-ZMIN)/c)+2,G=new Float32Array(gx*gz);
  for(let j=0;j<gz;j++)for(let i=0;i<gx;i++){const x=XMIN+i*c,z=ZMIN+j*c;let a=0,b=0;for(const s of S){const dx=s[0]-x,dz=s[1]-z,q=dx*dx+dz*dz+3,w=1/(q*Math.sqrt(q));a+=w*s[2];b+=w;}G[j*gx+i]=a/b;}
  return (x,z)=>{const u=(x-XMIN)/c,v=(z-ZMIN)/c,i=Math.min(gx-2,Math.floor(u)),j=Math.min(gz-2,Math.floor(v)),p=u-i,q=v-j,k=j*gx+i;return (G[k]*(1-p)+G[k+1]*p)*(1-q)+(G[k+gx]*(1-p)+G[k+gx+1]*p)*q;};}
function buildTerrain(){
  const RL=riverLines(),floorAt=HI?floorField(RL):null;
  // 低解像度マスク（高さ用）
  const mc=mkCanvas(NX,NZ),mx=mc.getContext('2d',{willReadFrequently:true});drawLand(mx,NX,NZ);
  const img=mx.getImageData(0,0,NX,NZ).data;const N=NX*NZ;const land=new Float32Array(N),lake=new Float32Array(N);
  for(let k=0;k<N;k++){land[k]=img[k*4]/255;lake[k]=img[k*4+1]/255;}
  const L=boxBlur(land,NX,NZ,1,2), I=boxBlur(land,NX,NZ,7,3), LK=boxBlur(lake,NX,NZ,1,2), LW=boxBlur(lake,NX,NZ,3,3);
  // 山脈の前処理
  const R=MAP.ranges.map(r=>{const pts=[];for(let i=0;i<r[0].length;i+=2)pts.push(W(r[0][i],r[0][i+1]));let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;pts.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);});
    const m=r[2]*3;return {pts,h:r[1],w:r[2],cone:r[3]==='cone',x0:x0-m,x1:x1+m,z0:z0-m,z1:z1+m};});
  const PL=MAP.plains.map(p=>{const w=W(p[0],p[1]);return {x:w[0],z:w[1],rx:p[2],rz:p[3],fl:p[4],b:p[5]||0};});
  const HL=MAP.hills.map(p=>{const w=W(p[0],p[1]);return {x:w[0],z:w[1],h:p[2],r:p[3]};});
  const FB=new Float32Array(N);   // 谷底の高さ（高地の地図以外は 0）
  const xz=new Float32Array(N*2),hh=new Float32Array(N),ll=new Float32Array(N);
  const T=new Float32Array(N),fix=new Uint8Array(N),soft=new Float32Array(N),PW=new Float32Array(N),FLR=new Float32Array(N);
  // 1) 目標の高さ（山脈の大きな形）
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
    const k=j*NX+i, x=AX.at(i), z=AZ.at(j); xz[k*2]=x; xz[k*2+1]=z;
    const Lv=L[k], Iv=I[k]; ll[k]=Lv; soft[k]=1; FLR[k]=0.006;
    if(Lv<0.5){fix[k]=1;continue;}
    if(LK[k]>0.5){fix[k]=1;T[k]=lakeH(x,z);continue;}
    let r=0,cone=0;
    for(const g of R){ if(x<g.x0||x>g.x1||z<g.z0||z>g.z1) continue; let dm=1e9;
      if(g.pts.length===1){dm=Math.hypot(x-g.pts[0][0],z-g.pts[0][1]);}
      else for(let s=0;s<g.pts.length-1;s++){const dd=segDist(x,z,g.pts[s][0],g.pts[s][1],g.pts[s+1][0],g.pts[s+1][1]);if(dd<dm)dm=dd;}
      if(g.cone)cone=Math.max(cone,g.h*Math.pow(Math.max(0,1-dm/g.w),1.6)); else r+=g.h*Math.exp(-(dm*dm)/(g.w*g.w)); }
    const n=fbm(x*0.045+11,z*0.045-7), n2=fbm(x*0.16+31,z*0.16+17,4), n3=vnoise(x*0.9,z*0.9);
    let h=(0.03+0.21*Iv)*(0.45+1.2*Math.max(0,n+0.2))+0.05*n2+r*(0.80+0.30*n+0.36*n2+0.10*n3);
    h=Math.max(0,h);const fb=HI?floorAt(x,z):0;FB[k]=fb;
    let p=0,fl=0.006;for(const q of PL){const dx=(x-q.x)/q.rx,dz=(z-q.z)/q.rz;const e=dx*dx+dz*dz+n2*0.40;const wgt=1-sstep(0.60,1.20,e);if(wgt>p){p=wgt;fl=q.fl;}}
    h=h*(1-p*0.95)+p*(fl+0.010*Math.max(0,n2+0.5))+fb;fl+=fb;
    for(const q of PL)if(q.b){const e=((x-q.x)/q.rx)**2+((z-q.z)/q.rz)**2;if(e<1.2)h+=q.b*(1-sstep(0.5,1.2,e))*Math.max(0,0.25+fbm(x*0.55+3,z*0.55+8,3)*1.5);}   // 低い丘の連なり
    PW[k]=p;FLR[k]=fl;
    h=Math.max(h*sstep(0.5,0.85,Lv),0.004);
    if(cone>0){soft[k]=1-0.96*sstep(0.1,0.8,cone);h=Math.max(h,cone*(1+0.03*n2)+h*0.3*(1-sstep(0,1.5,cone)));}
    T[k]=h;
  }
  // 2) 主要河川の川床を固定（海や湖から上流へ、だんだん高くなる）
  const bed=new Map();
  for(const rv of RL){const base=rv.base,lvls=[];let d=0,prev=null;
    for(let i=rv.pts.length-1;i>=0;i--){const q=rv.pts[i];if(prev)d+=Math.hypot(q[0]-prev[0],q[1]-prev[1]);prev=q;
      const k=Math.round(AZ.ix(q[1]))*NX+Math.round(AX.ix(q[0]));if(!(k>=0&&k<N)||fix[k])continue;
      if(HI){bed.set(k,Math.max(0.002,Math.min(bed.has(k)?bed.get(k):9,q[2])));continue;}
      let c=base+0.00025*Math.pow(d,1.6);if(rv.cap!=null)c=Math.min(c,rv.cap);
      lvls.push([k,Math.min(c,T[k]*(FLR[k]>0.05&&PW[k]>0.5?0.95:0.6))]);}
    // 上流から下流へ、いちばん低い値を引き継ぐ（川が途中の盆地や岸より高くならないように）
    let lv=9;for(let i=lvls.length-1;i>=0;i--){const k=lvls[i][0];lv=Math.min(lv,lvls[i][1]);bed.set(k,Math.min(bed.has(k)?bed.get(k):9,Math.max(lv,base,0.002)));}}
  // 川沿いに谷底の平地をつくる
  if(HI){const m=new Float32Array(N),v=new Float32Array(N);for(const [k,h] of bed){m[k]=1;v[k]=h;}const r=SMALL?2:4,b=boxBlur(m,NX,NZ,r,2),c=boxBlur(v,NX,NZ,r,2);
    for(let k=0;k<N;k++)if(b[k]>1e-4&&!fix[k]){const f=c[k]/b[k]+0.003;T[k]=Math.max(lerp(T[k],f,0.95*Math.min(1,b[k]*9)),f);}}
  else{const m=new Float32Array(N),v=new Float32Array(N);for(const [k,h] of bed){m[k]=1;v[k]=h;}const r=SMALL?1:3,b=boxBlur(m,NX,NZ,r,2),c=boxBlur(v,NX,NZ,r,2);
    for(let k=0;k<N;k++)if(b[k]>1e-5&&!fix[k])T[k]=Math.max(T[k]*(1-0.88*Math.min(1,b[k]*(SMALL?2.5:6))),Math.min(T[k],c[k]/b[k]+0.003));}
  // 3) 粗い格子から順に浸食をかける
  let H=null,flow=null;
  for(const step of [4,2,1]){const nx=(NX-1)/step+1,nz=(NZ-1)/step+1,M=nx*nz;const t=new Float32Array(M),f=new Uint8Array(M),so=new Float32Array(M),fv=new Float32Array(M);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*nx+i,k=j*step*NX+i*step;t[a]=T[k];f[a]=fix[k];so[a]=soft[k];fv[a]=T[k];}
    for(const [k,v] of bed){const i=Math.round((k%NX)/step),j=Math.round(Math.floor(k/NX)/step),a=j*nx+i;if(f[a]===1)continue;fv[a]=f[a]===2?Math.min(fv[a],v):v;f[a]=2;}
    H=H?upsample(H,(nx+1)/2,(nz+1)/2):Float32Array.from(t,(v,a)=>v*(0.5+0.08*hash2(a,3)));
    for(let a=0;a<M;a++)if(f[a])H[a]=fv[a];
    let cell=null;if(WARP){cell=new Float32Array(M);for(let j=0;j<nz;j++){const b=AZ.cell(j*step);for(let i=0;i<nx;i++)cell[j*nx+i]=Math.sqrt(AX.cell(i*step)*b)*step;}}
    flow=erode(H,t,f,so,nx,nz,DX*step,step===4?40:(step===2?16:7),cell);
    if(step===1)flow.f=f;}
  // 4) 斜面をわずかにならし、城山・湖岸を整える
  const SMO=boxBlur(H,NX,NZ,1,1);
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i,x=xz[k*2],z=xz[k*2+1],Lv=L[k];let h;
    if(Lv<0.5)h=-0.003-(0.5-Lv)*0.3;
    else{h=flow.f[k]===2?H[k]:lerp(H[k],SMO[k],0.45);h=Math.max(h,0.003);
      for(const q of HL){const ax=x-q.x,az=z-q.z;if(Math.abs(ax)<q.r*3&&Math.abs(az)<q.r*3){const dd=(ax*ax+az*az)*(1+0.75*fbm(x*0.9/q.r+q.x,z*0.9/q.r,3));h=Math.max(h,q.h*Math.exp(-dd/(q.r*q.r))+(HI?FB[k]:FLR[k]>0.05&&PW[k]>0.3?FLR[k]:0.004));}}
      if(flow.f[k]!==2)for(const q of PL)if(q.b){const e=((x-q.x)/q.rx)**2+((z-q.z)/q.rz)**2;if(e<1.2)h+=0.075*(1-sstep(0.5,1.2,e))*Math.max(0,fbm(x*0.7+3,z*0.7+8,3)+0.05)*2;}
      if(LW[k]>0.005)h=Math.max(h,(lakeH(x,z)+0.003)*sstep(0.0,0.22,LW[k]));
      if(LK[k]>0.5)h=lakeH(x,z);}
    hh[k]=h;dispH[k]=Math.max(h,0)*VE;}
  // 5) 谷の陰影（周囲より低い所を暗く、尾根を明るく）
  const B1=boxBlur(dispH,NX,NZ,SMALL?2:3,2),B2=boxBlur(dispH,NX,NZ,SMALL?6:12,2),ao=new Float32Array(N);
  for(let k=0;k<N;k++)ao[k]=clamp(1+(dispH[k]-B1[k])*0.75+(dispH[k]-B2[k])*0.16,0.5,1.22);
  // 6) 川の距離場：主要河川に、浸食で生まれた支流を加える
  const lines=RL.map(r=>({pts:r.pts,w0:0.02+r.w*0.012,w1:0.04+r.w*0.065}));
  {const {rec,A,f}=flow,TH_A=45,head=new Uint8Array(N),seen=new Uint8Array(N);
    for(let k=0;k<N;k++)if(A[k]>=TH_A&&rec[k]!==k)head[rec[k]]=1;
    for(let k=0;k<N;k++){if(A[k]<TH_A||head[k]||f[k])continue;let c=k,pts=[];
      while(true){pts.push([xz[c*2],xz[c*2+1]]);if(seen[c]||f[c]||rec[c]===c)break;seen[c]=1;c=rec[c];}
      if(pts.length<8)continue;const a1=A[pts.length>1?k:c];
      for(let s=0;s<4;s++){pts=pts.map((q,i)=>i===0||i===pts.length-1?q:[(pts[i-1][0]+2*q[0]+pts[i+1][0])/4,(pts[i-1][1]+2*q[1]+pts[i+1][1])/4]);}
      lines.push({pts,w0:0.012,w1:0.035+0.0012*Math.min(40,pts.length),thin:1});}}
  buildRivers(lines);
  // 法線
  const nr=new Float32Array(N*3);
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i,cx=AX.cell(i),cz=AZ.cell(j);
    const hl=dispH[j*NX+Math.max(0,i-1)],hr=dispH[j*NX+Math.min(NX-1,i+1)],hu=dispH[Math.max(0,j-1)*NX+i],hd=dispH[Math.min(NZ-1,j+1)*NX+i];
    let nx=-(hr-hl)/(2*cx),nz=-(hd-hu)/(2*cz),ny=1;const l=Math.hypot(nx,ny,nz);nr[k*3]=nx/l;nr[k*3+1]=ny/l;nr[k*3+2]=nz/l;}
  const idx=new Uint32Array((NX-1)*(NZ-1)*6);let q=0;
  for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const a=j*NX+i,b=a+1,c=a+NX,e=c+1;idx[q++]=a;idx[q++]=c;idx[q++]=b;idx[q++]=b;idx[q++]=c;idx[q++]=e;}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const bind=(data,loc,size)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);const l=gl.getAttribLocation(P_T.p,loc);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,gl.FLOAT,false,0,0);};
  bind(xz,'aXZ',2);bind(hh,'aH',1);bind(nr,'aN',3);bind(ll,'aL',1);bind(ao,'aO',1);bind(HI?hh.map((v,k)=>v-FB[k]):hh,'aF',1);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  terrain={vao,n:idx.length};
  // 高解像度オーバーレイ（海岸・湖・川）
  const TW=WARP&&!SMALL?3072:2048,TH=texH(TW);
  const oc=mkCanvas(TW,TH),ox=oc.getContext('2d');drawLand(ox,TW,TH);
  overTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,overTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,oc);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  // 側面（ジオラマの断面）
  const tr=[];const B=-3;
  const edge=(i0,j0,di,dj,cnt,nx,nz)=>{for(let s=0;s<cnt-1;s++){const i=i0+di*s,j=j0+dj*s,i2=i+di,j2=j+dj;
    const x1=AX.at(i),z1=AZ.at(j),x2=AX.at(i2),z2=AZ.at(j2),y1=dispH[j*NX+i],y2=dispH[j2*NX+i2];
    tr.push([x1,y1,z1,x1,B,z1,x2,B,z2],[x1,y1,z1,x2,B,z2,x2,y2,z2]);}};
  edge(0,0,1,0,NX);edge(0,NZ-1,1,0,NX);edge(0,0,0,1,NZ);edge(NX-1,0,0,1,NZ);
  skirt=meshFromTris(tr,true);
}
function buildRivers(lines){const TW=SMALL?2048:(WARP?5120:4096),TH=texH(TW),wmin=SMALL?0.15:0.085,D=new Float32Array(TW*TH).fill(3);
  const px=(NX-1)/TW,pz=(NZ-1)/TH,cxs=Float64Array.from({length:TW},(_,x)=>AX.at((x+0.5)*px)),czs=Float64Array.from({length:TH},(_,y)=>AZ.at((y+0.5)*pz));   // 画素の中心の座標
  for(const ln of lines){const n=ln.pts.length-1,m=ln.thin?0.7:1.3,off=ln.thin?0.12:0;   // 支流は遠景で細く見えるよう差し引く
    for(let i=0;i<n;i++){const a=ln.pts[i],b=ln.pts[i+1],w=Math.max(wmin,lerp(ln.w0,ln.w1,i/n));
      const x0=Math.max(0,Math.floor(AX.ix(Math.min(a[0],b[0])-m)/px)),x1=Math.min(TW-1,Math.ceil(AX.ix(Math.max(a[0],b[0])+m)/px)),y0=Math.max(0,Math.floor(AZ.ix(Math.min(a[1],b[1])-m)/pz)),y1=Math.min(TH-1,Math.ceil(AZ.ix(Math.max(a[1],b[1])+m)/pz));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let d=segDist(cxs[x],czs[y],a[0],a[1],b[0],b[1])-w;if(off&&d>0)d+=off*Math.min(1,d/0.1);const k=y*TW+x;if(d<D[k])D[k]=d;}}}
  rivTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,rivTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,TW,TH,0,gl.RED,gl.FLOAT,D);
  for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);}
function heightAt(x,z){const fi=clamp(AX.ix(x),0,NX-1.001),fj=clamp(AZ.ix(z),0,NZ-1.001);const i=Math.floor(fi),j=Math.floor(fj),u=fi-i,v=fj-j;const k=j*NX+i;
  return (dispH[k]*(1-u)+dispH[k+1]*u)*(1-v)+(dispH[k+NX]*(1-u)+dispH[k+NX+1]*u)*v;}

/* =====================================================================
   メッシュ
===================================================================== */
function meshFromTris(tris,doubleSided){const pos=[],nor=[];
  for(const t of tris){const ax=t[0],ay=t[1],az=t[2],bx=t[3],by=t[4],bz=t[5],cx=t[6],cy=t[7],cz=t[8];
    const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    pos.push(ax,ay,az,bx,by,bz,cx,cy,cz);for(let k=0;k<3;k++)nor.push(nx,ny,nz);
    if(doubleSided){pos.push(ax,ay,az,cx,cy,cz,bx,by,bz);for(let k=0;k<3;k++)nor.push(-nx,-ny,-nz);}}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pos),gl.STATIC_DRAW);
  let l=gl.getAttribLocation(P_O.p,'aP');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0);
  const b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(nor),gl.STATIC_DRAW);
  l=gl.getAttribLocation(P_O.p,'aN');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0);
  gl.bindVertexArray(null);return {vao,n:pos.length/3};}
function quad(a,b,c,d){return [[...a,...b,...c],[...a,...c,...d]];}
// 下面 0、上面 1、上面の大きさ t の錐台（t=1 で直方体）
function frustumTris(t){const s=0.5,u=0.5*t;const A=[-s,0,-s],B=[s,0,-s],C=[s,0,s],D=[-s,0,s],E=[-u,1,-u],F=[u,1,-u],G=[u,1,u],H=[-u,1,u];
  const tr=[];tr.push(...quad(D,C,G,H),...quad(C,B,F,G),...quad(B,A,E,F),...quad(A,D,H,E));if(t>0)tr.push(...quad(H,G,F,E));tr.push(...quad(A,B,C,D));return tr;}
function cylTris(n,t=1){const tr=[];for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2;const p0=[Math.cos(a0)*0.5,0,Math.sin(a0)*0.5],p1=[Math.cos(a1)*0.5,0,Math.sin(a1)*0.5];
  const q0=[p0[0]*t,1,p0[2]*t],q1=[p1[0]*t,1,p1[2]*t];tr.push([...p0,...q1,...p1],[...p0,...q0,...q1]);if(t>0)tr.push([0,1,0,...q1,...q0]);tr.push([0,0,0,...p0,...p1]);}return tr;}
function octaTris(){const P=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(p=>p.map(v=>v*0.5));const F=[[0,2,4],[4,2,1],[1,2,5],[5,2,0],[4,3,0],[1,3,4],[5,3,1],[0,3,5]];
  return F.map(f=>[...P[f[0]].map((v,i)=>i===1?v+0.5:v),...P[f[1]].map((v,i)=>i===1?v+0.5:v),...P[f[2]].map((v,i)=>i===1?v+0.5:v)]);}
function boatTris(){const tr=[];const H=[[-0.5,0.3,-0.5],[0.5,0.3,-0.5],[0.5,0.3,0.35],[0,0.3,0.6],[-0.5,0.3,0.35]],Bm=[[-0.3,0,-0.45],[0.3,0,-0.45],[0.3,0,0.3],[0,0,0.5],[-0.3,0,0.3]];
  for(let i=0;i<5;i++){const j=(i+1)%5;tr.push(...quad(Bm[i],Bm[j],H[j],H[i]));}tr.push([...H[0],...H[2],...H[1]],[...H[0],...H[4],...H[2]],[...H[4],...H[3],...H[2]]);return tr;}
let MBOX,MROOF,MBASE,MCYL,MCONE,MOCTA,MBOAT,MHALL;

/* =====================================================================
   行列
===================================================================== */
function persp(fov,a,n,f){const t=1/Math.tan(fov/2),nf=1/(n-f);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(f+n)*nf,-1,0,0,2*f*n*nf,0]);}
function lookAt(e,t,up){let zx=e[0]-t[0],zy=e[1]-t[1],zz=e[2]-t[2];let l=Math.hypot(zx,zy,zz);zx/=l;zy/=l;zz/=l;
  let xx=up[1]*zz-up[2]*zy,xy=up[2]*zx-up[0]*zz,xz=up[0]*zy-up[1]*zx;l=Math.hypot(xx,xy,xz);xx/=l;xy/=l;xz/=l;
  const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1]);}
function mul(a,b){const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s;}return o;}
const MM=new Float32Array(16);
function setModel(x,y,z,ry,sx,sy,sz){const c=Math.cos(ry),s=Math.sin(ry);MM[0]=c*sx;MM[1]=0;MM[2]=-s*sx;MM[3]=0;MM[4]=0;MM[5]=sy;MM[6]=0;MM[7]=0;MM[8]=s*sz;MM[9]=0;MM[10]=c*sz;MM[11]=0;MM[12]=x;MM[13]=y;MM[14]=z;MM[15]=1;}

/* =====================================================================
   状態
===================================================================== */
const cam={tx:0,tz:0,ty:0,dist:520,yaw:0,pitch:1.05};
const OVERVIEW=HERO.overview||MAP.overview;
let fly=null, userCam=false;
const st={idx:-1,phase:0,playing:false,speed:1,hold:0,showDom:true,showLab:true,time:0,heroFrom:null,heroT:1};
let VP=null, eye=[0,0,0], vw=1, vh=1;

const wide=()=>innerWidth<600?1.6:1;   // 狭い画面では引いて、横に切れる分を補う
function camFor(e){const k=e.camKeys?e.camKeys[0].slice(1):e.cam||[...e.loc,25,0,0.9];return [k[0],k[1],k[2]*wide(),k[3],k[4]];}
const overCam=()=>[OVERVIEW[0],OVERVIEW[1],Math.min(MAXDIST,OVERVIEW[2]*wide()),OVERVIEW[3],OVERVIEW[4]];
function flyTo(c,dur){const [lon,lat,dist,yaw,pitch]=c;const w=W(lon,lat);
  let y0=cam.yaw, y1=yaw; while(y1-y0>Math.PI)y1-=Math.PI*2; while(y1-y0<-Math.PI)y1+=Math.PI*2;
  const travel=Math.hypot(w[0]-cam.tx,w[1]-cam.tz);
  const bump=Math.max(0,Math.log(travel*1.4+1)-Math.max(Math.log(cam.dist),Math.log(dist)));
  dur=dur||clamp(1.4+Math.log(1+travel/20)*0.45,1.4,3.2);
  fly={t:0,dur,from:{tx:cam.tx,tz:cam.tz,dist:cam.dist,yaw:y0,pitch:cam.pitch},to:{tx:w[0],tz:w[1],dist,yaw:y1,pitch},bump};}
function easeIO(t){return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}

/* =====================================================================
   描画ヘルパ
===================================================================== */
const _cc={};
function rgb(h){return _cc[h]||(_cc[h]=hex2rgb(h));}
function mixc(a,b,t){return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];}
let glowK=0;   // 居城を光らせる強さ
function dm(mesh,x,y,z,ry,sx,sy,sz,col,em=0,al=1){if(glowK>0){col=mixc(col,[1,0.86,0.42],glowK*0.55);em=Math.max(em,glowK);}setModel(x,y,z,ry,sx,sy,sz);const U=P_O.U;gl.uniformMatrix4fv(U.uM,false,MM);gl.uniform3f(U.uS,sx,sy,sz);gl.uniform3fv(U.uC,col);gl.uniform1f(U.uE,em);gl.uniform1f(U.uA,al);
  gl.bindVertexArray(mesh.vao);gl.drawArrays(gl.TRIANGLES,0,mesh.n);}
const rot=(ox,oz,ry)=>{const c=Math.cos(ry),s=Math.sin(ry);return [c*ox+s*oz,-s*ox+c*oz];};

const STONE=[0.55,0.53,0.48],WHITE=[0.95,0.93,0.88],ROOF=[0.22,0.24,0.28],WOOD=[0.45,0.30,0.18],DARK=[0.15,0.13,0.1],GOLDC=[0.95,0.75,0.2],REDC=[0.72,0.15,0.1];
function ownerAt(c,dt){let o=c.own[0][1];for(const x of c.own) if(x[0]<=dt+1e-6) o=x[1];return o;}
function castleName(c,dt){return (c.n2&&dt>=c.n2[0])?c.n2[1]:c.n;}
function castleVisible(c,dt){return c.own[0][0]<=dt+1e-6 && !(c.to&&dt>c.to);}

function drawCastle(c,s,dt,isRes){
  const [x,z]=c.w;const y=heightAt(x,z);const own=ownerAt(c,dt);const oc=FAC[own].rgb;
  if(c.k==='temple'){
    dm(MBASE,x,y-0.02*s,z,0,s*1.1,0.08*s,s*0.8,STONE);
    dm(MBOX,x,y+0.06*s,z,0,s*0.8,0.2*s,s*0.5,WOOD);
    dm(MROOF,x,y+0.26*s,z,0,s*1.0,0.22*s,s*0.7,ROOF);
    dm(MBOX,x-0.55*s,y,z+0.1*s,0,s*0.18,0.5*s,s*0.18,WOOD);dm(MROOF,x-0.55*s,y+0.5*s,z+0.1*s,0,s*0.28,0.12*s,s*0.28,ROOF);
  }else if(c.k==='yakata'){
    for(const [ox,oz,w2] of [[-0.3,0,0.5],[0.35,0.2,0.4],[0.1,-0.35,0.45]]){dm(MBOX,x+ox*s,y,z+oz*s,0.2,w2*s,0.16*s,w2*0.7*s,WOOD);dm(MROOF,x+ox*s,y+0.16*s,z+oz*s,0.2,w2*1.2*s,0.14*s,w2*0.9*s,ROOF);}
    dm(MBOX,x,y,z+0.6*s,0,1.4*s,0.08*s,0.04*s,STONE);
  }else{
    dm(MBASE,x,y-0.03*s,z,0,s,0.25*s,s,STONE);
    let yy=y+0.22*s;const n=c.t||1;
    for(let i=0;i<n;i++){const w=s*(0.6-i*(n>3?0.075:0.11));const hg=s*(n>3?0.13:0.16);
      let wc=WHITE,rc=ROOF;if(c.gold&&i===n-1){wc=GOLDC;rc=[0.3,0.25,0.1];}else if(c.gold&&i===n-2){wc=REDC;}
      dm(MBOX,x,yy,z,0,w,hg,w*0.85,wc);dm(MROOF,x,yy+hg*0.92,z,0,w*1.32,0.085*s,w*1.18,rc);yy+=hg+0.07*s;}
    // 隅櫓
    for(const [ox,oz] of [[-0.42,0.42],[0.42,0.42]]){dm(MBOX,x+ox*s,y+0.22*s,z+oz*s,0,0.13*s,0.1*s,0.13*s,WHITE);dm(MROOF,x+ox*s,y+0.31*s,z+oz*s,0,0.18*s,0.06*s,0.18*s,ROOF);}
  }
  // 旗（城主の色）
  dm(MCYL,x+0.5*s,y+0.15*s,z-0.45*s,0,0.025*s,0.75*s,0.025*s,DARK);
  dm(MBOX,x+0.5*s+0.09*s,y+0.68*s,z-0.45*s,0,0.18*s,0.2*s,0.012*s,oc,0.35);
  if(isRes){ resGlow.push([x,y,z,s]); }
}
const resGlow=[];
const STREAMS=(MAP.streams||[]).map(s=>({...s,pts:densify(s.pts.map(p=>W(...p)),0.08)}));

/* ---- 部隊 ---- */
function unitPos(un,t){const p=un.path;if(t<p[0][0]-1e-6)return null;if(un.hideAfter!=null&&t>un.hideAfter)return null;
  let i=0;while(i<p.length-1&&t>=p[i+1][0])i++;
  let lon,lat,dl=0,dt=0,mv=false;
  if(i>=p.length-1){lon=p[i][1];lat=p[i][2];if(i>0){dl=p[i][1]-p[i-1][1];dt=p[i][2]-p[i-1][2];}}
  else{const a=p[i],b=p[i+1];let k=(t-a[0])/(b[0]-a[0]);k=k*k*(3-2*k);lon=lerp(a[1],b[1],k);lat=lerp(a[2],b[2],k);dl=b[1]-a[1];dt=b[2]-a[2];mv=(Math.abs(dl)+Math.abs(dt))>1e-7;}
  const w=W(lon,lat);return {x:w[0],z:w[1],dx:dl*KX,dz:-dt*KZ,mv,seg:i};}
// 主人公本人の足取り（その出来事の中で t までに通った点の列）
const isHeroUnit=(x,h)=>isHeroSide(x.side,h)&&h.names.some(n=>x.name.includes(n));
// 本人の部隊。hideAfter で消えたら、次の本人の部隊に乗り換える（陸から舟へ、など）
function heroUnits(e,t){const h=headOf(e),a=e.units?e.units.filter(x=>isHeroUnit(x,h)):[];let i=0;while(i<a.length-1&&a[i].hideAfter!=null&&t>a[i].hideAfter)i++;return a.slice(0,i+1);}
function heroTrack(e,t){
  if(!e||!e.heroW)return null;
  if(e.absent)return [e.heroW];
  const us=heroUnits(e,t),un=us.pop();
  if(un){if(us.length){const p=unitPos(un,t);return us.flatMap(u=>u.path.map(q=>W(q[1],q[2]))).concat(p?un.path.slice(0,p.seg+1).map(q=>W(q[1],q[2])).concat([[p.x,p.z]]):[]);}
    const P=un.path.map(q=>W(q[1],q[2]));if(t<un.path[0][0])return [P[0]];
    const p=unitPos(un,Math.min(t,un.hideAfter!=null?un.hideAfter:1));if(!p)return P;return P.slice(0,p.seg+1).concat([[p.x,p.z]]);}
  const r=e.route;
  if(r&&isHeroSide(r.side,headOf(e))){const P=r.pts.map(q=>W(...q));const k=clamp((t-(r.t0||0))/((r.t1||1)-(r.t0||0)),0,1);return partial(P,k);}
  return [e.heroW];}
const heroEnd=e=>{if(!e._end){const tr=heroTrack(e,1);e._end=tr?tr[tr.length-1]:null;}return e._end;};
function unitSize(un){return (0.05+0.0055*Math.sqrt(un.troops))*(un.wide?Math.sqrt(un.wide):1);}

function drawUnit(un,ps,dir,f,t){
  const side=FAC[un.side]||FAC.neutral;const base=side.rgb;
  const routA=un.rout!=null?clamp((t-un.rout)/0.08,0,1):0;
  const S=unitSize(un)*f;const Wd=S*(un.wide||1),Dp=S*0.45;
  const y0=heightAt(ps.x,ps.z);
  const armor=mixc(mixc(base,[0.08,0.07,0.06],0.45),[0.45,0.45,0.45],routA*0.7);
  const ban=mixc(base,[0.6,0.6,0.6],routA*0.6);
  if(un.ship){
    const n=un.wide?7:4;
    for(let i=0;i<n;i++){const ox=(i-(n-1)/2)*Wd/n*1.3,oz=((i%2)-0.5)*Dp*0.8;const o=rot(ox,oz,dir);const bx=ps.x+o[0],bz=ps.z+o[1];const by=Math.max(0,heightAt(bx,bz));
      const sc=S*0.32;const hull=un.iron?[0.12,0.12,0.14]:[0.42,0.28,0.16];
      const tilt=routA>0?Math.sin(st.time*2+i)*0.03*S:0;
      dm(MBOAT,bx,by-0.02*sc+tilt,bz,dir,sc*0.55,sc*0.35,sc*1.1,hull);
      dm(MBOX,bx,by+0.1*sc,bz,dir,sc*0.04,sc*0.75,sc*0.04,DARK);
      dm(MBOX,bx,by+0.35*sc,bz,dir,sc*0.45,sc*0.42,sc*0.02,un.iron?[0.25,0.25,0.25]:ban,0.25);}
    return;
  }
  const cols=un.troops>8000?5:(un.troops>1500?4:3), rows=un.troops>8000?3:2;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    let ox=(c-(cols-1)/2)*Wd/cols, oz=(r-(rows-1)/2)*Dp/rows*1.6;
    if(routA>0){const h1=hash2(c*7+r*13,un.name.length*3+c)*0.8,h2=hash2(r*5+c,un.name.length+11)*0.8;ox+=h1*Wd*0.6*routA;oz+=(h2-0.6)*Dp*2.2*routA;}
    const o=rot(ox,oz,dir);const bx=ps.x+o[0],bz=ps.z+o[1];const by=heightAt(bx,bz);
    dm(MBOX,bx,by,bz,dir,Wd/cols*0.72,S*0.09*(1-routA*0.4),Dp/rows*0.9,armor);
  }
  if(routA<0.9){
    const nb=cols;for(let c=0;c<nb;c++){const ox=(c-(nb-1)/2)*Wd/nb,oz=-Dp*0.75;const o=rot(ox,oz,dir);const bx=ps.x+o[0],bz=ps.z+o[1];const by=heightAt(bx,bz);
      const hp=S*0.42*(1-routA);dm(MBOX,bx,by,bz,dir,S*0.012,hp,S*0.012,DARK);
      const sw=Math.sin(st.time*3+c)*0.08;dm(MBOX,bx+Math.cos(dir)*S*0.035,by+hp*0.55,bz-Math.sin(dir)*S*0.035,dir+sw,S*0.06,hp*0.42,S*0.008,ban,0.25);}
    // 馬印（旗印を立てない部隊だけ）
    if(unitFlag(un))return y0;
    const o=rot(0,-Dp*0.2,dir);const bx=ps.x+o[0],bz=ps.z+o[1];const by=heightAt(bx,bz);
    dm(MBOX,bx,by,bz,dir,S*0.016,S*0.6,S*0.016,DARK);dm(MOCTA,bx,by+S*0.6,bz,st.time,S*0.09,S*0.09,S*0.09,isHeroSide(un.side)?GOLDC:ban,0.5);
  }
  return y0;
}

/* ---- 旗印（図柄は data/flags.js） ---- */
const P_B=prog(`#version 300 es
in vec2 aQ; uniform mat4 uVP; uniform vec3 uO,uR,uL; uniform vec4 uD; uniform float uT; out vec2 vQ; out vec3 vW; out float vS;
void main(){ vQ=aQ; float a=aQ.x*3.4-uT*3.0+aQ.y*1.6+uD.w, k=uD.w<0.0?0.0:aQ.x;   // uD: 幅, 上端, 丈, 揺れの位相（負なら竿）
 vec3 p=uO+uR*((k==0.0&&uD.w<0.0?aQ.x-0.5:aQ.x)*uD.x)+uL*(uD.y-aQ.y*uD.z)+cross(uR,uL)*sin(a)*k*uD.x*0.16;
 vS=1.0-cos(a)*k*0.16; vW=p; gl_Position=uVP*vec4(p,1.0); }`,`#version 300 es
precision highp float;
in vec2 vQ; in vec3 vW; in float vS; uniform sampler2D uTex; uniform vec3 uHem; uniform float uG,uAs; uniform int uPole; out vec4 o;
${COMMON_FS}
void main(){ if(uPole==1){o=vec4(fogit(uHem,vW),1.0);return;}
 vec3 c=texture(uTex,vQ).rgb; float e=min(min(vQ.x,1.0-vQ.x),min(vQ.y,1.0-vQ.y)*uAs);
 c=mix(uHem,c,smoothstep(0.055,0.085,e)); c=mix(c,vec3(dot(c,vec3(0.33))),uG); o=vec4(fogit(c*vS,vW),1.0); }`);
const flagTex={};let flagVao=null,flagQ=[];
function getFlag(id,plain){const key=id+(FLAGS[id].bg?'':plain);if(flagTex[key])return flagTex[key];
  const F=FLAGS[id],r=F.r||(F.t&&F.t[0].length>2||F.n>1?2.9:1.9),h=384,w=Math.round(h/r),c=mkCanvas(w,h),x=c.getContext('2d'),fg=F.fg||'#1c1712',bg=F.bg||plain;
  x.fillStyle=bg;x.fillRect(0,0,w,h);
  if(F.m){const n=F.n||1,R=Math.min(w*0.39,h/n*0.43);for(let i=0;i<n;i++){x.save();x.translate(w/2,h*(n>1?0.04+0.92*(i+0.5)/n:0.47));x.scale(R,R);MOTIF[F.m](x,fg,bg);x.restore();}}
  if(F.t){x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';F.t.forEach((s,i)=>{const cw=w*0.84/F.t.length,sz=Math.min(cw*(F.t.length>1?0.98:0.90),h*0.92/s.length);x.font=`700 ${sz}px ${FLAG_FONT}`;
    [...s].forEach((q,j)=>x.fillText(q,w*0.92-cw*(i+0.5),s.length>1?h*0.04+h*0.92*(j+0.5)/s.length:h*0.45));});}
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
  for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  return flagTex[key]={t,r};}
// 部隊の旗：個別の指定 → 部将の旗 → 陣営の旗 → 無地。flag:false なら立てない
function unitFlag(un){if(un._fl!==undefined)return un._fl;let f=un.flag;
  if(f==null){const n=un.name.replace(/^\S+ (?=\S)/,m=>/^[一二三四五]番 $/.test(m)?'':m),q=PERSON_FLAGS.find(q=>n.startsWith(q[0]));f=q?q[1]:(FLAGS[un.side]?un.side:'plain');}
  return un._fl=f;}
function heroFlag(dt){const H=headOf(EVENTS[st.idx]);if(CLAN)return H.flag||(FLAGS[H.side]?H.side:'plain');let f=null;for(const b of HERO.banner||[])if(b[0]<=dt+1e-6)f=b[1];return f||(FLAGS[HERO.sides[0]]?HERO.sides[0]:'plain');}
// 旗はいつもこちらを向き、見下ろしても読めるように竿を少し奥へ寝かせる
function flagUp(tilt){const k=0.5,sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch);let u=[-sp*sy*k,1-k+cp*k,-sp*cy*k];
  if(tilt){const c=Math.cos(tilt),s=Math.sin(tilt);u=[u[0]*c+cy*s,u[1]*c,u[2]*c-sy*s];}const l=Math.hypot(...u);return u.map(v=>v/l);}
// x,z に竿の長さ len の旗を立て、竿の先の位置を返す
// 近い旗どうしを左右に離し、後ろの旗も読めるようにする。un._ox は画面の右方向へのずれ(km)
let flagT=0,unitBoxes=[];
function spreadFlags(L,hero){const dt=clamp(st.time-flagT,0,5);flagT=st.time;const k=1-Math.exp(-dt*3),rx=Math.cos(cam.yaw),rz=-Math.sin(cam.yaw),B=[];
  for(const q of L){const u=flagUp(0),y=heightAt(q.x,q.z),a=project(q.x,y,q.z),b=project(q.x+u[0]*q.len,y+u[1]*q.len,q.z+u[2]*q.len),c=project(q.x+rx,y,q.z+rz);if(!a||!b||!c)continue;
    const h=a[1]-b[1],w=h*0.76/getFlag(q.id,q.hem).r;B.push({q,x:b[0]+w/2,x0:b[0]+w/2,y0:b[1],y1:b[1]+h*0.76,w,px:Math.abs(c[0]-a[0])||1,fix:q.un===hero});}
  for(let n=0;n<14;n++)for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j],ov=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0);if(ov<0.3*Math.min(a.y1-a.y0,b.y1-b.y0))continue;
    const need=(a.w+b.w)/2*1.04,d=b.x-a.x,g=need-Math.abs(d);if(g<=0)continue;const s=(Math.abs(b.x0-a.x0)>2?b.x0>a.x0:true)?1:-1;
    if(!a.fix)a.x-=s*g*(b.fix?1:0.5);if(!b.fix)b.x+=s*g*(a.fix?1:0.5);}
  unitBoxes=B.filter(b=>!b.fix).map(b=>[b.x-b.w/2,b.y0,b.x+b.w/2,b.y1]);
  for(const b of B)if(!b.fix){const m=b.w*1.5,t=clamp(b.x-b.x0,-m,m)/b.px;b.q.un._ox=b.q.un._ox==null?t:lerp(b.q.un._ox,t,k);}}
function putFlag(id,x,z,len,hem,fall=0){const u=flagUp(fall*1.1),y=heightAt(x,z);flagQ.push({id,o:[x,y,z],u,len,hem,fall});return [x+u[0]*len,y+u[1]*len,z+u[2]*len];}
function drawFlags(){
  if(!flagQ.length)return;gl.useProgram(P_B.p);const U=P_B.U;
  if(!flagVao){const v=[],a=8,b=4;for(let i=0;i<a;i++)for(let j=0;j<b;j++){const p=(m,n)=>v.push(m/a,n/b);p(i,j);p(i,j+1);p(i+1,j);p(i+1,j);p(i,j+1);p(i+1,j+1);}
    flagVao=gl.createVertexArray();gl.bindVertexArray(flagVao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);const l=gl.getAttribLocation(P_B.p,'aQ');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);}
  gl.uniformMatrix4fv(U.uVP,false,VP);gl.uniform3fv(U.uCam,eye);gl.uniform1f(U.uFogD,cam.dist*7+260);gl.uniform3f(U.uFogC,0.80,0.85,0.88);gl.uniform1f(U.uT,st.time);gl.uniform1i(U.uTex,0);
  gl.uniform3f(U.uR,Math.cos(cam.yaw),0,-Math.sin(cam.yaw));
  const F=flagQ.map((q,i)=>({...q,g:getFlag(q.id,q.hem),i}));gl.activeTexture(gl.TEXTURE0);gl.bindVertexArray(flagVao);
  for(const q of F){const h=q.len*0.76;gl.uniform3fv(U.uO,q.o);gl.uniform3fv(U.uL,q.u);
    gl.uniform1i(U.uPole,1);gl.uniform3fv(U.uHem,DARK);gl.uniform4f(U.uD,q.len*0.028,q.len,q.len,-1);gl.drawArrays(gl.TRIANGLES,0,192);
    gl.uniform1i(U.uPole,0);gl.uniform3fv(U.uHem,rgb(q.hem));gl.uniform1f(U.uG,q.fall*0.7);gl.uniform1f(U.uAs,q.g.r);gl.bindTexture(gl.TEXTURE_2D,q.g.t);gl.uniform4f(U.uD,h/q.g.r,q.len*0.98,h,q.i*1.7);gl.drawArrays(gl.TRIANGLES,0,192);}
  flagQ=[];}

/* ---- 動的な平面ジオメトリ（矢印・帯・水面） ---- */
const FL={pos:[],col:[]};
const flBuf={vao:null,pb:null,cb:null};
function flTri(a,b,c,col){FL.pos.push(...a,...b,...c);for(let i=0;i<3;i++)FL.col.push(...col);}
function ribbon(pts,w,col,arrow,lift){ // pts: [[x,z],...] world
  if(pts.length<2)return;
  const P=[];for(let i=0;i<pts.length;i++){P.push([pts[i][0],heightAt(pts[i][0],pts[i][1])+lift,pts[i][1]]);}
  let L=[],Rr=[];
  for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let tx=b[0]-a[0],tz=b[2]-a[2];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
    let ww=w;if(arrow&&i===P.length-1)ww=w*0.4;
    L.push([P[i][0]-tz*ww/2,P[i][1],P[i][2]+tx*ww/2]);Rr.push([P[i][0]+tz*ww/2,P[i][1],P[i][2]-tx*ww/2]);}
  const n=P.length;let endIdx=n-1;
  if(arrow){ // 最後の区間を矢じりに
    const a=P[n-2],b=P[n-1];let tx=b[0]-a[0],tz=b[2]-a[2];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const ah=Math.min(w*3.2,l*0.95+w);
    const base=[b[0]-tx*ah,b[1],b[2]-tz*ah];
    for(let i=0;i<n-2;i++){flTri(L[i],Rr[i],L[i+1],col);flTri(Rr[i],Rr[i+1],L[i+1],col);}
    const bl=[base[0]-tz*w/2,base[1],base[2]+tx*w/2],br=[base[0]+tz*w/2,base[1],base[2]-tx*w/2];
    flTri(L[n-2],Rr[n-2],bl,col);flTri(Rr[n-2],br,bl,col);
    flTri([base[0]-tz*w*1.3,base[1],base[2]+tx*w*1.3],[base[0]+tz*w*1.3,base[1],base[2]-tx*w*1.3],b,col);
    return;}
  for(let i=0;i<endIdx;i++){flTri(L[i],Rr[i],L[i+1],col);flTri(Rr[i],Rr[i+1],L[i+1],col);}
}
function densify(pts,step){const o=[pts[0]];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const l=Math.hypot(b[0]-a[0],b[1]-a[1]);const n=Math.max(1,Math.min(80,Math.ceil(l/step)));for(let k=1;k<=n;k++)o.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)]);}return o;}
function partial(pts,t){ // 0..1 の割合だけ切り出す
  if(t>=1)return pts;if(t<=0)return [pts[0]];let tot=0;const ls=[];for(let i=1;i<pts.length;i++){const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);ls.push(l);tot+=l;}
  let target=tot*t;const o=[pts[0]];for(let i=1;i<pts.length;i++){if(target>ls[i-1]){o.push(pts[i]);target-=ls[i-1];}else{const k=target/ls[i-1];o.push([lerp(pts[i-1][0],pts[i][0],k),lerp(pts[i-1][1],pts[i][1],k)]);break;}}return o;}
function flushFlat(){
  if(!FL.pos.length)return;
  if(!flBuf.vao){flBuf.vao=gl.createVertexArray();gl.bindVertexArray(flBuf.vao);flBuf.pb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,flBuf.pb);let l=gl.getAttribLocation(P_F.p,'aP');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0);
    flBuf.cb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,flBuf.cb);l=gl.getAttribLocation(P_F.p,'aC');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,0,0);}
  gl.bindVertexArray(flBuf.vao);gl.bindBuffer(gl.ARRAY_BUFFER,flBuf.pb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(FL.pos),gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,flBuf.cb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(FL.col),gl.DYNAMIC_DRAW);
  gl.drawArrays(gl.TRIANGLES,0,FL.pos.length/3);FL.pos.length=0;FL.col.length=0;}

/* =====================================================================
   ラベル
===================================================================== */
const labRoot=document.getElementById('labels');
const LB=new Map();let labQ=[];
function lab(key,html,cls,x,y,z,pri,extra){labQ.push({key,html,cls,x,y,z,pri,extra});}
function project(x,y,z){const m=VP;const cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13],cw=m[3]*x+m[7]*y+m[11]*z+m[15];
  if(cw<=0.01)return null;return [(cx/cw*0.5+0.5)*vw,(1-(cy/cw*0.5+0.5))*vh];}
const titleEl=document.querySelector('#hud h1');let titleBox=null,titleVw=-1,heroBox=null;
function flushLabels(){
  if(titleVw!==vw){titleVw=vw;const r=titleEl.getBoundingClientRect();titleBox=[r.left,r.top,r.right,r.bottom];}   // 題字の下に地名を出さない
  labQ.sort((a,b)=>b.pri-a.pri);const placed=[titleBox];
  if(heroBox)placed.push(heroBox);   // 本人の旗を札で隠さない
  const used=new Set();
  for(const q of labQ){const p=project(q.x,q.y,q.z);if(!p)continue;if(p[0]<-50||p[0]>vw+50||p[1]<-20||p[1]>vh+20)continue;
    let el=LB.get(q.key);
    if(!el){el=document.createElement('div');LB.set(q.key,el);labRoot.appendChild(el);el._h='';el._c='';}
    if(el._h!==q.html){el.innerHTML=q.html;el._h=q.html;el._w=0;}
    if(el._c!==q.cls){el.className='lb '+q.cls;el._c=q.cls;el._w=0;}
    if(q.extra&&el._x!==q.extra.id){el._x=q.extra.id;if(q.extra.color)el.style.setProperty('--c',q.extra.color);if(q.extra.title)el.dataset.t=q.extra.title;el.onclick=q.extra.click||null;}
    if(!el._w){el.style.display='block';el._w=el.offsetWidth;el._hh=el.offsetHeight;}
    const center=q.cls.startsWith('pin');
    let lx=p[0]-el._w/2,ly=center?p[1]-el._hh/2:p[1]-el._hh-4;
    // 討死の札は必ず見せる。重なるときは上へ積む
    if(q.cls==='dead')for(let n=0;n<8;n++){const r=placed.find(r=>r!==heroBox&&lx<r[2]&&lx+el._w>r[0]&&ly<r[3]&&ly+el._hh>r[1]);if(!r)break;ly=r[1]-el._hh-1;}
    if(q.pri<90){const free=()=>!placed.some(r=>lx<r[2]&&lx+el._w>r[0]&&ly<r[3]&&ly+el._hh>r[1]);
      if(!free()){const b=q.extra&&q.extra.base&&project(...q.extra.base);if(!b)continue;lx=b[0]-el._w/2;ly=b[1]+10;if(!free())continue;}}   // 部隊の札は、ふさがっていれば足元へ
    placed.push([lx-2,ly-1,lx+el._w+2,ly+el._hh+1]);
    el.style.transform=`translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`;el.style.display='block';used.add(q.key);}
  for(const [k,el] of LB){if(!used.has(k)&&el.style.display!=='none')el.style.display='none';}
  labQ=[];}

/* =====================================================================
   フレーム
===================================================================== */
let last=performance.now();
// 本人の旗と各隊の旗・札が、左上の枠や説明欄に隠れにくい位置へ画面の中心をずらす（手で視点を動かしている間は変えない）
const lens={x:0,y:0,wx:0,wy:0,n:0,idx:-1,hud:null,info:null};
function updLens(dt){
  if(userCam&&!fly)return;
  if(fly)lens.wx=lens.wy=0;
  else if(lens.idx!==st.idx||lens.n++%12===0){lens.idx=st.idx;
    const r=q=>document.querySelector(q).getBoundingClientRect(),H=r('#hud'),I=r('#info'),side=I.left>vw*0.4,R=side&&I.width?I.left:vw,B=side?vh-120:Math.min(vh-120,I.top-62);
    // 旗と札が占める範囲（ずらす前の座標）と重み
    const Q=unitBoxes.map(b=>[(b[0]+b[2])/2-80,b[1]-20,(b[0]+b[2])/2+80,b[3]+8,1]);if(heroBox){const m=side?70:30;Q.push([heroBox[0]-m,heroBox[1]-34,heroBox[2]+m,heroBox[3]+44,9]);};
    for(const q of Q){q[0]-=lens.x;q[2]-=lens.x;q[1]-=lens.y;q[3]-=lens.y;}
    const cut=(q,x,y)=>{const a=q[0]+x,b=q[1]+y,c=q[2]+x,d=q[3]+y,S=(c-a)*(d-b);let v=Math.max(0,Math.min(c,R)-Math.max(a,0))*Math.max(0,Math.min(d,B)-Math.max(b,0));
      v-=Math.max(0,Math.min(c,H.right)-Math.max(a,0))*Math.max(0,Math.min(d,H.bottom)-Math.max(b,0));return 1-clamp(v/S,0,1);};
    const cost=(x,y)=>{let c=(Math.abs(x)+Math.abs(y))*0.0012;for(const q of Q)c+=q[4]*cut(q,x,y);return c;};
    let bx=lens.wx,by=lens.wy,bc=cost(bx,by)-0.15;   // 少しの差では動かさない
    const mx=side?260:360,my=side?240:460;   // 狭い画面では説明欄が下にあるぶん、広く探す
    for(let x=-mx;x<=mx;x+=20)for(let y=-my;y<=my;y+=20){const c=cost(x,y);if(c<bc){bc=c;bx=x;by=y;}}
    lens.wx=bx;lens.wy=by;}
  const dx=lens.wx-lens.x,dy=lens.wy-lens.y,k=Math.min(1-Math.exp(-dt*2.5),dt*160/(Math.hypot(dx,dy)||1));lens.x+=dx*k;lens.y+=dy*k;}   // 急に動かさない（毎秒160pxまで）
function update(dt){
  st.time+=dt;updLens(dt);
  const ev=EVENTS[st.idx];
  if(fly){fly.t+=dt/fly.dur;const k=easeIO(Math.min(1,fly.t));const a=fly.from,b=fly.to;
    cam.tx=lerp(a.tx,b.tx,k);cam.tz=lerp(a.tz,b.tz,k);cam.yaw=lerp(a.yaw,b.yaw,k);cam.pitch=lerp(a.pitch,b.pitch,k);
    cam.dist=Math.exp(lerp(Math.log(a.dist),Math.log(b.dist),k)+fly.bump*Math.sin(Math.PI*k));
    if(fly.t>=1)fly=null;}
  else if(ev){
    if(st.playing){
      if(st.phase<1){st.phase=Math.min(1,st.phase+dt*st.speed/ev.dur*NAR.slow((1-st.phase)*ev.dur/st.speed));}
      else{st.hold+=dt*st.speed;if(NAR.wait())st.hold=Math.min(st.hold,1.2);if(st.hold>2.2){if(st.idx<EVENTS.length-1)select(st.idx+1,true);else playEnding();}}
    }
    if(ev.camKeys&&!userCam){const ks=ev.camKeys;let i=0;while(i<ks.length-1&&st.phase>=ks[i+1][0])i++;let c;
      if(i>=ks.length-1)c=ks[ks.length-1];else{const a=ks[i],b=ks[i+1];let k=(st.phase-a[0])/(b[0]-a[0]);k=k*k*(3-2*k);c=[0,lerp(a[1],b[1],k),lerp(a[2],b[2],k),Math.exp(lerp(Math.log(a[3]),Math.log(b[3]),k)),lerp(a[4],b[4],k),lerp(a[5],b[5],k)];}
      const w=W(c[1],c[2]);const s=1-Math.exp(-dt*3);cam.tx=lerp(cam.tx,w[0],s);cam.tz=lerp(cam.tz,w[1],s);cam.dist=Math.exp(lerp(Math.log(cam.dist),Math.log(c[3]*wide()),s));cam.yaw=lerp(cam.yaw,c[4],s);cam.pitch=lerp(cam.pitch,c[5],s);}
  }
  cam.tx=clamp(cam.tx,XMIN,XMAX);cam.tz=clamp(cam.tz,ZMIN,ZMAX);cam.dist=clamp(cam.dist,0.6,MAXDIST);cam.pitch=clamp(cam.pitch,0.1,1.52);
  const ty=heightAt(cam.tx,cam.tz);cam.ty=lerp(cam.ty,ty,1-Math.exp(-dt*6));
  // 勢力圏のフェード
  const dd=ev?ev.date:Math.floor(HERO.start);
  for(const D of DOM){const on=D[4]<=dd+1e-6&&!(D[5]!=null&&dd>=D[5]);D.a+=((on?1:0)-D.a)*(1-Math.exp(-dt*2.2));}
  st.heroT=Math.min(1,st.heroT+dt/1.2);
  // テロップ・雨
  const capEl=document.getElementById('caption');
  if(ev&&ev.steps&&!fly){let s=null;for(const x of ev.steps)if(x[0]<=st.phase+1e-4)s=x;if(s){if(capEl._t!==s[1]){capEl.textContent=s[1];capEl._t=s[1];}capEl.classList.add('show');}else capEl.classList.remove('show');
    updStepHi(ev,s);}
  else capEl.classList.remove('show');
  const raining=ev&&ev.rain&&!fly&&st.phase>=ev.rain[0]&&st.phase<=ev.rain[1];
  document.getElementById('rain').style.opacity=raining?0.9:0;document.getElementById('rainDark').style.opacity=raining?1:0;
  const ph=document.getElementById('phase');if(!ph._drag){ph.value=Math.round(st.phase*1000);}document.getElementById('phaseT').textContent=Math.round(st.phase*100)+'%';
}

function render(){
  const dpr=Math.min(window.devicePixelRatio||1,2);vw=cv.clientWidth;vh=cv.clientHeight;
  const W2=Math.round(vw*dpr),H2=Math.round(vh*dpr);if(cv.width!==W2||cv.height!==H2){cv.width=W2;cv.height=H2;}
  gl.viewport(0,0,W2,H2);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const cp=Math.cos(cam.pitch);eye=[cam.tx+cam.dist*cp*Math.sin(cam.yaw),cam.ty+cam.dist*Math.sin(cam.pitch),cam.tz+cam.dist*cp*Math.cos(cam.yaw)];
  const minY=heightAt(eye[0],eye[2])+0.08;if(eye[1]<minY)eye[1]=minY;
  const P=persp(0.78,vw/vh,Math.max(0.02,cam.dist*0.02),cam.dist*10+700);P[8]-=lens.x/vw*2;P[9]+=lens.y/vh*2;const V=lookAt(eye,[cam.tx,cam.ty,cam.tz],[0,1,0]);VP=mul(P,V);
  const fogD=cam.dist*7+260, fogC=[0.80,0.85,0.88];
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
  const ev=EVENTS[st.idx];const dt=ev?ev.date:HERO.start;const t=st.phase;
  // 地形
  gl.useProgram(P_T.p);let U=P_T.U;
  gl.uniformMatrix4fv(U.uVP,false,VP);gl.uniform1f(U.uVE,VE);gl.uniform2i(U.uG,NX,NZ);
  gl.uniform3fv(U.uCam,eye);gl.uniform1f(U.uFogD,fogD);gl.uniform3fv(U.uFogC,fogC);gl.uniform1f(U.uTime,st.time);gl.uniform1f(U.uShowDom,st.showDom?1:0);gl.uniform1f(U.uCamD,cam.dist);gl.uniform1f(U.uSnow,MAP.snow||0);
  const hd=headOf(ev),dA=new Float32Array(160),dC=new Float32Array(120),aA=new Float32Array(32);let nd=0,na=0;
  for(const D of DOM){if(D.a<0.01)continue;if(D[6]&&!CLAN){if(na<8){aA.set([D.w[0],D.w[1],D[3],D.a],na*4);na++;}}else if(nd<40){dA.set([D.w[0],D.w[1],D[3],D.a],nd*4);if(CLAN)dC.set(FAC[D[6]].rgb,nd*3);nd++;}}
  gl.uniform4fv(U.uDom,dA);gl.uniform1i(U.uDomN,nd);if(CLAN)gl.uniform3fv(U.uDomC,dC);gl.uniform4fv(U.uAlly,aA);gl.uniform1i(U.uAllyN,na);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,overTex);gl.uniform1i(U.uTex,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,rivTex);gl.uniform1i(U.uRiv,1);gl.activeTexture(gl.TEXTURE0);
  gl.bindVertexArray(terrain.vao);gl.drawElements(gl.TRIANGLES,terrain.n,gl.UNSIGNED_INT,0);
  // 物体
  gl.useProgram(P_O.p);U=P_O.U;gl.uniformMatrix4fv(U.uVP,false,VP);gl.uniform3fv(U.uCam,eye);gl.uniform1f(U.uFogD,fogD);gl.uniform3fv(U.uFogC,fogC);
  gl.disable(gl.CULL_FACE);
  dm(skirt,0,0,0,0,1,1,1,[0.36,0.29,0.21]);
  const res=ev?resOf(ev):resAt(dt);const resC=CBYID[res[1]];resGlow.length=0;
  const cs=clamp(cam.dist*0.013,0.22,7);
  for(const c of CASTLES){if(!castleVisible(c,dt))continue;const isRes=(c===resC)&&!(ev&&ev.after);
    if(c.imp>1&&cam.dist>90&&!isRes)continue;
    const s=isRes?cs*1.35:cs*(c.imp>1?0.8:1);glowK=isRes?0.55+0.15*Math.sin(st.time*2.2):0;drawCastle(c,s,dt,isRes);glowK=0;
    if(st.showLab||isRes){const show=isRes||c.imp===1||cam.dist<70;if(show){const y=heightAt(...c.w)+s*1.1;
      lab('c_'+c.id,castleName(c,dt),'castle'+(isRes?' res':''),c.w[0],y,c.w[1],isRes?95:(c.imp===1?60:40),{id:c.id+ownerAt(c,dt),color:FAC[ownerAt(c,dt)].c,click:()=>showCastle(c)});}}}
  // 合戦の部隊・構造物
  const unitF=clamp(cam.dist/6.5,0.8,40);
  const curTrack=heroTrack(ev,t);
  unitBoxes=[];const ups=[],flagD=clamp(cam.dist,4,300);
  const heroUn=ev&&ev.units&&!ev.absent&&!ev.after?heroUnits(ev,t).pop():null;   // 本人の部隊には、下で本人の旗を立てる
  if(ev&&ev.units){for(const un of ev.units){const p=unitPos(un,t);ups.push(p);}}
  if(ev&&ev.fx){for(const fx of ev.fx){if(fx.t0!=null&&t<fx.t0)continue;
    if(fx.type==='fort'){const w=W(...fx.ll);const y=heightAt(...w);const s=clamp(cam.dist*0.008,0.08,3);
      for(let i=0;i<12;i++){const a=i/12*Math.PI*2;dm(MCYL,w[0]+Math.cos(a)*s*0.6,y,w[1]+Math.sin(a)*s*0.6,0,s*0.05,s*0.32,s*0.05,WOOD);}
      dm(MBOX,w[0],y,w[1],0,s*0.22,s*0.55,s*0.22,WOOD);dm(MROOF,w[0],y+s*0.55,w[1],0,s*0.32,s*0.14,s*0.32,ROOF);
      lab('fx_'+fx.name,fx.name,'struct',w[0],y+s*0.9,w[1],50);}
    else if(fx.type==='fence'){const pts=densify(fx.pts.map(p=>W(...p)),Math.max(0.025,cam.dist*0.004));const s=clamp(cam.dist*0.006,0.03,1);
      for(const q of pts){const y=heightAt(q[0],q[1]);dm(MBOX,q[0],y,q[1],0,s*0.08,s*0.6,s*0.08,WOOD);}
      for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,y=heightAt(mx,mz);const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
        dm(MBOX,mx,y+s*0.42,mz,Math.atan2(b[0]-a[0],b[1]-a[1]),s*0.03,s*0.05,l,WOOD);}}
    else if(fx.type==='ring'){const w=W(...fx.ll);const n=Math.round(clamp(fx.r*2*Math.PI/Math.max(0.05,cam.dist*0.006),24,140));const s=clamp(cam.dist*0.006,0.03,1.2);
      for(let i=0;i<n;i++){const a=i/n*Math.PI*2;const x=w[0]+Math.cos(a)*fx.r,z=w[1]+Math.sin(a)*fx.r;dm(MBOX,x,heightAt(x,z),z,-a,s*0.08,s*0.5,s*0.08,WOOD);}}
    else if(fx.type==='levee'){for(const q of densify(fx.pts.map(p=>W(...p)),0.05))dm(MBOX,q[0],heightAt(...q)-0.02,q[1],0.5,0.10,0.07,0.10,[0.66,0.58,0.42]);}
    else if(fx.type==='mark'){const w=W(...fx.ll);lab('fx_'+fx.name,fx.name,'struct',w[0],heightAt(...w)+cam.dist*0.01,w[1],48);}
  }}
  if(ev&&ev.units){
    const flagLen=un=>flagD*(0.066+0.026*Math.min(1,un.troops/8000)),L=[];
    ev.units.forEach((un,i)=>{const p=ups[i],id=p&&unitFlag(un);if(!id||(un.rout!=null&&t>=un.rout))return;
      L.push(un===heroUn?{un,x:p.x,z:p.z,id:heroFlag(dt),len:clamp(cam.dist*0.018,0.06,9)*7.4,hem:FAC[un.side].c}:{un,x:p.x,z:p.z,id,len:flagLen(un),hem:FAC[un.side].c});});
    if(!heroUn&&curTrack&&!ev.absent){const h=curTrack[curTrack.length-1];const q={un:{},x:h[0],z:h[1],id:heroFlag(dt),len:clamp(cam.dist*0.018,0.06,9)*7.4,hem:FAC[hd.side].c};L.push(q);spreadFlags(L,q.un);}else spreadFlags(L,heroUn);
    // 敵方向
    const cen=[[0,0,0],[0,0,0],[0,0,0]];ev.units.forEach((un,i)=>{const p=ups[i];if(!p)return;const tm=un.team!=null?un.team:teamOf(un.side);cen[tm][0]+=p.x;cen[tm][1]+=p.z;cen[tm][2]++;});
    ev.units.forEach((un,i)=>{const p=ups[i];if(!p)return;const tm=un.team!=null?un.team:teamOf(un.side);let dir;
      if(p.mv)dir=Math.atan2(p.dx,p.dz);
      else{const o=cen[tm===0?1:0];if(o[2]){dir=Math.atan2(o[0]/o[2]-p.x,o[1]/o[2]-p.z);}else if(p.dx||p.dz)dir=Math.atan2(p.dx,p.dz);else dir=0;}
      un._dir=dir;drawUnit(un,p,dir,unitF,t);
      const routed=un.rout!=null&&t>=un.rout;const S=unitSize(un)*unitF;let tip=[p.x,heightAt(p.x,p.z)+S*0.75,p.z];
      const fall=un.rout!=null?clamp((t-un.rout)/0.08,0,1):0,fid=unitFlag(un);
      if(fid&&fall<1&&un!==heroUn)tip=putFlag(fid,p.x+(un._ox||0)*Math.cos(cam.yaw),p.z-(un._ox||0)*Math.sin(cam.yaw),flagLen(un),FAC[un.side].c,fall);
      lab('u_'+st.idx+'_'+i,`<b>${un.name}</b><small>${un.troops>=100&&!un.ship&&!un.q?un.troops.toLocaleString()+'人':''}</small>`,'unit'+(routed?' rout':''),...tip,isHeroSide(un.side)?72:70,{id:un.side,color:FAC[un.side].c,base:[p.x,heightAt(p.x,p.z),p.z]});
      if(un.dead!=null&&t>=un.dead){lab('d_'+st.idx+'_'+i,'✖ '+(un.deadName||un.name+' 討死'),'dead',p.x,heightAt(p.x,p.z)+S*1.4,p.z,92);}
    });
  }
  // 主人公の現在地
  let heroPos=null;heroBox=null;
  if(curTrack){const to=curTrack[curTrack.length-1];const from=st.heroFrom||to;const k=easeIO(st.heroT);heroPos=[lerp(from[0],to[0],k),lerp(from[1],to[1],k)];
    const dead=ev.units&&ev.units.find(x=>isHeroUnit(x,hd)&&x.dead!=null&&t>=x.dead);
    if(!dead){const s=clamp(cam.dist*0.018,0.06,9);
      // 地面の輪と竿で、真下の一点が現在地だと分かるようにする
      for(let i=0;i<20;i++){const a=i/20*Math.PI*2,rx=heroPos[0]+Math.cos(a)*s*0.8,rz=heroPos[1]+Math.sin(a)*s*0.8;dm(MBOX,rx,heightAt(rx,rz),rz,-a,s*0.1,s*0.1,s*0.27,GOLDC,0.7);}
      const tip=putFlag(heroFlag(dt),heroPos[0],heroPos[1],s*7.4,FAC[hd.side].c);
      {const a=project(...tip),b=project(heroPos[0],heightAt(...heroPos),heroPos[1]);if(a&&b){const h=(b[1]-a[1])*0.76;heroBox=[a[0]-3,a[1],a[0]+h/1.9,a[1]+h];}}
      dm(MOCTA,tip[0],tip[1]-s*0.1,tip[2],st.time*1.2,s*0.42,s*0.6,s*0.42,GOLDC,0.55);
      const age=hd.born==null?'':` ${Math.floor(ev.date-hd.born)}歳`;lab('hero',`${hd.short}${age}${ev.absent&&!fly?'（'+ev.absentAt+'）':''}`,'hero',tip[0],tip[1]+s*0.5,tip[2],99);}
  }
  drawFlags();gl.useProgram(P_O.p);U=P_O.U;
  // ---- 半透明パス ----
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  // 炎・硝煙
  if(ev&&ev.fx){for(const fx of ev.fx){
    if(fx.type==='fire'&&t>=fx.t0&&t<=fx.t1){const w=W(...fx.ll);const k=clamp((t-fx.t0)/0.05,0,1)*clamp((fx.t1-t)/0.05+0.6,0,1);const r=Math.max(fx.r*Math.max(1,cam.dist/12),clamp(cam.dist*0.013,0.22,7)*0.75);
      for(let i=0;i<9;i++){const a=i*2.4,rr=r*(0.2+0.8*((i*37)%10)/10);const x=w[0]+Math.cos(a)*rr,z=w[1]+Math.sin(a)*rr;const y=heightAt(x,z);
        const fh=r*(0.5+0.4*Math.sin(st.time*9+i*1.7))*k;dm(MCONE,x,y,z,st.time+i,r*0.35,fh,r*0.35,i%2?[1,0.45,0.08]:[1,0.75,0.2],1,0.85);
        const sm=(st.time*0.25+i*0.13)%1;dm(MOCTA,x,y+fh+sm*r*2.2,z,i,r*(0.3+sm*0.6),r*(0.3+sm*0.6),r*(0.3+sm*0.6),[0.25,0.23,0.22],0.2,0.35*(1-sm)*k);}}
    if(fx.type==='guns'&&t>=fx.t0&&t<=fx.t1){const pts=densify(fx.pts.map(p=>W(...p)),Math.max(0.05,cam.dist*0.01));const s=clamp(cam.dist*0.01,0.03,1.5);
      pts.forEach((q,i)=>{const ph=Math.sin(st.time*11+i*7.31);const y=heightAt(q[0],q[1])+s*0.25;if(ph>0.55){dm(MOCTA,q[0],y,q[1],i,s*0.3,s*0.3,s*0.3,[1,0.95,0.7],1,0.95);}
        const sm=(st.time*0.6+i*0.37)%1;dm(MOCTA,q[0]+sm*s*0.8,y+sm*s*0.8,q[1],i,s*(0.4+sm),s*(0.4+sm),s*(0.4+sm),[0.92,0.92,0.9],0.6,0.45*(1-sm));});}
  }}
  // 平面系：軌跡・矢印・水攻め
  gl.useProgram(P_F.p);U=P_F.U;gl.uniformMatrix4fv(U.uVP,false,VP);gl.uniform3fv(U.uCam,eye);gl.uniform1f(U.uFogD,fogD);gl.uniform3fv(U.uFogC,fogC);
  const lift=cam.dist*0.004+0.01;
  // 居城の足元の輝き（中心ほど明るい光の円を、地形に沿わせて加算）
  for(const [x,y,z,s] of resGlow){const pl=0.85+0.15*Math.sin(st.time*2.2),R=[0,0.7,1.5,2.7],A=[0.85,0.62,0.24,0],n=30;
    const V=(r,i)=>{const a=i/n*Math.PI*2,px=x+Math.cos(a)*r*s,pz=z+Math.sin(a)*r*s;return [px,heightAt(px,pz)+lift,pz];};
    const put=(v,a)=>{FL.pos.push(...v);FL.col.push(1,0.80,0.30,a*pl);};
    for(let q=0;q<3;q++)for(let i=0;i<n;i++){const a=V(R[q],i),b=V(R[q],i+1),e=V(R[q+1],i),f=V(R[q+1],i+1);put(a,A[q]);put(e,A[q+1]);put(b,A[q]);put(b,A[q]);put(e,A[q+1]);put(f,A[q+1]);}}
  if(resGlow.length){gl.blendFunc(gl.SRC_ALPHA,gl.ONE);flushFlat();gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
  // 近景だけの小川
  for(const s of STREAMS)if(cam.dist<s.near)ribbon(s.pts,s.w,[0.30,0.48,0.55,1],false,0.012);
  // 居城の移転（金の太線）
  const rb=RES.filter(r=>r[0]<=dt+1e-6);{let i=rb.length;while(--i>0)if(rb[i][3])break;if(i>0)rb.splice(0,i);}   // 4つ目に 1 を書いた居城からは、線を引き直す（別の人・別の家になったとき）
  const rp=rb.map(r=>CBYID[r[1]].w);if(rp.length>1&&!(ev&&(ev.units||ev.route)&&cam.dist<250)){ribbon(densify(rp,1.0),cam.dist*0.006,[0.98,0.72,0.12,0.85],false,lift*1.4);}
  // 出来事のルート
  if(ev&&ev.route&&!fly){const r=ev.route;const t0=r.t0||0,t1=r.t1||1;const k=clamp((t-t0)/(t1-t0),0,1);if(k>0){const pts=densify(r.pts.map(p=>W(...p)),Math.max(0.2,cam.dist*0.01));const c=FAC[r.side].rgb;
    ribbon(partial(pts,k),cam.dist*0.007,[c[0],c[1],c[2],0.8],k<1,lift*1.2);if(r.label){const m=r.pts[Math.floor(r.pts.length/2)];const w=W(...m);lab('rl',r.label,'struct',w[0],heightAt(...w)+cam.dist*0.02,w[1],55);}}}
  // 部隊の進軍の矢印
  if(ev&&ev.units&&!fly){ev.units.forEach((un,i)=>{const p=ups[i];if(!p||un.path.length<2)return;if(un.hideAfter!=null&&t>un.hideAfter)return;
    const pts=[];for(let j=0;j<=p.seg&&j<un.path.length;j++){pts.push(W(un.path[j][1],un.path[j][2]));}pts.push([p.x,p.z]);
    const cl=[];for(const q of pts){if(!cl.length||Math.hypot(q[0]-cl[cl.length-1][0],q[1]-cl[cl.length-1][1])>1e-4)cl.push(q);}if(cl.length<2)return;
    const c=FAC[un.side].rgb;const routed=un.rout!=null&&t>=un.rout;
    ribbon(densify(cl,Math.max(0.03,cam.dist*0.008)),unitSize(un)*unitF*0.15,[c[0],c[1],c[2],routed?0.35:0.75],true,lift);});}
  // 水攻め
  if(ev&&ev.fx){for(const fx of ev.fx){if(fx.type!=='flood'||t<fx.t0)continue;const w=W(...fx.ll);const k=clamp((t-fx.t0)/(fx.t1-fx.t0),0,1);const y=heightAt(...w)+k*0.05*VE+0.01;const n=48;
    for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2;const rx=fx.rx*(0.3+0.7*k),rz=fx.rz*(0.3+0.7*k);
      flTri([w[0],y,w[1]],[w[0]+Math.cos(a1)*rx,y,w[1]+Math.sin(a1)*rz],[w[0]+Math.cos(a0)*rx,y,w[1]+Math.sin(a0)*rz],[0.35,0.55,0.70,0.75]);}}}
  flushFlat();
  gl.depthMask(true);gl.disable(gl.BLEND);
  // 地名
  if(st.showLab){for(const p of PLACES){const [cls,n,lo,la]=p;const w=W(lo,la);
      if(cls==='prov'&&(cam.dist<90||cam.dist>1200))continue;if(cls==='sea'&&cam.dist<40)continue;if(cls==='riv'&&cam.dist>130)continue;if(cls==='city'&&cam.dist>500)continue;
      lab('p_'+n,n,cls,w[0],heightAt(...w)+0.3,w[1],cls==='city'?58:(cls==='prov'?20:15));}}
  // 過去の出来事のピン
  if(st.idx>=0&&cam.dist>35){for(let i=0;i<EVENTS.length;i++){if(i===st.idx)continue;const e=EVENTS[i];if(i>st.idx&&cam.dist<300)continue;
    lab('pin'+i,'','pin'+(i>st.idx?' future':''),e.w[0],heightAt(...e.w)+0.2,e.w[1],i<st.idx?30:10,{id:'pin'+i,color:TYPES[e.type].c,title:e.title+'（'+Math.floor(e.date)+'）',click:()=>select(i,st.playing)});}}
  else if(st.idx<0){for(let i=0;i<EVENTS.length;i++){const e=EVENTS[i];lab('pin'+i,'','pin',e.w[0],heightAt(...e.w)+0.2,e.w[1],10,{id:'pin'+i,color:TYPES[e.type].c,title:e.title+'（'+Math.floor(e.date)+'）',click:()=>{hideIntro();select(i,false);}});}}
  flushLabels();
}
function frame(now){const dt=Math.min(0.05,(now-last)/1000);last=now;if(END.on)drawEnding(dt);else{update(dt);render();}NAR.go();requestAnimationFrame(frame);}

/* =====================================================================
   UI
===================================================================== */
const $=s=>document.querySelector(s);
function fmtAge(e){const B=headOf(e).born;if(B==null)return '';const m=Math.floor(e.date-B);const k=Math.floor(e.date)-Math.floor(B)+1;return e.after?'（没後）':`満${m}歳（数え${k}）`;}
function select(i,play){
  i=clamp(i,0,EVENTS.length-1);const prev=EVENTS[st.idx];
  st.heroFrom=prev?heroEnd(prev):null;st.heroT=st.heroFrom?0:1;
  st.idx=i;st.phase=0;st.hold=0;userCam=false;if(play!=null)st.playing=play;
  flyTo(camFor(EVENTS[i]));
  updPanel();updTimeline();updHud();updPlayBtn();
  const capEl=$('#caption');capEl._t='';NAR.cue();
}
function updHud(){const e=EVENTS[st.idx];if(!e)return;
  const y=Math.floor(e.date);$('#sYear').textContent=y+'年';$('#sAge').textContent=CLAN?`${headOf(e).name}${headOf(e).role?`（${headOf(e).role}）`:''}`:fmtAge(e);if(CLAN)updClan(e);
  const r=resOf(e);$('#sRes').textContent=e.after?'—':castleName(CBYID[r[1]],e.date);
  if(CLAN){const g={};for(const D of DOM)if(D[4]<=e.date+1e-6&&!(D[5]!=null&&e.date>=D[5]))(g[D[6]]=g[D[6]]||[]).push(D[0]);
    $('#sDom').innerHTML=Object.entries(g).map(([k,a])=>`<i style="background:${FAC[k].c}"></i>${a.length>6?a.slice(0,5).join('・')+` ほか${a.length-5}`:a.join('・')}`).join('<br>')||'—';return;}
  const names=[];for(const D of DOM){if(D[6])continue;if(D[4]<=e.date+1e-6&&!(D[5]!=null&&e.date>=D[5])){const n=D[0];if(!names.includes(n))names.push(n);}}
  $('#sDom').textContent=names.length?names.join('・'):'—';}
function updPanel(){const e=EVENTS[st.idx];if(!e)return;const ty=TYPES[e.type];
  let h=`<div class="era">${ERAS[e.era]?ERAS[e.era].n:''}　｜　${st.idx+1} / ${EVENTS.length}</div><h2>${e.title}</h2><div class="date">${e.jp}${fmtAge(e)?`　・　${CLAN?headOf(e).short+' ':''}${fmtAge(e)}`:''}</div>
  <div class="tags"><span class="tag" style="background:${ty.c};color:#111">${ty.n}</span><span class="tag">${e.place}</span></div>`;
  if(e.absent)h+=`<div class="absent">このとき${headOf(e).short}は<b>${e.absentAt}</b>にあり、この場にはいない（地図上の大きな旗印）。</div>`;
  h+=`<p>${e.text}</p>`;
  if(e.sides){h+=`<h3>布陣・兵力</h3><table>`;for(const [s,n,tr] of e.sides)h+=`<tr><td><span class="chip" style="background:${FAC[s].c}"></span>${FAC[s].n}</td><td>${n}</td><td>${tr}</td></tr>`;h+=`</table>`;}
  if(e.result)h+=`<h3>結果と意味</h3><p>${e.result}</p>`;
  if(e.steps){h+=`<h3>戦況の推移（クリックで移動）</h3><div class="steps">`;e.steps.forEach((s,k)=>{h+=`<div data-t="${s[0]}" data-k="${k}">${Math.round(s[0]*100)}%　${s[1]}</div>`;});h+=`</div>`;}
  if(e.units){h+=`<p class="note">地図上の四角い隊列が各部隊、色つきの矢印がその進路。旗印はその家や部将のもの（縁の色が陣営）、✖は討死・自害を示します。</p>`;}
  if(st.idx>=EVENTS.length-2)h+=`<p><button id="evEnd">終幕：${CLAN?'歴代の顔でたどる興亡':HERO.short+'の顔でたどる生涯'} ▶</button></p>`;
  $('#infoBody').innerHTML=h;$('#info').scrollTop=0;if($('#evEnd'))$('#evEnd').onclick=playEnding;
  $('#infoBody').querySelectorAll('.steps div').forEach(el=>el.onclick=()=>{st.phase=+el.dataset.t;st.hold=0;fly=null;});
}
let _stepHi=null;
function updStepHi(e,s){const k=s?e.steps.indexOf(s):-1;if(_stepHi===k)return;_stepHi=k;$('#infoBody').querySelectorAll('.steps div').forEach(el=>el.classList.toggle('on',+el.dataset.k===k));}
function updPlayBtn(){$('#bPlay').textContent=st.playing?'⏸ 停止':'▶ 再生';$('#bPlay').classList.toggle('on',st.playing);}
// タイムライン
const [Y0,Y1]=HERO.timeline,EVEN=HERO.timelineEven||0;   // EVEN：0=年に比例、1=出来事を等間隔に。間はその混ぜ合わせ
const _xk=[Y0,...EVENTS.map(e=>e.date),Y1];
function xp(y){const lin=(y-Y0)/(Y1-Y0)*100;if(!EVEN)return lin;let k=0;while(k<_xk.length-2&&y>=_xk[k+1])k++;
  const r=(k+clamp((y-_xk[k])/(_xk[k+1]-_xk[k]||1),0,1))/(_xk.length-1)*100;return lin*(1-EVEN)+r*EVEN;}
function buildTimeline(){const bar=$('#bar');let h='';
  for(const e of ERAS)h+=`<div class="era" style="left:${xp(e.a)}%;width:${xp(e.b)-xp(e.a)}%;background:${e.c}">${e.n}</div>`;
  h+='<div class="axis"></div>';{const ys=[];if(!CLAN)for(let y=Math.ceil(Y0/5)*5;y<Y1;y+=5)ys.push(y);
  if(CLAN)EVENTS.forEach(e=>{const y=Math.floor(e.date);if(y>=Y0&&ys.every(q=>Math.abs(xp(q)-xp(y))>3.4))ys.push(y);});
  else if(EVEN)for(let y=Math.ceil(Y0);y<Y1;y++)if(ys.every(q=>Math.abs(xp(q)-xp(y))>3.4))ys.push(y);
  let lastY=-99;ys.sort((a,b)=>a-b);   // 狭い画面では、重なる年を隠す（sub）
  for(const y of ys){const s=xp(y)-lastY<9.5;if(!s)lastY=xp(y);h+=`<div class="yr${s?' sub':''}" style="left:${xp(y)}%">${y}</div>`;}}
  let lastX=-99,stack=0;
  EVENTS.forEach((e,i)=>{const x=xp(e.date);if(x-lastX<0.9)stack++;else stack=0;lastX=x;h+=`<div class="dot" data-i="${i}" style="left:${x}%;top:${24-stack*7}px;background:${TYPES[e.type].c}"></div>`;});
  h+='<div class="now" id="now"></div>';bar.innerHTML=h;
  const tip=$('#tip');
  bar.querySelectorAll('.dot').forEach(el=>{const e=EVENTS[+el.dataset.i];
    el.onclick=()=>{hideIntro();select(+el.dataset.i,st.playing);};
    el.onmouseenter=ev=>{tip.style.display='block';tip.textContent=`${Math.floor(e.date)}年　${e.title}`;};
    el.onmousemove=ev=>{tip.style.left=Math.min(ev.clientX+10,innerWidth-260)+'px';tip.style.top=(ev.clientY-30)+'px';};
    el.onmouseleave=()=>tip.style.display='none';});
  // 年表
  let c='';ERAS.forEach((er,k)=>{c+=`<div class="ch">${er.n}</div>`;EVENTS.forEach((e,i)=>{if(e.era!==k)return;c+=`<div class="ev" data-i="${i}"><span class="d" style="background:${TYPES[e.type].c}"></span><span class="y">${Math.floor(e.date)}</span><span>${e.title}</span></div>`;});});
  $('#chron').innerHTML=c;$('#chron').querySelectorAll('.ev').forEach(el=>el.onclick=()=>{hideIntro();select(+el.dataset.i,st.playing);});
}
function updTimeline(){document.querySelectorAll('#bar .dot').forEach(el=>el.classList.toggle('on',+el.dataset.i===st.idx));
  const e=EVENTS[st.idx];if(e)$('#now').style.left=xp(e.date)+'%';
  document.querySelectorAll('#chron .ev').forEach(el=>{const on=+el.dataset.i===st.idx;el.classList.toggle('on',on);if(on&&$('#chron').classList.contains('open'))el.scrollIntoView({block:'nearest'});});}
function showCastle(c){const e=EVENTS[st.idx];const dt=e?e.date:Math.floor(HERO.start);const hist=c.own.map(o=>`${Math.floor(o[0])}年〜 ${FAC[o[1]].n||'—'}`).join('<br>');
  const r=RES.find(x=>x[1]===c.id);
  $('#infoBody').innerHTML=`<div class="era">城の情報</div><h2>${castleName(c,dt)}</h2>${r?`<div class="tags"><span class="tag" style="background:#e3b22b;color:#111">${CLAN?'主役':HERO.short}の居城</span><span class="tag">${Math.floor(r[0])}年〜：${r[2]}</span></div>`:''}
  <h3>城主の変遷（概略）</h3><p>${hist}${c.to?`<br>${Math.floor(c.to)}年ごろ 廃城・焼失`:''}</p><p class="note">出来事の解説に戻るには、年表か下のタイムラインを選んでください。</p>
  <p><button id="backEv" style="background:#3d3322;color:#fff;border:1px solid #6b5a33;border-radius:4px;padding:4px 12px;cursor:pointer">← 出来事の解説に戻る</button></p>`;
  $('#backEv').onclick=updPanel;
  flyTo([c.ll[0],c.ll[1],Math.min(cam.dist,6),cam.yaw,0.7]);userCam=true;}

// ボタン
$('#bPlay').onclick=()=>{hideIntro();if(st.idx<0){select(0,true);return;}st.playing=!st.playing;if(st.playing&&st.phase>=1){st.hold=99;}updPlayBtn();};
$('#bPrev').onclick=()=>{hideIntro();select(Math.max(0,st.idx-1),st.playing);};
$('#bNext').onclick=()=>{hideIntro();if(st.idx===EVENTS.length-1)playEnding();else select(st.idx+1,st.playing);};
const SPEEDS=[1,2,4,0.5];$('#bSpeed').onclick=()=>{const k=(SPEEDS.indexOf(st.speed)+1)%SPEEDS.length;st.speed=SPEEDS[k];$('#bSpeed').textContent='×'+st.speed;};
$('#bOver').onclick=()=>{userCam=true;flyTo(overCam(),2.2);};
$('#bChron').onclick=()=>{$('#chron').classList.toggle('open');$('#bChron').classList.toggle('on');updTimeline();};
$('#bDom').onclick=()=>{st.showDom=!st.showDom;$('#bDom').classList.toggle('on',st.showDom);};
$('#bLab').onclick=()=>{st.showLab=!st.showLab;$('#bLab').classList.toggle('on',st.showLab);};
$('#infoToggle').onclick=()=>{$('#info').classList.toggle('min');$('#infoToggle').textContent=$('#info').classList.contains('min')?'▲':'▼';};
const ph=$('#phase');ph.addEventListener('input',()=>{ph._drag=true;st.phase=ph.value/1000;st.hold=0;fly=null;if(st.playing){st.playing=false;updPlayBtn();}});
ph.addEventListener('change',()=>{ph._drag=false;});
addEventListener('keydown',e=>{if(END.on){if(e.key==='Escape')closeEnding();return;}if(e.target.tagName==='INPUT'&&e.target.type!=='range')return;
  if(e.code==='Space'){e.preventDefault();$('#bPlay').click();}else if(e.code==='ArrowRight'){$('#bNext').click();}else if(e.code==='ArrowLeft'){$('#bPrev').click();}else if(e.key==='o'||e.key==='O'){$('#bOver').click();}});
function hideIntro(){$('#intro').style.display='none';}
$('#bStart').onclick=()=>{hideIntro();NAR.on=!!VOICE&&NAR.ok();narUI();select(0,true);};
$('#bMute').onclick=()=>{hideIntro();NAR.on=false;narUI();select(0,true);};
// 語り（仕組みは narration.js）。終幕では、まとめの語りと辞世などの詩を読む
const NARH={key:()=>END.on?(!END.T?'wait':END.T<END_BURN+2.6?'end':END.T<END_FIN||NAR.key==='poem'?'poem':'fin'):st.idx,text:k=>!VOICE?'':typeof k==='number'?VOICE.ev[k]:VOICE[k],playing:()=>END.on||st.playing,fast:()=>!END.on&&st.speed>1,ui:narUI};
function narUI(){const ok=!!VOICE&&NAR.ok(),b=$('#bT');b.disabled=!ok;b.classList.toggle('on',NAR.on);b.title=ok?'場面の説明を声で読む':'この端末には日本語の読み上げの声がありません';$('#bMute').style.display=ok?'':'none';$('#narNote').style.display=ok?'':'none';}
$('#bT').onclick=()=>{NAR.toggle();};narUI();
$('#bFree').onclick=()=>{hideIntro();flyTo(overCam(),1.5);};

/* ---- 家の物語（HERO.heads）だけの表示：勢力の推移と系図 ---- */
// 治めた範囲を、勢力圏 DOM の [6]家・[7]国の数（省略すると1）から家ごとに積み上げる。横は下の年表と同じ並び
const POW={w:0,sides:[],pts:[]};
function powerAt(y){const v=POW.sides.map(()=>0);for(const D of DOM)if(D[4]<=y+1e-6&&!(D[5]!=null&&y>=D[5]))v[POW.sides.indexOf(D[6])]+=D[7]==null?1:D[7];return v;}
function drawPower(now){const c=$('#powCv'),w=c.clientWidth,h=c.clientHeight,r=Math.min(devicePixelRatio||1,2);if(!w)return;c.width=w*r;c.height=h*r;const x=c.getContext('2d');x.scale(r,r);
  const H=t=>Math.sqrt(t/POW.max)*(h-3),X=y=>xp(y)/100*w;                       // 高さは平方根。小さな時代も見えるように
  for(let k=POW.sides.length-1;k>=0;k--){x.fillStyle=FAC[POW.sides[k]].c;x.beginPath();x.moveTo(0,h);
    for(const [y,v] of POW.pts){const t=v.reduce((a,b)=>a+b,0),s=v.slice(0,k+1).reduce((a,b)=>a+b,0);x.lineTo(X(y),h-(t?H(t)*s/t:0));}x.lineTo(w,h);x.fill();}
  x.fillStyle='rgba(12,10,8,.62)';x.fillRect(X(now),0,w,h);x.fillStyle='#fff';x.fillRect(X(now)-1,0,2,h);}
function buildClan(){POW.sides=[...new Set(DOM.map(D=>D[6]))];const E=1e-3,ys=new Set([Y0,Y1]);DOM.forEach(D=>[D[4],D[5]].forEach(y=>{if(y!=null){ys.add(y-E);ys.add(y+E);}}));
  POW.pts=[...ys].filter(y=>y>=Y0&&y<=Y1).sort((a,b)=>a-b).map(y=>[y,powerAt(y)]);POW.max=Math.max(...POW.pts.map(p=>p[1].reduce((a,b)=>a+b,0)));
  const T=HERO.tree,CW=36,RH=76,X=n=>20+n.x*CW,Y=n=>14+n.g*RH,by={};T.forEach(n=>by[n.id]=n);
  const hgt=n=>[...n.n].length*14+10,w=20+Math.max(...T.map(n=>n.x))*CW+40,h=14+Math.max(...T.map(n=>n.g))*RH+90;
  let s=`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`;
  for(const n of T)if(n.p){const p=by[n.p],x0=X(p),y0=Y(p)+hgt(p),x1=X(n),y1=Y(n),m=y1-9;s+=`<path d="M${x0} ${y0}V${m}H${x1}V${y1}" fill="none" stroke="#8a7a58" stroke-width="1.4"${n.q?' stroke-dasharray="3 3"':''}/>`;}
  for(const n of T)s+=`<g class="tn" data-id="${n.id}" style="--c:${FAC[n.side].c}"><rect x="${X(n)-11}" y="${Y(n)}" width="22" height="${hgt(n)}" rx="3"/>${[...n.n].map((q,i)=>`<text x="${X(n)}" y="${Y(n)+17+i*14}">${q}</text>`).join('')}${n.x_?`<text class="x" x="${X(n)+13}" y="${Y(n)+5}">✖</text>`:''}</g>`;
  $('#tree .sc').innerHTML=s+'</svg>';
  $('#tree').querySelectorAll('.tn').forEach(el=>{const n=by[el.dataset.id];
    el.onclick=()=>{$('#treeNote').innerHTML=`<b>織田${n.n}</b>　${FAC[n.side].n}<br>${n.t||''}${n.x_?`<br><span class="x">✖ ${n.x_}</span>`:''}${n.e!=null?'<br><button>この人の場面へ ▶</button>':''}`;const b=$('#treeNote button');if(b)b.onclick=()=>{hideIntro();select(EVENTS.findIndex(e=>e.title.includes(n.e)),st.playing);};};});
  $('#bTree').onclick=()=>{const o=$('#tree').classList.toggle('open');$('#bTree').classList.toggle('on',o);if(o){$('#chron').classList.remove('open');$('#bChron').classList.remove('on');updClan(EVENTS[st.idx]);}};
  $('#bChron').addEventListener('click',()=>{$('#tree').classList.remove('open');$('#bTree').classList.remove('on');});
  addEventListener('resize',()=>drawPower(EVENTS[st.idx]?EVENTS[st.idx].date:Y0));drawPower(Y0);}
function updClan(e){const dt=e?e.date:HERO.start;drawPower(dt);const t=powerAt(dt).reduce((a,b)=>a+b,0);$('#powT').textContent=t>=1.5?`約${Math.round(t)}か国`:t>=.25?'約1か国以下':t>0?'数郡〜数万石':'—';
  const hd=headOf(e);let on=null;$('#tree').querySelectorAll('.tn').forEach(el=>{const n=HERO.tree.find(n=>n.id===el.dataset.id),h=n.id===hd.tree;el.classList.toggle('yet',n.a>dt);el.classList.toggle('gone',n.z<dt-1e-3&&!h);el.classList.toggle('on',h);el.classList.toggle('out',!!n.x_&&dt>=(n.xt||n.z)-.02);if(h)on=el;});
  if(on&&$('#tree').classList.contains('open')){const q=$('#tree .sc'),b=on.getBBox();q.scrollTo({left:b.x-q.clientWidth/2,top:b.y-q.clientHeight/2,behavior:'smooth'});}}

// カメラ操作
const ptrs=new Map();let pinch=null;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button,mod:e.shiftKey||e.ctrlKey||e.metaKey});if(ptrs.size===2)pinch=null;});
function pan(dx,dy){const k=cam.dist*0.0016;const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw);cam.tx-=(c*dx)*k;cam.tz-=(-s*dx)*k;cam.tx+=(-s)*dy*k;cam.tz+=(-c)*dy*k;}
function interact(){userCam=true;fly=null;}
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(ptrs.size===1){if(Math.abs(dx)+Math.abs(dy)<0.5)return;interact();
    if(p.b===2||p.b===1||p.mod)pan(dx,dy);else{cam.yaw-=dx*0.006;cam.pitch=clamp(cam.pitch+dy*0.004,0.1,1.52);}}
  p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===2){const a=[...ptrs.values()];const mx=(a[0].x+a[1].x)/2,my=(a[0].y+a[1].y)/2,d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);
    if(pinch){interact();cam.dist=clamp(cam.dist*pinch.d/d,0.6,MAXDIST);pan(mx-pinch.mx,my-pinch.my);const ang=Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x);cam.yaw-=(ang-pinch.ang);pinch.ang=ang;}
    pinch={mx,my,d,ang:pinch?pinch.ang:Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x)};}});
const up=e=>{ptrs.delete(e.pointerId);pinch=null;};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();interact();cam.dist=clamp(cam.dist*Math.exp(e.deltaY*0.0011),0.6,MAXDIST);},{passive:false});

/* =====================================================================
   起動
===================================================================== */
setTimeout(()=>{
  const t0=performance.now();
  MBOX=meshFromTris(frustumTris(1));MROOF=meshFromTris(frustumTris(0.3));MBASE=meshFromTris(frustumTris(0.82));MCYL=meshFromTris(cylTris(8));MCONE=meshFromTris(cylTris(6,0));
  MOCTA=meshFromTris(octaTris());MBOAT=meshFromTris(boatTris());
  buildTerrain();
  const w=W(OVERVIEW[0],OVERVIEW[1]);cam.tx=w[0];cam.tz=w[1];cam.dist=overCam()[2];cam.yaw=OVERVIEW[3];cam.pitch=OVERVIEW[4];cam.ty=heightAt(cam.tx,cam.tz);
  buildTimeline();if(CLAN)buildClan();
  $('#loadMsg').textContent=`準備完了（地形生成 ${Math.round(performance.now()-t0)}ms）`;
  $('#infoBody').innerHTML=`<div class="era">はじめに</div><h2>${HERO.app}</h2><p>下のタイムラインの点、または「年表」から出来事を選ぶと、カメラがその場所へ飛び、合戦では部隊が動き出します。「▶ 再生」で${CLAN?'家の歩み':'生涯'}を順にたどります。</p>
  <h3>地図の見方</h3><p>◆ 金色に輝く城：そのときの${CLAN?'主役':HERO.short}の居城<br>◆ 金色の太線：居城の移り変わり（合戦や行軍の場面では隠れます）<br>◆ 矢印：軍勢の進路（陣営の色${CLAN?'':`。${HERO.house}は金`}）<br>◆ ${CLAN?'塗られた範囲：織田一族それぞれの家の勢力圏（色が家。概略）<br>◆ 左上の山形の図：治めた範囲の移り変わり（国の数の目安）':`金色に塗られた範囲：${HERO.house}家の勢力圏（国単位の概略）／水色：同盟者`}<br>◆ 大きな旗印と、その足元の金の輪：${CLAN?'その場面の主役':HERO.short}の現在地<br>◆ 部隊の旗：その家や部将の旗印（縁の色が陣営。布の色は見分けやすさで決めたもの）<br>◆ 城の旗の色：その時点の城主の陣営（城名をクリックで詳細）</p>
  <p class="note">${MAP.note}</p>`;
  requestAnimationFrame(frame);
  setTimeout(initEnding,4000);
},30);
