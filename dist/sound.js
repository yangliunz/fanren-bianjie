/* Local battle mixer. No recording, remote voice, or network request. */
function battleAudio($,icon){
 const [score,coda]=WarBand.compose(),bank={};
 let ctx,output,band,fx,room,limiter,wind,enabled=true,running=false,part=-1,index=0;
 let last=-1,voiceUntil=-1,duckTo=-1,roll=0,lastCall='',speaking=false;
 const master=$('#sound'),music=$('#music'),effects=$('#effects'),talk=$('#talk'),status=$('#voices');
 const clean=$('#cleanAudio');
 clean.onchange=()=>{if(clean.checked)stopVoice();mix();describe()};
 const volume=node=>Number(node.value||0)/100;
 const library={rally:'assets/rally.mp3',hold:'assets/hold.mp3',unite:'assets/unite.mp3'};
 const takes=new Map(),custom=new Map(),picker=$('#voLine'),file=$('#voFile');
 let rows=[],active=null;
 // Decode embedded MP3s in the context unlocked by the first tap. No media
 // autoplay permission is needed for cues scheduled during the fight.
 function decoded(src,row){
  const bytes=Uint8Array.from(atob(src.slice(src.indexOf(',')+1)),c=>c.charCodeAt(0));
  const ready=ctx.decodeAudioData(bytes.buffer);ready.catch(()=>{});
  let token=0,node,level=ctx.createGain(),pan=ctx.createStereoPanner(),send=ctx.createGain();
  pan.pan.value=row[3]?.34:-.34;level.connect(pan).connect(ctx.destination);
  send.gain.value=.14;pan.connect(send).connect(room);
  return {
   set volume(v){level.gain.value=v},
   pause(){token++;if(node){node.onended=null;node.stop();node=null}},
   async play(){
    const id=++token,buffer=await ready;if(token!==id)return;
    node=ctx.createBufferSource();node.buffer=buffer;node.connect(level);
    node.onended=()=>{if(id===token){node=null;this.onended?.()}};
    node.start(0,this.currentTime||0)
   }
  }
 }
 function stopVoice(){
  if(active){active.pause();active.currentTime=0;active=null}
  speaking=false;voiceUntil=-1
 }
 function take(row){
  const src=custom.get(row)||library[row[4]];
  if(!src||!window.Audio)return null;
  if(!takes.has(src)){
   if(src.startsWith('data:audio/')&&ctx?.decodeAudioData){
    const track=decoded(src,row);takes.set(src,track);return track
   }
   let a=new window.Audio(src);a.preload='auto';
   if(ctx&&ctx.createMediaElementSource){
    const pan=ctx.createStereoPanner(),source=ctx.createMediaElementSource(a);
    pan.pan.value=row[3]?.34:-.34;source.connect(pan).connect(ctx.destination);
    let send=ctx.createGain();send.gain.value=.14;pan.connect(send).connect(room)
   }
   takes.set(src,a)
  }
  return takes.get(src)
 }
 function speak(row,now,preview=false){
  if(clean.checked||!row||!preview&&(row===lastCall||!running)||!enabled)return;
  if(!volume(talk)){lastCall=row;return}
  if(!preview)lastCall=row;
  const a=take(row);if(!a)return;
  stopVoice();active=a;a.volume=volume(talk);a.currentTime=preview?0:Math.max(0,now-row[0]-.035);
  a.onended=()=>{if(active===a){active=null;speaking=false;mix()}};
  a.onerror=()=>{if(active===a){stopVoice();status.textContent='这段音频无法播放，请选择 MP3 或 WAV。'}};
  speaking=true;voiceUntil=row[1]+.06;mix();
  a.play().catch(a.onerror)
 }
 function list(lines){
  rows=lines;picker.innerHTML=rows.map((r,i)=>'<option value="'+i+'">'+(r[3]?'师姐':'师兄')+' · '+r[2]+'</option>').join('');
  picker.value='0';describe()
 }
 function describe(){
  let r=rows[+picker.value];
  status.textContent=clean.checked?'录屏模式 · 原声与导入的录音均已静音':custom.has(r)?'已换音 · 仅本次打开有效':r?.[4]?'录屏原声 · 耳机可分辨左右方位':'此处仅有字幕 · 可导入一段短录音';
  $('#voReset').disabled=!custom.has(r);$('#tryVoice').disabled=clean.checked||!(custom.has(r)||r?.[4])
 }
 picker.onchange=()=>{stopVoice();describe()};
 $('#voPick').onclick=()=>file.click();
 function clearTake(r){
  stopVoice();if(!custom.has(r))return;
  const url=custom.get(r);takes.delete(url);URL.revokeObjectURL(url);custom.delete(r)
 }
 $('#voReset').onclick=()=>{clearTake(rows[+picker.value]);describe()};
 file.onchange=()=>{
  const f=file.files[0];if(!f)return;
  const r=rows[+picker.value];clearTake(r);custom.set(r,URL.createObjectURL(f));file.value='';describe()
 };
 let currentClip=null,suspended=false,token=0,prepared=false;
 function level(){if(currentClip){currentClip.muted=!enabled||!volume(music)||!!(clean.checked&&currentClip.id!=='river');currentClip.volume=enabled?Math.min(1,volume(music)*(currentClip.id==='chorus'?.74:currentClip.id==='river'?.76:1)):0}}
 function stopClip(){
  token++;
  if(currentClip){currentClip.pause?.();currentClip.currentTime=0;currentClip=null}
  suspended=false
 }
 function clip(id){
  stopClip();currentClip=$('#'+id);level();
  let id0=token;
  currentClip.play?.()?.catch(()=>{if(id0===token)currentClip=null})
 }
 function background(state){
  suspended=state;if(state)currentClip?.pause?.();else currentClip?.play?.()?.catch(()=>{currentClip=null})
 }
 function mix(){
  level();if(active)active.volume=volume(talk);
  if(!ctx)return;
  let now=ctx.currentTime;
  output.gain.setTargetAtTime(enabled&&running?.92:0,now,.017);
  const duck=speaking ? .39 : (currentClip?.id==='chorus'&&!currentClip.ended&&!clean.checked) ? .21 : now<duckTo ? .54 : 1;
  band.gain.setTargetAtTime(volume(music)*duck,now,duck===1?.19:.024);
  fx.gain.setTargetAtTime(volume(effects)*(speaking?.71:1),now,.022)
 }
 for(let node of [effects,music,talk])node.oninput=()=>{if(!volume(talk))stopVoice();mix()};
 function init(){

  if(!prepared){
   prepared=true;
   for(const id of ['chorus','river']){
    const a=$('#'+id);a.muted=true;a.volume=0;
    a.play?.()?.then(()=>{if(currentClip!==a){a.pause();a.currentTime=0}}).catch(()=>{})
   }
  }
  if(!window.AudioContext&&!window.webkitAudioContext)return;
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   output=ctx.createGain();output.gain.value=0;output.connect(ctx.destination);
   limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=9;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.18;limiter.connect(output);
   room=ctx.createConvolver();const dur=1.46,ir=ctx.createBuffer(2,Math.round(ctx.sampleRate*dur),ctx.sampleRate);
   for(let j=0;j<2;j++){
    let v=ir.getChannelData(j),z=0;
    for(let i=0;i<v.length;i++){
     let t=i/ctx.sampleRate;z+=.37*(Math.random()*2-1-z);
     if(t>.023)v[i]=z*Math.exp(-4.8*t)*Math.min(1,(t-.023)*50)
    }
    for(let h of [.046,.081,.141,.233])v[Math.floor(ctx.sampleRate*(h+.004*j))]+=.87*Math.exp(-4*h)
   }
   room.buffer=ir;room.connect(limiter);
   band=ctx.createGain();fx=ctx.createGain();
   for(let bus of [band,fx]){
    const send=ctx.createGain();send.gain.value=bus===band?.32:.42;
    bus.connect(send).connect(room);bus.connect(limiter)
   }
   for(let [key,samples] of Object.entries(WarBand.forge())){
    const b=ctx.createBuffer(1,samples.length,WarBand.SR);b.getChannelData(0).set(samples);bank[key]=b
   }
   let n=ctx.createBufferSource(),b=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),v=b.getChannelData(0);
   for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;
   n.buffer=b;n.loop=true;wind=ctx.createBiquadFilter();wind.type='lowpass';wind.frequency.value=235;
   let gain=ctx.createGain();gain.gain.value=.24;n.connect(wind).connect(gain).connect(fx);n.start()
  }
  for(const row of rows)if(row[4])take(row);
  ctx.resume().catch(()=>{});mix()
 }
 const live=new Set();
 function silence(onlyScore=false){
  if(!ctx)return;
  for(let node of live){
   if(onlyScore&&!node.musical)continue;
   node.env.gain.cancelScheduledValues(ctx.currentTime);node.env.gain.setTargetAtTime(0,ctx.currentTime,.009);
   node.stop(ctx.currentTime+.045);live.delete(node)
  }
 }
 function play(delay,name,gain,rate=1,pan=0,len=0,isMusic=false,travel=0){
  if(!ctx||!enabled||!running||!bank[name])return;
  let n=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner(),a=ctx.currentTime+Math.max(0,delay);
  n.buffer=bank[name];n.playbackRate.value=rate;n.env=g;n.musical=isMusic;
  p.pan.setValueAtTime(pan,a);
  if(travel)p.pan.linearRampToValueAtTime(travel,a+.35);
  if(len>0){
   g.gain.value=0;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(gain,a+.028);
   g.gain.setValueAtTime(gain,a+len);g.gain.linearRampToValueAtTime(0,a+len+.15)
  }else g.gain.value=gain;
  n.connect(g).connect(p).connect(isMusic?band:fx);live.add(n);n.onended=()=>live.delete(n);n.start(a);
  if(len>0)n.stop(a+len+.16)
 }
 // Each hit and its pickup are timed in the same look-ahead queue as the score.
 function setChart(events){
  events.forEach((e,i)=>{
   let fast=i&&e.at-events[i-1].at<.51;
   const pan=e.key==='d'?.52:e.key==='a'?-.52:0;
   score.push([e.at,'rim',.31,fast?1.83:1.42,pan],[e.at,'chime',.125,fast?1.67:1.32,pan]);
   if(!fast)score.push([e.at-.256,'cloth',.19,2.04,pan])
  });
  score.sort((a,b)=>a[0]-b[0])
 }
 function set(value){
  running=value;stopVoice();silence();part=-1;last=-1;roll=0;lastCall='';duckTo=-1;mix()
 }
 function toggle(){
  enabled=!enabled;if(enabled)init();else{stopVoice();silence()}
  part=-1;mix();icon('#sound',enabled?'on':'off');master.ariaLabel=enabled?'关闭声音':'开启声音'
 }
 function hit(name,pan=0){
  if(!ctx||!enabled||!running)return;
  const shot=(key,gain,rate=1,side=pan,delay=0,swipe=0)=>play(delay,key,gain,rate,side,0,false,swipe);
  const drift=.955+.093*Math.random();
  if(name==='horizon'){
   shot('rolling',.36,.92*drift,pan);shot('gong',.097,1.65,pan,.09);
   shot('rush',.12,.66,pan,.18,-pan*.72)
  }else if(name==='giant'){
   shot('leviathan',.51,.91,pan);shot('rolling',.26,.69,pan,.63)
  }else if(name==='tread'){
   shot('bass',.31,.79,pan);shot('rubble',.29,.56,pan,.046)
  }else if(name==='hurt'||name==='finish'){
   duckTo=ctx.currentTime+(name==='hurt'?.72:.36);
   shot('blast',.81,.8*drift);shot('rubble',.64,.72,-.32,.082);shot('clash',.31,.56,.29,.04);
   if(name==='finish'){shot('gong',.49,.81);shot('cym',.25,.69,.48,.17);shot('rush',.48,.61,-.8,.075,.85)}
   else {shot('bass',.6,.82,0,.28);shot('bass',.3,.75,0,.45)}
  }else if(name==='boom'){
   shot('rubble',.31,.62+Math.random()*.7);shot('blast',.2,drift,pan*.63,.14)
  }else if(name==='e'){
   shot('rush',.49,2.1);shot('clash',.48,.78*drift,.04,.062);shot('bass',.63,1.31,0,.065);
   shot('gong',.38,1.84,-.1,.08);shot('shard',.15,1.53,.68,.15);duckTo=ctx.currentTime+.19
  }else if(name==='perfect'){
   shot('chime',.26,1.62,-.27,.07);shot('chime',.18,2.43,.36,.126)
  }else if(name==='a'||name==='d'){
   const dir=name==='a'?1:-1;
   shot('cloth',.49,1.13,-dir*.4,.001,dir*.95);shot('rush',.66,1.59,-dir*.3,.037,dir*.97);
   shot('shard',.14,.68,dir*.82,.16);shot('tom',.27,.7,-dir*.54,.26)
  }else if(name==='q'){
   for(let i=0;i<5;i++){
    let a=i%2?-.81:.8;shot('rush',.26,2.36+i*.13,a,.038*i,-a);shot('shard',.138,1+i*.14,a,.038*i)
   }
   shot('blast',.55,1.42,0,.315);shot('cym',.21,1.08,.22,.32)
  }else if(name==='direction'){shot('cloth',.44,2.05,pan);shot('chime',.13,1.44,pan,.025)
  }else if(name==='w'){
   shot('clash',.39,1.84,-.65);shot('blast',.75,.72,.2,.124);shot('rubble',.42,.69,-.17,.16);
   for(let i=0;i<5;i++)shot('shard',.18,.74+i*.24,.77-.4*i,.032*i)
  }else if(name==='s'){
   shot('air',.49,1.75);shot('bass',.54,1.2,0,.18);
   for(let i=0;i<7;i++)shot('chime',.17,1.09+.33*i,Math.cos(i*3)*.71,.047*i)
  }else if(name==='x'){
   shot('rush',.84,.62,-.9,.01,.99);shot('gong',.65,.65);shot('blast',.76,.76,0,.17);shot('clash',.55,1.15,.4,.18)
  }else if(name==='bind'||name==='frost'){
   shot('air',.4,name==='bind'?1.35:.82,pan);shot('rim',.18,1.4,-pan,.15)
  }else if(name==='charge'){
   shot('air',.84,1.12);shot('gong',.31,1.29);shot('rush',.36,.5,-.64,.19,.65)
  }else if(name==='wolf'){shot('roar',.45,drift);shot('cloth',.29,.43)}
  else if(name==='blades'){shot('clash',.19,1.16);shot('rush',.45,.57,pan,0,-pan*.6)}
  else if(name==='rune'){shot('gong',.21,1.42);shot('air',.34,1.42)}
  else if(name==='fire'){shot('rubble',.25,1.14);shot('rush',.44,.57)}
  else if(name==='ready'){shot('chime',.21,1.67);shot('rim',.22,2)}
  else if(name==='step'){shot('cloth',.134,1.98*drift);shot('tom',.078,.85*drift);shot('cym',.031,3*drift,pan,.017)}
 }
 function sync(t,finalAt,shock,dead,row,charging){
  if(!running||!enabled)return;
  if(dead){stopVoice();if(part!==2){part=2;silence(true)}mix();return}
  if(speaking&&(finalAt<0?t:t-finalAt)>voiceUntil)stopVoice();
  if(row&&row!==lastCall){
   if(volume(talk))play(0,'cloth',.14,1.82,row[3]?.7:-.7);
   speak(row,finalAt<0?t:t-finalAt)
  }
  if(!ctx)return;
  const f=finalAt<0?0:1,now=f?t-finalAt:t,events=f?coda:score;
  if(part!==f||now<last||now-last>.4){
   silence(true);part=f;index=0;
   while(index<events.length&&events[index][0]<now-.091)index++
  }
  while(index<events.length&&events[index][0]<now+.115){
   const [at,k,g,r,p,d]=events[index++];play(at-now,k,g,r,p,d||0,true)
  }
  if(charging&&t>=roll){roll=t+.087;play(0,'tom',.21,1.22+.15*Math.sin(t*38),.38*Math.sin(t*29),0,true)}
  last=now;wind.frequency.setTargetAtTime(205+Math.sin(t*1.2)*68+shock*460,ctx.currentTime,.05);mix()
 }
 $('#tryVoice').onclick=()=>{
  if(!enabled||!volume(talk)){status.textContent='请先开启声音和同门音量';return}
  init();describe();speak(rows[+picker.value],0,true)
 };
 return {init,list,set,setChart,toggle,hit,sync,stopVoice,clip,stopClip,background,clipPaused:()=>suspended,time:()=>currentClip?.ended?7.17:currentClip?.currentTime}
}
