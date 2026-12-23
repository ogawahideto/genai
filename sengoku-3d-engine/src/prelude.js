'use strict';
/* 共通の小道具。地図・武将データからも使える */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const hex2rgb=h=>[parseInt(h.substr(1,2),16)/255,parseInt(h.substr(3,2),16)/255,parseInt(h.substr(5,2),16)/255];
// 年月日 → 小数の年（年表の date に使う。月日は旧暦のまま）
const d=(y,m,dd)=>y+(m-1)/12+(dd-1)/360;
// 部隊：u(陣営, 名, 兵数, 経路[[t,経,緯]...] または [[経,緯]], オプション)
const u=(side,name,troops,path,o={})=>({side,name,troops,path:path.map(p=>p.length===3?p:[0,p[0],p[1]]),...o});
const HERO_GOLD='#e3b22b';   // 主人公の家の色（勢力圏・現在地・居城の輝きもこの金色）
