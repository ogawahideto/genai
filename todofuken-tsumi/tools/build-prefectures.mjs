// 都道府県の形データを生成して ../index.html の PREFS ブロックに書き込む
//   cd tools && npm install && npm run build-data
// 元データ: @svg-maps/japan (CC BY 4.0)。各都道府県の最大の島だけを使い、
// 頂点38個以下に簡略化 → 面積の差を縮めて拡大縮小 → 凸多角形に分割（物理判定用）。
import m from '@svg-maps/japan'; import decomp from 'poly-decomp'; import fs from 'fs';
import { fileURLToPath } from 'url';
const INDEX = fileURLToPath(new URL('../index.html', import.meta.url));
const MAX_PART_VERTS = 8;   // planck.js の多角形は最大12頂点。余裕をみて8で扇形に分割する
const JA={Aichi:'愛知',Akita:'秋田',Aomori:'青森',Chiba:'千葉',Ehime:'愛媛',Fukui:'福井',Fukuoka:'福岡',Fukushima:'福島',Gifu:'岐阜',Gunma:'群馬',Hiroshima:'広島',Hokkaido:'北海道',Hyogo:'兵庫',Ibaraki:'茨城',Ishikawa:'石川',Iwate:'岩手',Kagawa:'香川',Kagoshima:'鹿児島',Kanagawa:'神奈川',Kochi:'高知',Kumamoto:'熊本',Kyoto:'京都',Mie:'三重',Miyagi:'宮城',Miyazaki:'宮崎',Nagano:'長野',Nagasaki:'長崎',Nara:'奈良',Niigata:'新潟',Oita:'大分',Okayama:'岡山',Okinawa:'沖縄',Osaka:'大阪',Saga:'佐賀',Saitama:'埼玉',Shiga:'滋賀',Shimane:'島根',Shizuoka:'静岡',Tochigi:'栃木',Tokushima:'徳島',Tokyo:'東京',Tottori:'鳥取',Toyama:'富山',Wakayama:'和歌山',Yamagata:'山形',Yamaguchi:'山口',Yamanashi:'山梨'};
const SUF=n=>n==='Hokkaido'?'':n==='Tokyo'?'都':(n==='Osaka'||n==='Kyoto')?'府':'県';
const REG={Hokkaido:'北海道',Aomori:'東北',Iwate:'東北',Miyagi:'東北',Akita:'東北',Yamagata:'東北',Fukushima:'東北',Ibaraki:'関東',Tochigi:'関東',Gunma:'関東',Saitama:'関東',Chiba:'関東',Tokyo:'関東',Kanagawa:'関東',Niigata:'中部',Toyama:'中部',Ishikawa:'中部',Fukui:'中部',Yamanashi:'中部',Nagano:'中部',Gifu:'中部',Shizuoka:'中部',Aichi:'中部',Mie:'近畿',Shiga:'近畿',Kyoto:'近畿',Osaka:'近畿',Hyogo:'近畿',Nara:'近畿',Wakayama:'近畿',Tottori:'中国',Shimane:'中国',Okayama:'中国',Hiroshima:'中国',Yamaguchi:'中国',Tokushima:'四国',Kagawa:'四国',Ehime:'四国',Kochi:'四国',Fukuoka:'九州',Saga:'九州',Nagasaki:'九州',Kumamoto:'九州',Oita:'九州',Miyazaki:'九州',Kagoshima:'九州',Okinawa:'沖縄'};
function parse(d){const t=d.match(/[mz]|-?[\d.]+(?:e-?\d+)?/gi);let subs=[],cur=null,x=0,y=0,sx=0,sy=0,i=0,cmd;
 while(i<t.length){const k=t[i];if(k==='m'||k==='M'){cmd=k;i++;let a=+t[i++],b=+t[i++];if(k==='m'){x+=a;y+=b}else{x=a;y=b}sx=x;sy=y;cur=[[x,y]];subs.push(cur);cmd=k==='m'?'l':'L';continue}
 if(k==='z'||k==='Z'){x=sx;y=sy;i++;continue}
 let a=+t[i++],b=+t[i++];if(cmd==='l'){x+=a;y+=b}else{x=a;y=b}cur.push([x,y]);}return subs}
const area=p=>{let s=0;for(let i=0;i<p.length;i++){const[a,b]=p[i],[c,d]=p[(i+1)%p.length];s+=a*d-c*b}return s/2};
function rdp(pts,eps){if(pts.length<3)return pts;let dm=0,id=0;const[a,b]=[pts[0],pts[pts.length-1]];for(let i=1;i<pts.length-1;i++){const p=pts[i];const dx=b[0]-a[0],dy=b[1]-a[1];const L=Math.hypot(dx,dy)||1e-9;const dd=Math.abs(dy*p[0]-dx*p[1]+b[0]*a[1]-b[1]*a[0])/L;if(dd>dm){dm=dd;id=i}}
 if(dm>eps){return rdp(pts.slice(0,id+1),eps).slice(0,-1).concat(rdp(pts.slice(id),eps))}return[a,b]}
// 凸多角形を頂点 MAX_PART_VERTS 以下の凸多角形に分割（扇形）
function splitBig(pp){
  if(pp.length<=MAX_PART_VERTS)return [pp];
  const res=[];let i=1;
  while(i<pp.length-1){const end=Math.min(i+MAX_PART_VERTS-2,pp.length-1);res.push([pp[0],...pp.slice(i,end+1)]);i=end;}
  return res;
}
const out=[];
for(const L of (m.default||m).locations){let subs=parse(L.path).map(s=>{if(s.length>1&&Math.hypot(s[0][0]-s.at(-1)[0],s[0][1]-s.at(-1)[1])<1e-6)s.pop();return s});
 subs.sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)));let p=subs[0];
 const A0=Math.abs(area(p));let eps=Math.sqrt(A0)*0.012;
 let fi=0,fd=0;p.forEach((v,i)=>{const d=Math.hypot(v[0]-p[0][0],v[1]-p[0][1]);if(d>fd){fd=d;fi=i}});
 let q;for(;;){const h1=rdp(p.slice(0,fi+1),eps),h2=rdp([...p.slice(fi),p[0]],eps);q=h1.slice(0,-1).concat(h2.slice(0,-1));if(q.length<=38)break;eps*=1.25}
 // dedupe
 q=q.filter((v,i)=>{const w=q[(i+1)%q.length];return Math.hypot(v[0]-w[0],v[1]-w[1])>1e-3});
 if(area(q)<0)q.reverse();
 const A=area(q);let cx=0,cy=0;for(let i=0;i<q.length;i++){const[a,b]=q[i],[c,d]=q[(i+1)%q.length];const f=a*d-c*b;cx+=(a+c)*f;cy+=(b+d)*f}cx/=6*A;cy/=6*A;
 out.push({en:L.name,q,cx,cy,A})}
const sq=out.map(o=>Math.sqrt(o.A));const mn=Math.min(...sq),mx=Math.max(...sq);
for(const o of out){const t=(Math.sqrt(o.A)-mn)/(mx-mn);const target=46+Math.pow(t,0.6)*56;const s=target/Math.sqrt(o.A);
 o.poly=o.q.map(([x,y])=>[+((x-o.cx)*s).toFixed(1),+((y-o.cy)*s).toFixed(1)]);
 if(o.poly.length<3){console.log("BAD",o.en,o.q.length);continue}
 let poly=o.poly.map(v=>[...v]);decomp.makeCCW(poly);decomp.removeCollinearPoints(poly,0.02);let parts=decomp.quickDecomp(poly);
 parts=parts.flatMap(splitBig).filter(pp=>pp.length>=3&&Math.abs(area(pp))>2).map(pp=>pp.map(v=>[+v[0].toFixed(1),+v[1].toFixed(1)]));
 o.parts=parts;o.ja=JA[o.en]+SUF(o.en);o.region=REG[o.en];}
const data=out.map(o=>({ja:o.ja,en:o.en,r:o.region,poly:o.poly,parts:o.parts}));
const html=fs.readFileSync(INDEX,'utf8');
const re=/(\/\* PREFS:BEGIN[^*]*\*\/\n)[\s\S]*?(\n\/\* PREFS:END \*\/)/;
if(!re.test(html))throw new Error('index.html に PREFS:BEGIN / PREFS:END マーカーが見つかりません');
fs.writeFileSync(INDEX,html.replace(re,(_,a,b)=>a+'const PREFS = '+JSON.stringify(data)+';'+b));
console.log('wrote', data.length, 'prefectures,', JSON.stringify(data).length, 'bytes →', INDEX);
