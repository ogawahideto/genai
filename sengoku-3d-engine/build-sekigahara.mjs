// 関ヶ原の一日を組み立てる： node build-sekigahara.mjs [--check]
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const H=path.dirname(fileURLToPath(import.meta.url)),rd=f=>fs.readFileSync(path.join(H,f),'utf8').replace(/\r\n/g,'\n').trim();
const terr=rd('sekigahara/terrain.js'),flags=rd('data/flags.js'),data=rd('sekigahara/data.js'),out=path.join(path.dirname(H),'sekigahara-3d-map','index.html');
const {UNITS,SCENES,MARKS,PLACES,FLAGS,MOTIF,TERRAIN,CUTS}=vm.runInNewContext([terr,flags,data].join('\n')+'\n;({UNITS,SCENES,MARKS,PLACES,FLAGS,MOTIF,TERRAIN,CUTS})');
const err=[],ids=new Set(UNITS.map(u=>u.id)),[x0,x1,y0,y1]=TERRAIN.core.b;
if(ids.size!==UNITS.length)err.push('部隊の id が重複');
for(const u of UNITS){for(const [th,v] of [['通説',u],['新説',{...u,...u.b}]]){const a=`${u.n}（${th}）`;
  v.path.forEach((p,i)=>{if(p[1]+136<x0||p[1]+136>x1||p[2]+35<y0||p[2]+35>y1)err.push(`${a}: ${p} は範囲外`);if(i&&p[0]<=v.path[i-1][0])err.push(`${a}: 時刻が進んでいない ${v.path[i-1][0]} → ${p[0]}`);if(i){const d=Math.hypot((p[1]-v.path[i-1][1])*90.85,(p[2]-v.path[i-1][2])*110.95),s=d/(p[0]-v.path[i-1][0]);if(s>9)err.push(`${a}: ${p[0]}時 速すぎる 時速${s.toFixed(1)}km`);}});
  (v.eng||[]).forEach((e,i)=>{if(!ids.has(e[2]))err.push(`${a}: 相手 ${e[2]} がない`);if(e[1]<=e[0]||(i&&e[0]<v.eng[i-1][1]))err.push(`${a}: 戦う時間が逆`);});}
  if(!u.fl.startsWith('t:')&&!FLAGS[u.fl])err.push(`${u.n}: 旗 ${u.fl} がない`);for(const k of ['n','side','tr','place','txt'])if(!u[k])err.push(`${u.id}: ${k} がない`);}
for(const k of Object.keys(FLAGS))if(FLAGS[k].m&&!MOTIF[FLAGS[k].m])err.push(`旗 ${k} の紋がない`);
for(const k of 'ab')SCENES[k].forEach((s,i)=>{if(i&&s.t<=SCENES[k][i-1].t)err.push(`場面「${s.ti}」の時刻`);});
for(const th of 'ab')for(const [t0,t1,id] of CUTS[th]){const u=UNITS.find(u=>u.id===id),E=u&&((th==='b'&&u.b&&u.b.eng)||u.eng)||[];if(!E.some(e=>e[0]<=t0&&e[1]>=t1))err.push(`寄る時間帯 ${th} ${t0} ${id}: その間ずっと戦ってはいない`);}
if(err.length){err.forEach(e=>console.error('  誤り '+e));process.exit(1);}
const doc=`<!DOCTYPE html>
<!--
このファイルは sengoku-3d-engine/build-sekigahara.mjs で自動で組み立てたもの。直接編集せず sengoku-3d-engine/sekigahara/ を直す

AI Model: Claude Opus 5.6
User Prompt: 関ケ原の一日を作ってみよう
AI Approach: 外部ライブラリなしの WebGL2。国土地理院の標高タイルを加工した地形の上で、35隊の動きを時刻から計算する。霧と日ざしも時刻で変わる。標高データから見通しを計算し、武将の陣からの眺めを再現する
Implementation Intent: 関ヶ原の戦いを一日の時間の流れとして見せる。「だれに何が見えていたか」と、通説・新説の違いを、同じ地図の上で確かめられるようにする
地形の出典: 国土地理院ウェブサイト「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」 https://maps.gsi.go.jp/development/ichiran.html （PDL1.0 https://www.digital.go.jp/resources/open_data/public_data_license_v1.0 ）を加工して作成
-->
`;
const hours=[4,6,8,10,12,14,16].map(h=>`<span style="left:${(h-4)/13*100}%">${h}時</span>`).join('');
const html=doc+rd('sekigahara/page.html').replace('<!--HOURS-->',()=>hours).replace('/*SCRIPT*/',()=>["'use strict';",terr,flags,data,rd('sekigahara/app.js')].join('\n\n'))+'\n';
const old=fs.existsSync(out)?fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n'):null;
if(process.argv.includes('--check')){console.log(old===html?'OK':'古い');process.exit(old===html?0:1);}
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);console.log('書き出し',out,Math.round(html.length/1024)+'KB','隊',UNITS.length,'東',UNITS.filter(u=>u.side==='東軍').reduce((a,u)=>a+u.tr,0),'西',UNITS.filter(u=>u.side==='西軍').reduce((a,u)=>a+u.tr,0));
