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
    uniform float focal, roll, wetLens, portal, innerR, moon;
    uniform sampler2D room, nextRoom, observer;
    uniform highp sampler2D heights;
    const float light=1.07, power=1.;
    vec3 grade(vec3 c){return c*mix(vec3(1.),vec3(.63,.93,1.32),moon);}
    vec3 tint(){return mix(vec3(1.),vec3(.65,.9,1.46),moon);}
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
        if(size.y>size.x && bg.y>.71){
          // The tall view extends above the photographed set. Fade the top
          // edge into the wall and continue the defocused Christmas lights.
          col=mix(col,vec3(.021,.039,.074),smoothstep(.887,1.,bg.y));
          vec2 q=vec2((bg.x-.5)*1.778,bg.y);
          float k=floor(q.x/.086);
          for(int j=-1;j<=1;j++){
            float i=k+float(j);
            float seed=hash(vec2(i,56.));
            float x=(i+.23+.41*seed)*.086;
            float y=.89+1.75*(x+.042)*(x+.042)+.026*seed;
            float d=length(q-vec2(x,y))/(.012+.014*seed);
            vec3 bulb=mix(vec3(.93,.34,.074),vec3(1.,.69,.29),seed);
            col+=bulb*(.29+.46*seed)*(.71*(1.-smoothstep(.68,1.22,d))+.36*exp(-.32*d*d));
          }
        }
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
        col*=mix(vec3(1.),vec3(.34,.57,.97),moon);
        through=mix(through,through*vec3(.35,.67,1.22)+vec3(.018,.046,.12),moon);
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
        // Intersect the reflected ray with the viewer's portrait plane.
        // The eye follows the camera. Only the near side of the glass receives it.
        float gaze=smoothstep(1.23,1.72,reach)*(1.-smoothstep(2.4,3.49,reach));
        float facing=-dot(v,forwardV);
        float cover=0.;
        if(gaze>0. && facing>.15){
          vec3 surface=shift+n;
          float distanceToPlane=dot(surface-eye,forwardV)/facing;
          vec3 hit=surface+distanceToPlane*v-eye;
          vec2 uvEye=vec2(dot(hit,rightV),dot(hit,upV));
          uvEye-=vec2(.146+.15*(reach-2.),.19+.89*smoothstep(1.35,2.54,reach));
          uvEye=rot(.064)*uvEye;
          vec2 portrait=.5+vec2(-uvEye.x,-uvEye.y)/2.37;
          float border=1.-smoothstep(.305,.485,length(portrait-.5));
          vec3 image=textureLod(observer,portrait,2.36).rgb;
          float weight=gaze*border*smoothstep(.16,.63,facing);
          ref+=weight*image*vec3(.313,.328,.362);
          cover=.128*weight;
        }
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
        color=vec4(halo+grade(ref)*skin*strength,min(1.,cover+.76*fresnel+.27*rim+.09*smoothstep(.83,.975,r))*skin*strength);
      }
    }`);

  // Signed distances in the moving globe's coordinate system. The thumb
  // opposes four individually flexing fingers. The wrist and forearm axis
  // are shared with the fixed-elbow motion calculation below.
  const hand=program(screenQuad,common+`
    out vec4 color;
    uniform vec3 reachOffset,wrist,axis;
    uniform float opening, gathered;
    vec3 thumb,ip,tip;
    mat3 nailFrame;
    float merge(float a,float b,float k) {
      float d=max(k-abs(a-b),0.);
      return min(a,b)-.25*d*d/k;
    }
    float bone(vec3 p,vec3 a,vec3 b,float r,float s){
      vec3 v=b-a;
      float q=clamp(dot(p-a,v)/dot(v,v),0.,1.);
      return length(p-a-q*v)-mix(r,s,q);
    }
    float oval(vec3 p,vec3 size){
      vec3 u=p/size;
      return length(u)*(length(u)-1.)/max(.0001,length(u/size));
    }
    vec3 knuckle(float k){
      float y=mix(.052-.177*k,.008-.157*k+.004*k*k,gathered);
      return vec3(sqrt(1.079*1.079-y*y),y+opening*(1.-gathered)*(.025-k*.016),-.033+.041*k);
    }
    float finger(vec3 p,int j,vec3 mcp){
      float k=float(j);
      float x=mcp.x;
      float radius=.078-.0045*k;
      float arc=(j==0?1.06:j==1?1.16:j==2?1.07:.92);
      float spread=opening*(1.-gathered)*(.025-k*.016);
      float span=(j==0?.95:j==1?1.:j==2?.94:.79);
      // Rotate the first phalanx about the knuckle without shortening it.
      // The fingertips converge a little more than the wider knuckles.
      float a=arc*.39;
      vec2 first=rot(opening*(.115-.09*gathered))*vec2(x*(cos(a)-1.),-x*sin(a)-mcp.z);
      vec3 pip=mcp+vec3(first.x,mix(.04+.65*spread,.012+.021*k,gathered),first.y);
      float mid=mix(arc*.62-opening*(.565-.026*k),.28+.027*k,gathered);
      float last=mix(arc*.93-opening*(.74-.052*k),.41+.031*k,gathered);
      vec3 dip=pip+vec3(-sin(mid)*.31*span,mix(.011+spread*.48,-.011+.014*k,gathered),-cos(mid)*.31*span);
      vec3 end=dip+vec3(-sin(last)*.26*span,mix(-.012+spread*.18,-.015+.009*k,gathered),-cos(last)*.26*span);
      // Let the shorter little finger rest against the ring finger.
      if(j==3){
        dip.y+=.008*gathered;
        end.y+=.019*gathered;
      }
      float d=bone(p,mcp,pip,radius*1.035,radius*.89);
      d=merge(d,bone(p,pip,dip,radius*.912,radius*.765),.018);
      return merge(d,bone(p,dip,end,radius*.792,radius*.698),.019);
    }
    float skinField(vec3 p){
      // Four knuckles, a tapered metacarpal arch and the heel of the hand.
      float d=bone(p,wrist-.118*axis,wrist+axis*1.95,.126,.249);
      vec3 q=p-vec3(1.022,-.229,.414);
      q.xz=rot(-.236)*q.xz;
      q.yz=rot(-.13)*q.yz;
      float taper=smoothstep(.04,.78,p.z);
      d=merge(d,oval(q,vec3(.11,.319-.155*taper,.57)),.084);
      vec3 heel=p-vec3(1.016,-.325,.683);
      heel.xy=rot(.33)*heel.xy;
      d=merge(d,oval(heel,vec3(.097,.111,.32)),.062);
      {
        float fingers=4.,knuckles=4.;
        for(int j=0;j<4;j++){
          float k=float(j);
          vec3 joint=knuckle(k);
          vec3 root=vec3(1.035-.013*k,-.209-.049*k,.805);
          knuckles=merge(knuckles,bone(p,root,joint,.061,.091-.005*k),.036);
          fingers=min(fingers,finger(p,j,joint));
        }
        d=merge(d,merge(knuckles,fingers,.042),.057);
      }
      // The thenar pad tapers into the wrist, inside the lower palm contour.
      vec3 base=vec3(.927,-.273,.783);
      float pad=bone(p,base,thumb,.078,.075);
      pad=merge(pad,bone(p,base,vec3(1.02,-.322,.907),.074,.07),.046);
      // Web between the opposing thumb and the index metacarpal.
      vec3 web=p-mix(thumb,vec3(1.018,-.073,.417),.43);
      web.xz=rot(-.53)*web.xz;
      web.yz=rot(-.44)*web.yz;
      pad=merge(pad,oval(web,vec3(.078,.096,.253)),.054);
      pad=merge(pad,bone(p,thumb,ip,.078,.068),.039);
      d=merge(d,pad,.105);
      d=merge(d,bone(p,ip,tip,.069,.059),.016);
      // Slight compression of the pads as they seat against the glass.
      return -merge(-d,length(p+reachOffset)-.997,.023);
    }
    float sleeve(vec3 p){
      vec3 v=p-wrist;
      float l=dot(v,axis);
      float r=length(v-axis*l);
      float shape=.174+.049*l+.047*smoothstep(.59,.71,l)+.003*sin(l*35.);
      vec2 rect=vec2(r-shape,.357-l);
      return length(max(rect,0.))+min(max(rect.x,rect.y),0.)-.036;
    }
    vec3 nailLocal(vec3 p){return (p-tip)*nailFrame;}
    float nail(vec3 p) {
      vec3 q=nailLocal(p);
      float u=q.x+.007;
      vec2 uv=vec2(u/.076,q.y/(.043-.066*u));
      float rim=(length(uv)-1.)*.044;
      float shell=.064-6.9*q.y*q.y-.92*u*u-.056*u;
      return max(rim,abs(q.z-shell)-.0042);
    }
    float bracelet(vec3 p){
      vec3 q=p-wrist;
      float l=dot(axis,q);
      float bend=dot(vec3(rot(roll)*q.xy,q.z),vec3(-.037,.092,.04));
      float ring=length(q-l*axis);
      vec2 band=vec2(ring-.157,abs(l-.166+bend)-.013);
      return length(band)-.0057;
    }
    float field(vec3 p){
      return min(min(skinField(p),sleeve(p)),min(bracelet(p),nail(p)));
    }
    vec3 skinNormal(vec3 p){
      vec2 e=vec2(.0013,-.0013);
      return normalize(e.xyy*field(p+e.xyy)+e.yyx*field(p+e.yyx)+
        e.yxy*field(p+e.yxy)+e.xxx*field(p+e.xxx));
    }
    void main(){
      vec2 uv=(gl_FragCoord.xy-size*.5)/focal;
      vec3 ray=normalize(uv.x*rightV+uv.y*upV+forwardV);
      vec3 origin=eye-shift;
      origin.xy=rot(-roll)*origin.xy;
      ray.xy=rot(-roll)*ray.xy;
      // Stop at the near glass surface or the wooden base.
      float b=dot(origin,ray),disc=b*b-dot(origin,origin)+1.;
      float stop=6.;
      if(disc>0.)stop=-b-sqrt(disc)+.007;
      float qa=dot(ray.xz,ray.xz),qb=dot(origin.xz,ray.xz);
      float qc=qb*qb-qa*(dot(origin.xz,origin.xz)-.775*.775);
      if(qc>0.){
        float hit=(-qb-sqrt(qc))/qa;
        if(origin.y+ray.y*hit<-.682)stop=min(stop,hit);
      }
      origin-=reachOffset;
      // Clip rays to the hand's expanding reach.
      vec3 inv=1./ray;
      vec3 a=(vec3(-.15,-1.62,-1.14)-origin)*inv;
      vec3 c=(vec3(3.45,.56,3.22)-origin)*inv;
      vec3 lo=min(a,c),hi=max(a,c);
      float t=max(.01,max(max(lo.x,lo.y),lo.z));
      stop=min(stop,min(min(hi.x,hi.y),hi.z));
      if(t>=stop)discard;
      // The thumb turns around the right flank of the globe. The distal
      // segment curls into contact instead of reaching across the front.
      thumb=vec3(.817,-.217,.728)+opening*vec3(.006,.012,.058);
      ip=vec3(.671,-.107,.842)+opening*vec3(.019,.003,.128);
      tip=vec3(.502,-.057,.928)+opening*vec3(.035,.018,.167);
      // Draw the thumb in once it has cleared the glass.
      float tuck=1.32*smoothstep(.07,.57,reachOffset.x);
      ip.xz=thumb.xz+rot(tuck)*(ip.xz-thumb.xz);
      tip.xz=thumb.xz+rot(tuck)*(tip.xz-thumb.xz);
      vec3 nd=normalize(tip-ip),nn=normalize(vec3(.43,.28,.88));
      nn.xz=rot(tuck)*nn.xz;
      vec3 side=normalize(cross(nn,nd));
      nailFrame=mat3(nd,side,cross(nd,side));
      vec3 p;
      bool found=false;
      for(int i=0;i<162;i++){
        p=origin+t*ray;
        float d=field(p);
        if(d<.0012){found=true;break;}
        t+=clamp(d*.74,.005,.23);
        if(t>=stop)break;
      }
      if(!found){
        if(disc<=0. || opening>=.97)discard;
        vec3 glass=origin+ray*(-b-sqrt(disc));
        float separation=max(0.,skinField(glass));
        float penumbra=(1.-opening)*(.28*exp(-22.*separation)+.14*exp(-7.*separation));
        color=vec4(.14,.041,.031,penumbra);
        return;
      }
      // Flatten the residual distance before evaluating the surface normal.
      for(int j=0;j<2;j++)p+=ray*field(p)*.74;
      vec3 n=skinNormal(p);
      vec3 L=normalize(vec3(.83,.63,-.12)),blue=normalize(vec3(-.48,.74,.51));
      float diffuse=max(0.,dot(n,L)), windowLight=max(0.,dot(n,blue));
      float facing=max(0.,-dot(n,ray));
      float rim=pow(1.-facing,3.);
      float contact=smoothstep(.001,.24,length(p+reachOffset)-1.);
      float occ=clamp(.45+.55*field(p+n*.091)/.091,.45,1.);
      float grain=noise((p.xy+p.z*.31)*347.);
      vec3 albedo=vec3(.818,.536,.42);
      float glint=pow(max(0.,dot(n,normalize(blue-ray))),34.);
      vec3 result;
      if(bracelet(p)<.002){
        vec3 rv=reflect(ray,n);
        vec3 env=textureLod(room,vec2(.5+.49*rv.x,.5-.49*rv.y),1.5).rgb;
        result=vec3(1.,.765,.414)*(.31+.48*diffuse+.27*windowLight+env+.63*glint)
               +vec3(.85,.74,.65)*pow(max(0.,dot(n,normalize(L-ray))),26.);
      }else if(sleeve(p)<.005){
        vec3 q=p-wrist;
        float l=dot(q,axis);
        vec3 U=normalize(cross(axis,vec3(sin(roll),cos(roll),0.)));
        float a=atan(dot(q,U),dot(q,cross(axis,U)));
        float thread=a*36.+.51*sin(l*24.);
        float rib=pow(.5+.5*cos(thread),.38);
        float knit=sin(213.*l-1.8*abs(sin(thread*1.5)));
        vec3 yarn=mix(vec3(.185,.029,.057),vec3(.413,.06,.106),rib);
        result=yarn*(.52+.61*diffuse+.35*windowLight+.07*knit+.16*grain)
              +vec3(.22,.113,.113)*rim;
      }else{
        vec3 q=nailLocal(p);
        float fold=abs(q.x+length(tip-ip)+.25*q.y*q.y);
        float joint=1.-smoothstep(.04,.109,abs(q.y));
        float lines=exp(-220.*fold)+.55*exp(-227.*abs(fold-.024));
        albedo*=1.-.133*lines*joint;
        albedo+=vec3(.055,-.055,-.034)*exp(-11.*length(p-tip));
        vec3 warm=vec3(1.,.68,.44);
        vec3 sky=vec3(.63,.815,1.);
        vec3 illumination=vec3(.433,.379,.396)+.69*warm*diffuse+.56*sky*windowLight;
        float crease=.018*sin(q.x*180.+q.y*24.)*exp(-18.*fold);
        float scatter=pow(max(0.,dot(n,vec3(-.7,.41,.37))),4.);
        result=vec3(.23,.078,.034)*scatter+crease+albedo*illumination+.043*glint*sky+.16*rim*warm+.030*(grain-.5);
        if(nail(p)<.002){
          float gloss=smoothstep(-.092,.031,q.x);
          vec3 polish=mix(vec3(.613,.289,.303),vec3(.826,.455,.434),gloss);
          polish+=vec3(.046,.055,.062)*smoothstep(.044,.065,q.x+.8*q.y*q.y);
          vec3 reflected=reflect(ray,n);
          float sheen=pow(max(0.,dot(n,normalize(L-ray))),66.);
          vec3 env=textureLod(room,vec2(.5+.5*reflected.x,.5-.5*reflected.y),2.).rgb;
          result=polish*illumination+.1*env+.23*glint*sky+.46*sheen*warm+.09*rim;
        }
      }
      color=vec4(grade(result)*mix(.16,1.,occ)*mix(.75,1.,contact),1.);
    }`);

  const solid = program(common + `
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 paint;
    layout(location=3) in float material;
    uniform vec3 hinge; // world XZ pivot and signed opening angle
    out vec3 N, P, C, V;
    flat out int mat;
    void main() {
      mat=int(material);
      P=pos; N=normal; C=paint;
      vec3 moved=pos;
      if(hinge.z!=0.){
        mat2 swing=rot(hinge.z);
        moved.xz=hinge.xy+swing*(pos.xz-hinge.xy);
        N.xz=swing*normal.xz;
      }
      V=mat>=8?camera(moved):view(moved);
      gl_Position=project(V,mat<5||mat==7);
    }`, common + `
    in vec3 N, P, C, V;
    flat in int mat;
    out vec4 color;
    float spot(vec3 p, vec3 lamp, float falloff) {
      vec3 d=p-lamp;
      return 1./(1.+dot(d,d)*falloff);
    }
    // Coordinates fixed to the chalet so grain, joints and ice stay on the
    // surface as the camera passes through the water and up to the window.
    vec3 chaletSpace(vec3 p){
      p-=vec3(.034,-.54,.008);
      p.xz=rot(-.32)*p.xz;
      return p;
    }
    float timber(vec2 uv,float plank){
      vec2 board=uv*vec2(7.5,33.333);
      float id=hash(vec2(plank,7.3));
      vec2 knot=vec2(fract(board.x+id)-.5,board.y-.37-.26*id);
      float r=length(knot*vec2(1.55,1.18));
      float influence=exp(-13.*r*r);
      float flow=board.y+id*15.+.19*influence*sign(knot.y)*(1.-exp(-25.*abs(knot.y)))
          +.072*noise(board*vec2(2.8,3.4))+.018*sin(8.*board.x+id*33.);
      float fibre=noise(vec2(board.x*4.,flow*23.));
      float pores=noise(vec2(board.x*15.,flow*126.));
      float veins=.5+.5*sin(97.*flow+3.*fibre);
      float attenuation=1.-smoothstep(.015,.075,fwidth(flow));
      float rings=.5+.5*sin(r*156.+2.8*fibre);
      float grain=.9+.3*(id-.5)+.24*noise(vec2(board.x*1.68,flow*5.));
      grain+=attenuation*(.34*(fibre-.5)+.17*(veins-.5)+.14*(pores-.5)
          +influence*(.38*(rings-.5)-.27)-.45*exp(-225.*r*r));
      return grain;
    }
    // Faceted frost growing from the putty along the edge of the glass.
    float fern(vec2 u){
      vec2 cell=floor(u);
      float h=hash(cell);
      vec2 p=fract(u)-.5;
      p=rot(h*4.)*p;
      float angle=atan(p.y,p.x);
      angle=abs(mod(angle+.523599,1.047198)-.523599);
      vec2 f=vec2(cos(angle),sin(angle))*length(p);
      float lengthLimit=.12+.31*h;
      float side=abs(mod(f.x-.67*f.y+.053,.106)-.053);
      float d=min(f.y,max(side,f.y-.098));
      float aa=clamp(fwidth(u.x),.009,.09);
      return (1.-smoothstep(.005,.005+aa,d))*(1.-smoothstep(lengthLimit-.063,lengthLimit,f.x))
        *smoothstep(.28,.73,h);
    }
    vec3 windowLight(vec2 pane,vec3 ray,bool attic){
      vec2 st=gl_FragCoord.xy/size;
      float open=attic?portal:0.;
      float reveal=smoothstep(.08,.56,open);
      vec2 glass=pane*vec2(1.4,1.);
      float mist=noise(glass*21.)*.42+noise(glass*57.)*.24+
                 noise(glass*163.)*.19+noise(glass*425.)*.15;
      vec2 e=abs(pane);
      if(mat==-8)e.x=abs(e.x*2.-.5);
      float edge=max(e.x,e.y);
      float ice=smoothstep(.367,.556,edge+.154*(mist-.5)+.13*e.x*e.y);
      float rim=1.-smoothstep(.435,.504,edge);
      vec2 parallax=rot(-.32)*ray.xz;
      vec2 uv=pane+vec2(parallax.x,ray.y)*.091;
      // Trace the view back to the curtain plane, independent of the sash.
      if(mat==-8 && open>0.){
        vec3 origin=chaletSpace(eye);
        float depth=(.22-origin.z)/min(-.001,parallax.y);
        uv=(origin.xy+depth*vec2(parallax.x,ray.y)-vec2(0.,.47))/vec2(.098,.096);
      }
      float x=abs(uv.x),y=uv.y;
      // Two gathered velvet curtains, lit from inside. Keep the centre clear.
      float gathering=smoothstep(-.16,.51,y);
      float width=.382-.205*gathering-.21*abs(min(y+.12,0.));
      float fold=(x-width)/max(.107,.55-width);
      float cloth=smoothstep(-.003,.009,x-width);
      float weave=sin(20.*fold+.8*sin(fold*13.)+.18*sin(y*14.));
      vec3 curtain=vec3(.56,.145,.047)*(.84+.39*weave+.1*noise(uv*246.));
      curtain+=vec3(.83,.48,.105)*(.76*exp(-abs(x-width-.018)*150.)+
        .88*(1.-smoothstep(.011,.025,abs(y+.13-.19*(x-.4)))));
      vec3 light=mix(vec3(.83,.372,.092),vec3(.314,.218,.192),smoothstep(-.19,.42,y))
                 *(.83+.17*mist+.095*cos(y*5.));
      light+=vec3(.248,.256,.178)*exp(-19.*dot(uv-vec2(.10,-.12),uv-vec2(.10,-.12)));
      light=mix(light,curtain,cloth*(1.-reveal));
      // Soft amber points of light behind the pane.
      for(int i=0;i<13;i++){
        float k=float(i);
        vec2 p=uv-vec2(hash(vec2(k,6.))*.86-.43,.3-.15*cos(k*3.));
        light+=vec3(.58,.389,.172)*exp(-dot(p,p)*1200.);
      }
      light*=(.55+.45*rim)*mix(vec3(1.),vec3(.44,.52,.71),moon);
      vec2 bend=vec2(mist-.5,noise(glass*16.)-.5);
      float clear=smoothstep(.0,.98,open);
      if(mat==-8)clear=.77*reveal;
      vec3 roomBehind=textureLod(nextRoom,st+.018*bend*(1.-clear),4.8*(1.-clear)).rgb;
      vec3 c=mix(light,roomBehind,clear);
      c+=vec3(.93,.45,.13)*clear*(1.-clear)*.34;
      // Reflected night sky and cool highlights on wavy antique glass.
      vec2 refl=vec2(.46,.34)+vec2(-uv.x,uv.y)*.57+vec2(parallax.x,ray.y)*.36+.025*bend;
      vec3 env=textureLod(room,refl,1.35).rgb;
      c+=env*vec3(.205,.316,.437)*(1.-clear);
      if(mat==-8){
        vec3 reflection=reflect(ray,normalize(N));
        vec2 sky=vec2(.5,.45)+.43*reflection.xy+.032*bend;
        vec3 reflected=textureLod(room,sky,2.).rgb*vec3(.67,.83,1.04);
        float facing=-dot(ray,normalize(N));
        c=mix(c,reflected+.055,.13+.81*(1.-smoothstep(.12,.87,facing)));
      }
      float glint=abs(pane.x+.31*pane.y-.286+.005*bend.x);
      c+=vec3(.19,.23,.25)*exp(-glint*29.)*(1.-clear);
      float crystals=fern(glass*14.)+.7*fern(glass*28.+.273);
      float frost=clamp(ice*(.24+.64*mist)+smoothstep(.245,.487,edge)*crystals*.56,0.,.92);
      c=mix(c,grade(vec3(.78,.883,.992))*(.83+.31*mist),frost);
      return c;
    }
    void main() {
      vec3 ray=normalize(V.x*rightV+V.y*upV+V.z*forwardV);
      float r=length(cross(eye-shift,ray))*wetLens;
      vec3 local=chaletSpace(P);
      if(mat==7||mat==-5||mat==-8){
        // The central opening has no glass of its own. The side lights stay put.
        if(mat==7 && abs(local.x)<.05 && portal>0.){
          float focus=smoothstep(.24,.68,portal);
          vec3 interior=textureLod(nextRoom,gl_FragCoord.xy/size,3.8*(1.-focus)).rgb;
          color=vec4(interior+vec3(.22,.095,.026)*(1.-focus)*(1.-.7*moon),1.);
          return;
        }
        vec2 pane=(local.xy-vec2(0.,.47))/vec2(.14,.1);
        if(mat==-8)pane=(local.xy-vec2(0.,.47))/vec2(.098,.096);
        if(mat==-5) pane=(local.xy-C.xy)/vec2(C.z,C.z<.07?.061:.123);
        color=vec4(windowLight(pane,ray,mat!=-5),1.);return;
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
        if(mat!=10)c*=mix(vec3(1.),vec3(.47,.68,.99),moon);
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
        pool*=1.-.58*moon;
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
        if(mat<0){
          vec2 uv=local.xy;
          float plank=floor((uv.y-.007)*33.33333);
          float cut=fract((uv.y-.007)*33.33333);
          vec2 lumber=vec2(uv.x,.03*cut);
          if(mat==-2||mat==-6){
            lumber=vec2(uv.y,uv.x+.015);
            plank=floor(uv.x*151.);
          }else if(mat==-3){
            lumber=rot(sign(uv.x)*.87)*uv;
            plank=14.;
          }else if(mat==-7){
            lumber=uv;
            plank=floor(uv.y*420.);
          }
          float textureValue=timber(lumber,plank);
          if(mat==-1){
            // Dark chinks, worn top edges, eave and sill shadows.
            textureValue*=.36+.64*smoothstep(.01,.12,cut);
            textureValue*=1.-.38*smoothstep(.79,1.,cut);
            textureValue+=.23*exp(-88.*abs(cut-.123));
            float roof=.638-abs(uv.x)*1.18-uv.y;
            textureValue*=.56+.44*smoothstep(.0,.092,roof);
            vec2 frame=abs(uv-vec2(0.,.47))-vec2(.088,.063);
            textureValue*=1.-.47*exp(-length(max(frame,0.))*117.);
            textureValue*=1.-.42*exp(-abs(uv.y-.341)*108.);
          }
          c*=textureValue;
          if(mat==-4){
            vec3 env=textureLod(room,vec2(.5+.45*v.x,.5-.43*v.y),1.8).rgb;
            c=C*(.39+.45*diffuse+.56*env+.34*max(0.,n.y))+.6*shine+vec3(.21,.088,.02)*pool;
          }
        }
        c+=vec3(.056,.09,.132)*smoothstep(.67,.967,r);
        c=mix(c,vec3(.07,.15,.22),smoothstep(.88,1.,r)*.81);
        c+=grain*.027;
      }
      color=vec4(c,1.);
    }`);

  const dots = program(common + `
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 info;
    uniform bool glow, extraSnow;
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
        // A tap in front of the window places many flakes close to the lens.
        // Limit their circle of confusion so the window stays visible.
        if(extraSnow)blur*=.6;
        gl_PointSize=clamp((info.x*1.38+(extraSnow?.003:.017)*blur)*radius,1.7,extraSnow?32.:175.);
        data.x=blur;
        data.y*=(1.-.54*blur)*(extraSnow?smoothstep(.025,.13,depth):smoothstep(.05,.3,depth));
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
        color=vec4(vec3(1.,.47,.09)*(1.-.51*moon)*light*data.y*(a+1.6*exp(-25.*d)),1.);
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
  // Independent deterministic detail so adding needles does not reseed the snow.
  function eaves(s) {
    const twig=[.148,.084,.039], leaves=[.062,.227,.136], berry=[.69,.043,.032];
    const path=t=>[s*t*.29,.651-t*.343,.289];
    const at=(p,u,v,z)=>plus(p,[s*(.65*u+.76*v),-.76*u+.65*v,z]);
    let prev=path(0);
    for(let i=1;i<=97;i++){
      const t=i/97,p=path(t);
      rod(prev,p,.00115,twig,0,.00115,7);
      prev=p;
      for(const side of [-1,1]){
        const v=side*(.007+.0038*sin(17*i+s*side));
        const shade=.89+.32*sin(i*15.+side);
        const stem=at(p,0,.004,0);
        const tip=at(p,-.013,v+.004,.0035);
        rod(stem,tip,.00064,twig,0,.00026,4);
        for(let j=0;j<7;j++){
          const d=j/7,u=-.012*d,y=v*d+.004;
          for(const sign of [-1,1]){
            const point=at(p,u-.0044,y+sign*.0039,.0045+.0018*sin(i+j));
            tri(at(p,u,y-.00061,.002),at(p,u,y+.00061,.002),point,
              mul(leaves,shade*(1.+.25*sign)),0,[s*.12,.5,.85]);
          }
        }
      }
      if(i%10===7){
        for(const j of [-1,0,1]){
          ball(at(p,j*.004,j===0?.007:.003,.005),.00255,.0026,.0025,berry,4,10);
        }
      }
      if(i%13===1)ball(at(p,-.002,.013,.002),.006,.0024,.004,snow,1,10);
    }
  }
  function chalet() {
    origin=housePos;
    angle=houseAngle;
    box([0,.18,0],.45,.405,.414,trim);
    for(const s of [-1,1]) {
      tri([-.224,.38,s*.206],[.224,.38,s*.206],[0,.66,s*.206],trim,3,[0,0,s]);
    }
    // Lap siding with a projecting lower edge and a narrow bevel.
    for(let j=0;j<21;j++) {
      const y=.022+j*.03;
      const width=min(.46,(.67-y)*1.64);
      const color=mul(brown,y<.385?range(.83,1.14):.975+.123*sin(j*8.36));
      if(y<.385) box([0,y,-.003],width,.0285,.424,color,3);
      else box([0,y,-.21],width,.028,.01,brown,3);
      const edge=(s,v,d)=>[s*width/2,y+v,d];
      for(const [a,za,b,zb] of [[-.014,.211,-.0115,.216],[-.0115,.216,.012,.2135],[.012,.2135,.014,.21]]){
        quad(edge(-1,a,za),edge(1,a,za),edge(1,b,zb),edge(-1,b,zb),color,-1);
      }
      for(const s of [-1,1]){
        const x=s*min(.189,width*.402);
        if(abs(x)>.089)ball([x,y-.006,.2157],.00155,.00155,.0011,[.29,.199,.118],-4,9);
      }
    }
    function windowPane(x,y,z,w,h,facade=false) {
      box([x,y,z],w+.025,h+.026,.024,trim,-7);
      if(facade){
        // Encode the aperture centre and width for glass-local texture mapping.
        box([x,y,z+.016],w,h,.008,[x,y,w],-5);
      }else box([x,y,z+.014],w,h,.009,warm,2);
      for(const a of [-1,1]){
        box([x+w*.5*a,y,z+.021],.009,h+.007,.014,honey,-2);
        box([x+(w*.5-.005)*a,y,z+.025],.002,h,.007,trim,-2);
        box([x,y+a*h*.5,z+.022],w+.009,.006,.011,brown,-7);
        box([x,y+a*(h*.5-.0035),z+.025],w,.0016,.006,gold,-4);
      }
      box([x,y,z+.023],.005,h,.009,trim,-2);
      box([x,y,z+.028],.002,h,.002,honey,-2);
      box([x,y,z+.023],w,.005,.009,trim,-7);
      box([x,y,z+.028],w,.002,.002,honey,-7);
      box([x,y-h/2-.012,z+.014],w+.038,.013,.037,bark,-7);
      ball([x,y-h/2-.003,z+.032],w*.63,.007,.013,snow,1,20);
      glow([x,y,z+.03],.28,.67);
    }
    for(let j=0;j<4;j++) {
      const z=j%2?.23:.217;
      for(const s of [-1,1]) {
        box([s*.212,.189,z],.029,.383,.025,trim,-2);
        windowPane(s*(j%2?.102:.143),.213,z,.085,.123,j===0);
      }
      if(j%2===0) {
        box([0,.36,z],.464,.029,.026,trim,-7);
        if(j===0) attic(); else windowPane(0,.47,z,.103,.101);
        box([0,.135,z+.005],.13,.27,.028,trim,3);
        for(let k=-2;k<=2;k++)box([k*.0194,.127,z+.021],.0187,.238,.012,brown,-6);
        windowPane(0,.189,z+.025,.058,.061,j===0);
        for(const s of [-1,1]){
          box([s*.042,.078,z+.029],.005,.106,.005,honey,-2);
          box([0,.076+s*.048,z+.029],.084,.006,.005,honey,-7);
        }
        if(j===0){
          for(let i=0;i<36;i++){
            const a=i*tau/36;
            const x=.024*cos(a),y=.087+.024*sin(a);
            ball([x,y,z+.039],.008,.008,.006,mul(pine,.91+.32*sin(16*i)),0,9);
            if(i%4===0)ball([x,y,z+.045],.003,.003,.003,[.76,.029,.022],4,8);
          }
          for(const sign of [-1,1]){
            box([sign*.006,.111,z+.048],.013,.008,.004,[.74,.025,.016],4,sign*.27);
          }
        }
        box([.03,.098,z+.031],.014,.031,.005,trim,-2);
        ball([.03,.101,z+.036],.007,.007,.007,gold,-4,16);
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
      box([.142*s,.503,0],.463,.044,.565,trim,-3,rot);
      box([.149*s,.531,0],.47,.047,.579,snow,1,rot);
      eaves(s);
      box([.149*s,.534,.284],.468,.038,.021,snow,1,rot);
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
        ball([s*t*.292,.706-t*.347,k*.285],.025,.019+.003*sin(5*j+s),.014,snow,1,18);
        if(j%2===0) {
          const p=[s*t*.29,.64-t*.343,k*.289];
          ball(p,.005,.006,.005,warm,2,16);
          rod(plus(p,[0,.005,0]),plus(p,[0,.011,0]),.0032,trim,-4,.003,10);
          glow(p,.074,1.12);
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

  // Bake the two casements separately so their wood grain and frost stay in
  // closed-window coordinates while their positions and normals rotate.
  const casements=[];
  function casement(s,y,z){
    const pivot=world([s*.049,y,z+.015]);
    const first=vertices.length;
    const oak=[.44,.177,.069],brass=[.98,.65,.27];
    const x=s*.0245,front=z+.012;
    quad([x-.0225,y-.046,front],[x+.0225,y-.046,front],
      [x+.0225,y+.046,front],[x-.0225,y+.046,front],warm,-8);
    for(const edge of [-1,1]){
      const upright=x+edge*.0225;
      box([upright,y,front],.004,.096,.007,oak,-2);
      box([upright-edge*.0016,y,front+.0035],.0009,.09,.001,honey,-2);
      box([x,y+edge*.046,front],.042,.004,.007,oak,-7);
      box([x,y+edge*.0441,front+.0034],.042,.0009,.001,honey,-7);
    }
    box([x,y+.021,front],.042,.0027,.004,trim,-7);
    box([x,y+.021,front+.002],.042,.0013,.001,honey,-7);
    // Brass backplate and arched pull by the meeting stile.
    const grip=s*.0024;
    box([grip,y-.005,front+.0037],.0036,.016,.0009,brass,-4);
    for(const dy of [-.01,0]){
      rod([grip,y+dy,front+.004],[grip,y+dy,front+.007],.00076,brass,-4);
      ball([grip,y+dy,front+.007],.0011,.0011,.0011,brass,-4);
    }
    rod([grip,y-.01,front+.007],[grip,y,front+.007],.0008,brass,-4);
    casements.push({s,pivot,mesh:buffers(vertices.splice(first),10,[3,3,3,1])});
    for(const h of [-.032,.032]){
      const pin=[s*.049,y+h,z+.015];
      rod(plus(pin,[0,-.006,0]),plus(pin,[0,.006,0]),.0015,brass,-4,.0015,12);
      for(const dy of [-.006,.006])ball(plus(pin,[0,dy,0]),.0017,.0017,.0017,brass,-4);
    }
  }
  // A recessed attic window with a second rendering of this room behind it.
  const paneY=.47, paneZ=.232, paneScale=.021;
  function attic(){
    const y=paneY, z=paneZ;
    const cedar=[.49,.226,.112], amber=[.88,.574,.242];
    // Stepped jambs: exterior casing, brass fillet, shadow gap, interior bead.
    box([0,y,z-.014],.181,.132,.012,trim,-7);
    quad([-.07,y-.05,z+.0001],[.07,y-.05,z+.0001],
      [.07,y+.05,z+.0001],[-.07,y+.05,z+.0001],warm,7);
    for(const s of [-1,1]){
      box([s*.078,y,z+.001],.017,.12,.019,cedar,-2);
      box([s*.087,y,z],.005,.128,.018,trim,-2);
      box([s*.082,y,z+.01],.0038,.118,.004,honey,-2);
      box([s*.079,y,z+.011],.0014,.117,.003,amber,-4);
      box([s*.0735,y,z+.006],.005,.112,.015,trim,-2);
      box([s*.0704,y,z+.006],.0024,.103,.01,amber,-4);
      box([0,y+s*.055,z+.003],.15,.011,.019,cedar,-7);
      box([0,y+s*.052,z+.008],.145,.002,.012,trim,-7);
      box([0,y+s*.05,z+.005],.14,.0017,.009,amber,-4);
      // Recessed side panes with bevelled wooden muntins.
      box([s*.05,y,z+.003],.0045,.102,.009,trim,-2);
      box([s*.05,y,z+.0075],.0023,.102,.002,cedar,-2);
      box([s*.0514,y,z+.008],.00047,.101,.001,amber,-4);
      box([s*.06,y,z+.003],.017,.0038,.007,trim,-7);
      box([s*.06,y,z+.0067],.017,.0015,.002,honey,-7);
      casement(s,y,z);
      for(const h of [-.042,.042]){
        box([s*.076,y+h,z+.013],.008,.008,.001,trim,-7,PI/4);
        ball([s*.076,y+h,z+.014],.0014,.0014,.001,amber,-4,14);
      }
      // Stepped sill corbels and a small sconce with a copper cap.
      box([s*.072,y-.077,z+.003],.014,.016,.028,cedar,-2);
      box([s*.072,y-.085,z-.001],.011,.009,.02,trim,-2);
      const x=s*.106, ly=y-.014;
      box([x,ly,z-.012],.011,.037,.011,trim,-2);
      rod([x,ly+.016,z-.009],[x,ly+.016,z+.011],.0014,dark);
      lathe([x,ly,z+.01],[[.001,-.014],[.008,-.01],[.006,-.008],[.006,.007],
        [.01,.008],[.002,.014],[0,.018]],dark,0,8);
      for(const a of [-1,1]){
        box([x+a*.00335,ly,z+.016],.0052,.013,.001,warm,2);
        box([x+a*.0067,ly,z+.012],.0008,.015,.009,amber,-4);
      }
      ball([x,ly+.012,z+.01],.008,.0037,.008,snow,1,16);
      glow([x,ly,z+.018],.088,1.18);
    }
    box([0,y+.061,z+.003],.172,.007,.031,trim,-7);
    box([0,y+.064,z+.004],.176,.003,.032,honey,-7);
    box([0,y-.064,z+.007],.194,.012,.048,trim,-7);
    box([0,y-.069,z+.007],.181,.005,.042,honey,-7);
    box([0,y-.062,z+.031],.191,.0012,.001,amber,-4);
    // The centre projects less snow, with a broken ice fringe on the lip.
    for(let i=0;i<25;i++){
      const x=(i-12)*.00775;
      const h=range(.003,.006);
      ball([x,y-.058,z+.021],.012,h*(.79+abs(x)*6.),.011+.002*sin(i*3.3),snow,1,18);
      if(i%5===1){
        const len=range(.012,.031);
        for(let j=0;j<3;j++){
          const length=len*(.27+.73*abs(cos(i*8.4+j*5.)));
          const r=.00145+.0007*cos(j*3.);
          lathe([x+.004*j,y-.058,z+.031],[[.00004,-length],[r*.51,-length*.35],
            [r,-.002],[r*.76,.001]], [.56,.752,.89],4,13);
        }
      }
    }
    // Marquetry along the gable beam.
    for(const dy of [-.011,.011])box([0,.36+dy,.231],.443,.0019,.002,honey,-7);
    for(let i=-9;i<=9;i++){
      const x=i*.021;
      box([x,.36,.231],.008,.008,.001,cedar,-7,PI*.25);
      box([x,.36,.232],.0048,.0048,.001,amber,-4,PI*.25);
      if(i<9)ball([x+.0105,.36,.232],.00145,.00145,.001,amber,-4,8);
    }
    // Copper snowflake on the lintel.
    const hub=[0,.578,.225];
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      const pt=(d,l=0)=>plus(hub,[sin(a)*d+cos(a)*l,cos(a)*d-sin(a)*l,0]);
      rod(hub,pt(.027),.0015,amber,-4,.001,8);
      for(const sign of [-1,1]){
        for(const k of [.008,.015])rod(pt(k),pt(k+.0065,.006*sign),.0012,amber,-4,.0009);
      }
    }
    ball(hub,.004,.004,.002,amber,-4,14);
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
    if(t<=0||t>=duration)return {eye:start,aim:centre,still:true};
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
    // Leave headroom for the raised globe without following each wrist turn.
    aim[1]+=.078*smooth(.22,1.1,t)*(1-smooth(1.62,2.42,t));
    return {eye,aim,portal:smooth(7.92,10.9,t),swing:smooth(8.22,10.68,t),
      child:{eye:childEye,aim:childAim,still:true}};
  }
  const wrist=[1.084,-.342,.965],restAxis=unit([.657,-.344,.797]);
  const forearmLength=2.25,elbow=plus(wrist,mul(restAxis,forearmLength));
  function motion(t) {
    if(t<=.58 || t>=2.08)return {shift:still,roll:0,axis:restAxis};
    const a=(t-.58)/1.5;
    const lift=smooth(0,.245,a)*(1-smooth(.755,1,a));
    const swing=lift*sin(PI*a)**1.4*sin(a*tau*3+.41);
    const roll=.11*swing,c=cos(roll),s=sin(roll);
    // Lift once, then rock the glass at the wrist. Solve for depth on the
    // sphere around the stationary elbow so the forearm keeps its length.
    const x=wrist[0]+.037*lift-.027*swing;
    const y=wrist[1]+.183*lift+.024*swing;
    const z=elbow[2]-sqrt(forearmLength**2-(elbow[0]-x)**2-(elbow[1]-y)**2);
    const [u,v,w]=unit(sub(elbow,[x,y,z]));
    const axis=[c*u+s*v,c*v-s*u,w];
    // Keep the palm registered on the glass as the globe tilts.
    const shift=sub([x,y,z],[c*wrist[0]-s*wrist[1],s*wrist[0]+c*wrist[1],wrist[2]]);
    return {shift,roll,axis};
  }
  let tick=0,rest,randomStart;
  function rewind(){
    U.fill(0);V.fill(0);W.fill(0);velocity.fill(0);settled.fill(1);
    seed=randomStart; snowBuffer.set(rest);
    idle=fluidTime=tick=0;
  }
  function advance(t){
    const goal=Math.round(max(0,t)*hz);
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
  const reachPan=t=>smooth(-1,.15,t)*(1-smooth(2.25,4.3,t));
  function lens(t){
    if(w>=h)return h/.68;
    // Keep both casements in frame and carry the same lens into the next room.
    const windowView=smooth(6.5,9.32,t)*(1-smooth(9.65,11.95,t));
    const roomView=smooth(9.8,12.1,t)*(1-smooth(12.4,17,t));
    return w*(1.49-.21*reachPan(t)-.34*windowView+.32*roomView);
  }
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
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE);
    }
  }
  function draw(obj,type=gl.TRIANGLES,count=obj.count) {
    gl.bindVertexArray(obj.vao);
    gl.drawArrays(type,0,count);
  }
  // Live gestures are independent of the film clock and the seeded snowfall.
  // Extra flakes use the same depth buffer, lens and water velocities as the
  // existing ones, without changing the path of any of the original flakes.
  const burstSize=480,burstDuration=3.2,burstLimit=4;
  let live;
  function makeBurst(view,t,x,y,world){
    const {eye,aim}=view;
    const focal=lens(t);
    const forward=unit(sub(aim,eye)),right=unit(cross(forward,[0,1,0])),up=cross(right,forward);
    const close=!view.still && t>5;
    const distance=hypot(...sub(eye,aim));
    const size=close?min(1,distance*.73):1;
    const {roll,shift}=motion(view.still?0:t);
    const data=new Float32Array(burstSize*8);
    for(let i=0;i<burstSize;i++){
      const random=()=>Math.random()-.5;
      const depth=close?distance*(.55+.42*random()):max(.38,distance-.47+random()*.34);
      const dx=clamp(x*depth*w/focal,-.55,.55)+random()*.36*size;
      const dy=clamp(y*depth*h/focal,-.28,.43)+random()*.26*size;
      const hit=plus(plus(eye,mul(forward,depth)),plus(mul(right,dx),mul(up,dy)));
      let [a,b,c]=sub(hit,shift);
      [a,b]=[a*cos(roll)+b*sin(roll),b*cos(roll)-a*sin(roll)];
      if(!close){
        a=clamp(a,-.64,.64);
        b=clamp(b,-.39,.51);
        c=clamp(c,.335,sqrt(.94**2-a*a-b*b));
      }
      const drift=field=>view.still?0:.09*sample(field,a,b,c);
      data.set([a,b,c,(1.38*random()+drift(U))*size,(.64+random()+drift(V))*size,
        (.56*random()+drift(W))*size,(.004+.012*Math.random()**2)*size,Math.random()*tau],i*8);
    }
    return {data,world,start:live.clock,size};
  }
  function drawBursts(world,opacity){
    if(!live || !live.bursts.length || !opacity)return;
    const buf=live.points;
    let n=0;
    for(const burst of live.bursts){
      if(burst.world!==world)continue;
      const age=live.clock-burst.start;
      const {data,size}=burst;
      const travel=(1-exp(-2.4*age))/2.4;
      const light=opacity*smooth(0,.095,age)*(1-smooth(1.1,burstDuration,age));
      for(let i=0;i<data.length;i+=8){
        const phase=data[i+7]+age*3;
        const x=data[i]+travel*(data[i+3]+.21*size*sin(phase));
        const y=data[i+1]+travel*data[i+4]-size*age*(.11+.023*sin(phase));
        const z=data[i+2]+travel*data[i+5];
        const fade=light*(1-smooth(.91,.966,hypot(x,y,z)))*smooth(0,.045,y-floorAt(x,z));
        if(fade<=0)continue;
        buf[n++]=x;buf[n++]=y;buf[n++]=z;buf[n++]=data[i+6];buf[n++]=fade;buf[n++]=phase;
      }
    }
    if(!n)return;
    gl.bindBuffer(gl.ARRAY_BUFFER,live.flakes.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,buf,0,n);
    gl.uniform1i(live.extraSnow,1);
    draw(live.flakes,gl.POINTS,n/6);
    gl.uniform1i(live.extraSnow,0);
  }
  function direct(shot,t){
    // Carry a gesture through the window and across the end of the loop.
    const cycle=Math.floor(live.clock/(duration+1));
    shot.world=cycle+Number(!!shot.still);
    if(shot.child)shot.child.world=cycle+1;
    const {x,y}=live.look;
    if(x||y){
      for(const view of [shot,shot.child]){
        if(!view)continue;
        const distance=hypot(...sub(view.eye,view.aim));
        const parallax=min(.49,distance*.18)*smooth(.37,1.2,distance);
        view.eye=plus(view.eye,[x*parallax,y*parallax*.52,0]);
        view.aim=plus(view.aim,[-x*distance*.119,-y*distance*.082,0]);
      }
    }
    live.bursts=live.bursts.filter(b=>live.clock-b.start<burstDuration);
    if(live.pending){
      const view=shot.portal>.52?shot.child:shot;
      live.bursts.push(makeBurst(view,t,...live.pending,view.world));
      if(live.bursts.length>burstLimit)live.bursts.shift();
      live.pending=null;
    }
  }
  function render(view,t,target){
    const {eye,aim}=view;
    const focal=lens(t);
    const forwardV=unit(sub(aim,eye)),rightV=unit(cross(forwardV,[0,1,0])),upV=cross(rightV,forwardV);
    const {roll,shift,axis}=motion(view.still?0:t);
    const open=1-smooth(-.33,.48,t)+smooth(2.14,2.72,t);
    const retreat=1-smooth(-.89,.27,t)+smooth(2.35,3.55,t);
    // Let go before bringing the fingers together. Reverse the gesture on reach.
    const gathered=1-smooth(-.29,.13,t)+smooth(2.34,2.72,t);
    const offset=[1.24*retreat+.082*open,-.62*retreat+.18*sin(PI*retreat),1.53*retreat+.021*open];
    const wetLens=smooth(1.04,2.94,hypot(...sub(eye,shift)));
    function use(prog){
      gl.useProgram(prog);
      const u=name=>gl.getUniformLocation(prog,name);
      gl.uniform2f(u('size'),w,h);
      for(const [key,value] of Object.entries({room:0,nextRoom:view.portal?2:0,heights:4,observer:3}))gl.uniform1i(u(key),value);
      for(const [key,value] of Object.entries({roll,focal,wetLens,portal:view.portal||0,innerR:inner,moon:live?.moon||0}))gl.uniform1f(u(key),value);
      for(const [key,value] of Object.entries({eye,shift,rightV,upV,forwardV}))gl.uniform3fv(u(key),value);
      return u;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,msaa);
    gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
    gl.uniform1i(use(plate)('front'),0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
    const hinge=use(solid)('hinge');
    gl.uniform3f(hinge,0,0,0);
    draw(mesh);
    if(hypot(...eye)>1.02)draw(decor);
    for(const leaf of casements){
      const {s,pivot}=leaf;
      gl.uniform3f(hinge,pivot[0],pivot[2],-s*(view.swing||0)*1.93);
      draw(leaf.mesh);
    }
    gl.depthMask(false);gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    const u=use(dots);
    gl.uniform1i(u('glow'),0);
    if(!view.still){
      gl.bindBuffer(gl.ARRAY_BUFFER,flakes.vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,snowBuffer);
    }
    draw(view.still?staticFlakes:flakes,gl.POINTS,snowCount());
    drawBursts(view.world,1-smooth(10.6,change,t)*Number(!view.still));
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.uniform1i(u('glow'),1);draw(bulbs,gl.POINTS);
    gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(use(plate)('front'),1);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.disable(gl.BLEND);
    if(!view.still && retreat<1){
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      const hu=use(hand);
      gl.uniform3fv(hu('wrist'),wrist);
      gl.uniform3fv(hu('axis'),axis);
      gl.uniform3fv(hu('reachOffset'),offset);
      gl.uniform1f(hu('opening'),open);
      gl.uniform1f(hu('gathered'),gathered);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resolve);
    gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);
    gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  function paint(time){
    const t=time-1;
    const shot=cameraPath(max(0,t));
    if(t<=0)shot.still=false;
    if(w<h){
      // Pan toward the reaching hand, then recenter on the glass.
      shot.aim=plus(shot.aim,[.245*reachPan(t),-.06*(1-smooth(2.3,4.5,t)+smooth(13,17,t)),0]);
    }
    if(live)direct(shot,t);
    if(shot.portal>0){
      render(shot.child,t,nested);
      gl.activeTexture(gl.TEXTURE2);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    if(!shot.still)advance(t);
    render(shot,t,film);
    gl.activeTexture(gl.TEXTURE1);gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(finish);
    gl.uniform1i(gl.getUniformLocation(finish,'film'),1);
    gl.uniform2f(gl.getUniformLocation(finish,'size'),w,h);
    gl.uniform1f(gl.getUniformLocation(finish,'flash'),exp(-(((hypot(...shot.eye)-1.03)*13)**2)));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function playInteractive(){
    const panel=$('controls'), snowButton=$('snow'), moonButton=$('moon'), slowButton=$('slow');
    const points=new Float32Array(burstLimit*burstSize*6);
    live={clock:0,moon:0,look:{x:0,y:0},points,flakes:buffers(points,6,[3,3],gl.DYNAMIC_DRAW),
      extraSnow:gl.getUniformLocation(dots,'extraSnow'),bursts:[]};
    const actions=[
      {button:snowButton,seconds:burstDuration},
      {button:moonButton,seconds:5},
      {button:slowButton,seconds:4}
    ];
    let drag=null,hideTimer;
    let aimX=0,aimY=0;
    function reveal(){
      panel.classList.remove('quiet');
      clearTimeout(hideTimer);
      hideTimer=setTimeout(()=>panel.classList.add('quiet'),3600);
    }
    function command(index,point=[0,-.12]){
      const action=actions[index];
      const now=index===0?live.clock:performance.now()/1000;
      if(index===0)live.pending=point;
      action.until=index && action.until>now ? 0 : now+action.seconds;
      reveal();
    }
    actions.forEach(({button},i)=>button.addEventListener('click',()=>{
      if(!button.matches(':focus-visible'))button.blur();
      command(i);
    }));
    window.addEventListener('keydown',e=>{
      if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
      if(['1','2','3'].includes(e.key))command(Number(e.key)-1);
      if(e.key==='Escape'){
        for(const action of actions)action.until=0;
        live.pending=null;live.bursts.length=0;
        aimX=aimY=0;drag=null;
        if(panel.contains(document.activeElement))document.activeElement.blur();
        panel.classList.add('quiet');
      }
    });
    window.addEventListener('pointermove',reveal,{passive:true});
    window.addEventListener('pointerdown',reveal,{passive:true});
    panel.addEventListener('focusin',reveal);
    canvas.addEventListener('pointerdown',e=>{
      if(drag||e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    });
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerId!==drag?.id)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved && hypot(dx,dy)<6)return;
      drag.moved=true;
      aimX=clamp(dx/(canvas.clientWidth*.29),-1,1);
      aimY=clamp(-dy/(canvas.clientHeight*.32),-1,1);
    });
    function endDrag(e){
      if(e.pointerId!==drag?.id)return;
      if(!drag.moved&&e.type==='pointerup'){
        const rect=canvas.getBoundingClientRect();
        command(0,[(e.clientX-rect.left)/rect.width-.5,.5-(e.clientY-rect.top)/rect.height]);
      }
      drag=null;aimX=aimY=0;
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,endDrag);
    let last=performance.now()/1000;
    function play(timestamp){
      const now=timestamp/1000;
      const dt=max(0,now-last);
      const slowTime=clamp((actions[2].until||0)-last,0,dt);
      last=now;
      live.clock+=dt-.75*slowTime;
      const ease=1-exp(-dt*(drag?19:6));
      live.look.x+=(aimX-live.look.x)*ease;
      live.look.y+=(aimY-live.look.y)*ease;
      if(!drag&&hypot(live.look.x,live.look.y)<.0002)live.look.x=live.look.y=0;
      const moonTarget=Number(actions[1].until>now);
      live.moon+=(moonTarget-live.moon)*(1-exp(-dt*5));
      if(live.moon<.0001)live.moon=0;
      for(const action of actions){
        if(action.until===undefined)continue;
        const remaining=(action.until-(action.button===snowButton?live.clock:now))/action.seconds;
        action.button.toggleAttribute('data-active',remaining>0);
        if(action.button!==snowButton)action.button.setAttribute('aria-pressed',String(remaining>0));
        action.button.style.setProperty('--left',String(max(0,remaining)));
        if(remaining<=0)action.until=undefined;
      }
      paint(live.clock%(duration+1));
      requestAnimationFrame(play);
    }
    panel.hidden=false;
    reveal();
    requestAnimationFrame(play);
  }
  async function init() {
    await Promise.all([$('room').decode(),$('observer').decode()]);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,$('observer'));
    for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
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
      await window.recordFrames(paint,gl,duration+1);
    }else playInteractive();
  }
  init().catch(err=>{
    $('error').hidden=false;
    if(window.fault)window.fault(err.stack);
    console.error(err);
  });
})();
