/* 語り部の絵。new Narrator() → .draw(ctx, x, y, 高さ, 状態)。画像は使わず、すべて曲線で描く。設計寸法は 1000×1200 */
class Narrator{
 constructor(){this.hair='kuro';this.wear='haori';this.sway=0;}
 static HAIR={kuro:['#171b2c','#2a3150','#47547e','#9db2de'],kuri:['#3d2218','#6b402b','#9c6443','#e8b587'],gin:['#59627a','#98a2b8','#c6cedd','#ffffff']};
 static EYE={kuro:['#1f3f78','#6cc0f2'],kuri:['#6b3510','#eda84c'],gin:['#4a2b78','#c08cf0']};
 // 先が細くなる髪の束
 lock(g,a,w,sw=0,b0=.55){const[x0,y0,x1,y1,x2,y2,x3,y3]=a,L=[],R=[],N=18,pt=[];
  for(let i=0;i<=N;i++){const t=i/N,u=1-t,s=sw*t*t,b=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];
   const x=b[0]*x0+b[1]*x1+b[2]*x2+b[3]*x3+s,y=b[0]*y0+b[1]*y1+b[2]*y2+b[3]*y3;pt.push([x,y]);}
  for(let i=0;i<=N;i++){const t=i/N,p=pt[Math.max(0,i-1)],q=pt[Math.min(N,i+1)],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,
   h=w*(t<.35?b0+(1-b0)*Math.sin(t/.35*Math.PI/2):Math.pow(1-(t-.35)/.65,.8));L.push([pt[i][0]-dy/l*h,pt[i][1]+dx/l*h]);R.unshift([pt[i][0]+dy/l*h,pt[i][1]-dx/l*h]);}
  const P=new Path2D();[...L,...R].forEach((p,i)=>i?P.lineTo(p[0],p[1]):P.moveTo(p[0],p[1]));P.closePath();return{P,pt,w};}
 static FRONT=[ // 根元 → 毛先、太さ
  [[560,205,430,190,330,290,330,520],44],[[560,205,420,200,345,330,352,585],26],
  [[565,205,690,195,680,330,668,530],44],[[565,205,660,215,665,360,650,590],24],
  [[555,212,440,205,366,310,376,462],46],[[555,212,470,215,402,320,440,448],44],
  [[556,214,500,230,452,320,500,446],38],[[558,214,530,250,505,330,540,424],22],
  [[562,212,646,218,662,305,628,436],40],[[562,212,610,235,620,300,586,398],20]];
 static TOP=[[[532,150,426,132,332,232,326,425],42,.3],[[536,150,640,134,688,240,682,425],40,.3],[[534,148,430,140,360,220,340,345],36,.3],[[538,148,640,142,676,225,672,345],34,.3],[[536,148,470,150,405,200,376,300],32,.3],[[540,148,600,152,640,205,655,300],28,.3],[[540,146,510,160,470,190,440,262],26,.3],[[542,146,570,165,598,195,612,262],22,.3],[[542,146,545,170,540,200,522,246],18,.3],[[530,160,508,112,552,76,600,104],13,.45],[[524,160,500,128,478,112,446,118],11,.45]];
 static BACK=[[[420,330,330,400,318,500,296,560],30],[[580,330,674,400,684,500,706,560],30],[[440,250,330,300,330,430,352,600],44],[[560,250,674,300,674,430,650,600],44],[[420,350,350,450,372,560,378,640],34],[[580,350,652,450,630,560,626,640],34],[[470,400,410,520,412,590,404,668],34],[[530,400,592,520,590,590,600,668],34]];
 draw(g,X,Y,H,s={}){const st=Object.assign({open:0,wide:0,round:0,blink:0,yaw:0,pitch:0,tilt:0,breath:0,lx:0,ly:0,smile:.25,brow:0,frown:0,wideEye:0,sad:0,sway:0,blush:0},s);
  const C=Narrator.HAIR[this.hair],k=H/1150;g.save();g.translate(X,Y);g.scale(k,k);g.lineJoin=g.lineCap='round';
  const head=(d,f)=>{g.save();g.translate(500,760);g.rotate(st.tilt);g.translate(-500+st.yaw*d,-760+st.pitch*d*.6-st.breath*3);g.translate(500,752);g.scale(1.13,1.13);g.translate(-500,-740);f();g.restore();};
  const locks=(A,d,hl)=>head(d,()=>{g.translate(0,16);for(const[a,w,b0]of A){const l=this.lock(g,a,w,st.sway*16,b0);const gr=g.createLinearGradient(0,150,0,620);gr.addColorStop(0,C[0]);gr.addColorStop(.22,C[1]);gr.addColorStop(.34,C[2]);gr.addColorStop(.5,C[1]);gr.addColorStop(.72,C[1]);gr.addColorStop(1,C[2]);
    g.fillStyle=hl?gr:C[0];g.fill(l.P);g.strokeStyle=C[0];g.lineWidth=2.4;g.stroke(l.P);
    if(hl){g.save();g.clip(l.P);const n=l.pt;for(const[o,wd,al,c]of[[-.45,.2,.5,C[2]],[.1,.14,.6,C[2]],[.42,.1,.4,C[2]],[-.15,.12,.55,C[3]],[.25,.06,.5,C[3]]]){const q=c===C[3],i0=q?6:3,i1=q?9:16;g.beginPath();for(let i=i0;i<=i1;i++){const p=n[i-1],r=n[Math.min(18,i+1)],dx=r[0]-p[0],dy=r[1]-p[1],L=Math.hypot(dx,dy)||1,h=w*o*(1-i/20);g.lineTo(n[i][0]-dy/L*h,n[i][1]+dx/L*h);}g.globalAlpha=al;g.strokeStyle=c;g.lineWidth=w*wd;g.stroke();}g.restore();}}});
  locks(Narrator.BACK,-16,false);
  head(-8,()=>{g.fillStyle=C[0];g.beginPath();g.ellipse(503,372,166,196,0,0,7);g.fill();});
  this.body(g,st);
  // 耳
  head(-4,()=>{for(const m of[1,-1]){g.save();g.translate(500,0);g.scale(m,1);g.fillStyle='#f0c3a6';g.strokeStyle='#8a5140';g.lineWidth=2.4;const e=new Path2D('M146 462 C168 436 190 452 184 494 C180 530 166 562 144 556 Z');g.fill(e);g.stroke(e);g.strokeStyle='#c98a72';g.stroke(new Path2D('M154 480 C170 464 178 484 168 512 C164 524 160 530 158 538'));g.restore();}});
  const F=new Path2D('M350 300 C344 380 346 470 354 528 C358 566 370 596 394 618 C424 645 462 668 483 675 C493 679 507 679 517 675 C538 668 576 645 606 618 C630 596 642 566 646 528 C654 470 656 380 650 300 C620 200 380 200 350 300Z');
  head(4,()=>{const gr=g.createLinearGradient(340,0,660,0);gr.addColorStop(0,'#f7d3ba');gr.addColorStop(.55,'#fce3cf');gr.addColorStop(1,'#f3c8ad');g.fillStyle=gr;g.fill(F);
   g.save();g.clip(F);
   // 頬から顎の影
   g.fillStyle='rgba(206,132,108,.30)';g.fill(new Path2D('M660 430 C642 520 630 582 566 628 C534 654 515 668 500 682 L700 720Z'));
   g.fillStyle='rgba(206,132,108,.14)';g.fill(new Path2D('M340 470 C364 560 392 610 440 662 L340 700Z'));
   // 前髪の落とす影
   g.fillStyle='rgba(190,116,100,.42)';g.translate(4,34);for(const[a,w]of Narrator.FRONT)g.fill(this.lock(g,a,w,st.sway*16).P);g.restore();
   g.strokeStyle='#8a5140';g.lineWidth=2.8;g.stroke(new Path2D('M354 528 C358 566 370 596 394 618 C424 645 462 668 483 675 C493 679 507 679 517 675 C538 668 576 645 606 618 C630 596 642 566 646 528'));});
  head(20,()=>this.face(g,st));
  head(8,()=>{const gr=g.createLinearGradient(0,150,0,420);gr.addColorStop(0,C[0]);gr.addColorStop(1,C[1]);g.translate(0,16);g.fillStyle=gr;g.beginPath();g.moveTo(352,330);g.bezierCurveTo(338,200,420,124,520,122);g.bezierCurveTo(622,122,676,210,655,330);g.bezierCurveTo(640,260,600,222,560,216);g.bezierCurveTo(480,214,380,250,352,330);g.fill();});locks(Narrator.FRONT,24,true);locks(Narrator.TOP,8,true);
  // 眉は前髪を透かして見せる
  head(20,()=>{g.globalAlpha=.45;this.brows(g,st,C);});
  g.restore();}
 brows(g,st,C){for(const m of[1,-1]){g.save();g.translate(500,424-st.brow*12);g.scale(m,1);g.translate(77,0);g.scale(.95,.78);g.rotate(.2-st.frown*.2+st.sad*.16);g.fillStyle=this.hair==='gin'?'#5d667c':C[0];g.fill(new Path2D('M-42 11 C-20 -2 14 -15 54 -6 C22 -5 -8 5 -40 21 C-46 20 -46 14 -42 11Z'));g.restore();}}
 face(g,st){const E=Narrator.EYE[this.hair],dark='#21151a';this.brows(g,st,Narrator.HAIR[this.hair]);
  for(const m of[1,-1]){const nar=1+m*st.yaw*.1;g.save();g.translate(500,498);g.scale(m*nar,1);g.translate(76,0);g.scale(1.2,1.5);
   const o=Math.max(0,1-st.blink)*(1+st.wideEye*.28-st.frown*.1-Math.max(0,st.smile-.5)*.3),cl=st.smile>.7?-1:1,u=(y,x=0)=>{const z=9+cl*(6+6*st.blink)*(1-((x-3)/46)**2);return z+(y-z)*o;},lo=9+7*Math.min(1,o)-Math.max(0,st.smile-.4)*4;
   const up=`M-38 ${u(9,-38)} C-26 ${u(-15,-26)} 6 ${u(-29,6)} 44 ${u(-7,44)}`,eye=new Path2D(up+` C34 ${lo} -4 ${lo+6} -38 ${u(9,-38)}Z`);
   if(o>.08){g.save();g.fillStyle='#fbf8f6';g.fill(eye);g.clip(eye);
    g.save();g.scale(m,1);const ix=-m*1+st.lx*9,iy=-5+st.ly*5;g.translate(ix,iy);
    const ir=g.createLinearGradient(0,-20,0,20);ir.addColorStop(0,E[0]);ir.addColorStop(.3,E[0]);ir.addColorStop(1,E[1]);g.fillStyle=ir;g.beginPath();g.ellipse(0,0,22.5,21.5,0,0,7);g.fill();g.strokeStyle='#120d14';g.lineWidth=2.5;g.stroke();
    g.fillStyle='#0c0a10';g.beginPath();g.ellipse(0,-1,9.5,9.5,0,0,7);g.fill();g.globalAlpha=.55;g.strokeStyle=E[1];g.lineWidth=3;g.globalAlpha=.6;g.fillStyle='#fff';g.beginPath();g.ellipse(0,12,10,4.6,0,0,7);g.fill();g.globalAlpha=1;
    g.fillStyle='#fff';g.beginPath();g.ellipse(-8,-8,7.2,6.4,.3,0,7);g.fill();g.beginPath();g.arc(9,7,3.4,0,7);g.fill();g.restore();
    g.strokeStyle='rgba(70,50,90,.24)';g.lineWidth=9;g.stroke(new Path2D(up));g.restore();}
   if(o<.35){g.strokeStyle=dark;g.lineWidth=4.5*(1-o);g.stroke(new Path2D(up));}
   g.fillStyle=dark;g.fill(new Path2D(`M-41 ${u(11,-41)} C-28 ${u(-17,-28)} 6 ${u(-32,6)-2} 46 ${u(-11,46)-1} L51 ${u(-12,46)} C50 ${u(-7,46)+1} 48 ${u(-3,48)+2} 43 ${u(-3,43)+2} C8 ${u(-26,8)+1} -24 ${u(-13,-24)+2} -38 ${u(10,-38)+1}Z`));
   g.strokeStyle='rgba(120,66,54,.75)';g.lineWidth=2.2;if(o>.2)g.stroke(new Path2D(`M-28 ${u(-21,-28)} C-8 ${u(-36,-8)-3} 20 ${u(-36,20)-3} 44 ${u(-21,44)-3}`));
   g.strokeStyle='rgba(80,44,44,.7)';g.lineWidth=2;g.stroke(new Path2D(`M42 ${u(-4,42)+2} C36 ${lo-1} 20 ${lo+4} 2 ${lo+4}`));
   {g.fillStyle=`rgba(244,120,112,${.17+.16*st.blush})`;g.beginPath();g.ellipse(19,33,25,8.5,0,0,7);g.fill();}
   g.restore();}
  // 鼻
  g.strokeStyle='#b06c58';g.lineWidth=2.6;g.stroke(new Path2D('M495 572 C499 577 503 576 506 571'));g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.ellipse(499,560,2.4,5,0,0,7);g.fill();
  this.mouth(g,st);}
 mouth(g,st){const o=Math.max(0,Math.min(1,st.open)),w=31+st.wide*9-st.round*14+o*2,c=(st.smile-st.sad*.8)*9*(1-o*.4),h=o*34*(1+st.round*.1);g.save();g.translate(500,613+o);
  if(h>2.2){const t=-2-h*.14,p=new Path2D(`M${-w} ${-c} C${-w*.55} ${t-2} ${-w*.2} ${t-3} 0 ${t} C${w*.2} ${t-3} ${w*.55} ${t-2} ${w} ${-c} C${w*.82} ${h*.75} ${w*.42} ${h} 0 ${h} C${-w*.42} ${h} ${-w*.82} ${h*.75} ${-w} ${-c}Z`);
   g.fillStyle='#5d1f25';g.fill(p);g.save();g.clip(p);g.fillStyle='#cf6a69';g.beginPath();g.ellipse(0,h*1.02,w*.66,h*.42,0,0,7);g.fill();g.fillStyle='#fdfaf7';g.fillRect(-w*.86,-20,w*1.72,20+Math.min(6,h*.24)-st.round*3);g.restore();
   g.strokeStyle='#7a3530';g.lineWidth=2.8;g.stroke(p);}
  else{g.strokeStyle='#7a3530';g.lineWidth=3.2;g.stroke(new Path2D(`M${-w} ${-c} C${-w*.5} ${c*.5+1} ${-w*.2} ${c*.35} 0 ${c*.5+1} C${w*.2} ${c*.35} ${w*.5} ${c*.5+1} ${w} ${-c}`));}
  g.fillStyle='rgba(226,120,112,.22)';g.fill(new Path2D(`M${-w*.6} ${h+2} C${-w*.3} ${h+13} ${w*.3} ${h+13} ${w*.6} ${h+2}Z`));g.strokeStyle='rgba(176,92,80,.3)';g.lineWidth=2.6;g.stroke(new Path2D(`M${-w*.38} ${h+15} C${-w*.1} ${h+19} ${w*.1} ${h+19} ${w*.38} ${h+15}`));g.restore();}
 body(g,st){const b=st.breath*4,sk='#f3cdb3';g.save();g.translate(500+st.yaw*-3,800-b-88);g.scale(.8,1.1);g.translate(-500,-800);
  // 首
  const N=new Path2D('M424 600 C428 700 428 760 410 806 C372 840 400 1060 500 1060 C600 1060 628 840 590 806 C572 760 572 700 576 600Z');g.fillStyle=sk;g.fill(N);g.strokeStyle=sk;g.lineWidth=3;g.stroke(N);g.save();g.clip(N);g.fillStyle='rgba(178,98,84,.48)';g.fill(new Path2D('M400 600 L600 600 L600 800 C570 824 520 806 480 784 C450 766 425 750 400 742Z'));g.restore();
  g.strokeStyle='#8a5140';g.lineWidth=2.6;g.stroke(new Path2D('M424 600 C428 700 428 760 410 806 M576 600 C572 700 572 760 590 806'));g.strokeStyle='rgba(150,84,70,.5)';g.stroke(new Path2D('M452 868 C466 872 480 878 488 888 M548 868 C534 872 520 878 512 888'));g.strokeStyle='rgba(150,84,70,.45)';g.stroke(new Path2D('M494 786 C500 794 508 794 512 786'));
  this[this.wear](g);g.restore();}
 cloth(g,d,a,b,l){const p=new Path2D(d),q=g.createLinearGradient(200,780,800,1200);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fill(p);if(l){g.strokeStyle=l;g.lineWidth=3;g.stroke(p);}return p;}
 haori(g){const c=(...a)=>this.cloth(g,...a);
  c('M392 800 C330 836 200 862 142 920 C96 980 84 1100 76 1210 L924 1210 C916 1100 904 980 858 920 C800 862 670 836 608 800 L500 1010Z','#3d4f63','#2b3a4b','#18222e');
  // 襟の内側(長襦袢)。向かって右の身頃が上になる右前
  c('M398 790 C420 880 470 960 540 1030 L500 1080 C430 1000 380 900 380 806Z','#fbf7ef','#e5ddd0','#a59a8c');
  c('M602 790 C580 880 530 960 440 1060 L480 1100 C560 1010 616 900 620 806Z','#fffdf7','#eae2d5','#a59a8c');
  // 長着
  c('M382 800 C384 900 440 1010 520 1090 L470 1210 L330 1210 C330 1060 340 900 352 818Z','#6b7f92','#53677b','#22303e');
  c('M618 800 C612 910 550 1010 430 1120 L400 1210 L680 1210 C676 1060 662 900 648 818Z','#74899c','#586c80','#22303e');
  g.strokeStyle='rgba(20,32,44,.5)';g.lineWidth=2.5;g.stroke(new Path2D('M642 850 C626 950 560 1050 446 1150'));
  // 羽織
  c('M366 806 C330 830 210 862 142 920 C96 980 84 1100 76 1210 L372 1210 C368 1060 352 920 352 830Z','#26344a','#141c2b','#0b111b');
  c('M634 806 C670 830 790 862 858 920 C904 980 916 1100 924 1210 L628 1210 C632 1060 648 920 648 830Z','#26344a','#141c2b','#0b111b');
  c('M376 796 C352 806 344 822 346 850 C352 980 368 1080 372 1210 L418 1210 C414 1060 384 920 376 796Z','#33445e','#1d283b','#0b111b');
  c('M624 796 C648 806 656 822 654 850 C648 980 632 1080 628 1210 L582 1210 C586 1060 616 920 624 796Z','#33445e','#1d283b','#0b111b');
  g.strokeStyle='rgba(5,9,16,.55)';g.lineWidth=3;g.stroke(new Path2D('M190 1000 C210 1070 214 1140 208 1210 M810 1000 C790 1070 786 1140 792 1210 M262 880 C290 900 306 930 312 960 M738 880 C710 900 694 930 688 960'));
  g.strokeStyle='#d8c6a0';g.lineWidth=8;g.stroke(new Path2D('M408 1138 C450 1170 550 1170 592 1138'));g.fillStyle='#e9dab8';g.beginPath();g.ellipse(500,1163,13,11,0,0,7);g.fill();}
 suit(g){const c=(...a)=>this.cloth(g,...a);
  c('M392 800 C330 838 200 866 142 924 C96 984 84 1100 76 1210 L924 1210 C916 1100 904 984 858 924 C800 866 670 838 608 800 L500 1010Z','#33405c','#1b2236','#0d1220');
  c('M400 800 L500 900 L600 800 L640 1210 L360 1210Z','#ffffff','#dfe5ee');
  c('M484 890 L516 890 L526 926 L538 1210 L462 1210 L474 926Z','#8d2b3c','#5c1725','#3d0d18');c('M476 882 L524 882 L516 930 L484 930Z','#a5374a','#7a2231','#3d0d18');
  c('M402 776 C392 800 390 816 394 834 L452 930 L500 886 C456 856 424 820 402 776Z','#ffffff','#e6ebf2','#8d97a8');c('M598 776 C608 800 610 816 606 834 L548 930 L500 886 C544 856 576 820 598 776Z','#ffffff','#e6ebf2','#8d97a8');
  c('M386 806 C340 832 210 866 142 924 C96 984 84 1100 76 1210 L470 1210 C440 1080 400 940 386 806Z','#3a4868','#1d2439','#0d1220');c('M614 806 C660 832 790 866 858 924 C904 984 916 1100 924 1210 L530 1210 C560 1080 600 940 614 806Z','#3a4868','#1d2439','#0d1220');
  c('M388 800 C364 812 346 840 340 872 L312 960 L352 972 L334 1000 C380 1080 430 1150 468 1210 C440 1060 402 930 388 800Z','#46567a','#262f4a','#0d1220');c('M612 800 C636 812 654 840 660 872 L688 960 L648 972 L666 1000 C620 1080 570 1150 532 1210 C560 1060 598 930 612 800Z','#46567a','#262f4a','#0d1220');
  c('M712 1076 L796 1064 L800 1078 L716 1092Z','#f5f7fb','#dfe5ee','#0d1220');
  g.strokeStyle='rgba(6,9,18,.5)';g.lineWidth=3;g.stroke(new Path2D('M190 1010 C212 1080 214 1140 208 1210 M810 1010 C788 1080 786 1140 792 1210'));}
}
