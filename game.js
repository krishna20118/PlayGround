(()=>{
'use strict';
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
const $=s=>document.querySelector(s),startCard=$('#startCard'),winCard=$('#winCard'),scoreText=$('#scoreText'),progressFill=$('#progressFill'),missionText=$('#missionText'),toast=$('#toast');
let W=innerWidth,H=innerHeight,dpr=1,started=false,won=false,muted=false,frame=0,lastToast=0,cameraX=0,particles=[],webs=[],hero,villains,audio;
const keys=new Set(),touch={left:false,right:false,swing:false},worldEnd=3300,groundY=()=>H*.79,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(a,b,t)=>a+(b-a)*t;
const anchors=()=>Array.from({length:15},(_,i)=>({x:180+i*235,y:H*.31+Math.sin(i*1.71)*H*.055}));
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);resize();
function makeVillains(){return [{name:'GREEN GOBLIN',x:790,color:'#75cf62',accent:'#8647ac',hp:3,max:3,kind:'goblin',phase:0,done:false},{name:'RHINO',x:1730,color:'#a9c0cc',accent:'#6f8b9c',hp:3,max:3,kind:'rhino',phase:2,done:false},{name:'ELECTRO',x:2670,color:'#ffce49',accent:'#37a9d2',hp:3,max:3,kind:'electro',phase:4,done:false}]}
function reset(){hero={x:115,y:groundY()-170,vx:3,vy:0,r:19,facing:1,rope:null,webCooldown:0,flash:0,landBounce:0};villains=makeVillains();particles=[];webs=[];cameraX=0;frame=0;won=false;scoreText.textContent='0 / 3';progressFill.style.width='0%';missionText.textContent='Catch the silly troublemakers!';winCard.classList.add('hidden')}
reset();
function say(text){toast.textContent=text;toast.classList.add('show');lastToast=performance.now()}
function sound(freq=520,duration=.09,type='sine'){if(muted)return;try{audio||=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(120,freq*.7),audio.currentTime+duration);g.gain.setValueAtTime(.055,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch(e){}}
function startGame(){if(started)return;started=true;startCard.classList.add('hidden');say('Wheee! Hold SWING and zip along!');sound(620,.12)}
$('#playBtn').addEventListener('click',startGame);$('#againBtn').addEventListener('click',()=>{reset();started=true;winCard.classList.add('hidden');say('A new adventure!')});$('#soundBtn').addEventListener('click',e=>{muted=!muted;e.currentTarget.textContent=muted?'🔇':'🔊';if(!muted)sound()});
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());if(e.key===' '&&!e.repeat&&started)attachRope();if(e.key.toLowerCase()==='z'&&!e.repeat&&started)shootWeb();if((e.key==='Enter'||e.key===' ')&&!started)startGame()});
addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());if(e.key===' '&&hero)hero.rope=null});
function bindHold(id,prop){const el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);touch[prop]=true;if(prop==='swing')attachRope()});const off=e=>{e.preventDefault();touch[prop]=false;if(prop==='swing'&&hero)hero.rope=null};el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('lostpointercapture',off)}
bindHold('leftBtn','left');bindHold('rightBtn','right');bindHold('swingBtn','swing');$('#webBtn').addEventListener('pointerdown',e=>{e.preventDefault();if(started)shootWeb()});
function attachRope(){if(!hero)return;const candidates=anchors().filter(a=>a.x>hero.x-150&&a.y<hero.y-35).sort((a,b)=>Math.hypot(a.x-hero.x,a.y-hero.y)-Math.hypot(b.x-hero.x,b.y-hero.y));if(!candidates.length){say('Keep moving — a web point is just ahead!');return}const a=candidates[0],len=Math.hypot(a.x-hero.x,a.y-hero.y);if(len>400){say('Swing toward the next rooftop!');return}hero.rope={x:a.x,y:a.y,len:Math.max(105,len)};sound(720,.08,'triangle')}
function shootWeb(){if(!started||hero.webCooldown>0)return;hero.webCooldown=18;const target=villains.filter(v=>!v.done).sort((a,b)=>Math.abs(a.x-hero.x)-Math.abs(b.x-hero.x))[0],dir=hero.facing;webs.push({x:hero.x+dir*20,y:hero.y-2,vx:dir*11,vy:target?clamp((target.y-hero.y)*.018,-2,2):0,life:72});for(let i=0;i<3;i++)particles.push({x:hero.x+dir*21,y:hero.y-3,vx:dir*(1+Math.random()*2),vy:(Math.random()-.5)*2,life:14,color:'#e9ffff',size:3});sound(480,.07,'triangle')}
function burst(x,y,color,count){for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=1+Math.random()*4;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:20+Math.random()*20,color,size:2+Math.random()*4})}}
function update(){const left=keys.has('arrowleft')||keys.has('a')||touch.left,right=keys.has('arrowright')||keys.has('d')||touch.right,up=keys.has('arrowup')||keys.has('w');if(left){hero.vx-=.28;hero.facing=-1}if(right){hero.vx+=.28;hero.facing=1}if(up)hero.vy-=.22;hero.vx*=hero.rope?.997:.986;hero.vx=clamp(hero.vx,-12,12);hero.vy=clamp(hero.vy+.28,-10,10);hero.x+=hero.vx;hero.y+=hero.vy;
 if(hero.rope){const r=hero.rope,dx=hero.x-r.x,dy=hero.y-r.y,dist=Math.hypot(dx,dy)||1;if(dist>r.len){const nx=dx/dist,ny=dy/dist;hero.x=r.x+nx*r.len;hero.y=r.y+ny*r.len;const radial=hero.vx*nx+hero.vy*ny;hero.vx-=radial*nx;hero.vy-=radial*ny;hero.vx+=-ny*.12;hero.vy+=nx*.12}}
 const floor=groundY()-53;if(hero.y>floor){hero.y=floor;hero.vy=-Math.abs(hero.vy)*.62-2;hero.rope=null;hero.landBounce=10;if(hero.vy<-3)say('Boing! Safe landing!')}if(hero.y<65){hero.y=65;hero.vy=Math.abs(hero.vy)*.4}hero.x=clamp(hero.x,25,worldEnd);hero.webCooldown=Math.max(0,hero.webCooldown-1);hero.flash=Math.max(0,hero.flash-1);hero.landBounce=Math.max(0,hero.landBounce-1);cameraX=smooth(cameraX,clamp(hero.x-W*.38,0,worldEnd-W*.75),.075);
 for(const v of villains)v.y=groundY()-(v.kind==='rhino'?78:v.kind==='electro'?95:85)+Math.sin(frame*.045+v.phase)*4;
 for(const w of webs){w.x+=w.vx;w.y+=w.vy;w.life--;const target=villains.filter(v=>!v.done).sort((a,b)=>Math.abs(a.x-w.x)-Math.abs(b.x-w.x))[0];if(target&&Math.hypot(target.x-w.x,target.y-w.y)<48){target.hp--;w.life=0;burst(target.x,target.y,'#fff4a9',16);sound(760,.13);if(target.hp<=0){target.done=true;const n=villains.filter(x=>x.done).length;scoreText.textContent=`${n} / 3`;progressFill.style.width=`${n*33.333}%`;say(target.kind==='goblin'?'Goblin wrapped!':target.kind==='rhino'?'Rhino ready to be nice!':'Electro all tied up!');sound(850,.18,'triangle');if(n===3){won=true;missionText.textContent='You did it, web hero!';setTimeout(()=>winCard.classList.remove('hidden'),750)}else missionText.textContent=`${3-n} silly ${3-n===1?'villain':'villains'} left!`}else say('Webbed! One more splash!')}}
 webs=webs.filter(w=>w.life>0&&Math.abs(w.x-hero.x)<650);for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.04;p.life--}particles=particles.filter(p=>p.life>0);if(hero.x>worldEnd-260&&villains.some(v=>!v.done))say('The last silly villain is back there!')}
function tick(){requestAnimationFrame(tick);frame++;if(performance.now()-lastToast>2100)toast.classList.remove('show');if(started&&!won)update();draw()}
function rounded(x,y,w,h,r,fill,stroke=null,lw=1){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}}
function drawCloud(x,y,s=1){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#ffffffb8';ctx.beginPath();ctx.ellipse(0,7,34,12,0,0,7);ctx.ellipse(-17,2,15,14,0,0,7);ctx.ellipse(0,-5,19,20,0,0,7);ctx.ellipse(19,3,16,13,0,0,7);ctx.fill();ctx.restore()}
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)}
function drawBackground(){const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#70cef5');sky.addColorStop(.56,'#b9efff');sky.addColorStop(1,'#ffe6ac');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);ctx.fillStyle='#fff6bd';ctx.beginPath();ctx.arc(W*.78,H*.2,Math.min(W,H)*.09,0,7);ctx.fill();for(let i=0;i<6;i++){const xx=((i*280-cameraX*.16)%(W+360)+W+360)%(W+360)-140;drawCloud(xx,H*(.12+(i%3)*.08),.72+(i%3)*.16)}
 const base=H*.59;for(let i=-2;i<Math.ceil(W/90)+3;i++){const wx=(Math.floor(cameraX*.28/90)+i)*90,sx=wx-cameraX*.28,hh=85+hash(wx)*150,bw=66+hash(wx+4)*25;ctx.fillStyle=['#81c9d6','#70b8ce','#8acbd5','#a1d6d8'][Math.floor(hash(wx+8)*4)];ctx.fillRect(sx,base-hh,bw,hh+100);ctx.fillStyle='#fff8d1';for(let row=0;row<5;row++)for(let col=0;col<3;col++)if(hash(wx+row*11+col*7)>.26)ctx.fillRect(sx+10+col*18,base-hh+15+row*22,7,9)}
 ctx.fillStyle='#9bded0';ctx.beginPath();ctx.moveTo(0,H*.72);for(let x=0;x<=W+40;x+=40)ctx.lineTo(x,H*.68+Math.sin((x+cameraX*.08)*.006)*18);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();const gy=groundY();
 for(let i=-1;i<Math.ceil(W/310)+3;i++){const wi=Math.floor(cameraX/310)+i,wx=wi*310,sx=wx-cameraX,top=H*(.49+hash(wi+2)*.17),bw=284+hash(wi+9)*25,palette=['#f9b983','#f29a8c','#7ecdd2','#ffd16f','#b6a0d8','#82c3db'],color=palette[Math.floor(hash(wi+33)*palette.length)];ctx.fillStyle='#668ca0';ctx.fillRect(sx+5,top+7,bw,gy-top+90);ctx.fillStyle=color;ctx.fillRect(sx,top,bw,gy-top+100);ctx.fillStyle='#fff1ce';ctx.fillRect(sx-4,top-7,bw+8,12);ctx.fillStyle='#ffffff78';ctx.fillRect(sx+13,top+18,5,gy-top-5);
 for(let col=0;col<5;col++){const wxin=sx+22+col*49;ctx.fillStyle='#fff3d6';ctx.fillRect(wxin,top+35,29,25);ctx.fillStyle=col%2?'#89d5dc':'#79c4de';ctx.fillRect(wxin+3,top+38,23,18);ctx.fillStyle='#fff2ca';ctx.fillRect(wxin+10,top+64,2,gy-top-75)}
 if(wi%3===0){rounded(sx+bw*.5-35,top-35,70,23,8,'#fff7dc');ctx.fillStyle='#ee7772';ctx.font='900 9px Nunito,sans-serif';ctx.textAlign='center';ctx.fillText(['CAFE','TOYS!','PIZZA'][((wi%9)+9)%3],sx+bw*.5,top-20)}ctx.fillStyle='#78bcc9';ctx.fillRect(sx+20,top-13,30,6);ctx.fillRect(sx+bw-55,top-18,8,11);ctx.fillRect(sx+bw-42,top-13,28,6)}
 ctx.fillStyle='#f8d48b';ctx.fillRect(0,gy,W,H-gy);ctx.fillStyle='#fff0c4';ctx.fillRect(0,gy,W,8);for(let x=-50-(cameraX%110);x<W+80;x+=110){ctx.fillStyle='#edbd70';ctx.fillRect(x,gy+34,47,3)}}
function drawAnchor(a){const x=a.x-cameraX;if(x<-30||x>W+30)return;ctx.strokeStyle='#fff7da';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,a.y+3);ctx.lineTo(x,a.y-12);ctx.stroke();ctx.fillStyle='#ef6c64';ctx.beginPath();ctx.arc(x,a.y-14,5,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-1.5,a.y-16,1.4,0,7);ctx.fill()}
function drawRope(){if(!hero.rope)return;const r=hero.rope;ctx.save();ctx.setLineDash([7,4]);ctx.lineWidth=3.3;ctx.strokeStyle='#fff';ctx.beginPath();ctx.moveTo(r.x-cameraX,r.y);ctx.lineTo(hero.x-cameraX,hero.y);ctx.stroke();ctx.setLineDash([]);ctx.lineWidth=1;ctx.strokeStyle='#80ddec';ctx.beginPath();ctx.moveTo(r.x-cameraX+1,r.y+1);ctx.lineTo(hero.x-cameraX+1,hero.y+1);ctx.stroke();ctx.restore()}

function drawHero(){
  const x=hero.x-cameraX,y=hero.y;
  ctx.save();ctx.translate(x,y);ctx.scale(hero.facing,1);
  if(hero.landBounce>0){ctx.rotate(Math.sin(hero.landBounce*.8)*.08)}
  ctx.fillStyle='#f1f5ff';ctx.strokeStyle='#1d3f72';ctx.lineWidth=3;
  ctx.beginPath();ctx.ellipse(-8,8,7,10,-.3,0,7);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.ellipse(8,8,7,10,.3,0,7);ctx.fill();ctx.stroke();
  ctx.fillStyle='#e84e58';ctx.beginPath();ctx.ellipse(0,0,17,20,0,0,7);ctx.fill();ctx.stroke();
  ctx.fillStyle='#27589a';ctx.beginPath();ctx.moveTo(-12,-8);ctx.quadraticCurveTo(-25,-18,-28,-5);ctx.quadraticCurveTo(-20,2,-13,7);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(12,-8);ctx.quadraticCurveTo(25,-18,28,-5);ctx.quadraticCurveTo(20,2,13,7);ctx.fill();ctx.stroke();
  ctx.fillStyle='#e84e58';ctx.beginPath();ctx.arc(0,-20,15,0,7);ctx.fill();ctx.stroke();
  ctx.fillStyle='#f7fbff';ctx.beginPath();ctx.ellipse(-6,-21,5,7,.35,0,7);ctx.fill();ctx.beginPath();ctx.ellipse(6,-21,5,7,-.35,0,7);ctx.fill();
  ctx.strokeStyle='#1d3f72';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-1,-22);ctx.lineTo(-2,-13);ctx.moveTo(1,-22);ctx.lineTo(2,-13);ctx.stroke();
  ctx.restore();
}

function drawVillain(v){
  const x=v.x-cameraX,y=v.y;
  ctx.save();ctx.translate(x,y);ctx.scale(v.done?-1:1,1);
  if(v.done){
    ctx.rotate(Math.sin(frame*.12)*.03);ctx.fillStyle='#f7fbff';ctx.strokeStyle='#9bd5df';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,0,33,25,0,0,7);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#b6a9d8';ctx.lineWidth=3;
    for(let i=-22;i<=22;i+=11){ctx.beginPath();ctx.moveTo(i,-22);ctx.quadraticCurveTo(i+8,0,i,22);ctx.stroke()}
  }else{
    if(v.kind==='goblin'){
      ctx.fillStyle='#65b85a';ctx.strokeStyle='#4a7447';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,-5,25,31,0,0,7);ctx.fill();ctx.stroke();
      ctx.fillStyle='#8647ac';ctx.beginPath();ctx.moveTo(-18,-28);ctx.quadraticCurveTo(-31,-53,-22,-55);ctx.quadraticCurveTo(-14,-38,-8,-30);ctx.fill();ctx.beginPath();ctx.moveTo(18,-28);ctx.quadraticCurveTo(31,-53,22,-55);ctx.quadraticCurveTo(14,-38,8,-30);ctx.fill();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(-9,-12,6,4,.2,0,7);ctx.ellipse(9,-12,6,4,-.2,0,7);ctx.fill();ctx.fillStyle='#263b62';ctx.beginPath();ctx.arc(-7,-12,2,0,7);ctx.arc(7,-12,2,0,7);ctx.fill();
      ctx.fillStyle='#6fca69';ctx.beginPath();ctx.ellipse(0,5,14,10,0,0,7);ctx.fill();ctx.strokeStyle='#3f7a41';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-7,7);ctx.quadraticCurveTo(0,13,7,7);ctx.stroke();
    }else if(v.kind==='rhino'){
      ctx.fillStyle='#9fb2bb';ctx.strokeStyle='#607d8d';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,34,31,0,0,7);ctx.fill();ctx.stroke();
      ctx.fillStyle='#b8c8ce';ctx.beginPath();ctx.arc(21,-10,20,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#edf1d6';ctx.beginPath();ctx.moveTo(28,-22);ctx.quadraticCurveTo(48,-27,54,-18);ctx.quadraticCurveTo(40,-12,30,-15);ctx.fill();ctx.stroke();
      ctx.fillStyle='#263b62';ctx.beginPath();ctx.arc(28,-13,2.5,0,7);ctx.fill();ctx.strokeStyle='#607d8d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-26,15);ctx.lineTo(-36,31);ctx.moveTo(26,15);ctx.lineTo(36,31);ctx.stroke();
    }else{
      ctx.fillStyle='#ffd34d';ctx.strokeStyle='#d69a34';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,27,31,0,0,7);ctx.fill();ctx.stroke();
      ctx.fillStyle='#fff4a9';ctx.beginPath();ctx.arc(0,-22,18,0,7);ctx.fill();ctx.stroke();
      ctx.strokeStyle='#37a9d2';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-22,-20);ctx.quadraticCurveTo(-40,-30,-48,-8);ctx.moveTo(22,-20);ctx.quadraticCurveTo(40,-30,48,-8);ctx.stroke();
      ctx.fillStyle='#263b62';ctx.beginPath();ctx.arc(-7,-23,3,0,7);ctx.arc(7,-23,3,0,7);ctx.fill();
    }
  }
  ctx.restore();
  ctx.fillStyle='#173e66';ctx.font='900 10px Nunito,sans-serif';ctx.textAlign='center';ctx.fillText(v.done?'WRAPPED!':v.name,x,y-(v.kind==='rhino'?70:62));
  if(!v.done){ctx.fillStyle='#dce8e9';ctx.beginPath();ctx.roundRect(x-25,y-(v.kind==='rhino'?82:74),50,7,4);ctx.fill();ctx.fillStyle=v.kind==='electro'?'#39b9dc':'#ef6561';ctx.beginPath();ctx.roundRect(x-25,y-(v.kind==='rhino'?82:74),50*(v.hp/v.max),7,4);ctx.fill()}
}

function drawEffects(){
  for(const w of webs){const x=w.x-cameraX;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x,w.y,5,0,7);ctx.fill();ctx.strokeStyle='#9ddde8';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-8,w.y);ctx.lineTo(x+8,w.y);ctx.moveTo(x,w.y-8);ctx.lineTo(x,w.y+8);ctx.stroke()}
  for(const p of particles){ctx.globalAlpha=clamp(p.life/25,0,1);ctx.fillStyle=p.color||'#fff';ctx.beginPath();ctx.arc(p.x-cameraX,p.y,p.size,0,7);ctx.fill()}ctx.globalAlpha=1;
}

function drawGuide(){
  if(!started||won)return;
  const target=villains.find(v=>!v.done);
  if(!target||Math.abs(target.x-hero.x)>W*.75)return;
  const x=target.x-cameraX,y=target.y-74;
  ctx.save();ctx.translate(clamp(x,35,W-35),y);ctx.fillStyle='#fff';ctx.strokeStyle='#f0525d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-10,-10);ctx.lineTo(10,-10);ctx.lineTo(13,-4);ctx.lineTo(0,10);ctx.lineTo(-13,-4);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}

function draw(){
  ctx.clearRect(0,0,W,H);
  drawBackground();
  for(const a of anchors())drawAnchor(a);
  drawRope();
  for(const v of villains)drawVillain(v);
  drawEffects();drawHero();drawGuide();
}

requestAnimationFrame(tick);
})();