'use strict';
// Original victory music "渡口余照". Render interleaved 44.1 kHz stereo float PCM.
// Pluck point, bending pressure, slight stiffness and body resonances vary per string.
const fs=require('fs'),SR=44100,len=SR*26,a=new Float32Array(len*2);
const {exp,PI,sin,cos,pow,sqrt}=Math;
let seed=4285;
const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
const smooth=(a,b,v)=>{const d=Math.max(0,Math.min(1,(v-a)/(b-a)));return d*d*(3-2*d)};
function pick(time,midi,amp,bend=0,damp=5.9,side=0){
 const at=Math.floor(time*SR),f0=440*pow(2,(midi-69+(rand()-.5)*.052)/12);
 const p=.133+rand()*.074,pan=side+.17*(midi-67)/22;
 const dur=Math.min(len-at,Math.round(SR*damp)),wave=new Float32Array(dur);
 const attack=.004+rand()*.004,shine=.67+.31*rand();
 const omega=new Float64Array(dur);
 let phase=0,rough=0;
 for(let i=0;i<dur;i++){
  let t=i/SR;
  const press=bend*smooth(.12,.38,t)*(1-.82*smooth(.49,.91,t));
  const vib=.105*smooth(.19,.6,t)*sin(t*32+.12*sin(t*9))*(bend?1:.42);
  phase+=2*PI*f0*pow(2,(press+vib+.066*exp(-t*24))/12)/SR;
  omega[i]=phase;
  const v=rand()*2-1;rough+=.6*(v-rough);
  wave[i]=(.31*rough+.047*v)*exp(-t*272)
 }
 for(let h=1;h<=Math.min(21,12200/f0);h++){
  let factor=h*sqrt(1+.000098*h*h);
  const f=factor*f0;
  const body=1+.48*exp(-(((f-295)/63)**2))+.54*exp(-(((f-515)/100)**2))+.26*exp(-(((f-960)/187)**2));
  const g=body*sin(PI*h*p)*pow(h,-1.03)*(.85+.18*rand())*(h>4?shine:1);
  const decay=.94+.00065*f+.043*h*h;
  const count=Math.min(dur,Math.ceil(8*SR/decay)),fade=exp(-decay/SR),angle=rand()*.32;
  let env=g;
  for(let i=0;i<count;i++){
   wave[i]+=env*sin(factor*omega[i]+angle);env*=fade
  }
 }
 for(let i=0;i<dur;i++){
  let t=i/SR;
  let n=wave[i]*amp*(1-exp(-t/attack*5))*smooth(damp,damp-.091,t);
  a[(at+i)*2]+=n*(1-pan);a[(at+i)*2+1]+=n*(1+pan);
 }
}
function sweep(start,ns,dt,amp){
 let at=start;
 for(let i=0;i<ns.length;i++){
  pick(at,ns[i],amp*(.33+.67*i/ns.length),0,1.18);
  at+=dt*(1.09-.42*i/ns.length)
 }
}
const bass=(t,n)=>{pick(t,n,.38,0,4.95,-.21);pick(t+.079,n+7,.24,0,3.2,-.17)};
bass(.032,38);
sweep(.28,[50,54,57,59,62,64,66,69],.061,.28);
for(const note of [
 [.807,76,.62,-.08],[1.59,74,.54],[1.98,69,.43],[2.27,71,.59,1],
 [3.8,66,.4],[4.21,69,.52],[4.94,64,.48,1.87],[6.1,62,.53],
 [7.56,59,.26],[7.79,62,.33],[8.05,66,.57],[8.93,69,.38],[9.33,71,.61,1],
 [10.54,76,.44],[11.05,78,.52,.94],[12.23,76,.34],[12.53,74,.42],
 [13.73,81,.61],[14.19,78,.44],[14.52,76,.4],[14.98,71,.55,1],
 [16.61,69,.41],[17.23,66,.42],[17.74,64,.45,1.94],[19.07,62,.5],
 [20.19,57,.25],[20.44,62,.23],[20.61,69,.21],[20.83,74,.25]
])pick(...note);
for(const [t,n] of [[2.25,43],[4.19,42],[6.03,38],[7.61,47],[9.29,43],[11.06,45],[13.59,47],[14.94,43],[17.18,45],[19.02,38]])bass(t,n);
sweep(12.99,[54,57,59,62,64,66,69,71,74,76,78],.062,.26);
for(let i=0;i<10;i++)pick(6.42+i*.063,74,.069+.043*sin(i*.94),0,.34,.1);
for(let i=0;i<2;i++)for(let [delay,feedback,level] of [[.061,.21,.23],[.126,.47,.19],[.178,.42,.18],[.219,.46,.13]]){
 const stride=Math.floor(SR*(delay+i*.007)),buf=new Float32Array(stride);
 let z=0;
 for(let k=0;k<len;k++){
  const j=k%stride,n=buf[j];z+=.49*(n-z);buf[j]=a[2*k+1-i]+feedback*z;a[2*k+i]+=level*z
 }
}
for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*1.07)*smooth(26,24,i/(2*SR));
fs.writeFileSync(process.argv[2]||'out.f32',Buffer.from(a.buffer));
