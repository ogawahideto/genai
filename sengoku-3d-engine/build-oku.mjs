// 「おくのほそ道」を組み立てる： node build-oku.mjs [--check]
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const H=path.dirname(fileURLToPath(import.meta.url)),rd=f=>fs.readFileSync(path.join(H,f),'utf8').replace(/\r\n/g,'\n').trim(),out=path.join(path.dirname(H),'okunohosomichi-3d','index.html');
const terr=rd('oku/terrain.js'),sc=rd('oku/scenes.js'),pl=rd('oku/places.js'),app=rd('oku/app.js'),main=rd('oku/main.js'),
  // 絵を描く部分は、画面と別の Worker でも動くよう、ひとまとまりの関数にする
  paint="const paintLib=()=>{const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},newCv=(w,h)=>{if(typeof document==='undefined')return new OffscreenCanvas(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c;};\n"+rd('oku/paint.js')+'\n\n'+rd('oku/paint-ku.js')+'\nreturn {PW,PH,PICT,paintKu};};';
const {SCENES,TERRAIN,PLACE}=vm.runInNewContext(terr+'\n'+sc+'\n'+pl+'\n;({SCENES,TERRAIN,PLACE})'),err=[];
SCENES.forEach((s,i)=>{const n=`${i+1}「${s.ti}」`,L=TERRAIN.legs.find(l=>l[1]===s.at[0]&&l[0]!=='s'&&l[2].some(g=>g[2]===s.at[1]));if(!L)err.push(`${n}: ${s.at} を通る道がない`);if(i&&s.at[0]<SCENES[i-1].at[0])err.push(`${n}: 日付が前の場面より早い`);if(!s.pl&&!s.cam)err.push(`${n}: cam がない`);if(s.pl&&!(PLACE[s.pl]&&TERRAIN.places[s.pl]))err.push(`${n}: 名所 ${s.pl} がない`);
  for(const k of ['x','y','va','vb'])if(!s[k])err.push(`${n}: ${k} がない`);for(const k of ['va','vb']){const m=[...s[k].matchAll(/♪(\d)/g)].map(m=>+m[1]);if(m.some(v=>v>=s.hk.length))err.push(`${n}: ${k} の ♪ に合う句がない`);if(k==='va'&&s.hk.length&&!m.length)err.push(`${n}: ${k} に ♪ がない`);if(s[k].length>125)err.push(`${n}: ${k} が長い（${s[k].length}字）`);}});
// 声が読み違える漢字。語りではかなで書く
const NG=/曽良|曾良|庵|草鞋|緒|笈|五月雨|光堂|経堂|殺生石|瑞巌寺|卯の花|早稲|気比|一笑|実盛|清風|山中や|山中温泉|日和|秋風聞|今日より|象潟|立石寺|那谷寺|月山(?!田)|高館|尿前|種の浜|市振|行く春|行く秋|魚の目|与一|明神|雲巌寺|黒羽|等躬|夜には似ず|入れたり|入れたる|しみ入る|鳥海山|羽黒山|別れ|一句|[三四八]泊/;SCENES.forEach((s,i)=>{for(const k of ['va','vb']){const m=s[k].match(NG);if(m)err.push(`${i+1}「${s.ti}」: ${k} の「${m[0]}」はかなで書く`);}
  // 句の語りのかなは、画面のふりがなと同じ順で出てくるはず
  for(const q of s.va.match(/[^。]+。/g)){const m=q.match(/♪(\d)([^。]*)/);if(!m)continue;const y=s.hk[+m[1]][2].replace(/ /g,'');let p=0;for(const w of m[2].match(/[ぁ-んー]+/g)||[]){const j=y.indexOf(w,p);if(j<0){err.push(`${i+1}「${s.ti}」: 句の「${w}」がふりがなと違う`);break;}p=j+w.length;}}});
{const {PICT}=vm.runInNewContext(paint+';paintLib()');for(const s of SCENES)for(const h of s.hk)if(!PICT[h[0].split(' ')[0]])err.push(`「${h[0]}」の絵がない`);}
if(err.length){err.forEach(e=>console.error('  誤り '+e));process.exit(1);}
const doc=`<!DOCTYPE html>
<!--
このファイルは sengoku-3d-engine/build-oku.mjs で自動で組み立てたもの。直接編集せず sengoku-3d-engine/oku/ を直す

AI Model: Claude Opus 5.6
User Prompt: この仕組みを応用して、奥の細道ができるだろうか → 旅の全行程で作り始める
AI Approach: 外部ライブラリなしの WebGL2。国土地理院の標高タイルを加工した東日本の立体地図の上を、曾良旅日記の日付どおりに二人が歩く。名所10か所は別に細かい地形を持ち、着くと切り替わる。象潟は、地震で隆起した分を今の標高から引いて、元の入り江を計算で戻す
Implementation Intent: 芭蕉が書いた「本文」と、曾良が記録した「日記」を切り替えて見くらべ、句が生まれた場所の景色・季節・空模様を確かめられるようにする
地形の出典: 国土地理院ウェブサイト「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」 https://maps.gsi.go.jp/development/ichiran.html （PDL1.0 https://www.digital.go.jp/resources/open_data/public_data_license_v1.0 ）を加工して作成
-->
`;
const months=[['三月',0],['四月',3],['五月',32],['六月',62],['七月',91],['八月',121],['九月',150]].map(([n,d])=>`<span style="left:${d/155.75*100}%">${n}</span>`).join('');
const html=doc+rd('oku/page.html').replace('<!--MONTHS-->',months).replace('/*SCRIPT*/',()=>["'use strict';",terr,sc,app,pl,rd('src/narration.js'),paint,main].join('\n\n'))+'\n',old=fs.existsSync(out)?fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n'):null;
if(process.argv.includes('--check')){console.log('oku',old===html?'OK':'古い');process.exit(old===html?0:1);}
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);console.log('書き出し',out,Math.round(html.length/1024)+'KB','場面',SCENES.length);
