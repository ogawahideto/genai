/* 声を演技に変える。step(秒, 口, 声の強さ) を毎コマ呼び、返った状態を Narrator.draw に渡す */
const VOW={a:[.85,.1,0],i:[.24,.9,0],u:[.2,0,.85],e:[.46,.6,0],o:[.5,0,.8],n:[.07,.1,.1],x:[.05,.1,.1],m:[0,0,.1],'-':[0,0,0]};
const MOOD={calm:{smile:.5},smile:{smile:.85,brow:.25,blush:.5},serious:{smile:-.15,frown:.75,brow:-.35},surprise:{smile:.1,brow:1.5,wideEye:1},sad:{smile:-.1,sad:1,brow:.2,ly:.35}};
class Actor{
 constructor(){this.t=0;this.m=[0,0,0];this.mood='calm';this.f={smile:.3,brow:0,frown:0,wideEye:0,sad:0,blush:0,ly:0};this.nb=2;this.bt=9;this.nod=0;this.nv=0;this.e=0;this.slow=0;this.gz=[0,0];this.gt=[0,0];this.ng=1.5;this.talk=0;this.sw=0;this.py=0;}
 step(dt,v,e){dt=Math.min(dt,.05);const t=this.t+=dt,M=VOW[v]||VOW['-'],k=(r)=>1-Math.exp(-dt/r),T=this.m;
  const g=v==='m'||v==='-'||v==='x'?1:.72+.38*Math.min(1,e*1.2);for(let i=0;i<3;i++)T[i]+=(M[i]*(i?1:g)-T[i])*k(M[i]>T[i]?.028:.045);
  const D=MOOD[this.mood]||MOOD.calm;for(const q in this.f)this.f[q]+=((D[q]||0)-this.f[q])*k(.22);
  // 声が立ち上がった所で軽くうなずき、眉を上げる
  this.slow+=(e-this.slow)*k(.35);if(e>this.slow+.16&&this.nv<=0){this.nv=.75;this.nh=.5+Math.random()*.7;this.nt=0;}this.nv-=dt;this.nt=(this.nt??9)+dt;
  const nd=this.nt<.6?Math.sin(this.nt/.6*Math.PI)*(this.nh||0):0;this.nod+=(nd-this.nod)*k(.05);this.talk+=((e>.05?1:0)-this.talk)*k(e>.05?.2:.7);
  if((this.nb-=dt)<0){this.bt=0;this.nb=Math.random()<.18?.28:1.8+Math.random()*3.2;}this.bt+=dt;const b=this.bt,bl=b<.07?b/.07:b<.11?1:b<.24?1-(b-.11)/.13:0;
  if((this.ng-=dt)<0){const away=Math.random()<.3;this.gt=away?[(Math.random()-.5)*1.1,(Math.random()-.5)*.4]:[0,0];this.ng=away?.5+Math.random()*.7:1.4+Math.random()*2.6;}
  for(let i=0;i<2;i++)this.gz[i]+=(this.gt[i]-this.gz[i])*k(.04);
  const w=.35+.65*this.talk,yaw=(Math.sin(t*.63)*.5+Math.sin(t*1.37+1)*.3)*w+this.gz[0]*.35,py=yaw-this.py;this.py=yaw;this.sw+=(-py/Math.max(dt,.001)*.55-this.sw)*k(.12);
  const f=this.f;return{open:T[0],wide:T[1],round:T[2],blink:bl,yaw,pitch:(Math.sin(t*.9+2)*.18+this.nod*.75)*w*1.1,tilt:(Math.sin(t*.47)*.018+Math.sin(t*1.1+3)*.01)*w+(this.mood==='sad'?.025:0),breath:Math.sin(t*1.55)*.5+.5,lx:this.gz[0]-yaw*.25,ly:this.gz[1]+f.ly,smile:f.smile,brow:f.brow+this.nod*.45,frown:f.frown,wideEye:f.wideEye,sad:f.sad,blush:f.blush,sway:this.sw+Math.sin(t*1.2)*.12};}
}
/* 文字から口の動きを作る。読み上げの音を取り出せないときに使う。戻り値は [[秒,口の形],…] */
function textTL(x){const row={a:'あかさたなはまやらわがざだばぱぁゃ',i:'いきしちにひみりぎじぢびぴぃ',u:'うくすつぬふむゆるぐずづぶぷぅゅ',e:'えけせてねへめれげぜでべぺぇ',o:'おこそとのほもよろをごぞどぼぽぉょ'},L=[];let t=.05;
 for(const ch of x){const h=/[ァ-ヶ]/.test(ch)?String.fromCharCode(ch.charCodeAt(0)-96):ch;if(/[。！？!?\n]/.test(h)){L.push([t,'-']);t+=.55;continue;}if(/[、,，]/.test(h)){L.push([t,'-']);t+=.3;continue;}if(/\s|[「」『』（）]/.test(h))continue;
  if(h==='ん'){L.push([t,'n']);t+=.12;continue;}if(h==='っ'){L.push([t,'x']);t+=.12;continue;}if(h==='ー'){t+=.12;continue;}let v=Object.keys(row).find(k=>row[k].includes(h));if(v){if('まみむめもばびぶべぼぱぴぷぺぽ'.includes(h)){L.push([t,'m']);t+=.04;}L.push([t,v]);t+=.115;}else for(let i=0;i<2;i++){L.push([t,'aiueo'[(h.charCodeAt(0)*7+i*3)%5]]);t+=.125;}}
 L.push([t,'-']);return L;}
const mouthAt=(L,t)=>{let v='-';for(const[a,b]of L){if(a>t)break;v=b;}return v;};
