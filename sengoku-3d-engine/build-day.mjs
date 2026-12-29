// 「一日もの」を組み立てる： node build-day.mjs [sekigahara|okehazama|nagakute] [--check]    名前を省くとすべて
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {yomi} from './yomi.mjs';import {fileURLToPath} from 'node:url';
const H=path.dirname(fileURLToPath(import.meta.url)),rd=f=>fs.readFileSync(path.join(H,f),'utf8').replace(/\r\n/g,'\n').trim();
const GSI='地形の出典: 国土地理院ウェブサイト「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」 https://maps.gsi.go.jp/development/ichiran.html （PDL1.0 https://www.digital.go.jp/resources/open_data/public_data_license_v1.0 ）を加工して作成';
const APPS={
sekigahara:{title:'関ヶ原の一日 3D ― 慶長5年9月15日',name:'関ヶ原の一日',date:'慶長5年9月15日（1600年）',cap:'西軍 約8万の内わけ（諸説あり）',hours:[4,6,8,10,12,14,16],
 prompt:'関ケ原の一日を作ってみよう',how:'外部ライブラリなしの WebGL2。国土地理院の標高タイルを加工した地形の上で、35隊の動きを時刻から計算する。霧と日ざしも時刻で変わる。標高データから見通しを計算し、武将の陣からの眺めを再現する',why:'関ヶ原の戦いを一日の時間の流れとして見せる。「だれに何が見えていたか」と、通説・新説の違いを、同じ地図の上で確かめられるようにする'},
okehazama:{title:'桶狭間の一日 3D ― 永禄3年5月19日',name:'桶狭間の一日',date:'永禄3年5月19日（1560年）',cap:'信長と義元、それぞれのまわりの兵',hours:[4,6,8,10,12,14,16,18],
 prompt:'桶狭間お願いします（関ヶ原の一日に続く「桶狭間の一日」）',how:'外部ライブラリなしの WebGL2。国土地理院の標高タイルを加工し、今の埋め立て地を推定した当時の海と干潟に置き換えた地形の上で、各隊の動き、潮の満ち引き、雨を時刻から計算する。標高データから見通しを計算し、だれから何が見えたかを確かめられる',why:'桶狭間の戦いを、清洲の夜明けから夕方の凱旋までの一日として見せる。『信長公記』をもとにした「正面から」と、長く信じられた「迂回奇襲」を同じ地図の上で見くらべられるようにする'},
nagakute:{title:'小牧・長久手の一日 3D ― 天正12年4月9日',name:'小牧・長久手の一日',date:'1584年4月8〜9日',cap:'隊として動ける兵の目安',hours:[-4,0,4,8,12,16,20],
 prompt:'次は小牧・長久手の戦いを作って',how:'外部ライブラリなしの WebGL2。国土地理院の標高タイルを加工した地形の上で、18隊の夜の行軍と四つの戦いを、前日の夕方から一昼夜の時刻で計算する。標高データから見通しを計算し、だれから何が見えたかを確かめられる',why:'離れた場所で同時に進んだ小牧・長久手の戦いを、一つの時計の上でつなげて見せる。同じ動きを、追う徳川の側と追われる羽柴の側の両方からたどれるようにする'}};
const names=process.argv.slice(2).filter(a=>!a.startsWith('--')),CHECK=process.argv.includes('--check');let bad=0;
for(const n of names)if(!APPS[n]){console.error('知らない名前 '+n);process.exit(1);}
for(const app of names.length?names:Object.keys(APPS))build(app,APPS[app]);process.exit(bad);
function build(app,A){
const terr=rd(app+'/terrain.js'),flags=rd('data/flags.js'),data=rd(app+'/data.js')+'\n\n'+yomi(rd(app+'/voice.js')),out=path.join(path.dirname(H),app+'-3d-map','index.html');
const {UNITS,SCENES,VOICE,MARKS,PLACES,FLAGS,MOTIF,TERRAIN,CUTS,DAY,EAST,WEST}=vm.runInNewContext([terr,flags,data].join('\n')+'\n;({UNITS,SCENES,VOICE,MARKS,PLACES,FLAGS,MOTIF,TERRAIN,CUTS,DAY,EAST,WEST})');
const err=[],ids=new Set(UNITS.map(u=>u.id)),[x0,x1,y0,y1]=app==='sekigahara'?TERRAIN.core.b:TERRAIN.far.b;
if(ids.size!==UNITS.length)err.push('部隊の id が重複');
for(const u of UNITS){for(const [th,v] of [[DAY.th[0],u],[DAY.th[1],{...u,...u.b}]]){const a=`${u.n}（${th}）`;
  v.path.forEach((p,i)=>{if(p[1]+136<x0||p[1]+136>x1||p[2]+35<y0||p[2]+35>y1)err.push(`${a}: ${p} は範囲外`);if(i&&p[0]<=v.path[i-1][0])err.push(`${a}: 時刻が進んでいない ${v.path[i-1][0]} → ${p[0]}`);if(i){const d=Math.hypot((p[1]-v.path[i-1][1])*DAY.kx,(p[2]-v.path[i-1][2])*110.95),s=d/(p[0]-v.path[i-1][0]);if(s>(DAY.maxV||9))err.push(`${a}: ${p[0]}時 速すぎる 時速${s.toFixed(1)}km`);}});
  (v.eng||[]).forEach((e,i)=>{if(!ids.has(e[2]))err.push(`${a}: 相手 ${e[2]} がない`);if(e[1]<=e[0]||(i&&e[0]<v.eng[i-1][1]))err.push(`${a}: 戦う時間が逆`);});}
  if(!u.fl.startsWith('t:')&&!FLAGS[u.fl])err.push(`${u.n}: 旗 ${u.fl} がない`);for(const k of ['n','side','tr','place','txt'])if(!u[k])err.push(`${u.id}: ${k} がない`);}
for(const k of Object.keys(FLAGS))if(FLAGS[k].m&&!MOTIF[FLAGS[k].m])err.push(`旗 ${k} の紋がない`);
for(const k of 'ab')SCENES[k].forEach((s,i)=>{if(i&&s.t<=SCENES[k][i-1].t)err.push(`場面「${s.ti}」の時刻`);});
for(const k of 'ab'){if(VOICE[k].length!==SCENES[k].length)err.push(`語り ${k}: ${VOICE[k].length}本、場面は${SCENES[k].length}`);VOICE[k].forEach((v,i)=>{const e=i+1<SCENES[k].length?SCENES[k][i+1].t:DAY.T1;let q=0;for(let t=SCENES[k][i].t;t<e;t+=.01)q+=.01/(.09*(DAY.pace?DAY.pace(t):1));const m=Math.max(95,Math.floor(q*8));/* ×2で場面が続く秒数 × 1.2倍の声で読める字数 */if(v.length>m)err.push(`語り ${k}${i+1}: ${v.length}字。${m}字までにする`);});}
for(const th of 'ab')for(const [t0,t1,id] of CUTS[th]){const u=UNITS.find(u=>u.id===id),E=u&&((th==='b'&&u.b&&u.b.eng)||u.eng)||[];if(!E.some(e=>e[0]<=t0&&e[1]>=t1))err.push(`寄る時間帯 ${th} ${t0} ${id}: その間ずっと戦ってはいない`);}
if(err.length){err.forEach(e=>console.error('  誤り '+e));bad=1;return;}
const doc=`<!DOCTYPE html>
<!--
このファイルは sengoku-3d-engine/build-day.mjs で自動で組み立てたもの。直接編集せず sengoku-3d-engine/${app}/ と day/ を直す

AI Model: Claude Opus 5.6
User Prompt: ${A.prompt}
AI Approach: ${A.how}
Implementation Intent: ${A.why}
${GSI}
-->
`;
const hours=A.hours.map(h=>`<span style="left:${(h-DAY.T0)/(DAY.T1-DAY.T0)*100}%">${h<0?'前日'+(h+24):h}時</span>`).join('');
const rep={HOURS:hours,CARD:rd(app+'/card.html'),TITLE:A.title,NAME:A.name,DATE:A.date,CAP:A.cap,THA:DAY.th[0],THB:DAY.th[1],T0:DAY.T0,T1:DAY.T1};
const html=doc+rd('day/page.html').replace(/<!--([A-Z0-9]+)-->/g,(m,k)=>k in rep?rep[k]:m).replace('/*SCRIPT*/',()=>["'use strict';",terr,flags,data,rd('src/narration.js'),rd('day/app.js')].join('\n\n'))+'\n';
const old=fs.existsSync(out)?fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n'):null;
if(CHECK){console.log(app,old===html?'OK':'古い');if(old!==html)bad=1;return;}
const sum=s=>UNITS.filter(u=>u.side===s).reduce((a,u)=>a+u.tr,0);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);console.log('書き出し',out,Math.round(html.length/1024)+'KB','隊',UNITS.length,EAST,sum(EAST),WEST,sum(WEST));
}
