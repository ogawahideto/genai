// 組み立て：共通エンジン＋地図＋武将データ → 1ファイルで動く index.html（依存なし。Node だけで動く）
//   node build.mjs                全武将を組み立てる（_ で始まる見本は除く）
//   node build.mjs nobunaga       1人だけ
//   node build.mjs _sample-shingen  見本は preview/ に出る（公開されない）
//   node build.mjs --check        書き込まず、出力が最新かどうかと、データの誤りだけを調べる
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {yomi} from './yomi.mjs';

const HERE=path.dirname(fileURLToPath(import.meta.url)), ROOT=path.dirname(HERE);
const read=f=>fs.readFileSync(path.join(HERE,f),'utf8').replace(/\r\n/g,'\n');
const FACE_NUM='jaw chin fat bone ridge sock ny nh nw er eo ey bt bk my mw lip mc mou goa wr sak kl km gr dirt blood scar bang nk stub sh arm fire rain camp'.split(' ');
const FACE_RGB='skin c1 c2 b1 b2 key'.split(' ');

function load(id){
  const hero=read(`heroes/${id}.js`), map=(hero.match(/@map\s+([\w-]+)/)||[])[1]||'central-japan';
  // @base 別名：その地図を MAP_BASE として読み込み、違う所だけ書く。もとの地図にも @base があれば、さらにさかのぼる
  const baseOf=src=>(src.match(/@base\s+([\w-]+)/)||[])[1],mapSrc=read(`data/map-${map}.js`),base=baseOf(mapSrc);
  const asBase=id=>{const src=read(`data/map-${id}.js`),b=baseOf(src);return b?`const MAP_BASE=(()=>{\n${asBase(b)}\n${src}\nreturn MAP;})();`:src.replace('const MAP=','const MAP_BASE=');};
  const data=[read('src/prelude.js'),...(base?[asBase(base)]:[]),mapSrc,read('data/factions.js'),read('data/flags.js'),read('data/castles.js'),hero];
  const vf=`voice/${id}.js`,voice=fs.existsSync(path.join(HERE,vf))?yomi(read(vf)):'const VOICE=null;';data.push(voice);
  const {MAP,HERO,FLAGS,MOTIF,PERSON_FLAGS,VOICE}=vm.runInNewContext(data.join('\n')+'\n;({MAP,HERO,FLAGS,MOTIF,PERSON_FLAGS,VOICE})',{},{filename:id});
  return {data,MAP,HERO,FLAGS,MOTIF,PERSON_FLAGS,VOICE};
}

// データの誤りを、画面を開く前に見つける
function validate({MAP,HERO:H,FLAGS,MOTIF,PERSON_FLAGS,VOICE:V}){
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
  if(H.heads){                                                                             // 家の物語
    H.heads.forEach((h,i)=>{need(h,['id','name','short','side','names','from'],`主役${i+1}`);fac(h.side,`主役 ${h.name}`);flag(h.flag,`主役 ${h.name}`);if(i&&h.from<H.heads[i-1].from)err.push(`主役 ${h.name}: from が年の順でない`);if(h.tree&&!H.tree.some(n=>n.id===h.tree))err.push(`主役 ${h.name}: 系図に ${h.tree} がない`);});
    H.domains.forEach(d=>fac(d[6],`勢力圏 ${d[0]}`));for(const y of H.domains.map(d=>d[4]))if(H.domains.filter(d=>d[4]<=y&&!(d[5]<=y)).length>40)err.push(`${y} 年の domains が40件を超える`);
    H.events.forEach(e=>{if(e.head&&!H.heads.some(h=>h.id===e.head))err.push(`出来事「${e.title}」: head '${e.head}' が heads にない`);if(e.res&&!H.castles.some(c=>c.id===e.res&&c.own[0][0]<=e.date&&!(c.to<e.date)))err.push(`出来事「${e.title}」: 居城 '${e.res}' が ${e.date} 年にない`);});
    need(H,['tree'],'HERO');(H.tree||[]).forEach(n=>{const a=`系図 ${n.n}`;fac(n.side,a);if(n.p&&!H.tree.some(m=>m.id===n.p))err.push(`${a}: 親 ${n.p} がない`);if(n.e&&!H.events.some(e=>e.title.includes(n.e)))err.push(`${a}: 出来事「${n.e}」がない`);if(H.tree.some(m=>m!==n&&m.x===n.x&&m.g===n.g))err.push(`${a}: 位置が重なる`);});
  }else{if(H.domains.filter(d=>!d[6]).length>40)err.push('domains は40件まで');if(H.domains.filter(d=>d[6]).length>8)err.push('同盟の domains は8件まで');}
  const types=['life','castle','battle','siege','politics','legend','epilogue'];
  H.events.forEach((e,i)=>{const at=`出来事${i+1}「${e.title}」`;need(e,['date','jp','title','type','place','loc','text'],at);
    if(!types.includes(e.type))err.push(`${at}: type '${e.type}' は使えない`);if(i&&e.date<H.events[i-1].date)err.push(`${at}: 前の出来事より日付が古い`);
    if(e.date<H.timeline[0]||e.date>H.timeline[1])err.push(`${at}: timeline の外`);if(!H.eras.some(x=>e.date>=x.a&&e.date<x.b))err.push(`${at}: どの章にも入らない`);
    if(e.loc)pos(...e.loc,at);(e.sides||[]).forEach(s=>fac(s[0],at));if(e.route){fac(e.route.side,at);e.route.pts.forEach(p=>pos(...p,at+' route'));}
    (e.units||[]).forEach(n=>{const a=`${at} ${n.name}`;fac(n.side,a);flag(n.flag,a);n.path.forEach((p,k)=>{(n.ship?pos:dry)(p[1],p[2],a);if(k&&p[0]<n.path[k-1][0])err.push(`${a}: 経路の時刻が戻っている`);});});
    (e.fx||[]).forEach(f=>{if(f.ll)pos(...f.ll,at+' fx');(f.pts||[]).forEach(p=>pos(...p,at+' fx'));});
    (e.steps||[]).forEach((s,k)=>{if(k&&s[0]<e.steps[k-1][0])err.push(`${at}: steps の時刻が戻っている`);});});
  if(V){if(V.ev.length!==H.events.length)err.push(`語り: ${V.ev.length}本、出来事は${H.events.length}`);V.ev.forEach((t,i)=>{if(!t||t.length>125)err.push(`語り${i+1}: ${t?t.length:0}字（読みに直して125字まで）`);});need(V,['end','poem'],'語り');}
  need(H.ending,['keys','finale','years','note'],'ending');
  if((H.ending.keys||[]).length<2)err.push('ending.keys は2つ以上必要');
  (H.ending.keys||[]).forEach((k,i)=>{const at=`顔${i+1}「${k.n}」`;need(k,['y','a','n','s'],at);FACE_NUM.forEach(q=>Number.isFinite(k[q])||err.push(`${at}: ${q} が数値でない`));FACE_RGB.forEach(q=>k[q]?.length===3||err.push(`${at}: ${q} は [赤,緑,青]`));});
  if(!['burn','fade'].includes(H.ending.finale))err.push("ending.finale は 'burn' か 'fade'");
  return {err,warn};
}

// 1人の生涯か、家の物語（heads）かで変わる画面の言葉
function labels(H){const c=!!H.heads;return {headLabel:c?'主役':H.short,legendNote:c?'':`<br>\n  輝く城＝${H.short}の居城 ／ 大きな旗印と金の輪＝${H.short}の現在地 ／ 矢印＝軍勢の進路（陣営の色）<br>金の太線＝居城の移転（合戦中は非表示） ／ 金色の塗り＝${H.house}の勢力圏`,introSub:H.introSub||`${H.name}の生涯を立体地図でたどる`,
  startLabel:c?'興亡をたどる':'生涯をたどる',endLabel:c?'エンディング：歴代の顔でたどる興亡':'エンディング：顔つきの変化でたどる生涯',
  hudExtra:c?'  <div id="pow"><span>勢力の推移 <b id="powT">—</b></span><canvas id="powCv"></canvas></div>\n':'',treeButton:c?'    <button id="bTree" title="系図">系図</button>\n':'',treePane:c?`<aside id="tree"><div class="hd">${H.house}の系図<small>枠の色＝家　金＝この場面の主役　✖＝討たれた人・追われた人　点線＝つながりが不確か</small></div><div class="sc"></div><div id="treeNote">名前を押すと、その人の説明が出ます。</div></aside>\n`:'',extraCss:c?read('src/clan.css'):''};}

function assemble(id,{data,HERO:H}){
  const fill={pageTitle:H.pageTitle,app:H.app,subtitle:H.subtitle,short:H.short,house:H.house,name:H.name,introTitle:H.introTitle,intro:H.intro,...labels(H),
    legend:H.legend.map(([s,n])=>`<i style="background:${H.factions[s].c}"></i>${n||H.factions[s].n}`).join(' '),
    poem:H.ending.poem||'',years:H.ending.years,faceNote:H.ending.note,script:[...data,read('src/narration.js'),read('src/engine.js'),read('src/ending.js')].map(s=>s.trim()).join('\n\n')};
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
