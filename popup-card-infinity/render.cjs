// Node 22+. Use --preview for a strip of keyframes.
'use strict';
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const http=require('node:http'), {spawn}=require('node:child_process');
const {addMusic}=require('./music-box.cjs');
const test=process.argv.includes('--preview');
const [width,height]=test?[960,540]:[1920,1080];
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'paper-loop-'));
const target=test?path.join(temp,'preview.mp4'):path.join(__dirname,'a-letter-in-bloom.mp4');
const movie=path.join(temp,'film.mp4');
const ffmpeg=process.env.FFMPEG || 'C:/Program Files/Shotcut/ffmpeg.exe';
const chrome=process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const shots=[0,1.24,1.68,1.917,2.12,2.34,2.57,2.88,3.16,3.35,3.58,3.76,3.96,4.23,4.6,5.22,5.68,6.29,7.4,10,13.5,15.8,16.68,16.8,17.45,19.5,21,22,23,24,24.67,25.4,25.9,26.5,27.3,28,28.54,29.04,29.29,29.31,29.8,30];
const frames=test?shots.length:900;
const portPath='/'+require('node:crypto').randomUUID()+'/';
const pages=new Map();
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
async function capture(paint,gl,duration,samples){
  const {drawingBufferWidth:w,drawingBufferHeight:h}=gl;
  const pixels=new Uint8Array(w*h*4);
  const n=samples?samples.length:duration*30;
  let first;
  const other=new Uint8Array(pixels.length);
  for(let i=0;i<n;i++){
    const t=samples?samples[i]:i/30;
    const shutter=samples||i===0||i===n-1?0:1/207;
    paint(t+shutter,samples?0:.5);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    if(!samples){
      paint(t-shutter,-.5);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,other);
      for(let j=0;j<pixels.length;j++)pixels[j]=(pixels[j]+other[j]+1)>>1;
    }
    const error=gl.getError();
    if(error)throw Error('GL '+error+' at '+t);
    if(!i)first=pixels.slice();
    if(i===n-1){
      let count=0,peak=0;
      for(let j=0;j<first.length;j++)if(first[j]!==pixels[j]){
        count++;peak=Math.max(peak,Math.abs(first[j]-pixels[j]));
      }
      await fetch('status',{method:'POST',body:JSON.stringify({count,peak})});
      if(count>0)throw Error("Loop endpoints diverged");

    }
    const reply=await fetch('frame/'+i,{method:'POST',body:pixels});
    if(!reply.ok)throw Error('Frame '+i+' failed');
  }
}
const boot=`<script>
window.fault=message=>fetch('problem',{method:'POST',body:String(message)});
window.onerror=(msg,url,line)=>fault(msg+' at '+line);
window.recordFrames=(paint,gl,duration)=>(${capture})(paint,gl,duration,${test?JSON.stringify(shots):'null'});
</script>`;
pages.set('',read('scene.html')
  .replace('width="1920" height="1080"',`width="${width}" height="${height}"`)
  .replace(/<script src="script\.js(?:\?[^"]*)?">/,boot+'<script src="script.js">'));
pages.set('script.js',read('script.js'));
pages.set('figure.js',read('figure.js'));
pages.set('textures.js',read('textures.js'));
const start=Date.now();
const quality=['-crf','16','-maxrate','26M','-bufsize','36M'];
const ff=spawn(ffmpeg,['-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',`${width}x${height}`,'-framerate','30','-i','pipe:0','-vf','vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-threads','4',...quality,'-force_key_frames','expr:eq(n,899)','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-an',movie],{stdio:['pipe','ignore','inherit'],windowsHide:true});
let chromeApp,timer,finished=0,done=false;

function stop(msg){
  if(done)return;
  done=true; clearTimeout(timer);
  if(chromeApp)chromeApp.kill();
  server.close();server.closeAllConnections();
  if(msg){console.error(msg);ff.kill();process.exitCode=1}
}
function reset(){clearTimeout(timer);timer=setTimeout(()=>stop('stalled at '+finished),125000)}
const server=http.createServer((req,res)=>{
  if(!req.url.startsWith(portPath)){res.writeHead(404);res.end();return}
  const p=req.url.slice(portPath.length);
  if(pages.has(p)){
    res.writeHead(200,{'Content-Type':p?'text/javascript; charset=utf-8':'text/html; charset=utf-8'});
    res.end(pages.get(p));return;
  }
  if(p==='status'||p==='problem'){
    req.on('data',d=>console.log(String(d)));
    req.on('end',()=>{res.end();if(p==='problem')stop('Browser error')});return;
  }
  if(p!=='frame/'+finished || req.method!=='POST'||+req.headers['content-length']!==width*height*4){res.writeHead(404);res.end();return}
  reset();
  const data=[];
  req.on('data',d=>data.push(d));
  req.on('end',()=>{
    ff.stdin.write(Buffer.concat(data),()=>{
      finished++;
      if(test||finished===1||finished%60===0||finished===frames)console.log(finished+'/'+frames,Math.round((Date.now()-start)/100)/10+'s');
      res.end('ok');
      if(finished===frames)ff.stdin.end();
    })
  })
});
ff.stdin.on('error',e=>stop(e.message));
ff.on('close',code=>{
  if(code||finished!==frames)return stop('ffmpeg ended '+code);
  // Preview frames are nonconsecutive and have no soundtrack.
  const master=test?movie:path.join(temp,'with-music.mp4');
  if(!test)addMusic(movie,master);
  fs.copyFileSync(master,target);
  console.log('Encoded from identical start and end frames');  console.log(target,fs.statSync(target).size);
  stop();
});
server.listen(0,'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+server.address().port+portPath;
  reset();
  const args=['--headless=new','--enable-gpu','--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--force-device-scale-factor=1','--user-data-dir='+path.join(temp,'profile'),'--window-size=1920,1080',url];
  if(process.argv.includes('--software'))args.unshift('--use-angle=swiftshader');
  chromeApp=spawn(chrome,args,{stdio:'ignore',windowsHide:true});
  chromeApp.on('error',e=>stop(e.message));
});
