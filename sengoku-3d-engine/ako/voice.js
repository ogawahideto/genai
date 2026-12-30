/* 録音済みの声（VOICEVOX:青山龍星）。VOICE[場面+x|y] = [[mp3, 秒],…]。src/narration.js の、文を渡して読ませる所だけを差し替える */
const VA=new Audio(),VREF=new Map(),vsec=k=>(VOICE[k]||[]).reduce((n,c)=>n+c[1],0);VA.preload='auto';
const vurl=c=>{if(!VREF.has(c)){const b=atob(c[0]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);VREF.set(c,URL.createObjectURL(new Blob([u],{type:'audio/mpeg'})));}return VREF.get(c);};
NAR.ok=()=>true;
// 声はもともと早口なので、早送りでも1.1倍まで
NAR.spd=function(){return this.quick()?1.1:1;};
NAR.left=function(){if(!this.busy)return 0;let n=0;for(let i=this.k;i<this.L.length;i++)n+=this.L[i][1];return Math.max(0,n-(VA.currentTime||0))/this.spd();};
NAR.load=function(){this.key=NARH.key();this.L=VOICE[this.key]||[];this.k=0;};
NAR.say=function(){const id=++this.id;if(this.k>=this.L.length){this.halt();return;}const c=this.L[this.k],ng=()=>{if(id===this.id){this.k=this.L.length;this.halt();}};this.busy=true;
  // 声が始まらないときに、時計が止まったままにならないように
  this.lim=performance.now()+8000;VA.onplaying=()=>{if(id===this.id)this.lim=performance.now()+4000+c[1]*1500;};VA.onended=()=>{if(id===this.id){this.k++;this.say();}};VA.onerror=ng;
  VA.src=vurl(c);VA.volume=this.vol;VA.defaultPlaybackRate=VA.playbackRate=this.spd();VA.play().catch(ng);};
NAR.halt=function(){this.id++;this.busy=false;VA.pause();};
