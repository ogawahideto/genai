// 語りの文の読みがな。voice/yomi.js の辞書で、長い語から順に置き換える
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const D=vm.runInNewContext(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'voice/yomi.js'),'utf8')+';YOMI');
const RE=new RegExp(Object.keys(D).sort((a,b)=>b.length-a.length).join('|'),'g');
// 注釈（先頭の /* */）は置き換えない
export const yomi=src=>src.replace(/`[^`]*`/g,t=>t.replace(RE,k=>D[k]).replace(/([ァ-ヶー])城/g,'$1ジョウ'));
