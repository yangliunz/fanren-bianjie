'use strict';
// Headless game-logic tests. No browser, external packages or network.
// Drawing calls are checked for invalid values. GPU compilation needs a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(__dirname+'/dist/'+n,'utf8');
const html=read('index.html');
const all=new Map(),events={};let clock=0,next,draws=0,vertices=0,usesGL=false;
const numbers=(...values)=>{for(let v of values)if(typeof v==='number'&&!Number.isFinite(v))throw Error('Non-finite drawing argument')};
const ctx=new Proxy({measureText:s=>({width:s.length*40}),createRadialGradient:()=>({addColorStop:()=>{}}),createLinearGradient:()=>({addColorStop:()=>{}})},{get:(o,k)=>o[k]??numbers});
const gl=new Proxy({getProgramParameter:()=>true,getShaderParameter:()=>true,getExtension:()=>null,getActiveUniform:()=>({name:'t'}),getUniformLocation:()=>true,createBuffer:()=>1,createVertexArray:()=>1,
 bufferData:(_,arr)=>{assert(arr.every(Number.isFinite))},drawArraysInstanced:(_,off,n,i)=>{assert(Number.isInteger(n));vertices+=n*i;draws++}},{get:(o,k)=>o[k]??numbers});
function element(sel=''){
 if(sel.startsWith('#')) assert(html.includes('id="'+sel.slice(1).split(' ')[0]+'"'),sel+' missing');
 if(all.has(sel))return all.get(sel);
 let attrs={},cls=new Set();
 let el={textContent:'',dataset:{},style:{setProperty:numbers},width:1280,height:720,getContext:type=>type==='webgl2'?(usesGL?gl:null):ctx,addEventListener:(k,f)=>{el[k]=f},
 setAttribute:(k,v)=>attrs[k]=v,closest:()=>null,classList:{toggle:(k,u)=>u?cls.add(k):cls.delete(k),add:(...ks)=>ks.forEach(k=>cls.add(k)),remove:(...ks)=>ks.forEach(k=>cls.delete(k)),contains:k=>cls.has(k)},
 setPointerCapture(){},showModal(){this.open=true},close(){this.open=false}};
 all.set(sel,el);return el
}
const btns=['q','e','a','d','w','s','x'].map(key=>Object.assign(element('.ability.'+key),{dataset:{key}}));
const win={innerWidth:process.env.MOBILE?667:1280,innerHeight:process.env.MOBILE?375:720,devicePixelRatio:1,addEventListener:(k,f)=>events[k]=f,document:{querySelector:element,querySelectorAll:k=>k==='.ability'?btns:[element('.hp1'),element('.hp2'),element('.hp3')],body:element('body'),addEventListener:(k,f)=>events[k]=f,createElement:()=>element('mem'),documentElement:{}},
 Image:class{set src(p){assert(fs.existsSync(__dirname+'/dist/'+p));this.onload()}},console,requestAnimationFrame:f=>{if(f.name==='resize')f();else next=f},matchMedia:q=>({matches:q.includes('coarse')&&!!process.env.MOBILE}),performance:{now:()=>clock}};
win.window=win;vm.createContext(win);
function key(name,up=false){events[up?'keyup':'keydown']({key:name,target:element('body'),preventDefault(){}})}
function step(n=1){while(n--)next(clock+=50)}
function keyOf(){let label=element('#letter').textContent;return ({左:'a',右:'d',雷:'w',霜:'s',剑:'q',盾:'e'})[label]||label.toLowerCase()}
function mode(){return element('body').dataset.screen}
async function start(practice=false){await element(practice?'#select':'#enter' ).onclick();if(mode()==='intro'){step(2);element('#skip').onclick()}assert.equal(mode(),'play')}
async function cleanRun(early=false,practice=false){
 await start(practice);
 let checks=0;
 for(let i=0;i<900&&element('#union').hidden;i++){
  step();
  if(!element('#cue').hidden&&element('#cue').classList.contains('open')){
   if(practice){
    let k=keyOf();
    let target=checks%2===0?btns.find(b=>b.dataset.key===k):element('#cue');
    target.onpointerdown({preventDefault(){}})
   }else key(keyOf());
   checks++
  }
 }
 assert.equal(checks,41);assert.equal(element('#union').hidden,false);
 key('q');key('e');step(early?5:21);key('e',true);key('q',true);step(135);
 assert.equal(mode(),'end');assert.equal(element('.endcopy h2').textContent,early?'合阵未成':practice?'演练完成':'阵旗仍在');
 assert.match(element('#record').textContent,/41 \/ 41/);
 console.log('PASS',element('.endcopy h2').textContent,element('#record').textContent);
}
(async()=>{
 for(let f of ['world.js','effects.js','orchestra.js','sound.js','chronicle.js','experience.js'])vm.runInContext(read(f),win,{filename:f});
 await Promise.resolve();await Promise.resolve();step(1);
 const resolution=element('#resolution'),particles=element('#particles'),status=element('#performance');
 const width=()=>element('#world').width;
 await start(true);const initial=width();step(90);assert(width()<initial);const low=width();
 for(let i=0;i<620;i++)next(clock+=16);
 assert(width()>low);resolution.value='1';particles.value='2';resolution.onchange();
 assert.equal(width(),Math.round(win.innerWidth*.71));step(110);assert.equal(width(),Math.round(win.innerWidth*.71));assert.match(status.textContent,/绚丽/);
 particles.value='auto';particles.onchange();step(100);assert.match(status.textContent,/精简/);assert.equal(width(),Math.round(win.innerWidth*.71));
 element('#autoGraphics').onclick();assert.equal(resolution.value,'auto');assert.equal(particles.value,'auto');
 console.log('PASS low FPS, recovery, independent resolution and effect locks');
 await element('#enter').onclick();assert.equal(mode(),'intro');assert.equal(element('#oathText').textContent,'御慕兰');step(42);
 assert.equal(element('#oathText').textContent,'卫天南');step(50);
 assert.equal(element('#oathText').textContent,'御慕兰　卫天南');step(53);assert.equal(mode(),'play');console.log('PASS natural intro');
 await start();step(30);key(' ');step(90);assert.equal(element('#cue').hidden,true);key(' ');step(205);assert.equal(mode(),'end');assert.equal(element('.endcopy h2').textContent,'身陨阵前');
 console.log('PASS pause, resume and death');
 await element('#replay').onclick();assert.equal(mode(),'play');step(44);key('e');assert.equal(element('#feedback').textContent,'过早出招');console.log('PASS retry and early recovery lock');
 await start();step(70);key('e');assert.match(element('#feedback').textContent,/完美/);console.log('PASS late perfect block');
 step(54);key('q');assert.match(element('#feedback').textContent,/完美/);
 step(4);key('x');step(1);assert.match(element('#feedback').textContent,/断岳截击/);
 assert(!element('#break').classList.contains('lit'));console.log('PASS two perfects and emergency counter');
 await cleanRun();
 assert.equal(+element('#score').textContent,80);
 element('#rename').value='北境散修陆长风甲乙丙';element('#rename').oninput();
 assert(element('#bio').textContent.startsWith('北境散修陆长风甲乙丙，'));
 assert(!element('#changeShot').hidden);element('#changeShot').onclick();
 console.log('PASS editable name, score, frame switch');
 await cleanRun(true);assert.equal(+element('#score').textContent,60);await cleanRun(false,true);
 await start(true);step(870);assert.equal(mode(),'play');assert.equal(element('#union').hidden,false);
 const u=element('#union');
 u.onpointerdown({preventDefault(){},pointerId:2});step(3);u.onpointercancel();
 events.orientationchange();assert(element('body').classList.contains('paused'));events.resize();
 element('#play').onclick();step(1);assert(!u.hidden);
 u.onpointerdown({preventDefault(){},pointerId:1});step(22);u.onpointerup();step(130);assert.equal(element('.endcopy h2').textContent,'演练完成');console.log('PASS training without damage and touch finisher');
 const chart=new Function(read('experience.js').split('const rhythms=')[1].split('SFX.setChart')[0].replace(/^/, 'const rhythms=')+'return timeline')();
 assert.equal(chart.length,41);
 await start();let elapsed=0;
 for(const {at,key:k} of chart){
  const goal=Math.round(at*1000);
  while(elapsed<goal){let jump=Math.min(50,goal-elapsed);next(clock+=jump);elapsed+=jump}
  assert.equal(keyOf(),k);key(k);key(k,true);
  assert.match(element('#feedback').textContent,/完美/);
 }
 step(26);key('q');key('e');step(22);key('q',true);key('e',true);step(130);
 assert.equal(mode(),'end');assert.equal(+element('#score').textContent,100);console.log('PASS exact 41-note rhythm and full score');
 usesGL=true;
 vm.runInContext(`{
 const rend=Frontier.renderer(document.querySelector('#world'),{horizon:{},earth:{}}),c=Frontier.lens([0,1.66,0],0,.16,0,62,1280,720);
 for(let i=0;i<3;i++)rend(c,i,Frontier.field(c,i,[0,0,0,1],[[1,0,8,1,3,0,0,0]]),{haze:.22,cut:[0,0,0],cutAge:10,pulse:[0,0,0]});
 }`,win);
 assert(draws>15);console.log('PASS finite mesh/instance data',draws,'draw calls,',vertices,'vertices in 3 frames');
})().catch(e=>{console.error(e);process.exitCode=1});
