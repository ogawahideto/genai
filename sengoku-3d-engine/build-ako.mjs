// 「赤穂浪士」を組み立てる： node build-ako.mjs [--check]
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const H=path.dirname(fileURLToPath(import.meta.url)),rd=f=>fs.readFileSync(path.join(H,f),'utf8').replace(/\r\n/g,'\n').trim(),out=path.join(path.dirname(H),'ako-roshi-3d','index.html');
const data=rd('ako/scenes.js')+'\n'+rd('ako/people.js'),{SCENES,RONIN,KIRA}=vm.runInNewContext(data+'\n;({SCENES,RONIN,KIRA})'),err=[];
// 声が読み違える名や言葉。語りではかなで書く
const NG=/吉良|赤穂|上野介|内匠頭|内蔵助|主税|堀部|泉岳寺|山科|本所|永代橋|鉄砲洲|汐留|回向院|高輪|寺坂|武林|間十次郎|茅野|萱野|早水|寅の刻|師直|塩冶|由良之助|瑤泉院|徂徠|千坂|兵部|山鹿|其角|俵星|玄蕃|綱憲|綱吉|勘平|左兵衛|一学|平八郎|仮名手本|大廊下|武庸|浪士|仇討ち|刃傷|国元|早駕籠|夜具|木槌|早野|血判|連判状|明け六つ|陣太鼓|三流れ|一打ち|二打ち|黒地|大川|九段目|七段目|四段目|四十七士|加古川|深手|女物|寝所|隠居所|最期|借家|錦絵|義士|徒党|判官|偽者|岡野|杉野|南部坂|円山|祇園|足軽|呉服橋|茶人|表門|裏門|仕官|床下|遺恨|間者|北隣|籠城|縞|清水|江戸城|二手|二刀|長刀|行く手/;
SCENES.forEach((s,i)=>{const n=`${i+1}「${s.ti}」`;for(const k of ['x','y','va','vb','cam','dt'])if(!s[k])err.push(`${n}: ${k} がない`);for(const k of ['va','vb']){const m=s[k].match(NG);if(m)err.push(`${n}: ${k} の「${m[0]}」はかなで書く`);if(s[k].length>140)err.push(`${n}: ${k} が長い（${s[k].length}字）`);}
  if(s.nm)for(const q of s.nm)if(q!=='吉良上野介'&&![...RONIN,...KIRA].some(r=>r[0]===q))err.push(`${n}: 名簿にない人 ${q}`);const p=SCENES[i-1];if(s.R&&p&&p.R&&p.R[1]!==s.R[0])err.push(`${n}: 討ち入りの時計が前の場面とつながらない`);});
const cnt=k=>RONIN.filter(k).length;for(const [n,v,w] of [['四十七士',RONIN.length,47],['表門',cnt(r=>r[2]==='o'),23],['裏門',cnt(r=>r[2]==='u'),24],['細川',cnt(r=>r[5]==='細川'),17],['松平',cnt(r=>r[5]==='松平'),10],['毛利',cnt(r=>r[5]==='毛利'),10],['水野',cnt(r=>r[5]==='水野'),9]])if(v!==w)err.push(`${n} が ${v} 人（${w} 人のはず）`);
if(err.length){err.forEach(e=>console.error('  誤り '+e));process.exit(1);}
// 録音した声。ako/voice/ の mp3 を埋め込む。文を変えたら録り直す（list.json に、録ったときの文を残してある）
const VL=JSON.parse(rd('ako/voice/list.json')),VO={};for(const [k,L] of Object.entries(VL)){const s=SCENES[parseInt(k,10)]?.[k.endsWith('y')?'vb':'va'];if(!s||s!==L.t)err.push(`声 ${k}: 語りの文が、録ったときと違う`);VO[k]=L.c.map(([f,d])=>[fs.readFileSync(path.join(H,'ako/voice',f)).toString('base64'),d]);}
SCENES.forEach((s,i)=>{for(const m of 'xy')if(!VO[i+m])err.push(`声 ${i+m} がない`);});if(err.length){err.forEach(e=>console.error('  誤り '+e));process.exit(1);}
const voice='const VOICE='+JSON.stringify(VO)+';';
const doc=`<!DOCTYPE html>
<!--
このファイルは sengoku-3d-engine/build-ako.mjs で自動で組み立てたもの。直接編集せず sengoku-3d-engine/ako/ を直す

AI Model: Claude Opus 5.6
User Prompt: 次は、赤穂浪士できる？ → 赤穂浪士つくってね
AI Approach: 外部ライブラリなしの WebGL2。残っている屋敷絵図の配置から吉良邸を部屋ごとに起こし、47人が記録の持ち場へ、壁と戸口をよけて動く。月明かりの影、提灯の光、雪もその場で計算する。江戸の町と東海道は、国土地理院の標高タイルを加工した地形の上に、元禄のころの海岸線と堀を推定して重ねた
Implementation Intent: 記録に残る赤穂事件と、芝居・講談・映画で広まった「忠臣蔵」を、同じ場面で切り替えて見くらべられるようにする
地形の出典: 国土地理院ウェブサイト「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」 https://maps.gsi.go.jp/development/ichiran.html （PDL1.0 https://www.digital.go.jp/resources/open_data/public_data_license_v1.0 ）を加工して作成
-->
`;
const html=doc+rd('ako/page.html').replace('/*SCRIPT*/',()=>["'use strict';",rd('ako/terrain.js'),data,rd('ako/core.js'),rd('ako/man.js'),rd('ako/sets.js'),rd('ako/raid.js'),rd('src/narration.js'),voice,rd('ako/voice.js'),rd('ako/main.js')].join('\n\n'))+'\n',old=fs.existsSync(out)?fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n'):null;
if(process.argv.includes('--check')){console.log('ako',old===html?'OK':'古い');process.exit(old===html?0:1);}
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);console.log('書き出し',out,Math.round(html.length/1024)+'KB','場面',SCENES.length);
