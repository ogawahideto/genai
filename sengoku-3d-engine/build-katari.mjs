// 「語り部」を組み立てる： node build-katari.mjs [--check]
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const H=path.dirname(fileURLToPath(import.meta.url)),rd=f=>fs.readFileSync(path.join(H,'katari',f),'utf8').replace(/\r\n/g,'\n').trim(),out=path.join(path.dirname(H),'ikemen-narrator','index.html');
const html=rd('page.html').replace('/*PARTS*/',()=>['chara.js','actor.js','ear.js'].map(rd).join('\n')).replace('/*VOICES*/',()=>JSON.stringify(JSON.parse(rd('voices.json'))))+'\n',old=fs.existsSync(out)?fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n'):null;
if(process.argv.includes('--check')){console.log('katari',old===html?'OK':'古い');process.exit(old===html?0:1);}
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);console.log('書き出し',out,Math.round(html.length/1024)+'KB');
