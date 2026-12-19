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
  const groceryDepartments = [
    ['青果','FRESH','#249847',4], ['お菓子','SNACKS','#ed3920',0],
    ['カップ麺','NOODLES','#da6721',2], ['飲料','DRINKS','#137baf',3],
    ['乳製品','DAIRY','#1956bb',1], ['お茶・水','TEA','#078873',3],
    ['おやつ','SWEETS','#d53263',0], ['日配品','CHILLED','#594099',1]
  ];
  const racks = [[-3,2],[3,2],[-9,-7],[9,2],[9,-7],[3,-7],[-9,2],[-3,-7]]
    .map(([x,z],i) => ({x,z,w:1.85,d:6,i}));
  // Each display is a finite segment on one face of the rack. The normal points into its aisle.
  const reach=1.1, counterReach=.9, displayWidth=1.2;
  function display(rack,nx,nz,offset,kind) {
    return {
      x:rack.x+nx*rack.w/2, z:rack.z+nz*rack.d/2+offset,
      nx,nz,kind,reach:kind==='sale'||kind==='sample'?counterReach:reach
    };
  }
  const groceryItems = [
    ['りんご',0,158,1,.3],['ポテトチップス',1,128,-1,1.15,{name:'ポテトスティック',price:138,color:'#b6420f'}],
    ['カップ麺',2,178,1,-.7],['牛乳',4,218,-1,.65,{name:'乳飲料',price:198,color:'#2069a1'}],
    ['緑茶',5,98,1,.35,{name:'ほうじ茶',price:108,color:'#8b661c'}],
    ['チョコレート',6,148,-1,.8],['オレンジジュース',3,168,1,-1],['ヨーグルト',7,138,-1,-.6]
  ];
  function createShop(config,items,sales,sampleRack) {
    let variant=0;
    const catalog=items.map(([name,id,price,side,offset,similar,shape],index)=>{
      const rack=racks[id], regular=display(rack,side,0,offset,'regular');
      const spots=[regular];
      if(similar) {
        similar.index=variant++;
        spots.push(display(rack,side,0,-2.27,'similar'),display(rack,0,-1,0,'similar'));
      }
      return {name,id,price,similar,rack,regular,spots,shape,index,color:config.departments[id][2]};
    });
    const halfPrice=sales.map(id=>catalog.find(item=>item.id===id));
    for(const item of halfPrice) item.spots.push(display(item.rack,0,1,0,'sale'));
    const trialItem=catalog.find(item=>item.id===sampleRack);
    return {...config,catalog,halfPrice,trialItem,tasting:display(trialItem.rack,0,1,0,'sample')};
  }
  const mart=createShop({
    departments:groceryDepartments,brand:'▶  RUSH MART',primary:'#eb1420',accent:'#ffb303',
    checkout:'#00867b',trial:'試食',action:'りんごを試食'
  },groceryItems,[2,4],0);
  const drug=createShop({
    brand:'✚  RUSH DRUG',primary:'#008c91',accent:'#f04e91',checkout:'#007981',
    trial:'試す',action:'化粧水を試す',
    departments:[
      ['ヘアケア','HAIR CARE','#ab387e',0],['オーラル','DENTAL','#1971b5',1],
      ['スキンケア','SKIN CARE','#c8446b',2],['洗濯','LAUNDRY','#08768a',3],
      ['衛生用品','HYGIENE','#0963ab',4],['紙製品','PAPER','#9767ad',5],
      ['ハンドケア','HAND CARE','#088769',6],['救急用品','FIRST AID','#c53b4e',7]
    ]
  },[
    ['シャンプー',0,798,-1,1.6,{name:'リンス',price:748,color:'#963795'},'pump'],
    ['歯ブラシ',1,248,-1,-.35,{name:'歯間ブラシ',price:358,color:'#2052a5'},'brush'],
    ['化粧水',2,980,-1,.75,{name:'乳液',price:1080,color:'#b85e70'},'bottle'],
    ['洗濯洗剤',3,498,-1,1.5,{name:'柔軟剤',price:548,color:'#167c79'},'jug'],
    ['マスク',4,598,1,-1.1,null,'box'],['ティッシュ',5,328,-1,1.6,null,'box'],
    ['ハンドソープ',6,378,1,-.7,null,'pump'],['絆創膏',7,298,1,-1.35,null,'box']
  ],[4,7],2);
  const hardware=createShop({
    brand:'◆  RUSH DIY',primary:'#ed6111',accent:'#1c354d',checkout:'#27435b',
    trial:'試打',action:'ハンマーを試し打ち',
    departments:[
      ['園芸','GARDEN','#3c7f36',0],['工具','TOOLS','#d35412',1],
      ['塗料','PAINT','#18629f',2],['作業用品','WORKWEAR','#9e562d',3],
      ['収納','STORAGE','#476482',4],['電池・電球','POWER','#c94520',5],
      ['清掃用品','CLEANING','#008384',6],['補修用品','REPAIR','#97502e',7]
    ]
  },[
    ['鉢植え',0,698,1,-1.4,null,'plant'],['ハンマー',1,1280,1,1.5,{name:'ゴムハンマー',price:980,color:'#524c47'},'hammer'],
    ['ペンキ',2,1580,1,1.4,null,'paint'],['軍手',3,198,1,-.52,{name:'ゴム手袋',price:398,color:'#b55126'},'gloves'],
    ['収納ボックス',4,798,-1,-1.4,null,'bin'],['単3電池',5,498,1,1.45,{name:'単4電池',price:458,color:'#cf671b'},'cells'],
    ['デッキブラシ',6,980,-1,1.6,null,'broom'],['布テープ',7,398,-1,.36,{name:'紙テープ',price:198,color:'#c78636'},'tape']
  ],[2,6],1);
  const stages=[
    {name:'朝の開店',items:5,shoppers:8,shop:mart},
    {name:'お昼どき',items:6,shoppers:11,shop:mart},
    {name:'夕方の買い出し',items:7,shoppers:14,shop:mart},
    {name:'タイムセール',items:8,shoppers:18,shop:mart},
    {name:'ドラッグストア',items:8,shoppers:20,shop:drug},
    {name:'ホームセンター',items:8,shoppers:22,shop:hardware}
  ];
  let stage=0,goods,people,shop,catalog,departments,halfPrice,tasting;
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
  const cartLead=1.01, turnSeconds=1.9;
  // Fixed routes keep the same traffic on every attempt. Leave space for U-turns.
  const cartRoutes=new Set([0,2,7,9,12,14,18,20]);
  const routes = [
    [-11,7.1,11,7.1,1.05], [11,-2.5,-11,-2.5,1.1],
    [6,5,6,-12,1.25], [-6,-12,-6,5,1.06], [-10,-12,11,-12,.95],
    [11.3,4,11.3,-11,.85], [-11.3,-9,-11.3,5,1.12], [-.94,-11,-.94,-1,.9],
    [10.9,6.18,-11,6.18,1.16], [-5.24,5,-5.24,-11.8,.88], [5.05,-12,5.05,5,.92],
    [-11,-3.19,11,-3.19,1.18], [10.9,-13,-11,-13,1.26], [.98,5,.98,-11,.85],
    [-6.94,5,-6.94,-12,1.05], [6.96,-11,6.96,5,1.22], [-11,7.94,11,7.94,1.26], [11,-1.79,-11,-1.79,.99],
    [-11.15,5,-11.15,-12,1.35], [11.2,-12,11.2,5,1.18],
    [0,-12,0,5,1.32], [-10.9,-11.12,11,-11.12,1.22]
  ].map(([x,z,u,v,s],i) => {
    const cart=cartRoutes.has(i), travel=hypot(u-x,v-z)/s;
    return {x,z,u,v,s,i,cart,heading:Math.atan2(u-x,z-v),travel,period:travel+(cart?turnSeconds:0)};
  });

  // Eight 416px shelf fronts and a separate set of labels for the 3D products.
  const aisleUV=i=>[i%3*416+2,floor(i/3)*416+2,412,412];
  const packUV=({index},similar)=>[1250+index%4*200,1410+(similar?2:floor(index/4))*132,194,126];
  function stockShelves(c,fill,print) {
    const diy=shop===hardware;
    for(const item of catalog) {
      const [x,y]=aisleUV(item.id);
      const {shape,color,name,price}=item;
      const variants=[color,diy?'#324962':'#3396b1',diy?'#d74f18':'#b76c9a',diy?'#c69246':'#239882'];
      fill(x-2,y-2,416,416,diy?'#243344':'#d3dfe9');
      for(let row=0;row<5;row++) {
        const top=y+row*82, columns=['box','bin','paint'].includes(shape)?6:10;
        const step=410/columns;
        const shade=c.createLinearGradient(0,top,0,top+71);
        shade.addColorStop(0,'#10192a88');shade.addColorStop(1,'#ffffff33');
        fill(x,top,412,73,shade);
        for(let j=0;j<columns;j++) {
          const cx=x+1+step*(j+.5),w=step*.87;
          const ink=variants[(floor(j/3)+row)%4];
          const paper=diy?'#f5e6c5':'#f7ffff';
          const bottle=['pump','bottle','jug'].includes(shape);
          const h=(bottle?47:shape==='bin'?42:61)-((row*3+floor(j/3))%4)*2;
          const bottom=top+70;
          if(shape==='plant') {
            fill(cx-14,bottom-23,28,23,'#b56034');
            fill(cx-16,bottom-25,32,5,'#efac6e');
            for(let leaf=-1;leaf<=1;leaf++) {
              c.fillStyle=['#48982b','#9ac945','#297238'][leaf+1];
              c.beginPath();c.ellipse(cx+leaf*10,bottom-38,7,17,leaf*.59,0,tau);c.fill();
            }
            continue;
          }
          if(bottle) {
            fill(cx-6,bottom-h-12,12,14,ink);
            if(shape==='pump') fill(cx-12,bottom-h-15,20,5,ink);
          }
          fill(cx-w/2,bottom-h,w,h,paper);
          fill(cx-w/2,bottom-h,w,7,ink);
          if(shape==='hammer'||shape==='broom'||shape==='brush') {
            fill(cx-w/2,bottom-h,w,h,ink);
            fill(cx-w*.4,bottom-h+11,w*.8,h-13,diy?'#bfc8c7':'#f1fafa');
            print(diy?'PRO':'DENTAL',cx,bottom-h+9,8,w-4);
            const len=h-20;
            fill(cx-3,bottom-len,6,len-3,diy?'#c07a34':ink);
            if(shape==='brush') {
              fill(cx-3,bottom-len-5,9,13,ink);
              fill(cx+2,bottom-len-4,5,11,'#45b7b4');
            } else {
              fill(cx-11,bottom-len-6,22,10,'#263848');
              fill(cx-12,bottom-len-7,5,12,'#17232f');
              fill(cx-4,bottom-19,8,15,'#293949');
            }
          } else {
            fill(cx-w/2,bottom-h*.77,w,h*.49,ink);
            print(name,cx,bottom-h*.45,14,w-3);
            print(diy?'PRO':'CARE',cx,bottom-4,8,w-5,ink,'Arial');
          }
          const gloss=c.createLinearGradient(cx-w/2,0,cx+w/2,0);
          gloss.addColorStop(0,'#031b3644');gloss.addColorStop(.25,'#ffffff50');
          gloss.addColorStop(.62,'#ffffff00');gloss.addColorStop(1,'#03112266');
          fill(cx-w/2,bottom-h,w,h,gloss);
        }
        fill(x,top+71,412,11,diy?'#e4661a':'#ecf9ff');
        for(let j=0;j<5;j++) {
          fill(x+j*82+24,top+71,36,11,j%2?'#fff6a5':'#fffdfa');
          print('¥'+price,x+j*82+42,top+80,10,33,'#9a1f15','Arial');
        }
      }
      for(const sku of [item,item.similar]) {
        if(!sku) continue;
        const [u,v]=packUV(sku,sku!==item);
        fill(u,v,194,126,sku.color);
        fill(u,v+31,194,64,diy?'#ffde75':'#ffffff');
        print(shop.brand,u+97,v+24,22,180);
        print(sku.name,u+97,v+78,44,186,diy?'#152f42':sku.color);
        print(departments[item.id][1],u+97,v+117,20,180);
      }
    }
  }

  // One atlas keeps the store in a single draw call.
  function makeAtlas() {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = 2048;
    const c = sheet.getContext('2d');
    if(shop===mart) c.drawImage($('atlas'),0,0,1254,1254);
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
      fill(x+6,1266,392,198,shop.checkout);
      print('レジ',x+105,1368,83,179);
      print('CHECKOUT',x+107,1420,29,177);
      print(i+1,x+296,1430,186,175,'white','Arial');
    }
    fill(0,1480,480,560,'#df101c');
    fill(12,1492,456,536,'#ffdf1f');
    print('本日の',240,1617,110,410,'#23192b');
    print('特売',240,1822,219,455,'#d3100e');
    print('大奉仕！',240,1972,116,440,'#d3100e');
    fill(490,1480,720,200,shop.primary);
    print(shop===drug?'美容と健康':shop===hardware?'資材・工具館':'いらっしゃいませ',850,1620,96,676);
    fill(490,1690,720,150,shop.primary);
    print(shop.brand,850,1803,104,664,'white','Arial Black');
    if(shop===mart) groceryLabels(fill,print);
    else {
      stockShelves(c,fill,print);
      fill(0,1480,480,560,shop.primary);
      fill(12,1492,456,536,'#fffef5');
      print(shop===drug?'会員限定':'プロ仕様',240,1620,114,410,shop.primary);
      print(shop===drug?'5倍':'DIY',240,1827,218,439,shop.accent);
      print(shop===drug?'ポイント':'応援祭',240,1970,114,426,shop.primary);
    }
    fill(...bargainUV,'#ffde17');
    print('毎日がお買得！',1430,1987,116,322,'#cb171b');
    fill(...halfUV,'#d60011');
    fill(1619,1829,192,202,'#fff017');
    print('表示価格より',1715,1882,38,179,'#d60011');
    print('半額',1715,2010,124,182,'#d60011');
    fill(...sampleUV,'#08735b');
    print(shop===drug?'お試し':shop.trial,1935,1956,114,196);
    print('どうぞ！',1935,2021,51,180,'#fff682');
    return sheet;
  }
  function groceryLabels(fill,print) {
    fill(490,1850,720,190,'#fcfaf3');
    print('青森県産  りんご',850,1916,60,670,'#151212');
    print('1個   158 円',850,2022,110,655,'#dc1d26');
    const labels = [['牛乳','#1553af'],['緑茶','#0a7525'],['ポテトチップス','#c9320b'],['ヌードル','#c81d12']];
    labels.forEach(([name,color],i) => {
      const x=1250+i*200;
      const other=catalog.find(g=>g.name===name)?.similar;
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
    // The final three product labels share the remaining space under the noodle label.
    ['CHOCO','オレンジ','ヨーグルト'].forEach((name,j)=>{
      const y=1608+j*65, color=['#662832','#ed7506','#165ea0'][j];
      fill(1850,y,194,62,color);
      print(name,1947,y+46,43,178);
    });
  }

  function renderer(gl) {
    const program = gl.createProgram();
    function shader(type,source) {
      const s = gl.createShader(type);
      gl.shaderSource(s,source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);
      gl.deleteShader(s);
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
          rgb=rgb*tint-line*.11;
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
    const texture=gl.createTexture(), buffers=[];
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,makeAtlas());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);

    let data=[];
    function mesh(build) {
      build();
      const buffer=gl.createBuffer(), count=data.length/8;
      buffers.push(buffer);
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
    const shelfUV=i=>shop===mart?[i%2*627+2,floor(i/2)*627+2,623,623]:aisleUV(i);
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
          const yy=.17+height*(shop===mart?[0,.15,.32,.525,.74][j]:j/5);
          const edge=shop===hardware?shop.primary:white;
          box(x+side*(width/2-.02),yy,z,.055,.023,length,edge);
          box(x,yy,z+side*(length/2-.02),width,.023,.055,edge);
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

    function garden(x,z) {
      box(x,.41,z,1.82,.82,6,'#614635');
      for(const s of [-1,1]) {
        for(let j=0;j<2;j++) {
          const base=.84+j*.31, xx=x+s*(.69-j*.46);
          box(xx,base-.055,z,.46,.11,6,'#b28151');
          box(xx,base-.128,z,.44,.04,6,shop.primary);
          for(let k=0;k<14;k++) {
            const zz=z+(k-6.5)*.42;
            box(xx,base+.11,zz,.25,.22,.25,k%3?'#ad532c':'#e3b98c');
            box(xx,base+.21,zz,.29,.056,.29,'#d88754');
            box(xx,base+.24,zz,.25,.015,.25,'#513c28');
            for(let m=0;m<5;m++) {
              const a=m*tau/5+k;
              const px=xx+.104*sin(a),pz=zz+.104*cos(a);
              const y=base+.31+.08*sin(a+zz)+j*.1;
              oval(px,y,pz,.112,.132,.093,['#417529','#8db43b','#579729'][m%3],5,3);
              if(k%3!==1&&m<3) oval(px,y+.127,pz,.066,.055,.07,k%3?'#ffcf21':'#f55154',5,3);
            }
          }
        }
      }
    }
    const store = mesh(()=>{
      const diy=shop===hardware;
      box(0,5.15,0,28,.24,32,diy?'#465364':'#e0e4eb',1.32);
      for(let i=-14;i<=14;i+=2) {
        if(diy) box(0,4.81,i+.8,27,.32,.15,shop.accent);
        box(i,5,0,.034,.04,31,steel);
        box(0,5,i,27,.04,.033,steel);
        for(let x=-12;x<=12;x+=3) {
          box(x,4.92,i,.43,.13,1.85,'#c9d3d9');
          box(x,4.84,i,.36,.06,1.78,white,1.9);
        }
      }
      for(const s of [-1,1]) {
        box(13.15*s,2.5,0,.3,5,31,shop===mart?'#ffedce':diy?'#a7b2be':'#e0faff');
        box(0,2.5,15.5*s,27,5,.24,shop===mart?'#fff7de':diy?'#bac6cc':'#f0fcff');
        for(const [y,h,c] of [[3.1,.25,shop.primary],[2.85,.12,shop.accent]]) {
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
        box(x,1.2,15.16,2,.12,.1,shop.primary);
      }
      for(const {x,z,i} of racks) {
        if(shop===mart&&i===0) produce(x,z);
        else if(diy&&i===0) garden(x,z);
        else shelf(x,z,departments[i][3],1.85,6,diy?2.05:shop===drug?1.64:1.8);
        if(diy&&i!==0) {
          // High steel racks carry timber and reserve cartons above eye level.
          for(const side of [-1,1]) {
            for(const dz of [-2.94,0,2.94]) box(x+side*.89,1.36,z+dz,.08,2.72,.09,shop.accent);
            box(x+side*.9,2.32,z,.08,.12,6,shop.primary);
          }
          for(let j=0;j<6;j++) {
            if(i%3===1) box(x-.68+j*.27,2.5,z,.25,.22,5.88,j%2?'#c58d4b':'#edbe81');
            else {
              box(x,2.55,z+j-2.5,1.75,.37,.94,'#bf905d');
              box(x,2.55,z+j-2.5,1.77,.38,.075,'#fae0a5');
            }
          }
        } else if(shop===drug) {
          for(const side of [-1,1]) {
            box(x,2.16,z+side*2.88,.64,.62,.16,shop.primary);
            box(x,2.16,z+side*2.97,.44,.14,.06,white);
            box(x,2.16,z+side*2.97,.14,.44,.06,white);
          }
        }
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
      if(shop===mart) oval(stand.x+.12,1.056,stand.z+.08,.54,.03,.17,white);
      for(const {x,z,i} of lanes) {
        box(x+1.12,.47,z,1,.94,3.08,'#dddfe1');
        box(x+1.12,.56,z,1.01,.29,3.1,shop.checkout);
        box(x+1.12,.96,z,1.05,.09,3.15,dark);
        box(x+1.12,1.02,z,.86,.04,3,'#909897');
        box(x+1.24,1.26,z,.16,.48,.16,dark);
        box(x+1.08,1.55,z,.64,.44,.18,dark);
        panel(x+1.08,1.55,z-.1,.6,.38,PI,[490,1690,720,150]);
        box(x+.57,2.3,z+1,.063,2.7,.063,steel);
        for(const s of [-1,1]) panel(x+.57,3.16,z+1+.05*s,1.46,.77,s===1?0:PI,[i*410,1260,404,210]);
        for(const q of [-1,1]) box(x+q*.55,.005,10,.044,.01,3.55,shop.checkout);
      }
    });
    const tile=shop===drug?'#e0ffff':shop===hardware?'#b9b6af':white;
    const ground=mesh(()=>quad([-14,0,-16],[14,0,-16],[14,0,16],[-14,0,16],tile,1,[-6144,0,0,0]));
    const shade=mesh(()=>quad([-.65,.01,-.6],[.65,.01,-.6],[.65,.01,.6],[-.65,.01,.6],navy,1,[-5120,-1024,2048,2048]));
    const skin='#f3bd94';
    const shirts=['#ef7a56','#71b0dd','#ffd457','#426383','#ca82a1','#168773'];
    function body(col,i,pushing) {
      return mesh(()=>buildBody(col,i,pushing));
    }
    function buildBody(col,i,pushing) {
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
        const elbow=pushing?[s*.274,1.074,-.15]:[s*.285,1.04,-.044];
        const hand=pushing?[s*.246,1.047,.564-cartLead]:[s*.305,.87,-.23];
        rod([s*.204,1.34,0],elbow,.077,col);
        rod(elbow,hand,.052,skin);
        oval(...hand,.057,.075,.054,skin);
      }
      oval(0,1.571,-.153,.023,.028,.021,skin,6,4);
      if(i===5) {
        box(0,1.21,-.16,.34,.44,.035,white);
        box(0,1.82,0,.33,.08,.33,col);
        panel(0,1.26,-.179,.31,.072,0,[490,1690,720,150]);
      } else if(!pushing) {
        box(.34,.626,-.22,.29,.224,.42,'#c7323a');
        box(.34,.73,-.22,.32,.033,.446,red);
        for(const s of [-1,1]) rod([.34,.73,-.22+s*.2],[.3,.87,-.22],.012,dark);
      }
    }
    const bodies=shirts.map((col,i)=>body(col,i,false));
    const pushers=shirts.slice(0,5).map((col,i)=>body(col,i,true));
    const leg=mesh(()=>{
      rod([0,.88,0],[0,.13,0],.096,'#293751');
      oval(0,.12,-.032,.1,.09,.155,'#372f36',8,4);
      box(0,.056,-.036,.18,.05,.279,white);
    });
    function person(x,z,a,i,step=0,pushing=false) {
      shade(x,0,z);
      if(pushing) pushers[i](x,0,z,a);
      else bodies[i](x,abs(step)*.12,z,a);
      for(const s of [-1,1]) leg(x+s*(.106*cos(a)-step*sin(a)),0,z+s*(.106*sin(a)+step*cos(a)),a);
    }

    function buildCart(simple) {
      const stride=simple?2:1;
      const chrome=(p,q,r=.008)=>rod(p,q,simple?max(r,.011):r,steel,simple?4:8,true);
      for(const s of [-1,1]) {
        for(let j=0;j<=6;j+=stride) {
          const y=.55+j*.072;
          chrome([s*(.286+j*.006),y,.4],[s*(.236+j*.006),y,-.42],j===6?.016:.006);
          chrome([-(.261+j*.006),y,s*.41],[.261+j*.006,y,s*.41],j===6?.016:.006);
        }
        for(let i=0;i<=16;i+=stride) {
          const z=.4-i*.05,x=.29-i*.003;
          chrome([x*s,.55,z],[(x+.034)*s,.992,z],.005);
        }
        for(let i=-5;i<=5;i+=stride) {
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
      for(let i=-6;i<=6;i+=stride) chrome([i*.038,.55,-.41],[i*.045,.55,.41],.006);
      rod([-.38,1.03,.564],[.38,1.03,.564],.037,'#ff2531',24);
      rod([-.37,1.062,.582],[.37,1.062,.582],.003,'#ff8177');
      for(const s of [-1,1]) oval(s*.38,1.03,.564,.026,.038,.038,dark);
      panel(0,1.031,.602,.251,.052,0,[490,1690,720,150]);
    }
    const cart=mesh(()=>buildCart(false));
    const shopperCart=mesh(()=>buildCart(true));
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
    function specialtyItem(item,similar) {
      const sku=similar?item.similar:item;
      const {color}=sku, shape=item.shape;
      const pack=(w,h,d,base,body)=>{
        box(0,base+h/2,0,w,h,d,body);
        for(const s of [-1,1]) panel(0,base+h/2,s*(d/2+.001),w,min(h,w*.86),s===1?0:PI,packUV(sku,similar));
      };
      if(shape==='plant') {
        pack(.153,.117,.127,0,'#ab5326');
        box(0,.12,0,.169,.025,.148,'#df8a53');
        for(let j=0;j<7;j++) {
          const x=.069*sin(j*2.4), z=.06*cos(j*2.4), y=.18+.013*j;
          rod([0,.12,0],[x,y,z],.005,'#51812e',4);
          oval(x,y,z,.048,.055,.035,j%2?'#548828':'#9bbb27',6,4);
        }
      } else if(shape==='hammer'||shape==='broom') {
        const hammer=shape==='hammer';
        box(0,.165,0,.034,.33,.036,'#be863e');
        box(0,.065,0,.048,.13,.05,dark);
        pack(.18,.085,.076,.29,similar?dark:steel);
        if(hammer) {
          for(const s of [-1,1]) box(s*.086,.333,0,.038,.096,.095,similar?dark:steel);
        } else {
          for(let j=-4;j<=4;j++) box(j*.021,.40,0,.017,.058,.064,'#73a866');
        }
      } else if(shape==='cells'||shape==='brush'||shape==='gloves') {
        const cells=shape==='cells', gloves=shape==='gloves';
        pack(gloves?.16:.124,cells?.2:.285,.035,0,color);
        for(const s of [-1,1]) {
          if(cells) {
            for(const x of [-.03,0,.03]) {
              box(x,.05,s*.032,.025,.085,.025,dark);
              box(x,.08,s*.032,.026,.024,.026,'#ffcb42');
            }
          } else if(gloves) {
            box(0,.056,s*.038,.118,.099,.044,white);
            for(let j=-2;j<=2;j++) box(j*.024,.119,s*.036,.02,.051-.005*abs(j),.024,white);
          } else {
            box(0,.105,s*.026,.017,.21,.018,white);
            box(.008,.229,s*.026,.034,.05,.019,white);
          }
        }
      } else if(['pump','bottle','jug'].includes(shape)) {
        pack(.125,.22,.115,0,white);
        oval(0,.216,0,.063,.035,.057,white,8,4);
        box(0,.26,0,.052,.057,.055,color);
        if(shape==='pump') box(.022,.297,0,.095,.018,.025,color);
        if(shape==='jug') box(.076,.15,0,.042,.124,.045,color);
      } else if(shape==='paint'||shape==='tape') {
        const h=shape==='paint'?.201:.078;
        rod([0,.003,0],[0,h,0],.089,color,16);
        oval(0,h,0,.092,.012,.092,shape==='paint'?steel:'#f1ce8a',16,4);
        if(shape==='tape') oval(0,h+.009,0,.046,.006,.046,dark);
        for(const s of [-1,1]) panel(0,h*.5,s*.09,.126,.075,s===1?0:PI,packUV(sku,similar));
      } else {
        pack(.188,.136,.127,0,white);
        box(0,.14,0,.198,.02,.135,color);
      }
    }
    const packageMesh=(item,similar=false)=>mesh(()=>{
      const {id}=item;
      if(item.shape) return specialtyItem(item,similar);
      if(!id) {
        oval(0,.094,0,.103,.1,.103,red,16,12);
        rod([0,.185,0],[.014,.234,0],.009,'#6c3314');
        oval(-.03,.204,0,.05,.014,.027,'#68b336');
        return;
      }
      const n={1:2,2:3,4:0,5:1,6:4,3:5,7:6}[id];
      const h=[.34,.305,.29,.18,.21,.31,.15][n],w=[.139,.117,.207,.163,.18,.125,.165][n];
      const uv=n<4?[1250+n*200,similar?1608:1410,194,194]:[1850,1608+(n-4)*65,194,62];
      const depth=n===4?.048:.127;
      box(0,h/2,0,w,h,depth,['#cee8ff','#479c39','#f3b329','#fff5e0','#8b3941','#ff921d','#f7fbff'][n]);
      for(const s of [-1,1]) panel(0,h/2,s*(depth/2+.001),w,n<4?h:h*.46,s===1?0:PI,uv);
      if(n===1) oval(0,h,0,.04,.06,.04,'#237542');
      if(n===0) box(0,h+.018,0,w,.042,.022,white);
      if(n===5) box(0,h+.022,0,.063,.045,.063,'#379434');
      if(n===6) box(0,h,0,w+.02,.017,depth+.02,'#387dcc');
    });
    // Build meshes for every stage once, even if the first race needs only five.
    const packages=catalog.map(item=>packageMesh(item));
    const lookalikes=catalog.map(item=>item.similar&&packageMesh(item,true));
    const displays=mesh(()=>{
      for(const {rack:{x,z},regular,similar} of catalog) {
        if(!similar) continue;
        box(x,1.12,z-3.1,1.65,.08,.3,white);
        box(x,1.06,z-3.24,1.65,.07,.025,similar.color);
        box(x+regular.nx*1.02,1.12,z-2.27,.25,.08,1.34,white);
      }
    });
    const rail=mesh(()=>{
      box(0,0,.09,displayWidth,.05,.2,dark);
      box(0,-.008,.197,displayWidth,.08,.022,yellow,1.22);
    });
    const floorMark=mesh(()=>{
      box(0,.014,reach,displayWidth,.012,.067,yellow,1.6);
      for(const s of [-1,1]) box(s*displayWidth/2,.014,reach/2,.06,.012,reach,yellow,1.6);
    });
    function drawScene(cam,p,t) {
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
      goods.forEach(({regular,spots,taken},i)=>{
        if(taken) return;
        const {x,z,nx}=regular, angle=-nx*PI/2;
        floorMark(x,0,z,angle);
        const fruit=shop===mart&&i===0;
        const base=fruit?.79:shop===hardware&&i===0?.81:1.11;
        rail(x,base,z,angle);
        if(!fruit) {
          for(let j=-2;j<=2;j++) packages[i](x+nx*.1,base+.025,z+j*.235,angle);
        }
        if(!lookalikes[i]) return;
        const [,side,end]=spots;
        for(let j=-2;j<=2;j++) {
          lookalikes[i](end.x+j*.28,1.16,end.z-.13,PI);
          lookalikes[i](side.x+nx*.095,1.16,side.z+j*.25,angle);
        }
      });
      if(!p.sampled) {
        if(shop===mart) slices(tasting.x,0,tasting.z);
        else {
          for(let j=-1;j<=1;j++) packages[shop.trialItem.index](tasting.x+j*.32,1.04,tasting.z+.1);
        }
      }
      for(const item of halfPrice) {
        if(item.taken) continue;
        const {x,z}=item.rack;
        for(let j=-2;j<=2;j++) {
          packages[item.index](x+j*.26,1.205,z+3.13);
          sticker(x+j*.26,1.31,z+(shop===hardware?3.16:3.13));
        }
      }
      gl.enable(gl.BLEND);
      for(const n of people) {
        person(n.px,n.pz,n.a,n.i%5,.117*sin(t*n.s*6+n.i),n.cart);
        if(!n.cart) continue;
        const {cartX:x,cartZ:z,a}=n;
        shade(x,0,z);
        shopperCart(x,0,z,a);
        for(let j=0;j<3;j++) {
          const dx=j===1?.12:-.09, dz=(j-1)*.24;
          packages[(n.i+j)%packages.length](x+dx*cos(a)-dz*sin(a),.56,z+dx*sin(a)+dz*cos(a),a+j*.53);
        }
      }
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
        const dx=[-.12,.12,-.13,.12,-.045,0,.14,-.16][i];
        const dz=[-.263,-.269,-.038,-.048,.128,.296,.168,.297][i];
        const hop=max(0,1-(t-item.takenAt)*2.35);
        const lateral=dx+item.fromSide*hop*hop*.85;
        const depth=dz-hop*.44;
        const px=x+lateral*cos(a)-depth*sin(a),pz=z+lateral*sin(a)+depth*cos(a);
        const py=.56+hop*.63+.37*sin(PI*hop),angle=a+.24*sin(i)+hop*tau;
        const drawItem=item.wrong?lookalikes[i]:packages[i];
        drawItem(px,py,pz,angle);
        if(item.discounted) {
          const shift=shop===hardware?.03:0;
          sticker(px-shift*sin(angle),py+.105,pz+shift*cos(angle),angle);
        }
      });
    }
    drawScene.shop=shop;
    drawScene.dispose=()=>{
      buffers.forEach(buffer=>gl.deleteBuffer(buffer));
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    };
    return drawScene;
  }

  const canvas=$('world'), overlay=$('fx'), ctx=overlay.getContext('2d');
  const controls=$('controls'), actionButton=controls.querySelector('[data-key="Space"]');
  const fingers=new Map();
  const keys=new Set(), bindings={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'};
  let touch=false,portrait=false,leftInset=0,rightInset=0,topInset=0;
  let draw, mode='home', paused=false, p, elapsed, fee, bonuses, hits, count, message, lane, scan;
  let stops, mistakes, scanned, lastScan;
  const bursts=[];
  let w,h,scale,cam,last,movingTime=0,audio,sound=true,noise,volume;
  // The original course keeps its previous best time.
  const bestKey=i=>i===0?'supermarket-rush-best-v1':'supermarket-rush-stage-'+(i+1)+'-best-v1';
  const bests=stages.map((_,i)=>{
    try {
      const value=localStorage.getItem(bestKey(i));
      if(value!==null&&Number.isFinite(+value)&&+value>=0) return +value;
    } catch {}
    return Infinity;
  });
  const unlocked=i=>i===0||Number.isFinite(bests[i-1]);
  const description=i=>stages[i].items+'品・買い物客'+stages[i].shoppers+'人';
  function timeString(t) {
    if(!isFinite(t)) return '--:--.--';
    const cs=floor(max(0,t)*100+.00001);
    const pad=n=>String(n).padStart(2,'0');
    return pad(floor(cs/6000))+':'+pad(floor(cs/100)%60)+'.'+pad(cs%100);
  }
  function selectStage(i) {
    if(!stages[i]||!unlocked(i)) return;
    stage=i;
    const level=stages[i];
    shop=level.shop;
    ({catalog,departments,halfPrice,tasting}=shop);
    goods=catalog.slice(0,level.items);
    people=routes.slice(0,level.shoppers);
    $('stageLabel').textContent=shop===mart?'ステージ '+(i+1)+' / '+stages.length:(i+1)+'　'+level.name;
    $('discountItems').textContent=halfPrice.map(g=>g.name).join('や');
    $('trialGuide').textContent='マップの「試」の台に0.9m以内まで寄って'+shop.action+'と、1回だけ5秒間、加速と最高速度がアップ！';
    $('best').textContent=timeString(bests[i]);
    $('stageInfo').textContent='STAGE '+(i+1)+'　'+level.name+'　'+description(i);
  }
  function showStages() {
    if(mode!=='home') return;
    $('stageList').replaceChildren();
    stages.forEach(({name},i)=>{
      const button=document.createElement('button');
      button.disabled=!unlocked(i);
      button.setAttribute('aria-pressed',String(stage===i));
      if(stages[i].shop!==mart) button.className=stages[i].shop===drug?'drug':'hardware';
      button.innerHTML='<b>0'+(i+1)+'</b><span>'+name+'<small>'+description(i)+'</small></span>'+
        '<strong>'+(button.disabled?'未解放':Number.isFinite(bests[i])?timeString(bests[i]):'未クリア')+'</strong>';
      button.onclick=()=>{
        selectStage(i);
        $('stagePanel').close();
        $('start').focus();
      };
      $('stageList').append(button);
    });
    $('stagePanel').showModal();
    $('stageList').children[stage].focus();
  }
  $('stageSelect').onclick=showStages;
  $('closeStages').onclick=()=>$('stagePanel').close();
  const firstUncleared=bests.findIndex(t=>!Number.isFinite(t));
  selectStage(firstUncleared<0?stages.length-1:firstUncleared);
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
  // 「本日もお買い得」 — 32 bars in F, with a lightly swung organ and brass section.
  const musicRate=22050;
  function makeStoreMusic() {
    const eighth=30/134, rate=musicRate;
    // Bass, alternate bass, three notes for the offbeat chord.
    const chords={
      F:[41,48,57,60,62], Bb:[34,41,53,58,62], Gm:[43,38,53,58,62],
      C7:[36,43,52,58,62], Am:[45,40,55,60,64], D7:[38,45,54,60,64],
      Dm:[38,45,53,57,60], G7:[43,38,53,59,62],
      Bbm:[34,41,53,58,61], F7:[41,48,57,60,63]
    };
    // One slot per eighth note. Zero ties, -1 rests. Horn replies sit in the gaps.
    const hook=[
      ['F',  [69,0,72,74,72,0,69,67]],
      ['F',  [65,0,0,-1,-1,-1,-1,-1], [4,72,5,74,6,72]],
      ['Gm', [70,0,74,76,74,0,70,69]],
      ['C7', [67,0,0,-1,-1,-1,72,70], [3,64,4,67]],
      ['Am', [69,0,72,0,76,0,74,72]],
      ['D7', [74,0,69,0,66,69,74,0]]
    ];
    const answer=['Gm C7',[70,0,69,67,72,0,76,0]];
    const song=[
      ...hook,answer,
      ['F C7',[77,0,0,-1,-1,-1,-1,67],[3,69,4,67,5,64]],
      ...hook.slice(0,4),
      ['Am', [69,72,76,0,79,0,76,72]],
      ['D7', [78,0,0,76,74,0,69,0]],
      ['Gm C7',[70,0,69,67,64,0,67,0]],
      ['F F7',[65,0,0,-1,69,72,75,0]],
      ['Bb', [74,0,0,72,70,0,74,0]],
      ['C7', [76,0,74,72,67,0,-1,-1],[6,67,7,70]],
      ['Am', [72,0,0,70,69,0,72,0]],
      ['Dm', [77,0,76,74,69,0,-1,-1],[6,69,7,72]],
      ['Gm', [70,0,67,0,74,0,0,72]],
      ['G7', [71,0,69,67,74,0,76,0]],
      ['Gm', [77,0,74,0,70,0,67,0]],
      ['C7', [72,0,0,-1,67,69,70,67]],
      ...hook.slice(0,4),
      ['Bb Bbm',[74,0,77,0,75,0,73,0]],
      ['F D7',[72,0,69,0,66,69,74,0]],
      answer,
      ['F C7',[77,0,0,-1,-1,-1,-1,-1],[3,72,4,70,5,67,6,64]]
    ];
    const mixdown=new Float32Array(round(song.length*8*eighth*rate));
    const samples=new Map();
    let seed=37;
    function sample(voice,key) {
      const id=voice+key;
      if(samples.has(id)) return samples.get(id);
      const hz=440*2**((key-69)/12);
      const drum=voice==='kick'||voice==='snare'||voice==='hat';
      const wave=new Float32Array(round(rate*(drum ? .32 : .88)));
      let phase=0, lastNoise=0;
      for(let i=0;i<wave.length;i++) {
        const t=i/rate;
        if(drum) {
          seed=(Math.imul(1664525,seed)+1013904223)>>>0;
          const noise=seed/2147483648-1, high=noise-lastNoise;
          lastNoise=noise;
          if(voice==='kick') wave[i]=sin(tau*(66*t+1.4*(1-Math.exp(-t*55))))*Math.exp(-18*t);
          if(voice==='snare') wave[i]=(.52*noise+.27*high+.55*sin(1190*t))*Math.exp(-26*t);
          if(voice==='hat') wave[i]=high*Math.exp(-52*t);
          continue;
        }
        const vibrato=.004*sin(tau*5.6*t)*min(1,t*5);
        const horn=voice==='horn';
        phase+=tau*hz/rate*(1+vibrato-(horn ? .028*Math.exp(-75*t):0));
        const a=sin(phase), b=sin(phase*2), c=sin(phase*3);
        if(voice==='organ') wave[i]=(.61*a+.28*b+.21*c+.13*sin(phase*4)+.14*sin(phase*.5)+.12*sin(phase*2.009))*(.75+.25*Math.exp(-9*t));
        if(horn) wave[i]=(.42*a+.52*b+.45*c+.3*sin(phase*4)+.19*sin(phase*5)+.14*sin(phase*6)+.085*sin(phase*7))*(.66+.34*Math.exp(-8*t));
        if(voice==='strings') wave[i]=(.53*sin(phase*1.005)+.4*sin(phase*.994)+.22*b+.13*sin(phase*3.014))*min(1,t*8);
        if(voice==='bass') wave[i]=(a+.46*b+.27*c+.18*sin(4*phase)*Math.exp(-15*t))*Math.exp(-4*t);
        if(voice==='keys') wave[i]=(a+.35*b+.32*c*Math.exp(-21*t))*Math.exp(-9*t);
        if(voice==='bell') wave[i]=(a+.26*sin(phase*2.76)*Math.exp(-11*t))*Math.exp(-6*t);
        wave[i]*=min(1,t/(horn ? .024 : .006));
      }
      samples.set(id,wave);
      return wave;
    }
    function play(voice,key,slot,length,level) {
      const start=round((slot+(slot%2 ? .1 : 0))*eighth*rate);
      const wave=sample(voice,key);
      const count=min(wave.length,round(length*eighth*rate));
      const release=min(count,round(.045*rate));
      for(let i=0;i<count;i++) {
        mixdown[(start+i)%mixdown.length]+=wave[i]*level*min(1,(count-i)/release);
      }
    }
    song.forEach(([harmony,line,reply=[]],bar)=>{
      const start=bar*8, bridge=bar>=16&&bar<24;
      const [first,second=first]=harmony.split(' ');
      for(let j=0;j<8;j++) {
        const at=start+j, key=line[j], chord=chords[j<4?first:second];
        if(key>0) {
          let length=1;
          while(line[j+length]===0) length++;
          play(bridge?'horn':'organ',key,at,length-.13,bridge ? .104 : .14);
          if(!bridge&&j%2===0) play('bell',key+12,at,1.65,bar>=24 ? .045 : .026);
          if(bar>=8&&bar<16&&length>1) play('organ',key-12,at,length-.23,.048);
        }
        if((bridge||bar>=24)&&j%4===0) {
          for(const k of chord.slice(2)) play('strings',k,at,4,.027);
        }
        if(j%2) {
          for(const k of chord.slice(2)) play('keys',k,at,.66,.05);
        } else {
          const root=chord[0], fifth=chord[1];
          const bass=j%4===0?root:bar%2===0?fifth:chord[2]-12;
          play('bass',bass,at,1.63,.168);
          if(j%4===0) play('kick',0,at,1,.13);
          else play('snare',0,at,1,.074);
        }
        play('hat',0,at,.7,j%2 ? .038 : .019);
      }
      for(let i=0;i<reply.length;i+=2) {
        const at=start+reply[i], key=reply[i+1];
        play(bridge?'organ':'horn',key,at,.8,.115);
        if(!bridge) play('horn',key-12,at,.75,.047);
        play('keys',key-12,at,.85,.064);
      }
      if(bar%8===7) {
        play('snare',0,start+5,.6,.045);
        play('snare',0,start+7,.8,.069);
      }
    });
    // Short reflections from the store's PA, wrapping across the loop boundary.
    const dry=mixdown.slice();
    for(const [delay,level] of [[.043,.12],[.087,.087],[.146,.059]]) {
      const n=round(rate*delay);
      for(let i=0;i<dry.length;i++) mixdown[i]+=dry[(i+dry.length-n)%dry.length]*level;
    }
    return mixdown;
  }
  let musicBuffer, musicPlayer, musicOffset=0;
  function syncMusic(restart=false) {
    if(restart) musicOffset=0;
    if(!audio) return;
    const playing=sound&&!paused&&(mode==='race'||mode==='queue');
    if(musicPlayer&&(!playing||restart)) {
      const {source,gain,start}=musicPlayer, now=audio.currentTime;
      if(!restart) musicOffset=(musicOffset+max(0,now-start))%musicBuffer.duration;
      gain.gain.setTargetAtTime(0,now,.009);
      source.stop(now+.05);
      musicPlayer=null;
    }
    if(!playing||musicPlayer) return;
    // Synthesize just once. The audio clock keeps the beat even on slow frames.
    if(!musicBuffer) {
      const pcm=makeStoreMusic();
      musicBuffer=audio.createBuffer(1,pcm.length,musicRate);
      musicBuffer.getChannelData(0).set(pcm);
    }
    const source=audio.createBufferSource(), gain=audio.createGain();
    source.buffer=musicBuffer;
    source.loop=true;
    source.connect(gain).connect(audio.destination);
    const start=audio.currentTime+(restart ? .32 : 0);
    gain.gain.value=0;
    gain.gain.setTargetAtTime(.3,start,.012);
    source.start(start,musicOffset);
    musicPlayer={source,gain,start};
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
    p.sampled=false;
    p.boost=0;
    goods.forEach(item=>{item.taken=false;item.discounted=false;item.wrong=false;});
    people.forEach((n,i)=>{
      // The first cart crosses the entrance, already clear of a straight start.
      n.phase=i===0?.545:(.15+i*.215)%1.9;
      positionShopper(n);
    });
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
    note('STAGE '+(stage+1)+'　'+stages[stage].name+'　'+goods.length+'品',yellow,1.45);
    message.intro=true;
    syncMusic(true);
    beep(662);beep(988,.32,.12);
    last=performance.now();
    requestAnimationFrame(frame);
  }
  async function start() {
    if((mode!=='home'&&mode!=='finish')||$('stagePanel').open) return;
    initAudio();
    $('panel').close();
    if(draw?.shop!==shop) {
      mode='loading';
      $('start').querySelector('span').textContent='準備中…';
      try {
        if(shop===mart) await $('atlas').decode();
        const gl=canvas.getContext('webgl',{alpha:false,antialias:true});
        if(!gl) throw Error('WebGL が利用できません。ブラウザのグラフィック アクセラレーションを有効にしてください。');
        draw?.dispose();
        draw=null;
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
    clearInput();wheels();syncMusic();
    $('heading').textContent=mode==='home'?'遊び方':'一時停止';
    $('retry').hidden=true;
    $('guide').hidden=false;
    $('receipt').hidden=true;
    $('back').hidden=mode==='home';
    $('resume').textContent=mode==='home'?'閉じる':'ゲームに戻る';
    $('panel').showModal();
  }
  function resume() {
    if(mode==='finish') {
      if(stage+1<stages.length) selectStage(stage+1);
      return start();
    }
    if(audio&&sound) audio.resume();
    paused=false;
    syncMusic();
    $('panel').close();
    last=performance.now();
  }
  function finish() {
    mode='finish';
    clearInput();wheels();syncMusic();
    $('pause').hidden=$('controls').hidden=true;
    const total=raceTime();
    const record=total<bests[stage];
    if(record) {
      bests[stage]=total;
      $('best').textContent=timeString(total);
      try {localStorage.setItem(bestKey(stage),String(total));} catch {}
    }
    const final=stage===stages.length-1;
    $('resultTitle').textContent=final?'全ステージクリア！':'ステージクリア！';
    $('resultStage').textContent='STAGE '+(stage+1)+'　'+stages[stage].name+'　'+goods.length+'品';
    $('nextInfo').textContent=final?
      '全'+stages.length+'ステージのベスト合計　'+timeString(bests.reduce((a,b)=>a+b,0)):
      '次は「'+stages[stage+1].name+'」　'+description(stage+1);
    const line=(a,b)=>'<div><span>'+a+'</span><span>'+b+'</span></div>';
    $('details').innerHTML=goods.map(g=>line(g.wrong?'<em>'+g.name+' → '+actual(g).name+'</em>':g.name+(g.discounted?'　<b>半額</b>':''),'¥'+priceOf(g))).join('')+
      '<p>'+laneNumber(lane)+'　合計 ¥'+goods.reduce((s,g)=>s+priceOf(g),0)+'</p>'+
      line('経過時間',timeString(elapsed))+line('衝突 × '+hits,'＋'+fee+' 秒')+
      (stops?line('急ブレーキ × '+stops,'＋'+stops*brakeCost+' 秒'):'')+
      (mistakes?line('<em>取り違え × '+mistakes+'</em>','<em>＋'+mistakes*mistakeCost+' 秒</em>'):'')+
      line('スピン × '+bonuses,'−'+bonuses*2+' 秒')+
      (dealCount()?line('半額シール × '+dealCount(),'−'+dealCount()*dealSeconds+' 秒'):'')+
      '<strong>'+timeString(total)+'</strong><footer>'+(record?'自己ベスト更新！':'ベスト '+timeString(bests[stage]))+'</footer>';
    $('back').hidden=false;
    $('guide').hidden=true;
    $('receipt').hidden=false;
    $('resume').textContent=final?'最終ステージに再挑戦':'ステージ '+(stage+2)+' へ進む';
    $('retry').hidden=final;
    $('panel').showModal();
    $('panel').scrollTop=0;
    const fanfare=final?[523,659,784,1047,784,1047,1319,1568]:[523,659,784,1047];
    fanfare.forEach((f,i)=>beep(f,.45,i*.11));
  }
  const laneNumber=l=>(l.i+1)+'番レジ';
  // Both the action prompt and the pickup use the closest reachable part of a display.
  function pickupDistance(spot) {
    const dx=spot.x-p.x,dz=spot.z-p.z;
    if(dx*spot.nx+dz*spot.nz>=0) return Infinity;
    const half=displayWidth/2;
    let x=spot.nx?dx:dx-clamp(dx,-half,half);
    let z=spot.nz?dz:dz-clamp(dz,-half,half);
    // If the nearest point just passed the cart, the far end may still be alongside it.
    const forward=x*sin(p.a)-z*cos(p.a);
    if(forward< -1e-6) {
      const along=spot.nx?-cos(p.a):sin(p.a);
      if(abs(along)<1e-6) return Infinity;
      if(spot.nx) z-=forward/along;
      else x-=forward/along;
      if(abs(z-dz)>half||abs(x-dx)>half) return Infinity;
    }
    return hypot(x,z);
  }
  function nearby() {
    let closest=null;
    function consider(spot,item) {
      const distance=pickupDistance(spot);
      if(distance<=spot.reach+1e-6&&(!closest||distance<closest.distance)) {
        closest={spot,item,distance};
      }
    }
    for(const item of goods) {
      if(!item.taken) for(const spot of item.spots) consider(spot,item);
    }
    if(!p.sampled) consider(tasting,null);
    return closest;
  }
  function approachHint() {
    for(const {rack,regular,taken} of goods) {
      if(taken||abs(p.z-rack.z)>rack.d/2||abs(p.x-rack.x)>rack.w/2+1.5) continue;
      if((p.x-rack.x)*regular.nx<0) return '棚の反対側へ回り込もう';
      if(abs(p.z-regular.z)<=displayWidth/2&&abs(p.x-regular.x)<=reach) return '商品を前か真横に合わせよう';
      return '黄色い枠にカートを寄せよう';
    }
    return count===goods.length?'レジの列に近づこう':'黄色い枠にカートを寄せよう';
  }
  const closeLane=()=>lanes.find(l=>abs(l.x-p.x)<1.62&&p.z>=7.65&&p.z<13.25);
  function interact() {
    if(mode!=='race'||p.spin>0) return;
    const pickup=nearby(),item=pickup?.item;
    if(item) {
      const {spot}=pickup;
      item.wrong=spot.kind==='similar';
      item.discounted=spot.kind==='sale';
      item.taken=true;
      item.takenAt=elapsed;
      item.fromSide=Math.sign((spot.x-p.x)*cos(p.a)+(spot.z-p.z)*sin(p.a));
      count++;
      const detail=item.discounted?'半額！  ¥'+priceOf(item)+'   −'+dealSeconds+'秒':count===goods.length?count+'品そろった！ レジへ':count+' / '+goods.length+'   カートに追加';
      celebrate('get',actual(item).name+' GET!',detail,item.discounted?yellow:'#56ffd0',item.fromSide);
    } else if(pickup?.spot===tasting) {
      p.sampled=true;
      p.boost=boostSeconds;
      beep(440,.32,0,'triangle',1320);beep(1660,.24,.17);
      note(shop.action+'！ '+boostSeconds+'秒間スピードアップ','#74ffbf',1.6);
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
      note(approachHint());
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
    if(e.altKey||e.metaKey||e.ctrlKey||$('stagePanel').open) return;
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
  $('retry').onclick=start;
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
    initAudio();wheels();syncMusic();beep(780);
  };
  if(!document.fullscreenEnabled) $('fullscreen').hidden=true;
  $('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();

  function bump(person,force,cart=false) {
    if(p.lock>0||force<.9) return;
    const cost=person?5:2;
    p.v*=-.19;
    p.impact=.46;
    p.lock=1.15;
    p.spin=p.spinAngle=0;
    p.pivot=null;
    fee+=cost; hits++;
    beep(143,.29,0,'sawtooth',35);
    note((cart?'カートと衝突':person?'人と衝突':'接触')+'  ＋'+cost+'秒','#ff8075',1.15);
  }
  function collide() {
    const vx=p.v*sin(p.a), vz=-p.v*cos(p.a);
    function push(dx,dz,r,human=false,cart=false) {
      const d=hypot(dx,dz);
      if(d>=r||!d) return;
      const nx=dx/d,nz=dz/d;
      const force=-(vx*nx+vz*nz);
      if(human&&(force<=0||p.lock>0)) return;
      p.x+=nx*(r-d);p.z+=nz*(r-d);
      bump(human,force,cart);
      if(force>1&&p.lock>.05) p.v=clamp(p.v,-1.4,1.4);
    }
    for(const n of people) {
      const dx=p.x-n.px,dz=p.z-n.pz;
      if(!n.cart) {
        push(dx,dz,.74,true);
        continue;
      }
      // One capsule covers the shopper and cart, including the front wheels.
      const along=clamp(dx*n.fx+dz*n.fz,0,cartLead+.1);
      push(dx-along*n.fx,dz-along*n.fz,.74,true,along>cartLead/2);
    }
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
  function positionShopper(n) {
    const returning=n.phase>=1;
    const time=(n.phase%1)*n.period;
    const progress=min(1,time/n.travel);
    const u=returning?1-progress:progress;
    n.px=mix(n.x,n.u,u);n.pz=mix(n.z,n.v,u);
    n.a=n.heading+(returning?PI:0);
    if(!n.cart) return;
    // Pivot around the handle, keeping the shopper's hands on it through the turn.
    const turn=max(0,(time-n.travel)/turnSeconds);
    n.a+=PI*turn*turn*(3-2*turn);
    n.fx=sin(n.a);n.fz=-cos(n.a);
    n.px-=n.fx*cartLead/2;n.pz-=n.fz*cartLead/2;
    n.cartX=n.px+n.fx*cartLead;n.cartZ=n.pz+n.fz*cartLead;
  }
  function advance(dt) {
    elapsed+=dt;
    for(const n of people) {
      n.phase=(n.phase+dt/n.period)%2;
      positionShopper(n);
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
      const item=goods.find(g=>g.rack===r&&!g.taken);
      if(item) {
        rect(r.x-1.25,r.z-3,2.5,6,'#e9edf5',.4);
        label(r.i+1,r.x,r.z+.11,2.2,navy,'center','Arial');
        const {nx,z}=item.regular;
        const edge=r.x+nx*1.25;
        ctx.beginPath();
        ctx.moveTo(edge,z-1.1);ctx.lineTo(edge+nx*1.5,z);ctx.lineTo(edge,z+1.1);ctx.closePath();
        ctx.strokeStyle=navy;ctx.lineWidth=.42;ctx.stroke();
        ctx.fillStyle=yellow;ctx.fill();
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
      rect(l.x-1.88,11,3.76,3.5,count===goods.length?yellow:'#3bd9b7',.4);
      label(l.count,l.x,12.96,2.3,navy,'center','Arial');
    }
    for(const n of people) {
      if(n.cart) rect(n.cartX-.39,n.cartZ-.39,.78,.78,'#ffad78',.12);
      rect(n.px-.43,n.pz-.43,.86,.86,'#ff6855',.42);
    }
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
    const checkout=count===goods.length;
    const distance=g=>hypot(p.x-g.regular.x,p.z-g.regular.z);
    const visible=checkout?lanes:goods.filter(g=>!g.taken).sort((a,b)=>distance(a)-distance(b));
    const labels=[];
    for(const target of visible) {
      const {x,z,nx}=checkout?target:target.regular;
      const wrongSide=!checkout&&(p.x-target.rack.x)*nx<0;
      const d=hypot(p.x-x,p.z-z);
      const q=project(checkout?x:x+nx*.18,checkout?2.49:shop===mart&&target.id===0?1.43:wrongSide?2.36:1.7,z);
      if(!q||q[0]<0||q[0]>w||q[1]<0||q[1]>h||d>14) continue;
      const [sx,sy]=q;
      const s=scale*clamp(7/d,.65,1.12);
      const name=checkout?laneNumber(target)+'  '+target.count+'人待ち':target.name;
      const width=max(74,name.length*16+24);
      const margin=width*s/2+6;
      const limit=sx<w/2?listBottom:topInset+42+167*mapScale();
      const top=portrait?limit+42*s+4:0;
      const cx=clamp(sx,margin,w-margin),cy=max(top,sy+sin(elapsed*4)*3);
      if(!checkout) {
        // Give the nearest item priority when several aisles line up on screen.
        if(!portrait&&sy<limit+42*s&&(sx<230*scale+margin||sx>w-150*mapScale()-margin)) continue;
        if(labels.some(l=>abs(cx-l.x)<margin+l.margin&&abs(cy-l.y)<46*max(s,l.s))) continue;
        labels.push({x:cx,y:cy,margin,s});
      }
      ctx.save();
      ctx.translate(cx,cy);
      ctx.scale(s,s);
      ctx.shadowColor='#39250499';ctx.shadowBlur=8;
      rect(-width/2,-42,width,30,yellow);
      ctx.shadowBlur=0;
      label(name,0,-26,16,navy,'center');
      ctx.beginPath();ctx.moveTo(-11,-9);ctx.lineTo(11,-9);ctx.lineTo(0,4);ctx.fillStyle=yellow;ctx.fill();
      if(wrongSide&&d<5.5) {
        rect(-42,5,84,24,glass,4);
        label('棚の反対側',0,18,14,'white','center');
      }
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
    if(!p.sampled) marker(tasting.x,1.31,tasting.z+.15,shop===drug?'お試し加速':shop.trial+'で加速','#007354');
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
    const compact=touch&&(portrait?h<720:h<560);
    const s=touch?min(scale,portrait?min(w/445,h/620):min(.78,h/528)):scale;
    const row=compact?22:29;
    const listHeight=goods.length*row+(compact?10:60);
    const listEnd=87+listHeight;
    if(mode==='race') targets(topInset+(listEnd-14+(compact?0:45))*s);
    if(mode==='race') showBursts();
    ctx.save();
    if(touch) ctx.translate(leftInset-14*s,topInset-14*s);
    ctx.scale(s,s);
    rect(14,14,212,66,glass,11);
    rect(14,14,7,66,yellow,4);
    label(timeString(raceTime()),33,compact?36:48,compact?35:39,'white','left','Arial');
    rect(14,87,212,listHeight,glass,11);
    const headY=compact?66:109;
    label('STAGE '+(stage+1)+' / '+stages.length,29,headY,17,yellow,'left','Arial');
    label(count+' / '+goods.length+' 品',211,headY,16,'white','right');
    goods.forEach((g,i)=>{
      const y=(compact?104:142)+i*row, color=g.taken?'#9ceecb':'white';
      rect(26,y-(compact?10:12),26,compact?19:22,g.taken?'#74ffc8':departments[g.id][2],4);
      label(g.taken?'✓':'0'+(g.id+1),39,y,15,g.taken?navy:'white','center','Arial');
      label(g.taken?actual(g).name:g.name,61,y,16,color);
      if(g.taken) rect(60,y-1,ctx.measureText(actual(g).name).width,2,color,0);
      if(halfPrice.includes(g)&&(!g.taken||g.discounted)) {
        rect(165,y-11,48,21,'#c21727',4);
        label(g.discounted?'−'+dealSeconds+'秒':'半額',189,y,14,'#fff36b','center');
      }
    });
    ctx.translate(0,compact&&portrait?h/s-349:listEnd+8-301);
    rect(14,301,212,36,glass);
    label(p.cool>0&&bonuses<3?'スピン  '+p.cool.toFixed(1)+'秒':'スピン  '+bonuses+'/3',26,321,15);
    label('＋'+penalties()+' 秒',211,321,15,'#ff9585','right');
    ctx.restore();
    map();
    if(mode==='queue'||mode==='finish') {
      banner(laneNumber(lane)+'　'+(lane.count?lane.count+'人待ち':scan>0?'会計中　'+scanned+'/'+goods.length:'レジへ移動中'),h*.72);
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
        label('ブースト '+p.boost.toFixed(1)+'秒',-81,-92,15,'white','center');
      }
      rect(-161,-74,161,74,glass,10);
      label(round(abs(p.v)*3.6),-68,-40,50,'white','right','Arial');
      label('km/h',-60,-31,18,'white','left','Arial');
      for(let i=0;i<14;i++) rect(-149+i*10,-14,8,6,abs(p.v)*1.64>i?(i<11?yellow:'#ff5d35'):'#4c5368',1);
    }
    ctx.restore();
    const pickup=nearby(),item=pickup?.item,line=closeLane(),sample=pickup?.spot===tasting;
    const kind=pickup?.spot.kind;
    const action=item?(kind==='sale'?'半額の':'')+(kind==='similar'?item.similar.name:item.name)+'を取る':
      sample?shop.action:count===goods.length&&line?laneNumber(line)+'に並ぶ（'+line.count+'人待ち）':'';
    const verb=sample?shop.trial:count===goods.length?'並ぶ':'取る';
    if(actionButton.textContent!==verb) actionButton.textContent=verb;
    actionButton.classList.toggle('ready',!!action&&!p.spin);
    const y=touch?h*(portrait?.66:.61):h*.78;
    if(p.skid&&!p.spin&&!action) brakeFlash();
    if(p.spin) banner('手放しスピン！',y);
    else if(action) banner((touch?'': 'SPACE　')+action,y,navy,yellow);
    else if(count===goods.length) banner('レジに向かおう',y);
    if(message&&message.until>elapsed&&!(message.intro&&(bursts.length||p.spin))) {
      banner(message.text,touch?h*.5:h*.25,message.color);
    }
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
      wheels();
    }
    if(mode!=='finish') requestAnimationFrame(frame);
  }
})();
