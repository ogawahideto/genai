/* ---- 道と太陽 ---- 時刻は2027年1月1日の日本時間（時）。角度は度 */
const RAD=Math.PI/180,lerp0=(a,b,t)=>a+(b-a)*t,RB=(()=>{const b=atob(TERRAIN.r),n=b.length/4,R=[];for(let i=0;i<n*2;i++)R.push(TERRAIN.b[i&1?2:0]+(b.charCodeAt(i*2)|b.charCodeAt(i*2+1)<<8)/3000);
  // 平戸島から与那国島までの空の道。島々の少し西を通る点を、なめらかにつないで1kmごとに切る
  const P=[R.slice(-2),[129.50,31.95],[129.95,30.35],[129.0,28.45],[127.55,26.85],[126.5,25.75],[125.15,24.98],[124.05,24.62],[123.45,24.42],[123.12,24.39],[122.950,24.4400]],F=[],D=(a,b)=>Math.hypot((a[0]-b[0])*111.32*Math.cos(a[1]*RAD),(a[1]-b[1])*111);
  for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],q=Math.sqrt,t0=0,t1=q(D(a,b)||1),t2=t1+q(D(b,c)),t3=t2+q(D(c,d)||1);for(let k=0;k<400;k++){const t=t1+(t2-t1)*k/400;F.push([0,1].map(j=>{const L=(x,y,u,v)=>(x*(v-t)+y*(t-u))/(v-u),A=L(a[j],b[j],t0,t1),B=L(b[j],c[j],t1,t2),C=L(c[j],d[j],t2,t3);return L(L(A,B,t0,t2),L(B,C,t1,t3),t1,t2);}));}}
  F.push(P[P.length-1]);let s=0;const m=F.reduce((v,p,i)=>v+(i?D(F[i-1],p):0),0),h=m/Math.round(m);let nx=h;for(let i=1;i<F.length;i++){const d=D(F[i-1],F[i]);while(nx<=s+d+1e-9){const f=(nx-s)/d;R.push(lerp0(F[i-1][0],F[i][0],f),lerp0(F[i-1][1],F[i][1],f));nx+=h;}s+=d;}
  return Float64Array.from(R);})(),RN=RB.length/2,RW=atob(TERRAIN.r).length/4,KZ=5993;   // RN 道の点の数、RW そのうち歩く所（平戸島の丘まで）、KZ 神崎鼻
const route=s=>{s=Math.max(0,Math.min(RN-1.001,s));const i=Math.floor(s),f=s-i;return [RB[i*2]*(1-f)+RB[i*2+2]*f,RB[i*2+1]*(1-f)+RB[i*2+3]*f];};
// 太陽の高さ（大気の浮き上がりを入れない）と方位
function sun(t,lo,la){const d=2461406.5+(t-9)/24-2451545,g=(357.529+.98560028*d)*RAD,L=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=23.439*RAD-6.3e-9*d,ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),sd=Math.sin(e)*Math.sin(L),cd=Math.sqrt(1-sd*sd),h=((280.46061837+360.98564736629*d)%360+lo)*RAD-ra,sp=Math.sin(la*RAD),cp=Math.cos(la*RAD);
  return [Math.asin(sp*sd+cp*cd*Math.cos(h))/RAD,(Math.atan2(-Math.sin(h)*cd,sd*cp-cd*sp*Math.cos(h))/RAD+360)%360];}
// 太陽のふちが水平線に出るのは、中心の高さが -0.833度のとき（暦の日の出）
const E0=-.833,rise=(lo,la,e=E0)=>{let a=5,b=9;for(let i=0;i<34;i++){const m=(a+b)/2;sun(m,lo,la)[0]<e?a=m:b=m;}return a;};
/* 歩き方：いつも VMAX（第二宇宙速度、秒速11.2km）で進む。
   最初に太陽が沈んだときだけ、足を止めて昇るのを待つ。そのあとは水平線から日が昇る時刻を目安に歩き、太陽が水平線のすぐ下（EW）まで沈んだら、太陽と同じ速さに落とす。
   道が東や南へ向いて太陽がまた水平線に届いたら、足を止めて眺める（前に止まった所から GAP km はなれているときだけ）。山のかげで見えない所（HIDE）では、待たずに時刻どおり先へ行く。
   LOOK は眺め終わるときの太陽の高さ（度）。WA 着いた時刻、WT 出た時刻、WE 出るときの太陽の高さ、RISES 日の出に会った地点（出発点を入れ、平戸島と与那国島は別）。
   神崎鼻より先は、太陽を待たずに先回りする。平戸島の丘を太陽の高さ LEAVE で飛び立ち、VFLY（第三宇宙速度、秒速16.7km）で与那国島へ行く。HIDE は main.js が地形から確かめる */
const VMAX=40320,LOOK=.2,VFLY=60120,LEAVE=.72,GAP=90,EW=E0-.032,HIDE=[3861,3990],WA=new Float64Array(RN),WT=new Float64Array(RN),WE=new Float64Array(RN),RISES=[0];
(()=>{const el=(i,t)=>sun(t,RB[i*2],RB[i*2+1])[0],T=(i,f)=>rise(RB[i*2],RB[i*2+1],E0+f);let t=T(0,.25),up=true;WA[0]=WT[0]=t;WE[0]=el(0,t);
  for(let i=1;i<RW;i++){t+=1/VMAX;WA[i]=t;const e=el(i,t),last=RISES[RISES.length-1];if(!last&&e<E0-.02){t=T(i,LOOK);RISES.push(i);}
    else{if(e<EW&&i<=KZ)t=T(i,EW-E0);if(e<E0-.02)up=false;if(!up&&i+1<RW&&el(i+1,t+1/VMAX)>E0){up=true;if(i-last>GAP){t=Math.max(t,T(i,HIDE.includes(i)?.03:LOOK));RISES.push(i);}}}
    WT[i]=t;WE[i]=el(i,t);}
  WT[RW-1]=t=T(RW-1,LEAVE);for(let i=RW;i<RN;i++){t+=1/VFLY;WA[i]=WT[i]=t;WE[i]=el(i,t);}})();
const hm=t=>{const m=Math.floor(t*60+1e-6);return `${m/60|0}:${String(m%60).padStart(2,'0')}`;};
