// 「初日の出を追いかけて」を組み立てる： node build-hinode.mjs [--check]
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const H=path.dirname(fileURLToPath(import.meta.url)),rd=f=>fs.readFileSync(path.join(H,f),'utf8').replace(/\r\n/g,'\n').trim(),out=path.join(path.dirname(H),'hatsuhinode-3d','index.html');
const terrain=rd('hinode/terrain.js'),terrain2=rd('hinode/terrain2.js'),pathjs=rd('hinode/path.js'),scenes=rd('hinode/scenes.js');
const X=vm.runInNewContext([terrain,pathjs,scenes,';({SCENES,RISES,RN,RW,WA,WE,WT,E0,hm,rise,route})'].join('\n'),{atob}),{SCENES,RISES}=X,err=[];
SCENES.forEach((c,i)=>{const n=SCENES[i+1];if(n&&n.s<c.s)err.push(`${c.ti}: 地点の順`);if(!c.x||!c.v)err.push(`${c.ti}: 文がない`);});
if(RISES.length+2!==9)err.push(`日の出が ${RISES.length+2} 回`);if(X.WA[X.RN-1]>X.rise(...X.route(X.RN-1)))err.push('与那国島の日の出に間に合わない');
// 日の出に会う場面が、題や語りの回数と合うか
const N='一 二 三 四 五 六 七 八 九 十 十一 十二'.split(' ');RISES.forEach((v,k)=>{if(!k)return;const c=SCENES.find((c,i)=>!c.w&&v>=c.s&&v<SCENES[i+1].s);if(!c||!c.ti.includes(N[k]+'回目')||!c.v.includes(N[k]+'回目'))err.push(`${k+1}回目 ${v}km が ${c&&c.ti} に入る`);});
const V={},lf=path.join(H,'hinode/voice/list.json');if(fs.existsSync(lf)){const L=JSON.parse(fs.readFileSync(lf,'utf8'));SCENES.forEach((c,i)=>{const e=L.find(q=>q.v===c.v);if(!e)err.push(`${c.ti}: 声がない（文を変えたら録り直す）`);else V[i]=[fs.readFileSync(path.join(H,'hinode/voice',e.f)).toString('base64'),e.d];});}else console.warn('声はまだない');
if(err.length){err.forEach(e=>console.error('  誤り '+e));if(!process.argv.includes('--force'))process.exit(1);}
const doc=`<!DOCTYPE html>
<!--
このファイルは sengoku-3d-engine/build-hinode.mjs で自動で組み立てたもの。直接編集せず sengoku-3d-engine/hinode/ を直す

AI Model: Claude Opus 5.6
User Prompt: 日本列島の海岸線を歩いて、初日の出を見続けるアプリとそれを動画にできる？もちろん太陽に合わせて西に移動しないといけばいいのだけど、地形によって一旦東に行かないといけなくて、太陽が昇ったり沈んだりするのも面白い。地形をちゃんと描いてね → ５回しか見られないの？ → 初日の出を見るときは、ズームアップしてリアルな画角にして、高さも強調しないで。動くときは今のような引きでよい → 山に隠れても待てば日が昇る。引きで歩いているときに太陽が沈んだら、そこで止まる。細かな山の凹凸で何度も止まらない。山から昇る日の出も無視しない → 北海道で止まりすぎて太陽に追いつかない。日が沈んだときに一度立ち止まり、以降は水平線から昇る時間を目安に歩くことを説明する → 神崎鼻で九州本土で最西端だと説明しつつも、橋で渡れる西をめざすと説明して、平戸島の西の端まで行って日の出をみる。さらに終わったと思わせて、ヘリコプターで与那国島へ飛び、本当のエンディングを迎える
AI Approach: 外部ライブラリなしの WebGL2。国土地理院の標高タイルから約500mの日本列島と海岸線の道を作り、2027年1月1日の太陽の位置を場所と時刻から計算する。水平線・空の色・山のかげ・日の当たる高さを、その計算からその場で描く
Implementation Intent: 西へ急ぐと日が沈み、海岸が東や南へ戻るとまた昇る。日本列島の形と地球の自転を、初日の出を追う旅で体感できるようにする
地形の出典: 国土地理院ウェブサイト「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」 https://maps.gsi.go.jp/development/ichiran.html （PDL1.0 https://www.digital.go.jp/resources/open_data/public_data_license_v1.0 ）を加工して作成
声: VOICEVOX:青山龍星
-->
`;
const html=doc+rd('hinode/page.html').replace('/*SCRIPT*/',()=>["'use strict';",terrain,terrain2,pathjs,scenes,...(Object.keys(V).length?['const VOICE='+JSON.stringify(V)+';']:[]),rd('hinode/gl.js'),rd('hinode/main.js')].join('\n\n'))+'\n',old=fs.existsSync(out)?fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n'):null;
if(process.argv.includes('--check')){console.log('hinode',old===html?'OK':'古い');process.exit(old===html?0:1);}
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);console.log('書き出し',out,Math.round(html.length/1024)+'KB','場面',SCENES.length,'日の出',RISES.length+2);
