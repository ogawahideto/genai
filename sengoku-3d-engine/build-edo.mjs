// 「江戸・東京四百年」を組み立てる： node build-edo.mjs [--check]
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';import {yomi} from './yomi.mjs';
const H=path.dirname(fileURLToPath(import.meta.url)),rd=f=>fs.readFileSync(path.join(H,f),'utf8').replace(/\r\n/g,'\n').trim(),out=path.join(path.dirname(H),'edo-tokyo-3d','index.html');
// 京都二千年と共通の部品は、必要な所だけ取り出して使う
const part=(f,a,b)=>{const s=rd(f),i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0)throw new Error(`${f} に ${i<0?a:b} がない`);return s.slice(i,j).trim();};
// 語り（v）だけに、共通の読みがな辞書を使う
const scenes=rd('edo/scenes.js').replace(/^ v:'([^']*)'/gm,(m,t)=>` v:'${yomi('`'+t+'`').slice(1,-1)}'`),{SCENES,DV}=vm.runInNewContext(scenes+'\n;({SCENES,DV})'),err=[];
SCENES.forEach((s,i)=>{const n=`${i+1}「${s.ti}」`;for(const k of ['x','v','len','yr'])if(!s[k])err.push(`${n}: ${k} がない`);if(!s.s&&!s.cam)err.push(`${n}: cam がない`);if(s.s&&(!s.cs||!s.p))err.push(`${n}: cs か p がない`);if(s.v.length>165)err.push(`${n}: 語りが長い（${s.v.length}字）`);if(s.s&&s.cs[s.cs.length-1][0]>s.len-DV+.7)err.push(`${n}: 舞台の視点が場面より長い`);const p=SCENES[i-1];if(p&&!s.all&&i>1&&s.yr[0]<p.yr[0]&&s.f!=='shinsai')err.push(`${n}: 年が前の場面より古い`);});
if(err.length){err.forEach(e=>console.error('  誤り '+e));process.exit(1);}
const doc=`<!DOCTYPE html>
<!--
このファイルは sengoku-3d-engine/build-edo.mjs で自動で組み立てたもの。直接編集せず sengoku-3d-engine/edo/ を直す

AI Model: Claude Opus 5.6
User Prompt: 江戸・東京にしよう。江戸は川の流れが全く異なるので、そこを十分に注意して作りたいが、それができるとインパクトあると思う
AI Approach: 外部ライブラリなしの WebGL2。明治の中ごろと今の水面を実際の地図から取り、そのあいだと、それより前を「掘る・曲げる・埋める」工事の年表でつなぐ。年を決めると、その年の川・堀・海岸がその場で描かれ、水でない所にだけ家が建つ
Implementation Intent: 東京が、川と海をつくりかえて生まれた街であることを、同じ場所を見つづけて分かるようにする
地形の出典: 国土地理院ウェブサイト「地理院タイル（標高タイル（基盤地図情報数値標高モデル）、明治期の低湿地、淡色地図）」と「地理院地図Vector（提供実験）」の線路・駅名 https://maps.gsi.go.jp/development/ichiran.html （PDL1.0 https://www.digital.go.jp/resources/open_data/public_data_license_v1.0 ）を加工して作成
-->
`;
const html=doc+rd('edo/page.html').replace('/*SCRIPT*/',()=>["'use strict';",rd('edo/terrain.js'),scenes,rd('ako/core.js'),rd('kyoto/men.js'),part('kyoto/stages.js','/* ---- 事件の舞台','/* ==== 舞台をつくる'),'const MAKE={},ACT={},FLASH=[],SMK=[];',part('kyoto/stages.js','/* ==== 人を動かす','const ACT={'),part('kyoto/stages.js','const world=','\n'),rd('edo/water.js'),rd('edo/city.js'),rd('edo/rail.js'),rd('edo/railmap.js'),rd('src/narration.js'),rd('katari/chara.js'),rd('katari/actor.js'),rd('katari/overlay.js'),rd('edo/main.js')].join('\n\n'))+'\n',old=fs.existsSync(out)?fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n'):null;
if(process.argv.includes('--check')){console.log('edo',old===html?'OK':'古い');process.exit(old===html?0:1);}
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);console.log('書き出し',out,Math.round(html.length/1024)+'KB','場面',SCENES.length);
