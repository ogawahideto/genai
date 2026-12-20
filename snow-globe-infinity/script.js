// Infinite snow globe. Adapted from snow-globe-codex geometry, optics and fluid solver.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('scene');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) {
    $('error').hidden = false;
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
  const cfg={amount:83,viscosity:55},inner=.975,yaw=0,room=gl.createTexture();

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
  // View space has positive depth. Only submerged objects receive the lens
  // correction, which tapers off as the camera enters the sphere.
  const common = `
    uniform vec2 size;
    uniform vec3 eye, rightV, upV, forwardV, shift;
    uniform float focal, roll, wetLens, portal, innerR;
    uniform sampler2D room, nextRoom;
    uniform highp sampler2D heights;
    const float light=1.07, power=1.;
    vec3 grade(vec3 c){return c;}
    vec3 tint(){return vec3(1.);}
    mat2 rot(float a) {
      float c = cos(a), s = sin(a);
      return mat2(c,s,-s,c);
    }
    float hash(vec2 p) {
      vec3 p3 = fract(p.xyx * .1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    vec3 camera(vec3 world){
      vec3 d=world-eye;
      return vec3(dot(d,rightV),dot(d,upV),dot(d,forwardV));
    }
    vec3 view(vec3 p){
      p.xy=rot(roll)*p.xy;
      return camera(p+shift);
    }
    vec4 project(vec3 q,bool wet){
      if(wet && wetLens>0.){
        vec3 centre=camera(shift);
        vec3 axis=normalize(centre);
        float z=dot(q-centre,axis);
        vec3 radial=q-centre-axis*z;
        float h=length(radial);
        float mag=1.+wetLens*(.263+.209*z+.034*h*h)*(1.-smoothstep(.63,.99,h));
        q+=radial*(mag-1.);
      }
      return vec4(q.xy*(2.*focal/size),q.z*1.00022-.005,q.z);
    }
  `;
  const screenQuad = `
    void main() {
      vec2 xy = vec2(gl_VertexID==1 ? 3. : -1., gl_VertexID==2 ? 3. : -1.);
      gl_Position = vec4(xy,0.,1.);
    }`;
  const plate = program(screenQuad, common + `
    out vec4 color;
    uniform bool front;
    vec3 photo(vec2 uv, float lod) {
      return textureLod(room,vec2(uv.x,1.-uv.y),lod).rgb;
    }
    float box(vec2 p,vec2 w,float fuzz) {
      vec2 d = abs(p)-w;
      return 1.-smoothstep(-fuzz,fuzz,max(d.x,d.y));
    }
    float sq(vec2 p) { return dot(p,p); }
    // Curved highlights from the tall windows, a softbox and fairy lights.
    vec3 studio(vec3 v) {
      vec3 c = vec3(.012,.025,.05);
      vec2 w = vec2(atan(v.x,v.z), asin(clamp(v.y,-1.,1.)));

      w.x += .044*sin(w.y*4.);
      vec2 p = w-vec2(-.93,.64);
      float frame = box(p,vec2(.44,.53),.071);
      float bars = (1.-box(p+vec2(.04,0),vec2(.025,.54),.025))*
        (1.-box(p-vec2(0,.04),vec2(.5,.023),.036));
      c += vec3(.58,.79,1.)*frame*bars*(.22+.78*smoothstep(-.56,.53,p.y));
      c += vec3(.38,.59,1.)*(.6*box(w-vec2(-1.91,.21),vec2(.108,.8),.065)
        +.16*box(w-vec2(-1.92,.21),vec2(.33,.82),.13));
      c += vec3(1.,.78,.5)*(.65*box(w-vec2(2.12,.1),vec2(.06,.67),.045)
        +.23*box(w-vec2(1.84,.23),vec2(.042,.69),.035));
      c += vec3(.7,.84,1.)*.79*box(w-vec2(.06,1.22),vec2(.84,.047),.036);
      c += vec3(.21,.31,.53)*exp(-2.5*sq(w+vec2(1.,-.87)));
      vec2 g = w*vec2(4.6,5.1);
      vec2 id = floor(g);
      float t = hash(id);
      c*=1.-smoothstep(1.22,1.56,abs(w.y));
      float d = length(fract(g)-.18-.64*vec2(hash(id+34.),hash(id+8.)));
      float spots = (1.-smoothstep(.12,.27,d))*.53+.7*(1.-smoothstep(.052,.14,d));
      c += vec3(1.,.69,.31)*spots*t*smoothstep(.7,1.5,abs(w.x))*step(.72,t)*(1.-smoothstep(.18,.92,abs(w.y)));
      return c;
    }
    void main(){
      vec2 pixel=gl_FragCoord.xy;
      vec2 uv=(pixel-size*.5)/focal;
      vec3 ray=normalize(uv.x*rightV+uv.y*upV+forwardV);
      vec3 cam=eye-shift;
      float t=-dot(cam,ray);
      vec3 across=cam+t*ray;
      float r=length(across);
      float z=sqrt(max(0.,1.-r*r));
      vec3 n=across-z*ray;
      float skin=(1.-smoothstep(.998,1.002,r))*smoothstep(-.705,-.68,(rot(-roll)*n.xy).y);
      vec2 p=vec2(dot(across,rightV),dot(across,upV));
      if(!front){
        // Infinite wall behind a perspective desktop with contact shadows.
        vec2 wall=eye.xy+ray.xy*((eye.z+5.6)/max(.01,-ray.z));
        float span=13.55+max(0.,eye.z-4.15)*1.38;
        vec2 bg=vec2(.5+wall.x/span,.34+(wall.y+1.085)*1.778/span);
        vec3 col=photo(clamp(bg,vec2(.003,.342),vec2(.997)),0.)*.97;
        float edgeWall=smoothstep(.46,.54,abs(bg.x-.5));
        vec3 shade=vec3(.05,.026,.019)+vec3(.035,.02,.015)*noise(wall*vec2(2.,16.));
        col=mix(col,shade,max(edgeWall,1.-smoothstep(.284,.342,bg.y)));
        float dist=(eye.y+1.085)/max(.0001,-ray.y);
        vec2 f=eye.xz+ray.xz*dist;
        if(f.y>-5.6 && f.y<1.85 && abs(f.x)<3.8 && ray.y<0.){
          vec2 tex=vec2(.5+f.x/(5.4-f.y*.76),.34*(1.-(f.y+5.6)/7.9));
          tex.x=1.-abs(mod(tex.x,2.)-1.);
          col=photo(tex,.25);
          col+=vec3(.061,.021,.012)*(.4+.6*noise(f*vec2(3.,58.)));
          vec2 dx=f-shift.xz;
          float q=length(dx);
          col*=1.-.62*exp(-q*q*1.4)-.34*(1.-smoothstep(.68,.89,q));
          col*=1.-.74*exp(-sq((f-vec2(-1.94,-.33))*vec2(1.14,1.29)));
          col*=1.-.85*exp(-5.*sq(f-vec2(1.63,-.48)));
          col+=vec3(.63,.29,.07)*exp(-sq((f-vec2(1.64,.1))*vec2(2.9,.86)))*
            (.56+.44*noise(f*vec2(12.,175.)));
          col+=vec3(.41,.22,.08)*exp(-18.*abs(q-.89))*smoothstep(.1,.9,dx.x);
          col+=vec3(.15,.22,.33)*exp(-14.*abs(q-.84))*smoothstep(.24,1.,-dx.x);
          for(int i=0;i<4;i++){
            vec2 pos=i==0?vec2(-1.36,.52):i==1?vec2(-1.13,.75):i==2?vec2(1.54,.4):vec2(1.27,.52);
            col*=1.-.84*exp(-75.*sq(f-pos));
          }
        }
        float a=asin(min(.99999,r));
        float turn=a-asin(min(.999,r/1.52))+asin(min(.999,r/(innerR*1.52)))-asin(min(.999,r/(innerR*1.333)));
        vec2 dir=p/max(r,.00001);
        vec2 sampleAt=.5+dir*(sin(a-2.*turn)*vec2(.14,.235)-sin(2.*turn)*vec2(.55,.65));
        vec2 dispersion=dir*(.002+.007*r*r)*sin(turn*2.);
        float blur=2.35+1.65*r;
        vec3 through=vec3(photo(sampleAt-dispersion,blur).r,photo(sampleAt,blur).g,
            photo(sampleAt+dispersion,blur).b);
        through=through*vec3(.57,.72,.87)+vec3(.06,.155,.253);
        through+=vec3(.1,.16,.23)*pow(min(1.,r),5.);
        through*=.98-.73*smoothstep(.883,.991,r);
        through+=vec3(.32,.51,.61)*smoothstep(.97,1.,r);
        color=vec4(mix(col,through,mix(1.,skin,smoothstep(1.1,1.55,length(cam)))),1.);
      }else{
        float reach=length(cam);
        vec3 halo=vec3(0.);
        for(int i=0;i<2;i++){
          vec3 p=i==0?vec3(1.729,.099,-.68):vec3(1.399,-.34,-.28);
          float diff=length(cross(eye-p,ray));
          halo+=vec3(1.,.47,.135)*(.62*exp(-diff*12.)+.31*exp(-diff*4.1));
        }
        halo*=(1.-skin)*smoothstep(1.3,2.,reach);
        if(skin<.001||reach<.985){color=vec4(halo,0.);return;}
        vec3 v=reflect(ray,n);
        float fresnel=.042+.958*pow(1.-z,5.);
        float delta=asin(r/(innerR*1.52))-asin(r/1.52);
        vec3 ref=studio(v)*sqrt(fresnel)*1.91+studio(normalize(v+.042*n))*.117;
        float rim = smoothstep(.957,.999,r);
        // Strip highlights and their secondary reflections in the inner surface.
        float phi=atan(p.y,abs(p.x));
        float strip=exp(-abs(r-.863)*61.)*exp(-18.*(phi-.65)*(phi-.65));
        float thin=exp(-abs(r-.887)*177.)*exp(-38.*(phi-.59)*(phi-.59));
        float glare=exp(-abs(r-.879)*13.)*exp(-7.*(phi-.66)*(phi-.66));
        ref+=mix(vec3(.77,.91,1.),vec3(1.,.82,.56),step(0.,p.x))*
          (.66*strip+.63*thin+.17*glare)*(p.x<0.?1.:.54);
        ref+=vec3(.72,.89,1.)*.78*exp(-abs(r-.965)*151.-24.*(phi-.22)*(phi-.22));
        ref += vec3(.28,.4,.48)*rim;
        ref += vec3(.42,.6,.76)*exp(-abs(r-.994)*440.);
        ref += vec3(.26,.43,.49)*exp(-abs(r-(1.-delta*.83))*370.);
        ref += vec3(.33,.46,.56)*exp(-abs(r-.925)*45.)*max(0.,-p.x-.35);
        float strength=smoothstep(.985,1.25,reach);
        float veil=exp(-pow(abs(reach-1.03)*11.,2.));
        ref+=vec3(.11,.19,.28)*veil*(.3+noise(uv*4.));
        color=vec4(halo+ref*skin*strength,min(1.,.76*fresnel+.27*rim+.09*smoothstep(.83,.975,r))*skin*strength);
      }
    }`);

  const solid = program(common + `
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 paint;
    layout(location=3) in float material;
    out vec3 N, P, C, V;
    flat out int mat;
    void main() {
      mat=int(material);
      P=pos; N=normal; C=paint;
      V=mat>=8?camera(pos):view(pos);
      gl_Position=project(V,mat<5||mat==7);
    }`, common + `
    in vec3 N, P, C, V;
    flat in int mat;
    out vec4 color;
    float spot(vec3 p, vec3 lamp, float falloff) {
      vec3 d=p-lamp;
      return 1./(1.+dot(d,d)*falloff);
    }
    void main() {
      vec3 ray=normalize(V.x*rightV+V.y*upV+V.z*forwardV);
      float r=length(cross(eye-shift,ray))*wetLens;
      if(mat==7){
        vec2 st=gl_FragCoord.xy/size;
        vec3 child=texture(nextRoom,st).rgb;
        vec2 pane=vec2((P.x+.039)/.135,(P.y+.07)/.10);
        float edge=smoothstep(.29,.53,max(abs(pane.x),abs(pane.y)));
        float frost=noise(pane*368.)*.23+noise(pane*112.)*.32+noise(pane*32.)*.45;
        vec3 lightLeak=vec3(1.,.57,.18)*(.7+.4*edge+.07*frost);
        vec3 c=mix(vec3(1.,.70,.29)*(.89-.40*edge+.12*frost+.072*sin(pane.x*6.+pane.y*4.)),child,portal);
        c+=lightLeak*portal*(1.-portal)*.28;
        c+=vec3(.12,.22,.34)*(.7+.3*frost)*smoothstep(.034,.008+0.04,abs(pane.x+.17*pane.y+.17))*(1.-portal)*.22;
        c+=vec3(.52,.75,.84)*smoothstep(.44,.94,frost)*edge*portal;
        color=vec4(c,1.);return;
      }
      vec3 n=normalize(N);
      vec3 l=normalize(vec3(-.68,.86,.48));
      vec3 v=reflect(ray,n);
      float diffuse=max(0.,dot(n,l));
      float back=max(0.,dot(n,normalize(vec3(1.,.48,-.3))));
      float shine=pow(max(0.,dot(v,l)),16.);
      float grain=hash(gl_FragCoord.xy)-.5;
      vec3 c;
      if(mat>=8){
        // The desk and its objects stay outside the glass.
        vec3 cam=eye-shift;
        float t=-dot(cam,ray);
        float h=length(cam+t*ray);
        if(t>0.&&h<1.&&length(V)>t-sqrt(1.-h*h))discard;
        if((mat==11||mat==9)&&P.y<-1.0849){
          vec3 top=eye+ray*((-1.085-eye.y)/min(-.0001,ray.y));
          if(abs(top.x)<3.8&&top.z>=-5.6&&top.z<1.85)discard;
        }
        float heat=spot(P,vec3(1.72,.09,-.68),6.)+spot(P,vec3(1.39,-.35,-.28),8.);
        vec3 env=textureLod(room,vec2(.5+.5*v.x,.54-.44*v.y),1.7).rgb;
        vec3 lambert=vec3(.17,.18,.23)+vec3(.56,.65,.79)*diffuse+vec3(.94,.49,.16)*heat+.23*back;
        float edge=pow(1.-abs(dot(ray,n)),3.);
        c=C*lambert*(.91+.11*noise(P.xy*vec2(35.,448.)));
        if(mat==11){
          vec2 grainUV=P.xy*vec2(3.,94.);
          grainUV.y+=2.3*noise(grainUV*.04)+1.3*sin(P.x*6.);
          float band=.54+.38*noise(grainUV)+.21*noise(grainUV*vec2(.94,3.));
          c=C*band*(lambert+.26)*(.19+.81*smoothstep(-3.2,-1.,P.y));
        }
        if(mat==9)c=C*(lambert*.8+env*1.47+edge)+.36*env+.84*shine;
        if(mat==9 && P.x<0.&&P.y<-.5&&P.z<.35)c*=.77;
        if(mat==10)c=vec3(1.,.64,.19)+vec3(.3,.45,.51)*max(0.,n.z);
        if(mat!=11)c*=.61+.39*smoothstep(-1.09,-.94,P.y);
      } else if(mat>=5) {
        float u=atan(P.x,P.z), y=P.y;
        vec2 grainUV=vec2(u*5.,y*115.);
        grainUV.y+=1.1*noise(grainUV*.32)+1.7*sin(u*3.+.5)+.4*sin(u*13.);
        float wood=.42+.38*noise(grainUV)+.25*noise(grainUV*vec2(1.5,4.))+.088*sin(grainUV.y*5.);
        vec3 env=textureLod(room,vec2(.5+.5*v.x,.51-.4*v.y),2.2).rgb;
        float glint=pow(max(0.,1.-abs(v.x+.78)),8.);
        float gold=mat==6 ? 1. : 0.;
        vec3 walnut=vec3(.49,.216,.09)*wood*wood*(.62+.34*diffuse+.38*back);
        walnut+=vec3(.14,.095,.07)*noise(grainUV*vec2(2.,9.))*.44;
        walnut+=env*.16+glint*vec3(.13,.135,.15)+shine*.36;
        vec3 brass=vec3(1.,.719,.363)*(.29+.29*diffuse+.24*back+.73*env
          +.67*glint+.48*pow(max(0.,v.x),8.)+.16*sin(v.x*16.)+.29*sin(v.y*11.));
        brass+=vec3(1.,.93,.72)*(.51*shine+.27*pow(max(0.,v.z),43.));
        c=grade(mix(walnut,brass,gold)*C)*(.68+.32*smoothstep(-1.09,-1.02,y));
        c+=grain*(gold*.07+.021);
      } else if(mat==2) {
        c=C*vec3(1.33,.96,.64)*light+vec3(.11,.062,.015);
      } else {
        float spark=noise((P.xy+P.z*.43)*215.);
        float pool=spot(P,vec3(-.12,-.405,.234),94.)+spot(P,vec3(.276,-.41,.163),124.)
          +spot(P,vec3(-.332,-.387,.36),170.)+spot(P,vec3(.16,-.355,.482),178.);
        pool+=.78*spot(P,vec3(-.039,-.07,.231),201.);
        // Horizon occlusion from nearby roofs, branches and the chimney.
        float ao=0.;
        vec2 dir=vec2(.029,.016);
        for(int k=0;k<8;k++) {
          float h=texture(heights,(P.xz+dir)*.5+.5).r-P.y;
          ao+=smoothstep(.012,.079,h)*(1.-smoothstep(.09,.38,h));
          dir=mat2(.7071,.7071,-.7071,.7071)*dir;
        }
        vec3 fill=vec3(.32,.4,.55)+vec3(.44,.44,.425)*diffuse+vec3(.42,.29,.18)*back;
        if(mat==1) {
          fill+=.063*n.y+shine*.115+(.07*spark-.035);
          fill+=.23*step(.89,spark);
        } else if(mat==3) {
          vec2 grainUV=vec2((P.x+P.z)*49.,P.y*864.);
          grainUV.y+=2.*noise(grainUV*.065)+.3*sin(grainUV.x*1.23);
          fill*=.54+.38*noise(grainUV)+.19*noise(grainUV*vec2(.7,3.));
        } else if(mat==4) {
          fill+=.6*shine+.29;
        }
        fill*=1.-ao*vec3(.058,.051,.036);
        c=C*(grade(fill)+light*vec3(.81,.35,.056)*pool);
        c+=vec3(.008,.019,.034)*clamp(V.z-.3,0.,1.4);
        c+=vec3(.085,.039,.012)*light*pool;
        c+=vec3(.056,.09,.132)*smoothstep(.67,.967,r);
        c=mix(c,vec3(.07,.15,.22),smoothstep(.88,1.,r)*.81);
        c+=grain*.027;
      }
      color=vec4(c,1.);
    }`);

  const dots = program(common + `
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 info;
    uniform bool glow;
    out vec3 data;
    void main() {
      vec3 p=view(pos);
      gl_Position=project(p,true);
      data=info;
      float depth=max(p.z,.02);
      float radius=focal/depth;
      if(glow){
        gl_PointSize=min(650.,radius*info.x);
        gl_Position.z-=.000015/depth;
      }else{
        float focus=length(eye-vec3(-.04,-.07,.23));
        float blur=smoothstep(.26,.91,abs(1.-depth/focus)+.09/depth);
        gl_PointSize=clamp((info.x*1.38+.017*blur)*radius,1.7,175.);
        data.x=blur;
        data.y*=(1.-.54*blur)*smoothstep(.05,.3,depth);
        data.y*=.88+.12*sin(info.z*3.1);
      }
    }`, common + `
    uniform bool glow;
    in vec3 data;
    out vec4 color;
    void main(){
      vec2 u=gl_PointCoord*2.-1.;
      float d=length(u);
      if(glow) {
        float a=max(0.,exp(-4.9*d)-.008);
        color=vec4(vec3(1.,.47,.09)*light*data.y*(a+1.6*exp(-25.*d)),1.);
      } else {
        u=rot(data.z)*u;
        u.x*=1.+(.4+.35*cos(data.z*1.3))*(1.-data.x);
        float a=1.-smoothstep(.38-.29*data.x,1.,length(u));
        vec3 c=mix(vec3(.84,.935,1.04),vec3(1.,.91,.68),.46*max(0.,sin(data.z)));
        c+=.47*pow(max(0.,cos(data.z*1.7)),24.);
        color=vec4(c*(.51+.6*tint()*power),a*data.y);
      }
    }`);

  const finish=program(screenQuad,common+`
    out vec4 color;
    uniform sampler2D film;
    uniform float flash;
    void main(){
      vec2 uv=gl_FragCoord.xy/size;
      vec3 c=textureLod(film,uv,0.).rgb;
      vec3 soft=textureLod(film,uv,3.).rgb;
      vec3 wide=textureLod(film,uv,5.).rgb;
      c+=.16*max(vec3(0),soft-.45)+.16*wide*wide;
      c=mix(c,wide,.13*flash);
      c+=vec3(.09,.136,.18)*flash;
      vec2 p=uv-.5;
      c*=1.09-.52*dot(p,p);
      c=clamp((c-.18)*1.059+.18,0.,1.);
      color=vec4(c+.009*(hash(gl_FragCoord.xy)-.5),1.);
    }`);
  const vertices=[], lights=[];
  const snow=[.94,.973,1], pine=[.054,.189,.16], bark=[.29,.133,.063];
  const brown=[.49,.204,.081], trim=[.24,.093,.05], honey=[.87,.47,.214];
  const warm=[1,.79,.43], gold=[1,.65,.215], dark=[.054,.072,.09];
  const mul=(c,f)=>c.map(v=>v*f);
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
  function glow(p,size,strength=1) { lights.push(...world(p),size,strength,0); }


  // Turned walnut foot, with polished brass bands and a snow crystal inlay.
  function pedestal() {
    const profile=[
      [.68,-1.085],[.72,-1.08],[.758,-1.063],[.773,-1.045],[.776,-1.022],
      [.774,-1.011],[.758,-.995],[.733,-.987],[.733,-.976],[.741,-.969],
      [.732,-.96],[.716,-.949],[.712,-.937],[.712,-.834],[.725,-.817],
      [.745,-.81],[.741,-.798],[.735,-.794],[.75,-.785],[.786,-.773],
      [.804,-.756],[.808,-.732],[.803,-.718],[.788,-.705],[.76,-.697],
      [.75,-.686],[.747,-.67],[.736,-.664],[0,-.664]
    ];
    for(let i=1;i<profile.length;i++) {
      const metal=[2,5,6,8,9,15,16,21,25,26,27].includes(i);
      lathe([0,0,0],profile.slice(i-1,i+1),mul(snow,[7,10,14,17,18,24].includes(i)?.53:1),metal?6:5,160);
    }
    const inlay=(a,b,r=.0022)=>rod([a[0],a[1]-.885,.713],[b[0],b[1]-.885,.713],r,snow,6,r,4);
    for(let i=0;i<6;i++) {
      const t=i*PI/3;
      const at=(u,v)=>[u*cos(t)+v*sin(t),v*cos(t)-u*sin(t)];
      inlay([0,0],at(0,.047));
      for(const s of [-1,1]) inlay(at(0,.023),at(s*.012,.034));
    }
    for(const s of [-1,1]) {
      inlay([s*.055,0],[s*.104,0],.0014);
      inlay([s*.132,0],[s*.18,0],.0014);
      ball([s*.118,-.885,.713],.006,.006,.003,snow,6,6);
    }
  }

  const trees=[
    [-.425,.055,1.025,.258,true],[.446,-.17,.881,.228,false],
    [-.29,-.37,.76,.197,false],[.076,-.435,.714,.179,false],
    [.539,.101,.577,.146,false],[-.54,-.219,.506,.122,false],
    [-.532,.308,.365,.116,false]
  ];
  function ground(x,z) {
    const r=hypot(x,z);
    return -.512-.136*(r/.721)**6+.016*sin(10*x+z*3)*cos(12*z-x)
      +.065*exp(-18*((x-.42)**2+(z+.21)**2))+.019*sin(14*z);
  }
  function landscape() {
    const rings=[];
    for(let i=0;i<=37;i++) {
      const ring=[];
      for(let j=0;j<=120;j++) {
        const a=j*tau/120,r=i*.715/37,x=r*sin(a),z=r*cos(a),e=.003;
        const y=ground(x,z)+range(-.002,.002);
        const n=unit([ground(x-e,z)-ground(x+e,z),2*e,ground(x,z-e)-ground(x,z+e)]);
        let ao=1-.45*exp(-13*(x*x+z*z));
        for(const [tx,tz,h,w] of trees) ao-=.44*exp(-((x-tx)**2+(z-tz)**2)/(w*w*.87));
        ao-=.42*exp(-90*((x-.293)**2+(z-.365)**2));
        ring.push({p:[x,y,z],n,c:mul(snow,clamp(ao,.38,1))});
        if(i&&j) {
          for(const k of [ring[j-1],ring[j],rings[i-1][j],ring[j-1],rings[i-1][j],rings[i-1][j-1]]) {
            vertex(k.p,k.n,k.c,1);
          }
        }
      }
      rings.push(ring);
    }
    lathe([0,0,0],[[.73,-.687],[.715,-.636]],mul(snow,.75),1,120);
  }

  function fir([x,z,h,width,festival]) {
    origin=[x,ground(x,z)-.025,z];
    rod([0,-.05,0],[0,h,0],.042*h,bark,0,.004);
    const count=Math.round(8+6*h);
    for(let i=0;i<count;i++) {
      const t=i/count, y=h*(.12+.85*t), radius=width*(1-.87*t**1.42);
      const branches=Math.round(13-7*t);
      for(let j=0;j<branches;j++) {
        const a=(j+rand()*.58)*tau/branches+i*2.4;
        const len=radius*range(.72,1.14), drop=h*range(.045,.126)*(1-.52*t);
        const at=(r,w,dy)=>turn([len*w,y-drop*r+h*dy,len*r],a);
        const green=mul(pine,range(.55,1.34));
        const b=at(.96,0,-.006);
        rod(at(0,0,.006),b,.026*h,green,0,.004*h,4);
        for(let k=0;k<8;k++) {
          const q=k*.092+.16;
          const l=range(.16,.31)*(1.3-q*.6),s=k%2===0?-1:1;
          const tip=at(q+.27,s*l,range(-.033,.024));
          const col=mul(green,range(.7,1.36));
          tri(at(q-.21,0,.03),at(q+.13,s*l*.25,-.032),tip,col,0,[s*.4,.7,.4]);
          for(let f=0;f<4;f++) {
            const u=q+f*.057;
            tri(at(u-.12,s*l*.23,.008),at(u,s*l*.62,-.008),
              at(u+range(.11,.28),s*l*range(.9,1.32),range(-.061,.012)),col,0,[s*.34,.73,.4]);
          }
        }
        if(rand()<.86) {
          const shade=mul(snow,range(.71,1)), span=range(.16,.29), end=range(.68,1.02);
          let prev;
          for(let k=0;k<6;k++) {
            const q=k/5, d=span*sqrt(1-(2*q-1)**2), dy=range(.008,.023);
            const row=[at(q*end,-d,dy),at(q*end,0,dy+.048*sin(q*PI)),at(q*end,d,dy),at(q*end,0,dy-.029*sin(q*PI))];
            if(prev) for(let f=0;f<4;f++) {
              const normals=[turn([-.72,.53,.1],a),[0,1,0],turn([.72,.53,.1],a),[0,-1,0]];
              const g=(f+1)%4;
              quad(prev[f],prev[g],row[g],row[f],shade,1,normals[f],normals[g],normals[g],normals[f]);
            }
            prev=row;
          }
        }
        if(festival&&rand()<.54) {
          const p=at(1.01,0,.022);
          ball(p,.009,.009,.009,warm,2,6);
          glow(p,.114,1.35);
        }
      }
    }
    ball([0,h-.019,0],.013,.029,.013,snow,1,7);
    if(festival) {
      const c=[0,h+.044,0];
      for(let i=0;i<10;i++) {
        const tip=j=>plus(c,mul([sin(tau*j/10),cos(tau*j/10),0],j%2?.026:.06));
        tri(plus(c,[0,0,.019]),tip(i),tip(i+1),i%2?gold:warm,2);
        tri(plus(c,[0,0,-.019]),tip(i+1),tip(i),gold,2);
      }
      glow(c,.26,.92);
    }
    origin=[0,0,0];
  }

  const housePos=[.034,-.54,.008], houseAngle=-.32;
  function chalet() {
    origin=housePos;
    angle=houseAngle;
    box([0,.18,0],.45,.405,.414,bark);
    for(const s of [-1,1]) {
      tri([-.224,.38,s*.206],[.224,.38,s*.206],[0,.66,s*.206],brown,3,[0,0,s]);
    }
    for(let j=0;j<21;j++) {
      const y=.022+j*.03;
      const w=min(.46,(.67-y)*1.64);
      if(y<.385) box([0,y,0],w,.0285,.43,mul(brown,range(.83,1.14)),3);
      else for(const s of [-1,1]) box([0,y,s*.21],w,.028,.01,brown,3);
    }
    function windowPane(x,y,z,w,h) {
      box([x,y,z],w+.025,h+.026,.024,trim);
      box([x,y,z+.014],w,h,.009,warm,2);
      for(const a of [-1,1]) box([x+w*.5*a,y,z+.021],.009,h+.007,.014,honey,3);
      box([x,y,z+.022],.008,h,.009,trim);
      box([x,y,z+.022],w,.008,.009,trim);
      box([x,y-h/2-.012,z+.014],w+.038,.013,.037,bark);
      ball([x,y-h/2-.002,z+.032],w*.63,.009,.013,snow,1);
      glow([x,y,z+.03],.36,.91);
    }
    for(let j=0;j<4;j++) {
      const z=j%2?.23:.217;
      for(const s of [-1,1]) {
        box([s*.212,.189,z],.029,.383,.025,trim,3);
        windowPane(s*(j%2?.102:.143),.213,z,.085,.123);
      }
      if(j%2===0) {
        box([0,.36,z],.464,.029,.026,trim,3);
        if(j===0) attic(); else windowPane(0,.47,z,.103,.101);
        box([0,.135,z+.005],.13,.27,.028,trim,3);
        box([0,.127,z+.021],.097,.238,.012,brown,3);
        windowPane(0,.189,z+.025,.058,.061);
        ball([.032,.101,z+.036],.008,.008,.007,gold,4);
        for(let k=0;k<3;k++) {
          box([0,.006+k*.019,z+.089-.021*k],.177,.019,.057,bark);
          box([0,.016+k*.019,z+.089-.021*k],.18,.007,.057,snow,1);
        }
      }
      angle+=PI/2;
    }
    angle=houseAngle;
    for(const s of [-1,1]) {
      const rot=-s*.87;
      box([.142*s,.503,0],.463,.044,.565,trim,3,rot);
      box([.149*s,.531,0],.47,.047,.579,snow,1,rot);
      for(let j=0;j<26;j++) {
        const z=(j-12.5)*.022;
        ball([s*.293,.356,z],.026,range(.019,.036),.025,snow,1,7);
        if(rand()<.45) rod([s*.292,.34,z],[s*.292,range(.277,.328),z],.005,snow,1,.0002);
        if(j%3===0) {
          const p=[s*.284,.302,z];
          ball(p,.006,.009,.006,warm,2,6); glow(p,.091,.9);
        }
      }
      for(let j=0;j<20;j++) for(const k of [-1,1]) {
        const t=j/19;
        ball([s*t*.292,.706-t*.347,k*.285],.022,.022,.016,snow,1,7);
        if(j%2===0) {
          const p=[s*t*.29,.64-t*.343,k*.289];
          ball(p,.006,.008,.006,warm,2,6); glow(p,.086,1.);
        }
      }
    }
    box([0,.702,0],.043,.036,.584,snow,1);
    for(let j=0;j<8;j++) box([.137,.549+.024*j,-.102],.072,.023,.074,brown,3);
    box([.137,.751,-.102],.098,.025,.094,trim,3);
    ball([.137,.772,-.102],.062,.021,.061,snow,1);
    origin=[0,0,0]; angle=0;
  }


  function garden() {
    const red=[.83,.022,.023];
    origin=[.299,ground(.299,.357),.357]; angle=-.24;
    ball([0,.077,0],.093,.102,.089,snow,1,20);
    ball([0,.205,0],.071,.067,.069,snow,1,18);
    for(const s of [-1,1]) {
      ball([.026*s,.216,.063],.007,.008,.006,dark);
      rod([s*.07,.11,0],[s*.144,.165,0],.006,trim,0,.004);
      rod([s*.116,.144,0],[s*.124,.184,0],.004,trim);
    }
    for(let i=0;i<3;i++) ball([0,.046+i*.035,.087],.008,.008,.006,dark);
    rod([0,.199,.063],[0,.193,.117],.011,[1,.29,.025],4,.001);
    lathe([0,0,0],[[0,.252],[.083,.252],[.083,.263],[.05,.263],[.054,.334],[0,.334]],dark);
    lathe([0,0,0],[[.052,.266],[.053,.282]],red);
    ball([0,.334,0],.055,.009,.054,snow,1);
    lathe([0,0,0],[[.065,.141],[.074,.15],[.07,.17],[.056,.174]],red);
    box([.034,.122,.077],.024,.083,.015,red,0,.18);
    origin=[0,0,0]; angle=0;
    for(const [x,z] of [[-.332,.36],[.16,.482]]) {
      const y=ground(x,z);
      lathe([x,y,z],[[.029,-.035],[.029,.026],[.012,.052],[.009,.184],[.033,.2]],dark);
      box([x,y+.23,z],.048,.064,.048,warm,2);
      for(const s of [-1,1]) for(const t of [-1,1]) box([x+s*.026,y+.23,z+t*.026],.006,.065,.006,dark);
      lathe([x,y,z],[[.05,.261],[.012,.291],[.009,.304]],dark,0,8);
      ball([x,y+.285,z],.035,.014,.035,snow,1);
      glow([x,y+.23,z+.022],.31,1.52);
    }
    for(const [start,end] of [[.36,1.31],[-1.26,-.67],[2.,4.3]]) {
      let prev;
      for(let a=start;a<end;a+=.178) {
        const x=.603*sin(a), z=.603*cos(a),y=ground(x,z);
        box([x,y+.04,z],.024,.149,.024,bark,3);
        ball([x,y+.115,z],.021,.012,.02,snow,1,7);
        if(prev) for(const h of [.043,.087]) {
          rod(plus(prev,[0,h,0]),[x,y+h,z],.009,brown,3);
          if(h>.05) rod(plus(prev,[0,h+.008,0]),[x,y+h+.008,z],.008,snow,1);
        }
        prev=[x,y,z];
      }
    }
  }

  // A recessed attic window. The pane shows a second rendering of this room.
  const paneY=.47, paneZ=.232, paneScale=.021;
  function attic(){
    const y=paneY, z=paneZ;
    box([0,y,z-.014],.175,.131,.012,trim,3);
    quad([-.07,y-.05,z+.0001],[.07,y-.05,z+.0001],
      [.07,y+.05,z+.0001],[-.07,y+.05,z+.0001],warm,7);
    for(const s of [-1,1]){
      box([s*.076,y,z+.003],.013,.117,.019,honey,3);
      box([s*.087,y,z],.007,.128,.015,trim,3);
      box([s*.0698,y,z+.006],.0023,.104,.009,gold,4);
      box([0,y+s*.055,z+.003],.154,.011,.019,honey,3);
      box([0,y+s*.05,z+.006],.14,.002,.01,gold,4);
      // Side lights leave the path through the centre unobstructed.
      box([s*.05,y,z+.003],.0035,.102,.009,brown,3);
      box([s*.06,y,z+.003],.02,.0035,.009,brown,3);
      for(const h of [-.04,.04]) ball([s*.076,y+h,z+.013],.002,.002,.0015,gold,4,12);
    }
    box([0,y+.062,z],.172,.007,.029,trim,3);
    box([0,y-.063,z+.007],.194,.012,.048,trim,3);
    box([0,y-.069,z+.007],.181,.005,.042,honey,3);
    for(let i=0;i<25;i++){
      const x=(i-12)*.00775;
      ball([x,y-.057,z+.021],.009,range(.003,.006),.012,snow,1,12);
      if(i%5===1)rod([x,y-.059,z+.031],[x,y-range(.07,.089),z+.031],.0023,[.65,.81,.92],4,.0001,9);
    }
    for(const x of [-.089,.089]) {
      ball([x,y-.008,z+.02],.004,.006,.004,warm,2,14);
      glow([x,y-.008,z+.021],.073,1.05);
    }
  }

  // Still life on the desktop. Dimensions are in globe radii.
  function furnishings(){
    const floor=-1.085;
    const brass=[1,.74,.34], wax=[.97,.78,.58];
    // Drawer fronts, beading and turned legs beneath the image-mapped desktop.
    const oak=[.43,.178,.076], stain=[.227,.087,.041];
    box([0,floor-.083,-1.875],7.6,.16,7.45,oak,11);
    box([0,floor-.106,-1.88],7.64,.038,7.48,stain,11);
    box([0,floor-.165,-1.88],7.50,.06,7.34,oak,11);
    box([0,floor-.56,-1.93],7.29,.78,7.15,stain,11);
    for(const x of [-2.34,0,2.34]){
      box([x,floor-.55,1.683],2.27,.634,.08,oak,11);
      for(const s of [-1,1]){
        box([x,floor-.55+s*.257,1.73],2.105,.041,.035,stain,11);
        box([x+s*1.036,floor-.55,1.73],.04,.534,.035,stain,11);
        box([x,floor-.55+s*.226,1.727],2.017,.009,.014,brass,9);
        ball([x+s*.58,floor-.55,1.75],.114,.114,.027,brass,9,36);
        ball([x+s*.58,floor-.55,1.817],.073,.073,.074,brass,9,36);
      }
    }
    box([0,floor-.935,-1.92],7.37,.107,7.242,oak,11);
    for(const s of [-1,1])for(const z of [1.32,-4.99]){
      lathe([s*3.28,floor-1,z],[[.12,-3.8],[.177,-.91],[.225,-.83],[.191,-.77],
        [.175,-.73],[.28,-.63],[.31,-.46],[.26,-.34],[.216,-.29],[.28,-.24],[.28,.07]],oak,11,40);
    }
    function candle(x,z,h,r){
      origin=[x,floor,z];
      lathe([0,0,0],[[0,0],[r*1.53,0],[r*1.6,.034],[r*1.51,.055],[r*1.12,.061],
        [r*.76,.084],[r,.12],[r*1.29,.13],[r*1.29,.16],[0,.16]],brass,9,72);
      lathe([0,.15,0],[[r,0],[r,h-.03],[r*.97,h],[r*.76,h+.009],[r*.41,h-.026],[0,h-.032]],wax,8,72);
      rod([0,h+.12,0],[.009,h+.21,0],.009,trim,8,.004);
      ball([.009,h+.244,0],.037,.095,.037,[1,1,.66],10,24);
      ball([0,h+.214,.012],.032,.062,.03,warm,10,24);
    }
    candle(1.72,-.68,.94,.206);
    candle(1.39,-.28,.49,.145);
    let y=floor;
    for(const [x,z,w,d,h,a,color] of [
      [-1.94,-.38,1.43,1.32,.217,.23,[.27,.045,.03]],
      [-1.94,-.39,1.31,1.22,.159,.08,[.056,.21,.186]],
      [-1.87,-.47,1.17,1.15,.195,.31,[.41,.102,.04]]
    ]){
      origin=[x,y,z]; angle=a;
      for(const level of [.012,h-.012]) box([0,level,0],w,.024,d,color,8);
      box([0,h*.5,0],w-.049,h-.035,d-.038,[.8,.6,.37],8);
      box([0,h*.5,d*.5],w,h,.038,color,8);
      for(const sign of [-1,1]){
        for(const f of [.32,.345,.455]) box([w*f*sign,h*.5,d*.5+.023],.012,h,.008,brass,9);
        box([0,h*.5+sign*h*.32,d*.5+.023],w*.5,.006,.007,brass,9);
      }
      box([0,h*.5,d*.5+.023],.059,.059,.007,brass,9,PI*.25);
      y+=h;
    }
    angle=0;
    for(const [x,z,r,c] of [[-1.36,.52,.17,[.68,.038,.017]],[-1.13,.75,.099,brass],
      [1.54,.4,.16,[.51,.016,.01]],[1.27,.52,.085,brass],[-1.78,-.36,.21,brass]]){
      origin=[x,(z<0?y:floor)+r,z];
      ball([0,0,0],r,r,r,c,9,48);
      lathe([0,r*.955,0],[[r*.19,0],[r*.19,r*.19],[0,r*.19]],brass,9,16);
      for(let i=0;i<16;i++){
        const pt=k=>[r*.14*cos(k*PI/8),r*(1.24+.14*sin(k*PI/8)),0];
        rod(pt(i),pt(i+1),r*.014,brass,9);
      }
    }
    origin=[0,0,0];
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
  // The fluid lives in the rotating frame of the globe. Advect velocity by
  // backtracing, diffuse it, then subtract a pressure gradient in the wet cells.
  const N=23, layer=N*N, cells=N**3, H=(N-1)/2;
  const field=()=>new Float32Array(cells);
  const U=field(), W=field(), V=field(), up=field(), vp=field(), wp=field();
  const pressure=field(), divergence=field(), wet=new Uint8Array(cells);
  const fluid=[], xyz=new Float32Array(3*cells);
  const neighbors=[1,-1,N,-N,layer,-layer];
  const localX=(x,z)=>cos(houseAngle)*(x-housePos[0])-sin(houseAngle)*(z-housePos[2]);
  const localZ=(x,z)=>sin(houseAngle)*(x-housePos[0])+cos(houseAngle)*(z-housePos[2]);
  function floorAt(x,z) {
    const u=abs(localX(x,z)),v=abs(localZ(x,z));
    if(u<.306 && v<.29) return .19-u*1.17;
    let y=ground(x,z);
    const d=(x-.299)**2+(z-.357)**2;
    if(d<.009) y=max(y,-.44+sqrt(.009-d));
    if(d<.005) y=max(y,-.168);
    return y;
  }
  function initFluid() {
    wet.fill(0);
    fluid.length=0;
    for(let i=0;i<cells;i++) {
      const x=xyz[3*i]=(i%N)/H-1;
      const y=xyz[3*i+1]=(Math.floor(i/N)%N)/H-1;
      const z=xyz[3*i+2]=Math.floor(i/layer)/H-1;
      if(x*x+y*y+z*z<inner**2 && y>floorAt(x,z)) {
        fluid.push(i); wet[i]=1;
      } else U[i]=V[i]=W[i]=0;
    }
  }
  function sample(f,x,y,z) {
    x=clamp(x*H+H,0,N-1.001);
    y=clamp(y*H+H,0,N-1.001);
    z=clamp(z*H+H,0,N-1.001);
    const i=(x|0)+N*(y|0)+layer*(z|0), j=i+layer;
    x-=x|0; y-=y|0; z-=z|0;
    return ((f[i]*(1-x)+f[i+1]*x)*(1-y)+(f[i+N]*(1-x)+f[i+N+1]*x)*y)*(1-z)
      +((f[j]*(1-x)+f[j+1]*x)*(1-y)+(f[j+N]*(1-x)+f[j+N+1]*x)*y)*z;
  }
  function sum(f,i) {
    return f[i-1]+f[i+1]+f[i-N]+f[i+N]+f[i-layer]+f[i+layer];
  }
  function solve(dt) {
    const viscosity=cfg.viscosity/50;
    const decay=exp(-dt*(.108+.23*viscosity)), diffusion=.17*viscosity*dt;
    for(const i of fluid) {
      const x=xyz[3*i]-U[i]*dt,y=xyz[3*i+1]-V[i]*dt,z=xyz[3*i+2]-W[i]*dt;
      up[i]=decay*((1-6*diffusion)*sample(U,x,y,z)+diffusion*sum(U,i));
      vp[i]=decay*((1-6*diffusion)*sample(V,x,y,z)+diffusion*sum(V,i));
      wp[i]=decay*((1-6*diffusion)*sample(W,x,y,z)+diffusion*sum(W,i));
    }
    for(const i of fluid) {
      divergence[i]=.5*(up[i+1]-up[i-1]+vp[i+N]-vp[i-N]+wp[i+layer]-wp[i-layer]);
      pressure[i]=0;
    }
    for(let pass=0;pass<9;pass++) for(const i of fluid) {
      let s=0;
      for(let j=0;j<6;j++) {
        const k=i+neighbors[j];
        s+=wet[k]?pressure[k]:pressure[i];
      }
      pressure[i]=(s-divergence[i])/6;
    }
    for(const i of fluid) {
      const a=up[i]-.5*(pressure[i+1]-pressure[i-1]);
      const b=vp[i]-.5*(pressure[i+N]-pressure[i-N]);
      const c=wp[i]-.5*(pressure[i+layer]-pressure[i-layer]);
      U[i]=wet[a>0?i+1:i-1]?a:0;
      V[i]=wet[b>0?i+N:i-N]?b:0;
      W[i]=wet[c>0?i+layer:i-layer]?c:0;
    }
  }
  // An impulse excites large rolling eddies and smaller, off-axis vortices.
  function stir(force,spin) {
    const phase=range(-PI,PI);
    for(const i of fluid) {
      const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
      const u=x*cos(yaw)+z*sin(yaw),v=z*cos(yaw)-x*sin(yaw);
      const dx=-y*1.72+.53*sin(v*6+phase)*cos(y*4);
      const dy=u*1.72+.64*sin(v*5-phase)+.38*cos(u*7);
      const dz=-.62*sin(u*5+y*3+phase);
      U[i]=clamp(U[i]+force*(dx*cos(yaw)-dz*sin(yaw))-spin*z,-3,3);
      V[i]=clamp(V[i]+force*dy,-3,3);
      W[i]=clamp(W[i]+force*(dz*cos(yaw)+dx*sin(yaw))+spin*x,-3,3);
    }
  }

  const count=4800;
  const snowBuffer=new Float32Array(count*6);
  const velocity=new Float32Array(count*3);
  const settled=new Uint8Array(count);
  const snowCount=()=>Math.round(count*cfg.amount/100);
  // Sample the tops of the actual mesh triangles. Branches collect falling
  // snow but particles moving underneath them still pass through the tree.
  const grid=256, tops=new Float32Array(grid*grid);
  const cellAt=(x,z)=>Math.floor((x+1)*grid/2)+grid*Math.floor((z+1)*grid/2);
  function collectSurfaces() {
    tops.fill(-1);
    const f=grid/2;
    for(let i=0;i<vertices.length;i+=30) {
      if(vertices[i+9]>=5) continue;
      const x=(1+vertices[i])*f,z=(1+vertices[i+2])*f;
      const a=(1+vertices[i+10])*f-x,b=(1+vertices[i+12])*f-z;
      const c=(1+vertices[i+20])*f-x,d=(1+vertices[i+22])*f-z;
      const det=a*d-b*c;
      if(abs(det)<.00001) continue;
      for(let k=Math.floor(z+min(0,b,d));k<=z+max(0,b,d);k++) {
        for(let j=Math.floor(x+min(0,a,c));j<=x+max(0,a,c);j++) {
          const u=((j+.5-x)*d-(k+.5-z)*c)/det;
          const v=((k+.5-z)*a-(j+.5-x)*b)/det;
          if(min(u,v,1-u-v)<0) continue;
          const h=(1-u-v)*vertices[i+1]+u*vertices[i+11]+v*vertices[i+21];
          tops[k*grid+j]=max(tops[k*grid+j],h);
        }
      }
    }
  }
  function scatter() {
    velocity.fill(0);
    settled.fill(0);
    for(let i=0;i<count;i++) {
      let x,y,z;
      do {
        x=range(-1,1);y=range(-.6,.96);z=range(-1,1);
      } while(x*x+y*y+z*z>(inner-.014)**2 || y<floorAt(x,z));
      const r=.004+.017*rand()**2.7;
      snowBuffer.set([x,y,z,r,range(.5,1.16),range(0,tau)],6*i);
    }
  }
  function kick(power) {
    for(let i=0;i<snowCount();i++) {
      const k=i*3;
      velocity[k]+=range(-.62,.62)*power;
      velocity[k+1]+=range(.33,1.76)*power*(settled[i]?1.87:.58);
      velocity[k+2]+=range(-.7,.7)*power;
      settled[i]=0;
    }
  }
  let fluidTime=0, idle=0;
  function simulate(dt) {
    fluidTime+=dt;
    if(fluidTime>=1/35) {
      solve(fluidTime);
      fluidTime=0;
    }
    const mu=cfg.viscosity/50;
    const limit=inner-.012;
    let moving=0;
    for(let i=0;i<snowCount();i++) {
      if(settled[i]) continue;
      moving++;
      const k=3*i,q=6*i,r=snowBuffer[q+3];
      let x=snowBuffer[q],y=snowBuffer[q+1],z=snowBuffer[q+2];
      let vx=velocity[k],vy=velocity[k+1],vz=velocity[k+2];
      const drift=(.027+3.7*r)/(.27+.73*mu);
      const phase=snowBuffer[q+5];
      const drag=1-exp(-dt*(.6+mu)*.098/(r+.005));
      vx+=drag*(sample(U,x,y,z)+.011*sin(phase*1.4)-vx);
      vy+=drag*(sample(V,x,y,z)-drift*(1+.23*sin(phase))-vy);
      vz+=drag*(sample(W,x,y,z)+.012*cos(phase)-vz);
      const oldX=x,oldY=y,oldZ=z;
      x+=vx*dt; y+=vy*dt; z+=vz*dt;
      const len2=x*x+y*y+z*z;
      if(len2>limit*limit) {
        const t=limit/sqrt(len2);
        x*=t;y*=t;z*=t;
        const out=max(0,(vx*x+vy*y+vz*z)/(limit**2));
        vx-=1.18*out*x;vy-=1.18*out*y;vz-=1.18*out*z;
      }
      let bed=floorAt(x,z)+r*.23;
      // A flake hitting a vertical wall must stay on its incoming side.
      if(bed>oldY+.024 && y<bed) {
        x=oldX; z=oldZ;
        vx*=-.18; vz*=-.18;
        y=clamp(y,-sqrt(max(0,limit*limit-x*x-z*z)),sqrt(max(0,limit*limit-x*x-z*z)));
        bed=floorAt(x,z)+r*.23;
      }
      const surface=tops[cellAt(x,z)]+r*.2;
      const stop=oldY>=surface && y<=surface ? max(bed,surface) : bed;
      if(y<=stop) {
        y=stop;
        if(vy<0) vy*=-.13;
        if(vx*vx+vy*vy+vz*vz<.006 && idle>.9) settled[i]=1;
        vx*=.69; vz*=.69;
      }
      velocity[k]=vx;velocity[k+1]=vy;velocity[k+2]=vz;
      snowBuffer[q]=x;snowBuffer[q+1]=y;snowBuffer[q+2]=z;
      snowBuffer[q+5]+=dt*(1.4+4*abs(vx)+36*r);
    }
    return moving;
  }
  const duration=17, hz=60;
  const smooth=(a,b,t)=>{
    const u=clamp((t-a)/(b-a),0,1);
    return u*u*(3-2*u);
  };
  // Cubic Hermite interpolation with derivatives expressed per second.
  function curve(t,keys) {
    for(let i=1;i<keys.length;i++) {
      const [a,x,v]=keys[i-1], [b,y,w]=keys[i];
      if(t>b)continue;
      const u=clamp((t-a)/(b-a),0,1),s=u*u*(3-2*u);
      return x.map((n,j)=>n*(1-s)+y[j]*s+(b-a)*u*(1-u)*((1-u)*v[j]-u*w[j]));
    }
    return keys.at(-1)[1];
  }
  const entry=plus(housePos,turn([0,paneY,paneZ],houseAngle));
  const normal=turn([0,0,1],houseAngle);
  const atPane=d=>plus(entry,mul(normal,d));
  const still=[0,0,0], start=[0,.56,4.15], centre=[0,-.046,0];
  const join=8.6, change=11.8, arrival=6.12;
  function cameraPath(t){
    if(t===0||t>=duration)return {eye:start,aim:centre,still:true};
    // At the window the two coordinate systems differ only by a uniform
    // scale and the house's azimuth. Both cameras share a field of view.
    const [dist]=curve(t,[
      [join,[arrival+.30/paneScale],[-5.77]],
      [10,[13.74],[-3.91]],[change,[8.32],[-1.95]],
      [13.35,[6.04],[-1.01]],[15.5,[4.48],[-.55]],[duration,[4.15],[0]]
    ]);
    const settle=smooth(change,duration,t);
    const childEye=[-.29*sin(PI*settle),.84-.28*settle,dist];
    const childAim=[0,-.046*settle,0];
    if(t>=change)return {eye:childEye,aim:childAim,still:true};
    const eye=t<join?curve(t,[
      [0,start,still],[2.5,[.14,.432,3.69],[.123,-.135,-.48]],
      [4.8,[.195,.072,1.86],[-.066,-.141,-.75]],
      [6.48,[-.016,-.131,.994],[-.15,-.027,-.325]],
      [7.65,[-.15,-.112,.689],[-.045,.058,-.191]],
      [join,atPane(.30),mul(normal,-.12117)]
    ]):atPane((dist-arrival)*paneScale);
    const aim=curve(t,[
      [0,centre,still],[4.5,[.022,-.118,.16],[0,-.034,.05]],
      [6.6,[.004,-.161,.23],[-.022,.02,0]],[join,entry,still]
    ]);
    return {eye,aim,portal:smooth(join,10.6,t),child:{eye:childEye,aim:childAim,still:true}};
  }
  function motion(t) {
    const a=clamp((t-.58)/1.5,0,1), wave=sin(a*PI)**1.4;
    return {shift:[.21*wave*sin(a*tau*3),wave*(.191+.063*sin(a*tau*4)),0],
      roll:.212*wave*sin(a*tau*3+.41)};
  }
  let tick=0,rest,randomStart;
  function rewind(){
    U.fill(0);V.fill(0);W.fill(0);velocity.fill(0);settled.fill(1);
    seed=randomStart; snowBuffer.set(rest);
    idle=fluidTime=tick=0;
  }
  function advance(t){
    const goal=Math.round(t*hz);
    if(goal<tick)rewind();
    while(tick<goal){
      tick++;
      if(tick===38){idle=0;kick(1);stir(1.62,1.07)}
      if([54,70,86,102,116].includes(tick)){
        stir(tick===70||tick===102?1.55:-1.24,range(-1.1,1.1));
        kick(.65);
      }
      idle+=1/hz;
      if(tick>=38)simulate(1/hz);
    }
  }
  let mesh,decor,bulbs,flakes,staticFlakes;
  const {width:w,height:h}=canvas;
  const focal=h/.68;
  const msaa=gl.createFramebuffer(), resolve=gl.createFramebuffer();
  const film=gl.createTexture(), nested=gl.createTexture();
  function setup(){
    gl.bindFramebuffer(gl.FRAMEBUFFER,msaa);
    for(const [format,attachment] of [[gl.RGBA8,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){
      gl.bindRenderbuffer(gl.RENDERBUFFER,gl.createRenderbuffer());
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER,min(4,gl.getParameter(gl.MAX_SAMPLES)),format,w,h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,gl.getParameter(gl.RENDERBUFFER_BINDING));
    }
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('MSAA unavailable');
    for(const [i,tex] of [film,nested].entries()){
      gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);
      for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE);
    }
  }
  function draw(obj,type=gl.TRIANGLES,count=obj.count) {
    gl.bindVertexArray(obj.vao);
    gl.drawArrays(type,0,count);
  }
  function render(view,t,target){
    const {eye,aim}=view;
    const forwardV=unit(sub(aim,eye)),rightV=unit(cross(forwardV,[0,1,0])),upV=cross(rightV,forwardV);
    const {roll,shift}=motion(view.still?0:t);
    const wetLens=smooth(1.04,2.94,hypot(...sub(eye,shift)));
    function use(prog){
      gl.useProgram(prog);
      const u=name=>gl.getUniformLocation(prog,name);
      gl.uniform2f(u('size'),w,h);
      for(const [key,value] of Object.entries({room:0,nextRoom:view.portal?2:0,heights:4}))gl.uniform1i(u(key),value);
      for(const [key,value] of Object.entries({roll,focal,wetLens,portal:view.portal||0,innerR:inner}))gl.uniform1f(u(key),value);
      for(const [key,value] of Object.entries({eye,shift,rightV,upV,forwardV}))gl.uniform3fv(u(key),value);
      return u;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,msaa);
    gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
    gl.uniform1i(use(plate)('front'),0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
    use(solid);draw(mesh);
    if(hypot(...eye)>1.02)draw(decor);
    gl.depthMask(false);gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    const u=use(dots);
    gl.uniform1i(u('glow'),0);
    if(!view.still){
      gl.bindBuffer(gl.ARRAY_BUFFER,flakes.vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,snowBuffer);
    }
    draw(view.still?staticFlakes:flakes,gl.POINTS,snowCount());
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.uniform1i(u('glow'),1);draw(bulbs,gl.POINTS);
    gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(use(plate)('front'),1);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resolve);
    gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);
    gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  function paint(t){
    const shot=cameraPath(t);
    if(shot.portal>0)render(shot.child,t,nested);
    if(!shot.still)advance(t);
    render(shot,t,film);
    gl.activeTexture(gl.TEXTURE1);gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(finish);
    gl.uniform1i(gl.getUniformLocation(finish,'film'),1);
    gl.uniform2f(gl.getUniformLocation(finish,'size'),w,h);
    gl.uniform1f(gl.getUniformLocation(finish,'flash'),exp(-(((hypot(...shot.eye)-1.03)*13)**2)));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  async function init() {
    await $('room').decode();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,room);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,$('room'));
    for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    pedestal(); landscape(); chalet(); trees.forEach(fir); garden();
    collectSurfaces();
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,grid,grid,0,gl.RED,gl.FLOAT,tops);
    mesh=buffers(vertices,10,[3,3,3,1]);
    vertices.length=0;
    bulbs=buffers(lights,6,[3,3]);
    flakes=buffers(snowBuffer,6,[3,3],gl.DYNAMIC_DRAW);
    furnishings();decor=buffers(vertices,10,[3,3,3,1]);vertices.length=0;
    initFluid();scatter();
    for(let i=0;i<630;i++){idle+=1/30;simulate(1/30)}
    rest=snowBuffer.slice();randomStart=seed;rewind();
    staticFlakes=buffers(rest,6,[3,3]);
    setup();
    if(window.recordFrames){
      await window.recordFrames(paint,gl,duration);
    }else{
      const startTime=performance.now();
      function play(now){
        paint(((now-startTime)/1000)%duration);
        requestAnimationFrame(play);
      }
      requestAnimationFrame(play);
    }
  }
  init().catch(err=>{
    $('error').hidden=false;
    if(window.fault)window.fault(err.stack);
    console.error(err);
  });
})();
