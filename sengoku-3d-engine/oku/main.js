/* ---- 旅程 ---- 日付（3月27日＝0。小数は一日のうち）と道のり */
const MON=[[3,27,29],[4,1,29],[5,1,30],[6,1,29],[7,1,30],[8,1,29],[9,1,30]];   // 月、始まりの日、その月の日数（元禄2年）
function lunar(d){let k=Math.floor(d+1e-6);for(const [m,s,n] of MON){const len=n-s+1;if(k<len)return [m,s+k];k-=len;}return [9,6];}
const solar=d=>{const t=new Date(Date.UTC(1689,4,16)+Math.floor(d+1e-6)*864e5);return `${t.getUTCMonth()+1}月${t.getUTCDate()}日`;};
const KAN=['','一','二','三','四','五','六','七','八','九','十'],kan=n=>n<11?KAN[n]:n<20?'十'+KAN[n-10]:KAN[n/10|0]+'十'+KAN[n%10];
const TRK={b:{w:'tb'},s:{w:'ts'}};let STOPS=[];
function buildTracks(){const m=WORLDS.main.v;wd=m;const drape=(p,b)=>{const [x,z]=[p[0]*m.KX,-p[1]*110.95];return [x,Math.max(0,gridH(m.G,x,z))+(b?.05:.16)*m.V,z];};const seen={};
  for(const k in TRK){const T=TRK[k];T.n=[];T.stop=[];T.line=[];let s=0;for(const [who,day,segs] of TERRAIN.legs.filter(l=>T.w.includes(l[0])).sort((a,b)=>a[1]-b[1])){const L=segs.map(g=>g[1].reduce((a,p,i)=>i?a+Math.hypot((p[0]-g[1][i-1][0])*m.KX,(p[1]-g[1][i-1][1])*110.95):0,0)),tot=L.reduce((a,b)=>a+b,0)||1;let u=0;
      T.stop.push({s,d:day+.3,n:null,p:segs[0][1][0]});segs.forEach(g=>{const ln=[];g[1].forEach((p,i)=>{if(i){const l=Math.hypot((p[0]-g[1][i-1][0])*m.KX,(p[1]-g[1][i-1][1])*110.95);u+=l;s+=l;}const q=[...drape(p,g[0]),s,who==='s'?2:1];if(!i||T.n.length===0||T.n[T.n.length-1].s<s)T.n.push({x:q[0],z:q[2],s,d:day+.3+.45*u/tot,b:g[0]});ln.push(q);});if(!(k==='s'&&who==='t'))T.line.push(ln);if(g[2]){T.stop.push({s,d:day+.3+.45*u/tot,n:g[2],p:g[1][g[1].length-1],day});if(!seen[g[2]]){seen[g[2]]=1;STOPS.push({n:g[2],p:g[1][g[1].length-1],d:day});}}});}}
  m.line=lineMesh([...TRK.b.line,...TRK.s.line]);}
function onTrack(T,key,v){const N=T.n;let a=0,b=N.length-1;if(v<=N[0][key])return {...N[0],hd:0};if(v>=N[b][key])a=b-1;else while(b-a>1){const m=(a+b)>>1;if(N[m][key]<=v)a=m;else b=m;}const p=N[a],q=N[Math.min(a+1,N.length-1)],k=q[key]>p[key]?clamp((v-p[key])/(q[key]-p[key]),0,1):1,e=N[Math.min(a+3,N.length-1)],f=N[Math.max(0,a-1)];return {x:lerp(p.x,q.x,k),z:lerp(p.z,q.z,k),s:lerp(p.s,q.s,k),d:key==='d'?v:lerp(p.d,q.d,k),b:q.b,hd:Math.atan2(-(e.x-f.x),-(e.z-f.z))};}

/* ---- 状態 ---- */
const st={i:0,ph:'walk',u:0,s:0,t:0,play:false,sp:1,mode:'x',map:false,guide:true,rt:0,now:0,hk:-1,busy:false,d:0},SPEEDS=[1,2,4];
const cam={tx:0,tz:0,d:200,yaw:0,p:.6,ty:0};let fly=null,vel=0;
const SC=()=>SCENES[st.i],envOf=i=>{const s=SCENES[i];return st.mode==='y'&&s.eb?{...s.eb,ghost:0,sea:s.e.sea}:s.e;};
// 語りの ♪n は「この文で n 番目の句を出す」印。読むときは消し、文の番号と結びつける
const VO={};function voice(i=st.i,m=st.mode){const k=i+m;if(VO[k])return VO[k];const raw=SCENES[i]['v'+(m==='x'?'a':'b')],L=raw.match(/[^。]+。?/g)||[],H=[];const T=L.map((q,j)=>{for(const h of q.matchAll(/♪(\d)/g))H.push([j,+h[1]]);return q.replace(/♪\d/g,'');});return VO[k]={text:T.join(''),H,L:T,sec:T.join('').length*.185/1.06};}
const NARH={key:()=>st.i+st.mode,text:()=>voice().text,playing:()=>st.play,sp:()=>st.sp,ui:()=>ui()};NAR.rate=1.06;
// 句は少しゆっくり読む（本文の側は、♪ のある文が句）
const spd0=NAR.spd;NAR.spd=function(){return spd0.call(this)*(st.mode==='x'&&voice().H.some(h=>h[0]===this.k)?.86:1);};
const dwell=()=>Math.max(SC().pl?17:9,voice().sec-(SC().pl?4:5));

/* ---- 空 ---- */
let E=null;const at=(v,k)=>Array.isArray(v)?lerp(v[0],v[1],v[2]?sstep(v[2],v[2]+.2,k):k):v||0;   // 3つめは、そこから変わり始める時点
function envNow(){const o=envOf(st.i),k=wd.id==='main'?.5:clamp(st.t/dwell(),0,1);let hr=at(o.hr,k),rain=at(o.rain,k),cl=at(o.cl,k),fog=at(o.fog,k);if(wd.id==='main'){const f=sstep(.55,1,st.ph==='walk'?st.u:1);hr=lerp(clamp(hr,8,16.6),clamp(hr,6.7,17.3),f);rain*=.55*f;cl*=.5+.2*f;fog*=.4;}
  return {hr,rain,cl,fog,wave:at(o.wave,k),ghost:o.ghost?sstep(.16,.30,k)*(1-sstep(.44,.60,k)):0,sea:o.sea||0};}
function env(dt){const n=envNow();if(!E||E.w!==wd.id)E={...n,w:wd.id};else{const k=1-Math.exp(-dt*1.3);for(const q in n)E[q]=lerp(E[q],n[q],k);}
  const a=(E.hr-6)/12*Math.PI,sy=Math.sin(a)*.92-.02,se=Math.cos(a),day=sstep(-.16,.12,sy),lo=sstep(-.14,.02,sy)*(1-sstep(.06,.42,sy)),cl=E.cl,f=E.fog,nt=1-day,D=wd.D||{},[lm,ld]=lunar(st.d),ph=ld/29.5;
  let hz=mix3([.075,.095,.16],[.74,.82,.88],day),top=mix3([.022,.032,.085],[.25,.47,.77],day);hz=mix3(hz,[1.0,.66,.40],lo*.80*(1-cl*.75));top=mix3(top,[.42,.38,.55],lo*.45*(1-cl*.6));
  hz=mix3(hz,[.62,.67,.70].map(v=>v*lerp(.14,1,day)),Math.max(cl*.8,f*.6));top=mix3(top,[.40,.45,.50].map(v=>v*lerp(.10,1,day)),cl*.88);
  const mz=(D.moon||[150,34]),mo=[Math.sin(mz[0]*DEG)*Math.cos(mz[1]*DEG),Math.sin(mz[1]*DEG),-Math.cos(mz[0]*DEG)*Math.cos(mz[1]*DEG)],full=clamp(1-Math.abs(ph-.5)*2,0,1),up=Math.max(sy,.06),night=nt>.72,L=night?mo:norm([se*.95,up,.42*(1-Math.abs(se)*1.9)]);
  const ml=(D.moon?.24+.50*full:.16)*(1-cl*.85),sc=night?[.52,.60,.80].map(v=>v*ml*sstep(.72,1,nt)):mix3([1.05,.52,.26],[1.02,.96,.85],sstep(.04,.42,sy)).map(v=>v*sstep(-.02,.14,sy)*(1-cl*.84));
  Object.assign(E,{sun:L,sunC:sc,amb:mix3([.19,.215,.30].map(v=>v*(1+full*.8*(D.moon?1:0)+(D.stars?.25:0))),[.48,.54,.62],day).map(v=>v*(1+f*.1-E.rain*.1)),hz,top,nt,mo,ph:D.moon?ph:0,stars:D.stars?1:.35});}

/* ---- カメラ ---- */
let VP=new Float32Array(16),VW=1,VH=1,FOV=.74,cF,cR,cU,cE=[0,1,0],OX=0,OY=0;const NEAR=()=>Math.max(.0012,cam.d*.02);
function eyeOf(){const c=Math.cos(cam.p),y=heightAt(cam.tx,cam.tz)+cam.ty,e=[cam.tx+cam.d*Math.sin(cam.yaw)*c,y+cam.d*Math.sin(cam.p),cam.tz+cam.d*Math.cos(cam.yaw)*c];e[1]=Math.max(e[1],heightAt(e[0],e[2])+(wd.id==='main'?1.2:.018)*(wd.id==='main'?1:Math.min(1,cam.d*2)));return e;}
function setCam(){cE=eyeOf();const y=heightAt(cam.tx,cam.tz)+cam.ty,f=norm([cam.tx-cE[0],y-cE[1],cam.tz-cE[2]]),r0=Math.hypot(f[0],f[2])||1,r=[-f[2]/r0,0,f[0]/r0],u=cross(r,f);cF=f;cR=r;cU=u;const ty=1/Math.tan(FOV/2),tx=ty*VH/VW,n=NEAR(),fa=wd.id==='main'?1400:wd.R*3.2,I=$('#info').getBoundingClientRect(),ph=VW<700,min=document.body.classList.contains('min');OX=ph||min?0:-(VW-I.left)/VW;OY=ph&&!min?Math.min(.5,(VH-I.top)/VH*.9):.08;
  const V=[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-(r[0]*cE[0]+r[1]*cE[1]+r[2]*cE[2]),-(u[0]*cE[0]+u[1]*cE[1]+u[2]*cE[2]),f[0]*cE[0]+f[1]*cE[1]+f[2]*cE[2],1],P=[tx,0,0,0,0,ty,0,0,-OX,-OY,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0];
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=P[k*4+j]*V[i*4+k];VP[i*4+j]=s;}}
function project(x,y,z){const m=VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=.0005)return null;return [(m[0]*x+m[4]*y+m[8]*z+m[12])/w*VW/2+VW/2,VH/2-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*VH/2,w];}
const seen=(x,y,z)=>{const n=26;for(let i=2;i<n-1;i++){const k=i/n;if(heightAt(lerp(cE[0],x,k),lerp(cE[2],z,k))>lerp(cE[1],y,k)+(wd.id==='main'?.1:.001))return false;}return true;};

/* ---- 旅人 ---- */
let PPL=[];
function people(){PPL=[];const phn=VW<700?1.35:1;if(wd.id==='main'){const L=cam.d*.050*phn,walking=st.ph==='walk'&&st.play&&!st.map,b=onTrack(TRK.b,'s',st.s),apart=st.d>S8(5)+.31&&st.d<S9(6)+.1,s=apart?onTrack(TRK.s,'d',st.d):onTrack(TRK.b,'s',Math.max(0,st.s-L*.55));
    const g=(o,m,n)=>PPL.push({x:o.x,z:o.z,y:heightAt(o.x,o.z),hd:o.hd,L,m,n,boat:o.b,st:walking&&!o.b?st.rt*7+(m===SORA?1.4:0):0});if(!apart){if(b.b){g(b,BASHO,'芭蕉と曾良');}else{g(b,BASHO,'芭蕉と曾良');g(s,SORA,'');}}else{g(b,BASHO,'芭蕉');g(s,SORA,'曾良');}
  }else if(wd.P.length>1){const D=wd.D,L=clamp(cam.d*.034,.0035,.05)*phn,k=clamp(st.t/(dwell()*(D.boat||wd.shoreP?1.12:.62)),0,1),tot=wd.S[wd.S.length-1],span=D.river!=null?[.12,.80]:[0,1],s=tot*lerp(span[0],span[1],k),P=v=>{let i=1;while(i<wd.S.length-1&&wd.S[i]<v)i++;const q=clamp((v-wd.S[i-1])/(wd.S[i]-wd.S[i-1]||1),0,1),a=wd.P[i-1],b=wd.P[i];return [lerp(a[0],b[0],q),lerp(a[1],b[1],q)];},hd=v=>{const a=P(Math.max(0,v-L*1.5)),b=P(Math.min(tot,v+L*1.5));return Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]));},mv=k<1&&st.play;
    if(D.boat){const [x,z]=P(s),bob=Math.sin(st.rt*1.7)*L*.04*(D.rough?2:1);PPL.push({x,z,y:heightAt(x,z)+bob,hd:hd(s)+Math.sin(st.rt*.8)*.03,L:L*1.5,m:BASHO,n:'芭蕉と曾良',boat:1,st:0});}else{const a=P(Math.max(0,s)),b=P(Math.max(0,s-L*1.1)),h=hd(s),ox=Math.cos(h)*L*.35*(s<L*1.2?1:0)*2.2,oz=-Math.sin(h)*L*.35*(s<L*1.2?1:0)*2.2;PPL.push({x:a[0],z:a[1],y:heightAt(...a),hd:h,L,m:BASHO,n:'芭蕉',st:mv?st.rt*6.5:0},{x:b[0]+ox,z:b[1]+oz,y:heightAt(b[0]+ox,b[1]+oz),hd:h,L,m:SORA,n:'曾良',st:mv?st.rt*6.5+1.4:0});}}}
function drawMesh(U,M,x,y,z,hd,sc,sw=0){gl.uniform4f(U.uM,x,y,z,hd);gl.uniform4f(U.uS,sc,sw,0,0);gl.bindVertexArray(M.vao);gl.drawArrays(gl.TRIANGLES,0,M.n);}
function drawPeople(U){for(const p of PPL){const c=Math.cos(p.hd),n=Math.sin(p.hd),L=p.L;if(wd.id==='main')drawMesh(U,RING,p.x,p.y+L*.10,p.z,0,L*(p.boat?1.7:.95));
  const one=(m,x,y,z,k,w)=>{drawMesh(U,m.b,x,y,z,p.hd,k);for(const s of [-1,1]){const a=w?Math.sin(w+(s>0?Math.PI:0))*.55:0;
      // 足は腰を中心に前後へ振る（z と y の面で回す）
      LEG(U,m.l,x+c*s*.075*k,y+.34*k,z-n*s*.075*k,p.hd,k,a);}};
  if(p.boat){const s=L*1.15;drawMesh(U,BOAT,p.x,p.y,p.z,p.hd,s);const q=L*.52,o=(m,f)=>one(m,p.x+n*f*s,p.y+s*.02,p.z+c*f*s,q,0);o(BASHO,-.30);o(SORA,.10);}else one(p.m,p.x,p.y+Math.abs(Math.sin(p.st))*L*.02,p.z,L,p.st);}}
function LEG(U,M,x,y,z,hd,k,a){gl.uniform4f(U.uM,x+Math.sin(hd)*-Math.sin(a)*.16*k*-1,y+(1-Math.cos(a))*.1*k,z+Math.cos(hd)*Math.sin(a)*.16*k,hd);gl.uniform4f(U.uS,k,0,0,0);gl.bindVertexArray(M.vao);gl.drawArrays(gl.TRIANGLES,0,M.n);}

/* ---- 描く ---- */
let seas=0;
function common(P){gl.useProgram(P.p);const U=P.U,m=wd.id==='main',D=wd.D||{};if(U.uVP)gl.uniformMatrix4fv(U.uVP,false,VP);if(U.uCam)gl.uniform3fv(U.uCam,cE);if(U.uSun)gl.uniform3fv(U.uSun,E.sun);if(U.uSunC)gl.uniform3fv(U.uSunC,E.sunC);if(U.uAmb)gl.uniform3fv(U.uAmb,E.amb);if(U.uHaze)gl.uniform3fv(U.uHaze,E.hz);if(U.uT)gl.uniform1f(U.uT,st.rt%3000);if(U.uSeas)gl.uniform1f(U.uSeas,seas);
  if(U.uFg)gl.uniform4f(U.uFg,E.sea?6*E.sea:m?0:E.fog*1.7,E.sea?(D.cloud||0)*wd.V/1000:.03,E.sea?.11:.13,(m?Math.max(330,cam.d*4.2):wd.R*lerp(1.9,1.0,E.fog))*lerp(1,m?.8:.42,E.rain));return U;}
function render(dt){const r=Math.min(devicePixelRatio||1,SMALL?1.6:1.75),w=Math.round(innerWidth*r),h=Math.round(innerHeight*r);VW=innerWidth;VH=innerHeight;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  const d=st.d;seas=d<75?sstep(5,65,d):1+sstep(122,178,d);env(dt);setCam();people();gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);const m=wd.id==='main',D=wd.D||{};
  let U=common(PSKY);gl.depthMask(false);gl.uniform3fv(U.uF,cF);gl.uniform3fv(U.uRt,cR);gl.uniform3fv(U.uUp2,cU);gl.uniform3fv(U.uTop,E.top);gl.uniform3fv(U.uMn,E.mo);const tn=Math.tan(FOV/2);gl.uniform4f(U.uTn,tn*VW/VH,tn,OX,OY);gl.uniform4f(U.uSk,E.nt,E.cl,E.stars>.9?1:0,E.ph);gl.bindVertexArray(QV);gl.drawArrays(gl.TRIANGLES,0,6);gl.depthMask(true);
  U=common(PT);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,wd.ov);gl.uniform1i(U.uOv,0);gl.uniform4fv(U.uOB,wd.ob);gl.uniform4f(U.uK,wd.s,wd.V,m?0:1,D.snow||(m?lerp(1900,3400,sstep(0,60,d)):2100+d*20));gl.uniform1f(U.uLv,wd.lv);gl.uniform1f(U.uWet,E.rain);gl.uniform1f(U.uRk,D.rock||.24);gl.uniform1f(U.uWv,m?0:D.calm?-1:Math.max(E.wave,D.rough?.45+.5*E.rain:0));gl.uniform1f(U.uNight,E.nt>.72?1:0);gl.bindVertexArray(wd.mesh.vao);gl.drawElements(gl.TRIANGLES,wd.mesh.n,gl.UNSIGNED_INT,0);
  if(wd.trees){U=common(PTR);gl.uniform4f(U.uNr,...cE,cam.d*.42);if(D.pine)gl.uniform1f(U.uSeas,1);gl.bindVertexArray(wd.trees.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,TREE.length/6,wd.trees.n);}
  U=common(PM);gl.uniform4f(U.uGh,0,0,0,0);gl.uniform3f(U.uTint,1,1,1);if(wd.props&&wd.props.n)drawMesh(U,wd.props,0,0,0,0,1);drawPeople(U);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  if(wd.line){U=common(PL_);gl.uniform4f(U.uR,VW,VH,VW<700?2.2:3.0,NEAR());gl.uniform4f(U.uS1,st.s,st.d>S8(5)+.3?onTrack(TRK.s,'d',st.d).s:-1,0,0);gl.bindVertexArray(wd.line.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,6,wd.line.n);}
  if(wd.ghost&&E.ghost>.01){U=common(PM);gl.uniform3f(U.uTint,1,1,1);gl.uniform4f(U.uGh,1,E.ghost,0,0);drawMesh(U,wd.ghost,0,0,0,0,1);}
  mist();if(SMK.n){U=common(PS);gl.uniform3fv(U.uR,cR);gl.uniform3fv(U.uU,cU);gl.bindVertexArray(SMK.vao);gl.bindBuffer(gl.ARRAY_BUFFER,SMK.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,SMK.d,0,SMK.n*8);gl.drawArraysInstanced(gl.TRIANGLES,0,6,SMK.n);}
  if(E.rain>.02&&!m){U=common(PRN);const B=clamp(cam.d*.9,.06,2);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(NOV);gl.uniform3f(U.uWd,.3*B,-1.5*B,.10*B);gl.uniform4f(U.uRn,B,st.rt%600,.030,.42*Math.min(1,E.rain*1.3));gl.drawArrays(gl.LINES,0,2*Math.round((SMALL?1800:5000)*E.rain));gl.enable(gl.DEPTH_TEST);}
  gl.depthMask(true);gl.bindVertexArray(null);labels();}
// もや。谷の霧、崖に砕ける波しぶき、滝のしぶき
function mist(){SMK.n=0;if(wd.id==='main')return;const L=[],D=wd.D,few=SMALL?.5:1,fr=v=>v-Math.floor(v),add=(x,y,z,r,c,a,k)=>L.push([x,y,z,r,c,c,c,a,k]);
  if(E.fog>.05&&wd.rivers.length&&!E.sea){const P=wd.rivers[0].p;for(let k=0;k<46*few;k++){const p=P[Math.floor(rnd(k,1)*(P.length-1))],x=p[0]+(rnd(k,2)-.5)*.9+Math.sin(st.rt*.05+k)*.05,z=p[1]+(rnd(k,3)-.5)*.9;add(x,heightAt(x,z)+.05+.10*rnd(k,4),z,.10+.13*rnd(k,5),.88,.34*E.fog,k%50);}}
  if(wd.fall)for(let k=0;k<10;k++){const f=fr(st.rt*.3+k/10);add(wd.fall[0]+(rnd(k,1)-.5)*.03,heightAt(...wd.fall)+f*.03,wd.fall[1]+(rnd(k,2)-.5)*.03,.018+f*.03,.95,.4*(1-f),k);}
  if(wd.shoreP&&E.wave>.1){const P=wd.shoreP;for(let k=0;k<130*few;k++){const p0=st.rt*.17+rnd(k,1),f=fr(p0),g=Math.floor(p0),i=Math.floor(rnd(k+g*31,2)*(P.length-1)),p=P[i],o=-.028-.03*rnd(k+g*31,3),up=Math.sin(f*3.1416);add(p[0]+(rnd(k+g,4)-.5)*.09,.002+up*.020*E.wave,p[1]+o+f*.018,(.005+.010*f)*(.6+E.wave*.6),.95,.42*E.wave*(1-f)*Math.min(1,f*9),k%50);}}
  const R=[];for(const v of L){const dx=v[0]-cE[0],dy=v[1]-cE[1],dz=v[2]-cE[2];if(dx*cF[0]+dy*cF[1]+dz*cF[2]<-v[3])continue;const d=Math.hypot(dx,dy,dz);v[7]*=sstep(v[3]*.4,v[3]*2.4,d);v.push(d);R.push(v);}R.sort((a,b)=>b[9]-a[9]);SMK.n=Math.min(SMC,R.length);for(let i=0;i<SMK.n;i++){const v=R[i];for(let k=0;k<8;k++)SMK.d[i*8+k]=k===3?v[8]+Math.min(.99,v[3]*.1):v[k];}}

/* ---- 名札 ---- */
const pool={};function tag(k){let e=pool[k];if(!e){e=pool[k]=document.createElement('div');$('#labels').append(e);}return e;}
function labels(){const on={},B=[],R=['#info','#hud','#ctl','#ku'].map(q=>$(q).getBoundingClientRect()),hit=b=>b[0]<4||b[2]>VW-4||b[1]<4||b[3]>VH-4||R.some(r=>r.width&&b[0]<r.right&&b[2]>r.left&&b[1]<r.bottom&&b[3]>r.top)||B.some(r=>b[0]<r[2]&&b[2]>r[0]&&b[1]<r[3]&&b[3]>r[1]);
  const put=(k,cls,t,x,y,w,h)=>{const b=[x-w/2,y-h,x+w/2,y];if(hit(b))return;B.push(b);on[k]=1;const e=tag(k);if(e._h!==t)e.textContent=e._h=t;if(e.className!==cls)e.className=cls;e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;e.style.display='block';};
  PPL.forEach((p,i)=>{if(!p.n)return;const q=project(p.x,p.y+p.L*1.16,p.z);if(q)put('p'+i,'tg'+(p.n==='曾良'?' s':''),p.n,q[0],q[1]-2,p.n.length*13+14,20);});
  if(wd.id==='main'){const big=new Set(SCENES.map(s=>s.at[1])),cur=SC().at[1],L=STOPS.map(s=>({...s,w:(s.n===cur?1e6:0)+(big.has(s.n)?1e4:0)-Math.abs(s.d-st.d)})).filter(s=>cam.d<(s.w>5e3?420:75));L.sort((a,b)=>b.w-a.w);for(const s of L){const x=s.p[0]*wd.KX,z=-s.p[1]*110.95,y=heightAt(x,z);const q=project(x,y+.2,z);if(q&&q[2]<cam.d*2.6)put('s'+s.n,'pl'+(s.w>5e3?' b':'')+(s.d>st.d+.4?' f':''),s.n,q[0],q[1]+(s.w>5e3?26:21),s.n.length*(s.w>5e3?15:12)+10,s.w>5e3?21:17);}
    for(const [n,a,b] of [['月山',140.027,38.549],['鳥海山',140.049,39.099],['磐梯山',140.072,37.601],['男体山',139.491,36.765],['白山',136.771,36.155],['富士山',138.727,35.361],['立山',137.62,36.573],['佐渡',138.38,38.03],['琵琶湖',136.08,35.25],['猪苗代湖',140.09,37.48]]){const [x,z]=W(a,b),y=heightAt(x,z),q=project(x,y+.4,z);if(q&&q[2]<420)put('m'+n,'pl mt',n,q[0],q[1]-3,n.length*12+10,16);}
  }else for(const p of wd.D.pl||[]){const [x,z]=W(p[1],p[2]),y=heightAt(x,z)+(p[3]?.01:.028)*wd.V,q=project(x,y,z);if(q&&seen(x,y,z)&&(!p[3]||E.nt<.9||p[0]==='佐渡'))put('w'+p[0],'pl'+(p[3]?' mt':''),p[0],q[0],q[1]-3,p[0].length*13+12,18);}
  for(const k in pool)if(!on[k])pool[k].style.display='none';}

/* ---- カメラの動き ---- */
function placeCam(k){const C=wd.D.cam;let i=1;while(i<C.length-1&&C[i][0]<k)i++;const a=C[i-1],b=C[i],t=sstep(a[0],b[0],k),p=c=>{if(c[1]==='f'||c[1]==='h'){const q=PPL[0]||{x:0,z:0};return [q.x,q.z];}return W(c[1],c[2]);},A=p(a),B=p(b),f=VW<700?1.35:1;const hd=(PPL[0]||{hd:0}).hd/DEG,Y=c=>c[4]+(c[1]==='h'?hd:0),y0=Y(a);let dy=Y(b)-y0;dy-=Math.round(dy/360)*360;return {tx:lerp(A[0],B[0],t),tz:lerp(A[1],B[1],t),d:Math.exp(lerp(Math.log(a[3]),Math.log(b[3]),t))*f,yaw:(y0+dy*t)*DEG,p:lerp(a[5],b[5],t)*DEG,ty:lerp(a[6]||0,b[6]||0,t)};}
function mapCam(){const s=SC(),b=onTrack(TRK.b,'s',st.s),q=st.d>S8(5)+.35&&st.d<S9(5)?onTrack(TRK.s,'d',st.d):b,far=Math.hypot(q.x-b.x,q.z-b.z),c=s.pl?[42,0,34]:s.cam,[d0,y0,p0]=c,a=nodeS(st.i)-nodeS(st.i-1),u=st.ph==='walk'?st.u:1,out=clamp(a*.50,0,95)*Math.sin(Math.PI*clamp(u,0,1)),D=Math.max(d0+out,far*1.15);return {tx:lerp(b.x,q.x,far<90?.4:0),tz:lerp(b.z,q.z,far<90?.4:0),d:Math.max(D,VW<700?far*1.9:0)*(VW<700?1.45:1),yaw:y0*DEG+st.now*.010,p:p0*DEG+(1-p0/60)*out*.004,ty:0};}
function moveCam(dt,snap){if(!st.guide)return;const g=wd.id==='main'?mapCam():placeCam(clamp(st.t/dwell(),0,1));if(wd.id!=='main'&&st.t>dwell())g.yaw+=Math.sin((st.t-dwell())*.05)*.25;if(snap){Object.assign(cam,g);return;}let dy=g.yaw-cam.yaw;dy-=Math.round(dy/6.2832)*6.2832;const k=1-Math.exp(-dt*1.7);cam.yaw+=dy*k;for(const q of ['tx','tz','p','ty'])cam[q]=lerp(cam[q],g[q],k);cam.d=Math.exp(lerp(Math.log(cam.d),Math.log(g.d),k));}

/* ---- 進行 ---- 地図を歩く（walk）→ 名所に入る・眺める（stay）→ 次へ */
const NS=[];const nodeS=i=>{if(i<0)return 0;return NS[i];};
function prepScenes(){SCENES.forEach((s,i)=>{const q=TRK.b.stop.find(e=>e.day===s.at[0]&&e.n===s.at[1]);if(!q)throw new Error('場面の場所がない '+s.at);NS[i]=q.s;s.d=q.d;});}
let fadeT=0;const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function enter(id){if(wd.id===id||st.busy)return;st.busy=true;const F=$('#fade'),i=st.i;F.classList.add('on');let w;try{w=await Promise.all([world(id),wait(650)]).then(r=>r[0]);}catch(e){console.error(e);delete WORLDS[id];w=await world('main');}if(st.i!==i&&id!=='main'){st.busy=false;F.classList.remove('on');return;}wd=w;E=null;st.t=id==='main'?st.t:0;kisa(false);people();cam.ty=0;moveCam(0,true);st.busy=false;render(0);F.classList.remove('on');ui();}
const walkSec=()=>clamp(2.6+(nodeS(st.i)-nodeS(st.i-1))*.045,3.5,8.5);
function toDay(){st.s=lerp(nodeS(st.i-1),nodeS(st.i),st.ph==='walk'?(k=>k*k*(3-2*k))(st.u):1);const b=onTrack(TRK.b,'s',st.s);st.d=st.ph==='walk'?clamp(b.d,st.i?SCENES[st.i-1].d:0,SC().d):SC().d;}
async function go(i,walk=false){i=clamp(i,0,SCENES.length-1);st.i=i;st.ph=walk?'walk':'stay';st.u=walk?0:1;st.t=0;st.hk=-1;st.map=false;st.guide=true;$('#end').classList.remove('on');toDay();panel();NAR.cue();ui();const pl=SC().pl;
  if(!walk&&pl&&!st.map){if(wd.id===pl){kisa(false);moveCam(0,true);E=null;}else await enter(pl);}else if(wd.id!=='main')await enter('main');else if(!walk&&!st.play){E=null;}preload();}
function preload(){prePic();const n=SCENES.slice(st.i,st.i+3).find(s=>s.pl&&!WORLDS[s.pl]);if(n)setTimeout(()=>world(n.pl),900);const keep=new Set(['main',...SCENES.slice(Math.max(0,st.i-1),st.i+4).map(s=>s.pl).filter(Boolean)]);
  if(SMALL)for(const k in WORLDS)if(!keep.has(k)&&WORLDS[k].v&&WORLDS[k].v!==wd){const w=WORLDS[k].v;for(const m of [w.mesh,w.trees,w.props,w.ghost])if(m)gl.deleteVertexArray(m.vao);gl.deleteTexture(w.ov);delete WORLDS[k];}}
function update(dt){st.rt+=dt;st.now+=dt;if(st.busy)return;if(st.play&&!st.map){const v=st.sp;
    if(st.ph==='walk'){st.u=Math.min(1,st.u+dt*v/walkSec());toDay();if(st.u>=1){st.ph='stay';st.t=0;if(SC().pl){toDay();enter(SC().pl);}}}
    else{st.t+=dt*v;if(st.t>=dwell()+1.5&&!NAR.wait()&&!(NAR.on&&NAR.key!==NARH.key())){if(st.i<SCENES.length-1)go(st.i+1,true);else{st.play=false;$('#end').classList.add('on');ui();}}}}
  else if(st.ph==='stay'&&wd.id!=='main'&&!st.map&&st.t<dwell())st.t+=dt;
  toDay();
  if(wd.id==='kisakata'){const g=(st.now2?0:2.4)*wd.V/1000;wd.lv+=(g-wd.lv)*(1-Math.exp(-dt*1.1));}
  haiku();moveCam(dt);hud();NAR.go();SND.go();}
// 句に添える絵。描くのに少しかかるので、場面に着く前に、別の Worker で描いておく。Worker が使えなければここで描く
const PICS=new Map();let PL=null,PWK;const picHere=(c,t)=>{PL=PL||paintLib();PL.paintKu(c,t);};
function picWorker(){if(PWK!==undefined)return PWK;try{if(!window.OffscreenCanvas)throw 0;PWK=new Worker(URL.createObjectURL(new Blob([`const L=(${paintLib})();onmessage=e=>{const {t,w,h}=e.data,c=new OffscreenCanvas(w,h);L.paintKu(c,t);const b=c.transferToImageBitmap();postMessage({t,b},[b]);};`],{type:'text/javascript'})));
    PWK.onmessage=e=>{const c=PICS.get(e.data.t);if(c&&!c.ok){c.ok=true;c.getContext('2d').drawImage(e.data.b,0,0);}e.data.b.close();};PWK.onerror=e=>{e.preventDefault();PWK=null;for(const [t,c] of PICS)if(!c.ok){c.ok=true;picHere(c,t);}};}catch(e){PWK=null;}return PWK;}
function picOf(t){let c=PICS.get(t);if(!c){const q=SMALL?1:1.25,w=600*q,h=800*q;c=mkCanvas(w,h);PICS.set(t,c);const W=picWorker();if(W)W.postMessage({t,w,h});else{c.ok=true;picHere(c,t);}if(PICS.size>10)PICS.delete(PICS.keys().next().value);}return c;}
const prePic=()=>SCENES.slice(st.i,st.i+2).flatMap(s=>s.hk).forEach((h,i)=>setTimeout(()=>picOf(h[0]),100+i*200));
// 句。語りの文に合わせて出す。語りがないときは時間で出す
function haiku(){const H=SC().hk,V=voice();let k=-1;if(H.length&&(st.ph==='stay'||NAR.busy)){if(NAR.on&&NAR.key===NARH.key()){for(const [j,h] of V.H)if(NAR.k>=j)k=h;}else if(st.ph==='stay')k=Math.min(H.length-1,Math.floor(clamp((st.t-1.5)/dwell(),0,.999)*H.length+(st.t<1.5?-1:0)));}if(!st.play&&st.ph==='stay'&&k<0&&H.length&&!NAR.busy&&st.t>1.5)k=0;
  if(k===st.hk)return;st.hk=k;const e=$('#ku');if(k<0){e.className='';return;}const [t,w,y]=H[k];let n=0;const pic=picOf(H[k][0]);e.className='';e.innerHTML=t.split(' ').map(l=>`<p>${[...l].map(c=>`<span style="animation-delay:${(n++*.13+.2).toFixed(2)}s">${c}</span>`).join('')}</p>`).join('')+`<small style="animation-delay:${(n*.13+.5).toFixed(2)}s">${w}</small>`;e.prepend(pic);void e.offsetWidth;e.className='on e';SND.pluck(1);}

/* ---- 画面の文字 ---- */
let _h='';function hud(){const [m,d]=lunar(st.d),ri=Math.round(st.s/3.927),k=[m,d,ri,st.mode].join();if(k!==_h){_h=k;$('#dt').innerHTML=`<b>${kan(m)}月${d===1?'一日':kan(d)+'日'}</b><small>新暦 ${solar(st.d)}</small>`;$('#km').textContent=`${Math.floor(st.d)+1}日目　およそ${ri}里（${Math.round(st.s)}km）`;}if(!E)env(0);const w=E.rain>.55?'強い雨':E.rain>.1?'雨':E.cl>.65?'くもり':E.nt>.8?(E.cl<.2?'晴れた夜':'夜'):E.cl<.3?'晴れ':'うすぐもり';if($('#wx').textContent!==w)$('#wx').textContent=w;const p=(st.d/155.5*100).toFixed(2)+'%';if(!drag)$('#sl').value=st.d;$('#sl').style.setProperty('--p',p);}
let _p='';function panel(){const s=SC(),y=st.mode==='y',h=`<div class="hd"><span>${st.i+1} / ${SCENES.length}</span><span class="${y?'y':'x'}">${y?'曾良の日記から':'芭蕉の本文から'}</span></div><h2>${s.ti}</h2><p>${s[st.mode]}</p>${s.hk.length?`<div class="kl">${s.hk.map(k=>`<div><q>${k[0].replace(/ /g,'　')}</q><small>${k[2]}　― ${k[1]}</small></div>`).join('')}</div>`:''}<div class="ac"><button id="pv" ${st.i<1?'disabled':''}>← 前</button><button id="nx" ${st.i>=SCENES.length-1?'disabled':''}>次 →</button>${s.pl==='kisakata'?`<button id="ks">${st.now2?'元禄の海に戻す':'今の地形にする'}</button>`:''}</div>`;if(h===_p)return;_p=h;$('#body').innerHTML=h;$('#body').scrollTop=0;$('#pv').onclick=()=>go(st.i-1);$('#nx').onclick=()=>go(st.i+1);const k=$('#ks');if(k)k.onclick=async()=>{if(wd.id!=='kisakata'){st.map=false;await enter('kisakata');}kisa(!st.now2);};}
function kisa(v){if(st.now2===v)return;st.now2=v;if(!v&&wd.id==='kisakata')wd.lv=Math.max(wd.lv,.0001);panel();}
function ui(){$('#bP').textContent=st.play?'⏸ 停止':'▶ 再生';$('#bP').classList.toggle('on',st.play);$('#bS').textContent='×'+st.sp;$('#mx').classList.toggle('on',st.mode==='x');$('#my').classList.toggle('on',st.mode==='y');const pl=!!SC().pl;$('#bM').disabled=!pl;$('#bM').textContent=wd&&wd.id!=='main'?'地図を見る':'名所へ';$('#bG').classList.toggle('on',st.guide);$('#bN').classList.toggle('on',SND.on);const ok=NAR.ok();$('#bT').disabled=!ok;$('#bT').classList.toggle('on',NAR.on);$('#bT').title=ok?'場面の説明を声で読む':'この端末には日本語の読み上げの声がありません';}

/* ---- 音 ---- すべてその場で作る。波・川・雨・風・蝉・虫・鳥と、ときどき琴のような音 */
const SND={on:false,ac:null,ch:{},nk:0,nb:0,
  start(){const A=this.ac=new (window.AudioContext||window.webkitAudioContext)(),n=A.sampleRate*3,b=this.buf=A.createBuffer(1,n,A.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const c=A.createDynamicsCompressor();this.out=A.createGain();this.out.connect(c).connect(A.destination);
    const rev=A.createConvolver(),rb=A.createBuffer(2,A.sampleRate*2.2,A.sampleRate);for(let q=0;q<2;q++){const e=rb.getChannelData(q);for(let i=0;i<e.length;i++)e[i]=(Math.random()*2-1)*Math.pow(1-i/e.length,2.6);}rev.buffer=rb;this.wet=A.createGain();this.wet.gain.value=.5;this.wet.connect(rev).connect(this.out);
    const N=(k,type,f,q,lfo,dep,g2=1)=>{const o=A.createBufferSource(),F=A.createBiquadFilter(),m=A.createGain(),g=A.createGain();o.buffer=b;o.loop=true;F.type=type;F.frequency.value=f;F.Q.value=q;m.gain.value=g2;g.gain.value=0;if(lfo){const l=A.createOscillator(),a=A.createGain();l.frequency.value=lfo;a.gain.value=dep*g2;l.connect(a).connect(m.gain);l.start();}o.connect(F).connect(m).connect(g).connect(this.out);o.start(0,Math.random()*2);(this.ch[k]=this.ch[k]||[]).push(g);};
    N('wave','lowpass',620,.4,.11,.75,.5);N('wave','bandpass',1900,.5,.13,.9,.12);N('river','bandpass',900,.5,.7,.18,.35);N('river','lowpass',300,.5,0,0,.5);N('rain','bandpass',2700,.35,0,0,.55);N('wind','bandpass',430,1.4,.09,.7,.6);N('cicada','bandpass',4300,9,17,.6,.9);N('cicada','bandpass',5200,14,.23,.8,1.1);N('insect','bandpass',4100,40,8.5,.95,2.4);N('insect','bandpass',3300,46,5.3,.95,1.6);},
  tone(f,t,len,v,type='sine',f2){const A=this.ac,o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(this.out);g.connect(this.wet);o.start(t);o.stop(t+len+.05);},
  pluck(n){if(!this.on||!this.ac)return;const T=this.ac.currentTime+.05,S=[146.8,155.6,196,220,233.1,293.7,311.1,392,440,466.2];let i=2+Math.random()*5|0;for(let k=0;k<n*3;k++){const f=S[clamp(i,0,9)],t=T+k*(.42+Math.random()*.25);this.tone(f,t,2.6,.085,'triangle');this.tone(f*2.003,t,1.3,.030);this.tone(f*3.01,t,.5,.014);i+=[-2,-1,1,2][Math.random()*4|0];}},
  go(){if(!this.ac)return;const T=this.ac.currentTime,m=wd.id==='main',L=(wd.D&&wd.D.snd)||[],v={wave:0,river:0,rain:E.rain*.30,wind:0,cicada:0,insect:0};if(!m)for(const q of L){if(q==='wave')v.wave=.24+.3*E.wave;if(q==='bigwave')v.wave=.38+.35*E.wave;if(q==='wave0')v.wave=.09;if(q==='river')v.river=.20+.25*E.rain;if(q==='wind')v.wind=.26;if(q==='cicada')v.cicada=.060;if(q==='insect')v.insect=E.nt>.4||st.d>110?.05:.018;}else v.wind=.07;
    this.out.gain.setTargetAtTime(!this.on?0:NAR.busy?.42:.85,T,.3);for(const k in v)for(const g of this.ch[k]||[])g.gain.setTargetAtTime(v[k],T,.8);if(!this.on)return;if(T>this.nk){this.nk=T+9+Math.random()*9;if(st.play&&!NAR.busy)this.pluck(1);}
    if(T>this.nb){this.nb=T+2.5+Math.random()*4;if(L.includes('bird')&&E.rain<.2){const f=2600+Math.random()*900;for(let k=0;k<3;k++)this.tone(f*(1+k*.08),T+k*.16,.13,.018,'sine',f*(1.25+k*.05));}if(L.includes('gull')&&E.nt<.4)for(let k=0;k<2;k++)this.tone(1500,T+k*.4,.3,.014,'triangle',900);}},
  toggle(){this.on=!this.on;if(this.on){if(!this.ac)this.start();this.ac.resume();}ui();}};

/* ---- 操作 ---- */
function setPlay(v){st.play=v;if(v){if(st.i===SCENES.length-1&&st.ph==='stay'&&st.t>dwell())return go(0,true);if(st.map){st.map=false;st.guide=true;if(SC().pl&&st.ph==='stay')enter(SC().pl);}st.guide=true;NAR.go();}else NAR.halt();ui();}
function setMode(m){if(st.mode===m)return;st.mode=m;st.hk=-1;if(st.ph==='stay')st.t=0;panel();ui();if(NAR.on)NAR.cue();}
$('#bP').onclick=()=>setPlay(!st.play);$('#bS').onclick=()=>{st.sp=SPEEDS[(SPEEDS.indexOf(st.sp)+1)%SPEEDS.length];ui();};$('#mx').onclick=()=>setMode('x');$('#my').onclick=()=>setMode('y');$('#bG').onclick=()=>{st.guide=!st.guide;ui();};$('#bT').onclick=()=>{NAR.toggle();ui();};$('#bN').onclick=()=>SND.toggle();$('#mn').onclick=()=>document.body.classList.toggle('min');
$('#bM').onclick=()=>{if(st.busy||!SC().pl)return;if(wd.id!=='main'){st.map=true;st.ph='stay';st.u=1;toDay();st.guide=true;enter('main');}else{st.map=false;st.ph='stay';st.u=1;st.guide=true;enter(SC().pl);}};
let drag=false;$('#sl').oninput=e=>{drag=true;const d=+e.target.value;let i=SCENES.findIndex(s=>s.d>=d);if(i<0)i=SCENES.length-1;if(st.play)setPlay(false);NAR.halt();const s0=onTrack(TRK.b,'d',d).s,a=nodeS(i-1),b=nodeS(i);const ch=i!==st.i;st.i=i;st.ph='walk';st.map=true;const q=clamp((s0-a)/(b-a||1),0,1);let lo=0,hi=1;for(let k=0;k<20;k++){const m=(lo+hi)/2;m*m*(3-2*m)<q?lo=m:hi=m;}st.u=lo;st.guide=true;st.hk=-2;if(ch)panel();toDay();ui();if(wd.id!=='main')enter('main');};$('#sl').onchange=()=>{drag=false;st.map=false;};
const PTRS=new Map();let pd=0;const lim=()=>wd.id==='main'?[14,520]:[.12,wd.R*.55],free=()=>{if(st.guide){st.guide=false;ui();}};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);PTRS.set(e.pointerId,[e.clientX,e.clientY]);pd=0;});
cv.addEventListener('pointermove',e=>{const p=PTRS.get(e.pointerId);if(!p||!wd)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(PTRS.size===1){if(Math.abs(dx)+Math.abs(dy)<1)return;free();if(e.buttons===2||e.shiftKey)pan(dx,dy);else{cam.yaw-=dx*.005;cam.p=clamp(cam.p+dy*.005,.03,1.5);}}else if(PTRS.size===2){const [a,b]=[...PTRS.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);free();if(pd)cam.d=clamp(cam.d*pd/d,...lim());pan(dx/2,dy/2);pd=d;}});
for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,e=>{PTRS.delete(e.pointerId);pd=0;});cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('wheel',e=>{e.preventDefault();if(!wd)return;free();cam.d=clamp(cam.d*Math.exp(e.deltaY*.0011),...lim());},{passive:false});
function pan(dx,dy){const k=cam.d*.0011,c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),R=wd.id==='main'?270:wd.R*.5;cam.tx=clamp(cam.tx-(c*dx+s*dy)*k,-R,R);cam.tz=clamp(cam.tz-(-s*dx+c*dy)*k,-R,R);}
addEventListener('keydown',e=>{if(!wd||e.target.tagName==='INPUT'&&e.key.startsWith('Arrow'))return;if(e.key===' '){e.preventDefault();if(document.activeElement)document.activeElement.blur();setPlay(!st.play);}else if(e.key==='ArrowRight')go(st.i+1);else if(e.key==='ArrowLeft')go(st.i-1);});
const begin=v=>{$('#intro').style.display='none';if(v&&!SND.on)SND.toggle();NAR.on=v&&NAR.ok();st.play=true;go(0,true);};$('#go').onclick=()=>begin(true);$('#go2').onclick=()=>begin(false);$('#look').onclick=()=>{$('#intro').style.display='none';go(0);};$('#ag').onclick=()=>{st.play=true;go(0,true);};$('#ec').onclick=()=>$('#end').classList.remove('on');

/* ---- はじまり ---- */
let last=0;function frame(n){const dt=Math.min(.05,(n-last)/1000);last=n;update(dt);render(dt);requestAnimationFrame(frame);}
(async()=>{wd=await world('main');buildTracks();prepScenes();$('#sl').max=SCENES[SCENES.length-1].d;$('#tk').innerHTML=SCENES.map((s,i)=>`<i class="${s.pl?'b':''}" style="left:${s.d/SCENES[SCENES.length-1].d*100}%" title="${s.ti}" data-i="${i}"></i>`).join('');$('#tk').querySelectorAll('i').forEach(e=>e.onclick=()=>go(+e.dataset.i));
  if(Q.get('m')==='y')st.mode='y';st.i=0;st.ph='walk';st.u=0;toDay();panel();ui();moveCam(0,true);$('#load').remove();$('#go').disabled=$('#go2').disabled=$('#look').disabled=false;last=performance.now();
  if(Q.has('s')){$('#intro').style.display='none';await go(+Q.get('s')-1);if(Q.has('t'))st.t=+Q.get('t')*dwell();if(Q.has('map')){st.map=true;await enter('main');}moveCam(0,true);}requestAnimationFrame(frame);window.READY=1;preload();})();
