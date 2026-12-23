/* =====================================================================
   エンディング：顔つきの変化でたどる生涯（HERO.ending）
   頭部を距離関数で立体造形し、レイマーチングで描く。骨格・肉付き・ひげ・しわなどの
   数値を年齢ごとに持ち、間を連続補間するので、同じ人物のまま年を取っていく
===================================================================== */
const END={on:false,T:0,gl:null,scale:1,slow:0};
// 顔の数値の並び（シェーダの K[] と対応）
const FP=['jaw','chin','fat','bone','ridge','sock','ny','nh','nw','er','eo','ey','bt','bk','my','mw','lip','mc','mou','goa','wr','sak','kl','km','gr','dirt','blood','scar','bang','nk','stub','sh','zen'];
const FACE_KEYS=HERO.ending.keys.map(k=>({zen:0,...k})), END_N=FACE_KEYS.length-1, BURN=HERO.ending.finale==='burn';
const END_SEG=3.6, END_H=END_SEG*END_N, END_CLOSE=END_H+6, END_BURN=END_CLOSE+1.8, END_FIN=END_BURN+8.5;
const FACE_FS=`#version 300 es
precision highp float;
//PRE
out vec4 O; uniform vec2 R; uniform sampler2D pre; uniform float T,K[33],arm,fire,rain,camp,shut,burn,night,fadeIn,yaw; uniform vec3 skin,c1,c2,b1,b2,keyC;
#define jaw K[0]
#define chin K[1]
#define fat K[2]
#define bone K[3]
#define ridge K[4]
#define sock K[5]
#define ny K[6]
#define nh K[7]
#define nw K[8]
#define er K[9]
#define eo K[10]
#define ey K[11]
#define bt K[12]
#define bk K[13]
#define my K[14]
#define mw K[15]
#define lip K[16]
#define mc K[17]
#define mou K[18]
#define goa K[19]
#define wr K[20]
#define sak K[21]
#define kl K[22]
#define km K[23]
#define gr K[24]
#define dirt K[25]
#define blood K[26]
#define scar K[27]
#define bang K[28]
#define nk K[29]
#define stub K[30]
#define sh K[31]
#define zen K[32]
float h1(float n){return fract(sin(n*91.345)*47453.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,1e-4);}
float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r1,r2,h);}
float sg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
vec3 eyeC(){return vec3(.258,ey,.482);}
float eyeR(){return .138*er;}
// まぶたの開き口（負＝開いている）。目頭が低く、目尻がわずかに上がる
float lidf(vec3 q){vec2 e=(q.xy-eyeC().xy)/eyeR();float x=e.x;float o=eo*(1.-shut);float w=1.-x*x*.98;
 float tp=ss(.0,.45,w);float up=(.06*tp+.42*o*pow(max(w,0.),.80))+x*.21-.10*(1.-o*.4)*shut*3.;float lo=-.05*tp-.17*pow(max(w,0.),.8)+x*.21;up=mix(up,lo-.02,shut);
 return max(max(e.y-up,lo-e.y),abs(x)-.98)*eyeR();}
float hairMask(vec3 q){float w=(n2(q.yz*vec2(60.,22.))-.5)*.035+(n2(q.xy*vec2(9.,14.))-.5)*.02;
 float side=.40+.10*ss(.2,.6,q.y)-q.z-.55*max(0.,.12-q.y)+w; side=min(side,q.y+.30+w);
 float pate=min(mix(.0,.40,sak)-q.x+w,q.z+.30);
 float full=min(side+ .10*ss(.35,.8,q.y),-pate);
 float fringe=max(min(side,1.),q.y-.36+w*.5);
 return mix(full,fringe,ss(.3,.7,bang))-1.6*zen;}   // zen=1 で剃髪
int M;
float lift(){return .20+(chin+.88)*.75;}   // 肩の高さ（幼いほど首が短い）
float skinD(vec3 q){
 float f=-chin/.88, b=ss(.0,1.,bone);
 vec3 q0=q;q.x*=1.+(.30-.16*fat)*ss(-.12*f,chin,q.y)*ss(-1.05,-.85,q.y);   // 顎へ向けて細く
 float d=ell(q-vec3(0,.29,-.13),vec3(.675,.645,.83));
 d=smin(d,ell(q-vec3(0,-.20*f,.10),vec3(jaw,.68*f,.575)),.16);
 d=smin(d,length(q-vec3(jaw*.86,chin*.60,.0))-.100,.25);                                   // えら
 d=smin(d,ell(q-vec3(0,chin+.105+.03*fat,.500-.075*fat),vec3(.150+.05*fat,.110,.145)),.12+.12*fat);                  // 顎先
 if(fat>.01)d=smin(d,ell(q-vec3(.235,-.27*f,.37),vec3(.255,.235,.235)*fat),.24);
 d=smin(d,ell(q-vec3(.365,-.070,.375),vec3(.150,.080,.145)*(.72+.26*bone)),.15);            // 頬骨
 d=smax(d,-ell(q-vec3(.47,-.40*f,.52),vec3(.16,.22,.12)*(.2+.95*b)),.18);                   // こけた頬
 if(q.z>.16){
 d=smin(d,cap(q,vec3(.07,.205,.625),vec3(.40,.235,.455),.062,.060)-.028*ridge+.02,.075);    // 眉骨
 d=smax(d,-ell(q-vec3(.235,ey+.02,.735),vec3(.160,.090,.120)*(.70+.22*sock)),.12);          // 眼窩
 d=smin(d,ell(q-vec3(0,my-.01,.455),vec3(.235,.165,.195)),.10);                             // 口もと
 d=smin(d,cap(q,vec3(0,ey+.085,.600),vec3(0,ny+.02,.625+nh*.92),.050,.058),.070);               // 鼻筋
 d=smin(d,ell(q-vec3(0,ny,.625+nh),vec3(.058,.050,.055)*(.28+nw*10.8)),.040);
 d=smin(d,ell(q-vec3(nw*.90,ny-.010,.625+nh*.40),vec3(.040,.043,.085)*(.36+nw*8.0)),.055);
 d=smax(d,-ell(q-vec3(nw*.56,ny-.058,.625+nh*.62),vec3(.022,.020,.042)),.018);              // 鼻孔
 float lz=.648+.010*fat;
 d=smin(d,cap(q,vec3(.018,my+.024*lip+.004,lz),vec3(mw,my+mc,lz-.085),.022*lip+.007,.006),.028);
 d=smin(d,cap(q,vec3(0,my-.034*lip-.004,lz-.004),vec3(mw*.72,my+mc-.012,lz-.055),.028*lip+.008,.008),.030);
 d=smax(d,-cap(q,vec3(0,my-.001,lz+.034),vec3(mw+.012,my+mc*1.3,lz-.055),.0075,.0065),.014); // 口の線
 d=smax(d,-ell(q-vec3(0,my-.098*(.6+.4*f),lz+.012),vec3(.13,.024,.040)),.05);
 float L=lidf(q);vec3 E=eyeC();
 d=smin(d,length(q-E)-eyeR()-.020,.040);
 d=smax(d,-max(L,.36-q.z),.012);
 }
 if(q.x>.45){vec3 e=q-vec3(.690,.015,-.06);e.xz=mat2(.90,.43,-.43,.90)*e.xz;float ear=ell(e,vec3(.045,.185,.110));ear=smax(ear,-ell(e-vec3(.045,.015,.015),vec3(.040,.125,.066)),.03);d=smin(d,ear,.035);}
 q=q0;d=smin(d,cap(q,vec3(0,-.50,-.20),vec3(0,-1.6,-.26),nk*.96,nk*1.12),.055);
 if(nk>.29)d=smin(d,cap(q,vec3(.36,-.48,-.16),vec3(.07,-1.16,.08),.040,.045),.10);           // 首すじ
 return d;}
float wrinkle(vec3 q){if(q.z<.15)return 0.;float a=0.;vec2 u=q.xy;
 a+=1.2*exp(-pow(sg(u,vec2(nw+.050,ny+.035),vec2(mw+.075,my+.02))/.019,2.));a+=.8*exp(-pow(sg(u,vec2(mw+.030,my-.01),vec2(mw+.045,my-.11))/.015,2.));
 a+=1.1*exp(-pow((u.x-.052-.10*(u.y-.2))/.011,2.))*ss(.08,.15,u.y)*ss(.34,.24,u.y);
 a+=.7*exp(-pow(sg(u,vec2(.15,ey-.098),vec2(.33,ey-.120))/.014,2.));a+=.45*exp(-pow(sg(u,vec2(.17,ey-.135),vec2(.36,ey-.165))/.016,2.));
 for(int i=0;i<3;i++){float y=.43+float(i)*.095+.02*sin(u.x*9.+float(i)*2.)-.05*u.x;a+=.55*exp(-pow((u.y-y)/.012,2.))*ss(.42,.18,u.x);
  a+=.55*exp(-pow(sg(u,vec2(.425,ey+.005),vec2(.53,ey+.06-float(i)*.065))/.008,2.));}
 return a*wr;}
float clothB(vec3 p){vec3 q=vec3(abs(p.x),p.yz);float d=ell(q-vec3(0,-2.12,-.22),vec3(1.42*sh,.86,.66));
 d=smin(d,length(q-vec3(1.02*sh,-1.86,-.2))-.36,.35);
 d=smin(d,cap(q,vec3(.10,-1.02,-.36),vec3(.62*sh,-1.42,-.22),.24,.22),.25);return d;}
float clothD(vec3 p){vec3 q=vec3(abs(p.x),p.yz);float d=clothB(p);
 float fold=sin(p.x*13.+p.y*7.+3.*n2(p.xy*3.))*.012*(1.-arm);
 if(arm>.05){float x=q.x-.62*sh;float st=fract((q.y+.18*q.x)*6.5);d-=arm*ss(0.,.10,x)*(.045*st+.02);}
 float v=(p.y+1.62);float open=max(q.x-(v*.62),-(p.z-.02));
 d=smax(d-fold,-max(open,-v),.02);
 return d;}
float collarD(vec3 p){float b=clothB(p),d=1e3;if(p.z<-.35)return d;for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec2 q=p.xy;float l=min(sg(q,vec2(s*.40,-.86),vec2(s*.25,-1.20)),sg(q,vec2(s*.25,-1.20),vec2(-s*.16,-1.95)));d=min(d,smax(smax(b-(i==0?.030:.058),l-.088,.022),-b-.05,.01));}return d*.8;}
float knotD(vec3 p){vec3 q=p-vec3(0,1.00,-.24);float h=clamp(q.y/max(kl,.05),0.,1.);float a=atan(q.x,q.z);
 float r=mix(.062,.055+.20*km,h*h)+km*.030*h*(n2(vec2(a*7.,1.))-.3);q.z+=.10*h*(1.-km)-.12*h*h*(1.-km);
 float top=kl*(.82+.30*n2(vec2(a*6.,q.x*30.))*km);
 float d=max(length(q.xz)-r,max(q.y-top,-.12-q.y));d+=(n2(vec2(a*22.,h*3.))-.5)*.016;
 return min(d*.65,max(length(q.xz)-.078,abs(q.y-.035)-.030));}
float map(vec3 p){vec3 q=vec3(abs(p.x),p.yz);
 float d=skinD(q);M=0;
 float e=length(q-eyeC())-eyeR();if(e<d){d=e;M=1;}
 float hb=ell(q-vec3(0,.29,-.13),vec3(.675,.645,.83));
 if(hb<d+.12+bang*.6){float hm=hairMask(q);float str=n2(vec2(atan(q.x,q.y-.2)*34.,q.z*4.));
 float hd=hb-mix(-.012,.022+.010*str,ss(-.02,.20,hm))+.35*ss(-.015,-.10,hm);
 if(bang>.02){float lk=ell(q-vec3(.625,.02,-.02),vec3(.105,.50,.40)*bang);lk+=(n2(vec2(q.z*40.,q.y*2.))-.5)*.02;hd=smin(hd,lk,.08);
  float fr=max(ell(q-vec3(0,.29,-.09),vec3(.72,.68,.87)),.30+.03*n2(vec2(q.x*30.,2.))-q.y);hd=min(hd,mix(.3,fr,ss(.35,.75,bang)));}
 if(hd<d){d=hd;M=2;}}
 if(p.y>.8){float k=knotD(p)+.5*zen;if(k<d){d=k;M=3;}}
 if(p.y<-.45){vec3 pc=p-vec3(0,lift(),0);float c=clothD(pc);if(c<d){d=c;M=4;}c=collarD(pc);if(c<d){d=c;M=5;}}
 return d;}
vec3 nrm(vec3 p,float e){vec3 n=vec3(0);for(int i=min(0,int(T));i<4;i++){vec3 s=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.);vec3 q=p+s*e;float d=map(q);q.x=abs(q.x);d+=.0065*wrinkle(q);n+=s*d;}return normalize(n);}
float shadow(vec3 o,vec3 l){float r=1.,t=.03;for(int i=min(0,int(T));i<15;i++){float d=map(o+l*t);r=min(r,11.*d/t);t+=clamp(d*1.1,.032,.24);if(r<.01||t>1.9)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float ggx(vec3 n,vec3 v,vec3 l,float a,float f0){vec3 h=normalize(v+l);float nh2=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.05);a*=a;float d=nh2*nh2*(a*a-1.)+1.;d=a*a/(3.14159*d*d);float k=a*.5;float g=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);return d*g*nl*(f0+(1.-f0)*pow(1.-max(dot(v,h),0.),5.));}
// 毛の筋：向き a に沿って細長い雑音
float hairs(vec2 u,vec2 dir,float f){vec2 t=normalize(dir),b=vec2(-t.y,t.x);return ss(.38,.75,n2(vec2(dot(u,b)*f,dot(u,t)*f*.10)));}
vec3 bgc(vec2 u,out float fl){
 vec2 w=u*vec2(1.3,1.)+vec2(T*.035,-T*.05);float s=fb(w*1.7+fb(w*2.2+T*.03)*1.4);
 float glow=exp(-pow(length((u-vec2(.12,-.12))*vec2(.85,.75)),2.)*1.4);
 vec3 c=mix(b2,b1,ss(.30,.80,s)*(.12+.80*glow));
 // 遠景：林立する槍と旗指物の影
 float haze=ss(-.75,.35,u.y);float sil=0.;for(int L=0;L<2;L++){float z=L==0?9.:5.5;vec2 q=vec2(u.x*z+float(L)*3.7+T*.05*float(L+1),u.y);float id=floor(q.x);float x=fract(q.x)-.5+(h1(id+float(L)*17.)-.5)*.5;float tp=-.05+.42*h1(id*1.7+float(L)*9.)-(L==0?.0:.12)+.012*sin(T*1.6+id);
  float lean=(h1(id+5.)-.5)*.35*(q.y+.5);x-=lean;float pole=ss(.045,.015,abs(x))*step(q.y,tp);float fw=step(.45,h1(id*3.1));float wave=.03*sin(q.y*22.+T*4.+id);float flag=fw*step(0.,x+wave*.5)*step(x+wave,.34)*step(tp-.30,q.y)*step(q.y,tp-.01);sil=max(sil,max(pole,flag)*(L==0?.45:.80));}
 c*=1.-sil*camp*(1.-.35*haze);
 // 燃える炎
 vec2 f=vec2(u.x*2.1,u.y*1.1+.62);float n=fb(vec2(f.x*1.5,f.y*1.5-T*1.15)+.7*fb(vec2(f.x*3.,f.y*2.-T*1.9)));fl=clamp(n*2.1-f.y*1.15-.30,0.,1.)*clamp(fire*1.15,0.,1.3);
 c+=(vec3(1.7,.42,.07)*pow(fl,1.4)+vec3(1.1,.60,.15)*pow(fl,4.))*.95;
 return c;}
void cam(vec2 u,out vec3 ro,out vec3 rd){float cy=cos(yaw),sy=sin(yaw);ro=vec3(sy*6.2,.06,cy*6.2);vec3 ta=vec3(0,-.17,.0);
 vec3 fw=normalize(ta-ro),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw);vec2 uu=u-vec2(0,.085);rd=normalize(fw*1.80+rt*uu.x+up*uu.y);}
#ifdef PRE
// 下描き：8画素ごとに、面へ届く手前までの距離だけを求める
void main(){float mr=min(R.y,R.x*1.28);vec2 u=(floor(gl_FragCoord.xy)*8.+4.-.5*R)/mr;vec3 ro,rd;cam(u,ro,rd);float cr=6.4/mr/1.8,t=4.4;
 for(int i=0;i<70;i++){float d=map(ro+rd*t);if(d<cr*t+.004)break;t+=max(d-cr*t,.004)*.82;if(t>8.4)break;}
 float v=clamp((t-4.3)/4.2,0.,1.)*255.;O=vec4(floor(v)/255.,fract(v),0,1);}
#else
void main(){
 vec2 u=(gl_FragCoord.xy-.5*R)/min(R.y,R.x*1.28);
 float fl;vec3 col=bgc(u,fl);float alpha=0.;
 vec3 ro,rd;cam(u,ro,rd);
 vec2 pv=texelFetch(pre,ivec2(gl_FragCoord.xy)/8,0).xy;float t=4.3+4.2*(pv.x+pv.y/255.);bool hit=false;
 if(t<8.35){for(int i=min(0,int(T));i<40;i++){float d=map(ro+rd*t);if(d<.0004*t){hit=true;break;}t+=d*.85;if(t>8.4)break;}}
 float flick=.82+.13*sin(T*9.1)+.08*sin(T*15.7+1.)+.05*sin(T*27.);
 if(hit){vec3 p=ro+rd*t,n=nrm(p,.0035);map(p);int m=M;vec3 v=-rd,q=vec3(abs(p.x),p.yz);vec2 f=q.xy;
  vec3 l1=normalize(vec3(-.80,.66,.42)),l2=normalize(vec3(.90,-.34,.02)),l3=normalize(vec3(.72,.36,-.72));
  float ao=1.;{float s=0.,w=1.;for(int i=1;i<5;i++){float h=.035*float(i*i)*.55;s+=(h-map(p+n*h))*w;w*=.62;}ao=clamp(1.-1.5*s,.20,1.);}
  float sd=mix(.07,1.,dot(n,l1)<-.2?0.:shadow(p+n*.016,l1));
  vec3 alb=skin;float rough=.50,f0=.035,sssK=1.,spK=1.;float front=ss(.05,.30,p.z);
  vec3 hairCol=mix(vec3(.013,.010,.009),vec3(.30,.29,.28),gr*.55*ss(.35,.75,n2(vec2(atan(q.x,q.y)*60.,q.z*3.))));
  if(m==0){
   // 皮膚のきめ
   vec3 g;float e=.0035;float fr=mix(48.,66.,wr);float a0=n3(p*fr)+.6*n3(p*fr*2.3);g=vec3(n3((p+vec3(e,0,0))*fr)+.6*n3((p+vec3(e,0,0))*fr*2.3),n3((p+vec3(0,e,0))*fr)+.6*n3((p+vec3(0,e,0))*fr*2.3),n3((p+vec3(0,0,e))*fr)+.6*n3((p+vec3(0,0,e))*fr*2.3))-a0;
   n=normalize(n-g*(.16+.42*min(wr+dirt*.45+stub*.25,1.2)));
   float mot=fb(p.xy*5.+p.z*3.),fine=n3(p*24.);
   alb*=mix(.74,1.20,mot);alb*=.84+.32*fine;alb*=1.-.22*ss(.72,.88,n3(p*31.+4.))*min(wr+.15,1.)*ss(.55,.30,p.y);alb=mix(alb,alb*vec3(1.05,.80,.74),ss(.45,.75,fb(p.xy*7.+40.))*.5);
   alb=mix(alb,alb*vec3(1.12,.76,.70),front*(.55*exp(-pow(length((f-vec2(.33,-.17))/vec2(.17,.13)),2.))+.45*exp(-pow(length((f-vec2(0,ny))/vec2(.09,.08)),2.))));   // 血色
   alb*=1.-.38*(.3+.7*wr)*front*exp(-pow(length((f-vec2(.25,ey-.075))/vec2(.15,.055)),2.));                                       // 隈
   alb*=1.-.10*wrinkle(q);
   // 唇
   float lm=front*ss(.020,-.004,max(sg(f,vec2(0,my-.008),vec2(mw*.95,my+mc))-.040*lip*(1.-pow(f.x/(mw+.03),2.)*.75)-.004,-1.));alb=mix(alb,vec3(.44,.19,.15)*mix(1.,.72,wr),lm*.62);rough=mix(rough,.36,lm);
   alb*=1.-.75*front*ss(.016,.003,abs(f.y-my-mc*1.2*pow(f.x/mw,2.)))*ss(mw+.022,mw-.02,f.x);
   // 月代の剃り跡・無精ひげ
   float pate=ss(.50,.66,q.y)*sak*(1.-ss(.3,.7,bang));alb=mix(alb,alb*vec3(.70,.74,.80),pate*.55);
   if(zen>.01){float sc=ss(-.02,.07,min(.40+.10*ss(.2,.6,q.y)-q.z-.55*max(0.,.12-q.y),q.y+.30));alb=mix(alb,alb*vec3(.66,.70,.76),zen*sc*(.35+.35*ss(.45,.8,n3(p*130.))));}   // 剃り跡
   float dots=ss(.52,.80,n3(vec3(p.xy*150.,p.z*150.)));
   float bz=front*ss(.10,-.06,length((f-vec2(0,-.66))/vec2(1.25,.85))-.36)*ss(-.24,-.40,f.y);alb=mix(alb,alb*.50,stub*bz*(.35+.65*dots)*.85);
   // 眉
   vec2 b0=vec2(.085,ey+.112-bt*.42),bm=vec2(.30,ey+.150+bt*.38),b3=vec2(.445,ey+.122+bt*.55);
   float bx=clamp((f.x-.085)/.36,0.,1.);float bd=min(sg(f,b0,bm),sg(f,bm,b3));float bw=(.038*bk+.006)*mix(1.05,.35,bx*bx);float br=ss(bw+.014,bw-.014,bd)*front;
   float bh=hairs(f+vec2(0,.0),vec2(1.,.75-1.1*bx),190.);alb=mix(alb,hairCol*1.2,br*clamp(.62*bk+.60*bh,0.,.98));
   // 口ひげ・あごひげ
   if(mou>.01){float x=f.x/(mw*1.28);float yc=my+.060-.018*x-.070*x*x*mou;float th=.032*(1.-x*x*.70);float mm=ss(.014,-.006,abs(f.y-yc)-th)*ss(1.05,.86,x)*ss(.010,.030,f.x)*front;alb=mix(alb,hairCol*.7,mm*clamp(mou*(.84+.4*hairs(f,vec2(1.,-.62-.5*x),170.)),0.,.96));}
   if(goa>.01){float gy=f.y-(my-.115);float g1=ss(.012,-.008,f.x-.030)*ss(.02,.0,gy)*ss(-.075,-.055,gy);float gw=.105*ss(chin-.02,chin+.05,f.y)*ss(chin+.24,chin+.13,f.y);float g2=ss(.045,-.030,f.x-gw+.03*(n2(f*70.)-.5))*ss(chin+.26,chin+.15,f.y);float gm=max(g1*.8,g2)*front;alb=mix(alb,hairCol*.7,gm*clamp(goa*(.84+.4*hairs(f,vec2(-.10,-1.),165.)),0.,.96));}
   
   // 刀傷
   {float d=sg(p.xy,vec2(.265,-.075),vec2(.415,-.285));float s=scar*front;alb=mix(alb,vec3(.55,.28,.24),s*.75*exp(-pow(d/.010,2.)));alb*=1.-.45*s*exp(-pow((d-.013)/.006,2.));}
   // 煤と泥、返り血
   float so=ss(.50,.78,fb(p.xy*vec2(3.2,4.4)+11.)+.12*ss(.1,.5,q.x));alb=mix(alb,vec3(.045,.036,.030),so*dirt*.72);rough=mix(rough,.8,so*dirt*.6);
   float bl=0.;for(int i=0;i<16;i++){float a=h1(float(i)*1.3+2.),b=h1(float(i)*2.7+5.);vec2 c=vec2(mix(-.52,.12,a*a),mix(-.62,.60,b));vec2 d=p.xy-c;d=mat2(.83,.55,-.55,.83)*d;float r=.006+.030*pow(h1(float(i)*4.1),4.);bl=max(bl,ss(r*1.15,r*.8,length(d*vec2(1.,.55))+.006*n2(p.xy*70.)));float dr=step(.55,h1(float(i)*7.7))*ss(r*.42,r*.2,abs(p.x-c.x+.004*sin(p.y*30.)))*step(p.y,c.y)*step(c.y-.22*h1(float(i)*6.),p.y);bl=max(bl,dr);}
   bl*=step(.02,blood)*ss(0.,.35,blood)*front;alb=mix(alb,vec3(.16,.006,.004),bl*.92);rough=mix(rough,.22,bl);
   if(rain>.01)rough=mix(rough,.24,rain*.65);
   // まぶたの縁
   float L=lidf(q);if(q.z>.40&&abs(q.x-eyeC().x)<.17){alb*=1.-.82*ss(.016,.002,L)*step(ey-.02+(q.x-.258)*.21,q.y);alb=mix(alb,alb*vec3(.95,.62,.56),.6*ss(.022,.004,L)*step(q.y,ey-.01));alb*=1.-.50*exp(-pow((L-.030)/.0055,2.))*step(ey+.005,q.y);}
  }else if(m==1){vec3 c=eyeC();vec3 d=normalize(q-c);float sx=sign(p.x);vec3 g=normalize(vec3(sin(yaw)*.9*sx-.035,.0+.015*sin(T*.4),1.));float a=acos(clamp(dot(d,g),-1.,1.));
   float ir=.430;vec3 sc=vec3(.66,.61,.55)*mix(vec3(1),vec3(1.02,.72,.64),ss(.45,1.1,a)*.75);float vein=ss(.62,.75,n2(d.xy*vec2(9.,34.)+n2(d.xy*20.)*2.));sc=mix(sc,vec3(.42,.10,.08),vein*.35*min(wr+dirt*.4,1.));
   float an=atan(d.y-g.y,d.x-g.x);vec3 ic=mix(vec3(.030,.013,.007),vec3(.095,.042,.018),n2(vec2(an*9.,a*10.))*ss(.15,.42,a));ic*=ss(ir+.02,ir-.10,a)*.8+.2;
   alb=mix(ic,sc,ss(ir-.03,ir+.035,a));alb*=ss(.15,.21,a);float L=lidf(q);alb*=mix(.22,1.,ss(.0,-.045,max(q.y-ey-(q.x-.258)*.21-eyeR()*(.06+.42*eo*(1.-shut)),L)));rough=.10;f0=.05;sssK=.35;n=d;n.x*=sx;}
  else if(m==2||m==3){float ang=m==3?atan(p.x,p.z+.24)*26.:atan(q.x,q.y-.15)*70.;float st=n2(vec2(ang,q.z*5.+q.y*2.))*.6+.4*n2(vec2(ang*2.7,q.z*4.));alb=hairCol*(.6+.8*st);rough=.52;f0=.045;sssK=0.;spK=.15+1.0*st*st;n=normalize(n+.35*(st-.5)*vec3(n.z,0,-n.x));
   if(m==3&&abs(p.y-1.035)<.032&&length(p.xz-vec2(0,-.24))<.085){alb=mix(vec3(.55,.50,.42),vec3(.42,.03,.02),ss(.6,1.,km)*step(gr,.1));spK=.3;}}
  else if(m==4){float wv=n2(p.xy*vec2(150.,40.))*.5+n2(p.xy*vec2(40.,150.))*.5;alb=c1*(.70+.6*wv);rough=.85;sssK=0.;spK=.35;
   float x=abs(p.x)-.62*sh;float row=(p.y+.18*abs(p.x))*6.5;float st=fract(row);float lace=ss(.22,.10,abs(fract(p.x*13.)-.5))*ss(.12,.2,st)*ss(.92,.8,st);vec3 ac=mix(vec3(.030,.028,.028),c2*.8,lace*ss(0.,.08,x));ac=mix(ac,vec3(.42,.28,.09),ss(.07,.03,st)*ss(0.,.08,x)*.8);alb=mix(alb,ac,arm*ss(-.02,.05,x)+arm*.7*(1.-ss(-.02,.05,x))*0.);rough=mix(rough,.34,arm*ss(0.,.05,x));spK=mix(spK,1.6,arm);
   alb=mix(alb,vec3(.04,.032,.028),ss(.45,.75,fb(p.xy*3.+4.))*dirt*.8);alb=mix(alb,vec3(.15,.006,.004),ss(.60,.68,fb(p.xy*4.5+20.))*ss(.3,.8,blood)*.9);}
  else{float wv=n2(p.xy*vec2(120.,120.));alb=c2*(.72+.4*wv);rough=.8;sssK=0.;spK=.3;alb=mix(alb,vec3(.05,.04,.035),ss(.45,.8,fb(p.xy*4.))*dirt*.7);alb=mix(alb,vec3(.16,.007,.004),ss(.58,.66,fb(p.xy*5.+9.))*ss(.3,.8,blood)*.9);}
  float nl=dot(n,l1);vec3 wrap=clamp((vec3(nl)+vec3(.34,.14,.08)*sssK)/(1.+vec3(.34,.14,.08)*sssK),0.,1.);vec3 sh3=mix(vec3(sd),pow(vec3(sd),vec3(.60,.95,1.)),sssK);
  vec3 lk=keyC*1.62;vec3 fc=vec3(1.05,.27,.05)*fire*flick;vec3 rimC=mix(vec3(.55,.68,.85),vec3(2.0,.65,.18),clamp(fire,0.,1.))*(.9+.4*rain);
  vec3 c=alb*(lk*wrap*sh3+fc*max(dot(n,l2)*.8+.2,0.)*ao*.62+rimC*max(dot(n,l3),0.)*ao*1.1+(b1*.15+vec3(.011,.013,.018))*(.5+.5*n.y)*ao);
  float ed=mix(ao,1.,.3);c+=spK*(lk*sd*(ggx(n,v,l1,rough,f0)*.85+ggx(n,v,l1,rough*.6,f0)*.22)+fc*.5*ggx(n,v,l2,rough,f0)*ao+rimC*1.1*ggx(n,v,l3,rough,f0)*ao)*ed;
  if(m==1){vec3 rr=reflect(rd,n);c+=(lk*.55*ss(.978,.990,dot(rr,normalize(vec3(-.42,.42,.80))))+fc*.6*ss(.96,.99,dot(rr,normalize(vec3(.5,-.28,.8)))))*(1.-shut)*ss(.0,-.02,lidf(q));}
  if(m!=1)c*=mix(.50,1.,ao);
  c*=mix(1.,.0,ss(-1.0,-2.2,p.y));
  // 燃え落ちる
  float bn=(p.y+2.)/3.4*.70+fb(p.xy*4.+3.)*.42;float th=burn*1.30;alpha=ss(th-.005,th+.012,bn);if(burn>0.){c=mix(c,vec3(.01),ss(th+.16,th+.03,bn)*.95);c+=vec3(4.2,1.05,.12)*ss(th+.040,th+.008,bn)*(.5+n2(p.xy*40.+T*3.));}
  col=mix(col,c,alpha);
 }
 col=mix(col,col*.10,night*(1.-alpha)*ss(-.42,.05,u.y));
 // 手前の炎・煙
 {float s=fb(vec2(u.x*1.6-T*.10,u.y*1.8-T*.16)+5.);float d=ss(.42,.85,s)*ss(.25,-.55,u.y);col=mix(col,b1*.55+b2,d*.55*(1.-night));}
 // 火の粉
 for(int L=0;L<4;L++){float z=5.+float(L)*3.2;vec2 q=u*z+vec2(sin(T*.6+float(L))*.6,-T*(1.1+.35*float(L)));vec2 id=floor(q);vec2 r=vec2(h2(id+float(L)*7.),h2(id+31.+float(L)*3.));vec2 d=fract(q)-.5-(r-.5)*.7-.10*vec2(sin(T*3.+r.x*20.),0);float on=step(1.-.30*clamp(fire*.8+.06,0.,1.),h2(id+77.));float tw=.5+.5*sin(T*9.+r.y*40.);col+=vec3(2.6,.85,.16)*on*tw*ss(.034,.0,length(d*vec2(1.,.7)))*.9;}
 // 雨
 if(rain>.01){for(int L=0;L<3;L++){float z=16.+float(L)*11.;vec2 q=u;q.x+=q.y*.13;q=vec2(q.x*z*2.,q.y*z*.11+T*(4.2-.6*float(L)));vec2 id=floor(q);q.y+=h1(id.x)*7.;id=floor(q);float s=step(.72,h2(id+float(L)*5.));vec2 d=fract(q)-.5;col+=vec3(.55,.62,.70)*s*ss(.16,.0,abs(d.x))*ss(.5,.05,abs(d.y))*.30*rain;}
  float li=pow(max(0.,sin(T*1.9)*sin(T*5.3+1.)),22.);col*=1.+li*1.6*rain;}
 col*=1.-.90*ss(-.40,-.74,u.y);
 col*=1.-.62*pow(length(u*vec2(.95,.85)),1.7);
 col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);
 float gy=dot(col,vec3(.3,.59,.11));col=mix(vec3(gy),col,.86);col=pow(clamp(col,0.,1.),vec3(1./2.1));
 col+=(h2(gl_FragCoord.xy+fract(T)*91.)-.5)*.035;
 O=vec4(col*fadeIn,1.);}
#endif`;
function faceAt(T){const u=clamp(T/END_SEG,0,END_N),i=Math.min(END_N-1,Math.floor(u)),k=sstep(0.40,1,u-i),A=FACE_KEYS[i],B=FACE_KEYS[i+1],P={k,txt:k<0.5?A:B};
  for(const q in A){if(typeof A[q]==='number')P[q]=lerp(A[q],B[q],k);else if(Array.isArray(A[q]))P[q]=mixc(A[q],B[q],k);}return P;}
// 専用の WebGL を先に用意（シェーダの準備は並行で進み、地図の操作を止めない）
function initEnding(){if(END.gl||END.fail)return;const g=$('#endCv').getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!g){END.fail=true;return;}END.gl=g;END.par=g.getExtension('KHR_parallel_shader_compile');
  const mk=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o;};
  END.vs=mk(g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}');
  const pr=src=>{const f=mk(g.FRAGMENT_SHADER,src),p=g.createProgram();g.attachShader(p,END.vs);g.attachShader(p,f);g.linkProgram(p);return {p,f,loc:{}};};
  END.main=pr(FACE_FS);END.pre=pr(FACE_FS.replace('//PRE','#define PRE'));}
function endReady(){const g=END.gl;if(!g)return false;if(END.ok)return true;const ps=[END.pre,END.main];if(END.par&&!ps.every(o=>g.getProgramParameter(o.p,END.par.COMPLETION_STATUS_KHR)))return false;
  for(const o of ps)if(!g.getProgramParameter(o.p,g.LINK_STATUS)){console.error(g.getShaderInfoLog(o.f)||g.getProgramInfoLog(o.p));END.fail=true;END.gl=null;return false;}
  g.bindVertexArray(g.createVertexArray());END.tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,END.tex);for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.NEAREST],[g.TEXTURE_MAG_FILTER,g.NEAREST],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);END.fb=g.createFramebuffer();return END.ok=true;}
function drawEnding(dt){
  const ok=endReady();$('#endWait').style.display=ok||END.fail?'none':'block';if(!ok&&!END.fail)return;
  END.T+=dt;const T=END.T,P=faceAt(T);
  if(ok){const g=END.gl,e=$('#endCv'),w=innerWidth,h=innerHeight;
    // 重い端末では描画の細かさを自動で下げる
    if(dt>0){END.slow=lerp(END.slow,dt>0.030?1:0,.05);if(END.slow>.6&&END.scale>.45){END.scale*=.82;END.slow=0;}}
    const s=Math.min(Math.min(devicePixelRatio||1,1.5),Math.sqrt(760000/(w*h)))*END.scale,W2=Math.max(2,Math.round(w*s)),H2=Math.max(2,Math.round(h*s));if(e.width!==W2||e.height!==H2){e.width=W2;e.height=H2;}
    const pw=Math.ceil(W2/8),ph=Math.ceil(H2/8);if(END.pw!==pw||END.ph!==ph){END.pw=pw;END.ph=ph;g.bindTexture(g.TEXTURE_2D,END.tex);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,pw,ph,0,g.RGBA,g.UNSIGNED_BYTE,null);g.bindFramebuffer(g.FRAMEBUFFER,END.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,END.tex,0);}
    const bl=T<END_CLOSE?Math.pow(Math.max(0,Math.sin(T*1.37+1.1)),160):0,close=sstep(END_CLOSE,END_CLOSE+1.4,T);
    const one={arm:P.arm,fire:P.fire+(BURN?.35*sstep(END_H,END_CLOSE,T):0),rain:P.rain,camp:P.camp,shut:Math.max(bl,close),burn:BURN?clamp((T-END_BURN)/4.6,0,1):0,night:sstep(END_BURN+1.5,END_BURN+5,T),fadeIn:sstep(0,1.2,T)*(BURN?1:1-.94*sstep(END_BURN,END_BURN+3.5,T)),yaw:Math.sin(T*.42+.6)*.30};
    for(const o of [END.pre,END.main]){const m=o===END.main,U=n=>n in o.loc?o.loc[n]:(o.loc[n]=g.getUniformLocation(o.p,n));
    g.useProgram(o.p);g.bindFramebuffer(g.FRAMEBUFFER,m?null:END.fb);g.viewport(0,0,m?W2:pw,m?H2:ph);g.uniform2f(U('R'),W2,H2);g.uniform1f(U('T'),T+3);g.uniform1fv(U('K[0]'),FP.map(q=>P[q]));
    for(const q in one)g.uniform1f(U(q),one[q]);
    for(const [n,v] of [['skin',P.skin],['c1',P.c1],['c2',P.c2],['b1',P.b1],['b2',P.b2],['keyC',P.key]])g.uniform3fv(U(n),v);
    if(!m)g.bindTexture(g.TEXTURE_2D,null);else g.bindTexture(g.TEXTURE_2D,END.tex);
    g.drawArrays(g.TRIANGLES,0,3);}}
  const tx=P.txt,cap=$('#endCap');let html=`<div class="y">${tx.y}　${tx.a}</div><div class="n">${tx.n}</div><div class="s">${tx.s}</div>`;const L=HERO.ending.last;if(T>END_H+3&&L)html=`<div class="y">${L.y}</div><div class="n">${L.n}</div><div class="s">${L.s}</div>`;
  if(cap._h!==html){cap._h=html;cap.innerHTML=html;}cap.style.opacity=T>END_BURN?1-sstep(END_BURN,END_BURN+1.2,T):(T>END_H?1:Math.min(sstep(0,.8,T),clamp(Math.abs(P.k-.5)*5,0,1)));
  $('#endPoem').style.opacity=sstep(END_BURN+3,END_BURN+4.8,T)*(1-sstep(END_FIN-1.2,END_FIN,T));
  $('#endFin').classList.toggle('show',T>=END_FIN);$('#endSkip').textContent=T>=END_FIN?'閉じる':'とばす';
}
function playEnding(){hideIntro();initEnding();st.playing=false;updPlayBtn();fly=null;NAR.halt();NAR.key=null;END.on=true;END.T=0;$('#ending').classList.add('on');$('#endFin').classList.remove('show');}
function closeEnding(){END.on=false;$('#ending').classList.remove('on');st.hold=0;}
$('#bEnd').onclick=playEnding;$('#endAgain').onclick=playEnding;$('#endBack').onclick=()=>{closeEnding();userCam=true;flyTo(overCam(),2.2);};$('#endSkip').onclick=()=>{if(END.T<END_FIN)END.T=END_FIN;else closeEnding();};
