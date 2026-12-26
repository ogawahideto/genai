/* 旗印。FLAGS の名は陣営の名と同じにすると、その陣営の部隊すべてに立つ。
   m 紋の名（下の MOTIF） / n 縦に並べる数 / t 文字の列（右の列から） / bg 布の色 / fg 紋の色
   m も t も無ければ無地（bg も無ければ陣営の色）。布の色は、紋が伝わっていても当時の色が分からないものが多く、見分けやすさで決めた */
const FLAGS={
  plain:{},
  oda:{m:'mokko',bg:'#f0c33a',fg:'#1c1712'}, oda_r:{m:'mokko',bg:'#efe9da',fg:'#1c1712'}, eiraku:{m:'eiraku',n:3,bg:'#f0c33a',fg:'#1c1712'},
  takeda:{m:'takedabishi',bg:'#a51f1b',fg:'#f4ecd8'}, sonshi:{t:['疾如風徐如林','侵掠如火不動如山'],bg:'#16264f',fg:'#e9c35a'},
  tokugawa:{m:'aoi',bg:'#f2eee2',fg:'#1c1712'}, imagawa:{m:'futatsubiki',bg:'#5f2f80',fg:'#f4ecd8'}, ashikaga:{m:'futatsubiki',bg:'#f2eee2',fg:'#1c1712'},
  saito:{m:'tatsunami',bg:'#f2eee2',fg:'#1c1712'}, azai:{m:'kikko3',bg:'#25407f',fg:'#f4ecd8'}, asakura:{m:'mokko3',bg:'#3d6e2f',fg:'#f4ecd8'},
  honganji:{t:['南無阿弥陀仏'],bg:'#f2eee2',fg:'#1c1712'}, rokkaku:{m:'yotsume',bg:'#4d707a',fg:'#f4ecd8'}, miyoshi:{m:'sangaibishi',bg:'#8f3f5f',fg:'#f4ecd8'},
  kitabatake:{m:'sasarindo',bg:'#5f5b86',fg:'#f4ecd8'}, mori:{m:'ichimonji',bg:'#f2eee2',fg:'#1c1712'}, uesugi:{t:['毘'],bg:'#f2eee2',fg:'#1c1712'},
  akechi:{m:'kikyo',bg:'#8fc4dc',fg:'#ffffff'}, hojo:{m:'uroko',bg:'#f2eee2',fg:'#1c1712'}, murakami:{m:'maruue',bg:'#f2eee2',fg:'#1c1712'},
  ogasawara:{m:'sangaibishi',bg:'#5f4796',fg:'#f4ecd8'}, suwa:{m:'kaji',bg:'#2f746d',fg:'#f4ecd8'}, nagano:{m:'hiogi',bg:'#7a5a30',fg:'#f4ecd8'},
  sanada:{m:'rokumon',bg:'#f2eee2',fg:'#1c1712'}, yamagata:{m:'kikyo',bg:'#1d1a18',fg:'#ffffff'}, baba:{m:'yamamichi',bg:'#f2eee2',fg:'#1c1712'},
  hashiba:{m:'kiri',bg:'#f2eee2',fg:'#1c1712'}, niwa:{m:'sujikai',bg:'#f2eee2',fg:'#1c1712'},
  hyotan:{m:'hyotan',bg:'#7d1420',fg:'#f3c544'}, shibata:{m:'karigane',bg:'#f2eee2',fg:'#1c1712'}, chosokabe:{m:'katabami',bg:'#f2eee2',fg:'#1c1712'}, shimazu:{m:'juji',bg:'#f2eee2',fg:'#1c1712'},
  maeda:{m:'umebachi',bg:'#f2eee2',fg:'#1c1712'}, kato:{m:'janome',bg:'#f2eee2',fg:'#1c1712'}, ukita:{t:['児'],bg:'#f2eee2',fg:'#1c1712'}, ishida:{t:['大一大','万大吉'],bg:'#f2eee2',fg:'#1c1712'}, amago:{m:'yotsume',bg:'#f2eee2',fg:'#1c1712'},
  onri:{t:['厭離穢土','欣求浄土'],bg:'#f2eee2',fg:'#1c1712'}, ii:{m:'igeta',bg:'#b3231c',fg:'#f3c544'}, sakakibara:{t:['無'],bg:'#1d1a18',fg:'#f4ecd8'}, honda:{t:['本'],bg:'#f2eee2',fg:'#1c1712'}
};
// 自分の旗印を持つ部将。部隊名がこの名で始まるとき（「一番 」などの前置きは可）、陣営の旗の代わりに使う
const PERSON_FLAGS=[['明智','akechi'],['羽柴','hashiba'],['丹羽長秀','niwa'],['松平元康','tokugawa'],['山県昌景','yamagata'],['馬場信春','baba'],['真田','sanada']];

/* 紋。中心が原点、おおよそ半径1に収める。c は描画先、f 紋の色、b 布の色 */
const FLAG_FONT='"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","MS PMincho",serif';
const MOTIF=(()=>{
  const T=Math.PI*2;
  const disc=(c,x,y,r,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,T);c.fill();};
  const ring=(c,x,y,r,w,k)=>{c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,T);c.stroke();};
  const poly=(c,p,k)=>{c.fillStyle=k;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fill();};
  const dia=(c,x,y,w,h,k)=>poly(c,[[x,y-h],[x+w,y],[x,y+h],[x-w,y]],k);
  const spin=(c,n,fn,a0=0)=>{for(let i=0;i<n;i++){c.save();c.rotate(a0+i/n*T);fn(c,i);c.restore();}};
  const at=(c,x,y,s,fn)=>{c.save();c.translate(x,y);c.scale(s,s);fn(c);c.restore();};
  const ch=(c,s,x,y,z,k)=>{c.fillStyle=k;c.font=`700 ${z*100}px ${FLAG_FONT}`;c.textAlign='center';c.textBaseline='middle';c.save();c.translate(x,y);c.scale(.01,.01);c.fillText(s,0,z*4);c.restore();};
  const M={
    mokko(c,f,b){spin(c,5,c=>disc(c,0,-.56,.44,f));disc(c,0,0,.6,f);spin(c,5,c=>disc(c,0,-.58,.29,b));spin(c,5,c=>disc(c,0,-.60,.15,f));disc(c,0,0,.36,b);spin(c,5,c=>disc(c,0,-.17,.12,f),Math.PI/5);disc(c,0,0,.07,b);},
    mokko3(c,f,b){for(const [x,y] of [[0,-.5],[-.52,.42],[.52,.42]])at(c,x,y,.5,c=>M.mokko(c,f,b));},
    eiraku(c,f,b){disc(c,0,0,1,f);disc(c,0,0,.88,b);c.fillStyle=f;c.fillRect(-.3,-.3,.6,.6);c.fillStyle=b;c.fillRect(-.22,-.22,.44,.44);ch(c,'永',0,-.58,.50,f);ch(c,'楽',0,.58,.50,f);ch(c,'通',.58,0,.50,f);ch(c,'宝',-.58,0,.50,f);},
    takedabishi(c,f){for(const [x,y] of [[0,-.47],[0,.47],[-.5,0],[.5,0]])dia(c,x,y,.46,.43,f);},
    aoi(c,f,b){ring(c,0,0,.92,.13,f);spin(c,3,c=>{c.fillStyle=f;c.beginPath();c.moveTo(0,-.05);c.bezierCurveTo(-.62,-.12,-.60,-.78,-.20,-.78);c.quadraticCurveTo(-.05,-.78,0,-.66);c.quadraticCurveTo(.05,-.78,.20,-.78);c.bezierCurveTo(.60,-.78,.62,-.12,0,-.05);c.fill();
      c.strokeStyle=b;c.lineWidth=.045;for(const x of [-.30,-.12,.12,.30]){c.beginPath();c.moveTo(0,-.16);c.quadraticCurveTo(x*.9,-.36,x,-.62);c.stroke();}});},
    futatsubiki(c,f){ring(c,0,0,.88,.16,f);c.save();c.beginPath();c.arc(0,0,.9,0,T);c.clip();c.fillStyle=f;c.fillRect(-1,-.42,2,.28);c.fillRect(-1,.14,2,.28);c.restore();},
    tatsunami(c,f){for(const s of [-1,1]){c.save();c.scale(s,1);c.fillStyle=f;c.beginPath();c.moveTo(.02,.85);c.bezierCurveTo(.10,.1,.10,-.75,.62,-.82);c.bezierCurveTo(1.02,-.86,1.08,-.28,.72,-.26);c.bezierCurveTo(.50,-.26,.50,-.52,.68,-.54);c.bezierCurveTo(.42,-.62,.36,-.05,.60,.28);c.bezierCurveTo(.76,.52,.90,.62,1,.85);c.closePath();c.fill();disc(c,.22,-.86,.08,f);disc(c,.93,.12,.09,f);c.restore();}},
    kikko3(c,f,b){for(const [x,y] of [[0,-.5],[-.5,.38],[.5,.38]])at(c,x,y,.52,c=>{const h=r=>[0,1,2,3,4,5].map(i=>[Math.sin(i/6*T)*r,-Math.cos(i/6*T)*r]);poly(c,h(1),f);poly(c,h(.80),b);for(const [x,y] of [[0,-.29],[0,.29],[-.33,0],[.33,0]])dia(c,x,y,.29,.25,f);});},
    yotsume(c,f,b){for(const [x,y] of [[0,-.5],[0,.5],[-.5,0],[.5,0]]){dia(c,x,y,.46,.46,f);dia(c,x,y,.18,.18,b);}},
    sangaibishi(c,f){dia(c,0,-.70,.42,.24,f);dia(c,0,-.20,.68,.36,f);dia(c,0,.50,.98,.46,f);},
    sasarindo(c,f){spin(c,1,c=>{for(const a of [-1.25,-.62,0,.62,1.25]){c.save();c.rotate(a);c.fillStyle=f;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.24,.45,0,1);c.quadraticCurveTo(-.24,.45,0,0);c.fill();c.restore();}});for(const [x,y] of [[0,-.62],[-.6,-.34],[.6,-.34]])at(c,x,y,.32,c=>spin(c,5,c=>dia(c,0,-.5,.27,.48,f)));},
    ichimonji(c,f){c.fillStyle=f;c.fillRect(-.9,-.92,1.8,.30);disc(c,0,-.16,.36,f);disc(c,-.46,.58,.36,f);disc(c,.46,.58,.36,f);},
    kikyo(c,f,b){spin(c,5,c=>{c.fillStyle=f;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-.64,-.42,-.46,-.62);c.quadraticCurveTo(-.2,-.72,0,-1);c.quadraticCurveTo(.2,-.72,.46,-.62);c.quadraticCurveTo(.64,-.42,0,0);c.fill();c.strokeStyle=b;c.lineWidth=.04;c.beginPath();c.moveTo(0,-.2);c.lineTo(0,-.72);c.stroke();});spin(c,5,c=>{c.strokeStyle=b;c.lineWidth=.05;c.beginPath();c.moveTo(0,0);c.lineTo(0,.62);c.stroke();});disc(c,0,0,.17,b);disc(c,0,0,.10,f);},
    uroko(c,f){const t=(x,y)=>poly(c,[[x,y-.80],[x+.48,y],[x-.48,y]],f);t(0,-.03);t(-.49,.80);t(.49,.80);},
    maruue(c,f){ring(c,0,0,.88,.14,f);ch(c,'上',0,-.02,1.2,f);},
    kaji(c,f,b){for(const [a,l,w] of [[-1.75,.70,.25],[-.88,.92,.30],[0,1,.32],[.88,.92,.30],[1.75,.70,.25]]){c.save();c.translate(0,.18);c.rotate(a);c.fillStyle=f;c.beginPath();c.moveTo(0,.1);c.quadraticCurveTo(-w*1.5,-l*.6,0,-l*1.1);c.quadraticCurveTo(w*1.5,-l*.6,0,.1);c.fill();c.strokeStyle=b;c.lineWidth=.05;c.beginPath();c.moveTo(0,0);c.lineTo(0,-l*.85);c.stroke();c.restore();}c.fillStyle=f;c.fillRect(-.055,.2,.11,.78);},
    hiogi(c,f,b){c.save();c.translate(0,.75);for(let i=0;i<8;i++){c.save();c.rotate((i-3.5)*.235);poly(c,[[-.045,0],[-.20,-1.55],[.20,-1.55],[.045,0]],f);c.strokeStyle=b;c.lineWidth=.035;c.beginPath();c.moveTo(.045,0);c.lineTo(.20,-1.55);c.stroke();c.restore();}disc(c,0,-.05,.13,f);disc(c,0,-.05,.05,b);c.restore();},
    rokumon(c,f,b){for(const y of [-.36,.36])for(const x of [-.68,0,.68]){disc(c,x,y,.32,f);disc(c,x,y,.23,b);disc(c,x,y,.18,f);c.fillStyle=b;c.fillRect(x-.08,y-.08,.16,.16);}},
    kiri(c,f,b){const lf=(x,y,a,s)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.fillStyle=f;c.beginPath();c.moveTo(0,-.1);c.bezierCurveTo(-.6,-.35,-.75,.25,-.42,.40);c.quadraticCurveTo(-.3,.75,0,1);c.quadraticCurveTo(.3,.75,.42,.40);c.bezierCurveTo(.75,.25,.6,-.35,0,-.1);c.fill();c.strokeStyle=b;c.lineWidth=.05;c.beginPath();c.moveTo(0,0);c.lineTo(0,.85);c.stroke();c.restore();};
      lf(-.18,.08,1.05,.80);lf(.18,.08,-1.05,.80);lf(0,.12,0,.86);for(const [x,n,h] of [[-.5,3,.52],[0,5,.92],[.5,3,.52]])for(let i=0;i<n;i++)disc(c,x+(i%2?.09:-.09)*(i<n-1?1:0),-.08-i*h/n,.105,f);},
    hyotan(c,f){disc(c,0,.42,.54,f);disc(c,0,-.34,.36,f);poly(c,[[-.24,-.12],[.24,-.12],[.30,.10],[-.30,.10]],f);c.fillStyle=f;c.fillRect(-.10,-.86,.20,.26);c.fillRect(-.17,-.95,.34,.12);},
    karigane(c,f,b){for(const [x,y,s] of [[-.12,-.42,1],[.12,.46,1]]){c.save();c.translate(x,y);c.strokeStyle=f;c.lineWidth=.20;c.lineCap='round';c.beginPath();c.moveTo(-.80,.26);c.quadraticCurveTo(-.42,-.30,0,.06);c.quadraticCurveTo(.42,-.30,.80,.26);c.stroke();disc(c,0,-.10,.21,f);poly(c,[[.14,-.18],[.40,-.10],[.14,-.01]],f);disc(c,.05,-.14,.05,b);c.restore();}},
    katabami(c,f,b){const leaf=c=>{c.fillStyle=f;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-.62,-.30,-.62,-1.02,-.24,-1);c.quadraticCurveTo(-.05,-.98,0,-.80);c.quadraticCurveTo(.05,-.98,.24,-1);c.bezierCurveTo(.62,-1.02,.62,-.30,0,0);c.fill();};const one=c=>{spin(c,3,leaf);disc(c,0,0,.14,b);};at(c,0,0,.34,one);spin(c,6,c=>at(c,0,-.68,.31,one));},
    juji(c,f){ring(c,0,0,.84,.22,f);c.fillStyle=f;c.fillRect(-.80,-.12,1.6,.24);c.fillRect(-.12,-.80,.24,1.6);},
    umebachi(c,f){spin(c,5,c=>{disc(c,0,-.62,.31,f);c.fillStyle=f;c.fillRect(-.035,-.36,.07,.30);});disc(c,0,0,.17,f);},
    janome(c,f,b){disc(c,0,0,.92,f);disc(c,0,0,.46,b);},
    sujikai(c,f){for(const s of [-1,1]){c.save();c.rotate(s*.62);c.fillStyle=f;c.fillRect(-.17,-1.05,.34,2.1);c.restore();}},
    igeta(c,f){c.fillStyle=f;for(const p of [-.55,.55]){c.fillRect(p-.155,-1,.31,2);c.fillRect(-1,p-.155,2,.31);}},
    yamamichi(c,f){for(const y of [-.75,.35]){const z=[[-1.6,.35],[-.8,-.25],[0,.35],[.8,-.25],[1.6,.35]];poly(c,[...z.map(p=>[p[0],p[1]+y]),...z.slice().reverse().map(p=>[p[0],p[1]+y+.42])],f);}}
  };
  return M;})();
