// A Christmas Letter. One unit is about ten centimetres.
// Geometry helpers adapted from snow-globe-infinity.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('scene');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) {
    $("error").textContent="WebGL 2 が必要です";
    return;
  }
  const { sin, cos, sqrt, hypot, PI, exp, abs, max, min } = Math;
  const tau = 2 * PI;
  const clamp = (x, a, b) => min(b, max(a, x));
  let seed = 54779;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const range = (a, b) => a + (b - a) * rand();
  function program(vertex, fragment) {
    const prog = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(prog, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
    return prog;
  }
  const mul=(p,k)=>p.map(x=>x*k);
  let vertices=[];
  const plus=(p,q)=>p.map((v,i)=>v+q[i]);
  const sub=(p,q)=>p.map((v,i)=>v-q[i]);
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const unit=a=>mul(a,1/(hypot(...a)||1));
  let origin=[0,0,0], angle=0;
  function turn([x,y,z],a=angle) {
    return [x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)];
  }
  const world=p=>plus(origin,turn(p));
  function vertex(p,n,c,m) {
    vertices.push(...world(p),...turn(n),...c,m);
  }
  function tri(a,b,c,col,m=0,na,nb,nc) {
    if(!na) na=unit(cross(sub(b,a),sub(c,a)));
    vertex(a,na,col,m); vertex(b,nb||na,col,m); vertex(c,nc||na,col,m);
  }
  function quad(a,b,c,d,col,m,na,nb,nc,nd) {
    tri(a,b,c,col,m,na,nb,nc);
    tri(a,c,d,col,m,na,nc,nd);
  }
  function box(p,w,h,d,col,m=0,rot=0) {
    const points=[];
    for(const z of [-d/2,d/2]) for(const y of [-h/2,h/2]) for(const x of [-w/2,w/2]) {
      points.push(plus(p,[x*cos(rot)-y*sin(rot),y*cos(rot)+x*sin(rot),z]));
    }
    for(const face of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]]) {
      quad(...face.map(i=>points[i]),col,m);
    }
  }
  function lathe(p,profile,col,m=0,steps=18) {
    for(let j=1;j<profile.length;j++) {
      const [r,y]=profile[j-1], [R,Y]=profile[j];
      const normal=a=>unit([(Y-y)*sin(a),r-R,(Y-y)*cos(a)]);
      const at=(a,r,y)=>plus(p,[r*sin(a),y,r*cos(a)]);
      for(let i=0;i<steps;i++) {
        const a=tau*i/steps,b=tau*(i+1)/steps;
        quad(at(a,r,y),at(b,r,y),at(b,R,Y),at(a,R,Y),col,m,normal(a),normal(b),normal(b),normal(a));
      }
    }
  }
  function ball(p,w,h,d,col,m=0,steps=9) {
    const norm=(a,b)=>[cos(b)*sin(a),sin(b),cos(b)*cos(a)];
    const at=n=>plus(p,[n[0]*w,n[1]*h,n[2]*d]);
    for(let i=0;i<steps;i++) for(let j=0;j<steps/2;j++) {
      const a=i*tau/steps,b=(i+1)*tau/steps;
      const l=PI*(j/Math.ceil(steps/2)-.5),u=l+PI/Math.ceil(steps/2);
      const ns=[norm(a,l),norm(b,l),norm(b,u),norm(a,u)];
      quad(...ns.map(at),col,m,...ns);
    }
  }
  function rod(a,b,r,col,m=0,end=r,steps=6) {
    const v=unit(sub(b,a)),u=unit(cross(v,abs(v[1])>.95?[0,0,1]:[0,1,0])),w=cross(v,u);
    const vec=t=>plus(mul(u,cos(t)),mul(w,sin(t)));
    for(let i=0;i<steps;i++) {
      const l=vec(tau*i/steps),h=vec(tau*(i+1)/steps);
      quad(plus(a,mul(l,r)),plus(a,mul(h,r)),plus(b,mul(h,end)),plus(b,mul(l,end)),col,m,l,h,h,l);
    }
  }
  function buffers(data,stride,layout,usage=gl.STATIC_DRAW) {
    const vao=gl.createVertexArray(), vbo=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),usage);
    let off=0;
    layout.forEach((n,i)=>{
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,off*4);
      off+=n;
    });
    return {vao,vbo,count:data.length/stride};
  }

  const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
  const mix=(a,b,t)=>a+(b-a)*t;
  const lerp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
  const rgb=h=>[16,8,0].map(i=>((h>>i)&255)/255);
  const ink=rgb(0x163839), gold=rgb(0xe9ac56), bone=rgb(0xffebbe), leaf=rgb(0x50703b);
  const rose=rgb(0xdc5165), dark=rgb(0x342025), white=rgb(0xfff5e1), blue=rgb(0x347675);
  const duration=30, frameRate=30;
  const batches=[];
  function save(group,pivot=0) {
    batches.push({...buffers(vertices,10,[3,3,3,1]),group,pivot});
    vertices=[];
  }
  // Geometry is measured on unfolded sheets. A parallelogram linkage tips
  // each silhouette up from its own score line as the lid opens.
  const bulb=[-2.70,1.855,-.914];
  const lampGL=`const vec3 bulb=vec3(${bulb});`;
  const vs=lampGL+`
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 norm;
    layout(location=2) in vec3 tint;
    layout(location=3) in float material;
    uniform vec3 eye,rightV,upV,forwardV,offset;
    uniform vec2 projection;
    uniform vec2 jitter;
    uniform float hinge,fold,pivot,time,lightPass;
    uniform highp int part;
    out vec3 p,n,c,local;
    flat out highp int m;
    out vec4 lightClip;
    void main(){
      local=pos; p=pos;n=norm;c=tint;m=int(material+.1);
      if(part==2){
        float a=cos(hinge),b=sin(hinge);
        p.yz=mat2(a,-b,b,a)*p.yz;
        n.yz=mat2(a,-b,b,a)*n.yz;
        p.y+=.023;
      }
      if(part==3){
        float a=sin(fold),b=cos(fold);
        p.yz=vec2(a*p.y,b*p.y+pivot+(p.z-pivot)*a);
        n.yz=mat2(a,b,-b,a)*n.yz;
      }
      if(part>=1 && part<=3)p+=offset;
      if(part==5){
        float nod=.052*smoothstep(20.,24.9,time);
        float breath=.021*sin(1.79*time);
        float neck=smoothstep(2.46,3.19,p.y);
        float turn=nod*neck;
        p.yz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*(p.yz-vec2(2.69,4.04))+vec2(2.69,4.04);
        p.y+=breath*smoothstep(1.,2.28,p.y);
      }
      if(part==4){
        float t=time-7.7;
        // All four corners of a flake share one trajectory and wrap together.
        p.y=.04+mod(tint.y-(.31+.085*sin(pos.z*25.))*t,2.86);
        p.x+=.07*t+.14*sin(t*1.9+pos.z*9.);
        p.z+=.14*cos(t*2.+tint.y*3.);
        p+=rightV*norm.x+upV*norm.y;
        local.xy=norm.xy/tint.x;
      }
      if(part==7){
        vec3 lateral=normalize(cross(vec3(0.,1.,0.),eye-c));
        p=c+lateral*local.x+vec3(0.,local.y,0.);
      }
      vec3 d=p-eye;
      float z=dot(d,forwardV);
      // Perspective depth map projected from the bulb toward the writing surface.
      vec3 axis=normalize(vec3(.60,-.72,.35));
      vec3 across=normalize(cross(axis,vec3(0.,1.,0.)));
      vec3 ray=p-bulb;
      float depth=dot(ray,axis);
      lightClip=vec4(.48*dot(ray,across),.48*dot(ray,cross(across,axis)),1.020202*depth-.363636,depth);
      gl_Position=lightPass>0.?lightClip:vec4(vec2(dot(d,rightV),dot(d,upV))*projection,z*1.001-.128,z);
      if(lightPass==0.)gl_Position.xy+=jitter*z;
      if(lightPass>0.&&m>=30) gl_Position=vec4(0.,0.,2.,1.);
    }`;
  const noiseGL=`
    float hash(vec2 p){
      vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float fb(vec2 p){
      return .56*noise(p)+.26*noise(p*2.1)+.13*noise(p*4.2)+.05*noise(p*8.4);
    }
    float sq(vec2 v){return dot(v,v);}
  `;
  // Keep the parcels and books clear of the moving cover and wrist.
  const berry=rgb(0xb31822);
  const parcels=[[-4.11,-3.45,.94,.61,ink,0],[3.29,-3.68,1.096,.585,berry,.833]];
  const model=program(vs,lampGL+noiseGL+`
    in vec3 p,n,c,local;
    in vec4 lightClip;
    flat in highp int m;
    uniform highp int part;
    uniform vec3 eye,offset,gate;
    uniform vec2 size;
    uniform float bloom,time,fold;
    uniform sampler2D cover,wall,inside,atlas;
    uniform highp sampler2DArray ornaments;
    uniform highp sampler2DShadow shadows;
    out vec4 color;
    vec3 pattern(vec2 tile,vec2 st){
      vec2 dx=dFdx(st),dy=dFdy(st);
      // Account for the atan seam on cylindrical surfaces.
      return textureGrad(ornaments,vec3(st,tile.x+2.*tile.y),dx-round(dx),dy-round(dy)).rgb;
    }
    // Project the three drifting plumes onto planes through the tea.
    // All phases complete an integer number of turns in one loop.
    vec4 vapour(){
      float x=local.x,h=local.y,id=local.z;
      float phase=time*(6.2831853/30.);
      float travel=h*5.3-phase*(17.+id);
      float curl=sin(travel+id*3.2)+.52*sin(travel*2.+phase*6.+id*1.7);
      float axis=h*(.089*sin(phase*4.-.9*h)+.073*curl);
      // A circular noise path advects finer eddies upward without a time seam.
      vec2 flow=vec2(cos(.64*h*5.-phase*11.),sin(.64*h*5.-phase*11.));
      vec2 uv=vec2(x*4.9,h*1.8)+flow*1.42+id*23.;
      float eddy=fb(uv+1.55*fb(uv*.78))-.5;
      float d=x-axis-(.057+.27*h)*eddy;
      float width=.041+.075*h+.013*sin(travel+id);
      float envelope=smoothstep(.012,.148,h)*(1.-smoothstep(.36,1.19+.092*id,h));
      float strand=exp(-d*d/(width*width));
      float veil=exp(-d*d/(6.*width*width));
      float density=(.152*strand+.053*veil)*envelope*(.75+.21*sin(travel+2.*id)+eddy*.74);
      return vec4(.966,.947,.921,density*(1.-smoothstep(.46,.69,abs(x))));
    }
    float shade(vec3 N,vec3 L){
      if(lightClip.w<=.18)return 1.;
      vec3 q=lightClip.xyz/lightClip.w;
      float fade=1.-smoothstep(.84,.997,max(abs(q.x),abs(q.y)));
      if(fade<=0.)return 1.;
      q=.5+.5*q;
      float incidence=abs(dot(N,L));
      q.z-=(.00037+.00077*(1.-incidence))/lightClip.w;
      float s=0.;
      for(int i=0;i<16;i++){
        float a=float(i)*2.4;
        vec2 dir=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/16.);
        s+=texture(shadows,q+vec3(.0021*dir,0.));
      }
      return mix(1.,s/16.,fade);
    }
    void main(){
      if(part==7){color=vapour();return;}
      if(part==4){
        float reveal=smoothstep(7.71,8.69,time)*(1.-smoothstep(13.1,14.82,time));
        if(fract(4.71*local.z)>reveal||length(local.xy)>1.)discard;
        color=vec4(vec3(.81,.866,.946)+.14*(1.-length(local.xy)),1.);return;
      }
      vec3 v=normalize(eye-p),N=normalize(n);
      if(dot(N,v)<0.)N=-N;
      vec3 toLamp=bulb-p;
      vec3 L=normalize(toLamp);
      vec3 H=normalize(L+v);
      vec3 base=c;
      vec2 f=local.xy+local.z*vec2(.27,.85);
      float grit=hash(floor(f*720.));
      float patina=fb(f*42.);
      float k=smoothstep(-.15,.15,bloom-local.x*.35-local.y*.53-.16*noise(f*6.));
      if(m==33){
        float h=(p.y-bulb.y+.348)/.872;
        float a=atan(p.x-bulb.x,p.z-bulb.z);
        float flute=.5+.5*cos(a*48.);
        float weave=.025*cos(538.*h)+.022*cos(335.*a)+.032*(grit-.5);
        float hot=exp(-4.1*pow(abs(h-.44),2.))*(.71+.29*flute);
        float ribs=pow(.5+.5*cos(12.*a),16.);
        vec3 silk=mix(vec3(.94,.482,.178),vec3(1.2,1.004,.698),hot);
        silk*=.974+weave+.066*flute-.096*ribs;
        float bead=length(vec2(fract(a*48./6.283185+.5)-.5,(h-.112-.0275*cos(12.*a)*(1.-h))*8.));
        silk*=1.-.32*(1.-smoothstep(.088,.145,bead));
        color=vec4(silk,1.);return;
      }
      if(m==34){color=vec4(vec3(.51,.105,.035)*(.96+.075*grit),1.);return;}
      if(m==35){color=vec4(1.,.976,.797,1.);return;}
      if(m==32){
        // Broad reflections of the luminous shade on spun, slightly tarnished brass.
        vec3 R=reflect(-v,N);
        float stripe=pow(max(0.,dot(R,normalize(vec3(.36,.38,.84)))),8.);
        float room=.5+.5*sin(6.*atan(R.z,R.x)+1.2*R.y);
        vec3 metal=c*(.42+.59*max(0.,N.y)+.29*room+.12*patina);
        metal+=vec3(.96,.72,.36)*(stripe+.4*pow(max(0.,R.y),6.));
        metal+=vec3(.44,.477,.5)*pow(max(0.,dot(R,normalize(vec3(-.8,.28,-.5)))),18.);
        color=vec4(metal*(.96+.054*grit),1.);return;
      }
      if(m==31){
        // Panelled return wall, lit by the tree and the candles on the sill.
        vec2 uv=vec2(p.z+7.,p.y+3.);
        vec2 panel=abs(fract(uv/vec2(4.4,11.))-.5)*vec2(4.4,11.);
        float edge=min(2.2-panel.x,5.5-panel.y);
        vec3 paint=vec3(.137,.168,.116)*(.86+.23*patina);
        paint*=.63+.37*smoothstep(.08,.24,edge);
        paint+=vec3(.32,.236,.132)*exp(-abs(edge-.243)*44.);
        paint+=vec3(.097,.089,.049)*exp(-abs(edge-.34)*56.);
        paint+=vec3(.326,.153,.047)*exp(-.056*sq((p.yz-bulb.yz)*vec2(1.07,.88)));
        paint+=vec3(.57,.27,.08)*exp(-length(vec2(uv.x,p.y-.7))*.283);
        if(uv.y<.0)paint*=.52;
        color=vec4(paint,1.);return;
      }
      if(m==30){
        vec2 uv=vec2(.5+p.x/24.5,.5-(p.y-3.)/13.8);
        color=vec4(textureLod(wall,vec2(1.-abs(mod(uv.x,2.)-1.),uv.y),2.15).rgb,1.);return;
      }
      float sheen=.0,gloss=35.,metal=0.;
      float ambient=1.;
      vec3 emission=vec3(0.);
      if(m==1){
        vec2 uv=p.xz+vec2(0.,.042*noise(p.xz*vec2(1.,3.))+.06*sin(p.x*1.7+p.z));
        float grain=fb(uv*vec2(4.,155.));
        float ring=sin(183.*uv.y+13.*fb(uv*vec2(2.,15.)));
        base=mix(vec3(.153,.069,.053),vec3(.669,.421,.249),.76*grain+.26*fb(uv*vec2(.6,8.))+.07*ring);
        base*=.88+.12*noise(uv*vec2(15.,615.));
        base*=.72+.28*smoothstep(.0,.009,abs(fract(p.z*.79+.21)-.5));
        vec2 grainUV=1.-abs(mod(vec2(.5,.76)+p.xz/vec2(8.,4.),2.)-1.);
        base=mix(base,texture(atlas,.005+.49*grainUV).rgb*vec3(.82,.92,1.15),.65);
        sheen=.22;gloss=14.;
        vec2 q=max(abs(p.xz-offset.xz-vec2(0.,1.1))-vec2(1.65,1.1),0.);
        ambient*=1.-.78*exp(-length(q)*13.-offset.y*5.);
        ambient*=1.-.82*exp(-sq((p.xz-vec2(2.69,-.831))*1.67));
        ambient*=1.-.76*exp(-length(max(abs(p.xz-vec2(3.60,-3.72))-vec2(1.19,.741),0.))*13.);
        float j=clamp(floor((p.x+2.4)/.435+.5),0.,10.);
        vec2 spark=p.xz-vec2(.435*j-2.4,-3.83+.17*cos(j*1.706));
        emission+=vec3(1.,.441,.104)*(.37*exp(-sq(spark)*45.)+.125*exp(-sq(spark)*7.));
        float foot=length(p.xz-bulb.xz);
        ambient*=1.-.91*exp(-max(foot-.55,0.)*17.);
        emission+=vec3(.27,.119,.024)*exp(-sq((p.xz-bulb.xz)*.81))*smoothstep(.53,.81,foot);
        vec2 pen=p.xz-vec2(2.442,.751);
        vec2 axis=vec2(.403,.915);
        ambient*=1.-.58*exp(-length(pen-axis*clamp(dot(pen,axis),-.863,.793))*17.);
        vec2 letter=p.xz-vec2(-2.825,.69);
        letter=mat2(.943,-.333,.333,.943)*letter;
        ambient*=1.-.47*exp(-length(max(abs(letter)-vec2(.596,.895),0.))*45.);
        vec2 parcel=max(abs(p.xz-vec2(${parcels[0].slice(0,2)}))-vec2(.44,.32),0.);
        ambient*=1.-.87*exp(-length(parcel)*6.);
        emission+=vec3(1.,.74,.42)*.14*exp(-sq((p.xz+vec2(2.1,-.25))*vec2(1.,.43)))*grain;
      }
      if(m==2){
        base=texture(cover,vec2(.5+local.x/3.3,local.z/2.2)).rgb;
        metal=smoothstep(.36,.8,base.r)*smoothstep(.35,.65,base.g);
        base*=.948+.045*patina+.052*grit;
        float foil=dot(normalize(v+L),normalize(N+vec3(.044*patina,.0,.024*grit)));
        emission+=metal*vec3(.385,.211,.058)*pow(max(0.,foil),14.);
        emission+=metal*vec3(.75,.5,.19)*(.09+.39*pow(.5+.5*sin(p.x*2.+p.z*1.6+time*.66),6.));
      }
      if(m==3||m==4){
        vec2 q=local.xz;
        float edge=min(1.65-abs(q.x),min(2.2-q.y,q.y));
        base=vec3(.99,.903,.735)*(.93+.07*noise(q*66.));
        if(edge<.044)base=vec3(.023,.26,.26);
        if(abs(edge-.072)<.006||abs(edge-.098)<.0028){base=vec3(.93,.6,.21);metal=1.;}
        if(m==3&&edge>.105){
          float walk=abs(q.x)-.19-.10*q.y-.02*noise(q*65.);
          vec3 lawn=mix(vec3(.7,.815,.94),vec3(1.,1.,1.),fb(q*57.));
          vec3 path=mix(vec3(.55,.59,.62),vec3(1.,.908,.805),fb(q*50.));
          // Broken joints in the flagstones, edged with windblown snow.
          vec2 stone=q*vec2(4.2,7.65)+.063*fb(q*21.);
          stone.x+=.5*mod(floor(stone.y),2.);
          vec2 joint=.5-abs(fract(stone)-.5);
          float gap=min(joint.x*1.8,joint.y);
          path*=.859+.167*hash(floor(stone))+.09*patina;
          path*=.68+.32*smoothstep(.0,.042,gap);
          float powder=smoothstep(-.105,.035,walk+.11*fb(q*13.)-.047);
          path=mix(path,lawn,powder*.86+.117*noise(q*47.));
          base=mix(base,mix(path,lawn,smoothstep(-.01,.01,walk)),k);
          ambient*=.64+.36*smoothstep(0.,.45,abs(q.y-.58));
        }
        if(m==4&&edge>.105){
          float hill=.84+.23*sin(q.x*4.)+.24*noise(q*vec2(8.,1.));
          base=mix(base,mix(vec3(.56,.69,.79),vec3(.91,.954,.99),smoothstep(hill,hill+.04,q.y)),k*.9);
        }
      }
      if(m==5){metal=1.;sheen=1.;gloss=110.;}
      if(m==6){
        // Holly border on the cup and saucer, sharing the same fired glaze.
        vec2 q=p.xz-vec2(2.69,-.831);
        float r=length(q);
        float a=atan(q.y,q.x)/6.283185;
        bool saucer=p.y<.124;
        float t=saucer?(r-.582)*5.35:(p.y-.357)*5.18;
        if(t>0.&&t<1.&&r<.811&&(saucer||r<.51)){
          vec2 st=vec2(a*(saucer?12.:8.),t);
          base=pattern(vec2(1,0),st);
        }
        float flute=cos(38.*atan(q.y,q.x));
        base*=.913+.027*flute;
        ambient*=saucer?.54+.46*smoothstep(.22,.62,r):.92;
        sheen=.39;gloss=71.;
      }
      if(m==22){
        // A dark meniscus catches the light from the study window.
        vec2 q=(p.xz-vec2(2.69,-.831))/.483;
        float r=length(q);
        vec2 w=reflect(-v,N).xz+q*.35;
        vec2 uv=vec2(.156,.32)+(w-vec2(.49,-.58))*.51;
        vec3 glint=textureLod(wall,clamp(uv,.001,.999),2.7).rgb;
        base=mix(vec3(.258,.068,.022),vec3(.72,.275,.041),.38+.31*q.y-.24*q.x);
        base*=1.-.53*smoothstep(.81,1.,r);
        emission+=glint*vec3(.29,.26,.24)*(.49+.51*r);
        vec3 flash=reflect(-v,N)-L;
        emission+=vec3(.815,.435,.113)*exp(-18.*dot(flash,flash));
        emission+=vec3(.26,.089,.012)*exp(-sq(q-vec2(.37,.29))*1.46);
        emission+=vec3(.43,.204,.052)*smoothstep(.92,.986,r);
        sheen=.76;gloss=95.;
      }
      if(m==23){
        vec2 d=p.xz-vec2(3.52,-3.72);
        vec2 q=mat2(-.11872,.99293,-.99293,-.11872)*d;
        vec2 st=q/vec2(1.4784,2.38)+.5;
        float foil=pattern(vec2(0),st).r*smoothstep(.87,.98,N.y);
        vec2 boxFoot=abs(p.xz-vec2(${parcels[1].slice(0,2)}));
        ambient*=1.-.76*exp(-length(max(boxFoot-vec2(.52,.38),0.))*15.);
        base*=.56+.24*patina+.128*grit;
        base*=1.-.45*exp(-abs(q.x+.61)*149.);
        base=mix(base,vec3(.918,.666,.29),foil);
        emission+=foil*vec3(.21,.14,.04);metal=.55*foil;sheen=.12;
      }
      if(m==24){
        vec2 st=vec2(p.x+.74*p.z,p.y+p.z*.49)*2.75;
        float gilt=pattern(vec2(1),st).r;
        base=mix(base,vec3(.96,.694,.365),.61*gilt);
        base*=.906+.094*grit;
        metal=.34*gilt;
      }
      if(m==25){
        float a=atan(n.y,n.z);
        base*=.76+.16*cos(7.*a)+.14*grit;
        emission+=vec3(.29,.139,.055)*pow(abs(dot(N,normalize(vec3(.28,.53,.83)))),6.);
        sheen=.6;gloss=42.;
      }
      if(m==26){
        base*=.82+.17*patina+.088*grit;
        sheen=.36;gloss=42.;
      }
      if(m==27){
        vec2 uv=vec2(p.x+p.z*.225,p.y);
        base*=.676+.625*texture(atlas,.006+.488*fract(uv*vec2(.25,.67))).rgb;
        sheen=.18;gloss=29.;
      }
      if(m==7){
        base=mix(base,vec3(.815,.387,.324),.246*noise(p.xy*21.));
        float skinGrain=fb(vec2(p.x*93.+p.y*44.,p.z*128.));
        base*=.932+.089*skinGrain+.047*grit;
        sheen=.046;gloss=20.;
      }
      if(m==8){
        sheen=.19;gloss=51.;
        if(part==5){
          vec2 thread=local.xy*vec2(93.,121.);
          base*=.9+.061*sin(thread.y+2.*sin(thread.x))+.092*grit;
          emission+=vec3(.221,.055,.038)*pow(1.-abs(dot(v,N)),2.);
        }
      }
      if(m==20){
        // Tooth of the writing paper, with a fine gilt rule around the flap.
        if(p.x< -1.7&&p.z>-.39&&p.y<.12){
          vec2 q=vec2(-2.825,.69)-p.xz;
          q=mat2(.943,-.333,.333,.943)*q;
          float edge=min(.595-abs(q.x),.895-abs(q.y));
          base*=.753+.108*patina+.048*grit;
          if(abs(edge-.043)<.006||abs(edge-.059)<.002){
            base=vec3(.847,.548,.217);metal=.6;
          }
        }
        sheen=.077;gloss=18.;
      }
      if(m==21){
        float planks=fract(p.x*.82);
        base=texture(atlas,.002+.496*fract(p.zx*.164)).rgb*.61;
        base*=.63+.37*smoothstep(.0,.016,planks);
        ambient=.88-.51*exp(-sq((p.xz-vec2(0.,2.46))*.244));
        vec2 rug=p.xz-vec2(-.28,3.);
        float r=length(rug*vec2(.77,1.));
        if(r<4.21){
          float edge=abs(r-3.87);
          float hem=.49+.47*cos(75.*atan(rug.y,rug.x*.77));
          base=mix(vec3(.54,.21,.135),vec3(.98,.724,.367),.3*hem+.64*(1.-smoothstep(.047,.073,edge)));
          base*=.73+.19*patina+.14*grit;
        }
      }
      if(m==9){
        float sweep=atan(p.x+.24,p.z-4.);
        float fiber=fb(vec2(sweep*69.+7.*p.y+1.5*sin(7.*sweep+p.y*3.),p.y*4.+p.z*5.));
        float strand=sin(251.*sweep+18.*local.y+13.*fiber);
        float lock=fb(vec2(sweep*27.+local.y*1.6+sin(4.*sweep+local.y),local.y*2.));
        float satin=pow(max(0.,1.-abs(N.y+.13-.34*(lock-.5))),7.);
        emission+=vec3(.115,.054,.021)*satin*(.5+fiber)*(.65-.35*N.x);
        base*=.63+.83*fiber+.086*strand;
        emission+=vec3(.14,.068,.035)*fiber*pow(1.-abs(dot(v,N)),1.5);
        sheen=.23*sq(vec2(fiber,0.));gloss=11.;
      }
      if(m==10){
        vec2 w=local.xy+vec2(local.z*.69,local.z*.21);
        if(part==5&&local.z<5.91&&local.y>-.62){
          vec3 back=local-vec3(-.24,2.85,5.1);
          float drop=length(back*vec3(.72,1.,.52));
          float longitude=atan(back.x*.72,-back.y);
          float waves=sin(19.*longitude+drop*2.3)+.58*sin(32.*longitude-drop*3.);
          float seam=drop+.008*waves;
          vec2 chart=vec2(longitude*2.72+.5,(seam-.617)*1.71);
          float band=smoothstep(.606,.62,seam)*(1.-smoothstep(1.192,1.21,seam));
          vec3 fairIsle=pattern(vec2(0,1),chart);
          base=mix(base, fairIsle,band);
          float rib=cos(longitude*124.);
          base*=1.+.107*rib*(1.-smoothstep(.478,.646,seam));
          float dots=length(fract(vec2(longitude*12.,seam*7.))-.5);
          base=mix(base,vec3(.715,.662,.444),.5*(1.-smoothstep(.052,.14,dots))*smoothstep(1.23,1.31,seam));
          float pleat=cos(22.*longitude+1.7*sin(3.*drop))+sin(35.*longitude-.78*drop);
          base*=.95+.073*waves+.061*pleat;
          base*=1.-.29*exp(-sq(vec2(back.x,back.y+.2))*1.7);
          w=vec2(longitude*(.64+drop),drop);
        }
        if(part==5&&local.z<5.91&&local.y>-.62){
          vec2 stitches=w*vec2(65.,76.);
          vec2 row=fract(stitches)-.5;
          float loop=abs(row.x)-.24+.31*row.y;
          base*=1.+.123*cos(loop*12.)-.129*exp(-60.*row.x*row.x);
          base*=.953+.069*noise(floor(stitches));
        }
        float yarn=sin(w.x*178.+2.7*sin(w.y*166.));
        base*=.9+.1*yarn+.13*noise(w*113.)+.061*grit;
        sheen=.068;gloss=12.;
      }
      if(m==28){
        // Button-tufted chair back, separate from the dress.
        vec2 uv=vec2(local.x,local.y-.12);
        vec2 tuft=fract(vec2(uv.x+uv.y,uv.x-uv.y)/.562+.5)-.5;
        float dist=min(abs(tuft.x),abs(tuft.y));
        base*=.88+.12*patina+.1*grit-.22*exp(-dist*15.)-.23*exp(-sq(tuft)*18.);
        base*=1.+.14*sin(6.283*tuft.x)*sin(6.283*tuft.y);
        sheen=.15;gloss=22.;
      }
      if(part==3){
        vec3 paper=vec3(1.,.931,.786)*(.64+.39*dot(c,vec3(.28,.51,.21)));
        if(m==11){
          vec2 tile=vec2(local.x+.19*local.z,local.y)*vec2(8.7,18.2);
          tile+=.014*(noise(f*91.)-.5);
          tile.x+=.5*mod(floor(tile.y),2.);
          vec2 lip=.5-abs(fract(tile)-.5);
          float line=min(lip.x*1.8,lip.y);
          base*=.84+.19*hash(floor(tile))+.18*patina;
          base=mix(vec3(.82,.72,.55),base,smoothstep(0.,.041,line));
          vec2 st=vec2(local.x+local.z*.29,1.664-local.y)*1.55;
          vec3 brick=texture(atlas,vec2(.502,.002)+.496*fract(st)).rgb;
          base=mix(base,brick*base*vec3(1.15,1.38,1.67),.82);
          base*=(.91+.155*grit)*(.84+.16*smoothstep(.006,.05,line));
        }
        if(m==12){
          vec2 tile=local.xz*vec2(23.,17.)+vec2(0.,local.y*15.);
          tile.x+=.5*mod(floor(tile.y),2.);
          vec2 st=vec2(local.x,1.64-local.y)*3.22;
          base=texture(atlas,vec2(.002,.502)+.496*fract(st)).rgb*.83;
          base*=.72+.28*smoothstep(.0,.16,min(fract(tile.x),fract(tile.y)));
          float drift=local.y+.102*fb(local.xz*33.+local.y)-.025*abs(local.x);
          base=mix(base,vec3(.842,.884,.954),smoothstep(1.126,1.163,drift));
        }
        if(m==13){base*=.75+.24*patina+.08*grit+.13*fb(local.xy*vec2(178.,23.));sheen=.14;}
        if(m==14){
          base*=.69+.57*texture(atlas,.502+.496*fract(3.1*f)).rgb;
          base*=.68+.55*patina+.14*grit;
        }
        if(m==8)paper*=.81;
        if(m==26){
          float glint=pow(max(0.,dot(N,normalize(vec3(-.45,.63,.68)))),21.);
          emission+=k*(vec3(.19,.027,.008)*max(.0,N.y)+vec3(.61,.39,.29)*glint);
        }
        if(m==16){
          paper*=.39;
          float curtains=abs(local.x+.625);
          float glow=.75+.15*cos(curtains*149.)+.1*grit;
          emission+=vec3(1.,.54,.135)*k*glow;
        }
        if(m==18){
          base*=.87+.14*patina+.09*grit;
          sheen=.21;
          if(abs(local.x)> .91 && local.y>.131 && local.z<1.07){
            float frost=smoothstep(.22,.69,fb(local.xy*24.+local.z*8.));
            base=mix(vec3(.095,.24,.173),base,frost);
          }
        }
        if(m==19){
          base*=.82;
          emission+=vec3(1.,.621,.223)*k*(.81+.67*abs(dot(v,N))+.19*cos(time*3.21+local.x*42.));
        }
        if(m==29){
          vec2 q=vec2(abs(local.x)-.625,local.y-.454);
          bool upright=abs(q.x)>.119&&abs(q.y)<.171
            &&(abs(q.x)<.174||abs(q.x)>.247);
          vec2 uv=upright?q:q.yx;
          float grain=fb(vec2(uv.x*417.+1.5*noise(q*32.),uv.y*37.));
          float weather=fb(q*96.+local.z*123.);
          base*=.69+.39*grain+.16*weather+.079*grit;
          if(abs(q.x)>.16)base+=vec3(.25,.161,.085)*smoothstep(.705,.87,weather);
          if(abs(q.x)>.17&&abs(q.x)<.247){
            float slat=fract((local.y-.289)/.024);
            ambient*=.71+.29*smoothstep(.02,.32,1.-slat);
          }
          ambient*=.68+.32*smoothstep(.60,.662,local.z);
          float bevel=pow(1.-clamp(abs(dot(N,v)),0.,1.),2.);
          base+=vec3(.187,.103,.034)*bevel*(.42+.58*weather);
          sheen=.19;
        }
        if(m==17){
          vec3 windowColor=vec3(.21,.22,.17)+vec3(.7,.42,.13)*patina;
          if(gate.z>0.){
            vec2 uv=(gl_FragCoord.xy/size-gate.xy)/gate.z+.5;
            windowColor=texture(inside,clamp(uv,.001,.999)).rgb;
          }
          // Reflections and frost recede as the camera crosses the glass.
          vec2 st=(local.xy-vec2(.625,.454))/vec2(.125,.168);
          vec2 edge=1.-abs(st);
          float rim=min(edge.x,edge.y);
          float fade=1.-smoothstep(15.31,16.59,time);
          float ice=fb(st*15.)+.21*fb(st*64.)+.12*grit;
          float frost=smoothstep(.35,.82,ice-1.8*rim);
          // Branching frost on the colder perimeter of the pane. Fold
          // each crystal into six sectors and add short lateral barbs.
          vec2 grid=st*vec2(5.5,7.4);
          grid.x+=.5*mod(floor(grid.y),2.);
          float seed=hash(floor(grid));
          vec2 u=fract(grid)-.5;
          float angle=mod(atan(u.y,u.x)+seed*6.28,1.047198)-.523599;
          vec2 branch=length(u)*vec2(cos(angle),abs(sin(angle)))/(.74+.5*seed);
          float needles=abs(fract((branch.x-branch.y*.59)*12.)-.5)/12.;
          float barbs=min(branch.y,max(needles,branch.y-.092+.23*branch.x));
          float crystal=(1.-smoothstep(.001,.014,barbs))*(1.-smoothstep(.19,.43,branch.x));
          frost+=crystal*(.44+.42*seed)*(1.-smoothstep(.02,.281,rim));
          frost=clamp(frost,0.,1.);
          vec2 reflected=vec2(.17,.38)+.21*st-.69*v.xy;
          vec3 glass=textureLod(wall,clamp(reflected,.001,.999),3.8).rgb;
          vec3 glint=vec3(.48,.66,.85)*pow(max(0.,1.-abs(st.x+.44*st.y+v.x*1.6-.73)),16.);
          vec3 pane=windowColor*(.82+.18*smoothstep(.0,.18,rim));
          pane+=glass*(.05+.14*dot(st,st))+.28*glint;
          pane=mix(pane,vec3(.8,.91,.97),frost*.66);
          color=vec4(mix(vec3(.31,.205,.115),mix(windowColor,pane,fade),k),1.);return;
        }
        if(m==5)paper=vec3(.92,.69,.34);
        if(m==14)paper*=.85;
        base=mix(paper,base,k);
        vec3 lamp=vec3(abs(local.x)-.278,local.y-.692,local.z-.74);
        float bounce=exp(-dot(lamp,lamp)*36.);
        vec2 sill=vec2(abs(local.x)-.625,local.y-.45);
        emission+=k*vec3(1.,.506,.134)*(.51*bounce+.18*exp(-dot(sill,sill)*17.));
        emission+=(1.-abs(2.*k-1.))*vec3(.75,.44,.14);
        ambient*=.78+.22*smoothstep(.0,.22,local.y);
      }
      // A warm reading lamp, cool diffuse light from the window and
      // a softer bounce from the desk. All three use room coordinates.
      float falloff=15.8/(10.4+dot(toLamp,toLamp));
      float visibility=shade(N,L);
      if(part==5 && m==10 && p.y>.26){
        float panel=smoothstep(.38,1.41,p.y)*(1.-smoothstep(2.29,2.61,p.y));
        vec3 seam=normalize(vec3(.48*(p.x+.24),max(0.,p.y-1.23),.83));
        N=normalize(mix(N,seam,.73*panel));
      }
      float direct=max(dot(L,N),0.);
      vec3 windowDir=normalize(vec3(-4.6,3.8,-6.8)-p);
      float skylight=max(0.,dot(N,windowDir));
      vec3 fill=vec3(.427,.424,.459)+vec3(.14,.155,.18)*N.y;
      fill+=vec3(.108,.195,.32)*skylight;
      fill+=vec3(.291,.207,.159)*max(0.,dot(N,normalize(vec3(.42,.32,1.))));
      float rim=pow(1.-clamp(dot(v,N),0.,1.),3.);
      if(m==7||m==8){
        direct=max(0.,(dot(N,L)+.52)/1.52);
        fill+=vec3(.174,.159,.145);
        emission+=vec3(.13,.058,.033)*rim;
      }
      if(part==5){
        float edgeLight=pow(1.-clamp(dot(N,v),0.,1.),2.);
        emission+=edgeLight*(vec3(.556,.298,.117)*(1.-smoothstep(-.62,.24,N.x))+vec3(.158,.19,.24));
        fill+=vec3(.092,.074,.067);
        // Grazing light along the left shoulder and the filaments of the bun.
        emission+=vec3(.36,.171,.061)*smoothstep(.08,.93,-N.x)*exp(-sq((p.xy-vec2(-1.6,2.4))*.36))*(.4+.6*edgeLight);
      }
      if(m==14)direct=.22+.69*abs(dot(N,L));
      float spec=pow(max(dot(N,H),0.),gloss);
      vec3 lampColor=vec3(1.,.79,.544);
      float power=falloff*(.205+.795*visibility);
      vec3 lit=fill*(.85+.15*visibility)+lampColor*power*(direct*.86+.066);
      if(part==3)lit+=mix(vec3(.084,.064,.051),vec3(.15,.167,.198),k);
      if(m==21)lit*=.76;
      if(m==6||m==22||m==24||m==25)lit+=vec3(.13,.117,.088);
      vec3 result=base*lit*ambient+emission;
      result+=lampColor*(power*spec*(sheen+metal)+metal*(.154+.34*rim)+sheen*.15*rim);
      result=mix(result,.796+.204*(1.-exp(-max(result-.796,0.)*4.9)),step(.796,result));
      result*=.97+.039*grit+.029*patina;
      color=vec4(result,1.);
    }`);
  const depthOnly=program(vs,'void main(){}');
  function teaSteam(){
    // These planes are drawn after opaque surfaces, including the hand.
    for(let i=0;i<3;i++){
      const base=[2.69+(i-1)*.172,.547,-.831+.097*sin(3.8*i+.91)];
      quad([-.7,0,i],[.7,0,i],[.7,1.4,i],[-.7,1.4,i],base,0);
    }
    const obj=buffers(vertices,10,[3,3,3,1]);
    vertices=[];
    return obj;
  }
  function stationery(){
    // The flap, folded edges and impression all sit in envelope space.
    angle=-.34;origin=[-2.825,.013,.69];
    const wax=rgb(0x9c1921),paper=rgb(0xf8e3bc);
    box([0,0,0],1.19,.018,1.79,paper,20);
    for(const s of [-1,1]){
      const corner=[.589,.012,s*.884];
      tri(corner,[-.586,.012,s*.883],[.076,.014,0],bone,20);
      rod(corner,[.076,.014,0],.004,rgb(0xbc9368),20);
    }
    tri([-.59,.017,.89],[.24,.024,.07],[-.59,.017,-.89],white,20);
    for(const s of [-1,1]){
      rod([-.582,.019,s*.847],[.193,.024,.07],.005,gold,5);
      rod([-.585,.02,s*.819],[.168,.024,.07],.002,gold,5);
    }
    const stamp=(a,r,y)=>[.19+r*cos(a),y,.06+r*sin(a)];
    for(let j=0;j<64;j++){
      const a=tau*j/64,b=tau*(j+1)/64;
      const edge=u=>.176+.008*cos(5*u)+.005*sin(7*u)+.004*sin(13*u);
      for(const [[r,h],[R,H]] of [[[0,.031],[.124,.031]],[[.124,.031],[.134,.052]],
        [[.134,.052],[.148,.056]],[[.148,.056],[.163,.043]],[[.163,.043],[.179,.002]]]){
        const point=(u,d,y)=>stamp(u,d>.16?d+edge(u)-.176:d,.025+y+.002*sin(7*u)*d/.16);
        quad(point(a,r,h),point(b,r,h),point(b,R,H),point(a,R,H),wax,26);
      }
    }
    for(let j=0;j<8;j++){
      const a=tau*j/8;
      rod(stamp(a,0,.058),stamp(a,.101,.058),.007,berry,26);
      for(const s of [-1,1])rod(stamp(a,.045,.058),stamp(a+s*.31,.078,.058),.0045,berry,26);
      ball(stamp(a,.1,.059),.009,.005,.009,gold,5,6);
    }
    // Lacquered fountain pen with a curved clip, stepped ferrule and split nib.
    angle=.415;origin=[2.442,.076,.751];
    const tube=(a,b,r,col,m=5,R=r)=>rod([0,0,a],[0,0,b],r,col,m,R,32);
    tube(-.836,-.332,.077,ink,26);
    tube(-.332,.336,.066,ink,26,.057);
    tube(.336,.541,.059,dark,26,.043);
    ball([0,0,-.836],.077,.077,.048,ink,26,18);
    for(const [z,r,w] of [[-.84,.078,.029],[-.382,.079,.012],[-.347,.08,.027],
      [-.308,.067,.009],[.322,.061,.034],[.366,.06,.009],[.513,.049,.018]])tube(z,z+w,r,gold);
    rod([0,.058,-.827],[0,.099,-.775],.021,gold,5);
    rod([0,.099,-.775],[0,.087,-.466],.019,gold,5,.011);
    ball([0,.085,-.465],.019,.015,.024,gold,5,10);
    for(const sign of [-1,1]){
      quad([0,.041,.523],[sign*.041,.012,.522],[sign*.063,.002,.621],[0,.044,.621],gold,5);
      tri([0,.044,.621],[sign*.063,.002,.621],[0,.012,.795],gold,5);
      rod([sign*.031,.024,.62],[sign*.009,.025,.705],.003,dark,13);
    }
    rod([0,.047,.621],[0,.014,.795],.0035,dark,13);
    ball([0,.046,.618],.01,.006,.013,dark,13,8);
  }
  // A low fir garland laid behind the fully opened cover. The thread
  // and the pools of light on the wood follow the same scalloped curve.
  function deskGarland(){
    origin=[0,0,0];angle=0;
    const at=u=>[-2.4+u*.435,.102+.025*cos(4*u),-3.97+.17*cos(u*1.706)];
    const green=rgb(0x123529),copper=rgb(0x7d5028);
    for(let j=0;j<80;j++){
      const u=j/8,a=at(u);
      rod(a,at(u+.125),.022,green,20);
      for(const s of [-1,1]){
        const reach=.194+.106*(.5+.5*sin(j*4.42+s));
        const b=plus(a,[.136,.037+.044*cos(j),s*reach]);
        rod(a,b,.014,green,20,.003);
        for(let k=0;k<8;k++){
          const p=lerp(a,b,k/8);
          for(const dir of [-1,1]){
            const tip=plus(p,[.06+.074*dir,.054+.049*sin(j+1.9*k),s*(.088-.03*dir)]);
            tri(p,plus(p,[.034,.017,.004]),tip,mul(green,1.11+.55*sin(j*2.51+k)),20);
          }
        }
      }
      if(j%9===1){
        const p=plus(a,[0,.102,.092]);
        ball(p,.076,.076,.076,j%2?berry:gold,j%2?26:5,16);
        rod(plus(p,[0,.068,0]),plus(p,[0,.096,0]),.023,gold,5,.018);
      }
    }
    for(let j=0;j<=10;j++){
      const p=at(j);
      rod(p,plus(p,[0,.118,.114]),.029,copper,5);
      ball(plus(p,[0,.14,.14]),.043,.054,.043,white,35,16);
    }
  }
  // Desk lamp in turned brass, with an open, lined silk shade.
  function deskLamp(){
    const [x,y,z]=bulb;
    const brass=rgb(0xc89048),bronze=rgb(0x71401e),enamel=rgb(0x10362d);
    origin=[x,0,z];angle=0;
    const spin=(profile,color=brass)=>lathe([0,0,0],profile,color,32,72);
    const ring=(r,h,radius,color=brass)=>{
      spin(Array.from({length:13},(_,i)=>[r+radius*cos(i*PI/6),h+radius*sin(i*PI/6)]),color);
    };
    spin([[.535,.002],[.572,.019],[.574,.062],[.55,.094],[.517,.111],[.494,.152],
      [.431,.185],[.322,.199],[.267,.218],[.196,.254],[.153,.301],[.099,.318]],bronze);
    spin([[.52,.111],[.498,.153],[.434,.188],[.326,.202],[.268,.221]],enamel);
    for(const [r,h,d] of [[.563,.076,.018],[.52,.11,.012],[.396,.195,.007],[.262,.223,.014],[.149,.296,.022]])ring(r,h,d);
    spin([[.112,.296],[.123,.354],[.151,.383],[.149,.459],[.112,.531],[.087,.611],
      [.066,.737],[.059,1.272],[.079,1.337],[.14,1.393],[.142,1.437],[.078,1.527],[.077,y]]);
    for(const h of [.364,.411,.465,.549,.627,1.314,1.372,1.441]){
      ring(h<.49||h>1.36?.139:h<.56?.112:.08,h,.013);
    }
    for(let i=0;i<28;i++){
      const a=tau*i/28;
      rod([.064*sin(a),.653,.064*cos(a)],[.057*sin(a),1.306,.057*cos(a)],.006,brass,32,.005,6);
    }
    // Scalloped hem, alternating pleats and narrow woven binding.
    const low=y-.348,high=y+.524,panels=96;
    function pleat(i,t,extra=0){
      const a=tau*i/panels;
      const r=.828-.352*t+.048*t*t+.022*(i%2)+extra;
      return [r*sin(a),mix(low,high,t)+.024*cos(12*a)*(1-t),r*cos(a)];
    }
    for(let i=0;i<panels;i++){
      const band=(l,u,dr,col,m)=>quad(pleat(i,l,dr),pleat(i+1,l,dr),pleat(i+1,u,dr),pleat(i,u,dr),col,m);
      band(0,1,0,bone,33);
      for(const t of [0,.93]){
        band(t,t+.07,.005,berry,34);
        for(const k of [.013,.052])band(t+k,t+k+.008,.008,gold,32);
      }
      if(i%8===4){
        const [a,b,c]=pleat(i,0);
        ball([a,b-.018,c],.022,.035,.022,brass,32,12);
        rod([0,y+.46,0],pleat(i,.985),.008,bronze,32);
      }
    }
    spin([[.0,high-.013],[.159,high-.013],[.139,high+.032],[.085,high+.056],[.036,high+.114]]);
    ball([0,high+.14,0],.057,.088,.057,brass,32,18);
    ball([0,y,0],.203,.274,.203,white,35,32);
    rod([0,1.423,0],[.359,1.423,.216],.018,brass,32);
    for(let i=0;i<19;i++)ball([.359,1.42-i*.032,.216],.017,.019,.017,brass,32,8);
    lathe([.359,.836,.216],[[.009,0],[.049,-.108],[.043,-.144],[.01,-.159]],brass,32,16);
    // Cloth-covered cord behind the foot.
    for(let j=0;j<40;j++){
      const pt=t=>[-.49-1.82*t,.023,.04+.091*sin(PI*2*t)-.188*t];
      rod(pt(j/40),pt((j+1)/40),.022,dark,20,.022,8);
    }
    rod([-2.31,.023,-.148],[-2.343,-.042,-.15],.022,dark,20);
    rod([-2.343,-.042,-.15],[-2.48,-6.74,-.306],.022,dark,20);
  }
  function desk(){
    quad([-7,-8,-7],[-7,-8,16],[-7,13,16],[-7,13,-7],bone,31);
    quad([-24,-10,-7],[24,-10,-7],[24,16,-7],[-24,16,-7],white,30);
    box([0,-.13,-1.26],10,.26,6.94,dark,1);
    const teak=rgb(0x603224);
    box([0,-.653,1.85],9.65,.841,.406,teak,27);
    for(const y of [-.078,-.222])box([0,y,2.216],9.98,.037,.038,teak,27);
    box([0,-.17,2.216],9.98,.015,.02,gold,5);
    for(const x of [-3.222,0,3.222]){
      box([x,-.649,2.067],3.171,.745,.054,rgb(0x874329),27);
      for(const side of [-1,1]){
        box([x,-.65+side*.288,2.105],2.967,.036,.045,teak,27);
        box([x+side*1.465,-.65,2.105],.036,.594,.045,teak,27);
      }
      ball([x,-.623,2.103],.202,.18,.049,rgb(0x926238),5,22);
      rod([x,-.623,2.12],[x,-.623,2.254],.063,gold,5,.061,14);
      ball([x,-.623,2.272],.119,.105,.091,gold,5,22);
    }
    for(const s of [-1,1]){
      box([s*4.531,-1.131,1.751],.569,1.76,.593,teak,27);
      lathe([s*4.531,0,1.751],[[.179,-7.38],[.235,-7.21],[.175,-6.99],[.284,-3.63],
        [.226,-3.46],[.314,-3.33],[.325,-3.215],[.246,-3.14],[.346,-2.76],[.361,-2.55],
        [.207,-2.24],[.318,-2.14],[.32,-1.95]],teak,27,28);
      for(const z of [3.21,5.874])box([s*1.605-.24,-5.178,z],.208,4.55,.223,teak);
    }
    box([0,-7.395,5.08],37,.15,29,dark,21);
    box([-.24,-3.169,4.493],3.817,.203,3.214,teak);
    box([-.24,-2.988,4.421],3.723,.237,3.05,ink,10);
    for(let i=0;i<3;i++){
      origin=[3.60-.04*i,.002+i*.28,-3.72];angle=PI/2+[.047,-.134,.119][i];
      const firstPage=vertices.length;
      const cloth=[ink,rgb(0x932f28),blue][i];
      box([0,.13,0],1.7,.22,2.3,bone);
      for(let j=0;j<2;j++)box([0,.025+.224*j,0],1.76,.043,2.38,cloth,i===2&&j===1?23:20);
      box([-.84,.14,0],.12,.24,2.37,cloth);
      // A rounded leather binding, raised bands and a foil-stamped centrepiece.
      rod([-.85,.138,-1.18],[-.85,.138,1.18],.112,cloth,20,.112,28);
      for(const side of [-1,1]){
        for(const z of [.76,.935,1.124]){
          rod([-.85,.138,side*z-.017],[-.85,.138,side*z+.017],.123,gold,5,.123,28);
        }
        for(const k of [0,1])box([-.938,.138+side*(.062+.016*k),0],.012,.006,1.36,gold,5);
        for(let j=1;j<=7;j++){
          const a=side*(.12+.064*j);
          ball([-.962,.138,a],.006,.012,.012,gold,5,8);
        }
      }
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        rod([-.965,.138,0],[-.965,.138+.061*cos(a),.126*sin(a)],.011,gold,5,.002);
      }
      for(let s of [-1,1]){
        box([s*.78,.274,0],.014,.006,2.22,gold,5);
        box([0,.274,s*1.11],1.57,.006,.014,gold,5);
      }
      for(let j=0;j<65;j++)box([0,range(.05,.224),1.151],1.68,.002,.001,mul(bone,range(.6,1)));
      // Narrow the cross-section of the binding around its local spine
      // axis so the right hand has room to clear the books on release.
      const c=cos(angle),s=sin(angle);
      for(let n=firstPage;n<vertices.length;n+=10){
        const dx=(vertices[n]-origin[0])*c-(vertices[n+2]-origin[2])*s;
        vertices[n]-=.16*dx*c; vertices[n+2]+=.16*dx*s;
        const nx=vertices[n+3]*c-vertices[n+5]*s;
        vertices[n+3]+=(1/.84-1)*nx*c; vertices[n+5]-=(1/.84-1)*nx*s;
      }
    }
    // Satin bookmark hanging from the head of the upper book.
    quad([-.505,.18,1.148],[-.392,.18,1.148],[-.351,.134,1.367],[-.45,.124,1.359],berry,25);
    angle=0;origin=[2.69,0,-.831];
    lathe([0,0,0],[[0,.012],[.36,.012],[.437,.024],[.528,.032],[.728,.085],
      [.799,.093],[.819,.105],[.816,.123],[.784,.126],[.688,.113],[.51,.086],
      [.436,.055],[.346,.053],[.328,.07],[0,.07]],white,6,104);
    for(const [r,h] of [[.811,.125],[.779,.128],[.476,.081],[.346,.069]])
      lathe([0,0,0],[[r,h-.006],[r,h],[r-.009,h]],gold,5,104);
    lathe([0,0,0],[[.239,.067],[.271,.082],[.265,.112],[.223,.134],[.24,.16],
      [.345,.19],[.418,.256],[.465,.345],[.487,.441],[.501,.57],[.517,.628],
      [.514,.638],[.499,.641],[.487,.624],[.46,.42],[.26,.19]],white,6,104);
    for(const [y,r] of [[.632,.518],[.576,.505],[.111,.269],[.085,.275]])
      lathe([0,0,0],[[r,y-.009],[r,y+.003],[r-.022,y+.006]],gold,5,104);
    lathe([0,0,0],[[0,.547],[.465,.547],[.481,.554],[.49,.566]],rgb(0x682907),22,104);
    for(let i=0;i<49;i++){
      const a=3.81+i*.096+.11*cos(i*7.71),r=.454+.009*sin(3.65*i),s=.002+.006*(1+cos(i*13.2));
      ball([r*cos(a),.548,r*sin(a)],s,s*.39,s,rgb(0xdd8940),26,6);
    }
    angle=-.72;
    // Sweep one continuous oval handle, with a fine stripe along the outer edge.
    const handle=(a,u)=>{
      const axis=[.445+.251*cos(a)+.054*sin(a),.391+.17*sin(a),0];
      const radial=unit([.17*cos(a),.251*sin(a)-.054*cos(a),0]);
      const normal=plus(mul(radial,cos(u)),[0,0,sin(u)]);
      return [plus(axis,mul(normal,.034+.009*sin(a)**6)),normal];
    };
    for(let i=0;i<48;i++){
      const a=(i/48-.5)*3.24,b=((i+1)/48-.5)*3.24;
      for(let j=0;j<24;j++){
        const u=tau*j/24,v=tau*(j+1)/24;
        const rim=[handle(a,u),handle(b,u),handle(b,v),handle(a,v)];
        const gilt=j===0||j===23;
        quad(...rim.map(r=>r[0]),gilt?gold:white,gilt?5:6,...rim.map(r=>r[1]));
      }
    }
    for(let j=0;j<33;j++){
      let x=range(-3.7,3.1),z=range(-2.2,1.93);
      origin=[0,0,0];
      if(abs(x)<1.68&&z>-1.14||hypot(x-2.69,z+.831)<.85)continue;
      angle=range(0,tau);
      origin=[x,.014,z];
      ball([0,0,0],.029,.008,.037,j%3?gold:berry,j%3?5:8);
    }
    // Ribboned parcels at the back of the desk.
    for(const [x,z,w,h,c,base] of parcels){
      origin=[x,base,z];angle=x*.091;
      box([0,h*.5,0],w,h,w*.73,c,24);
      box([0,h,0],w+.04,.096,w*.73+.031,c,24);
      const silk=rgb(0xf6c270);
      // Satin bands wrap over all four edges and cross under the knot.
      box([0,h*.5+.031,0],.13,h+.056,w*.73+.049,silk,25);
      box([0,h*.5+.03,0],w+.045,h+.052,.108,silk,25);
      for(const s of [-1,1]){
        for(let j=0;j<32;j++){
          const at=(a,v)=>{
            const turn=.52*sin(a);
            return [s*(.194-(.194+v*.028)*cos(a)),h+.156+.098*sin(a)-.07*cos(a)+v*.041*turn,
              s*.076*(1-cos(a))+.048*v*cos(turn)];
          };
          const a=tau*j/32,b=tau*(j+1)/32;
          quad(at(a,-1),at(a,1),at(b,1),at(b,-1),silk,25);
        }
        for(let j=0;j<12;j++){
          const at=(v,t)=>[s*(t*.219+.041*v),h+.067+.051*(1-t)+.04*sin(PI*t),t*.27-.028*s*v];
          const t=j/12,u=(j+1)/12;
          quad(at(-1,t),at(1,t),at(1,u),at(-1,u),silk,25);
        }
      }
      ball([0,h+.139,0],.081,.07,.069,silk,25,12);
    }
    stationery();deskLamp();deskGarland();
    angle=0;origin=[0,0,0];save(0);
    box([0,-.008,1.1],3.3,.019,2.2,ink);
    box([0,.003,1.1],3.298,.006,2.198,bone,3);save(1);
    box([0,0,1.1],3.3,.013,2.2,ink);
    quad([-1.65,.0085,0],[-1.65,.0085,2.2],[1.65,.0085,2.2],[1.65,.0085,0],ink,2);
    quad([-1.65,-.0085,0],[-1.65,-.0085,2.2],[1.65,-.0085,2.2],[1.65,-.0085,0],bone,4);
    save(2);
  }
  const pine=rgb(0x134c3a),snow=rgb(0xe1efff);
  function star(x,y,z,r,mat=5){
    const pt=i=>{
      const a=PI*i/5,h=i%2?r*.432:r;
      return [x+h*sin(a),y+h*cos(a),z];
    };
    for(let i=0;i<10;i++)tri(pt(i),pt(i+1),[x,y,z+.27*r],gold,mat);
  }
  function holly(x,y,z,r){
    for(let i=0;i<3;i++){
      const a=2.4*i+range(-.5,.5);
      const u=x+.48*r*cos(a),v=y+.51*r*sin(a);
      const close=x>.245&&x<.854&&z>.68;
      ball([u,v,z],r*.48,r*.48,r*.46,berry,26,close?14:8);
      if(close){
        ball([u-.143*r,v+.174*r,z+.397*r],.078*r,.07*r,.038*r,bone,26,6);
        ball([u+.064*r,v+.073*r,z+.449*r],.082*r,.079*r,.034*r,dark,13,7);
      }
    }
  }
  // Layered evergreen cut-outs with snow along the top of each spray.
  function spray(x,y,z,r){
    for(let i=0;i<9;i++){
      const a=i*2.4,h=range(.59,1.15)*r,dx=h*cos(a),dy=h*sin(a)*.68;
      const tip=[x+dx,y+dy,z+range(0,.43)*r];
      const col=mul(pine,range(.62,1.53));
      for(let s of [-1,1]){
        tri([x,y,z],[x+.58*dx+.22*s*dy,y+.58*dy-.22*s*dx,z],tip,col,14);
      }
    }
    const close=x>.244&&x<.842&&z>.67;
    if(close){
      for(let i=0;i<4;i++){
        const a=i*1.64+x*27,dx=r*cos(a),dy=r*sin(a)*.81;
        for(let j=0;j<8;j++)for(let s of [-1,1]){
          const q=j*.097,z0=z+.012+.007*q;
          tri([x+q*dx,y+q*dy,z0],[x+(q+.09)*dx,y+(q+.09)*dy,z0],
            [x+(q+.35)*dx+.2*s*dy,y+(q+.35)*dy-.2*s*dx,z0+.005],
            mul(pine,1.18+.34*sin(j*3.28+i)),14);
        }
      }
    }
    const mound=.34+.13*cos(x*231.+y*88.);
    ball([x,y+r*mound,z+r*.22],r*.62,r*.215,r*.28,snow,18,close?14:6);
    if(close){
      const t=.46*sin(144*x+203*y);
      ball([x+t*r,y+r*(mound+.046),z+r*.309],r*.28,r*.168,r*.257,snow,18,10);
    }
  }
  function garland(x,y,z,width,count){
    for(let i=0;i<count;i++){
      const u=i/(count-1)-.5,a=x+width*u,b=y+.094*u*u+range(-.008,.008);
      spray(a,b,z,.047);
      if(i%2===1)holly(a,b-.008,z+.027,.024);
      if(i%4===0)ball([a,b,z+.028],.007,.007,.007,gold,19,12);
    }
  }
  function winterWindow(x){
    const frame=rgb(0xf1ce91),sash=rgb(0x865136),bronze=rgb(0xa87940);
    const board=(dx,y,z,w,h,d,c,m=29)=>box([x+dx,y,z],w,h,d,c,m);
    // Recess the pane behind a stepped inner sash and a bullnose moulding.
    board(0,.454,.592,.263,.363,.016,ink,x>0?17:16);
    if(x<0){
      board(0,.454,.609,.011,.36,.02,bone);
      board(0,.454,.609,.258,.01,.02,bone);
    }
    for(const side of [-1,1]){
      const jamb=side*.139,shutter=side*.209;
      board(0,.454+side*.188,.63,.315,.031,.108,bone);
      board(jamb,.454,.624,.019,.375,.069,bone);
      for(const [a,b,z,d,col] of [[.126,.17,.611,.009,sash],[.124,.168,.619,.004,frame],
        [.131,.175,.649,.006,sash],[.136,.18,.659,.007,frame],[.146,.188,.662,.004,bronze]]){
        board(side*a,.454,z,d,2*b+d,d,col);
        board(0,.454+side*b,z,2*a+d,d,d,col);
      }
      rod([x+jamb,.272,.663],[x+jamb,.636,.663],.0046,bone,29,.0046,10);
      board(0,.454+side*.199,.66,.333,.009,.06,frame);
      board(0,.454+side*.206,.659,.35,.008,.068,bone);
      // Recessed angled louvers and their stiles.
      board(shutter,.454,.61,.109,.374,.029,rgb(0x0b241d));
      for(const j of [-1,1]){
        board(shutter+.047*j,.454,.637,.016,.374,.031,pine);
        board(shutter+.038*j,.454,.649,.003,.347,.004,rgb(0x327052));
        board(shutter,.454+.176*j,.637,.097,.021,.031,pine);
      }
      for(let i=0;i<14;i++){
        const y=.298+i*.024,left=x+shutter-.039,right=x+shutter+.039;
        quad([left,y+.012,.629],[right,y+.012,.629],[right,y-.009,.649],[left,y-.009,.649],
          mul(pine,1+.07*cos(i*4)),29);
        board(shutter,y-.009,.649,.078,.004,.003,rgb(0x23553e));
      }
      for(const y of [.318,.59]){
        const a=x+side*.155,b=x+side*.225;
        quad([a,y-.009,.657],[a,y+.009,.657],[b,y+.004,.657],[b,y-.004,.657],bronze,5);
        ball([b,y,.657],.008,.007,.002,bronze,5,12);
        rod([a,y-.017,.658],[a,y+.017,.658],.0048,bronze,5,.0048,12);
        for(const u of [-1,1])ball([a,y+.017*u,.658],.006,.005,.006,gold,5,12);
        for(const u of [.168,.198,.225]){
          const p=u*side;
          ball([x+p,y,.659],.0035,.0035,.0025,gold,5,10);
          box([x+p,y,.6616],.0046,.00097,.0005,dark,13,.94*sin(143*p+37*y));
        }
      }
    }
    // Moulded head, a slim gilt line and tiny icicles at the drip edge.
    board(0,.652,.697,.325,.003,.004,bronze,5);
    for(let i=0;i<11;i++){
      board((i-5)*.027,.656,.694,.015,.01,.009,frame);
    }
    for(let s of [-1,1])for(let i=0;i<4;i++){
      const u=x+s*(.111+.017*i);
      rod([u,.666,.703],[u,.653-.027*(.5+.5*cos(7*i+2*s)),.705],.005,snow,18,.0006,9);
    }
    board(0,.667,.636,.344,.017,.129,snow,18);
    for(let j=-11;j<=11;j++){
      ball([x+.014*j,.675+.002*cos(j*2),.682],.018,.006+.003*sin(7*j),.019,snow,18,10);
    }
    board(0,.217,.645,.33,.064,.111,pine);
    for(let i of [-1,1])board(0,.218+.025*i,.703,.344,.006,.013,bronze,5);
    garland(x,.235,.711,.318,17);
  }
  function house(){
    const stone=rgb(0xd69868),slate=rgb(0x34434b),oak=rgb(0x68351f);
    const face=(x,y,z,w,h,d,col=bone,m=11,r=0)=>box([x,y,z],w,h,d,col,m,r);
    // The centre bay ends the path. The right bay is the camera portal.
    face(0,.591,.371,.67,1.182,.51,stone);
    face(0,.479,.638,.41,.87,.038,oak,13);
    face(0,.474,.659,.355,.838,.022,rgb(0x90202a),13);
    for(const s of [-1,1]){
      face(s*.21,.48,.663,.048,.88,.08,bone,13);
      face(s*.238,.49,.698,.013,.904,.021,bone,13);
      face(s*.209,.116,.697,.069,.105,.041,bone,13);
      face(s*.209,.881,.697,.067,.048,.048,bone,13);
      for(const y of [.276,.675]){
        face(s*.084,y,.677,.139,.341,.018,rgb(0x591622),13);
        face(s*.084,y,.689,.116,.313,.014,berry,13);
        for(const sign of [-1,1]){
          face(s*.084+sign*.054,y,.697,.006,.303,.008,rgb(0x9f2826),13);
          face(s*.084,y+.15*sign,.697,.11,.006,.008,rgb(0x9f2826),13);
        }
      }
      face(s*.278,.692,.704,.062,.123,.055,gold,19);
      for(const y of [.621,.763]){
        face(s*.278,y,.7,.092,.021,.071,dark,13);
        face(s*.278,y,.701,.102,.004,.081,gold,5);
      }
      for(let j=0;j<5;j++)face(s*.278,.777+.005*j,.7,.096-.018*j,.005,.077-.014*j,dark,13);
      ball([s*.278,.807,.702],.008,.014,.008,gold,5,12);
      for(const dir of [-1,1]){
        rod([s*.278-.029*dir,.63,.739],[s*.278+.029*dir,.755,.739],.0022,dark,13);
      }
      for(let j of [-1,1])face(s*.278+.029*j,.692,.735,.007,.146,.007,dark,13);
    }
    face(0,.944,.665,.526,.071,.102,bone,13);
    face(0,.909,.712,.514,.013,.024,bone,13);
    face(0,.962,.713,.542,.012,.031,bone,13);
    for(let j=-6;j<=6;j++)face(j*.035,.936,.72,.019,.025,.013,bone,13);
    // Brass letter plate and a shadow in the opening under the hinged flap.
    face(0,.374,.705,.212,.057,.012,rgb(0x90612e),5);
    face(0,.373,.712,.167,.029,.005,dark,13);
    face(0,.38,.717,.168,.017,.008,gold,5);
    for(const side of [-1,1])ball([side*.095,.373,.715],.004,.004,.003,gold,5,10);
    face(0,.096,.71,.344,.019,.013,gold,5);
    face(0,.99,.675,.556,.026,.118,snow,18);
    face(.142,.475,.707,.037,.109,.012,rgb(0xa4723b),5);
    ball([.142,.443,.716],.0057,.006,.003,dark,13,12);
    face(.142,.436,.718,.005,.012,.004,dark,13);
    ball([.14,.458,.697],.029,.047,.006,oak,13,18);
    ball([.142,.493,.715],.027,.031,.006,gold,5,18);
    ball([.142,.493,.739],.021,.021,.022,gold,5,20);
    for(let i=0;i<3;i++)face(0,.072-.027*i,.757+.092*i,.45+.06*i,.041,.106,bone,13);
    for(let j=0;j<32;j++){
      const a=tau*j/32,x=.119*cos(a),y=.638+.119*sin(a);
      spray(x,y,.704,.044);
      if(j%3===0)holly(x,y,.732,.024);
      if(j%4===0)ball([x,y,.733],.011,.011,.011,gold,19,6);
    }
    ball([0,.749,.779],.021,.021,.015,gold,5,16);
    for(const s of [-1,1]){
      for(let j=0;j<12;j++){
        const loop=(u,h)=>[s*(.009+.084*sin(u*PI)),.749+.013*sin(u*PI)+h*(.013+.024*sin(u*PI)),.764+.019*sin(u*tau)];
        const a=j/12,b=(j+1)/12;
        quad(loop(a,-1),loop(a,1),loop(b,1),loop(b,-1),berry,8);
        rod(loop(a,1),loop(b,1),.0017,gold,5);
      }
      face(s*.04,.694,.752,.032,.146,.008,berry,8,s*.53);
      face(s*.625,.416,.355,.542,.826,.443,stone);
      face(s*.904,.414,.56,.037,.82,.083,bone);
      winterWindow(s*.625);
      face(s*.633,.818,.377,.61,.045,.585,bone);
      for(let j=0;j<13;j++){
        face(s*(.605-.014*j),.85+j*.024,.364,.66-.028*j,.033,.65-j*.038,slate,12);
      }
      face(s*.687,1.129,.322,.115,.389,.115,stone);
      face(s*.687,1.335,.322,.15,.05,.15,bone);
      for(let i of [-1,1])lathe([s*.687+i*.034,1.36,.32],[[.025,0],[.02,.074],[.028,.078],[.03,.091]],oak,11);
      const roofA=-s*.814;
      face(s*.217,1.312,.389,.656,.061,.669,slate,12,roofA);
      face(s*.217,1.291,.713,.652,.043,.042,bone,13,roofA);
      face(s*.217,1.325,.741,.652,.016,.011,gold,5,roofA);
      for(let j=0;j<14;j++)face(s*.319,.061+j*.081,.65,.054,.079,.049,bone);
      for(let j=0;j<34;j++){
        const y=.075+j*.031,x=s*(.331+.014*sin(y*13.)+.008*sin(76*y));
        spray(x,y,.707,.055);
        if(j%3===0)holly(x,y,.742,.029);
        if(j%4===0)ball([x,y,.749],.009,.009,.009,gold,19,12);
      }
      for(let j=0;j<26;j++){
        const u=j/25;
        ball([s*(.378+.554*u),.853,.689],.029,range(.018,.035),.034,snow,18,6);
        ball([s*.444*u,1.593-.46*u,.736],.03,range(.023,.034),.032,snow,18,6);
      }
      face(s*.217,1.354,.392,.65,.036,.687,snow,18,roofA);
      face(s*.687,1.37,.322,.155,.024,.154,snow,18);
      face(s*.532,1.164,.353,.334,.034,.215,snow,18);
      garland(s*.635,.089,.782,.493,13);
    }
    tri([-.39,1.17,.63],[0,1.573,.63],[.39,1.17,.63],stone,11);
    ball([0,1.298,.641],.091,.091,.018,bone,13,26);
    ball([0,1.298,.655],.078,.078,.018,ink,13,26);
    for(let i=-3;i<=3;i++)face(0,1.298+i*.021,.674,.143-.006*i*i,.007,.008,pine,13);
    for(let j=0;j<40;j++){
      const rim=a=>[.082*cos(a),1.298+.082*sin(a),.672];
      rod(rim(tau*j/40),rim(tau*(j+1)/40),.005,bone,13,.005,8);
    }
    for(let j=0;j<4;j++){
      const x=.075*cos(PI*j/4),y=.075*sin(PI*j/4);
      rod([-x,1.298-y,.678],[x,1.298+y,.678],.0037,gold,5,.0037,8);
    }
    ball([0,1.298,.68],.016,.016,.008,gold,5,14);
    save(3,.512);
  }
  function fir(x,height,z,radius){
    rod([x,0,z],[x,height,z],.035,dark,13,.006);
    for(let j=0;j<7;j++){
      const u=j/7,r=radius*(1-.79*u),y=height*(.127+.115*j);
      const layers=39;
      const limb=a=>{
        const reach=r*(1+.094*sin(a*11+j)+.052*cos(6*a+j));
        return [x+reach*cos(a),y+.023*sin(a*7+j)+.009*cos(a*18),z+.54*reach*sin(a)];
      };
      for(let i=0;i<layers;i++){
        const a=tau*i/layers,b=tau*(i+1)/layers;
        const p=limb(a),q=limb(b),tip=[x,y+height*(.262-.11*u),z];
        const shade=mul(pine,range(.65,1.35));
        tri(p,q,tip,shade,14);
        const reach=lerp(p,tip,.61);
        const lip=lerp(p,q,.5);
        lip[1]-=range(.035,.083);
        tri(p,lip,reach,shade,14);tri(lip,q,reach,shade,14);
        for(let k of [p,q,lip])k[1]+=.023;
        tri(p,q,plus(tip,[0,.008,0]),snow,18);
        if(i%2===0)ball(p,.022,.014,.023,snow,18,6);
        if(i%5===1)ball(lip,.021,.023,.021,j%2?berry:gold,j%2?8:5,8);
        if(i%3===1)ball([x+1.037*r*cos(a),p[1]-.037,z+.572*r*sin(a)],.014,.014,.014,gold,19,6);
      }
    }
    star(x,height*1.024,z+.02,.087,19);
  }
  function gardens(){
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const x=s*(1.012+i*.139),h=range(.56,1.08);
        tri([x-.117,0,.275],[x+.118,0,.275],[x,h,.275],pine,14);
      }
      save(3,.26);
      fir(s*1.233,1.266,.812,.343);
      save(3,.812);
      for(let i=0;i<3;i++){
        for(let j=0;j<14;j++){
          const x=s*range(.5,1.397),z=1.15+i*.277+range(-.065,.065);
          spray(x,.065,z,.121);
          if(j%2)holly(x,.064,z+.066,.034);
          ball([x,.033,z],.129,.054,.097,snow,18,6);
        }
        save(3,1.15+i*.277);
      }
      for(let j=0;j<14;j++){
        let x=s*(.542+j*.067);
        box([x,.096,1.978],.042,.186,.014,white,13);
        tri([x-.021,.189,1.988],[x,.222,1.988],[x+.021,.189,1.988],bone,13);
      }
      for(let y of [.047,.131])box([s*.978,y,1.96],.936,.024,.016,bone,13);
      save(3,1.975);
    }
    for(let j=0;j<294;j++){
      const x=range(-2.09,1.714),y=range(.16,2.91),z=range(.77,1.97);
      const k=range(.002,.008),p=[x,y,z];
      quad(p,p,p,p,[k,y,0],18,[-k,-k,0],[k,-k,0],[k,k,0],[-k,k,0]);
    }
    save(4);
  }
  // Smooth generalized cylinders. Sections are [axis, centre, centre, radius, radius].
  function loft(keys,map,col,mat,sides=24,slices=4){
    const count=(keys.length-1)*slices;
    function sample(u,a){
      const i=Math.min(keys.length-2,max(0,Math.floor(u))),t=u-i;
      const [x,y,z,r,w]=keys[i].map((x,j)=>{
        const l=keys[max(i-1,0)][j],h=keys[i+1][j],k=keys[min(i+2,keys.length-1)][j];
        return mix(x,h,t*t*(3-2*t))+.5*t*(1-t)*((h-l)*(1-t)-(k-x)*t);
      });
      return map(x,y+r*cos(a),z+w*sin(a),a);
    }
    let prev;
    for(let i=0;i<=count;i++){
      const q=i/slices;
      const row=[];
      for(let j=0;j<sides;j++){
        const a=j*tau/sides;
        const normal=unit(cross(sub(sample(q,a+.007),sample(q,a-.007)),sub(sample(q+.001,a),sample(q-.001,a))));
        row.push([sample(q,a),normal]);
      }
      if(prev)for(let j=0;j<sides;j++){
        const h=(j+1)%sides;
        const points=[prev[j],row[j],row[h],prev[h]];
        quad(...points.map(t=>t[0]),col,mat,...points.map(t=>t[1]));
      }
      prev=row;
    }
  }
  const skin=rgb(0xe4ae94),nail=rgb(0xe3a296),dress=rgb(0x3b7471);
  const start=[0,4.09,4.26],target=[0,.560,-.013];
  // Quaternius, Universal Base Characters (Standard), CC0. The two meshes
  // are baked from the same rig, in seated and gripping poses respectively.
  function figureMesh([positions,topology]){
    const unpack=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0)).buffer;
    const xyz=new Int16Array(unpack(positions)),indices=new Uint16Array(unpack(topology));
    const pts=[],normals=[];
    for(let i=0;i<xyz.length;i+=3){
      pts.push([xyz[i]/3200,xyz[i+1]/3200,xyz[i+2]/3200]);
      normals.push([0,0,0]);
    }
    for(let j=0;j<indices.length;j+=3){
      const a=indices[j],b=indices[j+1],c=indices[j+2];
      const n=cross(sub(pts[b],pts[a]),sub(pts[c],pts[a]));
      for(let k=0;k<3;k++){
        const out=normals[indices[j+k]];
        for(let i=0;i<3;i++)out[i]+=n[i];
      }
    }
    return {pts,indices,normals:normals.map(unit)};
  }
  function woman(){
    const {pts,indices,normals}=figureMesh(figureData[0]);
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      const height=(pts[a][1]+pts[b][1]+pts[c][1])/3;
      const head=height>2.63, shoes=height<-6.73, skirt=height<-1.13;
      const col=head?skin:shoes?rgb(0x442723):skirt?ink:dress;
      const mat=head?7:shoes?13:10;
      vertex(pts[a],normals[a],col,mat);
      vertex(pts[b],normals[b],col,mat);
      vertex(pts[c],normals[c],col,mat);
    }
    origin=[-.24,0,4.53];
    const vertical=(y,x,z)=>[x,y,z];
    // Skirt draped over the knees. The edge of the chair meets the back seam.
    loft([[-4.68,0,-3.53,1.47,.983],[-3.6,0,-3.51,1.455,.987],
      [-2.77,0,-2.02,1.559,2.556],[-2.248,0,-1.73,1.655,2.742],
      [-1.66,0,-1.717,1.662,2.653],[-1.226,0,-.606,1.55,1.49],
      [-.862,0,-.183,1.302,.935],[-.628,0,-.16,1.171,.854]],
      (y,x,z,a)=>[x+.039*cos(14*a+y),y,z+.048*sin(14*a+.28*y)],ink,10,88);
    loft([[-2.966,0,1.341,1.87,.213],[-2.54,0,1.371,1.866,.202],
      [-.413,0,1.42,1.944,.192],[.634,0,1.46,1.91,.162],
      [.855,0,1.461,1.751,.154],[.999,0,1.446,1.371,.063]],vertical,rgb(0x512d21),13,72);
    loft([[-2.68,0,1.51,1.699,.15],[-1.661,0,1.535,1.713,.16],
      [.191,0,1.616,1.795,.144],[.58,0,1.647,1.68,.104],[.78,0,1.659,1.266,.072]],vertical,ink,28,72);
    for(let row=0;row<7;row++){
      const y=.12-row*.281;
      for(let j=-2+(row%2)*.5;j<=2;j++){
        const z=1.758+.049*y-.009*j*j;
        ball([j*.562,y,z],.042,.042,.033,gold,5,12);
        ball([j*.562,y,z+.021],.026,.026,.021,ink,28,10);
      }
    }
    // Small brass upholstery tacks follow the chair's curved back.
    for(const s of [-1,1]){
      for(let i=0;i<10;i++){
        const x=.161*i;
        ball([s*x,.658-.042*x*x,1.738+sqrt(max(0,1-x*x/2.8))*.026],.022,.022,.021,gold,5,8);
      }
      for(let j=0;j<17;j++){
        const y=.448-.164*j;
        ball([s*1.66,y,1.677+.034*y],.022,.022,.022,gold,5,8);
      }
    }
    // High collar and brass piping follow the nape.
    loft([[2.26,0,.021,1.226,.707],[2.44,0,.034,.873,.613],
      [2.577,0,.041,.719,.631],[2.694,0,.055,.673,.598],[2.747,0,.022,.594,.553]],
      vertical,dress,10,66);
    for(let i=0;i<2;i++){
      const h=2.652+i*.047;
      loft([[h,0,.043,.704-.032*i,.635-.014*i],[h+.019,0,.042,.702-.034*i,.632-.013*i]],
        vertical,i?bone:gold,5,72,2);
    }
    loft([[2.745,0,.022,.593,.552],[2.733,0,.022,.557,.507],
      [2.651,0,.022,.454,.418],[2.54,0,.022,.389,.377]],vertical,ink,10,66);
    // Swept hair follows the tilted skull. Fine ridges gather into the ribbon.
    const hair=rgb(0x42221a);
    loft([[3.008,0,.288,.331,.154],[3.262,0,.173,.536,.33],
      [3.498,0,-.012,.698,.46],[3.783,0,-.241,.761,.658],
      [4.072,0,-.356,.791,.775],[4.335,0,-.442,.763,.807],
      [4.515,0,-.501,.709,.829],[4.751,0,-.459,.549,.68],
      [4.944,0,-.435,.277,.365],[4.991,0,-.422,.02,.03]],
      (y,x,z,a)=>{
        const s=.52*sin(a*34+2.4*y+2*sin(5*a))+.44*sin(17*a+4.6*y+1.4*sin(9*a+y));
        return [x*1.102+.012*s*cos(a),y-.142*max(0,z+.13),z+.012*s*sin(a)];
      },hair,9,172,6);
    const startKnot=vertices.length;
    ball([0,3.35,.838],.678,.577,.55,hair,9,52);
    for(let i=0;i<134;i++){
      const a=i*tau/134,rad=range(.982,1.021),shade=mul(hair,range(.83,1.27));
      const pt=t=>[.66*rad*cos(a+t*.81+.083*sin(t*6.+a*3))*sin(t),3.35+.568*rad*sin(a+t*.81+.083*sin(t*6.+a*3))*sin(t),.838+.55*cos(t)];
      for(let j=0;j<23;j++)rod(pt(.18+j*.089),pt(.269+j*.089),.006,shade,9,.006,4);
    }
    // Rose silk bow and trailing ends.
    const silk=rgb(0xb13c44);
    for(let s of [-1,1]){
      loft([[0,3.013,1.216,.064,.05],[.24,3.036,1.27,.112,.103],[.65,3.114,1.165,.212,.135],
        [.787,3.11,1.15,.216,.096],[.81,3.087,1.136,.14,.023]],
        (x,y,z,a)=>[s*x,y,z+.035*sin(4*a+3*x)],silk,8,40);
      loft([[1.357,s*.697,1.059,.128,.008],[1.801,s*.621,1.053,.128,.055],[2.36,s*.4,.97,.157,.059],
        [2.673,s*.32,1.087,.149,.051],[3.005,s*.104,1.217,.123,.046]],
        (y,x,z)=>[x+.047*sin(6*y),y,z+.032*sin(11*y+x*15)],silk,8,32);
    }
    // A garnet set in the gathered ribbon with a fine beaded bezel.
    ball([0,3.01,1.251],.148,.122,.121,rose,8,24);
    ball([0,3.02,1.346],.103,.099,.033,gold,5,24);
    for(let j=0;j<14;j++){
      const a=tau*j/14;
      ball([.087*cos(a),3.02+.084*sin(a),1.368],.014,.014,.016,bone,5,10);
    }
    ball([0,3.02,1.374],.065,.063,.047,rgb(0x941c26),26,20);
    for(let i=startKnot;i<vertices.length;i+=10){
      const x=vertices[i]+.24,y=vertices[i+1]-3.35,z=vertices[i+2]-5.368;
      vertices[i]=-.24+x*.84;
      vertices[i+1]=3.553+y*.942+z*.098;
      vertices[i+2]=5.089+z*.941-y*.112-max(0,-y-.32)*.24;
    }
    origin=[0,0,0];save(5);
  }
  function makeHand(){
    const {pts,indices:triangles,normals}=figureMesh(figureData[1]);
    const points=pts.map((p,i)=>[...p,...normals[i],...skin,7]);
    const indices=Array.from(triangles);
    // Curved nail plates sit on the last phalanx, in the hand's own coordinates.
    const fingers=[
      [1.46,.116,.231,.043],[1.558,.125,.086,.047],
      [1.433,.129,-.088,.044],[1.254,.128,-.231,.041]
    ];
    for(const [x,y,z,r] of fingers){
      loft([[-.083,.019,0,.004,r*.36],[-.061,.019,0,.009,r*.86],
        [.014,-.006,0,.011,r],[.057,-.021,0,.009,r*.78],[.065,-.03,0,.004,r*.46]],
        (a,b,c)=>[x+a,y+b-c*c*6,z+c],nail,8,16,3);
    }
    // Tuck the end of the forearm inside the knitted cuff.
    for(const p of points){
      const taper=1-.81*smooth(-.49,-.88,p[0]);
      p[1]=.24+(p[1]-.24)*taper;
      p[2]=-.056+(p[2]+.056)*taper;
    }
    const cuff=(x,y,z)=>[x,.238+1.08*(y-.247),1.06*z-.034];
    loft([[-3.89,.398,-.068,.365,.474],[-1.11,.279,-.054,.237,.34],[-.742,.253,-.026,.211,.323],
      [-.491,.247,-.021,.206,.298],[-.485,.247,-.021,.155,.171]],cuff,dress,10,42);
    for(let i=0;i<3;i++){
      const x=-.511-i*.038;
      loft([[x-.021,.247,-.021,.209,.307],[x,.247,-.021,.21,.305]],cuff,i===1?gold:bone,5,42,1);
    }
    for(let j=0;j<vertices.length;j+=10){
      indices.push(points.length);points.push(vertices.slice(j,j+10));
    }
    vertices=[];
    const data=new Float32Array(2*points.length*10),order=new Uint32Array(2*indices.length);
    order.set(indices);order.set(indices.map(i=>i+points.length),indices.length);
    const obj=buffers(data,10,[3,3,3,1],gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,order,gl.STATIC_DRAW);
    // Bind the nails and skin in the same rest space. Blend across each
    // knuckle so the finger pads stay solid while the creases can fold.
    const rig=points.map(([x,,z])=>{
      const digit=z>.31?4:z>.142?0:z>-.017?1:z>-.171?2:3;
      const weights=joints[digit].map(([at,,radius])=>smooth(at-radius,at+radius,x));
      if(digit===4)weights[1]*=smooth(.31,.393,z+.062*smooth(.53,.72,x));
      // Bank the palm towards the opposing thumb. Ease the transition
      // from the metacarpals to the fingers across the knuckle line.
      const bank=smooth(.08,.71,x)*(1-smooth(.278,.363,z));
      const ridge=smooth(.58,.835,x)*(1-smooth(.835,1.096,x));
      const rise=bank*(.068+.028*ridge);
      return {digit,weights,rise};
    });
    return {...obj,points,data,rig,count:order.length};
  }
  // Joint centres (x,y), skin blend radius. From the fingertip to the palm.
  const joints=[
    [[1.32,.122,.054],[1.07,.18,.07],[.74,.19,.09]],
    [[1.414,.13,.057],[1.134,.19,.074],[.74,.21,.09]],
    [[1.315,.134,.054],[1.07,.19,.07],[.74,.2,.09]],
    [[1.15,.125,.048],[.954,.16,.064],[.68,.19,.084]],
    [[.806,.009,.113],[.55,.134,.125]]
  ];
  // The underside of the base rests on the desk (y = 0) for the whole loop.
  const offset=[0,.0175,-.515];
  const openEnd=5.67, openAngle=2.813;
  const unpinch=openEnd+.37, leftRelease=unpinch+.38;
  function fingerPose(t,right,away,brace){
    const leave=right?unpinch:leftRelease;
    const land=right?2.015:1.89;
    const reachOut=smooth(land-.94,land-.29,t);
    const gather=smooth(leave-.143,leave+.249,t);
    const spread=reachOut*(1-gather);
    return joints.map((chain,i)=>{
      let bend,fan;
      if(i===4){
        if(right){
          // Roll the thumb under the cover only as its edge comes up.
          const hook=smooth(2.65,2.88,t)*(1-smooth(leave+.11,leave+.364,t));
          const dip=smooth(2.51,2.84,t)*(1-smooth(leave+.17,leave+.57,t));
          const support=smooth(3.2,4.29,t)*(1-smooth(leave+.09,leave+.39,t));
          const relax=smooth(leave+.14,leave+.54,t);
          bend=[.047+.165*dip+.074*relax,mix(-.024,-.278,dip)-.087*away-(.216-.061*smooth(3.69,4.32,t))*support];
          const lip=.0034*(1-smooth(2.44,2.6,t));
          fan=mix(-.173+.056*dip+lip,.05,hook)+.09*away-.036*relax;
        }else{
          // The left thumb stays alongside the bottom sheet.
          const relax=smooth(leave+.012,leave+.476,t);
          bend=[.047+.074*relax,-.055-.005*away];
          fan=-.0557+.09*away-.036*relax;
        }
      }else{
        const touch=smooth(land-.35+i*.062,land+i*.073,t);
        const peel=right?smooth(leave-.02-i*.03,leave+.26-i*.024,t):smooth(leave-.034-i*.066,leave+.213-i*.061,t);
        const rest=1-smooth(land-.97+i*.049,land-.24+i*.038,t)+
          (right?smooth(leave+.42-i*.03,leave+.99-i*.04,t):smooth(leave+.071-i*.028,leave+.65-i*.037,t));
        const press=touch*(1-peel);
        const pressure=right?0:.004;
        const load=right?smooth(2.24,3.48,t):0;
        // The two bearing pads stay on the paper. The outer fingers flex
        // independently as the grip takes weight and again on release.
        const outer=max(0,i-1);
        const curl=(.193+i*.047)*rest;
        const freeCurl=outer*(right?(.068-.099*smooth(3.51,3.92,t))*smooth(2.35+.083*outer,3.21+.098*outer,t)
          *(1-smooth(leave-.11,leave+.59,t)):.044*press);
        const flex=press*(.064+i*.022+.034*load);
        const reach=sin(PI*reachOut)*(1-press);
        bend=[
          -.018-.021*press-.43*curl-.39*freeCurl,
          -.024-flex-curl-freeCurl-.083*reach,
          -.143-.09*rest+press*([-.024,.007,-.035,-.071][i]+.017*load-pressure+(right?.022*outer*smooth(3.5,3.9,t):.011*outer))
            -.047*reach-.023*outer*rest
        ];
        fan=[.114,.032,-.055,-.135][i]*spread*(1-.73*press)+[.003,.001,.003,.017][i]*gather;
        if(right)fan+=outer*.02*press*smooth(2.43,3.41,t);
        else if(i===0)fan-=.035*brace*press;
      }
      const rotations=chain.map(([x,y],j)=>({x,y,c:cos(bend[j]),s:sin(bend[j])}));
      return {rotations,fc:cos(fan),fs:sin(fan),axis:[.21,.06,-.085,-.245,.39][i]};
    });
  }
  function hands(t,offset,hinge){
    let base=0;
    for(let s of [-1,1]){
      const right=s===1;
      const land=right?2.045:1.918,leave=right?unpinch:leftRelease;
      const approach=smooth(right?.59:.27,land,t);
      const release=smooth(leave-.018,leave+(right?.594:.397),t);
      const retreat=right?smooth(leave+.41,leave+1.82,t):smooth(leave+.052,leave+1.32,t);
      const away=1-approach+retreat;
      const arc=sin(PI*approach),swing=sin(PI*release);
      // Change grip along the top corner as the wrist goes over the fold.
      // Keep the contact point on the cover's arc while withdrawing sideways.
      const turn=right?smooth(3.28,5.31,t):0;
      // Wait until the raised cover clears the fingertip before the
      // left index rolls onto the lower leaf.
      const brace=right?0:1-smooth(.088,.342,hinge);
      const yaw=right?.946+.173*away-.113*arc-1.2*turn:
        1.032+.166*brace+.13*away+.068*arc-.078*swing;
      const clear=right?smooth(leave+.48,leave+1.28,t):0;
      const follow=smooth(leave+.58,leave+1.73,t);
      const pitch=right?hinge*(1-follow):0;
      const roll=right?0:-.134*arc;
      const cr=cos(roll),sr=sin(roll);
      const co=cos(yaw),si=sin(yaw),C=cos(pitch),S=sin(pitch);
      const edge=right?2.065+.074*turn:1.92;
      const x0=(right?1.62-.134*smooth(3.2,4.29,t)-.029*turn-.014*sin(PI*turn):1.663)+(right?.885:.404)*release+1.97*away;
      const y0=offset[1]+(right?.023:0)+(right?edge*sin(hinge):0)+.276*sin(PI*away)+
        .299*away+.173*(1-smooth(land-.482,land,t))+(right?.078*smooth(leave+.388,leave+.68,t)+.45*clear:.192*release);
      const z0=offset[2]+edge*(right?cos(hinge):1)+1.22*away+.156*arc+(right?.66*clear:.117*swing);
      const pose=fingerPose(t,right,away,brace);
      // Hinge the forearm about the wrist on a separate curve. A blend
      // across the base of the hand preserves continuity at the cuff.
      const wristAngle=right?-min(.67,.54*pitch)+.081*arc:.095*arc-.094*swing;
      const cw=cos(wristAngle)-1,sw=sin(wristAngle);
      const wristY=.34-min(pitch,1.12)*.234;
      const wristZ=(1.051-.06)*si-.43*co;
      const bend=turn*(1-clear);
      const wristX=(1.051-.06)*co+.49*si;
      const raised=smooth(3.32,4.08,t)*(1-smooth(4.33,5.07,t));
      const liftArm=.54*bend-.56*raised,sweep=.23*bend+.88*raised;
      const data=moving.data;
      for(let i=0;i<moving.points.length;i++){
        const p=moving.points[i],{digit,weights,rise}=moving.rig[i];
        let x=p[0],y=p[1],z=p[2],nx=p[3],ny=p[4],nz=p[5];
        const {rotations,fc,fs,axis}=pose[digit];
        const w=weights[weights.length-1];
        if(w>0){
          for(let j=0;j<rotations.length;j++){
            if(!weights[j])continue;
            const joint=rotations[j],c=(joint.c-1)*weights[j],sn=joint.s*weights[j];
            const dx=x-joint.x,dy=y-joint.y;
            x+=c*dx-sn*dy;y+=c*dy+sn*dx;
            const d=c*nx-sn*ny;
            ny+=c*ny+sn*nx;nx+=d;
          }
          const dx=x-rotations.at(-1).x,dz=z-axis,c=w*(fc-1),sn=w*fs;
          x+=c*dx-sn*dz;z+=c*dz+sn*dx;
          const d=c*nx-sn*nz;
          nz+=c*nz+sn*nx;nx+=d;
        }
        // Keep the palm level as the pads descend. Let the wrist take
        // the tilt of the cover instead of bending the fingers back.
        y+=.082+rise+.03*smooth(.61,-.148,p[0])-min(pitch,1.12)*.37*smooth(.49,-.69,p[0]);
        // Let the pad of the resting thumb flatten gently against the desk.
        if(!right&&digit===4&&y<.044){
          y+=.036*((.044-y)/.095)**2*(1-smooth(0,.13,away));
        }
        const ry=y-.184,rz=z-.215;
        y=.184+cr*ry-sr*rz;
        z=.215+sr*ry+cr*rz;
        const normalY=cr*ny-sr*nz;
        nz=sr*ny+cr*nz;ny=normalY;
        const a=(1.051-x)*co-(z-.43)*si,b=(1.051-x)*si+(z-.43)*co;
        const q=base+10*i;
        const arm=smooth(.42,-.22,p[0]);
        const dy=y-wristY,dz=b-wristZ;
        const height=y+arm*(cw*dy+sw*dz),depth=b+arm*(cw*dz-sw*dy);
        data[q]=s*(x0+a);
        data[q+1]=y0+height*C+depth*S;
        data[q+2]=z0-height*S+depth*C;
        const lateral=-nx*si+nz*co;
        const up=ny+arm*(cw*ny+sw*lateral);
        const along=lateral+arm*(cw*lateral-sw*ny);
        data[q+3]=s*(-nx*co-nz*si);
        data[q+4]=up*C+along*S;
        data[q+5]=-up*S+along*C;
        if(right&&arm>0){
          const span=(a-wristX)*arm;
          data[q+1]+=liftArm*span;
          data[q+2]+=sweep*span;
          data[q+3]-=arm*(liftArm*data[q+4]+sweep*data[q+5]);
        }
        data[q+6]=p[6];data[q+7]=p[7];data[q+8]=p[8];data[q+9]=p[9];
      }
      base+=10*moving.points.length;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,moving.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,moving.data);
  }
  // Cubic Hermite paths with explicit velocities in world units per second.
  function path(t,keys){
    for(let i=1;i<keys.length;i++){
      const [a,x,v]=keys[i-1],[b,y,w]=keys[i];
      if(t>b)continue;
      const u=clamp((t-a)/(b-a),0,1),r=u*u*(3-2*u);
      return x.map((p,j)=>mix(p,y[j],r)+(b-a)*u*(1-u)*((1-u)*(v?.[j]||0)-u*(w?.[j]||0)));
    }
    return keys.at(-1)[1];
  }
  const pane=[.625,.454,.085];
  function outside(t){
    const eye=path(t,[
      [0,start],[2.36,[0,4.07,4.262],[0,-.036,.014]],
      [3.95,[.46,3.43,4.578],[.553,-.25,.252]],
      [5.63,[1.203,3.116,4.48],[.036,-.049,.027]],
      [6.16,[1.204,3.092,4.478],[-.041,-.092,-.034]],
      [8.1,[.686,1.798,4.273],[-.056,-.257,-.24]],
      [11,[-.19,1.121,3.12],[-.096,-.182,-.487]],
      [12.5,[-.023,.837,2.277],[.321,-.163,-.556]],
      [13.8,[.485,.585,1.52],[.263,-.171,-.572]],
      [15.2,[.625,.454,.813],[0,0,-.463]],
      [16.8,[.625,.454,.235],[0,0,-.245]]]);
    return [eye,path(t,[[0,target],[2.4,target],[4,[0,.948,.233]],[5.74,[.08,.539,.104]],[9,[0,.746,.082]],[11.67,[.012,.662,.137]],[13.53,[.522,.489,.09],[.223,-.061,0]],[14.83,pane]])];
  }
  function behind(t){
    return [path(t,[
      [8,[.52,2.84,22.8]],[15,[.74,3.62,20.38],[.12,.25,-.87]],
      [17,[1.13,4.21,17.51],[.26,.41,-2.18]],
      [20.4,[1.852,5.052,10.298],[.372,.282,-1.651]],
      [22.56,[2.406,5.516,7.14],[.032,-.004,-1.15]],
      [24.66,[2.366,5.254,5.079],[-.288,-.308,-.82]],
      [26.94,[1.213,4.24,3.58],[-.608,-.38,-.146]],
      [30,start]]),
      path(t,[[8,[-.214,1.05,3.31]],[15,[-.183,1.285,3.21]],
        [17,[0,1.313,3.01]],[20,[.164,1.19,2.112],[.329,-.188,-.581]],
        [22.64,[1.025,.42,.671],[.151,-.327,-.412]],
        [24.621,[1.071,.082,.126],[-.164,-.084,-.118]],
        [28.32,target],[30,target]])];
  }
  const screen=`
    out vec2 uv;
    void main(){
      uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const grade=program(screen,noiseGL+`
    in vec2 uv;
    uniform sampler2D image,depth;
    uniform vec2 size;
    uniform float focus,strength,time;
    out vec4 color;
    void main(){
      float d=.128/(1.001-(2.*texture(depth,uv).r-1.));
      float coc=clamp(abs(1.-focus/d)*strength,0.,.012);
      vec3 col=texture(image,uv).rgb;
      vec3 bloom=vec3(0.);
      float weight=1.,occlusion=0.;
      vec2 aspect=vec2(size.y/size.x,1.);
      for(int i=1;i<=16;i++){
        float t=float(i);
        vec2 dir=vec2(sin(2.4*t),cos(2.4*t))*sqrt(t/16.)*aspect;
        vec3 sampleCol=texture(image,uv+dir*coc).rgb;
        float w=1.+1.8*smoothstep(.76,1.,sampleCol.r);
        col+=sampleCol*w;
        weight+=w;
        float reach=clamp(.042/max(d,.3),.005,.029);
        float nearDepth=.128/(1.001-(2.*texture(depth,uv+dir*reach).r-1.));
        float delta=(d-nearDepth)/d;
        occlusion+=smoothstep(.003,.012,delta)*(1.-smoothstep(.015,.063,delta));
        vec3 low=textureLod(image,uv+dir*.016,3.).rgb;
        bloom+=max(low-.66,0.);
      }
      col/=weight;
      col*=1.-occlusion*.026*smoothstep(.51,1.76,d)*(1.-.96*smoothstep(16.5,19.,time)*(1.-smoothstep(25.,26.6,time)));
      col+=bloom*vec3(.028,.026,.023);
      // Wide halation from bright amber surfaces, independent of focus.
      vec3 spread=textureLod(image,uv,5.1).rgb;
      float glow=smoothstep(.58,.97,spread.r)*smoothstep(.12,.39,spread.r-spread.b);
      col+=vec3(.072,.035,.013)*glow;
      col=col*(1.072-.645*sq(uv-.5));
      col=max(vec3(.0),col-vec3(.044,.036,.025));
      col+=vec3(.018,.014,.018)+.012*(hash(gl_FragCoord.xy)-.5);
      color=vec4(col,1.);
    }`);
  if(!window.recordFrames){
    const width=clamp(Math.round(innerWidth*devicePixelRatio/16)*16,960,1920);
    canvas.width=width;canvas.height=width*9/16;
  }
  const w=canvas.width,h=canvas.height;
  const shadowSize=2048;
  function texture(width,height,isDepth,shadow=false){
    const obj=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,obj);
    gl.texImage2D(gl.TEXTURE_2D,0,isDepth?gl.DEPTH_COMPONENT24:gl.RGBA8,width,height,0,
      isDepth?gl.DEPTH_COMPONENT:gl.RGBA,isDepth?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
    const param=(i,v)=>gl.texParameteri(gl.TEXTURE_2D,i,v);
    const filter=isDepth&&!shadow?gl.NEAREST:gl.LINEAR;
    param(gl.TEXTURE_MIN_FILTER,isDepth?filter:gl.LINEAR_MIPMAP_LINEAR);
    param(gl.TEXTURE_MAG_FILTER,filter);
    param(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(shadow)param(gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    return obj;
  }
  const mip=()=>gl.generateMipmap(gl.TEXTURE_2D);
  // Four original designs, drawn once and mipmapped for the travelling camera.
  // Top row: gilt binding mask, painted china. Bottom: knit repeat, gift wrap.
  function makeOrnaments(){
    const sheet=document.createElement('canvas');
    sheet.width=sheet.height=1024;
    const g=sheet.getContext('2d');
    g.lineCap='round';g.lineJoin='round';
    const circle=(x,y,r,fill=true)=>{
      g.beginPath();g.arc(x,y,r,0,tau);
      if(fill)g.fill();else g.stroke();
    };
    const stroke=d=>g.stroke(new Path2D(d));
    function repeat(n,draw){
      g.save();
      for(let i=0;i<n;i++){draw(i);g.rotate(tau/n)}
      g.restore();
    }
    function flake(r){
      g.save();g.scale(r/100,r/100);g.lineWidth=4;
      repeat(6,()=>{
        stroke('M0 0 V98 M-16 73 L0 88 16 73 M-24 49 L0 68 24 49 M-15 26 L0 46 15 26');
        circle(0,100,4);
        circle(22,39,3);
      });
      g.restore();
    }
    g.fillStyle='#000';g.fillRect(0,0,1024,1024);
    g.fillStyle=g.strokeStyle='#fff';
    g.save();g.translate(256,256);g.scale(1,.737);
    for(const [r,w] of [[212,2],[205,4],[198,1.6]]){
      g.lineWidth=w;g.strokeRect(-r,-r-88,r*2,r*2+176);
    }
    for(const sx of [-1,1])for(const sy of [-1,1]){
      g.save();g.scale(sx,sy);g.translate(-196,-284);
      g.lineWidth=2.6;
      stroke('M0 150 Q-3 77 58 58 T120 0 M0 101 C0 56 47 82 33 43 S110 18 128 0');
      stroke('M0 0 C67 6 2 63 4 29 Q8 8 20 24 M0 0 L77 77');
      for(let j=0;j<5;j++){
        g.save();g.translate(32+j*16,41-j*6);g.rotate(.83+j*.13);
        g.fill(new Path2D('M0 0 Q-16 -8 0 -26 Q10 -13 0 0'));g.restore();
      }
      circle(77,77,4);g.translate(106,102);flake(27);g.restore();
    }
    for(const r of [119,125,151])circle(0,0,r,false);
    repeat(36,()=>{
      circle(0,137,3.8);
      g.lineWidth=2;stroke('M-10 126 L0 150 10 126');
    });
    repeat(8,()=>{
      g.lineWidth=2;
      stroke('M-10 114 Q0 99 10 114 M0 153 L0 179');
      circle(0,181,3.8);
    });
    flake(91);
    for(let s of [-1,1]){
      g.save();g.scale(1,s);g.translate(0,224);flake(27);
      for(let j of [-1,1]){
        g.save();g.scale(j,1);g.lineWidth=2;
        stroke('M36 0 Q83 6 122 -28 Q146 -54 116 -62 Q95 -61 104 -45');
        circle(36,0,3);g.restore();
      }
      g.restore();
    }
    g.restore();

    g.save();g.translate(512,0);
    g.fillStyle='#fcf1dd';g.fillRect(0,0,512,512);
    g.strokeStyle='#b78940';g.lineWidth=5;
    stroke('M0 44H512 M0 468H512 M0 69H512 M0 443H512');
    g.lineWidth=4;stroke('M0 256 Q132 143 256 256 T512 256');
    for(let i=0;i<2;i++){
      g.save();g.translate(128+256*i,256);g.rotate(i*PI);
      for(const a of [-1.05,-.57,.1,.85,1.4]){
        g.save();g.rotate(a);g.scale(.84,1.15);
        g.fillStyle=a<0?'#164338':'#42634a';
        g.fill(new Path2D('M0 0 Q-8 -46 -44 -56 Q-14 -74 -30 -92 Q-7 -95 0 -136 Q9 -99 30 -92 Q21 -66 44 -56 Q16 -52 0 0'));
        g.strokeStyle='#c29c53';g.lineWidth=3;stroke('M0 0V-119 M-23 -55L0 -38 23 -55');g.restore();
      }
      for(let j=0;j<3;j++){
        g.fillStyle='#98231f';circle(-28+j*28,j===1?-3:26,22);
        g.fillStyle='#faac7d';circle(-34+j*28,j===1?-9:20,5);
      }
      g.restore();
    }
    g.restore();

    // Fair Isle chart. Each cell is a pair of slanting strands of yarn.
    g.save();g.translate(0,512);
    const yarn=['#123d39','#efdebb','#b9483e','#cf9e5d'];
    for(let j=0;j<32;j++)for(let i=0;i<32;i++){
      const x=abs(i-15.5),y=abs(j-15.5),a=max(x,y),b=min(x,y);
      let id=0;
      if(y>14)id=1;
      else if(y>10)id=(i+j)%2?2:3;
      else if(y>9)id=1;
      else if(a<9&&(b<1||a-b<1||abs(b+a-6)<1||a===7.5&&b===1.5))id=1;
      else if(abs(x-12)+y<3)id=3;
      else if(x>10&&abs(y-6)<1)id=1;
      else if(x>7&&abs(x+y-16)<1)id=2;
      if(a<2)id=2;
      g.fillStyle=yarn[id];g.fillRect(i*16,j*16,16,16);
      g.strokeStyle='#0004';g.lineWidth=3;
      g.beginPath();g.moveTo(i*16+1,j*16);g.lineTo(i*16+8,j*16+15);
      g.lineTo(i*16+15,j*16);g.stroke();
    }
    g.restore();
    g.save();g.beginPath();g.rect(512,512,512,512);g.clip();g.translate(768,768);
    for(let i of [-1,0,1])for(let j of [-1,0,1]){
      g.save();g.translate(i*256,j*256);
      g.lineWidth=4;stroke('M0 -234 L234 0 0 234 -234 0 Z');
      if((i+j)%2)repeat(4,()=>stroke('M-30 0 Q0 0 0 60 Q0 0 30 0'));
      else flake(92);
      g.restore();
    }
    g.restore();
    // Separate layers prevent the gilding bleeding into the china at lower mip levels.
    const tx=gl.createTexture(),target=gl.TEXTURE_2D_ARRAY;
    gl.bindTexture(target,tx);
    gl.texStorage3D(target,10,gl.RGBA8,512,512,4);
    const tile=document.createElement('canvas');
    tile.width=tile.height=512;
    const ctx=tile.getContext('2d');
    for(let i=0;i<4;i++){
      ctx.drawImage(sheet,-512*(i%2),-512*Math.floor(i/2));
      gl.texSubImage3D(target,0,0,0,i,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,tile);
    }
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(target);
    return tx;
  }
  async function load(src){
    const img=new Image();
    img.src=src;
    await img.decode();

    const tx=texture(img.width,img.height,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    mip();return tx;
  }
  function targetBuffer(shadow=false){
    const buffer=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    const tx=shadow?null:texture(w,h,false);
    if(tx)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tx,0);
    else {gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
    const depth=shadow?texture(shadowSize,shadowSize,true,true):texture(w,h,true);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer');
    return {buffer,tx,depth};
  }
  const light=targetBuffer(true),nested=targetBuffer(),frame=targetBuffer();
  let moving,steam;
  const empty=gl.createVertexArray();
  let cover,wall,atlas,ornaments,active;
  const loc=name=>gl.getUniformLocation(active,name);
  const use=prog=>{gl.useProgram(prog);active=prog};
  const num=(name,x)=>gl.uniform1f(loc(name),x);
  const vec=(name,v)=>gl.uniform3fv(loc(name),v);
  function bind(name,obj,unit){
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,obj);
    gl.uniform1i(loc(name),unit);
  }
  function render(t,interior,buffer,jitter){
    const [eye,aim]=interior?behind(t):outside(t);
    const forward=unit(sub(aim,eye)),right=unit(cross(forward,[0,1,0])),up=cross(right,forward);
    const deskView=interior?smooth(25,29.65,t):1-smooth(2.46,4.37,t);
    const f=1.185-.061*deskView-(interior?.121*smooth(17,22,t)*(1-smooth(23.2,27,t)):0)-.105*smooth(2.5,3.84,(interior?0:t))*(1-smooth(4.2,6.25,(interior?0:t)));
    const T=interior?0:t;
    const hinge=openAngle*smooth(2.44,openEnd,T);
    const useGate=!interior&&t>=8.01;
    const gate=[.5,.5,0];
    if(useGate){
      const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),to=sub(pane,eye),d=dot(to,forward);
      gate[0]+=dot(to,right)*f*h/w/d;gate[1]+=dot(to,up)*f/d;
      const ratio=.377*f/d;
      gate[2]=ratio<.8?ratio:1-.2*(1-clamp((ratio-.8)/.4,0,1))**2;
    }
    const drawHand=!interior&&t>.2&&t<7.98;
    if(drawHand)hands(T,offset,hinge);
    gl.enable(gl.DEPTH_TEST);
    for(let pass=1;pass>=0;pass--){
      gl.bindFramebuffer(gl.FRAMEBUFFER,pass?light.buffer:buffer.buffer);
      gl.viewport(0,0,pass?shadowSize:w,pass?shadowSize:h);
      gl.clearColor(.27,.159,.089,1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      use(pass?depthOnly:model);
      if(!pass){
        bind('shadows',light.depth,0);bind('cover',cover,1);bind('wall',wall,2);
        bind('inside',useGate?nested.tx:wall,3);
        bind('atlas',atlas,4);
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY,ornaments);
        gl.uniform1i(loc('ornaments'),5);
      }
      vec('eye',eye);vec('forwardV',forward);vec('rightV',right);vec('upV',up);
      gl.uniform2f(loc('projection'),2*f*h/w,2*f);
      gl.uniform2f(loc('jitter'),jitter/w,jitter/h);
      gl.uniform2f(loc('size'),w,h);
      num('lightPass',pass);num('time',interior?t:T);num('hinge',hinge);vec('offset',offset);
      num('bloom',mix(-1,1.84,smooth(7.09,10.72,T)));vec('gate',gate);
      function draw(obj,group,pivot){
        gl.uniform1i(loc('part'),group);
        num('pivot',pivot);
        num('fold',PI*.5*smooth(.018,.791+.091*pivot,hinge/openAngle));
        gl.bindVertexArray(obj.vao);
        if(group===6)gl.drawElements(gl.TRIANGLES,obj.count,gl.UNSIGNED_INT,0);
        else gl.drawArrays(gl.TRIANGLES,0,obj.count);
      }
      for(let obj of batches){
        if(obj.group===3&&hinge<.082)continue;
        if(obj.group===4&&(T<7.7||T>14.9||pass))continue;
        // Once the shoulder has left the frame, switch to first-person
        // geometry before the camera reaches the viewer's eye position.
        if(obj.group===5&&(!interior||t>27.45))continue;
        draw(obj,obj.group,obj.pivot);
      }
      if(drawHand)draw(moving,6,0);
      if(!pass){
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        draw(steam,7,0);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,buffer.tx);mip();
    return hypot(...sub(eye,aim));
  }
  function paint(t,jitter=0){
    if(t>=duration-1/frameRate||t<0)t=0;
    if(t>=8.01&&t<16.8)render(t,true,nested,jitter);
    const focus=render(t,t>=16.8,frame,jitter);
    gl.viewport(0,0,w,h);
    gl.disable(gl.DEPTH_TEST);
    use(grade);
    bind('image',frame.tx,0);bind('depth',frame.depth,1);
    num('focus',focus);
    num('strength',.008*(1-smooth(13.6,15.54,t)+smooth(16.8,18.5,t))*
      (1-.76*smooth(18.5,20.7,t)*(1-smooth(22.4,24.78,t))));
    num('time',t);gl.uniform2f(loc('size'),w,h);
    gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  async function main(){
    [cover,wall,atlas]=await Promise.all(cardTextures.map(load));
    ornaments=makeOrnaments();
    desk();house();gardens();woman();moving=makeHand();steam=teaSteam();
    $('error').hidden=true;
    if(window.recordFrames)return window.recordFrames(paint,gl,duration);
    let clock=0,previous,paused=false;
    function play(now){
      if(previous&&!paused)clock=(clock+(now-previous)/1000)%duration;
      if(!paused)paint(clock);
      previous=now;requestAnimationFrame(play);
    }
    canvas.onclick=()=>paused=!paused;
    requestAnimationFrame(play);
  }
  main().catch(e=>{
    $('error').hidden=false;$('error').textContent=e.message;
    if(window.fault)window.fault(e.stack);
    else console.error(e);
  });
})();
