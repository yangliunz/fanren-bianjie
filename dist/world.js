/* The world uses metres. Axes are right, up, forward. Both renderers share the
   same camera basis and trajectories so interaction is independent of pixels. */
const Frontier=(()=>{
'use strict';
const {sin,cos,abs,max,min,sqrt,PI,hypot,pow}=Math,TAU=PI*2;
const clamp=(x,a=0,b=1)=>max(a,min(x,b)),mix=(a,b,u)=>a+(b-a)*u,
  smooth=(a,b,x)=>{let u=clamp((x-a)/(b-a));return u*u*(3-2*u)},
  mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  unit=a=>mul(a,1/(hypot(...a)||1)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function seed(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
const rng=seed(206),rnd=(a,b)=>mix(a,b,rng());
const terrain=(x,z)=>.22*sin(x*.31+z*.23)+.14*cos(x*.52-z*.39)+.35*sin(z*.14)+.05*cos(z*1.4+x*.8);
function lens(p,yaw,pitch,roll,fov,w,h){
  let f=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)],r=[cos(yaw),0,-sin(yaw)],u=cross(f,r);
  const right=add(mul(r,cos(roll)),mul(u,sin(roll))),up=cross(f,right),k=h*.5/Math.tan(fov*PI/360);
  function project(v){let d=sub(v,p),z=dot(f,d);if(z<.1)return null;
    return [w*.5+k*dot(right,d)/z,h*.5-k*dot(up,d)/z,k/z,z]}
  const ray=(x,y)=>unit(add(f,add(mul(right,(x-w*.5)/k),mul(up,(h*.5-y)/k))));
  return {p,f,right,up,k,project,ray,w,h,yaw,pitch};
}
const seals=[[18,35,159,25],[-96,26,208,15],[146,32,188,14],[-175,40,50,21],[211,32,21,15]];
// x, y, z, size, yaw
const ships=[[-32,18,65,.86,1.12],[37,16,109,.62,-.87],[-9,24,153,.58,.9],
 [76,21,32,.72,-1.35],[-68,18,124,.78,1.7],[12,16,-42,.75,1.45],
 [32,12,187,.39,-1.1],[-90,22,-32,.88,1.02],[-37,14,201,.43,1.47]];
const camps=[],stones=[],people=[],air=[],standards=[];
for(let i=0;i<90;i++){
 let x=rnd(-65,65),z=rnd(-18,158);if(abs(x)<3.7)x=Math.sign(x)*5.6;
 camps.push([x,terrain(x,z),z,rnd(.6,2.2),rnd(0,6)]);
}
camps.unshift([3.3,.03,7,.85,3],[-5.2,.07,10,1.3,8],[2.8,terrain(2.8,29),29,1.4,6]);
for(let i=0;i<1800;i++){
 let x=rnd(-64,64),z=rnd(-32,178),size=.055+pow(rng(),4)*(abs(x)<5?.28:1.2);
 stones.push([x,terrain(x,z)-.11*size,z,size,rnd(0,TAU),rng(),0,0]);
}
for(let i=0;i<530;i++){
 let x=rnd(-72,72),z=rnd(-28,183);
 if(abs(x)<4.8)x=(x>0?1:-1)*rnd(5,13);
 people.push([x,z,rnd(.9,1.1),rnd(-.7,.7)+(z>118?PI:0),rnd(0,7),i%4]);
}
for(let i=0;i<155;i++)air.push([rnd(-86,86),rnd(4,31),rnd(-38,182),rnd(.9,1.6),rnd(-.58,.58),rnd(0,TAU),i%4]);
for(let i=0;i<96;i++){let x=rnd(7,81)*(i%2?1:-1),z=rnd(-25,173);standards.push([x,terrain(x,z),z,rnd(.6,1.3),rnd(-1,1),rng()*8,0,0])}
standards.unshift([-6.8,terrain(-6.8,8),8,.73,-.63,3,0,0],[7.5,terrain(7.5,16),16,.82,.87,1,0,0]);
const palette={blue:[.105,.20,.32],cloth:[.66,.70,.70],gold:[.72,.47,.22],gold2:[.93,.69,.29],red:[.5,.09,.06],wood:[.205,.134,.121],dark:[.076,.089,.12],skin:[.65,.406,.265],hair:[.058,.047,.048],light:[1.65,.65,.16]};
const {blue,cloth,gold,gold2,red,wood,dark,skin,hair,light}=palette;
class Mesh{
 constructor(){this.data=[]}
 tri(a,b,c,col,m=0,norm){let n=norm||unit(cross(sub(b,a),sub(c,a)));for(let p of [a,b,c])this.data.push(p[0],p[1],p[2],...n,...col,m,p[3]||0)}
 quad(a,b,c,d,col,m=0){this.tri(a,b,c,col,m);this.tri(a,c,d,col,m)}
 box(x,y,z,w,h,d,c,m=0){
  const a=w*.5,b=h*.5,e=d*.5;
  let v=[[-a,-b,-e],[a,-b,-e],[a,b,-e],[-a,b,-e],[-a,-b,e],[a,-b,e],[a,b,e],[-a,b,e]].map(q=>add([x,y,z],q));
  for(let [i,j,k,l] of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[3,7,6,2],[4,7,3,0],[1,2,6,5]])this.quad(v[i],v[j],v[k],v[l],c,m)
 }
 // Connect elliptical cross sections. Profile entries are y, x radius, z radius, offset x, offset z, flutter.
 lathe(rows,color,N=10,m=0,flute=0){
  let last;
  for(let j=0;j<rows.length;j++){
   let [y,rx,rz,x=0,z=0,wind=0]=rows[j],ring=[];
   for(let i=0;i<N;i++){let a=i*TAU/N,r=1+(i%2)*flute;ring.push([x+cos(a)*rx*r,y,z+sin(a)*rz*r,wind])}
   if(last)for(let i=0;i<N;i++){let k=(i+1)%N;this.quad(last[i],ring[i],ring[k],last[k],Array.isArray(color[0])?color[j-1]:color,m)}
   last=ring
  }
 }
 ell(x,y,z,sx,sy,sz,c,N=9,m=0){
  let rows=[];for(let i=0;i<=6;i++){let a=(i/6-.5)*PI;rows.push([y+sy*sin(a),sx*cos(a),sz*cos(a),x,z])}this.lathe(rows,c,N,m)
 }
 bar(a,b,r1,r2,c,N=6,m=0){
  let v=unit(sub(b,a)),u=unit(cross(v,abs(v[1])<.8?[0,1,0]:[1,0,0])),w=cross(v,u);
  const at=(q,r,i)=>add(q,add(mul(u,r*cos(i*TAU/N)),mul(w,r*sin(i*TAU/N))));
  for(let i=0;i<N;i++)this.quad(at(a,r1,i),at(a,r1,i+1),at(b,r2,i+1),at(b,r2,i),c,m)
 }
 ribbon(a,v,width,len,color,m=0){
  for(let i=0;i<len;i++){let p=j=>[a[0]+v[0]*j,a[1]+v[1]*j,a[2]+v[2]*j,j/len],q=j=>{let b=p(j);b[1]-=width*(1-.52*j/len);return b};
   this.quad(p(i),q(i),q(i+1),p(i+1),color,m)}
 }
}
// Two separately built foreground rigs, in metres. Materials 20+ use skeletal transforms.
// The ridgeback is modelled in metres, facing down -Z. The moving mandible,
// four legs, horn tips and hot scales are separate material groups.
function ridgeback(){
 const b=new Mesh(),random=seed(922),rock=[.131,.096,.105],edge=[.30,.213,.16],char=[.051,.045,.063],bone=[.56,.36,.21],fire=[2.1,.48,.032];
 function path(points,radii,col,m=40,n=10){
  let old;
  for(let i=0;i<points.length;i++){
   const p=points[i],axis=unit(sub(points[min(i+1,points.length-1)],points[max(i-1,0)]));
   const up=abs(axis[2])>.95?[0,1,0]:[0,0,1],u=unit(cross(up,axis)),v=cross(axis,u);
   const ring=Array.from({length:n},(_,j)=>add(p,add(mul(u,radii[i]*cos(TAU*j/n)),mul(v,radii[i]*sin(TAU*j/n)))));
   if(old)for(let j=0;j<n;j++){
    const k=(j+1)%n;b.quad(old[j],ring[j],ring[k],old[k],mul(col,.77+.23*random()),m)
   }
   old=ring
  }
 }
 const spike=(p,q,w,c=edge,m=40)=>b.bar(p,q,w,.036,c,8,m);
 b.ell(0,17.6,4,9.4,8.4,14.9,rock,19,40);
 b.ell(0,20.2,-3,10.3,9.8,10.2,char,20,40);
 b.ell(0,22.3,-8,7.5,6.8,7.5,rock,18,40);
 b.ell(0,23.4,-13,6.7,5.37,6.1,rock,18,40);
 b.ell(0,22.1,-17.55,4.35,2.83,4.13,char,14,40);
 b.ell(0,19.57,-16,4.1,1.37,5,rock,15,41);
 b.ell(0,20.21,-16.24,3.62,1.31,4.77,[.23,.032,.008],14,42);
 for(let s of [-1,1]){
  b.ell(2.12*s,22.1,-21.08,.9,.46,.48,char,9,40);
  b.ell(3.87*s,24.39,-17.75,1.46,.54,.69,fire,12,42);
  b.bar([1.63*s,24.52,-18.39],[6.78*s,26.82,-15.86],1.04,.38,edge,8,40);
  b.bar([2*s,24.10,-18.06],[5.3*s,24.98,-17.53],.29,.086,[2.5,1.1,.31],8,42);
  // Swept main horn, antler branches, tusks and cheek plates.
  path([[s*4,26,-11],[s*7.8,29,-10.3],[s*11.6,32.37,-10.7],[s*14.54,36.3,-12.43],[s*15.7,40.2,-15.9],[s*15.48,43.28,-18.7]],[2.66,2.11,1.5,.96,.41,.02],edge,40,13);
  path([[s*9,30,-10.6],[s*10.8,36.3,-9.4],[s*10.17,39.72,-10]],[1.23,.56,.01],rock);
  path([[s*13.5,35,-12],[s*17.88,36,-10.6],[s*20.35,38.72,-10.9]],[1.0,.45,.01],rock);
  path([[s*3.55,18.93,-18],[s*5.05,19.42,-20.8],[s*5.87,21.64,-22.16],[s*5.84,24.84,-22.94]],[1.21,.96,.58,.03],bone,41);
  for(let i=0;i<7;i++)spike([s*(.29+i*.53),21.63,-20.33+i*.15],[s*(.36+i*.58),20.11-(i===5?2.29:random()*.76),-20.86+i*.094],.35,bone);
  for(let i=0;i<6;i++){
   let p=[s*(4.7+.26*i),24.65-i*.94,-13.44+i*.98];
   spike(p,add(p,[s*(6+.46*i),4.22-i*.97,3.64]),2.2,rock);
   spike(add(p,[.6*s,.33,-1.33]),add(p,[s*5.64,3.34-i*.97,1.18]),.22,fire,42)
  }
  for(let i=0;i<3;i++)path([[s*(2+i),19,-16],[s*(3+i),16.6,-15.8],[s*(3+i*1.4),12-i,-13],[s*(2.5+i*2),10.2-i,-10]],[.38,.23,.13,.01],char,41,6);
  for(let j=0;j<2;j++){
   const x=s*(j?6.7:8.17),z=j?12:-6,m=43+j*2+(s>0?1:0);
   b.ell(x,16.25,z,j?4.05:5.08,7,5.1,rock,12,m);
   b.bar([x,14,z],[x*1.14,7.64,z+1.7],3.42,2.45,char,10,m);
   b.bar([x*1.14,8.34,z+1.7],[x*1.16,1.8,z-1.66],2.82,2.06,rock,10,m);
   b.ell(x*1.16,1.85,z-2.26,3.23,2.17,4.17,rock,12,m);
   for(let i=-1;i<=1;i++)spike([x*1.16+1.73*i,1.67,z-4.16],[x*1.16+2.21*i,.24,z-7.44],1.06,bone,m);
   for(let i=0;i<4;i++)spike([x*1.08,10+i*2,z],[x*1.5,11+i*2.5,z+2.1],1.4,rock,m)
  }
  for(let j=0;j<6;j++)for(let i=0;i<7;i++){
   let a=.15+j*.233,z=i*3.62-6.3,h=9.58-.016*z*z;
   let p=[s*h*sin(a),19.3+h*cos(a)-.14*z,z],q=add(p,[s*(2.05+sin(a)*3.56),2.77+3.71*cos(a)-i*.38,5.95]);
   const w=2.11+random();
   spike(p,q,w,random()<.6?char:rock);
   if(j%2===1)spike(add(p,[s*w*.77,w*.55,0]),add(q,[-s*.32,-.77,-1.7]),.25,fire,42)
  }
 }
 for(let i=0;i<11;i++){
  let z=i*2.8-10.6,y=27.75-z*.12-z*z*.016;
  spike([0,y-1,z],[0,y+6.+1.34*sin(i*1.6)-i*.26,z+4.81],2.31,edge);
 }
 path([[0,18,13],[4,16,21],[12,12,28],[22,13,30],[29,17,30],[34,20,27]],[4.25,3.4,2,1.4,.72,.03],rock,47);
 return b
}
// The camera advances down the pass. Pairs of cultivators cross the vanguard.
const clashes=[[4.85,0],[5.64,2.81],[4.12,1.67]];
function duelsAt(t){
 return clashes.map(([period,phase],index)=>{
  const age=(t+phase)%period;
  const x=[7,-42,48][index]+sin(.33*t+index)*11, z=[92,126,123][index]+t*1.21;
  const y=[41,38,34][index]+4.5*cos(t*.64+index*2);
  const d=[22,16,16][index]+4*sin(.64*t+index);
  const P=[x,y+2.77*sin(t*.74),z];
  return {index,age,P,A:[x-d,y+6*sin(t*.83+index),z-4.52],B:[x+d,y-6*sin(t*.83+index),z+3.2]}
 })
}
function beasts(t){
 let a=smooth(0,45,t);
 return [[-49+17*a,0,164-30*a,1.29,-.49+.17*a,0,0,0],[73-11*a,0,197-14*a,1.14,.63,2.3,0,1]]
}


function makeLead(female){
 const b=new Mesh(),rr=seed(female?917:215),silk=female?[.087,.325,.316]:[.06,.106,.181],
 braid=[.038,.027,.037],bronze=female?[.91,.834,.65]:[.77,.463,.197],
 under=female?[.655,.803,.765]:[.125,.149,.19],tie=female?[.15,.72,.623]:[.58,.047,.035],
 gem=female?[.05,.88,.69]:[.88,.21,.078],flesh=female?[.84,.64,.518]:[.72,.48,.339],
 width=female?.9:1.053;
 function smoothGrid(M,N,point,mat,col){
  const grid=[];
  for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){
   let u=i/M,v=j/N,pt=point(u,v),da=sub(point(u+.001,v),point(u-.001,v)),db=sub(point(u,v+.001),point(u,v-.001));
   grid.push([...pt.slice(0,3),...unit(cross(da,db)),...(pt[4]||col),mat,pt[3]||0])
  }
  for(let j=0;j<N;j++)for(let i=0;i<M;i++){
   let k=j*(M+1)+i;for(let l of [k,k+1,k+M+1,k+1,k+M+2,k+M+1])b.data.push(...grid[l])
  }
 }
 // continuous cranium, jaw, orbital hollows, cheeks, nose and lip relief
 const bell=(v,w)=>Math.exp(-v*v/(w*w));
 smoothGrid(80,56,(u,v)=>{
  let a=(u-.5)*TAU,phi=(v-.5)*PI,ry=sin(phi),rx=cos(phi),front=max(0,cos(a));
  let jaw=1-(female?.102:.048)*smooth(.075,-.9,ry);
  let x=sin(a)*rx*.1*jaw,y=1.66+.124*ry,z=.024+cos(a)*rx*(front>0?.099:.12);
  const ap=abs(x);
  z+=front**3*(.014*bell(ry+.74,.27)+.015*bell(x,.015)*bell(ry+.185,.19)+
     .009*bell(x,.011)*bell(ry,.46)+.005*bell(ry-.16,.096)-.006*bell(ry-.035,.12)*bell(ap-.033,.019)+
     .009*bell(ap-.049,.035)*bell(ry+.18,.22)+.013*bell(ry+.49,.17)*bell(x,.042));
  return [x,y,z,0]
 },20,flesh);
 smoothGrid(36,14,(u,v)=>{
   const k=TAU*u,r=.064-.013*sin(PI*v)+.012*v;
   return [r*sin(k),1.409+.206*v,r*cos(k)+.009+.022*v,0]
 },27,flesh);
 for(let i=0;i<4;i++){
   const y=1.428+i*.022;
   b.lathe([[y,.156-i*.017,.135-i*.012,0,.012],[y+.028,.128-i*.012,.131-i*.012,0,.011]],i===2?bronze:silk,42,22)
 }
 
 b.ell(0,1.56,.024,.058,.05,.057,flesh,23,27);
 b.ell(0,1.718,-.012,.108,.09,.106,braid,32,21);
 b.ell(0,1.662,-.026,.102,.119,.11,braid,28,21);
 // Hair swept into a topknot. Individual curved tresses have delayed wind response.
 const bez=(a,b,c,d,t)=>a.map((x,i)=>x*(1-t)**3+3*b[i]*t*(1-t)**2+3*c[i]*t*t*(1-t)+d[i]*t**3);
 function cable(a,h,k,d,r,end,c,m,wind=0,n=9){
  let last;
  for(let j=0;j<=n;j++){
   let t=j/n,p=bez(a,h,k,d,t),v=unit(sub(bez(a,h,k,d,t+.002),bez(a,h,k,d,t-.002)));
   let axis=unit(cross(v,abs(v[0])>.91?[0,1,0]:[1,0,0])),other=cross(v,axis),radius=mix(r,end,t);
   let ring=Array.from({length:6},(_,i)=>[...add(p,add(mul(axis,radius*cos(i*TAU/6)),mul(other,radius*sin(i*TAU/6)))),wind*t*t]);
   if(last)for(let i=0;i<6;i++)b.quad(last[i],ring[i],ring[(i+1)%6],last[(i+1)%6],c,m);
   last=ring
  }
 }
 b.ell(0,1.817,-.035,.067,.06,.067,braid,22,21);
 for(let j=0;j<3;j++)b.ell(0,1.8+j*.013,-.034,.068,.009,.07,j===1?tie:bronze,24,28);
 b.bar([-.146,1.844,-.038],[.156,1.821,-.045],.005,.003,bronze,9,28);
 for(let s of [-1,1]){
  b.ell(s*.09,1.643,.015,.016,.034,.02,flesh,11,21);
  for(let i=0;i<16;i++){
   let l=i/16;
   cable([s*(.012+.074*l),1.766-l*.089,.103-l*.042],[s*(.072+.061*l),1.81-.075*l,.079],
   [s*.096,1.806-l*.087,-.082],[s*.025,1.818,-.055],.009,.007,[.044+.027*rr(),.034,.043],21,0,11)
  }
  for(let i=0;i<4;i++)cable([s*.079,1.73,.072],[s*(.09+.01*i),1.675,.092],[s*.069,1.60,.11],[s*(.082+.013*i),1.57-i*.037,.06],.0036,.0005,braid,21,.067,9);
  if(female){
   for(let j=0;j<5;j++)b.ell(s*(.064+.018*j),1.795+.011*j,-.038,.009,.021,.008,bronze,9,28);
   b.bar([s*.099,1.622,.032],[s*.113,1.544,.025],.002,.0018,bronze,6,28);
   b.ell(s*.113,1.55,.025,.008,.021,.008,gem,9,28)
  }
 }
 for(let j=0;j<(female?45:29);j++){
  let x=rr()-.5;
  cable([x*.085,1.82,-.059],[x*.22,1.805,-.21],[x*.29,1.483,-.16-rr()*.2],
    [x*.274,1.32-(female?.43:.16)*rr(),-.32-.16*rr()],.016+rr()*.003,.0018,[.033+.053*rr(),.029+.02*rr(),.041+.023*rr()],25,.52+rr()*.4,14)
 }
 // Jacquard cuirass. The brocade follows the curvature of the upper body.
 smoothGrid(54,26,(u,v)=>{
  let a=TAU*(u-.5),d=(.151+.057*smooth(.04,.73,v)-.116*smooth(.79,1.03,v))*width;
  return [sin(a)*d,1.0+.51*v,cos(a)*(.118+.037*sin(v*PI)-.05*smooth(.77,1,v))+.018*v,0]
 },23,silk);
 b.lathe([[1.425,.196*width,.14],[1.454,.17*width,.135],[1.499,.113,.105],[1.498,.085,.09],[1.505,.09,.093]], [silk,under,silk,bronze],32,22);
 for(let j=0;j<4;j++)b.lathe([[.935+j*.024,.18*width,.146],[.96+j*.024,.18*width,.147]],j===0||j===3?bronze:braid,28,22);
 b.ell(0,.978,.151,.06,.051,.014,bronze,16,28);b.ell(0,.978,.165,.031,.029,.01,gem,12,22);
 for(let i=0;i<26;i++){
  let a=TAU*i/26;b.ell(.18*width*sin(a),.98,.147*cos(a),.008,.008,.008,bronze,6,22)
 }
 for(let s of [-1,1]){
  let limb=s===1?30:31,arm=s===1?32:33;
  b.bar([s*.1,.89,0],[s*.132,.484,.026],.107,.081,silk,12,limb);
  b.bar([s*.132,.51,.026],[s*.138,.088,-.021],.087,.052,braid,12,limb);
  b.ell(s*.14,.078,.032,.071,.076,.138,braid,12,limb);
  for(let j=0;j<3;j++)b.bar([s*.138,.145+j*.085,-.01],[s*.138,.157+j*.085,-.01],.068+j*.008,.067+j*.008,bronze,12,limb);
  let shoulder=[s*.205*width,1.399,.012],elbow=[s*.306*width,1.155,.064],hand=[s*.296*width,1.165,.355];
  b.bar(shoulder,elbow,.096,.103,silk,24,arm);
  for(let i=0;i<9;i++){
   let a=add(mul(shoulder,.49-.06*i),mul(elbow,.51+.06*i));
   b.bar(a,add(a,[s*.004,-.018,.006]),.104+.008*sin(i*3.),.106,i===2||i===7?bronze:i%2?silk:mul(under,.62),22,arm)
  }
  b.ell(...elbow,.103,.093,.105,silk,18,arm);
  b.bar(elbow,hand,.115,.048,silk,18,arm);
  for(let j=0;j<5;j++){
   let a=add(elbow,[0,0,.061+.043*j]),r=.108-j*.011;
   b.bar(a,add(a,[0,0,.044]),r,r-.011,braid,16,arm);
   b.bar(a,add(a,[0,0,.007]),r+.004,r+.003,bronze,16,arm)
  }
  b.ell(...hand,.048,.046,.078,flesh,12,arm);
  for(let j=0;j<4;j++)b.bar(add(hand,[s*(.024-.014*j),.01,.042]),add(hand,[s*(.025-.014*j),-.025,.097-j*.005]),.01,.008,flesh,7,arm);
  b.bar(add(hand,[-.035*s,.008,.015]),add(hand,[-.05*s,.022,.057]),.015,.012,flesh,8,arm);
  for(let j=0;j<(female?3:5);j++){
   let root=add(shoulder,[s*(.015+j*.015),.026-.035*j,-.013]),rad=(female?.081:.118)-.006*j;
   b.ell(...root,rad,rad*.56,rad*1.12,bronze,18,arm);
   b.ell(...add(root,[0,.01,0]),rad*.975,rad*.56,rad*1.12,silk,18,arm);
   for(let i=0;i<6;i++){
    const a=i*PI/5;
    b.ell(...add(root,[s*sin(a)*rad,.007,cos(a)*rad*1.11]),.008,.009,.008,bronze,7,arm)
   }
  }
  cable([s*.079,1.525,.058],[s*.174,1.46,.115],[s*.019,1.24,.184],[-s*.126,1.02,.071],.021,.019,under,22);
  cable([s*.079,1.526,.064],[s*.174,1.46,.132],[s*.019,1.24,.202],[-s*.126,1.02,.084],.005,.005,bronze,22);
  for(let i=0;i<2;i++)smoothGrid(5,24,(u,v)=>{
   let h=.61+.21*i;
   return [s*(.13+.105*v+.065*sin(v*6)+.052*u),1.01-h*v-.015*sin(u*PI),-.09-.42*v-.112*sin(v*5)*u,v*v]
  },24,i?tie:bronze)
 }
 // Flaring split coat with ten folds and gold piping.
 for(let j=0;j<2;j++)smoothGrid(64,28,(u,v)=>{
  let a=TAU*(u-.5),r=(.164+.165*v+.036*cos(a*11+v)*v)*width*(j?.96:1);
  return [r*sin(a),.97-v*(j?.84:.733)+.096*v*v*cos(a*2),r*cos(a)*.81-.14*v*v,v, v>.928&&v<.98?bronze:j?under:silk]
 },26,silk);
 const a=[.309,1.58,-.187],dir=[-.663,-1.05,-.082],point=v=>add(a,mul(dir,v));
 if(!female){
  b.bar(a,point(1.18),.036,.024,braid,12,22);
  b.bar(point(-.232),a,.022,.023,braid,14,22);
  for(let j of [-.232,-.19,-.16,-.13,-.1,-.07,-.04,0,.026,.052,.33,.89,1.146,1.18])b.bar(point(j),point(j+.011),j<0?.025:.045,j<0?.025:.044,bronze,14,22);
  b.bar(add(a,[-.109,.066,0]),add(a,[.109,-.066,0]),.026,.026,bronze,12,22);
  b.ell(...point(-.246),.032,.04,.032,bronze,20,22);
  b.ell(...add(point(-.246),[0,0,-.025]),.019,.018,.014,gem,16,22);
  cable(point(-.246),[.528,1.748,-.28],[.61,1.574,-.25],[.54,1.39,-.27],.013,.003,tie,24,.34)
 }else{
  for(let j=0;j<3;j++){
   let prev;
   for(let l=0;l<=36;l++){
    let a=l*TAU/36,r=.20+j*.016,p=[r*cos(a),1.294+r*sin(a),-.163];
    if(prev)b.bar(prev,p,.006,.006,j===1?gem:bronze,6,22);prev=p
   }
  }
 }
 return b
}

function makeSoldier(lite=false){
 let b=new Mesh(),n=lite?6:24;
 // Separate left & right weighted limbs, knees, boots, bracers and coat panels.
 for(let i of [-1,1]){
  let m=i<0?2:3;
  b.bar([i*.10,.85,0],[i*.22,.44,i*.06],.11,.092,dark,6,m);
  b.bar([i*.22,.45,i*.06],[i*.255,.05,i*.13],.089,.065,wood,6,m);
  if(!lite)b.ell(i*.255,.064,i*.13+.055,.08,.072,.158,dark,8,m);
  let a=[i*.183,1.41,.08],e=[i*.36,1.17,.18],h=[i*.43,1.24,.5],j=i<0?4:5;
  b.bar(a,e,.101,.116,blue,9,j);b.bar(e,h,.118,.055,dark,9,j);
  if(!lite){
   for(let f=0;f<3;f++){
    let A=[i*(.19+f*.037),1.407-f*.049,.083+f*.016],B=add(A,[i*.042,-.05,.016]);
    b.bar(A,B,.124,.133,dark,12,j);
    b.bar(B,add(B,[0,-.012,0]),.134,.13,gold,12,j);
    b.ell(B[0],B[1]+.023,B[2]-.122,.014,.014,.008,gold2,6,j)
   }
   b.bar(e,[i*.372,1.181,.234],.124,.103,cloth,10,j);
   b.bar([i*.372,1.181,.234],[i*.378,1.19,.26],.105,.104,gold,10,j);
   b.bar([i*.401,1.21,.365],h,.084,.057,wood,8,j);
   b.bar([i*.425,1.227,.46],h,.069,.061,gold,8,j);
   b.ell(...h,.056,.064,.089,skin,7,j);
   b.ribbon([i*.105,1.54,-.018],[i*.043,-.065,-.105],.065,7,blue,0);
   b.ribbon([i*.126,.99,-.132],[i*.047,-.062,-.11],.098,9,i<0?cloth:blue,0)
  }
 }
 if(lite)b.lathe([[.17,.35,.29,0,-.18,.87],[.23,.34,.27,0,-.167,.83],[.59,.247,.204,0,-.07,.33],[.94,.16,.14]], [dark,blue,blue],n,0,.105);
 else{
  const hem=[[.144,.3,.234,0,-.22,.81],[.17,.302,.235,0,-.22,.81],[.214,.309,.237,0,-.211,.79],[.232,.313,.237,0,-.208,.781],[.25,.311,.236,0,-.201,.77],[.276,.31,.233,0,-.192,.74],[.41,.29,.22,0,-.124,.55],[.575,.261,.197,0,-.07,.31],[.75,.214,.189,0,-.038,.14],[.945,.17,.15]];
  b.lathe(hem,[gold,blue,gold,dark,gold,blue,blue,blue,blue],32,0,.136);
  for(let sign of [-1,1]){
   b.ribbon([.091*sign,1.005,-.145],[.016*sign,-.063,-.047],.061,12,dark);
   b.ribbon([.083*sign,1.015,-.149],[.016*sign,-.063,-.047],.014,12,gold);
   b.bar([.03*sign,1.51,.024],[.198*sign,1.391,-.032],.051,.041,dark,10);
   b.ribbon([.048*sign,1.49,-.03],[.031*sign,-.042,-.083],.047,9,[.37,.065,.046])
  }
 }
 b.lathe([[.91,.185,.16],[.95,.188,.16],[1.03,.164,.147],[1.26,.193,.166,0,.052],[1.4,.25,.15,0,.074],[1.47,.15,.1,0,.096],[1.53,.076,.07,0,.108]], [gold,dark,blue,blue,blue,cloth],n);
 b.lathe([[1.49,.06,.065,0,.115],[1.58,.092,.101,0,.133],[1.68,.107,.123,0,.124],[1.75,.08,.078,0,.119],[1.78,.008,.01,0,.1]],[skin,skin,hair,hair],n);
 b.lathe([[1.53,.078,.053,0,.038],[1.63,.124,.12,0,.078],[1.73,.109,.11,0,.097],[1.78,.04,.052,0,.1],[1.795,.056,.053,0,.08],[1.86,.06,.064,0,.08],[1.89,0,0,0,.08]],[hair,hair,hair,gold,hair,hair],n);
 if(!lite){
  b.bar([-.085,1.79,.086],[.088,1.80,.086],.008,.012,gold2);
  b.ribbon([.01,1.81,.05],[.013,-.04,-.084],.07,8,hair);
  b.ribbon([-.05,1.70,.07],[-.019,-.03,-.079],.06,9,hair);
  // Bound hair, crossing straps, scabbard, bronze disc and suspended jade drops.
  for(let j=-3;j<=3;j++)b.ribbon([j*.018,1.745,-.024],[.013+j*.003,-.048-j*.001,-.049],.069,8+(j%3),hair);
  b.bar([-.154,1.443,-.024],[.138,1.008,-.112],.024,.019,wood);
  b.bar([.18,1.385,-.049],[-.097,.98,-.134],.02,.016,gold);
  for(let i of [-1,1]){
   b.bar([i*.08,1.453,.091],[i*.298,1.356,.117],.103,.095,blue,12);
   b.bar([.143*i,.97,-.093],[.167*i,.752,-.163],.011,.008,gold);
   b.ell(.167*i,.765,-.17,.034,.055,.022,[.163,.47,.427],7);
   b.ribbon([.167*i,.737,-.172],[i*.007,-.034,-.033],.047,7,[.47,.079,.044])
  }
  for(let j=0;j<24;j++){
   let a=j*TAU/24;
   b.ell(.185*cos(a),.993,.16*sin(a),.012,.013,.012,gold2,5)
  }
  for(let j=0;j<11;j++){
   let x=(j-5)*.012;
   b.ribbon([x,1.739,-.015],[x*.071,-.041-.004*cos(j),-.031],.041,12+(j%4),hair);
  }
  for(let i of [-1,1]){
   b.ell(.107*i,1.634,.122,.019,.045,.022,skin,8);
   b.ell(.098*i,1.695,.145,.023,.041,.091,hair,7);
   b.ell(.043*i,1.665,.233,.024,.006,.007,hair,7);
   b.ell(.045*i,1.685,.229,.033,.007,.007,hair,7);
   b.bar([i*.03,1.465,-.028],[i*.191,1.411,-.073],.022,.031,gold,9);
   for(let j=0;j<4;j++)b.bar([i*(.405+j*.013),1.243,.551],[i*(.407+j*.013),1.218,.582],.011,.009,skin,6,i<0?4:5);
  }
  b.ell(0,1.642,.245,.015,.022,.013,skin,7);
  b.ell(0,1.609,.238,.022,.004,.006,wood,7);
  b.ell(0,.99,-.158,.074,.064,.023,gold,10);
  b.ell(0,.99,-.177,.048,.043,.016,dark,9);
  let start=[.28,1.556,-.147],dir=[-.73,-1,-.16],pt=u=>add(start,mul(dir,u));
  b.bar(pt(0),pt(1.145),.038,.03,dark,10);
  for(let j of [0,.022,.26,.28,.69,.99,1.09,1.14])b.bar(pt(j),pt(j+.016),.04,.04,gold,10);
  b.bar(pt(-.22),pt(0),.023,.024,wood,10);
  b.ell(...pt(-.23),.038,.038,.033,gold,8);
  for(let j=1;j<=8;j++)b.bar(pt(-.023*j),pt(-.023*j+.006),.025,.025,gold,8);
  b.bar(add(start,[-.084,.064,0]),add(start,[.084,-.064,0]),.026,.026,gold2,8);
  b.ribbon(pt(-.21),[.033,-.03,-.044],.043,10,[.54,.078,.045]);
 }
 return b
}
function makeJunk(){
 let b=new Mesh();
 const H=(z)=>pow(abs(z/14),3)*2.4,R=z=>3.7*sqrt(max(0,1-pow(z/14,2)));
 for(let s of [-1,1]){
  for(let i=0;i<28;i++){
   let z=i-14,side=(x,w,h)=>[s*R(x)*w,H(x)+h,x],levels=[[.08,-3.8],[.76,-2.3],[.9,-1.15],[.94,-.98],[1,-.27],[1.03,-.09],[1.03,.12],[.96,.19]];
   for(let j=1;j<levels.length;j++)b.quad(side(z,...levels[j-1]),side(z+1,...levels[j-1]),side(z+1,...levels[j]),side(z,...levels[j]),[dark,wood,gold,wood,dark,gold,wood][j-1]);
   b.quad(side(z,0,.13),side(z,1,.13),side(z+1,1,.13),side(z+1,0,.13),wood);
   b.bar(side(z,.98,.8),side(z+1,.98,.8),.051,.051,gold,4);
   b.bar(side(z,.98,.08),side(z,.98,.85),.065,.077,wood,4);
   if(i%2==0){
    b.bar(side(z,.15,-3.6),side(z,.95,-.4),.064,.1,gold,5);
    b.box(...side(z,.995,-.61),.15,.24,.46,light,7);
    b.bar(side(z,1.03,0),side(z,1.26,.25),.18,.13,dark,6)
   }
  }
  for(let end of [-1,1]){
   let pts=[[s*2.7,1,end*9],[s*2.05,2.1,end*12],[s*.85,3.8,end*14],[s*.33,5.2,end*15.4],[s*.11,5.47,end*16.7]];
   for(let j=1;j<5;j++)b.bar(pts[j-1],pts[j],.52-.093*j,.48-.091*j,gold,7)
  }
 }
 for(let level=0;level<3;level++){
  let y=.25+level*1.57,w=2.55-level*.48,z=-5.7;
  b.box(0,y+.6,z,w*1.7,1.3,w*2.15,wood);
  for(let i of [-1,1]){
   for(let j=-2;j<=2;j++){
    b.box(i*w*.858,y+.77,z+j*w*.36,.05,.61,w*.23,light,7);
    b.box(j*w*.29,y+.77,z+i*w*1.08,w*.18,.61,.05,light,7)
   }
   for(let j of [-1,1])b.bar([i*w*.9,y,z+j*w*1.09],[i*w*.9,y+1.42,z+j*w*1.09],.09,.1,red);
  }
  for(let i=0;i<24;i++){
   const roof=(a,v)=>{let x=cos(a*TAU/24),q=sin(a*TAU/24),r=w*(1.45-v*.84),k=1/max(abs(x),abs(q));
    return [x*r*k,y+1.26+.72*v*v+.45*pow(abs(x*q)*2,5)*(1-v),z+q*r*k*1.15]};
   for(let v=0;v<1;v+=.5)b.quad(roof(i,v),roof(i+1,v),roof(i+1,v+.5),roof(i,v+.5),dark);
   b.bar(roof(i,0),roof(i+1,0),.063,.06,gold,4)
  }
 }
 for(let [z,h,w] of [[1,12,4.6],[8,9.8,3.3],[-10,8,2.7]]){
  b.bar([0,0,z],[0,h+.86,z],.157,.08,wood);
  b.ribbon([0,h+.63,z],[-.3,-.042,-.33],.63,9,red);
  for(let s of [-1,1]){
   let at=(i,j)=>[s*(.08+w*j*(1-.48*i*i)),h*(.15+i*.806)+j*i*.95,z+j*2.01+sin(i*PI)*.93,j*.24];
   for(let j=0;j<8;j++){
    let v=j/8;b.quad(at(v,0),at(v,1),at(v+.125,1),at(v+.125,0),red);
    b.bar(at(v,0).slice(0,3),at(v,1).slice(0,3),.068,.06,wood,5);
   }
   b.bar(at(1,0).slice(0,3),at(1,1).slice(0,3),.068,.041,gold);
   b.bar([0,h,z],[s*3.12,0,z-3],.032,.032,wood,4)
  }
 }
 return b
}
function flag(){
 let b=new Mesh();b.bar([0,-.2,0],[0,4.65,0],.054,.03,wood);b.bar([0,4.56,0],[0,5.06,0],.1,0,gold);
 for(let i=0;i<12;i++){
  const point=(j,v)=>[j*.211,4.42-v*1.36-j*.033+.1*sin(j*.48)+v*v*(j===12?-.45:0),sin(j*.5)*.2,j/12];
  for(let [v,u,c] of [[0,.05,gold],[.05,.1,dark],[.1,.13,gold],[.13,.88,(i===1||i===10)?wood:[.37,.055,.04]],[.88,.93,dark],[.93,1,gold]])b.quad(point(i,v),point(i+1,v),point(i+1,u),point(i,u),c)
 }
 b.ribbon([2.45,4.01,0],[.18,-.027,0],.19,8,red);return b
}
function ground(){
 let b=new Mesh();
 for(let j=-36;j<144;j++)for(let i=-65;i<65;i++){
  let p=(x,z)=>[x*1.36,terrain(x*1.36,z*1.36),z*1.36];
  b.quad(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),cloth,1)
 }
 return b
}
function rock(){
 let b=new Mesh();b.lathe([[-.4,.53,.58],[-.03,.72,.5],[.4,.52,.39,.16,.1],[.62,.23,.34,-.13,.16],[.65,0,0]],[[.14,.11,.106],[.255,.208,.197],[.225,.21,.2],[.33,.302,.26]],6,8,.26);return b
}
function ball(){
 const b=new Mesh();
 function pt(i,j){
  let a=i*TAU/88,h=j*PI/56,y=sin(h),r=cos(h)*(1+.033*sin(12*a+15*h)+.024*sin(31*a-17*h)+.025*sin(33*h+5*a));
  return [cos(a)*r,y*.96,sin(a)*r]
 }
 for(let i=0;i<88;i++)for(let j=-28;j<28;j++)b.quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),[1,0,0],6);
 // Variable-width orbiting strips and forked streamers, with real depth occlusion.
 for(let j=0;j<38;j++){
  const height=.86*sin(j*4.17),phase=j*2.4,length=1.8+1.36*sin(j*8.2),spin=.23+.17*cos(j*1.09);
  function knot(i,w){
   let x=i/52,a=phase+x*length,y=height+.073*sin(4*a+j)+.05*sin(7*a+3*j)+.171*(x-.5);
   let r=sqrt(max(0,1-y*y))*(.96+.405*pow(sin(x*PI),.91)+.066*sin(a*13+j));
   let thick=sin(x*PI)*(.046+.038*sin(j*1.25)+.012*sin(a*17.));
   return [(r+w*thick*.83)*cos(a),y+w*thick,(r+w*thick*.83)*sin(a),spin]
  }
  for(let i=0;i<52;i++)b.quad(knot(i,-1),knot(i,1),knot(i+1,1),knot(i+1,-1),[1,0,0],6)
 }

 return b
}
function hound(){
 const b=new Mesh(),fire=[1,.32,.035];
 b.ell(0,1.01,.03,.305,.39,.85,fire,13,9);b.ell(0,1.19,.44,.355,.456,.52,fire,10,9);
 b.bar([0,1.17,.42],[0,1.5,.88],.36,.218,fire,12,9);
 const black=[.041,.02,.032],ivory=[.99,.64,.34],mouth=[.32,.012,.004],obs=[.114,.048,.039];
 // Split jaw, palate, nose, exposed incisors.
 b.ell(0,1.48,.89,.291,.256,.307,fire,14,9);
 b.bar([0,1.488,1.005],[0,1.439,1.384],.196,.107,fire,14,9);
 b.ell(0,1.466,1.385,.122,.079,.075,black,11,7);
 b.ell(0,1.318,1.14,.18,.158,.12,black,10,7);
 b.ell(0,1.283,1.255,.124,.093,.067,mouth,10,7);
 b.bar([0,1.34,1.007],[0,1.142,1.318],.141,.073,obs,10,7);
 b.ell(0,1.22,1.268,.083,.04,.132,mouth,9,7);
 for(let i=-3;i<=3;i++)b.bar([i*.022,1.365,1.393],[i*.021,1.31+.013*(i%2),1.39],.016,.001,ivory,6,7);
 for(let j=0;j<5;j++){
  let y=1.65+.043*j,z=.94-.145*j;
  b.bar([0,y,z],[0,y+.244,z-.426],.132,.003,fire,7,9);
 }
 b.bar([0,1.1,-.56],[0,1.4,-1.13],.124,.14,fire,7,9);b.bar([0,1.4,-1.13],[0,1.37,-1.85],.14,.001,fire,7,9);
 for(let s of [-1,1]){
  b.bar([s*.161,1.619,.862],[s*.299,1.929,.627],.139,.002,fire,8,9);
  b.bar([s*.203,1.686,.938],[s*.295,1.909,.658],.062,.002,black,8,7);
  b.bar([s*.08,1.506,1.163],[s*.251,1.6,1.063],.058,.072,black,9,7);
  b.bar([s*.117,1.532,1.188],[s*.226,1.589,1.115],.027,.016,[2.,1.25,.48],8,7);
  b.bar([s*.06,1.583,1.147],[s*.314,1.724,.941],.061,.018,fire,8,9);
  b.bar([s*.047,1.457,1.439],[s*.078,1.49,1.437],.014,.019,[.41,.04,.009],6,7);
  b.bar([s*.094,1.383,1.367],[s*.099,1.232,1.407],.031,.001,ivory,8,7);
  b.bar([s*.066,1.183,1.339],[s*.076,1.278,1.355],.023,.001,ivory,7,7);
  for(let i=0;i<4;i++){
   let z=1.323-i*.042;
   b.bar([s*(.111+i*.01),1.372,z],[s*(.112+i*.01),1.301,z+.008],.021,0,ivory,7,7);
   b.bar([s*.226,1.55-i*.078,.894],[s*(.475-i*.026),1.55-i*.114,.412],.109,.001,fire,8,9);
  }
  for(let j=0;j<18;j++){
   let a=j*2.39996, y=1.252+.357*cos(a),x=.267+.126*sin(a),z=.54-j*.016;
   b.bar([s*x,y,z],[s*(x+.154),y+.23*cos(a),z-.55-.1*sin(a)],.106,.001,fire,7,9)
  }
  for(let leg of [-1,1]){
   let a=[s*.19,1,leg*.505],k=[s*.22,.51,leg*.33],f=[s*.24,.107,leg*.61],m=10+(leg===s?1:0);
   b.bar(a,k,.157,.093,fire,7,m);b.bar(k,f,.09,.058,fire,7,m);b.ell(...f,.108,.083,.151,fire,8,m);
   for(let i=-1;i<2;i++)b.bar(add(f,[i*.055,.016,.096]),add(f,[i*.058,-.044,.235]),.029,.001,ivory,6,m)
  }
 }
 return b
}
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in vec2 attribs;
layout(location=4) in vec4 obj;
layout(location=5) in vec4 motion;
uniform vec3 eye,forward,rightV,upV;
uniform vec2 scale;
uniform float t;
out vec3 wp,nrm,base,local;
flat out float matId;
flat out float role;
out float utter;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 float m=attribs.x,wt=attribs.y,a=motion.x,cycle=motion.y+t*10.7;
 vec3 q=pos;
 role=motion.w;utter=0.;
 if(m>=40.){
  float beat=t*1.79+motion.y;
  float mask=smoothstep(6.,17.,q.y);
  float roar=smoothstep(.68,1.,cos((t-11.6)*.3927+motion.y));
  q.x+=.66*mask*sin(beat-.6);
  q.y+=.55*mask*cos(beat*2.+.49);
  if(m>=43.&&m<=46.){
   float dir=(m==43.||m==46.)?1.:-1.;
   q.z+=dir*2.4*sin(beat)*(1.-smoothstep(2.,18.,pos.y));
   q.y+=max(0.,-dir*cos(beat))*2.22*(1.-mask);
  }
  if(m==41.)q.y-=(.41+roar*2.78)*smoothstep(10.,19.,-q.z);
  if(m==47.)q.x+=sin(t*1.61-q.z*.19)*4.*smoothstep(13.,31.,q.z);
  float jaw=smoothstep(5.,13.,-pos.z);
  q.y+=jaw*(roar*2.81+.32*cos(beat));
  q.x+=jaw*1.42*sin(.73*t+motion.y);
  mat2 spin=rot(-a);q.xz=spin*q.xz;
  wp=q*obj.w+obj.xyz;local=pos;nrm=normal;nrm.xz=spin*normal.xz;base=color;matId=m;
  vec3 delta=wp-eye;float depth=dot(delta,forward);
  gl_Position=vec4(vec2(dot(delta,rightV),dot(delta,upV))*scale,depth*1.00027-.12,depth);
  return;
 }
 if(m>=20.){
  vec3 N=normal;
  // Step phase follows distance travelled. Compress the planted leg under load.
  float gait=t*(7.17+.28*role)+smoothstep(12.,25.,t)*5.45+role*2.18+.19*sin(t*2.26+role);
  float power=motion.z;
  float turn=motion.y;
  float side=role<.5?1.:-1.;
  float rise=power*(.021-.032*cos(gait*2.-.32));
  if(m==30.||m==31.){
   float d=m==30.?1.:-1.;
   float sw=sin(gait)*d,air=smoothstep(-.29,.85,cos(gait)*d);
   float hip=power*(-.292*sw-.36*air-.076);
   float knee=power*(.17+.83*air*(1.-.53*sw));
   float shin=1.-smoothstep(.433,.543,pos.y);
   float bend=shin*knee;
   q.yz=rot(bend)*(q.yz-vec2(.497,.026))+vec2(.497,.026);
   q.yz=rot(hip)*(q.yz-vec2(.88,0.))+vec2(.88,0.);
   N.yz=rot(hip+bend)*N.yz;
   float pin=shin*(1.-air)*(1.-smoothstep(.09,.48,pos.y));
   q.y-=pin*(rise+.79*(1.-cos(hip+knee*.49)));
   q.x+=.018*air*d;
  }else if(m==32.||m==33.){
   float dir=m==32.?1.:-1.;
   float elbow=power*(.08+.19*dir*sin(gait-.66))*smoothstep(.085,.22,pos.z);
   q.yz=rot(elbow)*(q.yz-vec2(1.155,.064))+vec2(1.155,.064);
   float ang=dir*sin(gait-.22)*.60*power+.095+.29*turn;
   q.yz=rot(ang)*(q.yz-vec2(1.40,.012))+vec2(1.4,.012);
   N.yz=rot(ang+elbow)*N.yz;
   q.x+=dir*.037*power*(.5+.5*cos(gait))*smoothstep(.0,.21,pos.z);
  }
  q.y+=rise;
  if(m==24.||m==25.||m==26.){
   float w=gait-wt*2.84+pos.x*4.3;
   q+=wt*vec3(.047*sin(w)+.043*cos(t*3.15+role),.049*cos(2.*w)*power+.021*sin(t*5.+wt),-.095+.059*sin(w*.83));
   if(m==26.)q.z+=power*wt*.17*sin(gait-.43*wt)*clamp(pos.x*6.,-1.,1.);
  }
  if(m==20.||m==21.||m==25.||(m==28.&&pos.y>1.54)){
   float head=side*turn*1.01+.032*sin(t*3.1)+.096*power*sin(gait-.21)*turn;
   float nod=.028*sin(gait-.43)*power+.024*cos(3.2*t)-.028*turn;
   q.yz=rot(nod)*(q.yz-vec2(1.56,.022))+vec2(1.56,.022);
   q.xz=rot(-head)*(q.xz-vec2(0.,.022))+vec2(0.,.022);
   N.yz=rot(nod)*N.yz;N.xz=rot(-head)*N.xz;
   utter=smoothstep(.45,.99,turn)*(.35+.20*sin(23.*t)+.14*cos(33.*t));
   if(m==20.)q.y-=.006*utter*(1.-smoothstep(1.586,1.635,pos.y))*smoothstep(.047,.103,pos.z);
  }
  if(m!=30.&&m!=31.){
   float twist=smoothstep(.85,1.4,pos.y)*(-.159*power*sin(gait-.21)+turn*side*.67);
   q.xz=rot(-twist)*q.xz;N.xz=rot(-twist)*N.xz;
   q.z+=max(0.,pos.y-.93)*power*(.127+.041*sin(gait));
   q.y+=max(0.,pos.y-1.)*.009*cos(5.2*t);
   float lean=.046*power*cos(gait-.18)*smoothstep(.85,1.35,pos.y);
   q.xy=rot(lean)*(q.xy-vec2(0.,.93))+vec2(0.,.93);N.xy=rot(lean)*N.xy;
  }
  q.x+=.028*power*sin(gait-.56)*smoothstep(.1,.99,pos.y);
  q.xz=rot(-a)*q.xz;N.xz=rot(-a)*N.xz;
  wp=q*obj.w+obj.xyz;local=pos;nrm=N;base=color;matId=m;
  vec3 delta=wp-eye;float depth=dot(delta,forward);
  gl_Position=vec4(vec2(dot(delta,rightV),dot(delta,upV))*scale,depth*1.00027-.12,depth);
  return;
 }
 if(m==0.&&pos.y<.96&&wt>0.&&abs(pos.x)<.47){
   q.y+=wt*.065*sin(pos.x*18.+motion.y+1.7*t);
   q.x+=wt*.06*sin(7.*pos.y+motion.y+t*6.);
 }
 float run=motion.z;
 if(m>1.5&&m<5.5){
   float side=m==2.||m==4.?-1.:1.;
   float swing=run*sin(cycle)*side;
   if(m<3.5){
     float d=max(.9-pos.y,0.);q.z+=swing*.58*d;
     q.y+=max(0.,cos(cycle)*side)*.24*d*run;
   }else{
     float h=pos.z-.05;
     q.y+=h*(.52-swing*.75+.46*sin(cycle*.34));
     q.z+=h*(.15-swing*.33);
   }
 }
 if(m>9.5){
   float t0=t*17.+motion.y+3.14159*(m-10.);
   q.z+=sin(t0)*.56*(1.-pos.y);
   q.y+=max(0.,cos(t0))*.56*(1.-pos.y);
 }
 if(m>=9.)q.x+=.008*max(pos.y-1.,0.)*sin(t*21.+pos.z*27.);
 float wave=motion.y-t*5.+wt*6.+q.x*.35;
 q.x+=wt*(.144*sin(wave)+.099);
 q.y+=wt*.09*cos(wave*1.33);
 q.z+=wt*(.21*sin(wave)-.1);
 if(m==6.){
   a+=t*(wt>.001?wt:.062);
   q.xz=pos.xz*(1.+.022*sin(9.*pos.y+3.*pos.x+t*1.86));
   q.y=pos.y+.032*sin(pos.x*7.+pos.z*4.+t*1.3);
 }
 if(m<5.5&&m!=1.&&motion.z>0.){
   float bend=max(q.y-.86,0.);
   q.z+=bend*(.12+.049*sin(cycle))*run;
   q.x+=bend*.066*sin(cycle*.5)*run;
   q.y+=bend*.03*sin(cycle*2.)*run;
   if(motion.w==1.){
    q.x*=.876;
    if(pos.y>1.17&&pos.y<1.508)q.x*=.91;
    if(wt>=.08&&pos.y>1.115&&length(pos.xz)<.77){q.z-=.245*wt;q.y-=.3*wt;}
   }else if(motion.w==2.)q.x*=1.14;
   if(motion.w==3.)q.y*=1.065;
 }
 mat3 r=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
 wp=r*q*obj.w+obj.xyz;
 local=pos;nrm=r*normal;base=color;matId=m;
 if(m<5.5&&color.b>color.r*1.25){
   if(motion.w==1.)base=vec3(.173,.325,.315);
   if(motion.w==2.)base=vec3(.37,.307,.259);
   if(motion.w==3.)base=vec3(.278,.15,.153);
 }
 vec3 d=wp-eye;
 float z=dot(d,forward);
 gl_Position=vec4(vec2(dot(d,rightV),dot(d,upV))*scale,z*1.00027-.12,z);
}`;
const fs=`#version 300 es
precision highp float;
in vec3 wp,nrm,base,local;
flat in float matId;
flat in float role;
in float utter;
uniform sampler2D twins;
uniform vec3 eye,cutPoint,pulse;
uniform vec4 feet[14];
uniform vec3 lights[4];
uniform float t,cutAge,haze;
uniform sampler2D earth,grain;
out vec4 outColor;
float noiseAt(vec2 v){return texture(grain,v*.00390625).r;}
float fbm(vec2 p){
 vec2 q=p;float a=.5,f=0.;
 for(int i=0;i<5;i++){f+=a*noiseAt(q);q=mat2(1.66,1.23,-1.23,1.66)*q+7.;a*=.5;}
 return f;
}
void main(){
 float id=matId,dst=length(eye-wp);
 vec3 v=normalize(eye-wp),n=normalize(nrm),c=base;
 float diff=max(0.,dot(n,normalize(vec3(.4,.42,.84))));
 float rim=pow(max(0.,1.-abs(dot(v,n))),3.);
 vec3 warm=vec3(1.,.72,.42),cool=vec3(.57,.72,.95);
 if(id>=40.){
  vec2 st=local.xy+local.zy*vec2(.51,.36);
  float grainy=fbm(st*.96);
  float stone=texture(earth,st*.224).r;
  float fleck=smoothstep(.53,.75,grainy);
  float seam=pow(max(0.,1.-abs(fbm(st*.24+grainy*.27)-.56)*9.3),5.);
  float lit=.45+.35*sin(.9*t+local.y*.18);
  c=base*(.32+1.58*stone+.63*diff+.31*fleck);
  c+=vec3(.63,.123,.03)*seam*lit*smoothstep(5.,16.,local.y);
  c+=vec3(.97,.48,.19)*rim*(.28+.34*grainy)*max(.14,n.y*.71+.28);
  if(id==42.)c=base*(.97+.22*sin(t*4.+local.z));
  c+=pulse*.07;
 }else if(id>=20.){
  float alt=step(.5,role);
  float spec=0.;
  if(id==20.){
   vec2 st=vec2(.5-local.x*(4.52+11.4*abs(local.x)),(1.767-local.y)*4.59);
   vec2 uv=vec2(st.x+.005,st.y+mix(-.009,.002,alt));
   float blink=1.-smoothstep(.022,.092,abs(mod(t+alt*1.37,3.94)-2.27));
   float eyes=mix(.353,.378,alt);
   float lid=(1.-smoothstep(.028,.079,abs(uv.y-eyes)))*(1.-smoothstep(.063,.11,abs(abs(uv.x-.501)-.175)));
   uv.y+=blink*sign(uv.y-eyes)*lid*.049;
   float lips=.782+.009*alt;
   float aperture=abs(uv.y-lips+.017*pow(abs(uv.x-.5)*6.,2.));
   uv.y-=sign(uv.y-lips)*min(aperture,utter*.028)*exp(-pow(abs(uv.x-.5)*6.,3.)-aperture*24.);
   c=texture(twins,(clamp(uv,vec2(.007),vec2(.993))+vec2(alt,0.))*.5).rgb;
   c=mix(c,vec3(.125,.031,.032),smoothstep(.92,1.,1.-aperture*2.)*utter*(1.-smoothstep(.04,.13,abs(uv.x-.5))));
   c=mix(base,c,smoothstep(.035,.083,local.z)*(1.-smoothstep(.445,.535,abs(uv.x-.5))));
   c*=vec3(1.045,1.013,.99);
   c*=1.-.34*(1.-smoothstep(1.538,1.596,local.y));
  }else if(id==27.){
   c*=.45+.36*smoothstep(1.495,1.585,local.y);
  }else if(id==23.||id==26.){
   vec2 st=id==23.?vec2(.5+local.x*2.32,(1.478-local.y)*2.22):vec2(.5+local.x*1.56,(.98-local.y)*1.16);
   vec3 embroidery=texture(twins,(clamp(st,.006,.994)+vec2(alt,1.))*.5).rgb;
   c=id==23.?embroidery:mix(base,embroidery,.21+.32*smoothstep(.61,.86,st.y));
   c*=1.+.076*sin(95.*local.x+2.6*sin(11.*local.y));
   spec=pow(embroidery.r,2.)*.54;
  }else if(id==21.||id==25.){
   c=base*(.87+.32*sin(local.x*943.+112.*local.y+74.*local.z));
   spec=.19;
  }else spec=base.r>.61?.72:.12;
  float key=abs(dot(n,normalize(vec3(-.42,.72,-.51))));
  if(id==20.)key=.43+max(0.,dot(n,normalize(vec3(-.33,.65,-.68))))*.45;
  c*=vec3(.48,.54,.63)+vec3(.59,.46,.32)*key+vec3(.13,.09,.04)*max(n.y,0.);
  c+=warm*spec*pow(max(0.,abs(dot(n,normalize(v+vec3(-.49,.65,-.41))))),14.);
  c+=warm*rim*(id==20.?.065:.22);
  if(id==20.)c+=vec3(.036,.023,.016)*smoothstep(.068,.103,local.z);
  if(id==21.||id==25.)c+=vec3(.13,.116,.139)*pow(max(0.,dot(v,normalize(vec3(n.x,.28,n.z)))),7.);
  if(id==22.||id==28.)c*=.94+.117*noiseAt(local.xy*311.);
  c+=pulse*.28*exp(-dst*.13);
 }else if(id==6.){
  n=normalize(local);
  vec2 uv=vec2(local.x-.47*local.z,local.y+.26*local.z)*3.3;
  float u=t*.13;
  vec2 w=vec2(fbm(uv+vec2(u,-u)),fbm(uv+3.71-u));
  vec2 seam=uv+2.61*w;
  float f=fbm(seam*1.76+vec2(-u,u*.26));
  float g=fbm(vec2(seam.x*.72,seam.y*2.34)+vec2(1.13*f,u));
  float vein=pow(max(0.,1.-abs(g-.48)*6.6),3.);
  float vein2=pow(max(0.,1.-abs(f-.58)*8.),5.);
  float density=clamp((f-.18)*1.77,0.,1.);
  c=vec3(.036,.009,.016)+density*vec3(.152,.003,.006)+vein*vec3(.57,.089,.018)*(.21+f)+vein2*vec3(.85,.236,.086)*g;
  c*=.54+.67*max(0.,dot(n,normalize(vec3(-.5,.84,-.53))));
  if(length(local)>1.025)c*=vec3(.54,.4,.56);
  c+=vec3(.31,.046,.018)*smoothstep(.51,.78,noiseAt(uv*3.1))*density*density;
  vec3 r=wp-cutPoint;
  float slash=abs(r.x-.38*r.y+.2*sin(r.y*1.8))+.05*abs(r.y)+.012*dot(r,r);
  if(cutAge>0.&&cutAge<1.45)c+=vec3(1.8,1.52,1.)*exp(-slash*(1.1+cutAge*3.))*max(0.,1.6-cutAge);
 }else if(id==1.){
  vec2 uv=wp.xz;
  vec3 albedo=texture(earth,uv*.137).rgb*.74+texture(earth,uv.yx*.045).rgb*.26;
  float a=.51+.48*sin(wp.x*.45+wp.z*.32);
  c=albedo*mix(vec3(.62,.62,.68),vec3(1.23,.98,.82),a)+pow(max(0.,v.y),.5)*.009;
  c+=albedo*vec3(.38,.27,.15)*pow(max(0.,dot(-v,normalize(vec3(0.,-.22,1.)))),4.);
  if(dst<46.){
   vec2 dx=vec2(.0017,0.);
   vec2 normalDetail=vec2(texture(earth,uv*.137+dx).r,texture(earth,uv*.137+dx.yx).r)-texture(earth,uv*.137).rr;
   vec3 normal=normalize(vec3(normalDetail.x*3.,1.,normalDetail.y*3.));
   float glint=max(0.,dot(normal,normalize(v+normalize(vec3(.28,.28,1.)))));
   float wet=smoothstep(.39,.68,noiseAt(uv*19.));
   c*=.76+.31*max(0.,dot(normal,vec3(.33,.48,.81)));
   c+=vec3(.99,.59,.27)*pow(glint,29.)*(.08+.41*wet)*smoothstep(.065,.31,albedo.r);
   float shade=0.;
   for(int j=0;j<14;j++){
     vec2 d=uv-feet[j].xz;
     float a=dot(d,vec2(.954,-.30)),b=dot(d,vec2(.30,.954));
     float p=clamp(1.-a*a*4.8-(b+1.02)*(b+1.02)*.51,0.,1.);
     shade=max(shade,(max(0.,1.-dot(d,d)*1.85)*.5+.53*p*p)*feet[j].w);
   }
   c*=vec3(1.)-shade*vec3(1.,.91,.72);
  }
 }else if(id>=9.){
  vec2 uv=vec2(local.x+local.z*.46,local.y-local.z*.31);
  float f=fbm(uv*5.4+vec2(0.,-t*.86));
  float vein=fbm(uv*11.+vec2(f*1.63,t*-.82));
  float crack=pow(max(0.,1.-abs(vein-.535)*8.),4.);
  float burn=smoothstep(.39,.75,f)*.62+crack*.95+rim*.82;
  c=vec3(.048,.009,.022)+vec3(1.24,.127,.012)*burn+vec3(.93,.74,.21)*pow(burn,3.);
  c+=vec3(.32,.026,.008)*diff*.6;
  c*=.52+.76*smoothstep(.01,.81,abs(local.z-1.12));
  c+=vec3(1.6,.71,.09)*pow(rim,3.);

 }else if(id!=7.){
  c*=cool*.65+warm*(.92*diff+.19)+vec3(.18,.18,.2)*n.y;
  c+=warm*rim*max(0.,dot(n,vec3(.43,.45,.85)))*.42;
  if(id==8.)c*=texture(earth,wp.xz*.32+wp.y*.28).rrr*2.7+.38;
  else c*=.94+.11*noiseAt(local.xy*138.);
  if(id==0.&&local.y<1.47&&local.y>.16&&abs(local.x)<.38&&abs(local.z)<.51){
   float fold=atan(local.x,local.z+.14*max(0.,1.-local.y)+.0001)*12.+sin(local.y*8.)*.46;
   c*=.88+.178*sin(fold)+.097*cos(2.*fold);
   float z=local.x+.035*sin(17.*local.y);
   float weave=abs(sin(49.*z+31.*local.y)*sin(49.*z-31.*local.y));
   c+=vec3(.21,.162,.109)*smoothstep(.78,.92,weave)*(1.-smoothstep(2.,12.,dst));
   c+=vec3(.64,.35,.127)*pow(rim,1.53)*.49;
   c*=.81+.18*smoothstep(.19,1.31,local.y);
  }
 }
 if((id<5.5||id==8.)&&dst<28.){
  for(int i=0;i<4;i++){
   vec3 q=lights[i]-wp;
   float energy=(.71+.165*sin(t*8.+lights[i].z)+.119*sin(t*17.3+lights[i].x))/(1.+dot(q,q)*.34);
   c+=(.13+c)*vec3(1.31,.49,.09)*energy*(.35+abs(dot(n,normalize(q))));
  }
  if(id!=1.&&id!=8.){
   c+=vec3(1.,.57,.24)*(.27*rim+.06)*max(0.,n.y+.43);
   if(base.r>.55&&base.b<.34)c+=vec3(1.,.78,.35)*pow(max(0.,dot(n,normalize(v+vec3(.31,.42,.81)))),13.);
  }
 }
 if(id<5.5||id==8.)c+=pulse*exp(-dst*.18)*(.22+c*.8);
 vec3 fog=mix(vec3(.197,.232,.294),vec3(.626,.436,.324),clamp(-v.z*.43+.36,0.,1.));
 float f=1.-exp(-dst*(.016+haze*.018)*exp(-max(0.,wp.y)*.092));
 if(id>=40.)f=id==42.?.12:clamp(.13+.68*exp(-max(0.,wp.y)*.105)+.22*smoothstep(99.,215.,dst),.13,.94);
 else if(id==6.)f*=.075;
 else if(id!=1.)f*=.84;
 if(id!=6.&&id<9.)c=mix(c,c*vec3(.75,.94,1.17)+vec3(.013,.023,.051),.54*(1.-diff));
 float groundFog=exp(-max(0.,wp.y)*1.45)*smoothstep(6.,33.,dst);
 if(groundFog>.01)f+=groundFog*.36*noiseAt(wp.xz*9.+vec2(t*3.,t));
 c=mix(c,fog,clamp(f,0.,.98));
 outColor=vec4(c,1.);
}`;
const skyV=`#version 300 es
out vec2 uv;
void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,.99999,1.);}`;
const skyF=`#version 300 es
precision highp float;
uniform sampler2D sky;
uniform vec3 forward,rightV,upV;
uniform vec2 scale;
uniform float t,haze;
in vec2 uv;
out vec4 outColor;
void main(){
 vec3 d=normalize(forward+rightV*uv.x/scale.x+upV*uv.y/scale.y);
 float u=atan(d.x,d.z)/6.2831853+.5;
 float y=clamp(.523-asin(clamp(d.y,-1.,1.))*.36,.002,.998);
 vec2 p=vec2(u,y);
 vec3 c=texture(sky,p).rgb;
 if(u<.048||u>.952){
   float z=min(u,1.-u);
   c=mix((c+texture(sky,vec2(1.-u,y)).rgb)*.5,c,smoothstep(0.,.048,z));
 }
 c=pow(c,vec3(1.23,1.18,1.12))*vec3(.84,.86,.94);
 c=mix(c,vec3(.44,.32,.236),.14+haze*.26);
 vec3 fog=mix(vec3(.197,.232,.294),vec3(.626,.436,.324),clamp(d.z*.43+.36,0.,1.));
 c=mix(c,fog,1.-smoothstep(-.04,.19+haze*.13,d.y));
 outColor=vec4(c,1.);
}`;
function renderer(canvas,pictures){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
 if(!gl)return null;
 function program(vert,frag){
  let p=gl.createProgram();
  for(let [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
   let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(p,s)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  let u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){let n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}
  return {p,u};
 }
 let model=program(vs,fs),env=program(skyV,skyF);
 function tex(k,im){
  gl.activeTexture(gl.TEXTURE0+k);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  if(im)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>rng()*256));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,im?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  const ext=gl.getExtension('EXT_texture_filter_anisotropic');if(k===1&&ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,4);
 }
 tex(0,pictures.horizon);tex(1,pictures.earth);tex(2);tex(3,pictures.twins||pictures.earth);
 gl.useProgram(model.p);gl.uniform1i(model.u.earth,1);gl.uniform1i(model.u.grain,2);gl.uniform1i(model.u.twins,3);
 function compile(shape,initial){
  let vao=gl.createVertexArray();gl.bindVertexArray(vao);
  let len=shape.data.length/11;
  const bind=(id,size,stride,offset,div=0)=>{gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,size,gl.FLOAT,false,stride*4,offset*4);gl.vertexAttribDivisor(id,div)};
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(shape.data),gl.STATIC_DRAW);
  bind(0,3,11,0);bind(1,3,11,3);bind(2,3,11,6);bind(3,2,11,9);
  let buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  bind(4,4,8,0,1);bind(5,4,8,4,1);
  if(initial)gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(initial.flat()),gl.STATIC_DRAW);
  return function draw(arr){
   if(arr&&!arr.length)return;
   gl.bindVertexArray(vao);
   if(arr){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr.flat()),gl.DYNAMIC_DRAW)}
   gl.drawArraysInstanced(gl.TRIANGLES,0,len,(arr||initial).length)
  }
 }
 const soil=compile(ground(),[[0,0,0,1,0,0,0,0]]),rocks=compile(rock(),stones),banners=compile(flag(),standards),
  ships3d=compile(makeJunk()),orbs=compile(ball(),seals.map(q=>q.concat(0,0,0,0))),
  giant=compile(ridgeback()),brother=compile(makeLead(false)),sister=compile(makeLead(true)),detail=compile(makeSoldier()),far=compile(makeSoldier(true)),wolf=compile(hound());
 function set(view,c,t,haze){
  const u=view.u;gl.useProgram(view.p);
  gl.uniform3fv(u.forward,c.f);gl.uniform3fv(u.rightV,c.right);gl.uniform3fv(u.upV,c.up);
  gl.uniform2f(u.scale,c.k*2/c.w,c.k*2/c.h);if(u.t)gl.uniform1f(u.t,t);gl.uniform1f(u.haze,haze)
 }
 return (c,t,data,s)=>{
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);set(env,c,t,s.haze);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);set(model,c,t,s.haze);let u=model.u;
  gl.uniform3fv(u.eye,c.p);gl.uniform3fv(u.cutPoint,s.cut);gl.uniform1f(u.cutAge,s.cutAge);gl.uniform3fv(u.pulse,s.pulse);
  gl.uniform4fv(u["feet[0]"],data.feet);gl.uniform3fv(u["lights[0]"],data.lights);
  soil();giant(data.giants);rocks();banners();ships3d(data.fleet);orbs();detail(data.near);far(s.quality===0?data.far.slice(0,72):s.quality===1?data.far.slice(0,145):data.far);brother(data.brother);sister(data.sister);wolf(data.wolves)
 }
}
function field(c,t,track,wolves,dialog=null){
 let near=[],far=[],fly=[],fleet=ships.map(([x,y,z,s,a],i)=>[x+5*sin(t*.125+i),y+.55*sin(i+t*.53),z+t*.36,s,a,i,0,0]);
 function addPerson(x,y,z,s,a,phase,run,type){
  let d=sub([x,y,z],c.p),l=dot(d,c.f),r=dot(d,c.right);
  if(l<-.9||abs(r)>l*c.w/(2*c.k)+2)return;
  let dist=hypot(...d);if(dist<.65||dist>144)return;
  const v=[x,y,z,s,a,phase,run,type];(dist<16?near:far).push(v)
 }
 for(let [x,z,s,a,p,i] of people){
  const m=i%2===0?.6:0;
  let zz=z+sin(t*.36+p)*m*4.1;
  addPerson(x,terrain(x,zz)+m*.055*abs(sin(t*10.7+p)),zz,s,a,p,m,i)
 }
 // A changing escort just beyond the player's elbows.
 const brother=[],sister=[];
 if(track[3]>0)for(let i=0;i<2;i++){
  const side=i===0?-1:1, cue=dialog&&dialog[3]===i?smooth(0,.44,t-dialog[0])*smooth(0,.43,dialog[1]-t)*(dialog[4]?.91:.29):0;
  const check=i===0?smooth(-.18,.43,t)*smooth(1.96,1.31,t):smooth(3.8,4.37,t)*smooth(6.45,5.77,t);
  const turn=max(cue,check),close=check*.68;
  let width=clamp(c.w/c.h*.61,.44,1.12);
  let z=track[2]+2.59+.29*sin(t*1.14+2*i)-close*1.58;
  let x=track[0]+side*(1.445+.17*sin(t*1.68+i)-close*(i?.94:.87))*width;
  let size=i===0?1.045:.987;
  let yaw=-side*(.091+.777*turn+.078*sin(1.83*t));
  let unit=[x,terrain(x,z)+.006,z,size,yaw,turn,track[3]*(1-turn*.38),i];
  (i?sister:brother).push(unit)
 }
 for(let i=2;i<8;i++){
  let side=i%2?1:-1,x=track[0]+side*(1.72+(i%4)*.46+.62*sin(t*.69+i)),z=track[2]+3.5+i*1.65+1.75*sin(t*.52+i*3);
  addPerson(x,terrain(x,z)+.073*abs(sin(t*10.7+i)),z,i%2?.94:1.052,side*-.14+.14*sin(t*1.9+i),i,track[3],i%4)
 }
 for(let [x,y,z,s,a,p,i] of air){
  let k=(z+t*(6+s*4))%222,zz=k-32,xx=x+sin(t*.53+p)*9,yy=y+sin(t*1.3+p)*1.2;
  addPerson(xx,yy,zz,s,a,p,.05,i);fly.push([xx,yy,zz,a])
 }
 const duels=duelsAt(t);
 for(const {A,B,index} of duels)for(let j of [0,1]){
  let [xx,yy,zz]=j?B:A;
  near.push([xx,yy-1.53,zz,index===0?1.97:1.64,j?-1.52:1.52,j,0,j?3:1])
 }
 const range=q=>(q[0]-c.p[0])**2+(q[2]-c.p[2])**2;
 const byRange=(a,b)=>range(a)-range(b);
 const feet=new Float32Array(14*4),lights=new Float32Array(4*3);
 near.concat(far,brother,sister).filter(q=>q[1]<2.3&&range(q)<680).sort(byRange).slice(0,14).forEach((q,i)=>feet.set([q[0],q[1],q[2],1-smooth(12,24,Math.sqrt(range(q)))],4*i));
 camps.slice().sort(byRange).slice(0,4).forEach(([x,y,z],i)=>lights.set([x,y+.63,z],3*i));
 return {near,far,fly,fleet,wolves,feet,lights,brother,sister,giants:beasts(t),duels}
}
function hitSeal(c,x,y){
 let u=c.ray(x,y),hit=null,closest=1000;
 for(let q of seals){let d=sub(q,c.p),b=dot(u,d),det=b*b-dot(d,d)+q[3]*q[3];
  if(b>0&&det>0&&b-sqrt(det)<closest){closest=b-sqrt(det);hit=add(c.p,mul(u,closest))}
 }
 return hit
}
return {terrain,lens,renderer,field,hitSeal,seals,clashes,camps,standards,clamp,mix,smooth,seed,add,mul,sub,unit,dot,cross,TAU};
})();
