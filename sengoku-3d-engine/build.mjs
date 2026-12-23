// 組み立て：共通エンジン＋地図＋武将データ → 1ファイルで動く index.html（依存なし。Node だけで動く）
//   node build.mjs                全武将を組み立てる（_ で始まる見本は除く）
//   node build.mjs nobunaga       1人だけ
//   node build.mjs _sample-shingen  見本は preview/ に出る（公開されない）
//   node build.mjs --check        書き込まず、出力が最新かどうかと、データの誤りだけを調べる
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const HERE=path.dirname(fileURLToPath(import.meta.url)), ROOT=path.dirname(HERE);
const read=f=>fs.readFileSync(path.join(HERE,f),'utf8').replace(/\r\n/g,'\n');
const FACE_NUM='jaw chin fat bone ridge sock ny nh nw er eo ey bt bk my mw lip mc mou goa wr sak kl km gr dirt blood scar bang nk stub sh arm fire rain camp'.split(' ');
const FACE_RGB='skin c1 c2 b1 b2 key'.split(' ');

function load(id){
  const hero=read(`heroes/${id}.js`), map=(hero.match(/@map\s+([\w-]+)/)||[])[1]||'central-japan';
  const mapSrc=read(`data/map-${map}.js`),base=(mapSrc.match(/@base\s+([\w-]+)/)||[])[1];   // @base 別名：その地図を MAP_BASE として読み込み、違う所だけ書く
  const data=[read('src/prelude.js'),...(base?[read(`data/map-${base}.js`).replace('const MAP=','const MAP_BASE=')]:[]),mapSrc,read('data/factions.js'),read('data/flags.js'),read('data/castles.js'),hero];
  const {MAP,HERO,FLAGS,MOTIF,PERSON_FLAGS}=vm.runInNewContext(data.join('\n')+'\n;({MAP,HERO,FLAGS,MOTIF,PERSON_FLAGS})',{},{filename:id});
  return {data,MAP,HERO,FLAGS,MOTIF,PERSON_FLAGS};
}

// データの誤りを、画面を開く前に見つける
function validate({MAP,HERO:H,FLAGS,MOTIF,PERSON_FLAGS}){
  const err=[],warn=[],[x0,x1]=MAP.bounds.lon,[y0,y1]=MAP.bounds.lat;
  const need=(o,ks,at)=>ks.forEach(k=>o?.[k]==null&&err.push(`${at}: ${k} がない`));
  need(H,['out','name','short','house','born','sides','names','pageTitle','app','subtitle','introTitle','intro','start','timeline','factions','legend','castles','residences','domains','eras','events','ending','doc'],'HERO');
  if(err.length)return {err,warn};
  const fac=(s,at)=>H.factions[s]||err.push(`${at}: 陣営 '${s}' が factions にない`);
  const pos=(lo,la,at)=>{const ok=lo>=x0&&lo<=x1&&la>=y0&&la<=y1;if(!ok)err.push(`${at}: [${lo},${la}] は地図の範囲外`);return ok;};
  const inside=(r,x,y)=>{let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if((r[i+1]>y)!==(r[j+1]>y)&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c;return c;};
  const dry=(lo,la,at)=>{if(pos(lo,la,at)&&!MAP.land.some(r=>inside(r,lo,la)))warn.push(`${at}: [${lo},${la}] は海の上かもしれない（海岸線は概略）`);};
  [...H.sides,...(H.allies||[]),...H.legend.map(l=>l[0])].forEach(s=>fac(s,'HERO'));
  const flag=(f,at)=>{if(f&&!FLAGS[f])err.push(`${at}: 旗印 '${f}' が FLAGS にない`);};
  Object.entries(FLAGS).forEach(([k,f])=>{if(f.m&&!MOTIF[f.m])err.push(`旗印 ${k}: 紋 '${f.m}' が MOTIF にない`);});
  PERSON_FLAGS.forEach(q=>flag(q[1],`部将の旗 ${q[0]}`));(H.banner||[]).forEach((b,i)=>{flag(b[1],'banner');if(i&&b[0]<H.banner[i-1][0])err.push('banner が年の順でない');});
  const ids=new Set();
  for(const c of H.castles){const at=`城 ${c.id}`;if(ids.has(c.id))err.push(`${at}: id が重複`);ids.add(c.id);dry(...c.ll,at);c.own.forEach((o,i)=>{fac(o[1],at);if(i&&o[0]<c.own[i-1][0])err.push(`${at}: own が年の順でない`);});}
  H.residences.forEach((r,i)=>{const c=H.castles.find(c=>c.id===r[1]);if(!c)err.push(`居城 ${r[1]}: castles にない`);else if(c.own[0][0]>r[0]+1e-6||(c.to&&c.to<r[0]))err.push(`居城 ${r[1]}: ${r[0]} 年には城が表示されない（own / to を確認）`);if(i&&r[0]<H.residences[i-1][0])err.push('residences が年の順でない');});
  H.domains.forEach(d=>pos(d[1],d[2],`勢力圏 ${d[0]}`));
  if(H.domains.filter(d=>!d[6]).length>40)err.push('domains は40件まで');if(H.domains.filter(d=>d[6]).length>8)err.push('同盟の domains は8件まで');
  const types=['life','castle','battle','siege','politics','legend','epilogue'];
  H.events.forEach((e,i)=>{const at=`出来事${i+1}「${e.title}」`;need(e,['date','jp','title','type','place','loc','text'],at);
    if(!types.includes(e.type))err.push(`${at}: type '${e.type}' は使えない`);if(i&&e.date<H.events[i-1].date)err.push(`${at}: 前の出来事より日付が古い`);
    if(e.date<H.timeline[0]||e.date>H.timeline[1])err.push(`${at}: timeline の外`);if(!H.eras.some(x=>e.date>=x.a&&e.date<x.b))err.push(`${at}: どの章にも入らない`);
    if(e.loc)pos(...e.loc,at);(e.sides||[]).forEach(s=>fac(s[0],at));if(e.route){fac(e.route.side,at);e.route.pts.forEach(p=>pos(...p,at+' route'));}
    (e.units||[]).forEach(n=>{const a=`${at} ${n.name}`;fac(n.side,a);flag(n.flag,a);n.path.forEach((p,k)=>{(n.ship?pos:dry)(p[1],p[2],a);if(k&&p[0]<n.path[k-1][0])err.push(`${a}: 経路の時刻が戻っている`);});});
    (e.fx||[]).forEach(f=>{if(f.ll)pos(...f.ll,at+' fx');(f.pts||[]).forEach(p=>pos(...p,at+' fx'));});
    (e.steps||[]).forEach((s,k)=>{if(k&&s[0]<e.steps[k-1][0])err.push(`${at}: steps の時刻が戻っている`);});});
  need(H.ending,['keys','finale','years','note'],'ending');
  if((H.ending.keys||[]).length<2)err.push('ending.keys は2つ以上必要');
  (H.ending.keys||[]).forEach((k,i)=>{const at=`顔${i+1}「${k.n}」`;need(k,['y','a','n','s'],at);FACE_NUM.forEach(q=>Number.isFinite(k[q])||err.push(`${at}: ${q} が数値でない`));FACE_RGB.forEach(q=>k[q]?.length===3||err.push(`${at}: ${q} は [赤,緑,青]`));});
  if(!['burn','fade'].includes(H.ending.finale))err.push("ending.finale は 'burn' か 'fade'");
  return {err,warn};
}

function assemble(id,{data,HERO:H}){
  const fill={pageTitle:H.pageTitle,app:H.app,subtitle:H.subtitle,short:H.short,house:H.house,name:H.name,introTitle:H.introTitle,intro:H.intro,
    legend:H.legend.map(([s,n])=>`<i style="background:${H.factions[s].c}"></i>${n||H.factions[s].n}`).join(' '),
    poem:H.ending.poem||'',years:H.ending.years,faceNote:H.ending.note,script:[...data,read('src/engine.js'),read('src/ending.js')].map(s=>s.trim()).join('\n\n')};
  const html=read('src/page.html').replace(/\{\{(\w+)\}\}/g,(m,k)=>{if(!(k in fill))throw new Error('page.html の '+m+' に入れる値がない');return fill[k];});
  const D=H.doc;
  return `<!DOCTYPE html>
<!--
このファイルは sengoku-3d-engine/ から自動で組み立てたもの。直接編集せず、heroes/${id}.js や src/ を直して node build.mjs を実行する

AI Model: ${D.model}
User Prompt: ${D.prompt}
AI Approach: ${D.approach}
Implementation Intent: ${D.intent}
-->
${html.trim()}
`;
}

const args=process.argv.slice(2),check=args.includes('--check'),names=args.filter(a=>!a.startsWith('--'));
const ids=names.length?names:fs.readdirSync(path.join(HERE,'heroes')).filter(f=>f.endsWith('.js')&&!f.startsWith('_')).map(f=>f.slice(0,-3));
let bad=0;
for(const id of ids){
  const src=load(id),{err,warn}=validate(src);
  warn.forEach(m=>console.warn(`  注意 ${id}: ${m}`));err.forEach(m=>console.error(`  誤り ${id}: ${m}`));
  if(err.length){bad++;continue;}
  const html=assemble(id,src);
  const out=id.startsWith('_')?path.join(HERE,'preview',id+'.html'):path.join(ROOT,src.HERO.out,'index.html'),rel=path.relative(ROOT,out);
  const old=fs.existsSync(out)?fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n'):null;
  if(check){const ok=id.startsWith('_')||old===html;console.log(`${ok?'OK':'古い'}  ${rel}`);if(!ok)bad++;continue;}
  if(old!==html){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);}
  console.log(`${old===html?'変更なし':'書き出し'}  ${rel}  ${Math.round(html.length/1024)}K文字　出来事${src.HERO.events.length}`);
}
process.exit(bad?1:0);
