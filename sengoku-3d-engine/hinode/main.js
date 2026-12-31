const PS_=2.9;   // 引きの画での、人の背の大きさ（km）
// 出会った日の出が、山のかげか
const hid=i=>{const [lo,la]=route(i),e=Math.max(.03,WE[i]-E0);return shaded(lo,la,e,sun(rise(lo,la,E0+e),lo,la)[1]);};
/* ---- 時の流れ ---- 場面ごとに、語りの長さと道のりから時間を決める
   SEG 区切り： u 始まり、D 長さ、k 場面、s0→s1 地点、t0→t1 時刻（足を止めているとき）、z 寄りの画か、q 何回目の日の出か */
const LS=SCENES.length,VD=SCENES.map((c,i)=>typeof VOICE!=='undefined'&&VOICE[i]?VOICE[i][1]:c.v.length*.125),SEG=[],U0=[],VIS=40;
{let u=0;const add=o=>{SEG.push({u,...o});u+=o.D;};SCENES.forEach((c,i)=>{U0.push(u);const n=SCENES[i+1],e=Math.min(n?n.s:c.s,RN-1),s=Math.min(c.s,RN-1);
  if(c.w){const D=VD[i]+(i===0?3.2:i===1?1.6:c.fx==='fin'?5.4:c.fx==='heli'?2.4:c.fx==='board'?2.2:n?2:4.5),w=c.w.map(x=>x===null?(i<2?WT:WA)[s]:rise(...route(s),x));add({D,k:i,s0:s,s1:s,t0:w[0],t1:w[1],z:c.z,q:-1});return;}
  // 日の出では寄って眺め、語りに出る岬では引きのまま一瞬だけ足を止める
  const P=[...RISES.slice(1),...CAPE].filter(v=>v>=s&&v<e).sort((a,b)=>a-b),g=[];let a=s;for(const v of P){const q=RISES.indexOf(v),see=!HIDE.includes(v);g.push({D:Math.max(q>0?2.2:.9,(v-a)/VIS),k:i,s0:a,s1:v,z:0,q:-1});g.push(q>0?{D:see?6.6:4.6,k:i,s0:v,s1:v,t0:WA[v],t1:WT[v],z:1,q,see}:{D:v===KZ||Math.abs(v-KZ)<3?4.2:1.1,k:i,s0:v,s1:v,t0:WA[v],t1:WT[v],z:0,q:-1});a=v;}
  g.push({D:Math.max(P.length?1.6:0,(e-a)/VIS),k:i,s0:a,s1:e,z:0,q:-1});const T=g.reduce((n,x)=>n+x.D,0),L=VD[i]+.75-T;if(L>0){const h=g.find(x=>x.q>0),M=g.filter(x=>x.t0==null),R=M.reduce((n,x)=>n+x.D,0);if(h)h.D+=L;else for(const x of M)x.D+=L*x.D/R;}g.forEach(add);});U0.push(u);}
const UT=U0[LS],NS=SEG.length;
// 終わりのしかけの時刻：いったん終わる幕 FIN〜BACK、乗りこむ BRD、飛び立つ FLY、着く LND。幕が開くまで、下の帯には先があることを見せない
const ufx=(f,k=0)=>U0[SCENES.findIndex(c=>c.fx===f)+k],BACK=ufx('heli'),FIN=BACK-4.4,BRD=ufx('board'),FLY=ufx('board',1),LND=ufx('land'),UX=()=>st.rev?UT:BACK;
// 地点は折れ目なく（単調な三次の線）つなぐ。足を止める所では速さ0
const MS=(()=>{const h=SEG.map(g=>g.D),g=SEG.map(g=>(g.s1-g.s0)/g.D),m=[0];for(let i=1;i<NS;i++)m[i]=g[i-1]*g[i]<=0?0:3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/g[i-1]+(h[i]+2*h[i-1])/g[i]);m[NS]=0;return m;})();
const sceneAt=u=>{let i=0;while(i<LS-1&&u>=U0[i+1])i++;return i;},segAt=u=>{let i=0;while(i<NS-1&&u>=SEG[i+1].u)i++;return i;};
const mix2=(a,b,i,f)=>a[i]*(1-f)+b[i+1]*f;
function at(u){const i=segAt(u),g=SEG[i],x=u-g.u,f=clamp(x/g.D,0,1);
  if(g.t0!=null){const p=g.q>0?sstep(1.3,g.D-1.3,x)*.35+.65*clamp((x-1.3)/(g.D-2.6),0,1):f;return {i,s:g.s0,t:lerp(g.t0,g.t1,p),mv:0};}
  const f2=f*f,f3=f2*f,s=clamp((2*f3-3*f2+1)*g.s0+(f3-2*f2+f)*g.D*MS[i]+(-2*f3+3*f2)*g.s1+(f3-f2)*g.D*MS[i+1],g.s0,g.s1),j=Math.min(RN-2,Math.floor(s));return {i,s,t:mix2(WT,WA,j,s-j),mv:1};}
const sAt=u=>at(u).s,tAt=u=>at(u).t;
// 寄りの度合い（0 引き、1 寄り）
function zAt(u){const i=segAt(u),g=SEG[i],x=u-g.u,p=SEG[i-1],n=SEG[i+1];if(g.z)return (p&&!p.z?sstep(0,1.7,x):1)*(n&&n.z?1:n&&n.t0!=null?1:1-sstep(g.D-1.5,g.D,x));return p&&p.z&&g.t0!=null?1-sstep(.8,5.5,x):0;}
const uOfS=s=>{let i=SEG.findIndex(g=>g.t0==null&&s<=g.s1);if(i<0)i=NS-4;let a=SEG[i].u,b=a+SEG[i].D-1e-4;for(let k=0;k<40;k++){const m=(a+b)/2;sAt(m)<s?a=m:b=m;}return a;};
// 日の出の瞬間（画面の時刻）
const elAt=u=>{const p=at(u);return sun(p.t,...route(p.s))[0]-E0;},crossU=(a,b)=>{for(let k=0;k<40;k++){const m=(a+b)/2;elAt(m)<0?a=m:b=m;}return b;};
const HITS=[],HID=[];SEG.forEach((g,i)=>{if(g.q>0||i===0||SCENES[g.k].r){HITS.push(crossU(g.u+(g.q>0?.9:0),g.u+g.D));HID.push(g.q>0&&!g.see);}});
// 目で見えた時刻。平戸島では山の上に出たとき（地形を読んでから決める）
const SEEN=HITS.map((u,k)=>HID[k]?1e9:u);

/* ---- 状態 ---- */
const st={u:0,play:false,sp:1,free:false,fs:0,ft:0,dir:0,up:true,n:1,yaw:0,pit:0,zoom:1,T:0,run:0,face:200,ok:0,all:0};
const KEY=[-6,-3,-1.2,-.3,.4,1.6,4.5];   // 太陽のふちの高さ（度）ごとの色。上の空 / 水平線 / 太陽の側 / 日ざし / 明るさ
const PAL={top:[[.012,.022,.06],[.025,.05,.13],[.045,.085,.21],[.09,.15,.31],[.15,.24,.43],[.20,.32,.54],[.24,.42,.68]],haz:[[.03,.05,.11],[.08,.10,.21],[.16,.16,.31],[.35,.29,.42],[.45,.37,.46],[.58,.50,.52],[.66,.70,.76]],glo:[[.14,.07,.08],[.55,.22,.13],[.80,.30,.13],[1.00,.38,.15],[1.05,.47,.20],[1.28,.80,.44],[1.10,.90,.66]],sun:[[0,0,0],[.2,.03,.01],[.9,.20,.05],[1.5,.42,.12],[1.8,.70,.24],[2.0,.98,.44],[2.0,1.20,.66]],amb:[[.09,.12,.23],[.15,.19,.33],[.21,.24,.40],[.33,.34,.49],[.42,.41,.52],[.52,.51,.57],[.62,.66,.72]]};
const pal=(k,e)=>{let i=0;while(i<KEY.length-2&&e>KEY[i+1])i++;const f=clamp((e-KEY[i])/(KEY[i+1]-KEY[i]),0,1);return PAL[k][i].map((v,j)=>lerp(v,PAL[k][i+1][j],f));};
const ZK=2.3,SR=.8*RAD;   // 太陽の高さは約2.3倍、大きさは約3倍で描く。水平線ぎわでは、出た・沈んだが分かるよう少し大きく動かす
const dispE=e=>e*ZK+(e>0?.75*(1-Math.exp(-e/.16)):-.5*(1-Math.exp(e/.05)));

/* ---- 描く ---- */
let W=0,H=0,DPR=1,VP=null,CAM=[0,0,0],cur={};
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[i*4+j]+=b[i*4+k]*a[k*4+j];return o;};
function size(){DPR=Math.min(devicePixelRatio||1,SMALL?1.6:2);const m=SMALL?1.7e6:3.4e6;let w=innerWidth*DPR,h=innerHeight*DPR;const k=Math.min(1,Math.sqrt(m/(w*h)));W=cv.width=Math.round(w*k*QU);H=cv.height=Math.round(h*k*QU);}
let QU=1;
const loc=(lo,la)=>[(lo-cur.lo)*KO*Math.cos(la*RAD),(cur.la-la)*KA],drop=(x,z)=>(x*x+z*z-2*(x*CAM[0]+z*CAM[2]))/(2*ER);   // 地球の丸み。カメラの真下をいちばん高くとる
function heading(s){const a=route(Math.max(0,s-7)),b=route(Math.min(RN-1,s+7));return (Math.atan2((b[0]-a[0])*Math.cos(a[1]*RAD),b[1]-a[1])/RAD+360)%360;}
function camera(sc,dt,snap){const c=SCENES[sc],f=st.free?{a:0,d:56,h:16}:c.w?{...c,d:46,h:12}:c;const k=snap?1:1-Math.exp(-dt*.75);cam.a=cam.a==null||snap?f.a:lerp(cam.a,f.a,k);cam.d=lerp(cam.d||f.d,f.d,k);cam.h=lerp(cam.h||f.h,f.h,k);}
const cam={a:null,d:0,h:0};
const xl=(a,b,z)=>Math.exp(lerp(Math.log(a),Math.log(b),z));
function frame(sc,s,t,dt,snap,z=0){const [lo,la]=route(s);cur={lo,la,s,t};const [e,az]=sun(t,lo,la),el=e-E0;cur.el=el;cur.az=az;camera(sc,dt,snap);
  const asp=W/H,tall=asp<1,yaw=(az+lerp(cam.a,tall?-1.7:-3.5,z)+st.yaw)*RAD,hd=xl(cam.d*(tall?1.18:1),tall?.028:.030,z)*st.zoom,hy=xl(Math.max(4,cam.h*st.zoom*(1+st.pit)),.0021*(1+Math.max(-.6,st.pit)*.6),z),fw=[Math.sin(yaw),0,-Math.cos(yaw)],ks=xl(PS_,.001,z);EX=lerp(EXW,1,z);const gy=lerp(hAt(lo,la)*EX,.009,z)+(st.free?0:lift(st.u,s))*(1-z);cur.gy=gy;cur.z=z;
  let C=CAM=[-fw[0]*hd,gy+hy,-fw[2]*hd];{let m=0;const zz=z;for(const q of [.75,.9,1,1.1]){const x=-fw[0]*hd*q,z=-fw[2]*hd*q;m=Math.max(m,hAt(lo+x/(KO*Math.cos(la*RAD)),la-z/KA)*EX*lerp(1,sstep(.7,1.9,Math.hypot(x,z)),zz)-drop(x,z)*EX);}C[1]=Math.max(C[1],m+Math.min(3,hy*.25));}CAM=C;
  const dip=Math.atan(Math.sqrt(2*Math.max(.002,C[1]-hd*hd*EX/(2*ER))*EX/ER));   // 丸い地球で、水平線は目の高さより下がって見える
  const fovy=lerp(tall?52:37,tall?18:11,z)*RAD,ty=Math.tan(fovy/2),tx=ty*asp,pit=Math.min(-dip-lerp(tall?2.7:3.2,tall?1.5:1.25,z)*RAD+z*Math.max(0,el-1.2)*.55*RAD,-Math.atan((C[1]-gy-ks)/hd)+fovy*.30),F=[fw[0]*Math.cos(pit),Math.sin(pit),fw[2]*Math.cos(pit)],R=norm(cross(F,[0,1,0])),U=cross(R,F);
  const proj=(n,fr)=>new Float32Array([1/tx,0,0,0,0,1/ty,0,0,0,0,(fr+n)/(n-fr),-1,0,0,2*fr*n/(n-fr),0]),P=proj(clamp(hd*.012,z>.02&&z<.99?.03:.12,.6),2600),Vw=new Float32Array([R[0],U[0],-F[0],0,R[1],U[1],-F[1],0,R[2],U[2],-F[2],0,-dot(R,C),-dot(U,C),dot(F,C),1]);VP=mul(P,Vw);const VF=mul(proj(hd*.04,hd*90),Vw);
  // ec：寄りの画では、山から顔を出す太陽も朝焼けの色で描く
  // 太陽の円の上のふちが、ちょうど水平線に出るときを日の出とする
  const sr=lerp(SR,.267*RAD,z),sa=lerp(dispE(el),el,z)*RAD-dip-sr,sd=[Math.sin(az*RAD)*Math.cos(sa),Math.sin(sa),-Math.cos(az*RAD)*Math.cos(sa)],ld=norm([Math.sin(az*RAD),Math.tan(Math.max(.4,el*ZK+1.2)*RAD),-Math.cos(az*RAD)]);
  const ec=el-z*Math.max(0,el-.4)*.88,col={};{const pe=ec-.95*sstep(.12,-.07,el);for(const k in PAL)col[k]=pal(k,pe);}
  const sky=(p,d)=>{gl.useProgram(p.p);const u=p.U;gl.uniform3fv(u.uCam,C);gl.uniform3fv(u.uTop,col.top);gl.uniform3fv(u.uHaz,col.haz);gl.uniform3fv(u.uGlo,col.glo);gl.uniform3fv(u.uSun,col.sun);gl.uniform3fv(u.uAmb,col.amb);gl.uniform3fv(u.uSD,d);gl.uniform4f(u.uK,ec,st.T,dip,sr);if(u.uVP)gl.uniformMatrix4fv(u.uVP,false,VP);return u;};
  gl.viewport(0,0,W,H);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  // 地面
  let u=sky(PT,ld);gl.uniform1i(u.uH,0);gl.uniform1i(u.uLm,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texH);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texL);gl.uniform4f(u.uG,GW,GH,DLO,DLA);gl.uniform2f(u.uB,B0,B3);
  const wx=(lo-B0)/DLO,wy=(B3-la)/DLA,kx=DLO*KO*Math.cos(la*RAD),ky=DLA*KA;gl.uniform2f(u.uW,wx,wy);gl.uniform1f(u.uEx,EX);gl.uniform1f(u.uZ,z);gl.uniform1f(u.uKs,ks/PS_);gl.uniform2f(u.uKm,kx,ky);
  const e1=sun(t,lo+.5,la)[0],e2=sun(t,lo,la-.5)[0];gl.uniform4f(u.uE,(e1-e)/(.5*KO*Math.cos(la*RAD)),(e2-e)/(.5*KA),Math.sin(az*RAD)/kx,-Math.cos(az*RAD)/ky);
  const ow=[(lo-138)*KO*.8,(36-la)*KA];gl.uniform2f(u.uOf,ow[0]%1024,ow[1]%1024);
  gl.bindVertexArray(GRID.v);const fx=wx-fw[0]*hd*.25/kx,fy=wy-fw[2]*hd*.25/ky;let inn=[0,0,-1];for(let l=0;l<(SMALL?6:5);l++){const S=2**l,sn=2*S,cx=Math.round(fx/sn)*sn,cy=Math.round(fy/sn)*sn;gl.uniform2f(u.uC,cx,cy);gl.uniform1f(u.uS,S);gl.uniform4f(u.uIn,...inn,0);gl.drawElements(gl.TRIANGLES,GRID.n,gl.UNSIGNED_INT,0);inn=[cx,cy,(NG/2-2)*S];}
  // 空
  u=sky(PS,sd);gl.uniform3fv(u.uF,F);gl.uniform3fv(u.uR,R);gl.uniform3fv(u.uU,U);gl.uniform2f(u.uTn,tx,ty);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.bindVertexArray(NOV);gl.drawArrays(gl.TRIANGLES,0,3);
  // 歩いた道
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);const a=[],s0=Math.max(0,s-LMAX+10);for(let i=Math.ceil(s0);i<=s+1;i++){const q=Math.min(i,s),p=route(q),[x,z]=loc(...p),r=Math.hypot(x,z);if(r>420&&a.length===0)continue;const y=(q>=RW-1&&s>=RW-1?lift(FLY+.01,q):0)+hAt(...p)*EX-drop(x,z)*EX+.12;a.push(x,y,z,clamp((q-s0)/120,0,1)*sstep(420,300,r)*sstep(hd*.35,hd*.8,Math.hypot(x-C[0],y-C[1],z-C[2])));if(i>s)break;}
  const m=a.length/4;if(m>1&&z<.15){gl.useProgram(PL.p);gl.uniformMatrix4fv(PL.U.uVP,false,VP);gl.uniform4f(PL.U.uR,W,H,H/215,0);gl.uniform1f(PL.U.uBr,clamp(.75+el*.1,.6,1.05));gl.uniform1f(PL.U.uA,1-sstep(.02,.15,z));gl.bindVertexArray(LINE.v);gl.bindBuffer(gl.ARRAY_BUFFER,LINE.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(a));gl.drawArraysInstanced(gl.TRIANGLES,0,6,m-1);}
  gl.disable(gl.BLEND);gl.depthMask(true);
  // 寄りの画：足もとの草地。遠くと近くで奥行きの物差しを変える
  if(z>.02)gl.clear(gl.DEPTH_BUFFER_BIT);if(z>.8){u=sky(PF,ld);gl.uniformMatrix4fv(u.uVP,false,VF);gl.uniform3f(u.uO,0,gy,0);gl.uniform1f(u.uKs,ks);gl.uniform1f(u.uA,sstep(.8,.95,z));gl.uniform1f(u.uSn,sstep(35.5,42.5,la));gl.uniform1f(u.uLit,sstep(0,.5,el)*(shaded(lo,la,el,az)?.1:1));gl.uniform3f(u.uDr,fw[0],fw[2],0);gl.bindVertexArray(FOOT.v);gl.drawElements(gl.TRIANGLES,FOOT.n,gl.UNSIGNED_INT,0);}
  // 人と羊
  const sh=shaded(lo,la,el,az);cur.sh=sh;u=sky(PB,ld);gl.uniform1f(u.uLit,sstep(-.05,.7,el)*(sh?.25:1));if(z>.02)gl.uniformMatrix4fv(u.uVP,false,VF);gl.uniform3f(u.uO,0,gy,0);const D=actors(s,st.run,st.moving,ks,z,fw);gl.bindVertexArray(BALL.v);gl.bindBuffer(gl.ARRAY_BUFFER,BALL.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,D);gl.drawArraysInstanced(gl.TRIANGLES,0,BALL.n,Math.min(BMAX,D.length/12));}
// 歩く人のいる所から、太陽が山にかくれているか（本当の高さで計算。林や建物は入れない）
function shaded(lo,la,el,az){if(el<=0)return false;const a=Math.max(0,el-.27)*RAD,h0=hAt(lo,la)+.002,sx=Math.sin(az*RAD)/(KO*Math.cos(la*RAD)),sy=Math.cos(az*RAD)/KA;for(let d=2;d<160;d*=1.045){const h=hAt(lo+sx*d,la+sy*d);if(h>.02&&h-d*d/(2*ER)*.87>h0+Math.tan(a)*d)return true;}return false;}

/* ---- 人と羊の体 ---- 大きさは地図に合わせて大きく描く（人の背は約5km） */
function actors(s,ph,mv,ks,z_,fw){const o=[];let ox=0,oz=0,yw=0,oy=0,K=ks;const c=(a,ra,b,rb,k,fz=0)=>{for(const [p,r] of [[a,ra],[b,rb]]){const x=p[0]*K,z=p[2]*K;o.push(ox+x*Math.cos(yw)-z*Math.sin(yw),oy+p[1]*K,oz+x*Math.sin(yw)+z*Math.cos(yw),r*K);}o.push(...k,fz);},b=(p,r,k,fz=0)=>c(p,r,[p[0],p[1]+.0001,p[2]],r,k,fz);
  // 前は -z
  yw=st.face*RAD;{const H=st.free?null:heliAt(fw);if(H&&H.b>0){const k=ks/PS_,f=H.f*RAD;ox=(H.x-Math.sin(f)*.05*PS_)*H.b*k;oz=(H.z+Math.cos(f)*.05*PS_)*H.b*k;oy=(H.y*H.b+H.b*.42*PS_+Math.sin(H.b*Math.PI)*3)*k;}}const A=mv?.62:0,sw=Math.sin(ph),bob=mv?Math.abs(Math.cos(ph))*.045:Math.sin(st.T*1.6)*.006,ln=mv?-.10:0;
  const NV=[.13,.19,.38],SC=[.80,.10,.09],SK=[.86,.64,.50],PN=[.22,.20,.20],BT=[.42,.24,.12],HT=[.86,.82,.72],BG=[.62,.40,.14];
  for(const q of [1,-1]){const g=q*sw*A,x=q*.095,hy=.86+bob,kn=Math.max(0,mv?-Math.cos(ph)*q:0)*.95,kx=[x,hy-.40*Math.cos(g),-.40*Math.sin(g)],g2=g-kn,an=[x,kx[1]-.38*Math.cos(g2),kx[2]-.38*Math.sin(g2)];const dy=Math.max(0,.07-an[1]);an[1]+=dy;c([x,hy,0],.095,kx,.072,PN);c(kx,.070,an,.052,PN);c([an[0],an[1]+.05,an[2]],.072,[an[0],an[1]-.012,an[2]],.066,BT);c([an[0],an[1]-.02,an[2]+.01],.058,[an[0],an[1]-.025-.05*Math.sin(g2),an[2]-.13],.05,BT);}
  const T=[0,1.34+bob,ln],Hp=[0,.86+bob,0];c([0,.72+bob,.0],.185,[0,1.02+bob,ln*.3],.165,NV);c([0,1.0+bob,ln*.3],.165,T,.165,NV);c([-.10,1.36+bob,ln],.10,[.10,1.36+bob,ln],.10,NV);
  for(const q of [1,-1]){const g=mv?-q*sw*.75:0,E=[q*.255,1.12+bob+.03*Math.abs(g),ln-.24*Math.sin(g)],bn=mv?.85:.12,H2=[q*.225,E[1]-.23*Math.cos(g+bn),E[2]-.23*Math.sin(g+bn)];c([q*.19,1.36+bob,ln],.074,E,.060,NV);c(E,.058,H2,.050,NV);b(H2,.054,SC);}
  c([0,1.08+bob,.21],.12,[0,1.30+bob,.19+ln],.115,BG);c([0,1.14+bob,.30],.06,[0,1.12+bob,.30],.06,[.45,.27,.08]);
  c([0,1.44+bob,ln],.105,[0,1.475+bob,ln],.10,SC);for(let i=0;i<4;i++){const f=i/4,w=Math.sin(st.T*9-i*1.1)*.05*(mv?1:.3),P=j=>[.07+w*j/3,1.44+bob-(mv?.02:.11)*j+Math.sin(st.T*8-j)*.02*(mv?1:.2),ln+.10+(mv?.115:.012)*j];c(P(i),.045,P(i+1),.045,SC);}
  const hy=1.64+bob,hz=ln*1.25;c([0,hy-.02,hz],.118,[0,hy+.03,hz],.122,SK);c([0,hy+.055,hz+.012],.134,[0,hy+.10,hz+.015],.118,HT);c([-.0,hy+.045,hz+.01],.138,[0,hy+.05,hz+.01],.138,SC);b([0,hy+.24,hz+.015],.052,SC,1);b([0,hy-.015,hz-.122],.02,SK);for(const q of [1,-1])b([q*.045,hy+.012,hz-.113],.013,[.06,.04,.04]);
  // 足もとの枯れ草（寄りの画だけ）
  if(z_>.8){const f0=[fw[0],fw[2]],r0=[-fw[2],fw[0]];yw=0;for(let i=0;i<150;i++){const r=k=>{const q=Math.sin(i*12.99+k*78.23)*43758.5;return q-Math.floor(q);},f=i<100?5.2+r(1)*3.4:-3+r(1)*8,s1=(r(2)-.5)*(i<100?19:15);if(Math.abs(s1)<1.9&&f<3)continue;const x=f0[0]*f+r0[0]*s1,z=f0[1]*f+r0[1]*s1,h=(.14+r(3)*.34)*sstep(.8,.96,z_)*(cur.la>41.5?.75:1),w=(r(4)-.5)*.25+Math.sin(st.T*1.7+x*.6+i)*.05,y=f>7.4?-.35:-.06,c1=[.50+r(5)*.16,.40+r(5)*.10,.20];c([x,y,z],.011,[x+r0[0]*w*.4,y+h*.6,z+r0[1]*w*.4],.008,c1);c([x+r0[0]*w*.4,y+h*.6,z+r0[1]*w*.4],.008,[x+r0[0]*w,y+h,z+r0[1]*w],.004+.012*(r(6)>.7),c1);}}
  // ヘリコプター。HE 人から見た位置、bd 乗りこんだ度合い
  const HE=st.free?null:heliAt(fw),bd=HE?HE.b:0;
  if(HE){const k=ks/PS_;ox=HE.x*k;oz=HE.z*k;oy=HE.y*k;yw=HE.f*RAD;K=ks*1.12;const RD=[.80,.12,.09],WH=[.93,.92,.88],GR=[.24,.25,.28],a=st.T*(HE.on?21:0)+.4;
    c([0,.78,-.95],.56,[0,.86,.75],.58,RD);c([0,.60,-1.0],.50,[0,.66,.6],.50,WH);c([0,1.05,.9],.30,[0,1.35,3.1],.11,RD);c([0,1.35,3.0],.10,[0,2.0,3.4],.07,WH);
    for(const q of [1,-1]){c([q*.62,.07,-1.0],.05,[q*.62,.07,.9],.05,GR);for(const z of [-.5,.5])c([q*.60,.07,z],.04,[q*.36,.5,z],.04,GR);c([q*.42,1.2,-.95],.035,[q*.30,2.42,.2],.035,GR);}
    c([0,1.2,.85],.12,[0,2.62,.42],.10,GR);b([0,2.68,.42],.15,GR);for(let i=0;i<4;i++){const t=a+i*Math.PI/2;c([0,2.70,.42],.07,[Math.cos(t)*2.7,2.70,.42+Math.sin(t)*2.7],.055,[.36,.37,.40]);}for(let i=0;i<2;i++){const t=a*1.7+i*Math.PI;c([.12,1.95,3.38],.04,[.12,1.95+Math.cos(t)*.5,3.38+Math.sin(t)*.5],.035,GR);}}
  // 平戸大橋（実際よりずっと大きく描く）
  if(z_<.02&&!st.free||z_<.02&&st.free){const g=loc(129.573,33.3585),r=Math.hypot(...g);if(REG===0&&r<70){ox=oz=oy=0;yw=0;K=1;const y0=Math.max(0,hAt(129.579,33.3585))*EX-drop(...g)*EX-cur.gy,P=(x,y,w)=>[g[0]+x,y0+y,g[1]+w],RB_=[.78,.13,.08],X=2.6;for(const w of [.16,-.16]){c(P(-X,.42,w),.085,P(X,.42,w),.085,RB_);for(const x of [-1.4,1.4])c(P(x,-.2,w),.10,P(x,2.0,w),.08,RB_);const cb=x=>Math.abs(x)<1.4?.62+1.36*(x/1.4)**2:1.98*(1-(Math.abs(x)-1.4)/(X-1.4))+.42*(Math.abs(x)-1.4)/(X-1.4);for(let i=0;i<16;i++){const p=-X+i*X/8,q=p+X/8;c(P(p,cb(p),w),.035,P(q,cb(q),w),.035,RB_);if(i&&i%2)c(P(p,.42,w),.018,P(p,cb(p),w),.018,RB_);}}}}
  // 羊。少し後ろを、同じ道をたどってついてくる
  const bk=st.free&&st.dir<0?3.6:-3.6,ss=clamp(s+bk,0,RN-1),q=route(ss);let [x,z]=loc(...q);if(Math.hypot(x,z)<2.4){const f=(st.face+(bk>0?0:180)+38)*RAD;x=Math.sin(f)*3.3;z=-Math.cos(f)*3.3;}const kk=ks/PS_;if(z_>0){const f=(st.face+(bk>0?0:180)+(z_>.3?62:38))*RAD,g=sstep(0,.35,z_);x=lerp(x,Math.sin(f)*4.3,g);z=lerp(z,-Math.cos(f)*4.3,g);}if(bd>0){const f=HE.f*RAD,X=HE.x+.0,Z=HE.z-1.05*PS_*1.0;x=lerp(x,HE.x+Math.sin(f)*.95*PS_,bd);z=lerp(z,HE.z-Math.cos(f)*.95*PS_,bd);}ox=x*kk;oz=z*kk;oy=bd>0?(HE.y+bd*1.18*PS_+Math.sin(bd*Math.PI)*3)*kk:z_>.02?0:hAt(cur.lo+x/(KO*Math.cos(cur.la*RAD)),cur.la-z/KA)*EX-cur.gy;yw=st.sface*RAD;K=ks*.92;
  const WL=[.93,.90,.82],FC=[.20,.17,.16],hb=mv?Math.abs(Math.sin(ph*1.5))*.07:0,p2=ph*1.5;
  for(const [lx,lz,f] of [[.12,-.22,0],[-.12,-.22,.6],[.12,.24,3.1],[-.12,.24,3.7]]){const g=mv?Math.sin(p2+f)*.6:0,y=.40+hb;c([lx,y,lz],.05,[lx,Math.max(.05,y-.34*Math.cos(g)),lz-.34*Math.sin(g)],.036,FC);}
  c([0,.56+hb,-.18],.235,[0,.57+hb,.22],.245,WL,1);for(let i=0;i<13;i++){const t=i*2.4,l=(i/12-.5)*.62,r=.17;b([Math.cos(t)*r,.58+hb+Math.abs(Math.sin(t))*r*.95,l],.115,WL,1);}b([0,.62+hb,.50],.075,WL,1);
  const hd=.80+hb+(mv?Math.sin(p2)*.02:0);c([0,.70+hb,-.34],.12,[0,hd,-.44],.115,WL,1);c([0,hd+.01,-.47],.095,[0,hd-.07,-.64],.062,FC);b([0,hd+.11,-.42],.10,WL,1);for(const e of [1,-1]){c([e*.09,hd+.05,-.45],.03,[e*.20,hd+.01,-.43],.028,FC);b([e*.062,hd+.015,-.555],.017,[.95,.9,.75]);}
  c([0,.655+hb,-.43],.085,[0,.64+hb,-.40],.10,SC);b([0,.565+hb,-.51],.045,[1.0,.74,.20]);
  return new Float32Array(o);}

// 飛ぶ高さ（引きの画での高さ）。飛び立って上がり、与那国島の手前で下りる
function lift(u,s){if(u<BRD||u>=LND)return 0;const a=sstep(BRD+2.6,FLY,u)*1.6;return u<FLY?a:(1.6+8*sstep(RW-1,RW+110,s))*(1-sstep(RN-120,RN-3,s));}
// ヘリコプターの位置（人から見て。x 東、z 南、y 上）、b 乗りこんだ度合い、f 向き
function heliAt(fw,z=cur.z){const u=st.u;if(u<BACK)return null;const R=[-fw[2],fw[0]],F=[fw[0],fw[2]],P=(r,f)=>[R[0]*r+F[0]*f,R[1]*r+F[1]*f],hd=Math.atan2(fw[0],-fw[2])/RAD;
  if(u<BRD){const t=sstep(.6,5,u-BACK),k=1-t,[x,z]=P(8.5+34*k,3+22*k);return {x,z,y:22*k**1.4,b:0,f:hd-90+24*k,on:1};}
  if(u<LND){const t=sstep(1.5,3.2,u-BRD),[x,z]=P(8.5*(1-t),3*(1-t)),b=sstep(.2,1.5,u-BRD);return {x,z,y:0,b,f:u<FLY?hd-90+angd(heading(RW+9),hd-90)*sstep(1.8,4,u-BRD):st.face,on:1};}
  const q=u-LND,t=sstep(.2,1.6,q),[x,y]=P(lerp(-10,-16,z)*t,lerp(3,17,z)*t);return {x,z:y,y:0,b:1-sstep(.1,.9,q),f:st.hf=q<.3?st.face:hd+62,on:q<2.5};}

/* ---- 名札 ---- */
const LB=NAMES.map(n=>{const d=document.createElement('div');d.className='n '+n.k;d.textContent=n.n;$('#labels').append(d);return {...n,d,h:0,o:0};});
function labels(dt){const cl=cur.z>.5;if(cur.z>.02&&cur.z<.97){for(const l of LB){l.o=0;l.on=0;l.d.style.display='none';}return;}const w=innerWidth,h=innerHeight,used=[],top=$('#hud').getBoundingClientRect().bottom,C=[];for(const l of LB){const [x,z]=loc(l.lo,l.la),r=Math.hypot(x,z);let v=0,sx,sy;if(r<(cl?170:230)&&(!cl||(l.k==='m'||l.n==='四国')&&r>4)){const y=(l.h||0)*EX-drop(x,z)*EX+(cl?.12:l.k==='m'?.8:.5),cw=VP[3]*x+VP[7]*y+VP[11]*z+VP[15];if(cw>8){sx=(VP[0]*x+VP[4]*y+VP[8]*z+VP[12])/cw*.5*w+w/2;sy=h/2-(VP[1]*x+VP[5]*y+VP[9]*z+VP[13])/cw*.5*h;if(sx>30&&sx<w-30&&sy>60&&sy<h-90&&cw<170)v=1;}}C.push([l,v,sx,sy,r]);}
  C.sort((a,b)=>(b[0].on||0)-(a[0].on||0)||a[4]-b[4]);let n=0;const mx=SMALL?7:15;for(const [l,v,sx,sy] of C){let k=v;if(k){const lw=l.n.length*7+8;if(n>=mx||used.some(q=>Math.abs(q[0]-sx)<q[2]+lw&&Math.abs(q[1]-sy)<19)||Math.abs(sx-w/2)<70&&sy>h*.42&&sy<h*.72)k=0;else{used.push([sx,sy,lw]);n++;}}
    l.on=k;l.o=clamp(l.o+(k?dt*3:-dt*4),0,1);if(l.o>0&&sx!=null&&v){l.d.style.display='block';l.d.style.opacity=l.o;l.d.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-100%)`;}else{l.d.style.display='none';l.o=0;}}}

/* ---- 小さい地図 ---- 日の出の線が西へ動いていく */
const mp=$('#mp'),mg=mp.getContext('2d'),MW=mp.width,MH=mp.height,MB2=[[128.6,146.4,30.5,45.8],[122.2,132.3,23.6,33.8]],mx_=lo=>(lo-MB[0])/(MB[1]-MB[0])*MW,my_=la=>(MB[3]-la)/(MB[3]-MB[2])*MH;let MB=MB2[0];const MASKS=[];
function mkMask(){region(MASKS.length);MB=MB2[REG];const c=document.createElement('canvas');c.width=MW;c.height=MH;const g=c.getContext('2d'),I=g.createImageData(MW,MH);for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const h=hAt(MB[0]+(i+.5)/MW*(MB[1]-MB[0]),MB[3]-(j+.5)/MH*(MB[3]-MB[2])),k=(j*MW+i)*4;if(h>.002){const v=Math.min(1,h/1.6);I.data[k]=196+v*50;I.data[k+1]=200+v*45;I.data[k+2]=178+v*60;I.data[k+3]=255;}}g.putImageData(I,0,0);MASKS.push(c);}
function minimap(){const g=mg,w=MW,h=MH;g.globalCompositeOperation='source-over';g.fillStyle='#27466b';g.fillRect(0,0,w,h);MB=MB2[REG];g.drawImage(MASKS[REG],0,0);
  // 日の出の線：いま、太陽のふちが水平線に出ている所
  const L=[];for(let la=MB[2]-1;la<=MB[3]+1;la+=.8){let a=100,b=175;for(let i=0;i<22;i++){const m=(a+b)/2;sun(cur.t,m,la)[0]<E0?a=m:b=m;}L.push([mx_(a),my_(la)]);}
  g.fillStyle='rgba(8,12,34,.66)';g.beginPath();g.moveTo(-9,h+9);for(const p of L)g.lineTo(...p);g.lineTo(-9,-9);g.fill();g.strokeStyle='#ff9d4d';g.lineWidth=3;g.beginPath();L.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();
  g.strokeStyle='#ffd873';g.lineWidth=2.6;g.beginPath();for(let i=0;i<=cur.s;i+=6){const p=route(i);i?g.lineTo(mx_(p[0]),my_(p[1])):g.moveTo(mx_(p[0]),my_(p[1]));}g.stroke();
  const x=mx_(cur.lo),y=my_(cur.la);g.fillStyle='#fff';g.strokeStyle='#c22';g.lineWidth=4;g.beginPath();g.arc(x,y,7,0,7);g.fill();g.stroke();
  g.font='700 25px "Yu Gothic UI",sans-serif';const q=L.reduce((a,p)=>p[0]>8&&p[0]<w-8&&Math.abs(p[1]-h*.30)<Math.abs(a[1]-h*.30)?p:a,[0,1e9]);if(q[1]<1e8){const r=q[0]<w*.5;g.textAlign=r?'left':'right';g.lineWidth=4;g.strokeStyle='rgba(8,12,34,.85)';const X=q[0]+(r?9:-9);g.strokeText('日の出の線',X,q[1]);g.fillStyle='#ffb877';g.fillText('日の出の線',X,q[1]);}g.textAlign='left';}

/* ---- 太陽の高さのグラフ（下の帯） ---- */
const gc=$('#gr');
function graph(){const w=gc.width=gc.clientWidth*2,h=gc.height=gc.clientHeight*2,g=gc.getContext('2d'),y0=h*.72,ky=(h*.62)/4.6,X=u=>u/UX()*w,P=[];for(let i=0;i<=600;i++){const u=i/600*UX(),s=sAt(u);P.push([X(u),y0-(sun(tAt(u),...route(s))[0]-E0)*ky*(1)]);}
  const area=(c,a,b)=>{g.save();g.beginPath();g.rect(0,a,w,b-a);g.clip();g.fillStyle=c;g.beginPath();g.moveTo(0,y0);for(const p of P)g.lineTo(p[0],p[1]);g.lineTo(w,y0);g.fill();g.restore();};
  const gr=g.createLinearGradient(0,0,0,y0);gr.addColorStop(0,'#ffe9a8');gr.addColorStop(1,'#ff7d3a');area(gr,0,y0);g.fillStyle='#5d86e8';for(let i=1;i<P.length;i++)if(P[i][1]>y0+.05)g.fillRect(P[i-1][0],y0+2,P[i][0]-P[i-1][0]+.5,h*.16);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(0,y0-1,w,2);
  $('#hits').innerHTML='';HITS.forEach((u,i)=>{if(u>UX())return;const d=document.createElement('i');d.textContent=i+1;d.style.left=u/UX()*100+'%';if(i&&u-HITS[i-1]<UX()*.021)d.className=$('#hits').lastChild.classList.contains('lo')?'':'lo';if(HID[i])d.classList.add('h');d.title=`${i+1}回目の初日の出${HID[i]?'（島のかげ）':''}`;d.onclick=()=>seek(Math.max(0,u-3));$('#hits').append(d);});}

/* ---- 声と音 ---- */
const VA=new Audio(),VU={};let vk=-1,vbusy=false,vlim=0,vok=true;
const vurl=i=>VU[i]||=(()=>{const b=atob(VOICE[i][0]),a=new Uint8Array(b.length);for(let k=0;k<b.length;k++)a[k]=b.charCodeAt(k);return URL.createObjectURL(new Blob([a],{type:'audio/mpeg'}));})();
VA.onended=()=>{vbusy=false;};VA.onerror=()=>{vbusy=false;};
function say(i){vk=i;hush();if(!st.voice||!VOICE[i])return;VA.src=vurl(i);VA.playbackRate=st.sp>1?1.15:1;vbusy=true;vlim=performance.now()+(VOICE[i][1]+4)*1000;VA.play().catch(()=>{vbusy=false;});}
function hush(){vbusy=false;VA.pause();}
let AC=null,sea,seaG,mus,rot;
function audio(){if(AC){AC.resume();return;}AC=new (window.AudioContext||webkitAudioContext)();const n=AC.sampleRate*4,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=l*.97+(Math.random()*2-1)*.03;d[i]=l*6;}for(let i=0;i<4000;i++)d[i]=d[i]*i/4000+d[n-4000+i]*(1-i/4000);
  sea=AC.createBufferSource();sea.buffer=b;sea.loop=true;sea.loopEnd=(n-4000)/AC.sampleRate;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=900;const lf=AC.createOscillator(),lg=AC.createGain();lf.frequency.value=.13;lg.gain.value=.5;const am=AC.createGain();am.gain.value=.75;lf.connect(lg);lg.connect(am.gain);lf.start();seaG=AC.createGain();seaG.gain.value=0;sea.connect(f);f.connect(am);am.connect(seaG);seaG.connect(AC.destination);sea.start();
  // ヘリコプターの羽の音：低い雑音を、1秒に13回ゆらす
  rot=AC.createGain();rot.gain.value=0;const rf=AC.createBiquadFilter(),ra=AC.createGain(),ro=AC.createOscillator(),rg=AC.createGain();rf.type='lowpass';rf.frequency.value=420;ra.gain.value=.5;ro.type='sawtooth';ro.frequency.value=13;rg.gain.value=-.5;ro.connect(rg);rg.connect(ra.gain);ro.start();sea.connect(rf);rf.connect(ra);ra.connect(rot);rot.connect(AC.destination);
  mus=AC.createGain();mus.gain.value=0;const dl=AC.createDelay(1),fb=AC.createGain(),wt=AC.createGain();dl.delayTime.value=.33;fb.gain.value=.32;wt.gain.value=.35;mus.connect(AC.destination);mus.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(wt);wt.connect(AC.destination);}
// 琴のような、はじく音
function pluck(f,v,at=0){if(!AC)return;const t=AC.currentTime+at,g=AC.createGain(),lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(f*9,t);lp.frequency.exponentialRampToValueAtTime(f*1.6,t+.7);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(v*.25,t+.45);g.gain.exponentialRampToValueAtTime(.0004,t+2.4);for(const [m,a,k] of [[1,1,'triangle'],[2.003,.30,'sine'],[1.002,.22,'sawtooth']]){const o=AC.createOscillator(),q=AC.createGain();o.type=k;o.frequency.setValueAtTime(f*m*1.012,t);o.frequency.exponentialRampToValueAtTime(f*m,t+.05);q.gain.value=a;o.connect(q);q.connect(lp);o.start(t);o.stop(t+2.5);}lp.connect(g);g.connect(mus);}
const NT=[146.83,164.81,196,220,246.94,293.66,329.63,392,440,493.88,587.33,659.26,783.99,880];
// 旋律は、このアプリのために作ったもの（五音）
const MEL=[7,-1,8,9,-1,8,7,-1,5,-1,6,7,-1,-1,-1,-1, 5,-1,6,7,-1,8,7,6,5,-1,3,-1,-1,-1,-1,-1, 7,-1,8,10,-1,9,8,-1,9,8,7,-1,5,-1,-1,-1, 6,-1,7,5,-1,3,4,-1,5,-1,-1,-1,-1,-1,-1,-1];let bt=0,bn=0;
function music(dt){if(!AC)return;const on=st.play&&st.snd,q=st.u;rot.gain.setTargetAtTime(on&&!st.free&&q>=BACK&&q<LND+2?.16*sstep(BACK,BACK+4,q)*(q<FLY?1:.55)*(1-sstep(LND,LND+2,q)):0,AC.currentTime,.2);seaG.gain.setTargetAtTime(on?.11:0,AC.currentTime,.4);mus.gain.setTargetAtTime(on&&!(q>=FIN&&q<BACK+2.5&&!st.free)?(vbusy?.33:.52):0,AC.currentTime,.25);if(!on)return;bt+=dt;const bs=!st.free&&q>=BRD&&q<LND?.215:.31;while(bt>bs){bt-=bs;const m=MEL[bn%MEL.length],low=[0,2,3,1][Math.floor(bn/16)%4];if(m>=0)pluck(NT[m],.17);if(bn%8===0)pluck(NT[low],.15);if(bn%8===4)pluck(NT[low+3],.09);bn++;}}
const chime=()=>{if(AC&&st.snd)[3,4,5,6,7,8,9,10,12].forEach((k,i)=>pluck(NT[k],.15,i*.055));};

/* ---- 画面の文字 ---- */
const txt=(q,s)=>{const e=$(q);if(e.textContent!==s)e.textContent=s;};
const place=()=>{let b=null,d=1e9;for(const n of NAMES)if(n.k==='c'||n.k==='k'){const [x,z]=loc(n.lo,n.la),r=Math.hypot(x,z);if(r<d){d=r;b=n;}}return d>70?'東シナ海の上':b.n+(d<9?'':'の近く');};
let flash=0,pT=0;
function rose(n,h){txt('#fl b',h?`${n}回目は、島のかげ`:`${n}回目の初日の出`);$('#fl').classList.toggle('h',!!h);$('#fl').classList.add('on');flash=2.8;h?dull():chime();}
const dull=()=>{if(AC&&st.snd)[4,3,1].forEach((k,i)=>pluck(NT[k],.16,i*.22));};
function hud(sc){const el=cur.el,w=clamp(el,-1.4,4.6);if((pT=(pT+1)%5)===0)txt('#pl',place());const s=Math.floor(cur.t*3600);txt('#ck',`${s/3600|0}:${String((s/60|0)%60).padStart(2,'0')}`);txt('#ck2',String(s%60).padStart(2,'0'));
  txt('#se',el<-.06?'水平線の下':el<0?'水平線のすぐ下':cur.sh?`${el.toFixed(1)}度・山かげ`:el<.55?'水平線':`高さ ${el.toFixed(1)}度`);const fl=cur.s>RW-1;txt('#kl',fl?'飛んだ道':'歩いた道');txt('#km',`${Math.round(fl?cur.s-RW+1:cur.s).toLocaleString()} km`);txt('#ct',`${st.n}回`);if(!st.free){let m=0;for(const q of SEEN)if(st.u>=q)m++;txt('#cm',`${m}回`);}
  const c=SCENES[sc];if(!st.free){txt('#ti',c.ti);txt('#tx',c.x);}
  $('#sl').value=st.u/UX()*1000;$('#ps').style.left=st.u/UX()*100+'%';}

/* ---- 進める ---- */
let last=0,psc=-1,mvv=0;
function step(now){requestAnimationFrame(step);let dt=Math.min(.1,(now-last)/1000);last=now;if(!texH)return;tick(dt);}
function tick(dt,snap){st.T+=dt;region(!st.free&&st.u>=FLY?1:0);if(!st.rev&&st.u>=BACK){st.rev=true;graph();}$('#fin').className=st.free||st.u<FIN||st.u>BACK+1.6?'':st.u<BACK?'on':'off';let sc=sceneAt(st.u),s,t,zz=0,mv1=0;
  if(st.free){const v=st.dir*VMAX/3600*2.4;st.fs=clamp(st.fs+v*dt,0,RW-1);st.ft+=dt*(st.dir?2.4:14)/3600;s=st.fs;t=st.ft;const e=sun(t,...route(s))[0]-E0;if(st.up&&e<-.02)st.up=false;if(!st.up&&e>.03){st.up=true;st.n++;rose(st.n);}st.all+=dt;if(e>-.02&&e<.6)st.ok+=dt;txt('#ti','自分で歩く');txt('#tx',`太陽を水平線に置いていられた時間：${Math.round(st.ok/st.all*100)}%　西へ進むと沈み、立ち止まるか東へ戻ると昇ります`);if(e>9){st.dir=0;}}
  else{if(st.play){if(vk!==sc&&st.voice&&st.u-U0[sc]<1.2)say(sc);if(vbusy&&performance.now()>vlim)vbusy=false;const p=st.u;let u=p+dt*st.sp;if(vbusy&&u>U0[sc+1]-.05)u=Math.max(p,U0[sc+1]-.05);st.u=u;for(let i=0;i<HITS.length;i++)if(p<HITS[i]&&u>=HITS[i])rose(i+1,HID[i]);if(u>=UT){st.u=UT;st.play=false;ui();$('#end').classList.add('on');}sc=sceneAt(st.u);}
    const pp=at(st.u);s=pp.s;t=pp.t;zz=zAt(st.u);mv1=pp.mv;st.fly=st.u>=BRD&&st.u<LND;st.n=0;for(const q of HITS)if(st.u>=q)st.n++;}
  const v=st.free?Math.abs(st.dir):st.play&&mv1?1:0;mvv=v;st.moving=!!v&&!st.fly;if(v)st.run+=dt*8.2*(st.free?1:Math.min(1.5,st.sp));
  const hw=st.free&&st.dir<0?180:0,h1=!st.free&&!mv1&&!(st.fly&&st.u>BRD+1.8)?null:heading(s)+hw,az=sun(t,...route(s))[1],f1=h1==null?az+(sc<2?0:0):h1,k=snap?1:1-Math.exp(-dt*(v?4:2.2));st.face=(st.face+angd(f1,st.face)*k+360)%360;const h2=h1==null?az+16:heading(clamp(s-3.6,0,RN-1))+hw;st.sface=((st.sface??h2)+angd(h2,st.sface??h2)*k+360)%360;
  frame(sc,s,t,dt,snap||psc===-1,zz);$('#rl').style.opacity=sstep(.9,1,zz);labels(dt);if((st.fc=(st.fc|0)+1)%3===0||snap)minimap();hud(sc);if(flash>0&&(flash-=dt)<=0)$('#fl').classList.remove('on');music(dt);psc=sc;}
const seek=u=>{st.free=false;document.body.classList.remove('free');st.u=clamp(u,0,UT-.01);hush();vk=-1;const i=sceneAt(st.u);if(st.u-U0[i]>=1.2)vk=i;cam.a=null;$('#end').classList.remove('on');tick(0,true);ui();};
function ui(){$('#bP').textContent=st.play?'❚❚ 止める':'▶ 再生';$('#bS').textContent='×'+st.sp;$('#bV').classList.toggle('on',st.voice);$('#bM').classList.toggle('on',st.snd);$('#bF').classList.toggle('on',st.free);}
const setPlay=p=>{st.play=p;if(p){audio();if(st.free){st.free=false;document.body.classList.remove('free');}if(st.u>=UT-.05)seek(0);if(vk===sceneAt(st.u)&&VA.src&&!VA.ended&&VA.currentTime>0&&st.voice){vbusy=true;vlim=performance.now()+20000;VA.play().catch(()=>{vbusy=false;});}}else VA.pause();ui();};
st.voice=typeof VOICE!=='undefined';st.snd=true;
$('#bP').onclick=()=>setPlay(!st.play);$('#bS').onclick=()=>{st.sp=st.sp===1?2:st.sp===2?4:1;VA.playbackRate=st.sp>1?1.15:1;ui();};$('#bV').onclick=()=>{st.voice=!st.voice;if(!st.voice)hush();ui();};$('#bM').onclick=()=>{st.snd=!st.snd;if(st.snd)audio();if(AC&&!st.play){}ui();};
$('#bH').onclick=()=>{setPlay(false);$('#intro').classList.add('on');};
const startFree=()=>{const s=sAt(st.u),t=tAt(st.u);setPlay(false);hush();$('#end').classList.remove('on');audio();st.free=true;st.fs=Math.min(s,RW-1);st.ft=t;st.dir=0;st.ok=0;st.all=.001;st.n=Math.max(1,st.n);st.up=sun(t,...route(s))[0]>E0;document.body.classList.add('free');ui();};
$('#bF').onclick=()=>{if(st.free){const s=st.fs;seek(s<4?0:s>RW-4?ufx('fin',-2):uOfS(s));}else startFree();};
for(const [q,d] of [['#fw',1],['#bw',-1]]){const b=$(q);b.onpointerdown=e=>{e.preventDefault();st.dir=d;b.setPointerCapture(e.pointerId);};b.onpointerup=b.onpointercancel=()=>{st.dir=0;};b.oncontextmenu=e=>e.preventDefault();}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'&&e.code!=='Space')return;if(e.code==='Space'){e.preventDefault();if(!$('#intro').classList.contains('on'))setPlay(!st.play);}else if(st.free&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))st.dir=e.key==='ArrowLeft'?1:-1;else if(e.key==='ArrowRight')seek(st.u+5);else if(e.key==='ArrowLeft')seek(st.u-5);});addEventListener('keyup',e=>{if(st.free&&e.key.startsWith('Arrow'))st.dir=0;});
$('#sl').oninput=e=>seek(e.target.value/1000*(st.rev?UT:BACK-.05));
{const P=new Map();let pd=0;cv.onpointerdown=e=>{P.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId);pd=0;};cv.onpointermove=e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)st.zoom=clamp(st.zoom*pd/d,.45,2.6);pd=d;}else{st.yaw=angd(st.yaw-dx*.22,0);st.pit=clamp(st.pit+dy*.006,-.7,3);}};cv.onpointerup=cv.onpointercancel=e=>{P.delete(e.pointerId);pd=0;};cv.onwheel=e=>{e.preventDefault();st.zoom=clamp(st.zoom*Math.exp(e.deltaY*.0011),.45,2.6);};cv.ondblclick=()=>{st.yaw=0;st.pit=0;st.zoom=1;};}
addEventListener('resize',()=>{size();graph();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&st.play)setPlay(false);});
$('#go').onclick=()=>{$('#intro').classList.remove('on');audio();setPlay(true);};$('#gf').onclick=()=>{$('#intro').classList.remove('on');startFree();};$('#ag').onclick=()=>{seek(0);setPlay(true);};$('#af').onclick=()=>{seek(0);startFree();};
// 山のかげから顔を出す所：10km以上かくれたあと、5km以上つづけて見える所を数える
(async()=>{try{await loadTerrain(TERRAIN);await loadTerrain(TERRAIN2);mkMask();mkMask();for(const l of LB){let m=0;region(l.la<31.05||l.lo<128.6||l.n==='甑島'?1:0);const r=l.k==='m'?.05:.005;for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)m=Math.max(m,hAt(l.lo+i*r/4,l.la+j*r/4));l.h=m;if(l.k==='m'&&m){}}region(0);RISES.forEach(v=>{if(v&&hid(v)!==HIDE.includes(v))console.error('HIDE',v);});for(const a of SEG.filter(g=>SCENES[g.k].r)){const g=route(a.s0);region(a.s0>=RW?1:0);for(let k=0;k<=400;k++){const u=a.u+a.D*k/400,[e,z]=sun(tAt(u),...g);if(e>E0+.02&&!shaded(...g,e-E0,z)){SEEN[a.s0>=RW?8:7]=u;break;}}}region(0);size();graph();gl.clearColor(0,0,0,1);const q=+Q.get('u');if(Q.has('u'))st.u=q;tick(0,true);$('#load').textContent='';$('#go').disabled=$('#gf').disabled=false;window.READY=1;requestAnimationFrame(n=>{last=n;step(n);});}catch(e){$('#load').textContent='読みこめませんでした：'+e.message;throw e;}})();
