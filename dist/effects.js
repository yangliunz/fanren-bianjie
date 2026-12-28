/* Perspective effects are sampled from the same simulation clock as the meshes. */
const Battlefield=(()=>{
const {smooth,mix,seed,TAU,clamp,terrain,add,sub,unit,mul,dot,seals,camps}=Frontier;
const {sin,cos,min,max,abs,hypot,PI}=Math;
const r=seed(228),seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const blue='93,188,255',teal='72,246,196',amber='255,148,47',red='255,53,35',yellow='255,215,117';
const arcs=seq(193,i=>[r()*166-83,r()*126-7,17+r()*34,6+r()*21,r(),.58+r()*1.33,i%5>=2,r()*67-33]);
const ash=seq(265,i=>[r(),r(),r(),r()]),jets=seq(21,i=>[r()*96-48,r()*128+5,r(),1.3+r()*3.6]);
const flashes=seq(54,i=>[r()-.5,r()*TAU,r()*7+.5,r()]);
const rgba=(c,opacity)=>'rgba('+c+','+clamp(opacity)+')';
const glows={};
function bloom(color,smoke=false){
 let id=color+smoke;if(glows[id])return glows[id];
 let q=document.createElement('canvas');q.width=q.height=128;
 let a=q.getContext('2d'),g=a.createRadialGradient(64,64,0,64,64,64);
 if(!smoke){for(let [f,o] of [[0,1],[.06,.86],[.21,.45],[.45,.16],[.73,.04],[1,0]])g.addColorStop(f,rgba(color,o))}
 else{g.addColorStop(0,rgba(color,.72));g.addColorStop(.5,rgba(color,.32));g.addColorStop(1,rgba(color,0))}
 a.fillStyle=g;a.fillRect(0,0,128,128);glows[id]=q;return q
}
function combat(canvas){
 const g=canvas.getContext('2d');let W,H,K,project,quality=2;
 const budget=n=>Math.ceil(n*[.29,.61,1][quality]);
 const visible=(p,extra=0)=>p&&p[0]>-extra&&p[1]>-extra&&p[0]<W+extra&&p[1]<H+extra;
 function glow(x,y,w,c,a=1,h=w,smoke=false){
  if(w<.3||a<.002||w>W*4)return;
  g.globalAlpha=clamp(a);g.drawImage(bloom(c,smoke),x-w,y-h,w*2,h*2);g.globalAlpha=1
 }
 function line(a,b,width,col,alpha=1){
  if(!a||!b||alpha<=0||width<.04)return;
  g.strokeStyle=rgba(col,alpha);g.lineWidth=width;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()
 }
 function beam(a,b,w,c,o=1){
  if(!a||!b)return;line(a,b,w*5,c,o*.062);line(a,b,w*1.7,c,o*.41);line(a,b,w,'239,243,232',o*.76);
  glow(b[0],b[1],w*5.5,c,o)
 }
 function ellipse(x,y,rx,ry,c,a,w=1,angle=0){
  if(rx<=0||ry<=0)return;
  g.beginPath();g.ellipse(x,y,rx,ry,angle,0,TAU);g.strokeStyle=rgba(c,a);g.lineWidth=w;g.stroke()
 }
 function blast(x,y,radius,age,col=amber,power=1){
  if(age<=0||age>1.33)return;
  let d=age/.82,f=clamp(1-d*.68)*power;
  glow(x,y,radius*(1+d),col,f*.84);
  glow(x,y,radius*.34,'255,227,165',clamp(1-d*3)*power);
  ellipse(x,y,radius*sqrtSafe(d),radius*.61*sqrtSafe(d),col,clamp(1-d*2.3)*.75,1.7*K);
  for(let [a,b,c,s] of flashes.slice(0,budget(flashes.length))){
   let p=1-Math.exp(-age*3.6),dx=sin(b)*radius*c*.18,dy=cos(b)*radius*c*.18;
   let A=[x+p*dx,y+p*dy+d*d*radius*.38],B=[A[0]+dx*.045,A[1]+dy*.045+radius*.036*d];
   line(A,B,(.35+s*1.9)*K,col,f*(.5+s));if(s>.71)glow(...A,radius*.093,col,f)
  }
 }
 function sqrtSafe(x){return Math.sqrt(max(0,x))}
 function seal(x,y,radius,t,col,opacity,tilt=0,ratio=1){
  if(radius<1||opacity<.02)return;
  g.save();g.translate(x,y);g.rotate(tilt);g.scale(radius,radius*ratio);g.rotate(t);
  g.strokeStyle=rgba(col,opacity);g.fillStyle=rgba(col,opacity);
  for(let i of [1,.985,.92,.89,.73,.61,.56,.29,.23]){
   g.beginPath();g.arc(0,0,i,0,TAU);g.lineWidth=i===.89?.011:.004;g.stroke()
  }
  for(let i=0;i<72;i++){
   let a=i*TAU/72;g.save();g.rotate(a);g.fillRect(-.002,.929,.004,i%3===0?.048:.019);
   if(i%6===0){
    g.lineWidth=.006;g.beginPath();g.moveTo(-.092,.73);g.lineTo(0,.9);g.lineTo(.092,.73);g.lineTo(0,.63);g.closePath();g.stroke();
    g.fillRect(-.012,.74,.024,.08);
   }
   g.restore()
  }
  g.rotate(-t*2.1);g.beginPath();
  for(let j=0;j<=9;j++){let a=j*TAU*4/9;g.lineTo(cos(a)*.72,sin(a)*.72)}
  g.lineWidth=.007;g.stroke();g.restore()
 }
 function smoke(c,t,haze){
  g.globalCompositeOperation='source-over';
  for(let i=0;i<budget(48);i++){
   let [x,y,z,s,p]=camps[i],h=(t*.9+p*11)%8;let pt=project([x+h*.55,y+h*.72,z]);
   if(!visible(pt,W*.35)||pt[3]<5)continue;
   let a=smooth(0,2,h)*smooth(8,5,h)*(.27+.33*haze),w=min(W*.73,pt[2]*(s*1.6+h*1.4));
   glow(pt[0],pt[1],w,i%3?'48,38,35':'151,103,72',a,w*.77,true)
  }
 }
 function fire(t,data){
  const blockers=data.near.concat(data.brother,data.sister).map(m=>project([m[0],m[1]+.98*m[3],m[2]])).filter(Boolean);
  for(let [x,y,z,s,k] of camps){
   let q=project([x,y+.1,z]);if(!visible(q,180)||q[3]<1.4||q[3]>117)continue;
   let [u,v,w]=q,R=min(H*.31,w*s),a=clamp(1-q[3]/127);
   if(blockers.some(p=>p[3]<q[3]&&abs(u-p[0])<.49*p[2]+.78*R&&abs(v-R*.34-p[1])<1.04*p[2]+.52*R))continue;
   glow(u,v-R*.2,R*2.3,'255,86,15',a*.64,R*1.44);glow(u,v,R*1.58,amber,a*.55,R*.27);
   for(let i=0;i<budget(q[3]<24?18:6);i++){
    let l=(i*.323+k+t*(1.15+.22*sin(i+k)))%1,p=u+R*(.63*sin(i*2.7+k)+.12*sin(i+l*4+t*6)),b=v-R*(l*.73+.08*sin(i*4));
    if(q[3]<36&&i<11){
     let h=R*(.21+.17*sin(i*6.7+k+t*5)+.15*abs(sin(i*2.9+t*8))),bend=.11*R*sin(i+t*5);
     g.fillStyle=rgba(i%2?amber:'255,70,12',.42*a);
     g.beginPath();g.moveTo(p-.09*R,v);g.quadraticCurveTo(p-.09*R+bend,v-.33*h,p+.08*R-bend,v-h);
     g.quadraticCurveTo(p+.03*R+bend,v-h*.27,p+.087*R,v);g.fill()
    }
    glow(p,b,R*(.18-.1*l),l>.33?amber:yellow,a*(1-l)*1.39,R*(.42-.23*l))
   }
  }
 }
 // Project every duel from the same world-space paths as the flying actors.
 function overFront(c,t,data,s){
  const strength=(s.calm??1)*(1-smooth(.16,1.87,s.final||0));
  const L=min(W,H);
  for(const [x,y,z,k,yaw,phase] of data.giants){
   const roar=smooth(.68,1,cos((t-11.6)*.3927+phase));
   const place=(u,v,w)=>project([x+k*(cos(yaw)*u+sin(yaw)*w),y+k*v,z+k*(cos(yaw)*w-sin(yaw)*u)]);
   const d=place(0,19,-10);if(!d||!visible(d,L*.69))continue;
   const r=d[2]*k,beat=t*1.79+phase;
   if(s.basic){
    g.save();g.globalCompositeOperation='source-over';g.translate(d[0],d[1]);g.scale(r,r);
    g.fillStyle='#35232a';g.beginPath();g.ellipse(0,3,10,13,0,0,TAU);g.fill();
    for(let j of [-1,1]){
     g.beginPath();g.moveTo(j*2,-6);g.lineTo(j*13,-21);g.lineTo(j*10,-10);g.lineTo(j*5,-3);g.fill();
     g.fillRect(j*8-2,4,5,16)
    }g.restore()
   }
   for(const dir of [-1,1]){
    let eye=place(dir*3.87+.66*sin(beat-.6)+1.42*sin(.73*t+phase),24.39+roar*2.81+.55*cos(beat*2+.49)+.32*cos(beat),-17.75);
    if(eye&&s.basic)glow(eye[0],eye[1],r*3,red,.9,r);
    if(eye&&-yaw*dir<.49){
     glow(eye[0],eye[1],r*4.9,red,(.46+.42*roar)*strength,r*2.36);
     glow(eye[0],eye[1],r*(4.9+3*roar),amber,.76*strength,r*.39)
    }
    let age=((beat-(dir>0?1.571:4.712)+TAU)%TAU)/TAU;
    let foot=place(9.56*dir,2,-10);if(!foot)continue;
    const puff=(1-age)**2;
    for(let i=0;i<budget(18);i++){
     let [u,v,w]=ash[i],dx=(u-.5)*r*(13+age*51),dy=r*(v*age*15+1);
     glow(foot[0]+dx,foot[1]-dy,r*(2+w*7),'189,122,67',.143*puff*strength,r*(2+v*3),true)
    }
    if(age<.33)ellipse(foot[0],foot[1],r*(1+age*67),r*(.13+age*8),yellow,(1-age*3)*.25*strength,K)
   }
   if(roar>.025){
    const throat=place(1.42*sin(.73*t+phase),20+roar*1.66,-21);
    if(throat){
     glow(...throat.slice(0,2),r*9,red,.47*roar*strength,r*5.1);
     const f=((t-11.6+phase/.3927+16.01)%16);
     if(f<1.1)for(let i=0;i<2;i++)ellipse(throat[0],throat[1],r*(4+f*23+i*1.8),r*(3+f*15+i),amber,.46*(1-f/1.1)*strength,K*1.5)
    }
   }
  }
  if(strength<.01)return;
  // Separate colours, armaments and timings for the three airborne pairs.
  for(const {A,B,P,age,index} of data.duels){
   if(index===2&&quality===0)continue;
   let O=project(P);if(!O||!visible(O,H*.38))continue;
   const k=clamp(O[2],K*2.2,K*12),p=age,hit=p-1.34;
   const power=strength*(index===0?1:.71)*smooth(.61,.36,O[1]/H);
   if(power<.01)continue;
   const cols=[[teal,'255,91,39'],['134,174,255',yellow],['236,172,255','99,246,250']][index];
   for(let j=0;j<=1;j++){
    const a=j?B:A,pt=project(a),col=cols[j];if(!pt)continue;
    let f=smooth(.32,1.34,p),fade=smooth(2.29,1.45,p)*power;
    let u=pt[0],v=pt[1],scale=clamp(pt[2],K*1.8,12*K);
    // Backlight, orbiting sigils, a fan of blades and their curved wakes.
    glow(u,v,scale*6.45,col,.37*power);
    ellipse(u,v,scale*2.28,scale*2.68,col,.77*power,.91*K);
    if(p<2.34){
     const radius=scale*(3+4*smooth(.06,.67,p));
     seal(u,v,radius,t*(j?-.97:.76),col,.83*fade,j?-.27:.27,.86);
     const N=quality===0?1:index===0?5:3;
     for(let i=0;i<N;i++){
      const l=i-(N-1)/2;
      const pos=r=>[mix(u,O[0],r)+k*l*1.85*sin(PI*r),mix(v,O[1],r)+(1-r)*l*scale*2.08+sin(PI*r)*k*(l*2.65+(j?1.2:-3.6))];
      const front=pos(f);
      if(f>0){
       let last=front;
       const tail=max(0,f-(.47+.51*smooth(.89,1.42,p)));
       for(let z=1;z<=10;z++){
        let q=pos(mix(f,tail,z/10)),w=(l===0?2.5:1.09)*K;
        let amount=(1-z*.067)*fade;
        line(last,q,w*6,col,amount*.063);line(last,q,w*1.85,col,amount*.83);
        if(l===0)line(last,q,w*.64,white,amount*.91);last=q
       }
       glow(front[0],front[1],k*(l===0?5.4:2.71),col,fade*.89)
      }
     }
    }else{
     for(let i=0;i<budget(12);i++){
      let r=(i*1.62+t*2.2)%1,angle=2.1*i+t*1.73;
      let dx=scale*(r*7+2)*cos(angle),dy=scale*(r*4+2)*sin(angle);
      line([u+dx,v+dy],[u+.83*dx,v+.83*dy],K,col,.65*(1-r)*power)
     }
    }
   }
   if(hit>=0&&hit<1.54){
    let [u,v]=O,drift=1-Math.exp(-2.74*hit),a=smooth(1.5,.05,hit)*power;
    const r=k*(2.9+15*drift);
    glow(u,v,r*1.95,cols[0],a*.56);glow(u,v,k*14,yellow,a*.84);glow(u,v,k*31,white,a*.72,k*.62);
    for(let j=0;j<3;j++)ellipse(u,v,r*(1+.18*j),r*(.34+.12*j),j?cols[j-1]:white,a*.69,K*(2-j*.52),-.31+index*.41);
    for(let i=0;i<budget(48);i++){
     const [w,b,l]=ash[i],dx=k*(6+22*w)*cos(TAU*b),dy=k*(6+17*w)*sin(TAU*b);
     line([u+dx*drift,v+dy*drift+k*4*hit*hit],[u+dx*(drift-.075),v+dy*(drift-.075)+k*4*hit*hit],K*(.55+1.26*l),cols[i%2],a*.97)
    }
   }
  }
 }


 function skies(t,data,c,s){
  for(let [x,y,z,r] of seals){
   let p=project([x,y,z]);if(!p||p[3]<r)continue;
   let [u,v,k]=p,R=k*r,o=.65+.07*sin(t*2.8+z);
   if(!visible(p,R*1.7))continue;
   if(s.basic){
    let grad=g.createRadialGradient(u,v,R*.22,u,v,R);grad.addColorStop(0,'#510a18');grad.addColorStop(.72,'#360613');grad.addColorStop(.96,'#640c1a');grad.addColorStop(1,'#230e12');
    g.save();g.globalCompositeOperation='source-over';g.fillStyle=grad;g.beginPath();g.arc(u,v,R,0,TAU);g.fill();g.restore()
   }
   g.save();g.globalCompositeOperation='source-over';
   for(let n=0;n<budget(38);n++){
    let a=n*2.4+t*(.08+.045*sin(n)),x=u+R*(.96+.061*cos(n))*cos(a),y=v+.91*R*sin(a);
    glow(x,y,R*(.39+.12*cos(t+n)),n%3?'32,12,16':'104,10,15',.52,R*.39,true)
   }
   for(let n=0;n<budget(9);n++){
    let h=sin(n*4.7)*.74;
    for(let j=0;j<18;j++){
     let a=(j*.055+n+t*.19)%1;
     glow(u+(a-.5)*2.37*R*(1-.38*h*h),v+R*(h+.034*sin(8*a+n+t)),R*.31,'71,7,10',.32*sin(a*PI),R*.084,true)
    }
   }
   g.restore();
   for(let n=0;n<7;n++){
    let a=t*.15+2.4*n,d=.75*sin(4*n+1);
    let x=u+R*d*cos(a),y=v+R*.79*sin(a);
    glow(x,y,R*.22,'192,24,10',.32);glow(x,y,R*.068,'255,105,48',.34+.26*sin(t*3+n))
   }
   if(u>0&&v>0&&s.cutAge>=0&&s.cutAge<1.45&&hypot(x-s.cut[0],y-s.cut[1],z-s.cut[2])<r+1){
    let q=project(s.cut);if(q)blast(q[0],q[1],R*.47,s.cutAge,yellow)
   }
  }
  for(let [x,y,z,a] of data.fly){
   let p=project([x,y,z]);if(!visible(p,40)||p[3]<2||p[3]>132)continue;
   let tail=project([x-4*sin(a),y-.28,z-4*cos(a)]);
   if(tail)beam(tail,p,clamp(p[2]*.036,.4,2.8),blue,.55)
  }
  for(let [x,y,z,k,a] of data.fleet){
   let p=project([x,y-3*k,z]);if(!visible(p,300))continue;
   glow(p[0],p[1],p[2]*k*10,blue,.24,p[2]*k*.95);
   for(let i of [-1,0,1]){
    let tt=(t*.48+z*.03+i*.17+10)%1,src=[x+i*3,y,z+2],b=project(src);
    if(!b||b[3]<3)continue;
    if(tt>.78)glow(b[0],b[1],b[2]*k*5,blue,(tt-.78)*2.8);
    if(tt<.44){
     let A=h=>project([src[0]+(i*11-x*.5)*h*2,src[1]+h*(7-87*h),src[2]+h*172]);
     beam(A(max(tt-.052,0)),A(tt),min(4,b[2]*.16),blue,1-tt*1.9)
    }
   }
  }
  for(let [x,z,dx,height,phase,rate,cold,offset] of arcs.slice(0,budget(arcs.length))){
   let h=(t*rate*.53+phase)%1,a=cold?h:1-h;
   let get=b=>project([x*(1-b*.5)+offset*b,1.26+height*4*b*(1-b),z+dx*b*1.84]);
   let start=get(a);if(!visible(start,80)||start[3]<2.5)continue;
   let w=clamp(24/start[3],.49,2.55)*K,cc=cold?blue:amber;
   for(let j=1;j<=4;j++){
    let e=get(a+min(h,j*.026)*(cold?-1:1));
    if(e)line(start,e,w*(1.72-.27*j),cc,(1-j*.17)*.96);
    if(j==1){glow(start[0],start[1],w*6,cc,.98);line(start,e,w*.75,'255,248,213',.9)}
    start=e
   }
  }
  for(let [x,z,p,v] of jets.slice(0,budget(jets.length))){
   let q=project([x,terrain(x,z)+.3,z]);if(!q||q[3]<2)continue;
   let age=(t+p*6.4)%3.4;if(visible(q,140)&&age<1.25)blast(q[0],q[1],min(H*.31,q[2]*v),age,p>.27?amber:blue,.77)
  }
 }
 function dust(t,s){
  for(let [x,y,v,k] of ash.slice(0,budget(ash.length))){
   let u=((x+t*.032*(.6+v))%1)*W,b=(((y+20-t*(.05+v*.074)+sin(t*1.2+v*13)*.029)%1+1)%1)*H;
   if(v<.3){g.fillStyle=rgba('24,18,17',k*.73);g.fillRect(u,b,3*k*K,(1+2*sin(t*4+k))*K);continue}
   let len=(1+k*5)*(1+s.shock*3)*K;
   line([u,b],[u+len*.42,b-len],1.45*K*k,amber,.27+.43*sin(x+v*2+t*2));if(k>.86)glow(u,b,len,amber,.37)
  }
 }
 // A fixed seed makes sharp streaks and ballistic particles stable at any frame rate.
 const violet='168,115,255',ice='107,222,255',white='230,249,255';
 function arcBolt(a,b,id,w,o){
  let last=a;
  for(let i=1;i<=13;i++){
   let f=i/13,u=sin(PI*f)*H*.044;
   let p=[mix(a[0],b[0],f)+u*sin(i*14.27+id),mix(a[1],b[1],f)+u*.44*cos(id+i*23.7)];
   line(last,p,w*8,violet,.14*o);line(last,p,w*2,violet,.68*o);line(last,p,w,white,o);
   if(i%4===1&&quality>0)line(last,[p[0]+u*sin(id+i)*1.91,p[1]+u*1.2],w*.55,violet,o*.87);
   last=p
  }
 }
 function radiance(t,s){
  let L=min(W,H),x=W*.5,y=H*.443,h=s.final,a=s.age,key=s.kind;
  const intensity=s.calm??1;
  function starburst(u,v,r,col,k){
   glow(u,v,r,col,.49*k);glow(u,v,r*1.87,col,.57*k,r*.046);
   glow(u,v,r*.43,white,.81*k,r*.018);glow(u,v,r*.095,white,.87*k)
  }
  function spray(col,life,rad,strength,pull=false){
   if(life<0||life>=1)return;
   for(let i=0;i<budget(174);i++){
    const [u,v,j,k]=ash[i],p=pull?1-life:life,b=u*TAU+(pull?life*2.55:0);
    let dist=rad*(1-Math.exp(-p*(2.6+v)))*(.25+.95*j);
    let dx=cos(b),dy=sin(b)*.71;
    let px=x+dx*dist,py=y+dy*dist+(pull?0:rad*.36*p*p);
    let len=(.002+.091*(1-p)*k*k)*rad,fade=strength*(1-life)*(.42+.58*k);
    line([px,py],[px-dx*len,py-dy*len],K*(.5+1.91*v),i%4?col:white,fade);
    if(i%4===0)glow(px,py,K*(4+13*j),col,fade*.91)
   }
  }
  if(s.danger&&['bind','frost'].includes(s.danger.type)){
   const d=s.danger,u=x+d.side*.28*W*(1-d.progress),v=y-L*.11*(1-d.progress),o=.49+.32*d.progress;
   if(d.type==='bind'){
    for(let i=0;i<3;i++)arcBolt([u+L*.22*(i-1),v-L*.21],[u,v],i*8+Math.floor(t*8),K*.77,o);
    seal(u,v,L*.12,t*1.4,violet,o,0,.71)
   }else{
    ellipse(u,v,L*.157,L*.135,amber,o,K*2);
    for(let i=0;i<12;i++){
     let b=i*TAU/12+t;line([u+L*.17*cos(b),v+L*.145*sin(b)],[u+L*.21*cos(b),v+L*.18*sin(b)],K*2,amber,o)
    }
   }
  }
  if(a>=0&&a<.96&&key){
   let o=smooth(.82,.26,a)*intensity*(s.success?1:.47);
   if(key==='w'){
    let impact=smooth(0,.129,a);
    for(let i=-1;i<=1;i++){
     const p=[x+i*L*.11,y-abs(i)*.045*L];
     arcBolt([x+i*L*.36,-10],[p[0],mix(-10,p[1],impact)],i*27+Math.floor(a*12),K*(i===0?3.75:1.45),o);
     if(a>.12)starburst(...p,L*(i===0?.31:.16),violet,o)
    }
    seal(x,y,L*(.17+.22*a),-t*1.44,violet,o,.12,.39);
    spray(violet,(a-.1)/.77,L*.58,o)
   }else if(key==='s'){
    let d=smooth(.015,.23,a),f=smooth(.37,.68,a);
    for(let i=0;i<budget(34);i++){
     let [u,v,j]=ash[i],b=i*2.4,R=L*(.11+.23*v),q=x+R*cos(b),z=y+L*.13+sin(b)*R*.29;
     let len=L*d*(.16+.27*j),dx=cos(b)*len*(.32+f),w=len*.12;
     z+=L*f*f*.25;q+=f*L*(u-.5)*.49;
     const tip=[q+dx,z-len];
     for(const side of [-1,1]){
      g.beginPath();g.moveTo(q,z);g.lineTo(q+side*w,z-w);g.lineTo(...tip);g.closePath();
      g.fillStyle=rgba(side===1?blue:ice,o*(side===1?.29:.63));g.fill()
     }
     line([q-w,z-w],tip,K*1.5,white,o);glow(...tip,L*.064,ice,o*.72)
    }
    ellipse(x,y+L*.11,L*.39*d,L*.12*d,ice,o,K*3);
    starburst(x,y+.09*L,L*.33,ice,.83*o);spray(ice,(a-.16)/.73,L*.54,o)
   }else if(key==='x'){
    let f=smooth(0,.19,a);
    for(let i=-1;i<=1;i++){
     let px=W*(1-f),py=H*(.14+.59*f)+i*.052*L;
     beam([W,H*.14+i*.052*L],[px,py],K*(i?2.3:10),yellow,o);starburst(px,py,L*.26,amber,o)
    }
    spray(yellow,(a-.13)/.82,L*.84,o)
   }else if(s.success){
    let c=key==='q'?teal:key==='e'?yellow:blue;
    if(key==='a'||key==='d'){
     for(let i=0;i<budget(84);i++){
      let [u,v,k]=ash[i],dx=key==='a'?1:-1,px=((u+2+dx*a*(.58+v))%1)*W,py=(k>.5?.78:.01)*H+H*.21*v;
      line([px,py],[px-dx*k*k*.26*W,py+3*K],K*(.5+2*k),ice,.67*o)
     }
    }else spray(c,(a-(key==='e'?.07:.31))/.64,L*.51,o*.91);
    if(s.perfect)starburst(x,y,L*.37,c,o*.92)
   }
  }
  if(s.merging||h>0&&h<4.4){
   y=H*(.326+.105*smooth(1.4,0,h)*(h>0?1:0));
   let o=intensity*(h>0?smooth(3.5,1.76,h):.29+.64*s.charge);
   if(h<1.77)for(let i=0;i<budget(168);i++){
    let [u,v,k]=ash[i],p=(t*(.62+.31*v)+u)%1,b=i%3*TAU/3+t*1.55+p*2.19+.35*k;
    let r=L*(1-p)*(.68+.25*k),px=x+r*cos(b),py=y+r*.54*sin(b);
    line([px,py],[px+r*.092*cos(b+.42),py+r*.049*sin(b+.42)],K*(1+2*k),i%3?teal:yellow,o*(.36+.6*p))
   }
   if(h>1.5){
    spray(yellow,(h-1.5)/1.38,L*.98,o);
    starburst(x,y,L*.51,teal,o);
    for(let i=0;i<budget(26);i++){
     let f=(h-1.5)*(.7+ash[i][1]),b=TAU*i/budget(26)+.16*h;
     let pt=d=>[x+L*cos(b)*d,y+L*sin(b)*d*.82];
     if(f<1.19)beam(pt(f*.41),pt(f),K*(.6+2*ash[i][0]),i%3?teal:yellow,o*.56)
    }
   }
  }
 }

 function spells(t,c,s,data){
  let {danger:d,age,kind,performed,success}=s,cx=W*.5,cy=H*.47,L=min(W,H);
  for(let m of data.wolves){
   let P=project([m[0],m[1]+1.1*m[3],m[2]]);
   if(!P||P[3]<.65)continue;
   let r=min(P[2]*m[3],L*.5);
   glow(P[0],P[1],r*1.71,'255,74,7',.27,r);
   for(let side of [-1,1]){
    let h=side*.164*m[3],dx=1.168*m[3],a=m[4];
    let eye=project([m[0]+h*cos(a)+dx*sin(a),m[1]+1.56*m[3],m[2]+dx*cos(a)-h*sin(a)]);
    if(eye&&eye[3]>.47){
     let [x,y,k]=eye;glow(x,y,k*.164,amber,.66,k*.07);glow(x,y,k*.295,amber,.5,k*.009)
    }
   }
   for(let j=0;j<budget(26);j++){
    let k=(t*1.61+.618*j)%1,a=sin(j*6.79)*.53;
    let x=P[0]+r*(a+.22*k*sin(j*4)),y=P[1]-r*(.19+1.01*k);
    line([x,y],[x+r*k*.05,y-r*(.04+.08*k)],K*(.69+k),amber,.83*(1-k))
   }
   for(let j=0;j<budget(14);j++){
    let v=(t*2.35+j*.278)%1;glow(P[0]+sin(j*73)*r*.47+v*r*.39,P[1]-r*(v*1.1+.18),r*(1-v)*.34,amber,.29*(1-v),r*.62)
   }
  }
  if(d){
   let h=clamp(d.progress),sign=d.key==='a'?1:d.key==='d'?-1:0;
   let side=sign||d.side,u=cx+side*W*(.29*(1-h)+.026),v=cy-H*(.19*(1-h))+.045*H*sin(4*h);
   let r=L*(.015+.094*h*h);
   if(d.type==='wolf'||d.type==='frost'||d.type==='bind'){glow(u,v,L*.12,amber,h*.38)}
   else if(d.type==='blades'){
    for(let j=-2;j<3;j++){
     let x=u+j*L*(.084+.04*h),y=v-L*.024*abs(j);
     let a=[x-L*.144*side,y+L*.22],b=[x+L*.17*side,y-L*.23];
     beam(b,a,(2.4+5*h)*K,red,.75);glow(x,y,r,red,.72)
    }
   }else if(d.key==='q'){
    for(let i=0;i<6;i++){
     let a=i*TAU/6+t*1.2,R=L*(.15-h*.085);let x=u+cos(a)*R,y=v+sin(a)*R;
     line([u,v],[x,y],K,red,.49);glow(x,y,r*.68,red,.86)
    }
    seal(u,v,L*(.078+h*.052),t*.56,red,.9,.18,.94);glow(u,v,r,red,1)
   }else{
    for(let j=-2;j<=2;j++){
     let x=u+j*r*1.55,y=v-abs(j)*r*.61;
     beam([x+(u-cx)*.4+side*L*.16,y-L*(.1+h*.18)],[x,y],r*(j===0?.22:.093),d.key==='e'?amber:red,.95);
     glow(x,y,r*(j===0?1.4:.72),amber,.98)
    }
   }
  }
  if(age>=0&&age<1.15){
   let a=age,o=smooth(1.1,.45,a);
   if(kind==='e'){
    let rad=L*(.16+.29*smooth(0,.21,a));
    seal(cx,cy,rad,t*.4,yellow,o*.96,0,1);seal(cx,cy,rad*1.04,-t*.33,amber,o*.32);
    glow(cx,cy,rad*1.22,yellow,o*.22);
    if(success)blast(cx,cy,rad*.69,a-.066,yellow,.9)
   }else if(kind==='q'){
    let u=s.aim[0]*W,v=s.aim[1]*H;
    for(let i=0;i<7;i++){
     let angle=i*TAU/7+.25,x=cos(angle)*L*.31,y=sin(angle)*L*.255;
     let at=p=>[u+x*(1-p)+y*.39*sin(p*PI),v+y*(1-p)-x*.39*sin(p*PI)];
     const h=smooth(.11,.425,a);let end=at(h);
     if(a<.46){
      seal(...end,L*.028,-t*1.2,teal,.95,.32,.71);
      glow(...end,L*.105,teal,.87);
      beam(at(smooth(.19,.49,a)),end,2.9*K,teal)
     }
    }
    blast(u,v,L*.26,age-.36,teal,1.2)
   }else if(kind==='a'||kind==='d'){
    if(success&&s.evaded&&s.evaded.type!=='wolf'&&a<.48){
     const side=s.evaded.side, f=a/.48, spark=s.evaded.type==='fire'?amber:red;
     for(let j=-1;j<=1;j++){
      const x=cx+side*(W*(.061+.66*f*f)+j*L*.116),y=cy+L*(.38*f-.075*j);
      beam([x-side*L*(.09+f*.48),y-L*(.136+f*.22)],[x,y],K*(4+f*9),spark,1-f);
      glow(x,y,L*.135,spark,1-f)
     }
    }
    for(let i=0;i<25;i++){
     let [v,k,w]=ash[i],side=kind==='a'?1:-1;
     let x=((v+a*side+2)%1)*W,y=k*H;
     if(abs(k-.5)>.24)line([x,y],[x+side*(.04+w*.12)*W,y+2],w*2*K,'221,203,153',.39*smooth(.47,0,a))
    }
   }
  }
  if(s.hurt<1.1)blast(cx,cy,L*.62,s.hurt,amber,.9);
  if(s.merging||(s.final>0&&s.final<2.2)){
   const v=H*.326,rad=L*(.173+.047*sin(t*2)+.073*s.charge),o=1-smooth(1.49,2.19,s.final);
   glow(cx,v,rad*1.54,red,o*.59);
   seal(cx,v,rad,t*-.49,red,o*.83,0,.81);
   for(let i=0;i<10;i++){
    let a=TAU*i/10+t*.47,r=rad*(1.26+sin(t*2+i)*.06);
    let x=cx+cos(a)*r,y=v+sin(a)*r*.81;
    beam([x+cos(a)*rad*.58,y+sin(a)*rad*.48],[x,y],3.2*K,red,o)
   }
   if(s.charge>0){
    let tt=s.charge;
    for(let i of [-1,1]){let x=cx+i*L*.29,y=H*.55;glow(x,y,L*.23,teal,tt);beam([x,y],[cx,v],4.8*K*tt,teal,.82)}
   }
  }
  if(s.final>0){
   const h=s.final,o=smooth(5.7,3.85,h),R=L*(.085+.269*smooth(0,1.54,h)),v=H*(.46-.14*smooth(.2,1.44,h));
   for(let j=0;j<8;j++){
    let q=data.near[j],a=q&&project([q[0],q[1]+1.52,q[2]]);
    if(!a||abs(a[0]-cx)<L*.17)a=[(j%2?1:0)*W,(.66+j*.032)*H];
    beam(a,[cx,v],3.6*K*smooth(0,.58,h),j%2?teal:blue,o*.92);
   }
   seal(cx,v,R,t*.78,teal,o*.96);seal(cx,v,R*.72,-t*1.26,yellow,o);
   glow(cx,v,R*1.82,teal,.68*o);glow(cx,v,R*.58,yellow,o);
   if(h>1.53){beam([cx,v],[cx,-H],L*.06*smooth(1.53,1.72,h),teal,o);blast(cx,v,L*.79,h-1.56,yellow,1.4)}
  }
 }
 return (c,t,data,s)=>{
  quality=s.quality??2;W=c.w;H=c.h;K=clamp(H/790,.73,2.2);project=c.project;
  g.clearRect(0,0,W,H);g.lineCap='round';
  if(s.basic)fallback(g,c,data,t);
  g.save();
  // Keep distant emissive streaks off the two faces and cuirasses.
  if(!s.basic)for(const m of [...data.brother,...data.sister]){
   let hd=project([m[0],m[1]+1.675*m[3],m[2]]),ch=project([m[0],m[1]+1.225*m[3],m[2]]);
   if(!hd||!ch)continue;
   for(let [P,rx,ry] of [[hd,.222,.249],[ch,.25,.3]]){
    const k=P[2]*m[3];
    g.beginPath();g.rect(0,0,W,H);g.moveTo(P[0]+rx*k,P[1]);g.ellipse(P[0],P[1],rx*k,ry*k,0,0,TAU);g.clip('evenodd')
   }
  }
  smoke(c,t,s.haze);
  // Hot backlight and ground dust, scattered by the changing view.
  let sun=project(add(c.p,[36,27,100]));
  if(sun){
   glow(sun[0],sun[1],H*.63,'253,124,42',.22,H*.42,true);
   g.globalCompositeOperation='lighter';
   glow(sun[0],sun[1],H*.52,'255,151,67',.27,H*.27);
   glow(sun[0],sun[1],H*.64,'255,178,101',.19,H*.018)
  }
  g.globalCompositeOperation='source-over';
  for(let j=0;j<13;j++){
   let [a,b,d]=ash[j],p=project([c.p[0]+(a-.5)*54+sin(t*.68+j)*6,1.+b,c.p[2]+11+19*d]);
   if(p)glow(p[0],p[1],p[2]*8.4,j%3?'204,131,74':'63,53,46',.23+.09*sin(j+t),p[2]*1.65,true)
  }
  g.globalCompositeOperation='lighter';
  skies(t,data,c,s);overFront(c,t,data,s);fire(t,data);g.restore();g.globalCompositeOperation='lighter';dust(t,s);spells(t,c,s,data);radiance(t,s);
  g.globalCompositeOperation='source-over'
 }
}
// Low-power fallback projects the live simulation, including terrain and troops.
function fallback(g,c,data,t){
 let w=c.w,h=c.h,mid=h/2+c.pitch*c.k;
 g.save();g.translate(w/2,h/2);g.rotate(-Math.atan2(c.right[1],Math.hypot(c.right[0],c.right[2])));g.translate(-w/2,-h/2);
 let grad=g.createLinearGradient(0,mid,0,mid+h*.58);grad.addColorStop(0,'#866553');grad.addColorStop(.3,'#44332b');grad.addColorStop(1,'#19181a');
 g.fillStyle=grad;g.fillRect(-w,mid,3*w,2*h);g.restore();
 function poly(points,fill){g.beginPath();for(let p of points)g.lineTo(...p);g.closePath();g.fillStyle=fill;g.fill()}
 for(let p of data.fleet){let v=c.project(p);if(!v)continue;
  g.save();g.translate(v[0],v[1]);g.scale(v[2]*p[3],v[2]*p[3]);
  poly([[-13,-2],[0,0],[13,-2],[7,2],[0,3],[-8,2]],'#281e1a');
  for(let j=-1;j<=1;j++){
   g.fillStyle='#201a1b';g.fillRect(j*6,-10,.27,10);
   poly([[j*6,-9],[j*6+3.9,-7],[j*6+4.8,-2],[j*6,-2]],'#772e20');
   g.fillStyle='#fcac42';g.fillRect(j*6,.52,1.7,.27)
  }g.restore()
 }
 let list=data.far.concat(data.near).map(q=>c.project(q)).filter(Boolean).sort((a,b)=>b[3]-a[3]);
 for(let [x,y,k,z] of list){if(x<0||x>w||y<-5)continue;g.save();g.translate(x,y);g.scale(k,k);
  g.globalAlpha=clamp(1-z*.006,.14,1);g.fillStyle='#241b19';g.beginPath();g.arc(0,-1.6,.135,0,TAU);g.fill();g.fillRect(-.06,-1.82,.111,.12);
  poly([[-.19,-1.42],[.19,-1.42],[.43,-.86],[.2,-1],[.29,0],[-.28,0],[-.16,-.88],[-.4,-.78]],'#1b232b');
  g.fillStyle='#a89372';g.fillRect(-.17,-1,.36,.07);g.restore()
 }
}
return {combat}
})();
