/* 句に添える絵。墨と淡い色で、その場で描く（画像ファイルは使わない）
   紙は 600×800。右上（x 340〜570、y 40〜560）は句を書く余白 */
const INK=[40,36,34],PW=600,PH=800;
// GPU を使うと立体の描画が止まるので、使わずに描く（willReadFrequently）
function painter(cv,seed){const x=cv.getContext('2d',{willReadFrequently:true}),k=cv.width/PW;let s=seed*7919+13;const R=()=>{s=(Math.imul(s,1664525)+1013904223)|0;return (s>>>0)/4294967296;},r=(a,b)=>a+(b-a)*R(),col=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;x.scale(k,k);x.lineCap='round';x.lineJoin='round';
  // なめらかな曲線の上の点
  const curve=(P,step=3)=>{if(P.length<3){const [a,b]=P,n=Math.max(2,Math.hypot(b[0]-a[0],b[1]-a[1])/step|0);return Array.from({length:n+1},(_,i)=>[lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n)]);}const o=[];for(let i=0;i<P.length-1;i++){const a=P[i-1]||P[i],b=P[i],c=P[i+1],d=P[i+2]||c,n=Math.max(2,Math.hypot(c[0]-b[0],c[1]-b[1])/step|0);for(let j=0;j<n;j++){const t=j/n,f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t);o.push([f(0),f(1)]);}}o.push(P[P.length-1]);return o;};
  const A={x,R,r,curve,
    paper(tone=[238,229,209]){x.globalCompositeOperation='source-over';x.fillStyle=col(tone,1);x.fillRect(0,0,PW,PH);x.globalCompositeOperation='multiply';for(let i=0;i<20;i++)A.wash(r(0,PW),r(0,PH),r(60,190),r(50,170),[196,190,160],.055,1);for(let i=0;i<520;i++){const a=r(0,6.3),X=r(0,PW),Y=r(0,PH),l=r(4,20);x.strokeStyle=col(R()>.5?[150,128,92]:[255,250,238],r(.05,.2));x.lineWidth=r(.3,.8);x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+Math.cos(a)*l*.5+r(-3,3),Y+Math.sin(a)*l*.5+r(-3,3),X+Math.cos(a)*l,Y+Math.sin(a)*l);x.stroke();}},
    // にじみ。形を少しずつ変えて薄く重ねる
    blot(P,c,a,n=12,rough=.10){const m=P.reduce((q,p)=>[q[0]+p[0]/P.length,q[1]+p[1]/P.length],[0,0]),sz=Math.max(...P.map(p=>Math.hypot(p[0]-m[0],p[1]-m[1])));for(let i=0;i<n;i++){let Q=P.map(p=>[p[0]+r(-1,1)*sz*rough,p[1]+r(-1,1)*sz*rough]);for(let g=0;g<3;g++){const N=[];Q.forEach((p,j)=>{const q=Q[(j+1)%Q.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);N.push(p,[(p[0]+q[0])/2+r(-1,1)*l*.13,(p[1]+q[1])/2+r(-1,1)*l*.13]);});Q=N;}x.fillStyle=col(c,a/n*1.5);x.beginPath();Q.forEach((p,j)=>j?x.lineTo(...p):x.moveTo(...p));x.fill();}},
    wash(cx,cy,rx,ry,c,a,n=12,rough=.12){A.blot(Array.from({length:12},(_,i)=>[cx+Math.cos(i/12*6.283)*rx*r(.85,1.1),cy+Math.sin(i/12*6.283)*ry*r(.85,1.1)]),c,a,n,rough);},
    // ぼかし。y0 で濃く、y1 で消える。紙の途中から始まるときは、始まりもぼかす。lt なら紙の色で霞ませる
    fade(y0,y1,c,a,x0=0,x1=PW,lt=false){const w=48,h=64,q=newCv(w,h);const z=q.getContext('2d'),I=z.createImageData(w,h),N=Array.from({length:120},()=>R()),n=(u,v)=>{const i=u|0,j=v|0,f=u-i,g=v-j,e=(a,b)=>N[(a%10)+(b%12)*10];return lerp(lerp(e(i,j),e(i+1,j),f),lerp(e(i,j+1),e(i+1,j+1),f),g);},ed=y0<=0||y0>=PH;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=(i+.5)/w*PW,Y=(j+.5)/h*PH+(n(i/7,j/9)-.5)*70,t=(Y-y0)/(y1-y0),k=(t<0?(ed?1:Math.max(0,1+t*(y1-y0)/70*Math.sign(y1-y0))):Math.max(0,1-t)),e=sstep(x0-60,x0+30,X)*(1-sstep(x1-30,x1+60,X)),p=(j*w+i)*4;I.data[p]=c[0];I.data[p+1]=c[1];I.data[p+2]=c[2];I.data[p+3]=255*Math.min(1,a*k*(x0<=0&&x1>=PW?1:e)*(.82+.36*n(i/8+3,j/5+5)));}z.putImageData(I,0,0);const o=x.globalCompositeOperation;if(lt)x.globalCompositeOperation='source-over';x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(q,0,0,PW,PH);x.globalCompositeOperation=o;},
    // 筆。毛の束を並べて引く。dry が大きいほどかすれる。pr は 0〜1 の筆圧
    brush(P,w,{a=.8,c=INK,dry=.2,pr=t=>Math.sin(Math.PI*Math.min(1,t*1.15+.08))**.6}={}){const C=curve(P),L=C.length,n=Math.max(1,Math.round(w*.8)),Nm=C.map((p,i)=>{const a=C[Math.max(0,i-1)],b=C[Math.min(L-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l];}),T=C.map((_,i)=>Math.max(.05,pr(i/(L-1)))),
      band=(i0,i1,f0,f1,al)=>{if(i1-i0<1)return;x.fillStyle=col(c,al);x.beginPath();for(let i=i0;i<=i1;i++)x.lineTo(C[i][0]+Nm[i][0]*f0(i),C[i][1]+Nm[i][1]*f0(i));for(let i=i1;i>=i0;i--)x.lineTo(C[i][0]+Nm[i][0]*f1(i),C[i][1]+Nm[i][1]*f1(i));x.fill();};
      // 下地の一筆に、毛の筋を重ねる。かすれる所は下地を敷かない
      const wet=dry<.3,ea=r(0,9),eb=r(0,9),W=(i,q,e)=>q*w*.5*T[i]*(1+.10*Math.sin(i*.13+e)+.06*Math.sin(i*.41+e*2));if(wet)band(0,Math.round((L-1)*(1-dry*.5)),i=>W(i,-1,ea),i=>W(i,1,eb),a*.72);
      if(w>3)for(let b=0;b<n;b++){const o=(b+.5)/n*2-1,ph=r(0,99),fq=r(.04,.12),th=R(),al=a*r(.25,.8)*(wet?.45:1),hw=1/n*1.15;let st=-1;for(let i=0;i<L;i++){const t=i/(L-1),on=!((Math.sin(i*fq+ph)*.5+.5)*.6+th*.4<dry*(.4+t*.9));if(on&&st<0)st=i;if((!on||i===L-1)&&st>=0){band(st,i,k=>W(k,o-hw,ea),k=>W(k,o+hw,ea),al);st=-1;}}}},
    line(P,w,a=.8,c=INK){A.brush(P,w,{a,c,dry:.06});},
    // 草の葉。根もとは太く、先は細い
    blade(X,Y,h,lean,w,a,c=INK){A.brush([[X,Y],[X+lean*.25,Y-h*.55],[X+lean,Y-h]],w,{a,c,dry:.12,pr:t=>(1-t)**.7*.9+.06});},
    dot(X,Y,q,a,c=INK){x.fillStyle=col(c,a);x.beginPath();x.ellipse(X,Y,q,q*r(.75,1.1),r(0,3),0,7);x.fill();}};
  return A;}
const flip=(P,cx)=>P.map(p=>[2*cx-p[0],p[1]]);
const PICT={
// 行く春や：散る花、去る鳥、涙をためた魚
'行く春や'(A){const {r}=A;A.fade(800,560,[96,128,134],.42);for(let i=0;i<12;i++){const X=r(-40,480),Y=r(610,790);A.line([[X,Y],[X+50,Y-6],[X+110,Y+3],[X+r(150,240),Y-3]],r(1.2,2.6),.3,[60,84,92]);}
  // 柳
  for(let i=0;i<11;i++){const X=20+i*19+r(-8,8),L=r(180,400)*(1-i*.045);const P=[[X,-10],[X+r(4,14),L*.45],[X+r(10,34),L]];A.line(P,1.6,.55,[70,72,50]);A.curve(P,13).forEach((p,j)=>{if(j>1)for(const s of [-1,1])A.brush([p,[p[0]+s*r(1,9)+r(-3,3),p[1]+r(14,30)]],r(2.5,4),{a:.5,c:[98,116,62],dry:.1});});}
  // 魚
  const b=[[88,700],[130,668],[200,655],[268,672],[306,700],[262,724],[195,734],[130,724]];A.blot(b,[92,100,104],.62,14,.03);A.blot([[130,724],[195,734],[262,724],[230,712],[160,710]],[238,229,209],.5,6,.03);A.line([[86,700],[130,667],[200,654],[268,671],[310,701]],4,.85);A.line([[86,702],[130,726],[195,736],[264,725],[310,701]],2.6,.7);
  A.brush([[308,700],[336,672],[362,658]],13,{a:.65,dry:.45});A.brush([[308,702],[338,726],[358,746]],13,{a:.6,dry:.45});A.line([[146,672],[158,698],[148,724]],2.2,.65);A.brush([[196,655],[222,628],[252,640]],9,{a:.5,dry:.4});A.brush([[172,708],[196,722],[204,742]],7,{a:.5,dry:.35});for(let i=0;i<34;i++)A.line([[172+i%9*13,674+(i/9|0)*13],[178+i%9*13,679+(i/9|0)*13],[172+i%9*13,685+(i/9|0)*13]],1.2,.32);
  A.x.fillStyle='rgba(244,238,222,.95)';A.x.beginPath();A.x.arc(116,694,8,0,7);A.x.fill();A.dot(114,694,4,.95);A.line([[106,684],[117,682],[127,688]],1.8,.8);A.blot([[112,706],[106,718],[112,726],[118,718]],[88,136,160],.85,6,.03);
  // 鳥
  for(const [X,Y,q] of [[262,196,1],[312,150,.7],[240,132,.5]]){A.brush([[X-30*q,Y-10*q],[X-10*q,Y-9*q],[X,Y+4*q]],6*q,{a:.85});A.brush([[X+30*q,Y-16*q],[X+10*q,Y-11*q],[X,Y+4*q]],6*q,{a:.85});A.brush([[X-6*q,Y+1*q],[X+14*q,Y+9*q]],5*q,{a:.8});}
  for(let i=0;i<46;i++){const X=r(60,560),Y=r(250,790);if(X>340&&Y<570&&A.R()>.25)continue;{const a=r(0,3);A.blot([[X-5*Math.cos(a),Y-5*Math.sin(a)],[X+3*Math.sin(a),Y-3*Math.cos(a)],[X+5*Math.cos(a),Y+4*Math.sin(a)],[X-3*Math.sin(a),Y+3*Math.cos(a)]],[222,150,156],.75,5,.16);}}},
// 夏草や：草に埋もれた兜。遠くに消えかけた槍の列
'夏草や'(A){const {r}=A;A.fade(250,560,[150,152,128],.20);A.blot([[-20,470],[90,420],[210,440],[330,408],[470,450],[620,430],[620,520],[-20,530]],[120,130,120],.22,14,.04);
  for(let i=0;i<13;i++){const X=40+i*21+r(-5,5),Y=r(300,350);A.line([[X,470],[X+r(-3,3),Y]],1.6,.20);A.brush([[X,Y],[X+1,Y-20]],4,{a:.24});}A.fade(520,420,[238,229,209],.75,0,600,true);
  for(let i=0;i<60;i++)A.blade(r(-10,610),r(640,800),r(120,270),r(-60,90),r(2,5),r(.18,.4),[92,112,62]);
  // 兜
  const cx=214,cy=640;A.blot([[cx-80,cy],[cx-72,cy-54],[cx-36,cy-90],[cx+6,cy-98],[cx+46,cy-86],[cx+78,cy-48],[cx+84,cy]],[58,54,54],.95,16,.02);
  for(let i=-3;i<=3;i++)A.line([[cx+4,cy-97],[cx+i*17+4,cy-66],[cx+i*25+3,cy-4]],1.6,.7,[190,172,130]);A.line([[cx-86,cy],[cx-72,cy-56],[cx-34,cy-92],[cx+6,cy-100],[cx+48,cy-88],[cx+80,cy-50],[cx+88,cy]],4,.9);
  A.brush([[cx-104,cy+16],[cx-40,cy-2],[cx+50,cy-2],[cx+108,cy+16]],15,{a:.92,dry:.1});for(const q of [-1,1]){A.blot([[cx+q*62,cy+8],[cx+q*106,cy+16],[cx+q*142,cy+84],[cx+q*96,cy+92],[cx+q*66,cy+54]],[84,44,38],.85,10,.03);for(let j=0;j<5;j++)A.line([[cx+q*(64+j),cy+18+j*16],[cx+q*(92+j*6),cy+24+j*16],[cx+q*(112+j*8),cy+20+j*16]],2.6,.7);}
  for(const q of [-1,1])A.brush([[cx+q*8,cy-18],[cx+q*46,cy-62],[cx+q*66,cy-132],[cx+q*52,cy-186]],15,{a:.88,c:[168,128,54],dry:.14,pr:t=>1-t*.75});A.dot(cx,cy-20,10,.95,[176,134,56]);
  for(let i=0;i<44;i++){const X=r(-10,610);A.blade(X,r(770,820),r(150,300)*(Math.abs(X-cx)<90?.7:1),r(-46,64),r(3,8),r(.45,.85),A.R()>.4?[62,84,42]:INK);}
  for(const [X,Y,h,l] of [[330,810,330,60],[70,810,360,-40],[430,810,220,70]]){const P=[[X,Y],[X+l*.3,Y-h*.6],[X+l,Y-h]];A.line(P,2.4,.7,[84,84,48]);for(let j=0;j<16;j++){const t=.72+j*.018,q=[lerp(X,X+l,t),Y-h*t];A.brush([q,[q[0]+r(8,26),q[1]+r(2,18)]],3,{a:.6,c:[134,96,58],dry:.2});}}},
// 閑さや：大きな岩、一匹の蝉
'閑さや'(A){const {r}=A;A.fade(60,300,[140,150,146],.16);
  const rock=[[-20,250],[70,196],[168,214],[236,300],[262,410],[318,500],[350,640],[336,820],[-20,820]];A.blot(rock,[112,112,106],.62,18,.025);A.blot([[-20,420],[80,400],[150,500],[170,660],[120,820],[-20,820]],[60,60,58],.5,12,.06);A.blot([[180,470],[250,440],[300,560],[310,760],[230,800],[190,640]],[72,72,70],.38,12,.06);
  A.brush([[-10,252],[70,194],[170,212],[238,300],[264,412],[320,502],[352,640],[338,810]],13,{a:.85,dry:.32});
  for(let i=0;i<34;i++){const X=r(0,290),Y=r(270,770);if(X>120+(Y-240)*.45)continue;A.brush([[X,Y],[X+r(8,24),Y+r(18,40)],[X+r(6,40),Y+r(50,96)]],r(5,14),{a:r(.25,.6),dry:.55});}for(let i=0;i<70;i++){const X=r(10,250),Y=r(230,800);if(X<70+(Y-200)*.5)A.dot(X,Y,r(2,6),r(.2,.6),[78,96,56]);}
  A.brush([[42,280],[96,330],[88,420],[140,500],[128,600]],5,{a:.8,dry:.2});
  // 蝉
  const X=188,Y=388;A.wash(X,Y+8,34,54,[222,212,186],.5,6,.08);for(const q of [-1,1]){A.blot([[X+q*6,Y-22],[X+q*28,Y+4],[X+q*30,Y+48],[X+q*18,Y+66],[X+q*4,Y+24]],[176,170,146],.6,7,.03);A.line([[X+q*8,Y-24],[X+q*30,Y+4],[X+q*31,Y+48],[X+q*18,Y+68],[X+q*4,Y+24]],2,.85);A.line([[X+q*9,Y-16],[X+q*22,Y+22],[X+q*20,Y+58]],1,.6);A.line([[X+q*8,Y-6],[X+q*14,Y+24],[X+q*18,Y+60]],1,.5);A.line([[X+q*10,Y-26],[X+q*27,Y-38],[X+q*34,Y-28]],2,.8);A.line([[X+q*10,Y-14],[X+q*32,Y-14],[X+q*40,Y+2]],1.6,.7);}
  A.blot([[X-13,Y-18],[X-15,Y-36],[X,Y-43],[X+15,Y-36],[X+13,Y-18],[X+8,Y+30],[X,Y+46],[X-8,Y+30]],INK,1,9,.03);for(const q of [-1,1])A.dot(X+q*14,Y-36,4,.95,[92,50,36]);for(let j=0;j<4;j++)A.line([[X-7+j,Y+4+j*9],[X+7-j,Y+4+j*9]],1.2,.7,[180,164,120]);
  // 遠い堂と木立
  A.fade(720,560,[160,166,156],.25,330,600);for(let i=0;i<9;i++){const a=r(400,590),b=r(690,730);A.brush([[a,b-r(50,96)],[a,b]],r(14,24),{a:.26,dry:.3,c:[72,88,72],pr:t=>.12+t*.9});}A.blot([[436,704],[468,684],[476,668],[506,668],[514,684],[546,704]],[70,68,66],.8,8,.02);A.blot([[458,706],[524,706],[524,728],[458,728]],[150,140,120],.5,6,.02);A.line([[456,706],[456,728]],2,.6);A.line([[524,706],[524,728]],2,.6);A.line([[490,680],[490,728]],1.4,.4);A.fade(800,712,[238,229,209],.95,340,600,true);},
// 荒海や：波、佐渡の影、天の川
'荒海や'(A){const {r}=A;A.fade(0,600,[52,66,96],.62);A.x.globalCompositeOperation='source-over';for(let i=0;i<34;i++){const t=i/33;A.wash(lerp(-30,630,t)+r(-10,10),lerp(486,70,t)+Math.sin(t*5)*18+r(-22,22),r(38,66),r(20,38),[240,234,220],.13,6,.2);}for(let i=0;i<420;i++){const t=A.R(),o=(A.R()+A.R()+A.R()-1.5)*90;A.dot(lerp(-10,610,t),lerp(486,70,t)+Math.sin(t*5)*18+o,r(.5,1.9),r(.4,.95),[252,248,236]);}for(let i=0;i<60;i++)A.dot(r(0,600),r(0,480),r(.5,1.5),r(.4,.9),[252,248,236]);A.x.globalCompositeOperation='multiply';
  A.blot([[-20,566],[60,540],[120,512],[190,530],[250,518],[330,540],[420,562],[440,576],[-20,580]],[46,54,70],.8,14,.015);A.fade(590,552,[238,229,209],.6,0,600,true);
  A.fade(800,570,[44,64,84],.55);
  const wave=(X,Y,q,a)=>{A.brush([[X-150*q,Y+44*q],[X-80*q,Y+18*q],[X-22*q,Y-40*q],[X+26*q,Y-58*q],[X+58*q,Y-38*q],[X+54*q,Y-14*q],[X+36*q,Y-14*q]],11*q,{a,dry:.24});for(let j=1;j<5;j++)A.brush([[X-(150-j*16)*q,Y+(46+j*9)*q],[X-(74-j*10)*q,Y+(24+j*9)*q],[X-(18-j*7)*q,Y-(30-j*13)*q],[X+(18+j*2)*q,Y-(42-j*14)*q]],3.4*q,{a:a*.65,dry:.3,c:[48,72,94]});A.x.globalCompositeOperation='source-over';for(let j=0;j<26;j++)A.dot(X+r(10,84)*q,Y+r(-76,-14)*q,r(1.4,5)*q,r(.5,.95),[246,241,228]);A.x.globalCompositeOperation='multiply';A.brush([[X+40*q,Y-10*q],[X+70*q,Y+26*q],[X+150*q,Y+44*q]],6*q,{a:a*.8,dry:.35});};
  wave(420,630,.62,.6);wave(140,650,.8,.75);wave(520,716,1,.85);wave(236,764,1.35,.95);for(let i=0;i<16;i++){const X=r(0,560),Y=r(592,790);A.line([[X-40,Y],[X,Y-5],[X+44,Y+2]],r(1,3),.4,[44,66,86]);}},
// 象潟や：雨にぬれたねむの花
'象潟や'(A){const {r}=A;A.fade(800,560,[106,132,140],.34);A.blot([[-20,610],[80,560],[170,520],[230,478],[300,530],[400,580],[620,612],[620,622],[-20,622]],[120,132,138],.30,14,.02);A.fade(646,580,[238,229,209],.7,0,600,true);
  for(const [X,Y,q] of [[430,660,1],[520,690,.7],[300,690,.6]]){A.blot([[X-54*q,Y],[X-30*q,Y-20*q],[X+8*q,Y-28*q],[X+40*q,Y-16*q],[X+60*q,Y]],[74,92,80],.6,10,.04);A.brush([[X-6*q,Y-22*q],[X+2*q,Y-50*q],[X+14*q,Y-60*q]],4*q,{a:.7});for(const o of [-14,6,26])A.brush([[X+(o-16)*q,Y-(52+Math.abs(o-6)*-.5)*q],[X+(o+16)*q,Y-(52+Math.abs(o-6)*-.5)*q]],11*q,{a:.55,dry:.35,c:[52,72,58]});A.line([[X-60*q,Y+8],[X+60*q,Y+8]],2,.3);}
  // 枝と葉
  A.brush([[-20,150],[70,196],[150,226],[236,290],[290,372]],13,{a:.85,dry:.28,pr:t=>1-t*.75});A.brush([[96,206],[140,290],[150,392]],7,{a:.8,dry:.25,pr:t=>1-t*.7});A.brush([[30,172],[90,120],[170,96]],7,{a:.75,dry:.25,pr:t=>1-t*.7});
  const leaf=(X,Y,a,L)=>{const E=[X+Math.cos(a)*L,Y+Math.sin(a)*L+L*.28],M=[X+Math.cos(a)*L*.5,Y+Math.sin(a)*L*.5+2];A.line([[X,Y],M,E],1.5,.6,[70,84,52]);A.curve([[X,Y],M,E],6).forEach((p,i,C)=>{if(i<1)return;const n=i/C.length,l=15*Math.sin(Math.PI*Math.min(1,n*.86+.12));for(const s of [-1,1])A.brush([p,[p[0]+Math.cos(a+s*1.2)*l,p[1]+Math.sin(a+s*1.2)*l+3]],3,{a:.55,c:[86,110,70],dry:.08});});};
  for(const [X,Y,a,L] of [[70,196,1.9,110],[150,226,2.0,96],[236,290,.9,110],[290,372,1.5,100],[290,372,.4,84],[150,392,1.9,104],[150,392,1.0,96],[170,96,.2,96],[170,96,1.0,90],[120,150,1.2,70],[210,266,2.0,90]])leaf(X,Y,a,L);
  // 花。細い糸を扇のように
  for(const [X,Y,q] of [[180,196,1],[262,300,1.15],[106,330,1.05],[218,420,.85],[60,118,.8]]){A.wash(X,Y-16*q,30*q,22*q,[226,150,160],.34,8,.14);for(let i=0;i<46;i++){const a=-Math.PI/2+r(-1.35,1.35),L=r(26,42)*q;A.brush([[X,Y],[X+Math.cos(a)*L*.55,Y+Math.sin(a)*L*.62],[X+Math.cos(a)*L,Y+Math.sin(a)*L]],1.1,{a:.75,c:i%3?[206,104,124]:[236,190,190],dry:0});A.dot(X+Math.cos(a)*L,Y+Math.sin(a)*L,1.3,.8,[176,64,88]);}A.dot(X,Y+2,4*q,.7,[104,116,70]);}
  for(let i=0;i<90;i++){const X=r(-20,620),Y=r(-20,760),L=r(30,90);A.line([[X,Y],[X-L*.16,Y+L]],r(.5,1.1),r(.10,.26),[84,98,108]);}}
};
function paintKu(cv,ku){const f=PICT[ku.split(' ')[0]];if(!f)return false;const A=painter(cv,ku.length*31+ku.charCodeAt(0));A.paper();A.x.globalCompositeOperation='multiply';f(A);return true;}
