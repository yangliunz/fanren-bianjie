// Small Web Audio mock to check scheduling, volume, embedded clips and cleanup.
const fs=require('node:fs'),assert=require('node:assert/strict');
const scripts=['orchestra','sound','chronicle'].map(k=>fs.readFileSync(__dirname+'/dist/'+k+'.js','utf8')).join('\n');
let t=0,played=0,notes=0,spoken=[],saved=0,shared=0,stopped=0;
function finite(...args){assert(args.every(Number.isFinite))}
class Unit{
 constructor(){
  for(let key of ['gain','frequency','pan','threshold','knee','ratio','attack','release','playbackRate'])
   this[key]={value:1,setTargetAtTime:finite,setValueAtTime:finite,cancelScheduledValues:finite,linearRampToValueAtTime:finite}
 }
 connect(dst){return dst}
 start(at=0){finite(at);assert(this.buffer);played++;if(this.musical)notes++}
 stop(at=0){finite(at);stopped++}
}
class AC{
 constructor(){this.destination=new Unit;this.sampleRate=44100}
 get currentTime(){return t}
 createBuffer(ch,n,sr){const a=Array.from({length:ch},()=>new Float32Array(n));return {getChannelData:i=>a[i]}}
 resume(){return Promise.resolve()}
}
for(const key of ['BufferSource','Gain','StereoPanner','BiquadFilter','DynamicsCompressor','Convolver'])AC.prototype['create'+key]=()=>new Unit;
const document={createElement:()=>({getContext:()=>({drawImage(){}}),click:()=>saved++})};
const window={AudioContext:AC,File:class{},Audio:class{
 constructor(src){this.src=src;assert(fs.existsSync('dist/'+src))}
 play(){spoken.push(this.src);return Promise.resolve()}
 pause(){stopped++}
}};
AC.prototype.createMediaElementSource=()=>new Unit;
const navigator={share:o=>{assert.equal(o.files.length,1);shared++},canShare:()=>true};
const {WarBand,battleAudio,chronicle}=new Function('window','document','navigator','File',scripts+';return {WarBand,battleAudio,chronicle}')(window,document,navigator,window.File);
const els={},$=key=>els[key]??={value:'91',style:{},getContext:()=>new Proxy({measureText:()=>({width:120}),createLinearGradient:()=>({addColorStop(){}})},{get:(a,b)=>a[b]||(()=>{})}),toDataURL:()=>'data:image/png;base64,',toBlob:fn=>fn({})};
(async()=>{
 const bank=WarBand.forge();for(const clip of Object.values(bank)){assert(clip.every(Number.isFinite));assert(clip.some(x=>Math.abs(x)>.9))}
 for(const list of WarBand.compose())for(let [at,key,g,r,p,d] of list){assert(bank[key]);finite(at,g,r,p,d||0)}
 const mix=battleAudio($,()=>{});
 let src=fs.readFileSync('dist/experience.js','utf8');
 let lines=new Function(src.slice(src.indexOf('const story='),src.indexOf('const closing='))+'return story')();
 const chart=new Function(src.slice(src.indexOf('const rhythms='),src.indexOf('SFX.setChart'))+'return timeline')();
 mix.setChart(chart);mix.list(lines);mix.init();mix.set(true);
 for(let i=0;i<51*60;i++){
  t=i/60;
  if(i===600){mix.set(false);mix.set(true)}
  if(i===900){mix.toggle();mix.toggle()}
  mix.sync(t,t<44.25?-1:44.25,.2,false,lines.find(q=>t>=q[0]&&t<q[1]),t>43&&t<44.25);
  if(i%167===0)mix.hit(['e','a','d','q','wolf','charge','perfect','finish','hurt','fire','rune','blades'][(i/167)%12],.4)
 }
 mix.set(false);assert(notes>700&&stopped>0);assert.deepEqual(spoken,['assets/rally.mp3','assets/hold.mp3','assets/unite.mp3']);
 console.log('PASS score, 3 embedded clips, stop/resume and effects',played,'sources',notes,'notes');
 $('#oath').id='oath';$('#river').id='river';
 $('#cleanAudio').checked=true;$('#cleanAudio').onchange();mix.clip('oath');assert($('#oath').muted);
 mix.clip('river');assert(!$('#river').muted);mix.stopClip();$('#cleanAudio').checked=false;$('#cleanAudio').onchange();
 console.log('PASS capture mode silences source recording and keeps instrumental');
 const c=chronicle($);c.reset();c.capture(1,'初抵阵前',{style:{},width:1080,height:720},{});
 const win={won:true,stage:3,avoided:41,precise:41,total:41,training:false,best:41,damage:0,mergeFail:-1,counts:{e:7,q:8,a:15,w:6,s:5,x:0},perfects:{e:7,q:8,a:15,w:6,s:5,x:0}};
 assert.equal(c.build(win).score,100);
 const titles=new Set();
 for(let k of ['w','s','q','e','a','x','none'])for(let end of ['win','lose','fail','practice'])for(let best of [0,1,2]){
  const scores={e:0,q:0,a:0,w:0,s:0,x:0};if(k!=='none')scores[k]=1;
  const row=c.build({...win,avoided:k==='none'?0:1,counts:scores,perfects:scores,best,saves:k==='x'?2:0,training:end==='practice',won:end==='win',mergeFail:end==='fail'?44:-1});
  titles.add(row.title);assert(row.verse&&row.bio&&!row.bio.includes('undefined'));
  const lineCount=row.bio.split('\n').reduce((count,line,i)=>count+Math.ceil((line.length+(i===0?10:0))/27),0);
  assert(lineCount<=8,row.title+' clipping')
 }
 assert.equal(titles.size,21);console.log('PASS 21 biographies, 4 endings and card text fit');
 c.end(win);await $('#shareShot').onclick();assert.equal(shared,1);navigator.canShare=()=>false;await $('#shareShot').onclick();assert.equal(saved,1);
 console.log('PASS perfect score, simulated share and PNG fallback');
 let decoded=0;
 const embedded=scripts.replace(/assets\/([a-z]+)\.mp3/g,p=>'data:audio/mpeg;base64,'+fs.readFileSync('dist/'+p).toString('base64'));
 AC.prototype.decodeAudioData=async b=>{assert(b.byteLength>12000);decoded++;return {duration:2}};
 const engine=new Function('window','document',embedded+';return battleAudio')(window,document)($,()=>{});
 engine.list(lines);engine.init();engine.set(true);
 assert.equal(decoded,3);let before=played;$('#tryVoice').onclick();await Promise.resolve();assert.equal(played,before+1);
 engine.stopVoice();engine.set(false);console.log('PASS embedded Web Audio preview and cancellation')
})().catch(e=>{console.error(e);process.exitCode=1})
