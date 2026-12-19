(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const {sin, cos, PI, abs, min, max, hypot, floor, round} = Math;
  const clamp = (v, lo, hi) => max(lo, min(hi, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const tau = PI * 2;
  const navy = '#041432';
  const yellow = '#ffdf16';

  function logo() {
    const c = $('logo').getContext('2d');
    c.translate(165, 150);
    c.transform(1, -.098, -.21, 1, 0, 0);
    c.lineJoin = 'round';
    c.textAlign = 'center';
    function stripe(x,y,w,h,color) {
      c.fillStyle = color;
      c.fillRect(x,y,w,h);
    }
    for (let i = 0; i < 7; i++) {
      const x = 62 - i % 3 * 43;
      stripe(x, 78 + i*66, 1210-x, 24+i*2, i%2 ? '#ff3121' : '#ffcf00');
    }
    function title(t, x, y, w, size, top, bottom) {
      c.save();
      c.translate(x,y);
      c.font = '1000 '+size+'px "Meiryo","Yu Gothic",sans-serif';
      c.scale(w/c.measureText(t).width,1);
      const g = c.createLinearGradient(0,-size*.76,0,size*.04);
      g.addColorStop(0,top);
      g.addColorStop(.5,top);
      g.addColorStop(.51,bottom);
      g.addColorStop(1,top);
      for (const [stroke,width,offset] of [['#02102e',86,20],['#fffeee',73,15],[navy,59,16],[navy,50,0],['#235085',19,10],[g,12,0]]) {
        c.strokeStyle = stroke;
        c.lineWidth = width;
        c.strokeText(t,0,offset);
      }
      c.fillStyle = g;
      c.fillText(t,0,0);
      c.restore();
    }
    title('スーパー',637,210,932,282,'#ffffff','#bcdfff');
    title('カートラッシュ',721,483,1385,306,'#ffef22','#ff9a00');
    stripe(234,531,960,110,navy);
    stripe(242,539,944,94,'#ed1825');
    for (let x of [242,1068]) {
      for (let i=0;i<4;i++) for (let j=0;j<3;j++) {
        stripe(x+i*30,539+j*31,30,32,(i+j)%2 ? 'white':navy);
      }
    }
    c.font = 'italic 1000 66px "Arial Black",sans-serif';
    c.fillStyle = 'white';
    c.fillText('SUPER CART RUSH',716,609,650);
  }
  logo();

  // Store plan in metres. Forward is -Z, right is +X.
  const departments = [
    ['青果','FRESH','#249847',4], ['お菓子','SNACKS','#ed3920',0],
    ['カップ麺','NOODLES','#da6721',2], ['飲料','DRINKS','#137baf',3],
    ['乳製品','DAIRY','#1956bb',1], ['お茶・水','TEA','#078873',3],
    ['おやつ','SWEETS','#d53263',0], ['日配品','CHILLED','#594099',1]
  ];
  const racks = [[-3,2],[3,2],[-9,-7],[9,2],[9,-7],[3,-7],[-9,2],[-3,-7]]
    .map(([x,z],i) => ({x,z,w:1.85,d:6,i}));
  const goods = [
    ['りんご',0,158],['ポテトチップス',1,128,{name:'ポテトスティック',price:138,color:'#b6420f'}],
    ['カップ麺',2,178],['牛乳',4,218,{name:'乳飲料',price:198,color:'#2069a1'}],
    ['緑茶',5,98,{name:'ほうじ茶',price:108,color:'#8b661c'}]
  ].map(([name,id,price,similar]) => ({name,id,price,similar,rack:racks[id]}));
  const halfPrice=[goods[2],goods[3]];
  const tasting={x:racks[0].x,z:racks[0].z+3};
  const boostSeconds=5, dealSeconds=3;
  const bargainUV=[1260,1820,340,220], halfUV=[1610,1820,210,220], sampleUV=[1830,1820,210,220];
  const dealCount=()=>halfPrice.filter(item=>item.discounted).length;
  const brakeCost=1, mistakeCost=4;
  const actual=item=>item.wrong?item.similar:item;
  const priceOf=item=>item.discounted?item.price/2:actual(item).price;
  const penalties=()=>fee+stops*brakeCost+mistakes*mistakeCost;
  const raceTime=()=>max(0,elapsed+penalties()-bonuses*2-dealCount()*dealSeconds);
  const lanes = [-5,0,5].map((x,i) => ({x,z:12.7,i}));
  const obstacles = [...racks, ...lanes.map(l => ({x:l.x+1.12,z:l.z,w:1.02,d:3.1}))];
  const people = [
    [-11,7.1,11,7.1,1.05], [11,-2.5,-11,-2.5,1.1],
    [6,5,6,-12,1.25], [-6,-12,-6,5,1.06], [-10,-12,11,-12,.95],
    [11.3,4,11.3,-11,.85], [-11.3,-9,-11.3,5,1.12], [-.94,-11,-.94,-1,.9]
  ].map(([x,z,u,v,s],i) => ({x,z,u,v,s,i,length:hypot(u-x,v-z)}));

  // One atlas keeps the store in a single draw call.
  function makeAtlas() {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = 2048;
    const c = sheet.getContext('2d');
    c.drawImage($('atlas'),0,0,1254,1254);
    c.textAlign = 'center';
    function fill(x,y,w,h,color) {
      c.fillStyle = color;
      c.fillRect(x,y,w,h);
    }
    function print(t,x,y,size,w,color='white',face='Meiryo,sans-serif') {
      c.font = 'bold '+size+'px '+face;
      c.fillStyle = color;
      c.fillText(t,x,y,w);
    }
    departments.forEach(([jp,en,color],i) => {
      const y = i*174;
      fill(1260,y,788,170,'#fffef5');
      fill(1266,y+6,776,158,color);
      fill(1276,y+15,160,140,'#ffffff');
      print('0'+(i+1),1356,y+129,115,150,color,'Arial');
      print(jp,1735,y+106,100,540);
      print(en,1735,y+150,37,490,'#fff9cf','Arial');
    });
    for (let i=0;i<3;i++) {
      const x=i*410;
      fill(x,1260,404,210,'#fcfff8');
      fill(x+6,1266,392,198,'#00867b');
      print('レジ',x+105,1368,83,179);
      print('CHECKOUT',x+107,1420,29,177);
      print(i+1,x+296,1430,186,175,'white','Arial');
    }
    fill(0,1480,480,560,'#df101c');
    fill(12,1492,456,536,'#ffdf1f');
    print('本日の',240,1617,110,410,'#23192b');
    print('特売',240,1822,219,455,'#d3100e');
    print('大奉仕！',240,1972,116,440,'#d3100e');
    fill(490,1480,720,200,'#e81020');
    print('いらっしゃいませ',850,1620,96,676);
    fill(490,1690,720,150,'#dc101a');
    print('▶  RUSH MART',850,1803,104,664,'white','Arial Black');
    fill(490,1850,720,190,'#fcfaf3');
    print('青森県産  りんご',850,1916,60,670,'#151212');
    print('1個   158 円',850,2022,110,655,'#dc1d26');
    const labels = [['牛乳','#1553af'],['緑茶','#0a7525'],['ポテトチップス','#c9320b'],['ヌードル','#c81d12']];
    labels.forEach(([name,color],i) => {
      const x=1250+i*200;
      const other=goods.find(g=>g.name===name)?.similar;
      [ {name,color}, other ].forEach((sku,j)=>{
        if(!sku) return;
        const y=1410+j*198;
        fill(x,y,194,194,sku.color);
        fill(x,y+40,194,108,i===2?'#ffdd45':'#fffceb');
        print(sku.name,x+97,y+110,51,186,sku.color);
        print('RUSH',x+97,y+29,26,180);
        print('おいしさ満点',x+97,y+179,25,185);
      });
    });
    fill(...bargainUV,'#ffde17');
    print('毎日がお買得！',1430,1987,116,322,'#cb171b');
    fill(...halfUV,'#d60011');
    fill(1619,1829,192,202,'#fff017');
    print('表示価格より',1715,1882,38,179,'#d60011');
    print('半額',1715,2010,124,182,'#d60011');
    fill(...sampleUV,'#08735b');
    print('試食',1935,1956,114,196);
    print('どうぞ！',1935,2021,51,180,'#fff682');
    return sheet;
  }

  function renderer(gl) {
    const program = gl.createProgram();
    function shader(type,source) {
      const s = gl.createShader(type);
      gl.shaderSource(s,source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec3 pos, color;
      attribute vec2 tex;
      uniform vec3 eye, offset;
      uniform vec2 view, tilt, roll, model, lens;
      uniform float mirror;
      varying vec3 tint, point;
      varying vec2 uv;
      vec2 rotate(vec2 p,vec2 r){
        return vec2(dot(p,r),p.y*r.x-p.x*r.y);
      }
      void main(){
        point = pos;
        point.xz = rotate(pos.xz,model);
        point += offset;
        vec3 p = point;
        p.y *= mirror;
        p -= eye;
        p.xz = rotate(p.xz,view);
        p.yz = rotate(p.yz,tilt);
        p.xy = rotate(p.xy,roll);
        gl_Position = vec4(p.xy*lens,-p.z*1.0025-0.12,-p.z);
        tint=color;
        uv=tex;
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      uniform sampler2D atlas;
      uniform vec3 eye;
      varying vec3 tint,point;
      varying vec2 uv;
      void main(){
        vec3 rgb = tint;
        float alpha=1.;
        float d=distance(point,eye);
        if(uv.x>=0.) {
          rgb *= texture2D(atlas,uv).rgb;
        } else if(uv.x< -2.5) {
          vec2 tile=point.xz*1.25;
          vec2 edge=abs(fract(tile)-.5);
          float line=smoothstep(.49-d*.001,.5,max(edge.x,edge.y));
          float alt=mod(floor(tile.x)+floor(tile.y),2.);
          rgb=mix(vec3(.85,.87,.9),vec3(.98,.97,.92),alt*.48);
          rgb-=line*.11;
          float a=abs(fract(point.x/6.)-.5)*6.;
          float b=abs(abs(point.z+2.5)-4.5);
          float shadow=length(max(vec2(a-.89,b-3.),0.));
          rgb*=.47+.53*smoothstep(0.,1.12,pow(shadow,.55));
          vec2 lamp=abs(fract(point.xz/vec2(3.,2.)+.5)-.5);
          rgb+=.13*exp(-dot(lamp,lamp)*8.);
          alpha=.86+.09*exp(-shadow*3.);
        } else if(uv.x< -1.5) {
          float r=length(vec2(uv.x+2.,uv.y)*2.0);
          alpha=.52*(1.-smoothstep(.15,1.,r));
        }
        float lit=cos(point.x*2.0944)*.6+cos(point.z*3.1416)*.4;
        rgb*=1.+lit*.045;
        rgb*=mix(vec3(.75,.8,.88),vec3(1.),smoothstep(0.,.75,point.y)+step(0.,-point.y));
        rgb+=vec3(.11,.08,.04)*smoothstep(6.,15.,point.z);
        rgb=mix(rgb,vec3(.82,.89,1.),smoothstep(3.,42.,d)*.38);
        gl_FragColor=vec4(rgb,alpha);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    const loc = name => gl.getUniformLocation(program,name);
    const u = Object.fromEntries('eye offset view tilt roll model lens mirror'.split(' ').map(k=>[k,loc(k)]));
    const rotate = (name,a) => gl.uniform2f(u[name],cos(a),sin(a));
    const attrs = ['pos','color','tex'].map(s=>gl.getAttribLocation(program,s));
    attrs.forEach(a=>gl.enableVertexAttribArray(a));
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,makeAtlas());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);

    let data=[];
    function mesh(build) {
      build();
      const buffer=gl.createBuffer(), count=data.length/8;
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
      data=[];
      return (x=0,y=0,z=0,a=0) => {
        gl.uniform3f(u.offset,x,y,z);
        rotate('model',-a);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        attrs.forEach((id,i)=>gl.vertexAttribPointer(id,i===2?2:3,gl.FLOAT,false,32,i*12));
        gl.drawArrays(gl.TRIANGLES,0,count);
      };
    }
    function rgb(color,b) {
      const n=parseInt(color.slice(1),16);
      return [(n>>16)*b/255,((n>>8)&255)*b/255,(n&255)*b/255];
    }
    const white='#ffffff', steel='#a5b6c6', dark='#233042', red='#eb1420';
    function quad(a,b,c,d,color,light=1,uv=[-2048,0,0,0]) {
      const col=rgb(color,light);
      const [x,y,w,h]=uv.map(n=>n/2048);
      const p=[...a,...col,x,y], q=[...b,...col,x+w,y];
      const r=[...c,...col,x+w,y+h], s=[...d,...col,x,y+h];
      data.push(...p,...q,...r,...p,...r,...s);
    }
    function panel(x,y,z,w,h,a,uv,light=1) {
      const X=cos(a)*w/2,Z=sin(a)*w/2;
      quad([x-X,y+h/2,z-Z],[x+X,y+h/2,z+Z],[x+X,y-h/2,z+Z],[x-X,y-h/2,z-Z],white,light,uv);
    }
    function box(x,y,z,w,h,d,color,b=1) {
      const l=x-w/2,r=x+w/2,t=y+h/2,v=y-h/2,f=z+d/2,k=z-d/2;
      const A=[l,t,k],B=[r,t,k],C=[r,t,f],D=[l,t,f];
      const E=[l,v,k],F=[r,v,k],G=[r,v,f],H=[l,v,f];
      quad(A,B,C,D,color,1.08*b);
      quad(D,C,G,H,color,.96*b);
      quad(A,B,F,E,color,.92*b);
      quad(A,D,H,E,color,.78*b);
      quad(B,C,G,F,color,.86*b);
      quad(E,F,G,H,color,.61*b);
    }
    // Rounded forms, with shading baked into each strip.
    function oval(x,y,z,w,h,d,color,n=10,m=7) {
      function point(i,j) {
        const a=i*tau/n,b=j*PI/m;
        return [x+w*cos(a)*sin(b),y+h*cos(b),z+d*sin(a)*sin(b)];
      }
      for(let j=0;j<m;j++) for(let i=0;i<n;i++) {
        const a=(i+.5)*tau/n,b=(j+.5)*PI/m;
        const l=.82+.28*cos(b)+.13*sin(a-.8)*sin(b);
        quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),color,l);
      }
    }
    function rod(a,b,r,color,n=8,metal=false) {
      const norm=v => v.map(t=>t/hypot(...v));
      const cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i];
      const v=norm(b.map((t,i)=>t-a[i]));
      const X=norm(cross(v,abs(v[1])>.94?[1,0,0]:[0,1,0])),Y=cross(v,X);
      const p=(o,i)=>o.map((t,j)=>t+r*(X[j]*cos(i*tau/n)+Y[j]*sin(i*tau/n)));
      for(let i=0;i<n;i++) {
        const l=metal ? [.44,1.6,.66,.36,.72,1.35,.92,.57][i%8] : .85+.23*sin((i+.5)*tau/n);
        quad(p(a,i),p(a,i+1),p(b,i+1),p(b,i),color,l);
      }
    }
    const shelfUV=i=>[i%2*627+2,floor(i/2)*627+2,623,623];
    const sale=[2,1482,476,556];
    function shelf(x,z,index,width,length,height) {
      const y=.17+height/2;
      box(x,.1,z,width,.2,length,dark);
      box(x,y,z,width-.1,height,length-.1,'#626774');
      for(const side of [-1,1]) {
        for(let i=0;i<3;i++) {
          const zz=z+(i-1)*length/3;
          panel(x+side*(width/2-.04),y,zz,length/3,height,-side*PI/2,shelfUV(index),1.04);
          box(x+side*(width/2-.012),y,zz-length/6,.05,height,.028,steel);
        }
        panel(x,y,z+side*(length/2-.04),width-.07,height,side>0?0:PI,shelfUV(index));
        for(let j=0;j<5;j++) {
          const yy=.17+height*[0,.15,.32,.525,.74][j];
          box(x+side*(width/2-.02),yy,z,.055,.023,length,white);
          box(x,yy,z+side*(length/2-.02),width,.023,.055,white);
        }
      }
      box(x,height+.18,z,width,.08,length,white);
      box(x,height+.24,z,width,.051,length,departments.find(a=>a[3]===index)[2]);
    }
    function produce(x,z) {
      box(x,.41,z,1.8,.82,6,'#825028');
      for(const s of [-1,1]) {
        panel(x,.49,z+s*3.01,1.62,.52,s===1?0:PI,[490,1850,720,190]);
        for(let i=0;i<6;i++) {
          const zz=z-2.5+i;
          box(x+s*.45,.85,zz,.88,.12,.98,'#bf854b');
          box(x+s*.91,.94,zz,.04,.16,.98,'#dfad66');
          box(x+s*.45,.94,zz+.48,.9,.2,.04,'#c7914f');
          for(let j=0;j<4;j++) for(let k=0;k<5;k++) {
            const col=['#69ad28','#ff9723','#ef1d12','#e32a13','#95c533','#d70e10'][i];
            const xx=x+s*(.13+j*.205), Z=zz-.38+k*.186,Y=1.14-j*.05+.025*sin(k*31+j);
            oval(xx,Y,Z,.113,.108,.111,col,7,5);
            box(xx,Y+.106,Z,.016,.05,.013,'#524124');
          }
          panel(x+s*.93,.78,zz,.66,.2,-s*PI/2,i===2||i===3?[490,1850,720,190]:bargainUV);
        }
      }
      box(x,1.16,z,.05,.58,6,'#39763d');
    }

    const store = mesh(()=>{
      box(0,5.15,0,28,.24,32,'#e0e4eb',1.32);
      for(let i=-14;i<=14;i+=2) {
        box(i,5,0,.034,.04,31,steel);
        box(0,5,i,27,.04,.033,steel);
        for(let x=-12;x<=12;x+=3) {
          box(x,4.92,i,.43,.13,1.85,'#c9d3d9');
          box(x,4.84,i,.36,.06,1.78,white,1.9);
        }
      }
      for(const s of [-1,1]) {
        box(13.15*s,2.5,0,.3,5,31,'#ffedce');
        box(0,2.5,15.5*s,27,5,.24,'#fff7de');
        for(const [y,h,c] of [[3.1,.25,red],[2.85,.12,'#ffb303']]) {
          box(s*12.96,y,0,.1,h,31,c);
          box(0,y,s*15.32,26,h,.1,c);
        }
        for(let i=-2;i<=2;i++) {
          const z=i*6;
          shelf(12.62*s,z,(i+2)%4,.73,6,2.22);
          panel(12.91*s,3.94,z,4.5,1.04,s*PI/2,i%2?[490,1480,720,200]:[490,1690,720,150]);
          if(s===-1) shelf(i*5.1,-14.93,(i+3)%4,5.08,.9,2.3);
          panel(i*5,3.98,s*15.22,4.6,1.08,s===1?PI:0,i%2?bargainUV:[490,1690,720,150]);
        }
      }
      for(let x=-12;x<=12;x+=2) {
        box(x,1.37,15.28,1.97,2.74,.05,'#b7e6fc',1.22);
        box(x+1,1.37,15.18,.085,2.74,.16,steel);
        box(x,1.2,15.16,2,.12,.1,'#dd2032');
      }
      for(const {x,z,i} of racks) {
        if(i===0) produce(x,z);
        else shelf(x,z,departments[i][3],1.85,6,1.8);
        for(const s of [-1,1]) {
          const zz=z+2.7*s;
          box(x,3.05,zz,2.55,.61,.11,dark);
          for(const side of [-1,1]) {
            panel(x,3.05,zz+.058*side,2.52,.57,side===1?0:PI,[1260,i*174,788,170]);
            box(x+.91*side,4.16,zz,.017,1.65,.017,dark);
          }
          for(const face of [-1,1]) panel(x+s*.94+.004*face,2.42,z,.72,.84,-face*PI/2,sale);
          box(x+s*.9,2.18,z-.36,.025,1.4,.025,dark);
        }
      }
      for(const {rack:{x,z}} of halfPrice) {
        box(x,1.17,z+3.11,1.45,.07,.31,white);
        box(x,1.09,z+3.26,1.45,.14,.02,red);
      }
      const stand=tasting;
      box(stand.x,1,stand.z+.07,1.57,.08,.38,'#fff6ce');
      box(stand.x-.61,1.33,stand.z,.028,.68,.028,steel);
      panel(stand.x-.61,1.54,stand.z+.03,.44,.45,0,sampleUV);
      oval(stand.x+.12,1.056,stand.z+.08,.54,.03,.17,white);
      for(const {x,z,i} of lanes) {
        box(x+1.12,.47,z,1,.94,3.08,'#dddfe1');
        box(x+1.12,.56,z,1.01,.29,3.1,'#00867b');
        box(x+1.12,.96,z,1.05,.09,3.15,dark);
        box(x+1.12,1.02,z,.86,.04,3,'#909897');
        box(x+1.24,1.26,z,.16,.48,.16,dark);
        box(x+1.08,1.55,z,.64,.44,.18,dark);
        panel(x+1.08,1.55,z-.1,.6,.38,PI,[490,1690,720,150]);
        box(x+.57,2.3,z+1,.063,2.7,.063,steel);
        for(const s of [-1,1]) panel(x+.57,3.16,z+1+.05*s,1.46,.77,s===1?0:PI,[i*410,1260,404,210]);
        for(const q of [-1,1]) box(x+q*.55,.005,10,.044,.01,3.55,'#128587');
      }
    });
    const ground=mesh(()=>quad([-14,0,-16],[14,0,-16],[14,0,16],[-14,0,16],white,1,[-6144,0,0,0]));
    const shade=mesh(()=>quad([-.65,.01,-.6],[.65,.01,-.6],[.65,.01,.6],[-.65,.01,.6],navy,1,[-5120,-1024,2048,2048]));
    const skin='#f3bd94';
    const bodies=['#ef7a56','#71b0dd','#ffd457','#426383','#ca82a1','#168773'].map((col,i)=>mesh(()=>{
      const hair=i%2?'#34262a':'#543326';
      oval(0,1.1,0,.238,.385,.167,col);
      oval(0,1.33,0,.254,.13,.156,col);
      oval(0,1.48,0,.083,.105,.088,skin);
      oval(0,1.615,0,.147,.19,.155,skin);
      oval(0,1.702,.028,.16,.14,.163,hair);
      oval(0,1.61,.104,.14,i%2?.17:.27,.09,hair);
      for(const s of [-1,1]) {
        oval(s*.15,1.61,0,.03,.04,.03,skin);
        oval(s*.055,1.615,-.145,.012,.021,.012,dark,6,4);
        rod([s*.204,1.34,0],[s*.285,1.04,-.044],.077,col);
        rod([s*.285,1.04,-.044],[s*.305,.87,-.23],.052,skin);
        oval(s*.305,.87,-.228,.057,.075,.054,skin);
      }
      oval(0,1.571,-.153,.023,.028,.021,skin,6,4);
      if(i===5) {
        box(0,1.21,-.16,.34,.44,.035,white);
        box(0,1.82,0,.33,.08,.33,col);
        panel(0,1.26,-.179,.31,.072,0,[490,1690,720,150]);
      } else {
        box(.34,.626,-.22,.29,.224,.42,'#c7323a');
        box(.34,.73,-.22,.32,.033,.446,red);
        for(const s of [-1,1]) rod([.34,.73,-.22+s*.2],[.3,.87,-.22],.012,dark);
      }
    }));
    const leg=mesh(()=>{
      rod([0,.88,0],[0,.13,0],.096,'#293751');
      oval(0,.12,-.032,.1,.09,.155,'#372f36',8,4);
      box(0,.056,-.036,.18,.05,.279,white);
    });
    function person(x,z,a,i,step=0) {
      shade(x,0,z);
      bodies[i](x,abs(step)*.12,z,a);
      for(const s of [-1,1]) leg(x+s*(.106*cos(a)-step*sin(a)),0,z+s*(.106*sin(a)+step*cos(a)),a);
    }

    const cart=mesh(()=>{
      const chrome=(p,q,r=.008)=>rod(p,q,r,steel,8,true);
      for(const s of [-1,1]) {
        for(let j=0;j<=6;j++) {
          const y=.55+j*.072;
          chrome([s*(.286+j*.006),y,.4],[s*(.236+j*.006),y,-.42],j===6?.016:.006);
          chrome([-(.261+j*.006),y,s*.41],[.261+j*.006,y,s*.41],j===6?.016:.006);
        }
        for(let i=0;i<=16;i++) {
          const z=.4-i*.05,x=.29-i*.003;
          chrome([x*s,.55,z],[(x+.034)*s,.992,z],.005);
        }
        for(let i=-5;i<=5;i++) {
          chrome([i*.046,.55,s*.41],[i*.05,.99,s*.41],.005);
        }
        chrome([s*.29,.16,.4],[s*.32,1.02,.56],.021);
        chrome([s*.26,.19,-.4],[s*.29,.2,.41],.02);
        chrome([s*.26,.19,-.4],[s*.26,.57,.37],.018);
        for(const t of [-1,1]) {
          box(s*(t===1?.31:.26),.981,t*.4,.064,.081,.11,red);
          oval(s*.26,.112,t*.37,.052,.104,.104,dark);
        }
      }
      for(let i=-6;i<=6;i++) chrome([i*.038,.55,-.41],[i*.045,.55,.41],.006);
      rod([-.38,1.03,.564],[.38,1.03,.564],.037,'#ff2531',24);
      rod([-.37,1.062,.582],[.37,1.062,.582],.003,'#ff8177');
      for(const s of [-1,1]) oval(s*.38,1.03,.564,.026,.038,.038,dark);
      panel(0,1.031,.602,.251,.052,0,[490,1690,720,150]);
    });
    const gloves=[-1,1].map(s=>mesh(()=>{
      const rubber='#151729', fabric='#19346b';
      const arm=(x,y,z)=>[x*s,y,z];
      rod(arm(.285,1.018,.61),arm(.46,.84,.82),.072,fabric,16);
      rod(arm(.306,1,.633),arm(.348,.957,.682),.078,rubber,16);
      rod(arm(.327,.979,.656),arm(.338,.968,.67),.079,red,16);
      oval(s*.269,1.047,.593,.085,.065,.069,rubber,14,9);
      oval(s*.269,1.071,.597,.08,.05,.064,fabric,14,9);
      for(let j=0;j<4;j++) {
        const x=.213+j*.036;
        oval(s*x,1.067,.549,.021,.045,.049,rubber);
        oval(s*x,1.089,.558,.02,.025,.038,j===0?red:fabric);
        oval(s*x,1.104,.564,.018,.009,.014,white);
      }
      oval(s*.207,1.024,.59,.035,.032,.051,rubber);
      for(let j=0;j<3;j++) box((.234+.023*j)*s,1.119,.597,.012,.004,.036,j===0?red:white);
    }));
    const slices=mesh(()=>{
      for(let i=-2;i<=2;i++) {
        const dx=.12+i*.18;
        oval(dx,1.12,.08,.079,.05,.057,red);
        oval(dx,1.139,.08,.078,.042,.056,'#fff6c0');
        rod([dx,1.15,.08],[dx+.045,1.29,.08],.006,'#bc813d');
      }
    });
    const sticker=mesh(()=>panel(0,0,.067,.125,.104,0,halfUV));
    const packageMesh=({id},similar=false)=>mesh(()=>{
      if(!id) {
        oval(0,.094,0,.103,.1,.103,red,16,12);
        rod([0,.185,0],[.014,.234,0],.009,'#6c3314');
        oval(-.03,.204,0,.05,.014,.027,'#68b336');
        return;
      }
      const n={1:2,2:3,4:0,5:1}[id];
      const h=[.34,.305,.29,.18][n],w=[.139,.117,.207,.163][n];
      const uv=[1250+n*200,similar?1608:1410,194,194];
      box(0,h/2,0,w,h,.127,['#cee8ff','#479c39','#f3b329','#fff5e0'][n]);
      for(const s of [-1,1]) panel(0,h/2,s*.064,w,h,s===1?0:PI,uv);
      if(n===1) oval(0,h,0,.04,.06,.04,'#237542');
      if(n===0) box(0,h+.018,0,w,.042,.022,white);
    });
    const packages=goods.map(item=>packageMesh(item));
    const lookalikes=goods.map(item=>item.similar&&packageMesh(item,true));
    const displays=mesh(()=>{
      for(const {rack:{x,z},similar} of goods) {
        if(!similar) continue;
        box(x,1.12,z-3.1,1.65,.08,.3,white);
        box(x,1.06,z-3.24,1.65,.07,.025,similar.color);
        for(const side of [-1,1]) box(x+side*1.02,1.12,z-2.27,.25,.08,1.34,white);
      }
    });
    return (cam,p,t)=>{
      gl.viewport(0,0,gl.canvas.width,gl.canvas.height);
      gl.clearColor(.86,.93,.99,1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(u.eye,cam.x,cam.y,cam.z);
      gl.uniform2f(u.lens,cam.lens/cam.aspect,cam.lens);
      rotate('view',cam.a);
      rotate('tilt',cam.pitch);
      rotate('roll',cam.roll);
      gl.uniform1f(u.mirror,-1);
      store();
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(u.mirror,1);
      gl.enable(gl.BLEND);
      ground();
      gl.disable(gl.BLEND);
      store();
      displays();
      goods.forEach(({rack:{x,z},taken},i)=>{
        if(taken||!lookalikes[i]) return;
        for(let j=-2;j<=2;j++) {
          lookalikes[i](x+j*.28,1.16,z-3.13,PI);
          for(const side of [-1,1]) lookalikes[i](x+side*1.02,1.16,z-2.27+j*.25,-side*PI/2);
        }
      });
      if(!p.sampled) slices(tasting.x,0,tasting.z);
      for(const item of halfPrice) {
        if(item.taken) continue;
        const {x,z}=item.rack;
        for(let j=-2;j<=2;j++) {
          packages[goods.indexOf(item)](x+j*.26,1.205,z+3.13);
          sticker(x+j*.26,1.31,z+3.13);
        }
      }
      gl.enable(gl.BLEND);
      for(const n of people) person(n.px,n.pz,n.a,n.i%5,.117*sin(t*n.s*6+n.i));
      for(const l of lanes) {
        person(l.x+1.98,l.z,-PI/2,5);
        for(let j=0;j<l.count;j++) person(l.x,l.z-.94*j-l.slide,PI,(j+l.i)%5);
      }
      gl.disable(gl.BLEND);
      // A separate depth pass keeps the near basket visible even against a shelf.
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(u.eye,cam.cartX,cam.y,cam.cartZ);
      const a=p.a+p.spinAngle, x=p.x, z=p.z;
      cart(x,0,z,a);
      const release=min(1,sin(PI*p.spin/.94)*5);
      gloves.forEach((hand,i)=>{
        const dx=(i*2-1)*release*.32;
        hand(x+dx*cos(p.a),-release*.19,z+dx*sin(p.a),p.a);
      });
      goods.forEach((item,i)=>{
        if(!item.taken) return;
        const dx=[-.12,.12,-.13,.12,-.04][i],dz=[-.263,-.269,-.038,-.048,.128][i];
        const hop=max(0,1-(t-item.takenAt)*2.35);
        const lateral=dx+item.fromSide*hop*hop*.85;
        const depth=dz-hop*.44;
        const px=x+lateral*cos(a)-depth*sin(a),pz=z+lateral*sin(a)+depth*cos(a);
        const py=.56+hop*.63+.37*sin(PI*hop),angle=a+.24*sin(i)+hop*tau;
        const drawItem=item.wrong?lookalikes[i]:packages[i];
        drawItem(px,py,pz,angle);
        if(item.discounted) sticker(px,py+.105,pz,angle);
      });
    };
  }

  const canvas=$('world'), overlay=$('fx'), ctx=overlay.getContext('2d');
  const controls=$('controls'), actionButton=controls.querySelector('[data-key="Space"]');
  const fingers=new Map();
  const keys=new Set(), bindings={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'};
  let touch=false,portrait=false,leftInset=0,rightInset=0,topInset=0;
  let draw, mode='home', paused=false, p, elapsed, fee, bonuses, hits, count, message, lane, scan;
  let stops, mistakes, scanned, lastScan;
  const bursts=[];
  let w,h,scale,cam,last,movingTime=0,audio,sound=true,noise,volume,beat;
  const bestKey='supermarket-rush-best-v1';
  let best=Infinity;
  try {best=Number(localStorage.getItem(bestKey))||Infinity;} catch {}
  function timeString(t) {
    if(!isFinite(t)) return '--:--.--';
    const cs=floor(max(0,t)*100+.00001);
    const pad=n=>String(n).padStart(2,'0');
    return pad(floor(cs/6000))+':'+pad(floor(cs/100)%60)+'.'+pad(cs%100);
  }
  $('best').textContent=timeString(best);
  function size() {
    w=innerWidth; h=innerHeight;
    const layout=getComputedStyle(controls);
    touch=getComputedStyle(document.querySelector('dl.touch')).display==='grid';
    portrait=touch&&h>=w;
    leftInset=touch?parseFloat(layout.paddingLeft):0;
    rightInset=touch?parseFloat(layout.paddingRight):0;
    topInset=touch?$('pause').getBoundingClientRect().top:0;
    if(portrait&&!controls.hidden) h=round(controls.getBoundingClientRect().top);
    scale=clamp(min(w/1080,h/720),touch?.78:.68,1.65);
    const pixelBudget=touch?1150000:2350000;
    const ratio=min(devicePixelRatio||1,1.75,Math.sqrt(pixelBudget/(w*h)));
    for(const c of [canvas,overlay]) {
      c.style.height=h+'px';
      const density=c===overlay&&touch?min(2,devicePixelRatio||1):ratio;
      if(c.width!==round(w*density)) c.width=round(w*density);
      if(c.height!==round(h*density)) c.height=round(h*density);
    }
    ctx.setTransform(overlay.width/w,0,0,overlay.height/h,0,0);
    if(draw&&p&&mode!=='home'&&cam) renderScene();
  }
  addEventListener('resize',()=>{clearInput();size();});
  size();

  function initAudio() {
    if(!window.AudioContext||!sound) return;
    if(audio) {audio.resume(); return;}
    audio=new AudioContext();
    const buffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
    const a=buffer.getChannelData(0);
    for(let i=0;i<a.length;i++) a[i]=(Math.random()-.5)*(i%4100<110?.98:.52);
    noise=audio.createBufferSource();
    noise.buffer=buffer;
    noise.loop=true;
    volume=audio.createGain();
    volume.gain.value=0;
    const filter=audio.createBiquadFilter();
    filter.frequency.value=940;
    noise.connect(filter).connect(volume).connect(audio.destination);
    noise.start();
  }
  function beep(freq,len=.13,delay=0,type='sine',end=freq,level=.11) {
    if(!sound||!audio) return;
    const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+delay;
    osc.type=type;
    osc.frequency.setValueAtTime(freq,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+len);
    gain.gain.setValueAtTime(level,t);
    gain.gain.exponentialRampToValueAtTime(.001,t+len);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);osc.stop(t+len);
  }
  // A light store jingle beneath the rolling wheels and checkout scanner.
  const melody=[
    76,79,81,0,79,76,74,0,72,0,76,0,79,0,0,0,
    74,77,79,0,77,74,72,0,71,0,74,0,67,0,0,0,
    69,72,76,0,81,0,79,76,74,0,72,0,69,0,0,0,
    71,74,77,0,76,74,71,0,72,0,79,0,72,0,0,0
  ];
  function music() {
    const i=floor(elapsed*4.8);
    if(beat===i||mode==='finish') return;
    beat=i;
    const note=melody[i%melody.length], bass=[48,45,50,43,45,41,43,48][floor(i/8)%8];
    const hz=n=>440*2**((n-69)/12);
    if(note) beep(hz(note),.29,0,'sine',hz(note),.023);
    if(i%2===0) {
      const low=hz(bass+(i%4?7:0));
      beep(low,.34,0,'triangle',low,.034);
    }
  }
  function wheels() {
    if(!audio) return;
    const speed=mode==='race'&&!paused&&sound?abs(p.v):0;
    noise.playbackRate.value=.5+speed*.22;
    volume.gain.setTargetAtTime(speed*.022,audio.currentTime,.035);
  }
  function note(text,color=yellow,duration=1.1) {
    message={text,color,until:elapsed+duration};
  }
  function celebrate(kind,title,detail,color,side=0) {
    bursts.push({kind,title,detail,color,side,start:elapsed});
    if(bursts.length>5) bursts.shift();
    const chord=kind==='spin'?[659,830,988,1318,1661]:kind==='turn'?[587,880,1175]:[880,1320,1760];
    chord.forEach((f,i)=>beep(f,.25,i*.062,'triangle',f,.14));
  }
  function reset() {
    p={x:0,z:9,a:0,v:0,turn:0,spin:0,spinAngle:0,cool:0,impact:0,lock:0,brake:0,skid:0};
    elapsed=fee=bonuses=hits=count=scan=movingTime=stops=mistakes=scanned=0;
    bursts.length=0;
    lastScan=null;
    p.stopShock=0;
    p.pivot=null;
    message=lane=null;
    beat=-1;
    p.sampled=false;
    p.boost=0;
    goods.forEach(item=>{item.taken=false;item.discounted=false;item.wrong=false;});
    people.forEach((n,i)=>{n.phase=(.15+i*.215)%1.9;});
    lanes.forEach((l,i)=>{
      l.count=[2,3,1][i];
      l.left=1+i*.44;
      l.slide=0;
    });
    clearInput();
    paused=false;
    mode='race';
    $('home').hidden=true;
    $('controls').hidden=$('pause').hidden=false;
    actionButton.textContent='取る';
    cam=null;
    size();
    beep(662);beep(988,.32,.12);
    last=performance.now();
    requestAnimationFrame(frame);
  }
  async function start() {
    if(mode!=='home'&&mode!=='finish') return;
    initAudio();
    $('panel').close();
    if(!draw) {
      mode='loading';
      $('start').querySelector('span').textContent='準備中…';
      try {
        await $('atlas').decode();
        const gl=canvas.getContext('webgl',{alpha:false,antialias:true});
        if(!gl) throw Error('WebGL が利用できません。ブラウザのグラフィック アクセラレーションを有効にしてください。');
        draw=renderer(gl);
      } catch(e) {
        mode='home';
        $('start').querySelector('span').textContent='ゲームスタート';
        alert('3Dの準備に失敗しました。'+e.message);
        return;
      }
      $('start').querySelector('span').textContent='ゲームスタート';
    }
    reset();
  }
  function clearInput() {
    fingers.clear();
    keys.clear();
    document.querySelectorAll('.down').forEach(el=>el.classList.remove('down'));
  }
  function openMenu() {
    if(mode==='finish'||mode==='loading') return;
    paused=true;
    clearInput();wheels();
    $('heading').textContent=mode==='home'?'遊び方':'一時停止';
    $('guide').hidden=false;
    $('receipt').hidden=true;
    $('back').hidden=mode==='home';
    $('resume').textContent=mode==='home'?'閉じる':'ゲームに戻る';
    $('panel').showModal();
  }
  function resume() {
    if(mode==='finish') return start();
    if(audio&&sound) audio.resume();
    paused=false;
    $('panel').close();
    last=performance.now();
  }
  function finish() {
    mode='finish';
    clearInput();wheels();
    $('pause').hidden=$('controls').hidden=true;
    const total=raceTime();
    const record=total<best;
    if(record) {
      best=total;
      $('best').textContent=timeString(best);
      try {localStorage.setItem(bestKey,String(best));} catch {}
    }
    const line=(a,b)=>'<div><span>'+a+'</span><span>'+b+'</span></div>';
    $('details').innerHTML=goods.map(g=>line(g.wrong?'<em>'+g.name+' → '+actual(g).name+'</em>':g.name+(g.discounted?'　<b>半額</b>':''),'¥'+priceOf(g))).join('')+
      '<p>'+laneNumber(lane)+'　合計 ¥'+goods.reduce((s,g)=>s+priceOf(g),0)+'</p>'+
      line('経過時間',timeString(elapsed))+line('衝突 × '+hits,'＋'+fee+' 秒')+
      (stops?line('急ブレーキ × '+stops,'＋'+stops*brakeCost+' 秒'):'')+
      (mistakes?line('<em>取り違え × '+mistakes+'</em>','<em>＋'+mistakes*mistakeCost+' 秒</em>'):'')+
      line('スピン × '+bonuses,'−'+bonuses*2+' 秒')+
      (dealCount()?line('半額シール × '+dealCount(),'−'+dealCount()*dealSeconds+' 秒'):'')+
      '<strong>'+timeString(total)+'</strong><footer>'+(record?'自己ベスト更新！':'ベスト '+timeString(best))+'</footer>';
    $('back').hidden=false;
    $('guide').hidden=true;
    $('receipt').hidden=false;
    $('resume').textContent='もう一度走る';
    $('panel').showModal();
    [523,659,784,1047].forEach((f,i)=>beep(f,.45,i*.11));
  }
  const laneNumber=l=>(l.i+1)+'番レジ';
  const distance=r=>hypot(max(0,abs(p.x-r.x)-r.w/2),max(0,abs(p.z-r.z)-r.d/2));
  const nearby=()=>goods.filter(g=>!g.taken&&distance(g.rack)<2.65)
    .sort((a,b)=>distance(a.rack)-distance(b.rack))[0];
  const atEnd=(x,z)=>p.z>=z-.35&&hypot(p.x-x,p.z-z)<2.55;
  const onSale=item=>halfPrice.includes(item)&&atEnd(item.rack.x,item.rack.z+3);
  // The rear section holds a similar product. The prompt and pickup use the same boundary.
  const atSimilar=item=>!!item.similar&&p.z<item.rack.z-1.6;
  const selection=item=>atSimilar(item)?item.similar:item;
  const canSample=()=>!p.sampled&&atEnd(tasting.x,tasting.z);
  const closeLane=()=>lanes.find(l=>abs(l.x-p.x)<1.62&&p.z>=7.65&&p.z<13.25);
  function interact() {
    if(mode!=='race'||p.spin>0) return;
    const item=nearby();
    if(item) {
      item.wrong=atSimilar(item);
      item.discounted=onSale(item);
      item.taken=true;
      item.takenAt=elapsed;
      item.fromSide=Math.sign((item.rack.x-p.x)*cos(p.a)+(item.rack.z-p.z)*sin(p.a));
      count++;
      const detail=item.discounted?'半額！  ¥'+priceOf(item)+'   −'+dealSeconds+'秒':count===goods.length?'5品そろった！ レジへ':count+' / 5   カートに追加';
      celebrate('get',actual(item).name+' GET!',detail,item.discounted?yellow:'#56ffd0',item.fromSide);
    } else if(canSample()) {
      p.sampled=true;
      p.boost=boostSeconds;
      beep(440,.32,0,'triangle',1320);beep(1660,.24,.17);
      note('りんごを試食！ '+boostSeconds+'秒間スピードアップ','#74ffbf',1.6);
    } else if(count===goods.length&&closeLane()) {
      lane=closeLane();
      mode='queue';
      p.boost=0;
      lane.left=lane.count?min(lane.left,1.7):0;
      p.v=p.turn=0;
      message=null;
      bursts.length=0;
      controls.hidden=true;
      clearInput();
      size();
      beep(780);
    } else {
      note(count===goods.length?'レジの列に近づこう':'黄色い目印に近づこう');
    }
  }
  function emergencyStop() {
    if(abs(p.v)<.01) return;
    const speed=abs(p.v);
    p.v=p.turn=p.skid=p.spin=p.spinAngle=0;
    p.pivot=null;
    p.stopShock=.34;
    stops++;
    bursts.length=0;
    note('急ブレーキ！  ＋'+brakeCost+'秒','#ffa849',1);
    beep(540+speed*48,.24,0,'sawtooth',94,.08);
    beep(93,.18,.06,'triangle',38,.18);
  }
  function spin() {
    if(mode!=='race'||p.spin>0) return;
    if(bonuses===3) return note('スピンボーナス獲得済み');
    if(p.cool>0) return note('スピン準備中');
    if(p.v<12/3.6) return note('時速12km以上でスピン');
    p.spin=.94;
    p.pivot=null;
    p.direction=p.turn<0?-1:1;
    beep(225,.57,0,'triangle',970);
  }
  function press(code) {
    if(keys.has(code)||paused||mode!=='race') return;
    keys.add(code);
    if(code==='Space') interact();
    if(code==='KeyB') emergencyStop();
    if(code==='KeyF') spin();
    if(code==='KeyQ'||code==='KeyE') beep(590,.19,0,'triangle',95);
  }
  addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey) return;
    if(e.code==='Escape') {
      e.preventDefault();
      if(!e.repeat&&mode!=='finish') paused?resume():mode!=='home'&&openMenu();
      return;
    }
    if(paused||mode==='finish'||mode==='loading') return;
    if(mode==='home') {
      if(e.code==='Enter'&&document.activeElement===document.body) start();
      return;
    }
    const code=bindings[e.code]||e.code;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyB','KeyQ','KeyE','KeyF'].includes(code)) {
      e.preventDefault();
      if(!e.repeat) press(code);
    }
  });
  addEventListener('keyup',e=>keys.delete(bindings[e.code]||e.code));
  function pauseOnLeave() {
    if(!paused&&(mode==='race'||mode==='queue')) openMenu();
  }
  addEventListener('blur',pauseOnLeave);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) pauseOnLeave();
  });

  // Keep each thumb independent, including when two contacts share a button.
  const buttons=Array.from(controls.querySelectorAll('button'));
  function moveFinger(e,button) {
    const finger=fingers.get(e.pointerId);
    if(!finger||finger.button===button) return;
    finger.button=button;
    const active=new Set();
    for(const {button:b,accelerating} of fingers.values()) {
      if(!b) continue;
      active.add(b.dataset.key);
      if(accelerating&&['Space','KeyF'].includes(b.dataset.key)) active.add('ArrowUp');
    }
    for(const b of buttons) {
      const code=b.dataset.key;
      if(active.has(code)) {
        b.classList.add('down');
        press(code);
        if(mode!=='race') return;
      } else if(b.classList.contains('down')) {
        keys.delete(code);
        b.classList.remove('down');
      }
    }
  }
  controls.addEventListener('pointerdown',e=>{
    const b=e.target.closest('button');
    if(!b||paused||mode!=='race') return;
    e.preventDefault();
    controls.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,{group:b.parentElement,accelerating:b.dataset.key==='ArrowUp'});
    moveFinger(e,b);
  });
  controls.addEventListener('pointermove',e=>{
    const finger=fingers.get(e.pointerId);
    if(!finger) return;
    const hit=document.elementFromPoint(e.clientX,e.clientY);
    if(hit===finger.group) return;
    const b=hit?.closest('button');
    moveFinger(e,b?.parentElement===finger.group?b:null);
  });
  function releaseFinger(e) {
    moveFinger(e,null);
    fingers.delete(e.pointerId);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture']) controls.addEventListener(type,releaseFinger);
  controls.addEventListener('contextmenu',e=>e.preventDefault());
  $('start').onclick=start;
  $('pause').onclick=$('how').onclick=openMenu;
  $('resume').onclick=resume;
  $('panel').oncancel=e=>e.preventDefault();
  $('back').onclick=()=>{
    mode='home';paused=false;
    $('panel').close();
    $('home').hidden=false;
    $('controls').hidden=$('pause').hidden=true;
    wheels();
  };
  $('audio').onclick=()=>{
    sound=!sound;
    $('audio').firstElementChild.firstElementChild.setAttribute('href',sound?'#sound':'#mute');
    initAudio();wheels();beep(780);
  };
  if(!document.fullscreenEnabled) $('fullscreen').hidden=true;
  $('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();

  function bump(person,force) {
    if(p.lock>0||force<.9) return;
    const cost=person?5:2;
    p.v*=-.19;
    p.impact=.46;
    p.lock=1.15;
    p.spin=p.spinAngle=0;
    p.pivot=null;
    fee+=cost; hits++;
    beep(143,.29,0,'sawtooth',35);
    note((person?'人と衝突':'接触')+'  ＋'+cost+'秒','#ff8075',1.15);
  }
  function collide() {
    const vx=p.v*sin(p.a), vz=-p.v*cos(p.a);
    function push(dx,dz,r,human=false) {
      const d=hypot(dx,dz);
      if(d>=r||!d) return;
      const nx=dx/d,nz=dz/d;
      const force=-(vx*nx+vz*nz);
      if(human&&(force<=0||p.lock>0)) return;
      p.x+=nx*(r-d);p.z+=nz*(r-d);
      bump(human,force);
      if(force>1&&p.lock>.05) p.v=clamp(p.v,-1.4,1.4);
    }
    for(const n of people) push(p.x-n.px,p.z-n.pz,.74,true);
    for(const l of lanes) {
      for(let j=0;j<l.count;j++) push(p.x-l.x,p.z-l.z+j*.94+l.slide,.73,true);
      push(p.x-l.x-1.98,p.z-l.z,.73,true);
    }
    for(const r of obstacles) {
      const dx=p.x-r.x,dz=p.z-r.z;
      push(dx-clamp(dx,-r.w/2,r.w/2),dz-clamp(dz,-r.d/2,r.d/2),.56);
    }
    const x=clamp(p.x,-11.68,11.68),z=clamp(p.z,-13.89,14.55);
    if(x!==p.x||z!==p.z) {
      bump(false,x!==p.x?abs(vx):abs(vz));
      p.x=x;p.z=z;
    }
  }
  function advance(dt) {
    elapsed+=dt;
    for(const n of people) {
      n.phase=(n.phase+dt*n.s/n.length)%2;
      const u=1-abs(1-n.phase);
      n.px=mix(n.x,n.u,u);n.pz=mix(n.z,n.v,u);
      n.a=Math.atan2(n.u-n.x,n.z-n.v)+(n.phase>=1?PI:0);
    }
    for(const l of lanes) {
      l.slide=max(0,l.slide-dt*1.8);
      if(l===lane&&!l.count) continue;
      l.left-=dt;
      if(l.left<=0) {
        if(l.count) {
          l.count--;l.slide=.94;
          if(l===lane) beep(970);
        } else l.count=1+(l.i+floor(elapsed/5))%3;
        l.left=l===lane?1.7:1.9+l.i*.47;
      }
    }
    p.lock=max(0,p.lock-dt);
    p.impact=max(0,p.impact-dt);
    p.cool=max(0,p.cool-dt);
    p.boost=max(0,p.boost-dt);
    p.stopShock=max(0,p.stopShock-dt);
    if(mode==='queue') {
      p.x=mix(p.x,lane.x,dt*5);
      p.a+=Math.atan2(sin(PI-p.a),cos(PI-p.a))*dt*6;
      const target=lane.z-lane.count*.94-lane.slide-.58;
      p.z+=clamp(target-p.z,-3.5*dt,3.5*dt);
      if(!lane.count&&abs(p.z-target)<.09&&abs(p.x-lane.x)<.06) {
        scan+=dt;
        if(scanned<goods.length&&scan>=(scanned+1)*.45) {
          lastScan=goods[scanned++];
          if(lastScan.wrong) {
            mistakes++;
            beep(255,.17,0,'square',165,.06);
            beep(195,.2,.16,'square',130,.06);
          } else beep(1210,.1);
        }
        if(scan>=goods.length*.45+.6) finish();
      }
      return;
    }
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
    const accel=axis('ArrowUp','ArrowDown'), lock=axis('KeyE','KeyQ');
    const steer=axis('ArrowRight','ArrowLeft');
    p.skid=max(0,p.skid-dt);
    if(keys.has('KeyB')||p.stopShock>.16) return;
    if(!lock||p.spin) p.pivot=null;
    else if(p.pivot?.side!==lock) p.pivot={side:lock,start:p.a,fast:abs(p.v)>=3};
    if(p.spin>0) {
      p.spin=max(0,p.spin-dt);
      p.spinAngle=p.direction*tau*(1-p.spin/.94);
      p.turn=0;
      p.v*=1-dt*.12;
    } else {
      const target=lock?lock*4.35:steer*(2.28-abs(p.v)*.085);
      p.turn=mix(p.turn,target,dt*(lock?22:12));
      const old=p.a;
      p.a+=p.turn*dt;
      if(accel) p.v+=accel*dt*(p.v*accel<0?13:p.boost&&accel>0?11.8:7.7);
      else p.v-=Math.sign(p.v)*min(abs(p.v),dt*5.3);
      if(lock) {
        // Rotate about the pinned rear caster. Residual speed carries the cart into a skid.
        const dc=cos(old)-cos(p.a), ds=sin(old)-sin(p.a);
        p.x+=lock*.26*dc-.37*ds;
        p.z+=lock*.26*ds+.37*dc;
        p.v*=1-4.8*dt;
        p.skid=.42;
        p.brake=lock;
      }
      p.v=clamp(p.v,-3.4,p.boost?11.7:8.7);
    }
    p.x+=sin(p.a)*p.v*dt;p.z-=cos(p.a)*p.v*dt;
    movingTime+=abs(p.v)*dt;
    collide();
    if(p.pivot?.fast&&(p.a-p.pivot.start)*p.pivot.side>=PI*.42) {
      p.pivot.fast=false;
      celebrate('turn','QUICK TURN!',lock<0?'左後輪ロック成功！':'右後輪ロック成功！','#ffda25',lock);
    }
    if(!p.spin&&p.spinAngle) {
      p.spinAngle=0;
      p.cool=2.7;
      bonuses++;
      celebrate('spin','360° SPIN!','ナイススピン！  −2秒','#67edff',p.direction);
    }
  }
  function camera() {
    const speed=abs(p.v)/8.7;
    const spinLift=sin(p.spin/.94*PI);
    const a=p.a-p.turn*.023;
    const jolt=p.stopShock*sin((.34-p.stopShock)*31);
    const eye=1.18+spinLift*.55-jolt*.36;
    const x=p.x-sin(a)*eye,z=p.z+cos(a)*eye;
    // Keep the viewpoint out of shelves when turning in tight spaces.
    let back=eye;
    for(let s=.1;s<=eye;s+=.08) {
      const cx=p.x-sin(a)*s,cz=p.z+cos(a)*s;
      if(abs(cx)>12.02||cz< -14.22||cz>15||obstacles.some(r=>
        abs(cx-r.x)<r.w/2+.14&&abs(cz-r.z)<r.d/2+.14)) {
        back=s-.08; break;
      }
    }
    return {x:p.x-sin(a)*back,z:p.z+cos(a)*back,cartX:x,cartZ:z,
      y:1.55+spinLift*.44+speed*sin(movingTime*4)*.011+p.impact*.09*cos(elapsed*64),
      a,aspect:w/h,lens:portrait?min(1.49,(1.42-speed*.16)*w/h):min(1.49,1.62*w/h+.29)-speed*.19,
      roll:-p.turn*.023+p.impact*.11*sin(elapsed*71),
      pitch:(portrait?-.16:-.223)-spinLift*.106+speed*.028-jolt*.29};
  }
  function project(x,y,z) {
    const dx=x-cam.x,dz=z-cam.z,dy=y-cam.y;
    const X=dx*cos(cam.a)+dz*sin(cam.a);
    const D=dx*sin(cam.a)-dz*cos(cam.a);
    const Y=dy*cos(cam.pitch)-D*sin(cam.pitch);
    const Z=D*cos(cam.pitch)+dy*sin(cam.pitch);
    if(Z<.12) return null;
    const k=h*.5*cam.lens/Z;
    return [w/2+k*(X*cos(cam.roll)+Y*sin(cam.roll)),h/2-k*(Y*cos(cam.roll)-X*sin(cam.roll))];
  }

  function rect(x,y,w,h,color,r=7) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fill();
  }
  function label(text,x,y,size,color='white',align='left',font='Meiryo,sans-serif') {
    ctx.fillStyle=color;
    ctx.font='900 '+size+'px '+font;
    ctx.textAlign=align;
    ctx.textBaseline='middle';
    ctx.fillText(text,x,y);
  }
  const glass='rgba(2,17,47,.87)';
  const mapScale=()=>touch?min(scale,portrait?max(.5,(h*.33-56)/160):h/510):scale;
  function map() {
    ctx.save();
    const s=mapScale();
    ctx.translate(w-(touch?rightInset:12*s),$('pause').getBoundingClientRect().bottom+7*s);
    ctx.scale(s,s);
    ctx.translate(-143,0);
    rect(0,0,143,160,glass,11);
    ctx.translate(71.5,78);
    ctx.scale(5,5);
    for(const r of racks) {
      rect(r.x-1.25,r.z-3,2.5,6,'#73859f',.4);
      if(goods.some(g=>g.rack===r&&!g.taken)) {
        rect(r.x-1.25,r.z-3,2.5,6,yellow,.4);
        label(r.i+1,r.x,r.z+.11,2.2,navy,'center','Arial');
      }
    }
    for(const g of halfPrice) {
      if(g.taken) continue;
      rect(g.rack.x-1.35,g.rack.z+1.5,2.7,2.65,'#dc1426',.45);
      label('半',g.rack.x,g.rack.z+2.99,2.22,'white','center');
    }
    if(!p.sampled) {
      rect(tasting.x-1.35,tasting.z-1.5,2.7,2.65,'#077952',.45);
      label('試',tasting.x,tasting.z,2.22,'white','center');
    }
    for(const l of lanes) {
      rect(l.x-1.88,11,3.76,3.5,count===5?yellow:'#3bd9b7',.4);
      label(l.count,l.x,12.96,2.3,navy,'center','Arial');
    }
    for(const n of people) rect(n.px-.43,n.pz-.43,.86,.86,'#ff6855',.42);
    ctx.translate(p.x,p.z);
    ctx.rotate(p.a);
    ctx.beginPath();
    ctx.moveTo(0,-2.05);ctx.lineTo(1.33,1.25);ctx.lineTo(0,.74);ctx.lineTo(-1.33,1.25);
    ctx.closePath();
    ctx.strokeStyle=navy;ctx.lineWidth=.9;ctx.stroke();
    ctx.fillStyle='#31f2ff';ctx.fill();
    ctx.restore();
  }
  function targets(listBottom) {
    const targets=count===5?lanes:goods.filter(g=>!g.taken).map(g=>g.rack);
    for(const r of targets) {
      const x=r.x,z=r.z;
      const d=hypot(p.x-x,p.z-z);
      const q=project(x, r===racks[0]?1.85:2.49,z);
      if(!q||q[0]<0||q[0]>w||q[1]<0||q[1]>h||d>14) continue;
      const [sx,sy]=q;
      const s=scale*clamp(7/d,.65,1.12);
      const item=goods.find(g=>g.rack===r);
      const name=item?selection(item).name:laneNumber(r)+'  '+r.count+'人待ち';
      const width=max(74,name.length*16+24);
      const margin=width*s/2+6;
      ctx.save();
      const limit=sx<w/2?listBottom:topInset+42+167*mapScale();
      const top=portrait?limit+42*s+4:0;
      ctx.translate(clamp(sx,margin,w-margin),max(top,sy+sin(elapsed*4)*3));
      ctx.scale(s,s);
      ctx.shadowColor='#39250499';ctx.shadowBlur=8;
      rect(-width/2,-42,width,30,yellow);
      ctx.shadowBlur=0;
      label(name,0,-26,16,navy,'center');
      ctx.beginPath();ctx.moveTo(-11,-9);ctx.lineTo(11,-9);ctx.lineTo(0,4);ctx.fillStyle=yellow;ctx.fill();
      ctx.restore();
    }
    function marker(x,y,z,text,color) {
      if(hypot(x-p.x,z-p.z)>9||p.z<z-.35) return;
      const q=project(x,y,z);
      if(!q||q[0]<0||q[0]>w) return;
      ctx.save();
      ctx.translate(clamp(q[0],52*scale,w-52*scale),q[1]);
      ctx.scale(scale,scale);
      ctx.rotate(-.07);
      rect(-48,-14,96,28,'white',6);
      rect(-46,-12,92,24,color,5);
      label(text,0,1,15,'white','center');
      ctx.restore();
    }
    if(!p.sampled) marker(tasting.x,1.31,tasting.z+.15,'試食で加速','#007354');
    for(const item of halfPrice) {
      if(!item.taken) marker(item.rack.x,1.8,item.rack.z+3.2,'半額 −'+dealSeconds+'秒','#d61920');
    }
  }
  function effects() {
    const speed=abs(p.v)/8.7;
    if(speed>.5||p.spin||p.impact) {
      const g=ctx.createRadialGradient(w/2,h/2,h*.24,w/2,h/2,hypot(w,h)*.52);
      g.addColorStop(0,'transparent');
      g.addColorStop(1,p.impact?'#ff1802b0':p.boost?'#00ecae99':'#0b264175');
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      ctx.save();
      ctx.translate(w/2,h*.43);
      ctx.scale(w,h);
      for(let i=0;i<64;i++) {
        const a=i*2.4, r=.4+((i*.712+elapsed*1.4)%1)*.38;
        ctx.fillStyle='rgba(255,255,255,'+max(.02,(speed-.53)*.73)+')';
        ctx.beginPath();
        ctx.moveTo(cos(a)*r,sin(a)*r);
        ctx.lineTo(cos(a-.003)*(r+.15),sin(a-.003)*(r+.15));
        ctx.lineTo(cos(a+.003)*(r+.15),sin(a+.003)*(r+.15));ctx.fill();
      }
      ctx.restore();
    }
    if(p.stopShock>0) {
      const glow=ctx.createRadialGradient(w/2,h/2,h*.22,w/2,h/2,hypot(w,h)*.5);
      glow.addColorStop(0,'transparent');
      glow.addColorStop(1,'rgba(255,120,10,'+p.stopShock*2.3+')');
      ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    }
    if(p.spin||p.skid) {
      ctx.save();
      ctx.translate(w/2,h*.74);
      ctx.scale(min(w*.48,h*.69),h*.24);
      const rotation=p.spin?p.spinAngle:p.brake*(.42-p.skid)*6;
      ctx.globalAlpha=p.spin?.83:p.skid*1.9;
      for(let j=0;j<6;j++) {
        const angle=rotation+j*PI/3;
        ctx.beginPath();
        ctx.arc(0,0,.7+j*.045,angle,angle+.71);
        ctx.strokeStyle=j%2?'#fff':p.spin?'#32efff':'#ffc015';
        ctx.lineWidth=.013;ctx.stroke();
      }
      ctx.restore();
    }
  }
  function showBursts() {
    while(bursts.length&&elapsed-bursts[0].start>1.08) bursts.shift();
    for(const b of bursts) {
      const age=elapsed-b.start, t=min(1,age/.85);
      const pickup=b.kind==='get';
      const color=b.color;
      const s=min(scale,w/425,h/425);
      ctx.save();
      ctx.translate(w/2,h*(pickup?.63:.56));
      ctx.scale(s,s);
      ctx.globalAlpha=(1-t)*.98;
      for(let i=0;i<(pickup?28:46);i++) {
        const a=i*2.39996+b.side*t*.42;
        const distance=18+(1-(1-t)**3)*(80+(i*83)%220);
        ctx.save();
        ctx.translate(cos(a)*distance,sin(a)*distance*.77+115*t*t-79*t);
        ctx.rotate(a+t*3);
        ctx.fillStyle=[color,'#fff7e7','#ffb900','#ff456c'][i%4];
        if(i%3===0) {
          ctx.beginPath();
          for(let j=0;j<8;j++) {
            const r=j%2?3:13;
            ctx.lineTo(cos(j*PI/4)*r,sin(j*PI/4)*r);
          }
          ctx.fill();
        } else ctx.fillRect(-3,-7,6,14);
        ctx.restore();
      }
      ctx.restore();
      if(b!==bursts[bursts.length-1]) continue;
      ctx.save();
      ctx.translate(w/2,h*(portrait?.465:.32)-age*13*s);
      const pop=(1+.22*sin(age*24)*Math.exp(-age*6))*s;
      ctx.scale(pop,pop);
      ctx.rotate(-.06);
      ctx.globalAlpha=clamp((1.08-age)*5,0,1);
      ctx.transform(1,0,-.15,1,0,0);
      for(let i=0;i<6;i++) {
        rect(-159-i%3*16,-22+i*9,319+(i*17)%41,5,i%2?color:'#ed1a36',0);
      }
      ctx.font='1000 '+(pickup?41:52)+'px "Arial Black",Meiryo,sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
      ctx.lineWidth=13;ctx.strokeStyle=navy;ctx.strokeText(b.title,0,3,316);
      ctx.lineWidth=8;ctx.strokeText(b.title,0,-2,316);
      const ink=ctx.createLinearGradient(0,-21,0,19);
      ink.addColorStop(0,'white');ink.addColorStop(.52,'#fff');ink.addColorStop(.53,color);ink.addColorStop(1,color);
      ctx.fillStyle=ink;ctx.fillText(b.title,0,-2,316);
      rect(-120,25,240,30,navy,4);
      label(b.detail,0,41,17,color,'center');
      ctx.restore();
    }
  }
  function brakeFlash() {
    const side=p.brake;
    const landscape=touch&&!portrait;
    const s=landscape?min(scale,w/1280,h/600):min(scale,w/515);
    ctx.save();
    const offset=landscape?min(w*.159,225*s):min(w*.29,300*s);
    ctx.translate(w/2+side*offset,h*(landscape?.54:.665));
    ctx.scale(s,s);
    ctx.globalAlpha=min(1,p.skid*7);
    ctx.rotate(-.07);
    rect(-87,-52,174,103,glass,12);
    label((side<0?'左':'右')+'後輪ロック',0,33,18,yellow,'center');
    ctx.scale(side,1);
    function circle(x,y,r,color) {
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
    }
    circle(-12,0,19,'#9baabb');circle(-12,0,15,'#131c30');circle(-12,0,9,'#f6fcff');
    circle(-12,0,4,'#768091');
    ctx.save();
    ctx.translate(-12,-19);
    ctx.rotate(-.08);
    rect(-23,-15,58,17,'#ff3830',8);
    rect(4,-24,31,18,'#ff3830',5);
    rect(-24,-4,60,6,'#f5f8ff',3);
    for(let i=0;i<3;i++) rect(-6+i*6,-16,3,7,'white',1);
    ctx.restore();
    for(let i=0;i<13;i++) {
      ctx.save();
      ctx.translate(1,7);
      ctx.rotate(sin(i*7)*.35);
      rect(8+(elapsed*150+i*31)%32,0,11+i*1.2,2,i%2?yellow:'#ff6739',1);
      ctx.restore();
    }
    ctx.restore();
  }
  function banner(text,y,color=yellow,bg=glass) {
    const s=min(scale,w/(text.length*24+55));
    ctx.save();
    ctx.translate(w/2,y);ctx.scale(s,s);
    ctx.font='900 22px Meiryo,sans-serif';
    const width=ctx.measureText(text).width+44;
    rect(-width/2,-23,width,46,bg,10);
    label(text,0,2,22,color,'center');
    ctx.restore();
  }
  function hud() {
    ctx.clearRect(0,0,w,h);
    effects();
    const compact=portrait&&h<680;
    const s=touch?min(scale,portrait?min(w/445,h/620):min(.78,h/528)):scale;
    if(mode==='race') targets(topInset+(compact?207:323)*s);
    if(mode==='race') showBursts();
    ctx.save();
    if(touch) ctx.translate(leftInset-14*s,topInset-14*s);
    ctx.scale(s,s);
    rect(14,14,212,66,glass,11);
    rect(14,14,7,66,yellow,4);
    label(timeString(raceTime()),33,48,39,'white','left','Arial');
    rect(14,87,212,compact?134:205,glass,11);
    if(!compact) {
      label('お買い物リスト',26,109,17);
      label(count+' / 5',211,109,18,yellow,'right','Arial');
    }
    goods.forEach((g,i)=>{
      const y=compact?105+i*25:142+i*29, color=g.taken?'#9ceecb':'white';
      rect(26,y-12,26,22,g.taken?'#74ffc8':departments[g.id][2],4);
      label(g.taken?'✓':'0'+(g.id+1),39,y,15,g.taken?navy:'white','center','Arial');
      label(g.taken?actual(g).name:g.name,61,y,16,color);
      if(g.taken) rect(60,y-1,ctx.measureText(actual(g).name).width,2,color,0);
      if(halfPrice.includes(g)&&(!g.taken||g.discounted)) {
        rect(165,y-11,48,21,'#c21727',4);
        label(g.discounted?'−'+dealSeconds+'秒':'半額',189,y,14,'#fff36b','center');
      }
    });
    if(compact) ctx.translate(0,h/s-349);
    rect(14,301,212,36,glass);
    label(p.cool>0&&bonuses<3?'スピン  '+p.cool.toFixed(1)+'秒':'スピン  '+bonuses+'/3',26,321,15);
    label('＋'+penalties()+' 秒',211,321,15,'#ff9585','right');
    ctx.restore();
    map();
    if(mode==='queue'||mode==='finish') {
      banner(laneNumber(lane)+'　'+(lane.count?lane.count+'人待ち':scan>0?'会計中　'+scanned+'/5':'レジへ移動中'),h*.72);
      if(lastScan) banner(lastScan.wrong?'取り違え！ '+actual(lastScan).name+' ＋'+mistakeCost+'秒':actual(lastScan).name+'  ¥'+priceOf(lastScan),h*.54,lastScan.wrong?'#ff9585':'#71ffcb');
      return;
    }
    ctx.save();
    if(touch) {
      ctx.translate(portrait?w-rightInset-55:w/2,portrait?h-26:topInset+17);
      rect(-55,-17,110,34,glass,10);
      label(round(abs(p.v)*3.6)+' km/h',0,1,18,p.boost?'#68ffc8':'white','center','Arial');
      if(p.boost) {
        const y=portrait?-31:31;
        rect(-55,y-11,110,22,'#006d55');
        label('加速 '+p.boost.toFixed(1)+'秒',0,y,14,'white','center');
      }
    } else {
      ctx.translate(w-15*s,h-16*s);
      ctx.scale(s,s);
      if(p.boost) {
        rect(-161,-108,161,32,'#006d55');
        label('試食ブースト '+p.boost.toFixed(1)+'秒',-81,-92,15,'white','center');
      }
      rect(-161,-74,161,74,glass,10);
      label(round(abs(p.v)*3.6),-68,-40,50,'white','right','Arial');
      label('km/h',-60,-31,18,'white','left','Arial');
      for(let i=0;i<14;i++) rect(-149+i*10,-14,8,6,abs(p.v)*1.64>i?(i<11?yellow:'#ff5d35'):'#4c5368',1);
    }
    ctx.restore();
    const item=nearby(), line=closeLane(), sample=!item&&canSample();
    const action=item?(onSale(item)?'半額の':'')+selection(item).name+'を取る':
      sample?'りんごを試食する':count===5&&line?laneNumber(line)+'に並ぶ（'+line.count+'人待ち）':'';
    const verb=sample?'試食':count===5?'並ぶ':'取る';
    if(actionButton.textContent!==verb) actionButton.textContent=verb;
    actionButton.classList.toggle('ready',!!action&&!p.spin);
    const y=touch?h*(portrait?.66:.61):h*.78;
    if(p.skid&&!p.spin&&!action) brakeFlash();
    if(p.spin) banner('手放しスピン！',y);
    else if(action) banner((touch?'': 'SPACE　')+action,y,navy,yellow);
    else if(count===5) banner('レジに向かおう',y);
    if(message&&message.until>elapsed) banner(message.text,touch?h*.5:h*.25,message.color);
    if(!touch) {
      ctx.save();
      ctx.translate(w/2,h-31*s);
      const k=min(s,(w-358*s)/665);
      ctx.scale(k,k);
      rect(-331,-21,662,42,glass);
      label('↑ ↓ ← → 走行　 B 急停止　 Q / E 急旋回　 F スピン　 Space 取る・並ぶ',0,2,16,'white','center');
      ctx.restore();
    }
  }
  function renderScene() {
    cam=camera();
    draw(cam,p,elapsed);
    hud();
  }
  function frame(now) {
    if(mode!=='race'&&mode!=='queue') return;
    if(!paused) {
      let dt=clamp((now-last)/1000,0,.3);
      last=now;
      while(dt>0&&mode!=='finish') {
        const step=min(dt,1/90);
        advance(step);dt-=step;
      }
      renderScene();
      music();
      wheels();
    }
    if(mode!=='finish') requestAnimationFrame(frame);
  }
})();
