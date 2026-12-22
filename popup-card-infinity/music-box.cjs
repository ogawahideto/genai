// "A Christmas Letter" — an original twelve-bar waltz in F major.
// Node 22, no sample files. Run with --wav filename.wav to hear the loop alone.
'use strict';
const {execFileSync} = require('node:child_process');
const rate = 48000, samples = rate * 30;
const eighth = samples / 72;
const tau = Math.PI * 2;
const ffmpeg = process.env.FFMPEG || 'C:/Program Files/Shotcut/ffmpeg.exe';

// Each bar contains the melody and the softer pins on the bass side of the comb.
// Events are [eighth note, MIDI key, strike strength]. The fourth bar brings colour.
const score = [
  [[[1,72,63],[3,77,74],[5,81,45]], [53,60,69,72]],
  [[[0,79,74],[2,76,57],[4,72,52]], [52,60,67,72]],
  [[[0,74,71],[2,77,59],[3,81,66],[5,84,47]], [50,57,65,69]],
  [[[0,86,70],[1,84,51],[2,81,60],[4,77,55]], [46,53,62,69]],
  [[[0,79,62],[2,81,59],[4,82,68],[5,79,52]], [43,50,58,65]],
  [[[0,76,70],[3,72,48],[5,76,52]], [48,55,64,70]],
  [[[0,77,65],[2,81,54],[3,84,61],[5,81,45]], [53,60,69,72]],
  [[[0,79,58],[3,76,47],[4,72,45]], [45,52,60,67]],
  [[[0,74,63],[2,77,46],[4,81,56]], [46,53,62,65]],
  [[[0,84,59],[2,81,47],[3,77,45],[5,76,38]], [45,53,60,65]],
  [[[0,74,61],[1,76,41],[2,77,52],[4,79,57]], [43,50,58,65]],
  [[[0,76,60],[2,74,43],[3,72,50]], [48,55,64,70]]
];

function compose(){
  const left = new Float64Array(samples), right = new Float64Array(samples);
  let seed = 1225;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function pluck(beat, note, velocity){
    const start = Math.round(beat*eighth + (.049+.009*(random()-.5))*rate);
    const f = 440*2**((note-69+.015*Math.sin(note*7.1))/12);
    const pan = .12*Math.sin(note*1.7)+.008*(note-69);
    const gain = (velocity/100)**1.25 * (660/f)**.23;
    const sustain = Math.min(1.08,.71*(700/f)**.39);
    // Fundamental, a slightly detuned sympathetic tine, octave, and short
    // inharmonic bending modes. A soft wooden tick marks the pin's release.
    const modes = [
      [f,.91,sustain,.0021],[f*1.0021,.19,sustain*.93,.012],
      [f*2.004,.22,sustain*.37,.0017],[f*3.01,.064,.115,.001],
      [f*6.23,.19/(1+f/640),.099,.0008],[f*16.92,.047,.02,.0005],
      [f*4.18,.071,.04,.0007],[f*2.65,.073,.021,.0007],
      [381,.111,.027,.001],[713,.089,.017,.0007],[1248,.046,.013,.0006]
    ];
    for(const [freq,level,decay,rise] of modes){
      if(freq>15000)continue;
      const step=tau*freq/rate, c=Math.cos(step), s=Math.sin(step);
      const drop=Math.exp(-1/(rate*decay)), attack=Math.exp(-1/(rate*rise));
      let u=1,v=0,env=gain*level,hit=1;
      const n=Math.min(samples,Math.ceil(decay*rate*10));
      for(let i=0,j=start;i<n;i++,j++){
        if(j>=samples)j-=samples;
        const a=env*(1-hit)*v;
        left[j]+=a*(1-pan);
        right[j]+=a*(1+pan);
        const next=u*c-v*s;
        v=v*c+u*s;u=next;
        env*=drop;hit*=attack;
      }
    }
    let noise=0;
    for(let i=0;i<.024*rate;i++){
      noise=.54*noise+.46*(random()*2-1);
      const tick=noise*.087*gain*Math.exp(-i/(.004*rate))*Math.min(1,i/17);
      const j=(start+i)%samples;
      left[j]+=tick;right[j]+=tick;
    }
  }
  score.forEach(([melody,bass],bar)=>{
    const begin=bar*6;
    for(const [offset,note,velocity] of melody)pluck(begin+offset+.04,note,velocity);
    const [root,fifth,third,high]=bass;
    pluck(begin,root,41);
    pluck(begin+1.02,fifth,30);
    pluck(begin+1.98,third,26);
    pluck(begin+3,high,32);
    if(bar!==11)pluck(begin+4.03,third,24);
    if(bar===8)pluck(begin+5,74,22);
  });

  // Run a damped, stereo feedback network for a full turn before recording.
  // Its delay lines already contain the previous phrase when frame zero starts.
  const lines=[1423,1789,2269,2633,2953,3359,3767,4093].map(n=>new Float64Array(n));
  const feedback=lines.map(line=>10**(-3*line.length/(rate*2.55)));
  const lp=new Float64Array(8);
  let peak=0;
  for(let i=0;i<2*samples;i++){
    const j=i%samples;
    let sum=0,l=0,r=0;
    for(let k=0;k<8;k++){
      const line=lines[k];
      lp[k]+=.48*(line[i%line.length]-lp[k]);
      sum+=lp[k];
      l+=(k&2?1:-1)*lp[k];
      r+=(k&4?1:-1)*lp[k];
    }
    for(let k=0;k<8;k++){
      const line=lines[k];
      line[i%line.length]=(k&1?left[j]:right[j])*(k===1||k===4?-1:1)
        +feedback[k]*(lp[k]-.25*sum);
    }
    if(i>=samples){
      left[j]+=.062*l;right[j]+=.062*r;
      peak=Math.max(peak,Math.abs(left[j]),Math.abs(right[j]));
    }
  }
  const pcm=Buffer.alloc(samples*4);
  for(let i=0;i<samples;i++){
    pcm.writeInt16LE(Math.round(left[i]*9100/peak),4*i);
    pcm.writeInt16LE(Math.round(right[i]*9100/peak),4*i+2);
  }
  return pcm;
}

const input=['-f','s16le','-ar',String(rate),'-ac','2','-i','pipe:0'];
function addMusic(video,output,pcm=compose()){
  // Put the fractional AAC block before the start, using the actual tail of
  // the tune for preroll. The MP4 edit list skips it and the encoder delay.
  const lead=(1024-samples%1024)%1024;
  const audio=Buffer.concat([pcm.subarray(pcm.length-lead*4),pcm]);
  execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-n','-i',video,...input,
    '-map','0:v:0','-map','1:a:0','-c:v','copy','-af','asetpts=PTS-'+lead,
    '-c:a','aac','-b:a','224k','-movie_timescale',String(rate),'-movflags','+faststart',output],
    {input:audio,windowsHide:true});
}
module.exports={compose,addMusic};
if(require.main===module){
  const [mode,output]=process.argv.slice(2);
  if(mode!=='--wav'||!output)throw Error('Usage: node music-box.cjs --wav filename.wav');
  execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-n',...input,output],
    {input:compose(),windowsHide:true});
}
