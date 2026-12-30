// 「京都二千年」を組み立てる： node build-kyoto.mjs [--check]
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';import {yomi} from './yomi.mjs';
const H=path.dirname(fileURLToPath(import.meta.url)),rd=f=>fs.readFileSync(path.join(H,f),'utf8').replace(/\r\n/g,'\n').trim(),out=path.join(path.dirname(H),'kyoto-2000-3d','index.html');
// 語り（v）だけに、共通の読みがな辞書を使う
const scenes=rd('kyoto/scenes.js').replace(/^ v:'([^']*)'/gm,(m,t)=>` v:'${yomi('`'+t+'`').slice(1,-1)}'`),{SCENES,DV}=vm.runInNewContext(scenes+'\n;({SCENES,DV})'),err=[];
SCENES.forEach((s,i)=>{const n=`${i+1}「${s.ti}」`;for(const k of ['x','v','len','yr'])if(!s[k])err.push(`${n}: ${k} がない`);if(!s.s&&!s.cam)err.push(`${n}: cam がない`);if(s.s&&(!s.cs||!s.p))err.push(`${n}: cs か p がない`);if(s.v.length>165)err.push(`${n}: 語りが長い（${s.v.length}字）`);if(s.s&&s.cs[s.cs.length-1][0]>s.len-DV+.7)err.push(`${n}: 舞台の視点が場面より長い`);const p=SCENES[i-1];if(p&&!s.all&&s.yr[0]<p.yr[0])err.push(`${n}: 年が前の場面より古い`);});
if(err.length){err.forEach(e=>console.error('  誤り '+e));process.exit(1);}
const doc=`<!DOCTYPE html>
<!--
このファイルは sengoku-3d-engine/build-kyoto.mjs で自動で組み立てたもの。直接編集せず sengoku-3d-engine/kyoto/ を直す

AI Model: Claude Opus 5.6
User Prompt: 京都で起きた事件を二千年？にわたって振り返るのはどう？栄枯盛衰がビジュアルに分かるやつ → 主要な事件のときは、クローズアップして、赤穂浪士のときのように動くといいね
AI Approach: 外部ライブラリなしの WebGL2。盆地を約90mの区画に分け、年ごとの家並みの密さと大火の範囲から、区画ごとに家を建て、燃やし、また建てる。11の事件は、街の上から現場の舞台へ近づき、時刻の表に沿って人が動く。下の波は、描いている家並みの量をそのまま高さにしたもの
Implementation Intent: 都市の栄枯盛衰を、同じ場所を見つづけることで、目で分かるようにする
地形の出典: 国土地理院ウェブサイト「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」 https://maps.gsi.go.jp/development/ichiran.html （PDL1.0 https://www.digital.go.jp/resources/open_data/public_data_license_v1.0 ）を加工して作成
-->
`;
const html=doc+rd('kyoto/page.html').replace('/*SCRIPT*/',()=>["'use strict';",rd('kyoto/terrain.js'),scenes,rd('ako/core.js'),rd('kyoto/men.js'),rd('kyoto/stages.js'),rd('kyoto/city.js'),rd('src/narration.js'),rd('kyoto/main.js')].join('\n\n'))+'\n',old=fs.existsSync(out)?fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n'):null;
if(process.argv.includes('--check')){console.log('kyoto',old===html?'OK':'古い');process.exit(old===html?0:1);}
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);console.log('書き出し',out,Math.round(html.length/1024)+'KB','場面',SCENES.length);
