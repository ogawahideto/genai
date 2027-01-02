/* ---- 語り部 ---- 画面の下の隅に小さく出す話し手。始まりと終わりだけ大きくなる
   使う側が KTH を用意する： show() 出すか / big() 大きくするか / mood() 表情 / foot() [右端, 足もとの高さ]（画面の右と下からの距離） */
const KT={on:true,N:new Narrator(),A:new Actor(),c:null,L:null,t:0,h:0,o:0,y:null,x:null,q:9,
  // 読み上げの一文ごとに口の時刻表を用意する。録画では、声に合わせた正確な表（window.KTL）を優先する
  hook(){const say=NAR.say,me=this;NAR.say=function(){say.call(this);const u=this.ut;if(!this.busy||!u||u.kt)return;u.kt=1;const s=u.onstart,x=window.KTL?.[u.text];me.L=null;u.onstart=e=>{s?.(e);if(NAR.ut!==u)return;me.L=x||textTL(u.text);me.k=x?1:(u.rate||1)*.94;me.t=0;me.len=me.L.at(-1)[0]+.1;me.x0=!!x;};};},
  step(dt){const C=this.c||(this.hook(),this.c=Object.assign(document.createElement('canvas'),{id:'kt'}),this.c.setAttribute('aria-hidden','true'),document.body.append(this.c),this.c),W=innerWidth,H=innerHeight,show=this.on&&KTH.show();
    this.o+=((show?1:0)-this.o)*(1-Math.exp(-dt/.16));if(this.o<.02&&!show){C.style.display='none';this.h=0;return;}
    const small=H>W?clamp(H*.135,92,260):clamp(H*.25,118,300),T=KTH.big()?clamp(Math.min(H*.5,W*.56),small,900):small,[r,b]=KTH.foot(),e=this.h?1-Math.exp(-dt/.32):1;this.h+=(T-this.h)*e;this.x=this.x==null?r:this.x+(r-this.x)*e;this.y=this.y==null?b:this.y+(b-this.y)*e;
    let v='-',en=0;if(NAR.busy&&this.L){this.t+=dt*this.k;v=mouthAt(this.L,this.x0?this.t+.065:this.t%this.len);en=v==='-'?0:.5+.35*Math.abs(Math.sin(this.t*4.3));}
    this.A.mood=KTH.mood();const s=this.A.step(dt,v,en),d=Math.min(2,devicePixelRatio||1),h=this.h,w=h/1.15,M=Math.ceil(T/40)*40;
    // 大きさが変わるあいだも、描く画素数は行き先に合わせて固定する
    const ph=Math.round(Math.max(M,this.M||0)*d),pw=Math.round(ph/1.15);if(Math.abs(h-T)<1)this.M=M;else this.M=Math.max(M,this.M||0);if(C.height!==ph||C.width!==pw){C.height=ph;C.width=pw;}
    C.style.cssText=`display:block;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;right:${this.x.toFixed(1)}px;bottom:${this.y.toFixed(1)}px;opacity:${this.o.toFixed(2)}`;
    const g=C.getContext('2d');g.clearRect(0,0,pw,ph);this.N.draw(g,(pw-ph/1.15)/2,0,ph,s);}};
