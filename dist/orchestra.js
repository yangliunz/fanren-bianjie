/* Original adaptive score. Each sample is synthesized here once, then the
   conductor schedules a short look-ahead from the simulation clock. */
const WarBand=(()=>{
const SR=32000,PI=Math.PI,TAU=PI*2,{sin,exp,min,max,pow,abs}=Math;
let state=0x4fdb82;
const noise=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/2147483648-1);
function sample(seconds,fn){
 const a=new Float32Array(Math.ceil(SR*seconds));let peak=.0001;
 for(let i=0;i<a.length;i++){
  let t=i/SR;
  a[i]=fn(t,i)*min(1,i/22,(a.length-i-1)/360);
  peak=max(peak,abs(a[i]))
 }
 for(let i=0;i<a.length;i++)a[i]/=peak;
 return a
}
function drum(f,decay,hard){
 let a=0,b=0;
 return sample(decay*1.65,(t,i)=>{
  let n=noise();a+=.16*(n-a);b+=.6*(n-b);
  let ph=TAU*(f*t+f*.036*(1-exp(-t*39)));
  return Math.tanh((sin(ph)+.49*sin(ph*1.54+.58)*exp(-7*t)+.36*sin(ph*2.28)*exp(-6*t))*1.21)*exp(-t*5.4/decay)
   +a*(1.3*exp(-13*t)+2.2*exp(-52*t))+hard*(b-a)*exp(-72*t)
 })
}
function string(f,decay){
 // Two sympathetic, slightly mistuned courses, excited by a short pick.
 let rings=[1,1.008].map(r=>Float32Array.from({length:Math.round(SR/f/r-.5)},noise));
 let lp=0;
 return sample(2.4,(t,i)=>{
  let x=0;
  for(let a of rings){
   let k=i%a.length; x+=a[k];a[k]=.997*(a[k]+a[(k+1)%a.length])*.5
  }
  lp+=.34*(x-lp);
  return (lp+.12*sin(TAU*f*t)+.14*noise()*exp(-120*t))*exp(-decay*t)
 })
}
function bow(f,horn=false){
 let a=0,b=0;const harm=horn?[1,.76,.88,.64,.33,.27,.1,.05]:[1,.58,.45,.5,.25,.105,.19,.095,.089,.07,.075,.053];
 // Use band-limited tables for the vibrato and three players per section.
 const table=Float32Array.from({length:4096},(_,k)=>harm.reduce((z,w,j)=>z+w*sin(k/4096*TAU*(j+1)+j*.82),0));
 const wave=p=>table[Math.floor(p*4096)&4095];
 return sample(3.65,(t,i)=>{
  let n=noise();a+=.12*(n-a);
  b+=f/SR*(1-.033*exp(-48*t)+(.0034+.002*sin(t*7))*sin(t*33)*min(t*4,1)+.003*a);
  let x=wave(b)+.82*wave(b*1.0052+.25)+.73*wave(b*.996-.15);
  return (x+(horn?.04:.22)*a)*min(1,t*24)*(.84+.1*sin(7*t)+.054*cosine(11*t))
 })
}
const cosine=Math.cos;
function forge(){
 let high=0,low=0,grit=0;
 const metal=(freq,life,clack)=>sample(life,(t)=>{
  let x=0;
  for(let p of [1,1.496,2.407,3.88,5.21,6.47,8.13])x+=sin(TAU*t*freq*p+2*sin(36*t)/p)*exp(-t*(4+1.2*p)/life)/Math.sqrt(p);
  return x+noise()*clack*exp(-t*70)
 });
 const breath=(d,a,b,degree)=>{let y=0,z=0;return sample(d,(t)=>{
  let i=t/d,k=a+(b-a)*i;
  y+=k*(noise()-y);z+=k*(y-z);
  return (z+.05*noise())*pow(sin(PI*i),degree)
 })};
 let boomA=0,boomB=0,voice=0,gravel=0;
 return {
  rolling:sample(2.92,t=>{
   const h=noise();boomA+=.037*(h-boomA);boomB+=.009*(boomA-boomB);
   let cracks=.63*exp(-t*34)+.24*exp(-abs(t-.33)*12)+.32*exp(-abs(t-.68)*17);
   return Math.tanh(boomB*9.+boomA*cracks*6+h*.42*cracks)*exp(-1.21*t)*(.71+.23*sin(14.21*t))
  }),
  leviathan:sample(3.13,t=>{
   const breath=pow(sin(PI*t/3.13),.76),u=t/3.13;
   voice+=TAU*(39+27*breath-13*u+2.3*sin(9*t)+1.3*sin(53*t)+noise()*4)/SR;
   gravel+=.11*(noise()-gravel);
   const throat=.61*sin(voice)+.43*sin(voice*2.012)+.31*sin(voice*3.026)+.25*sin(voice*.493);
   return Math.tanh(throat*1.36+gravel*(1.32+.8*sin(voice*.51)))*breath*(.7+.23*sin(34*t+1.3*sin(8*t)))
  }),
  bass:drum(59,1.19,.86),tom:drum(97,.8,1.4),rim:drum(171,.39,2.6),
  gong:metal(115,3.7,.69),clash:metal(384,1.85,2.9),shard:metal(927,1.24,1),
  pick:string(293.665,2.41),pluck:string(146.832,2.96),strings:bow(293.665),cello:bow(110),horn:bow(146.832,true),
  cym:sample(2.3,t=>{let n=noise();high+=.5*(n-high);return (n-high)*exp(-3*t)*(.72+.15*sin(t*104)+.09*sin(t*163))}),
  rush:breath(.53,.016,.36,2.2),cloth:breath(.37,.18,.012,1.5),air:breath(1.85,.015,.28,3),
  rubble:sample(1.82,t=>{let n=noise();low+=.069*(n-low);grit+=.07*(low-grit);
   return Math.tanh(grit*6+.56*low+sin(246*t+8*sin(t*9))*.24)*exp(-t*2.88)+n*.22*exp(-14*t)}),
  blast:sample(2.14,t=>{low+=.08*(noise()-low);return Math.tanh(sin(TAU*(34*t+3.4*(1-exp(-t*28))))*exp(-4*t)*1.51+low*3.3*exp(-2.9*t)+noise()*.57*exp(-32*t))}),
  roar:sample(1.33,t=>{let d=TAU*(101*t+4*sin(6*t)+.19*sin(46*t));low+=.12*(noise()-low);return Math.tanh(sin(d)+.65*sin(d*1.495)+low*2.6)*pow(sin(PI*t/1.33),1.1)}),
  chime:metal(663,1.33,.09)
 }
}
// Downbeats match the three waves. The coda starts on the player's release.
function compose(){
 let events=[],end=[];
 const root=[38,38,34,36,38,41,36,33,38,34,36,38,41,36,34,33,38,36,34,33,38,41,43,34,36,33];
 const tune=[[69,72,74,0,77,76,74,72],[69,0,65,67,69,0,72,0],[67,69,72,74,76,74,72,69],[74,0,72,0,69,0,0,0],
  [77,0,81,0,79,77,76,74],[76,0,72,0,67,69,72,0],[74,76,77,0,76,74,72,69],[73,0,76,0,81,0,0,0]];
 const rate=(pitch,base)=>2**((pitch-base)/12);
 for(let bar=0;bar<26;bar++){
  const wave=bar<8?0:bar<16?1:2,count=[8,8,10][wave],len=[14.13,13.41,15.46][wave]/count;
  const at=[0,14.13,27.54][wave]+(bar-[0,8,16][wave])*len,unit=len/16,n=root[bar];
  const play=(i,...args)=>events.push([at+unit*i,...args]);
  const roll=bar===7||bar===15||bar===25;
  const accent=bar%4===0||bar===25;
  const pat=wave===0?[0,6,8,11,14]:wave===1?[0,3,6,8,10,12,14]:[0,2,3,6,8,9,11,12,14,15];
  for(let i of pat){
   let big=i===0||i===8;
   play(i,big?'bass':'tom',big?.54:.29+(i%3)*.035,big?1:1.07+.13*sin(i*7+bar),big?0:.3*sin(i))
  }
  for(let i=roll?8:wave===0?14:2;i<16;i+=roll?1:4)play(i,'rim',roll?.11+.016*i:.17,1+.11*sin(bar+i),i%2?.46:-.37);
  if(accent){play(0,'gong',.26,.9,-.22);play(0,'cym',.24,1,.45)}
  if(roll)play(0,'air',.48,1.07,0);
  for(let i=0;i<16;i+=2){
   let off=[0,0,7,0,12,0,7,12][i/2],note=n+off;
   play(i,'cello',.30+.05*wave,rate(note,45),-.29,unit*1.32);
   if(wave>0||i%4===0)play(i,'pluck',.21,rate(note+12,50),.38);
   if(wave===2&&i%4===2)play(i+1,'pick',.16,rate(note+24,62),-.52)
  }
  for(let j of [0,7]){
   play(0,'horn',.19+wave*.036,rate(n+j+12,50),j===0?-.45:.45,len*(bar%2?.64:.88));
   play(0,'strings',.115+wave*.024,rate(n+j+24,62),j===0?.6:-.6,len*.98)
  }
  if(wave===0){
   for(let i of [0,6,12])play(i,'pick',.33,rate(n+24+(i===0?12:i===6?7:0),62),.16);
   if(!(bar%2))play(0,'horn',.33,rate(n+19,50),.05,len*.76)
  }else{
   let motif=tune[(bar+4*(wave-1))%8];
   for(let i=0;i<8;i++)if(motif[i]){
    let next=i+1;while(next<8&&!motif[next])next++;
    play(i*2,'strings',.34,rate(motif[i],62),.13,(next-i)*unit*2);
    play(i*2,'pick',.25,rate(motif[i],62),-.23);
    if(wave===2)play(i*2,'horn',.23,rate(motif[i]-12,50),-.16,(next-i)*unit*1.84)
   }
  }
 }
 for(let i=0;i<4;i++)events.push([43+i*1.77,'strings',.16,rate(i%2?69:74,62),i%2?.44:-.44,1.8]);
 for(let [at,n,d] of [[0,62,.39],[.41,65,.38],[.82,69,.39],[1.23,72,.38],[1.63,74,2.1],[3.82,69,1.8]]){
  end.push([at,'strings',.41,rate(n,62),-.21,d],[at,'horn',.39,rate(n-12,50),.18,d],[at,'bass',.54,.93,0]);
  if(at===1.63)end.push([at,'gong',.47,1,0],[at,'cym',.24,.84,-.57],[at,'strings',.26,rate(81,62),.57,1.4]);
  if(at>=1.63)for(let j of [0,7,12])end.push([at,'cello',.23,rate(38+j,45),j/20-.34,2.07])
 }
 return [events.sort((a,b)=>a[0]-b[0]),end.sort((a,b)=>a[0]-b[0])]
}
return {forge,compose,SR};
})();
