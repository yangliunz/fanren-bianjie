'use strict';
(()=>{
const $=q=>document.querySelector(q),$$=q=>Array.from(document.querySelectorAll(q));
const {TAU,terrain,lens,seed,clamp,mix,smooth,add,mul,sub,unit,dot}=Frontier;
const {sin,cos,min,max,abs,PI}=Math;
const world=$('#world'),fx=$('#vfx'),menu=$('#embers'),mist=menu.getContext('2d'),body=document.body;
const impact=$('#impact'),palm=$('#palm'),sword=$('#weapon'),mudra=$('#mudra'),panel=$('#panel'),cue=$('#cue'),union=$('#union');
const feedback=$('#feedback'),hint=$('#hint'),ring=$('.ring'),letter=$('#letter'),act=$('#action'),caption=$('#caption'),notice=$('#notice');
const skills=$$('.ability'),life=$$('#life b'),phase=$('#phase strong'),bar=$('#phase i'),energy=$('#energy div');
const reduced=$('#reduce');reduced.checked=matchMedia('(prefers-reduced-motion: reduce)').matches;
const setText=(node,str)=>{if(node.textContent!==str)node.textContent=str};
const icon=(el,name)=>$(el+' use').setAttribute('href','#i-'+name);
const SFX=battleAudio($,icon),journal=chronicle($);
let intro=0,counts,perfects,highlights;
const pre=$('#prologue');
function endIntro(){
 if(mode!=='intro')return;
 pre.hidden=true;SFX.stopClip();reset(false);go('play');SFX.set(true);SFX.hit('boom');last=performance.now();draw();tell('音符到金线时出招，留意连拍',2.15)
}
$('#skip').onclick=endIntro;
function startIntro(){
 go('intro');intro=0;last=performance.now();pre.hidden=false;
 SFX.set(false);SFX.clip('oath');sceneIntro()
}
function sceneIntro(){
 const k=intro/7.17;
 let camPos=[-11+11*k,2.8+12.7*(1-k)+2.3*sin(PI*k),-28+28*k];
 const look=.116+.072*sin(k*3.14),turn=-.12+.18*smooth(.04,.95,k);
 const v=lens(camPos,turn,look+.104*k,.014*sin(k*7),56+5*smooth(.14,.96,k),W,H);
 const d=Frontier.field(v,intro,[0,0,0,0],[]);
 const s={calm:reduced.checked?.24:1,quality,age:4,shock:0,kind:'',final:0,hurt:10,haze:.42,cutAge:20,cut:[0,0,0],pulse:[0,0,0],basic:!render};
 if(render)render(v,intro,d,s);paint(v,intro,d,s);
 const lines=[[0,'御慕兰'],[1.97,'卫天南'],[3.92,'御慕兰　卫天南']];
 let line=lines.filter(a=>a[0]<=intro).pop();
 setText($('#oathText'),line[1]);
 $('#oathText').style.opacity=String(smooth(0,.28,intro-line[0]));
 pre.style.setProperty('--rise',String(.85*(1-smooth(0,1,k*16))+.76*smooth(.975,1,k)))
}
let W,H,ratio,rt,render,started=false;const paint=Battlefield.combat(fx);
const R=seed(156);let flakes=Array.from({length:104},()=>[R(),R(),R(),R(),R()]);
const mobile=matchMedia('(any-pointer: coarse)').matches;
const res=$('#resolution'),motion=$('#particles'),readout=$('#performance');
let scaleTier=mobile?2:3,effectTier=mobile?1:2,quality=effectTier,sample=0,frames=0,fps=0,good=0,slow=0;
const scales=[.54,.71,.86,1],namesFX=['精简','标准','绚丽'];
function settings(){
 return {res:res.value,fx:motion.value,reduce:reduced.checked}
}
try{
 const p=JSON.parse(localStorage.getItem('tn.graphics.3')||'{}');
 if(typeof p.reduce==='boolean')reduced.checked=p.reduce;
 for(let [input,k,count] of [[res,'res',4],[motion,'fx',3]]){
  input.value=Array.from({length:count},(_,i)=>String(i)).includes(p[k])?p[k]:'auto'
 }
}catch{res.value=motion.value='auto'}
function reportQuality(){
 setText(readout,world.width+' × '+world.height+'　·　'+namesFX[quality]+(fps?'　·　'+fps+' FPS':''))
}
function resize(){
 W=max(1,innerWidth);H=max(1,innerHeight);
 const tier=res.value==='auto'?scaleTier:+res.value;
 quality=motion.value==='auto'?effectTier:+motion.value;
 const cap=min(4096/max(W,H),Math.sqrt((mobile?2400000:5000000)/(W*H)));
 ratio=min(devicePixelRatio||1,2,cap)*scales[tier];
 for(let canvas of [world,fx,menu]){
  const w=Math.round(W*ratio),h=Math.round(H*ratio);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  if(canvas!==world)canvas.getContext('2d').setTransform(ratio,0,0,ratio,0,0)
 }
 reportQuality()
}
function adapt(dt){
 if(dt<=0)return;
 sample+=dt;frames++;
 if(sample<1)return;
 fps=Math.round(frames/sample);sample=frames=0;
 slow=fps<36?slow+1:0;good=fps>53?good+1:0;
 const freeR=res.value==='auto',freeF=motion.value==='auto';
 if(slow>=2||fps<23){
  if(freeF&&effectTier>0&&(effectTier>1||!freeR||scaleTier!==1))effectTier--;
  else if(freeR&&scaleTier>0)scaleTier--;
  else if(freeF&&effectTier>0)effectTier--;
  slow=0;resize()
 }else if(good>=4){
  if(freeF&&effectTier===0)effectTier++;
  else if(freeR&&scaleTier<3)scaleTier++;
  else if(freeF&&effectTier<2)effectTier++;
  good=0;resize()
 }else reportQuality()
}
function applySettings(){
 slow=good=frames=sample=0;
 try{localStorage.setItem('tn.graphics.3',JSON.stringify(settings()))}catch{}
 resize();
 if(mode==='play'&&paused&&cam){
  // Repaint without advancing combat or resuming the mixer.
  draw()
 }
}
res.onchange=motion.onchange=reduced.onchange=applySettings;
$('#autoGraphics').onclick=()=>{res.value=motion.value='auto';scaleTier=mobile?2:3;effectTier=mobile?1:2;applySettings()};
window.addEventListener('resize',resize);resize();
const pictures={};
const initWorld=Promise.all(['earth','horizon','twins'].map(key=>new Promise(resolve=>{
 const im=new Image();im.onload=()=>{pictures[key]=im;resolve()};im.onerror=()=>resolve();im.src='assets/'+key+'.webp'
}))).then(()=>{
 try{if(pictures.earth&&pictures.horizon)render=Frontier.renderer(world,pictures)}catch(error){console.error('WebGL initialization',error)}
 if(!render){$('#fallback').style.display='block';world.style.display='none'}
});
function opening(t){
 if(reduced.checked) t=0;
 mist.clearRect(0,0,W,H);mist.globalCompositeOperation='lighter';
 for(let [x,y,u,v,j] of flakes){
  let a=(x+t*.025*(.24+u)+.007*sin(y*23+t))%1*W,b=(1-((y+t*(.027+.048*v))%1))*.92*H+H*.1;
  let m=(.35+.65*abs(sin(j*13+t*1.2)))*smooth(.1,.88,b/H);
  mist.beginPath();mist.moveTo(a,b);mist.lineTo(a+.7+u*u*4,b-v*v*5);
  mist.strokeStyle='rgba(255,147,56,'+m*.82+')';mist.lineWidth=.6+j;mist.stroke();
  if(j>.74){mist.fillStyle='rgba(255,91,18,'+m*.06+')';mist.beginPath();mist.arc(a,b,3.9,0,TAU);mist.fill()}
 }
}
// Beat numbers relative to each movement. Pairs and rests matter as much as speed.
const rhythms=[
 [[8,'e'],[14,'q'],[15.5,'a'],[20,'d'],[22.5,'e'],[28,'a'],[29,'d'],[30.5,'q']],
 [[3,'w'],[6.5,'s'],[8,'a'],[11,'e'],[12,'q'],[13,'d'],[16.5,'s'],[19.5,'w'],[22.5,'a'],[23.5,'d'],[24.5,'e'],[28,'q'],[30.5,'w']],
 [[3,'d'],[4,'q'],[5,'e'],[9,'s'],[10.5,'a'],[12,'w'],[15,'d'],[16,'e'],[17.5,'a'],[19,'q'],[23,'s'],[24,'w'],[25,'q'],[27.5,'e'],[29,'a'],[33,'d'],[34,'s'],[35,'a'],[36,'w'],[37,'q']]
];
const sections=[0,14.13,27.54,43],unitFor=j=>(sections[j+1]-sections[j])/[32,32,40][j];
const timeline=rhythms.flatMap((group,stage)=>group.map(([beat,key],i)=>{
 const at=sections[stage]+unitFor(stage)*beat;
 const type=({q:'rune',w:'bind',s:'frost',e:'fire'})[key]||(stage>0&&i%3===0?'wolf':'blades');
 return {at,beat,key,type,stage,lead:[1.65,1.32,1.16][stage],side:key==='d'?-1:key==='a'?1:i%2?-1:1}
}));
const quotas=timeline.reduce((o,{key})=>{o[key==='d'?'a':key]++;return o},{q:0,e:0,w:0,s:0,a:0});
SFX.setChart(timeline);
const names={a:'向左闪避',d:'向右闪避',e:'撑起护盾',q:'掐诀破法',w:'引雷断阵',s:'凝霜封兽'};
const threats={blades:'赤刃横扫',wolf:'火兽扑击',rune:'敌阵蓄力',fire:'流火来袭',bind:'锁魂阵',frost:'炎狼冲锋'};
const outcome={a:'侧身避开',d:'侧身避开',e:'护盾挡下',q:'敌阵已断',w:'雷破锁魂',s:'霜封炎狼',x:'断岳截击'};
const titles=['壹　火雨压阵','贰　雷霜破袭','叁　赤刃围杀','终　同心合阵'];
const story=[
 [0,3.52,'这里，只有天南修士！',0,'rally'],
 [7.77,8.78,'往右躲！',1],
 [10.73,12.22,'左，右，出剑！',0],
 [14.14,15.33,'引雷！',0],
 [15.91,16.78,'封住它！',1],
 [17.57,18.66,'先挡，再破！',0],
 [19.97,20.99,'凝霜！',1],
 [21.42,22.23,'雷来！',0],
 [22.39,23.48,'左右闪，接盾！',1],
 [25,25.83,'剑诀！',0],
 [27.05,29.13,'方寸不让！',0,'hold'],
 [30,30.97,'先别动……',1],
 [32.61,33.3,'右闪！',0],
 [35.19,36.28,'留口真元！',1],
 [39.01,40.18,'最后五招！',0],
 [41.96,44.17,'还望诸位同心！',0,'unite']
];

const closing=[[.16,1.57,'阵，起！',1],[4.67,6.06,'守住了！',0]];
SFX.list([...story,...closing]);
const touch=mobile;
const rail=$('#rhythm'),notes=[0,1,2,3,4,5].map(i=>$('#note'+i));
const slop=e=>training?[.334,.24,.169][e.stage]:[.173,.128,.094][e.stage]+(touch?.024:0);
function trackNotes(){
 rail.hidden=death>=0||stage===3||paused;
 if(rail.hidden)return;
 const period=unitFor(stage),pos=(t-sections[stage])/period;
 rail.style.setProperty('--beat',reduced.checked?'.45':String(.36+.64*Math.exp(-6*(pos-Math.floor(pos)))));
 notes.forEach((el,j)=>{
  let e=timeline[idx+j],delta=e?e.at-t:100;
  el.hidden=delta>period*4.67;if(el.hidden)return;
  let gap=idx+j>0?e.at-timeline[idx+j-1].at:9;
  el.style.left=(9+Math.max(0,delta/period)*18.25)+'%';
  el.classList.toggle('now',j===0&&delta<=slop(e));
  el.classList.toggle('next',j===0);
  el.classList.toggle('fast',gap<.51);
  setText(el,touch?({q:'剑',e:'盾',s:'霜',w:'雷',a:'左',d:'右'})[e.key]:e.key.toUpperCase())
 })
}
let chain=0,banked=false,saves=0,lo=.46,hi=.66;
const breakBtn=$('#break');
const cancelled=()=>{held?.clear();charge=-1;down=null};

function dialogue(){return finalAt<0?story.find(([a,b])=>t>=a&&t<b):closing.find(([a,b])=>t-finalAt>=a&&t-finalAt<b)}
let mode='cover',training=false,mutedText=false,paused=false,session=0;
let t=0,last=0,still=0,pan=0,tilt=0,cam=null,down=null,viewYaw=0,viewPitch=0;
let idx,stage,hp,mana,lock,combo,streak,best,precise,avoided,damage,finalAt,death,charge,mergeFail,held,tipEnd,failedTip,captionUntil;
let action,cut,cutAt,missed,previous,seen=-1,bell=-1,nextStep=0,nextBoom=0,openingTick=0;
const go=(name)=>{sample=frames=0;mode=name;body.dataset.screen=name;body.classList.remove('paused','finale')};
function reset(practice){
 journal.reset();counts={q:0,e:0,a:0,w:0,s:0,x:0};perfects={...counts};highlights=new Set();
 chain=saves=0;banked=practice;lo=practice?.39:.49;hi=practice?.83:touch?.655:.62;
 union.style.setProperty('--lo',lo*100+'%');union.style.setProperty('--hi',hi*100+'%');
 training=practice;idx=stage=t=0;hp=3;mana=100;lock=combo=streak=best=precise=avoided=damage=0;
 finalAt=death=charge=mergeFail=-1;held=new Set();tipEnd=failedTip=captionUntil=0;
 pan=tilt=viewYaw=viewPitch=0;down=null;seen=bell=-1;nextStep=0;nextBoom=1;
 action={start:-20,key:'',hit:false,aim:[.5,.5]};cut=[0,0,0];cutAt=-10;missed=-10;previous=null;
 paused=false;still=0;cue.hidden=union.hidden=true;feedback.style.opacity=notice.style.opacity='0';caption.textContent='';
 setText($('#life span'),training?'演练':'');life.forEach(p=>p.classList.remove('lost'));
 icon('#play','pause');$('#play').ariaLabel='暂停';$('#play').title='暂停 · 空格';
}
async function begin(practice=false,withIntro=false){
 const id=++session;SFX.stopClip();SFX.init();
 $('#loading').hidden=false;await initWorld;
 if(session!==id)return;
 $('#loading').hidden=true;if(withIntro&&!practice){startIntro();return}pre.hidden=true;reset(practice);go('play');SFX.set(true);SFX.hit('boom',-.18);
 last=performance.now();draw();tell(training?'演练不扣血 · 跟着鼓点打金环':'音符到金线时出招，留意连拍',2.2);
}
function home(){
 session++;SFX.stopClip();pre.hidden=true;go('cover');SFX.set(false);held?.clear();down=null;$('#loading').hidden=true;
}
function pause(force){
 if(mode!=='play'||death>=0)return;
 paused=force??!paused;body.classList.toggle('paused',paused);
 icon('#play',paused?'play':'pause');$('#play').ariaLabel=paused?'继续':'暂停';$('#play').title=(paused?'继续':'暂停')+' · 空格';
 SFX.set(!paused);if(paused)SFX.stopClip();if(paused){down=null;held.clear();charge=-1;setText(notice,'已暂停　·　点按继续');notice.style.opacity=1}
 else{notice.style.opacity=0;tipEnd=0;last=performance.now()}
}
let resumeAfter=false;
function help(){
 if(mode==='intro')SFX.background(true);
 resumeAfter=mode==='play'&&!paused;
 if(resumeAfter)pause(true);
 panel.showModal()
}
panel.addEventListener('close',()=>{SFX.stopVoice();if(mode==='intro')SFX.background(false);if(resumeAfter)pause(false);resumeAfter=false});
function tell(str,len=1.6){setText(notice,str);tipEnd=t+len;notice.style.opacity=1}
function show(str,color='#ffe0a0',len=.72){
 setText(feedback,str);feedback.style.color=color;feedback.style.opacity=1;failedTip=t+len
}
function finish(won){
 go('end');$('#end').scrollTop=0;SFX.set(false);held.clear();
 setText($('.endcopy h2'),won?(training?'演练完成':'阵旗仍在'):(mergeFail>=0?'合阵未成':'身陨阵前'));
 setText($('.endcopy p'),training?'幻阵散去，灵力复归丹田。':won?'三才阵合。漫天灵光下，阵旗尚在。':mergeFail>=0?'两道灵光已至，第三道迟了一息。':['火云压境，护身灵光应声而碎。','兽吼声中，阵前少了一缕气息。','赤刃掠过阵旗，腰间玉牌裂作两半。'][min(2,stage)]);
 setText($('#record'),'化解 '+avoided+' / '+timeline.length+'　完美 '+precise+'　最高连击 '+best);
 journal.end({won,stage,training,avoided,precise,best,damage,mergeFail,counts,perfects,total:timeline.length,quotas,saves});
 if(won)SFX.clip('river');
 setText($('#replay span'),won&&training?'一命挑战':'再战一次')
}
function current(){
 const e=timeline[idx];if(!e)return null;
 let left=e.at-t,lead=e.lead,span=slop(e);
 if(left>lead||left< -span)return null;
 return {...e,left,span,progress:clamp(1-left/lead),open:abs(left)<=span};
}
function wound(fatal=false){
 chain=0;damage++;missed=t;streak=0;SFX.hit('hurt');if(!training||fatal)hp--;
 if(fatal)hp=0;
 life.forEach((p,i)=>p.classList.toggle('lost',i>=hp));
 if(hp<=0){death=t;cue.hidden=union.hidden=true;body.classList.add('finale');show(fatal?'阵纹消散':'气血已尽','#ff9b80',1)}
 else{show(training?'未避开 · 再试':'负伤　− 一','#ffa28b',.78);mana=min(100,mana+14)}
}
function move(key,aim=[.5,.475]){
 if(mode!=='play'||death>=0||panel.open||paused||t>=43)return;
 const d=current(),rescue=key==='x';
 if(rescue){
  if(!banked){show('连续两次完美可用断岳','#fcce88',.56);return}
  if(!d){show('等敌招现身','#fcce88',.43);return}
 }else if(t<lock)return;
 const cost={e:19,q:18,a:14,d:14,s:18,w:19,x:0}[key];
 if(mana<cost){show('耐力不足','#ffad88',.5);return}
 const ok=rescue||d&&key===d.key&&d.open,perfect=!rescue&&ok&&abs(d.left)<=(training?.085:[.071,.057,.044][d.stage]+(touch?.01:0));
 if(rescue){banked=false;saves++;mana=min(100,mana+28)}
 if(!perfect)chain=0;
 else if(!banked&&++chain===2){banked=true;chain=0;tell('断岳已就绪 · 可截断下一道来招',1.26)}
 
 mana-=cost;lock=t+(ok?(training?.083:.137):training?.18:.37);if(ok&&!perfect&&!rescue)mana=min(100,mana+7);
 action={key,start:t,perfect,hit:!!ok,aim:ok?[.5,.46]:aim};SFX.hit(key);
 if(key==='q'&&cam){
  let p=Frontier.hitSeal(cam,aim[0]*W,aim[1]*H);
  if(p){cut=p;cutAt=t+.35}
 }
 if(!ok){
  if(d)show(key===d.key?'过早出招':'招式不符','#ffbd96',.28);
  return
 }
 let category=(key==='d'?'a':key);counts[category]++;if(perfect)perfects[category]++;
 previous={...d,done:t};idx++;streak++;avoided++;best=max(best,streak);
 if(perfect){
  precise++;mana=min(100,mana+25);lock=t+.081;SFX.hit('perfect');
  show('完美 · '+(streak>1?streak+' 连':'回气'),'#afffe4')
 }else show(outcome[key]+(streak>1?' · '+streak+' 连':''));
 cue.hidden=true
}
function joint(){return mode==='play'&&t>=43&&death<0&&finalAt<0}
function hold(k){
 if(!joint()||paused)return;
 held.add(k);
 if((held.has('both')||(held.has('e')&&held.has('q')))&&charge<0){
  charge=t;SFX.hit('charge')
 }
}
function release(k){
 if(!held?.has(k))return;held.delete(k);
 if(!joint()||charge<0||paused)return;
 if(held.has('both')||(held.has('e')&&held.has('q')))return;
 let f=(t-charge)/2.05;
 if(f>=lo&&f<=hi){
  finalAt=t;charge=-1;union.hidden=true;held.clear();body.classList.add('finale');SFX.hit('finish');
  show('合阵 · 青霄贯日','#ffecae',1.12);
 }else failMerge()
}
function failMerge(){
 if(training){
  held.clear();charge=-1;show('金色区间松手，再来一次','#ffdeb0',1.3)
 }else{mergeFail=t;wound(true)}
}
// Sound arrives after light. Trigger once when the simulation crosses arrival time.
function horizon(old,t){
 const crossing=(time,interval,offset)=>Math.floor((time-offset)/interval);
 for(let [i,[period,phase]] of Frontier.clashes.entries()){
  const delay=1.34+.27+.076*i-phase;
  if(crossing(t,period,delay)!==crossing(old,period,delay))SFX.hit('horizon',[.09,-.58,.54][i])
 }
 if(crossing(t,16,10.37)!==crossing(old,16,10.37))SFX.hit('giant',-.41);
 if(crossing(t,PI/1.79,PI/3.58+.28)!==crossing(old,PI/1.79,PI/3.58+.28))SFX.hit('tread',-.4)
}
function update(dt){
 if(paused||panel.open)return;
 if(death>=0){t+=dt;if(t-death>1.02)finish(false);return}
 let old=t;t+=dt;
 if(finalAt>=0){
  if(old-finalAt<1.63&&t-finalAt>=1.63){SFX.hit('finish');SFX.clip('chorus')}
  if(t-finalAt>=6.1)finish(true);return
 }
 if(t<42.17)horizon(old,t);
 mana=clamp(mana+dt*(t>lock?23:7),0,100);
 if(t>=43){
  stage=3;
  if(!training&&t>48.4){failMerge();return}
  if(charge>=0&&t-charge>2.05){failMerge();return}
  if(charge>=0&&old-charge<lo*2.05&&t-charge>=lo*2.05)SFX.hit('ready');
  return
 }
 stage=t<14.13?0:t<27.54?1:2;
 if(timeline[idx]&&t>timeline[idx].at+slop(timeline[idx])){idx++;cue.hidden=true;wound();if(death>=0)return}
 let d=current();
 if(d&&seen!==idx){
  seen=idx;SFX.hit(d.type,d.side*.73);
  if(d.key==='a'||d.key==='d')SFX.hit('direction',d.key==='a'?-.92:.92)
 }
 
 if(t>nextStep){nextStep=t+(stage===1?.31:.41);SFX.hit('step',sin(8*t)*.32)}
 if(t>nextBoom){nextBoom=t+1.13+1.31*abs(sin(2.1*t));SFX.hit('boom',sin(t*11.3)*.86)}
 if(!down&&t-still>1.9){pan*=Math.exp(-dt*1.6);tilt*=Math.exp(-dt*1.6)}
 viewYaw=mix(viewYaw,pan,1-Math.exp(-dt*18));viewPitch=mix(viewPitch,tilt,1-Math.exp(-dt*18))
}
function hud(s){
 if(paused)return;trackNotes();
 let d=s.danger;cue.hidden=!d||death>=0;if(death>=0){union.hidden=true;caption.textContent='';return}
 setText(phase,training?'演练　'+titles[stage].slice(2):titles[stage]);
 const start=[0,14.13,27.54,43][stage],end=[14.13,27.54,43,48.4][stage];
 bar.style.transform='scaleX('+clamp((t-start)/(end-start))+')';
 energy.style.transform='scaleX('+mana/100+')';$('#energy').setAttribute('aria-valuenow',Math.floor(mana));
 if(d){
  setText(letter,touch?({q:'剑',e:'盾',s:'霜',w:'雷',a:'左',d:'右'})[d.key]:d.key.toUpperCase());setText(act,names[d.key]);
  const next=timeline[idx+1],fast=next&&next.at-d.at<.51;
  setText(hint,d.open?'现在出招':fast?'连拍 · '+threats[d.type]:threats[d.type]+' · 等金环');
  ring.style.setProperty('--rot',d.progress*360+'deg');cue.classList.toggle('open',d.open)
 }
 breakBtn.classList.toggle('lit',banked);
 setText($('#stock'),banked?'断岳':chain?'一印':'蓄势');
 breakBtn.setAttribute('aria-label',banked?'断岳，点击截断来招':'连续两次完美可施展断岳');
 for(let b of skills){
  b.classList.toggle('hot',!!d&&d.key===b.dataset.key&&d.open);
  b.classList.toggle('cool',b.dataset.key==='x'?!banked:lock>t)
 }
 if(t>tipEnd)notice.style.opacity=0;if(t>failedTip)feedback.style.opacity=0;
 union.hidden=!joint();
 if(!union.hidden){
  let f=charge<0?0:clamp((t-charge)/2.05);
  union.classList.toggle('ready',f>=lo&&f<=hi);
  setText($('#union strong'),charge<0?(touch?'长按此处合阵':'按住 Q + E'):f<lo?'凝聚灵力':f<=hi?'松手 · 合击':'错过时机');
  setText($('#union small'),(touch?'金区松手':'或按住此处，金区松手')+(training?'':'　'+Math.ceil(48.4-t)+' 秒'));
  $('#union b').style.left=f*100+'%'
 }
 const line=dialogue();
 let text=line?(line[3]?'师姐　':'师兄　')+line[2]:'';
 if(line)caption.dataset.actor=String(line[3]);
 if(!mutedText&&death<0)setText(caption,text);else setText(caption,'')
}
function draw(){
 const calm=reduced.checked?.24:1;
 let age=t-action.start,kind=action.key,hurt=t-missed,final=finalAt>=0?t-finalAt:0;
 let dodge=(kind==='a'?-1:kind==='d'?1:0)*smooth(0,.205,age)*smooth(1.07,.42,age);
 let cast=['q','w','x'].includes(kind)?smooth(0,.135,age)*smooth(.83,.47,age):0;
 let shield=['e','s','x'].includes(kind)?smooth(0,.117,age)*smooth(.98,.51,age):0;
 let pair=charge>=0?smooth(0,.3,t-charge):finalAt>=0?smooth(2.35,1.19,final):0;
 let impactV=smooth(.75,0,hurt),smash=final>1.52?smooth(2.6,1.52,final):0;
 let shock=clamp(impactV+.62*smash+.16*smooth(.4,0,age));
 let danger=current(),fade=smooth(0,1,t-42),fall=death<0?0:smooth(0,.86,t-death);
 let heat=(.26+.21*sin(t*.47)+.11*stage)*(1-smooth(0,3,final));
 let z=t*1.31+10*smooth(12,25,t)-1.31*max(0,t-43),x=sin(t*.34)*.9;
 const stride=sin(t*8.57),run=(.9-.72*fade)*(1-fall),xx=x+1.29*dodge+.03*stride*run*calm;
 const since=((t-.28-PI/3.58+PI/1.79)%(PI/1.79));
 const quake=calm*(1-fade)*(.45+.55*smooth(0,30,t))*Math.exp(-since*7.1)*sin(43*since);
 let pp=[xx,terrain(xx,z)+1.63-.066*quake+.04*stride*calm*run-.31*abs(dodge)-.44*impactV*calm-1.33*fall,z+cast*.18];
 let yaw=viewYaw+(.065*cos(t*.84)-.128*sin(t*.41)+.072*stride*shock)*calm;
 let pitch=clamp(viewPitch+.149+.068*sin(t*.84)+.072*cos(t*.49)+.148*smooth(0,1.61,final)-.22*impactV*calm-.075*abs(dodge)-.3*fall,-1.17,1.39);
 let roll=.005*quake+calm*(.013*sin(t*4.3)*run+.157*dodge+.092*shock*sin(t*35)+.046*shield-.88*fall);
 let fov=61+(W/H<.95?11:0)+calm*(6*abs(dodge)+3*shock-4*pair)+2*smooth(12,24,t);
 cam=lens(pp,yaw,pitch,roll,fov,W,H);
 let wolves=[];
 for(let event of timeline){
  if(event.type!=='wolf'&&event.type!=='frost')continue;
  if(previous&&previous.at===event.at&&(action.key==='x'||event.type==='frost')&&t-previous.done>.18)continue;
  let left=event.at-t;
  if(left>1.62||left<-.44)continue;
  for(let j=0;j<3;j++){
   let depth=left*12+1.15+j*.7,px=x+event.side*(left*3.29+(j===0?0:j===1?3.64:-3.83)),pz=z+depth;
   if(depth>.5)wolves.push([px,terrain(px,pz)+.23+.145*sin(t*17+j),pz,j===0?1.14:.81,PI+event.side*.21,j,0,0])
  }
 }
 let data=Frontier.field(cam,t,[x,0,z,run],wolves,finalAt<0&&death<0?dialogue():null);
 const s={danger,age,kind,perfect:action.perfect,calm,quality,evaded:previous,aim:action.aim,success:action.hit,shock,hurt,final,cut,cutAge:t-cutAt,haze:heat+impactV*.8,basic:!render,
  merging:joint(),charge:charge>=0?clamp((t-charge)/2.05):0,
  pulse:[shield*.66+impactV*.96+smash*.72,shield*.42+cast*.63+pair*.42+smash*.8,cast*.48+pair*.44+smash*.43]};
 if(age<.69&&action.hit){
  let col=({s:[.07,.63,1],w:[.59,.31,1],x:[1,.73,.19]})[kind];
  if(col)s.pulse=col.map(v=>v*calm*smooth(.69,.17,age))
 }
 for(const {age,index} of data.duels){
  const strength=calm*.53*smooth(1.78,1.34,age)*smooth(1.25,1.34,age)*(1-fade);
  const col=index===0?[.4,.9,.84]:index===1?[.44,.63,1]:[1,.56,.36];
  for(let j=0;j<3;j++)s.pulse[j]+=strength*col[j]
 }
 if(render)render(cam,t,data,s);
 else $('#fallback').style.backgroundPosition=(50-yaw*15.92)+'% '+(50-pitch*43)+'%';
 paint(cam,t,data,s);
 let shot=t>27.7&&t<28.09?'巨兽临关':t>5.09&&t<5.35?'同门照应':final>1.03&&final<1.48?'青霄贯日':wolves.length&&wolves[0][2]-z>3.54&&wolves[0][2]-z<4.65?'火狼袭阵':
  action.hit&&age>.19&&age<.38?(kind==='e'?'金光护体':kind==='q'?'剑诀破印':outcome[kind]):
  t>1.39&&t<1.56?'天外斗法':'';
 if(!paused&&shot&&!highlights.has(shot)){
  highlights.add(shot);journal.capture(t,shot,world,fx,shot==='金光护体'||shot==='霜封炎狼'?palm:shot==='剑诀破印'||shot==='雷破锁魂'||shot==='断岳截击'?mudra:shot==='青霄贯日'?null:sword)
 }
 let bob=(sin(t*8.58)*1.09*run+sin(t*2.43)*.61)*calm;
 let hand1=max(shield,pair,impactV*.7,cast*.37),hand2=max(cast,pair);
 palm.style.transform='translate('+(-15+17*hand1)+'%,'+((1-hand1)*133+bob)+'%) rotate('+(hand1*6-9+6*dodge)+'deg)';
 mudra.style.transform='translate('+(14-14*hand2)+'%,'+((1-hand2)*128+bob)+'%) rotate('+(12-13*hand2-7*dodge)+'deg)';
 sword.style.transform='translate('+(-1+1.4*cos(t*4.29)*run+4*dodge)+'%,'+(bob+max(hand2,.64*hand1,abs(dodge)*.46,fall)*116)+'%) rotate('+(-1.1*stride*run+16*dodge+impactV*13)+'deg)';
 impact.style.background=impactV>.05?'radial-gradient(ellipse,transparent 22%,#ae1908 91%)':'#ffe9b2';
 impact.style.opacity=(impactV*.77+smash*.34)*calm;
 SFX.sync(t,finalAt,shock+abs(dodge)*.5,death>=0,dialogue(),charge>=0);hud(s)
}
function loop(ms){
 requestAnimationFrame(loop);
 const dt=clamp((ms-last)*.001,0,.085);last=ms;
 if(document.hidden)return;
 if(mode==='cover'){
  if(ms-openingTick>34){opening(ms*.001);openingTick=ms}
 }else if(mode==='intro'){
  if(!SFX.clipPaused()){
   adapt(dt);
   intro=Math.max(intro+dt,SFX.time()||0);
   if(intro>=7.16)endIntro();else sceneIntro()
  }
 }else if(mode==='play'&&!paused&&!panel.open){
  adapt(dt);
  update(dt);if(mode==='play')draw()
 }
}
$('#enter').onclick=()=>begin(false,true);$('#select').onclick=()=>begin(true);
$('#replay').onclick=()=>begin(training&&death>=0);
$('#home').onclick=$('#back').onclick=home;
$('#play').onclick=()=>pause();$('#help').onclick=help;
$('#close').onclick=$('#resume').onclick=()=>panel.close();
$('#sound').onclick=SFX.toggle;
function fullscreen(){
 let doc=document.documentElement;
 if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen)?.call(document);
 else if(doc.requestFullscreen||doc.webkitRequestFullscreen){
  let f=(doc.requestFullscreen||doc.webkitRequestFullscreen).call(doc);
  f?.catch(()=>{body.classList.toggle('wide');if(mode==='play')tell('请使用浏览器的全屏功能')})
 }
}
if(!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen)$('#full').hidden=true;
$('#full').onclick=fullscreen;
for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,()=>{
 let f=document.fullscreenElement||document.webkitFullscreenElement;
 icon('#full',f?'exit':'full');$('#full').ariaLabel=f?'退出全屏':'全屏';resize()
});
for(let b of skills)b.onpointerdown=e=>{
 e.preventDefault();const k=b.dataset.key;
 if(joint()&&(k==='q'||k==='e')){b.setPointerCapture(e.pointerId);hold(k)}else move(k)
};
for(let b of skills){
 b.onpointerup=()=>release(b.dataset.key);b.onpointercancel=cancelled;
 b.onclick=e=>{if(e.detail===0)move(b.dataset.key)}
}
cue.onpointerdown=e=>{e.preventDefault();let d=current();if(d)move(d.key)};
cue.onclick=e=>{if(e.detail===0&&current())move(current().key)};
union.onpointerdown=e=>{e.preventDefault();union.setPointerCapture(e.pointerId);hold('both')};
union.onpointerup=()=>release('both');union.onpointercancel=cancelled;
const walk=$('#theatre');
walk.onpointerdown=e=>{
 if(mode!=='play'||panel.open||death>=0)return;
 e.preventDefault();if(paused){pause(false);return}
 if(e.button===2){move('e');return}
 if(e.button!==0||down)return;
 walk.setPointerCapture(e.pointerId);down={id:e.pointerId,x:e.clientX,y:e.clientY,u:pan,v:tilt,at:performance.now(),touch:e.pointerType==='touch'};
};
walk.onpointermove=e=>{
 if(!down||e.pointerId!==down.id||paused)return;
 let dx=e.clientX-down.x,dy=e.clientY-down.y;
 pan=down.u-dx*3.6/W;tilt=clamp(down.v+dy*2.1/H,-1.15,1.2);still=t
};
walk.onpointerup=e=>{
 if(!down||e.pointerId!==down.id)return;
 let dx=e.clientX-down.x,dy=e.clientY-down.y;
 if(Math.hypot(dx,dy)<8)move('q',[e.clientX/W,e.clientY/H]);
 else if(down.touch&&abs(dx)>38&&abs(dx)>abs(dy)*1.4&&performance.now()-down.at<370){
  pan=down.u;tilt=down.v;move(dx<0?'a':'d')
 }
 down=null
};
walk.onpointercancel=()=>down=null;
$('#app').oncontextmenu=e=>{if(mode==='play')e.preventDefault()};
window.addEventListener('keydown',e=>{
 let k=e.key.toLowerCase();
 if(e.isComposing||e.target.tagName==='INPUT'||e.target.tagName==='SELECT'){
  if(k==='enter'&&!e.isComposing)e.target.blur();return
 }
 if(panel.open&&mode==='intro')return;
 if(mode==='intro'){
  if(k==='m')SFX.toggle();
  if(['escape',' ','enter'].includes(k)){e.preventDefault();endIntro()}return
 }
 if(e.metaKey||e.altKey||e.ctrlKey||e.repeat)return;
 if(panel.open){if(k==='?')panel.close();return}
 if(k==='?'||k==='h')return help();
 if(k==='m')return SFX.toggle();
 if(k==='enter'&&e.target.closest('button'))return;
 if(mode==='cover'){if(k==='enter'||k===' '){e.preventDefault();begin(false,true)}return}
 if(mode==='end'){
  if(k==='r'||k==='enter'){e.preventDefault();begin(training&&death>=0)}
  if(k==='escape')home();return
 }
 if(k==='r')return begin(training);
 if(k===' '||k==='escape'){e.preventDefault();pause();return}
 if(k==='t'){mutedText=!mutedText;return}
 if(k==='f'){pan=tilt=viewYaw=viewPitch=0;return}
 if(['a','d','q','e','w','s','x'].includes(k)){
  e.preventDefault();if(joint())hold(k);else move(k)
 }
});
window.addEventListener('keyup',e=>release(e.key.toLowerCase()));
document.addEventListener('visibilitychange',()=>{if(mode==='intro')SFX.background(document.hidden||panel.open);else if(document.hidden)pause(true)});
window.addEventListener('orientationchange',()=>{
 if(mode==='play'&&death<0&&finalAt<0){cancelled();pause(true)}
 requestAnimationFrame(resize)
});
window.addEventListener('blur',()=>{if(mode==='play'&&!paused)pause(true)});
world.addEventListener('webglcontextlost',ev=>{ev.preventDefault();render=null;world.style.display='none';$('#fallback').style.display='block'});
world.addEventListener('webglcontextrestored',()=>{render=Frontier.renderer(world,pictures);if(render){world.style.display='';$('#fallback').style.display='none'}});
requestAnimationFrame(loop)
})();
