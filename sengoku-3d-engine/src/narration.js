/* ---- 語り ---- ブラウザの読み上げを使う。生涯もの・一日もので共通
   使う側が NARH を用意する： key() いまの場面の印 / text(key) 読む文 / playing() 再生中か / sp() 再生の速さ / ui() ボタンの表示を直す */
const TTS=window.speechSynthesis,NAR={on:false,key:null,L:[],k:0,busy:false,id:0,lim:0,ut:null,vol:1,rate:1.18,pl:false,
  ja(){return TTS?TTS.getVoices().filter(v=>/^ja/i.test(v.lang)):[];},
  // 日本語の声がないと分かっているときだけ false（一覧がまだ届かない端末では試してみる）
  ok(){return !!TTS&&(!TTS.getVoices().length||this.ja().length>0);},
  // 男性の声を先に探し、なければ自然な声から選ぶ
  pickV(){const w=[/Keita|圭太/i,/Naoki|Daichi|直紀|大智/i,/Otoya|Hattori/i,/Ichiro|一郎/i,/x-ja[cd]/i,/\bmale\b|男性/i,/Natural|Online/i,/Google/i,/Enhanced|Premium|拡張|プレミアム/i,/Kyoko|O-ren/i],V=this.ja();for(const r of w){const v=V.find(v=>r.test(v.name));if(v)return v;}return V.find(v=>v.default)||V[0]||null;},
  // 声は×2で1.2倍、×4で1.5倍。どの速さでも、読み終わりを場面の終わりで待つ
  quick(){return NARH.sp()>1;},spd(){return this.rate*(NARH.sp()>2?1.5:this.quick()?1.2:1);},
  left(){if(!this.busy)return 0;let n=0;for(let i=this.k;i<this.L.length;i++)n+=this.L[i].length;return n*.19/this.spd();},
  // 一文ずつ渡し、止めたら次はその文の頭から読む
  load(){this.key=NARH.key();this.L=(NARH.text(this.key)||'').match(/[^。]+。?」?。?/g)||[];this.k=0;},
  say(){const id=++this.id;if(this.k>=this.L.length){this.halt();return;}const u=this.ut=new SpeechSynthesisUtterance(this.L[this.k]),v=this.pickV();u.lang='ja-JP';if(v)u.voice=v;u.rate=this.spd();u.pitch=.95;u.volume=this.vol;this.busy=true;
    // 声が始まらない・終わりの知らせが来ない端末で、時計が止まったままにならないように
    this.lim=performance.now()+8000;u.onstart=()=>{if(id===this.id)this.lim=performance.now()+4000+u.text.length*400;};
    u.onend=()=>{if(id===this.id){this.k++;this.say();}};u.onerror=()=>{if(id===this.id){this.k=this.L.length;this.halt();}};TTS.speak(u);},
  halt(){this.id++;this.busy=false;if(TTS&&(TTS.speaking||TTS.pending))TTS.cancel();},
  // 場面を選んだとき。止まっていても、その場面を読む
  cue(){if(!this.on)return;this.halt();this.load();this.say();},
  // 毎コマ。場面が変われば読み始め、停止すれば黙る
  go(){const p=NARH.playing(),was=this.pl;this.pl=p;if(!this.on||document.hidden)return;if(was&&!p)this.halt();if(this.busy&&performance.now()>this.lim){this.k=this.L.length;this.halt();}
    if(this.key!==NARH.key()){this.halt();if(p){this.load();this.say();}}else if(p&&!this.busy&&this.k<this.L.length)this.say();},
  wait(){return this.busy;},
  // 残り時間が語りより短いとき、時計をゆるめる割合（早送りではゆるめない）
  slow(rem){return this.wait()&&!this.quick()?clamp(rem/Math.max(.1,this.left()),.3,1):1;},
  toggle(){if(!this.on&&!this.ok())return;this.on=!this.on;if(this.on)this.cue();else this.halt();NARH.ui();}};
addEventListener('pagehide',()=>NAR.halt());document.addEventListener('visibilitychange',()=>{if(document.hidden)NAR.halt();});
if(TTS&&TTS.addEventListener)TTS.addEventListener('voiceschanged',()=>NARH.ui());
