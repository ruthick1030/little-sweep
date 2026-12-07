'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
const W=960,H=600,DOCK={x:105,y:530},BASE_SPEED=210;

/* ------------------------------------------------------------------ levels */
const rooms=[
 {name:'Small home',desc:'Warm up · slower hazards',floor:'#e4c5a2',rug:'#c3d5c2',furniture:[['sofa',355,58,250,90],['table',405,230,150,95],['shelf',55,55,165,60],['plant',810,430,85,85]],fragile:[['Flower vase',720,170,'🏺'],['Glass lamp',205,395,'💡']]},
 {name:'Bigger house',desc:'More space · more tracks',floor:'#e8c9ad',rug:'#e7bbc0',furniture:[['wall',470,25,18,165],['wall',470,310,18,265],['bed',60,55,190,110],['sofa',650,55,200,80],['desk',70,400,145,90],['table',630,365,135,80]],fragile:[['Snow globe',730,255,'🔮'],['Piggy bank',300,300,'🐷']]},
 {name:'Large house',desc:'More turns · a curious cat',floor:'#d8c0a5',rug:'#c2d4d0',furniture:[['wall',310,25,18,165],['wall',310,310,18,265],['wall',640,25,18,285],['wall',640,430,18,145],['bed',60,55,175,100],['sofa',390,60,185,75],['counter',710,55,155,80],['table',405,365,130,80]],fragile:[['Coffee mug',770,365,'☕'],['Glass lamp',200,335,'💡']]},
 {name:'Apartments',desc:'New hallways · busy footsteps',floor:'#d7c9ba',rug:'#d1c4d5',furniture:[['wall',470,25,18,150],['wall',470,285,18,290],['wall',25,290,155,18],['wall',305,290,350,18],['wall',780,290,155,18],['bed',55,60,150,90],['sofa',650,55,180,75],['desk',55,390,140,80],['table',690,405,130,80]],fragile:[['Perfume bottle',720,225,'🧴'],['Glass vase',280,400,'🏺']]},
 {name:'Office',desc:'Faster traffic · more mess',floor:'#bfcfca',rug:'#a8bfd0',furniture:[['wall',310,25,18,150],['wall',310,295,18,280],['wall',640,25,18,285],['wall',640,425,18,150],['desk',60,60,170,75],['desk',380,60,175,75],['desk',710,65,155,75],['chair',395,390,80,70],['shelf',730,445,140,65]],fragile:[['Coffee mug',520,260,'☕'],['Glass award',800,300,'🏆']]},
 {name:'Corporate office',desc:'Fast hazards · lots of tracks',floor:'#bec9d2',rug:'#b1c9c1',furniture:[['wall',470,25,18,150],['wall',470,285,18,290],['wall',25,290,155,18],['wall',305,290,350,18],['wall',780,290,155,18],['desk',55,60,155,70],['desk',270,65,140,70],['desk',650,60,165,75],['desk',60,385,145,75],['desk',650,400,160,75]],fragile:[['Glass award',275,210,'🏆'],['Coffee mug',740,215,'☕'],['Glass vase',610,405,'🏺']]},
 {name:'Family kitchen',desc:'Sticky spills · clattering dishes',floor:'#e6d6bd',rug:'#cfe0c9',furniture:[['counter',60,45,320,70],['counter',580,45,320,70],['counter',380,250,200,90],['table',80,330,150,100],['table',720,390,140,90],['plant',855,250,70,70]],fragile:[['Dinner plates',480,185,'🍽️'],['Wine glass',300,300,'🍷'],['Teapot',640,470,'🫖']]},
 {name:'Museum gala',desc:'Priceless pieces · the grand finale',floor:'#d9d2c4',rug:'#c9b6d6',furniture:[['wall',320,25,18,195],['wall',320,380,18,195],['wall',640,25,18,195],['wall',640,380,18,195],['pedestal',130,70,70,70],['pedestal',450,70,60,60],['pedestal',780,80,60,60],['pedestal',770,460,70,70],['bench',400,470,160,50]],fragile:[['Ancient vase',170,300,'🏺'],['Crystal egg',480,300,'🥚'],['Golden crown',800,250,'👑'],['Diamond',560,165,'💎'],['Antique clock',240,480,'🕰️']]}
];
// per-level base tuning (every value rises level by level); difficulty modes scale on top
const difficulty=[
 {hazard:.60,walk:.75,prints:2,interval:3.8,spills:0},
 {hazard:.72,walk:.85,prints:3,interval:3.5,spills:1},
 {hazard:.85,walk:.95,prints:4,interval:3.2,spills:2},
 {hazard:.98,walk:1.05,prints:5,interval:2.9,spills:2},
 {hazard:1.1,walk:1.15,prints:6,interval:2.6,spills:3},
 {hazard:1.22,walk:1.25,prints:7,interval:2.4,spills:3},
 {hazard:1.34,walk:1.35,prints:8,interval:2.2,spills:5},
 {hazard:1.48,walk:1.45,prints:9,interval:2.0,spills:4}
];
const MODES={
 hard:{label:'Hard',icon:'🔥',blurb:'Hard mode · 1 heart · fast hazards · tight timer · cats from level 2',lives:1,hazard:1.2,walk:1.2,prints:1.3,drain:1,time:1,cat:1,cats:1,score:2},
};
const MODE_KEYS=Object.keys(MODES);
const POWERUPS={
 turbo:{icon:'⚡',label:'TURBO!',color:'#ffd65c',dur:6},
 magnet:{icon:'🧲',label:'MAGNET!',color:'#ff8fa3',dur:8},
 shield:{icon:'🛡️',label:'SHIELD!',color:'#8fd8ff',dur:12},
 clock:{icon:'⏱️',label:'+12 SECONDS',color:'#b9a8ff',dur:0},
 battery:{icon:'🔋',label:'+40% BATTERY',color:'#8ee9c4',dur:0}
};
const POINTS={dust:10,dog:15,human:15,shard:20,spill:30};
const dirtCandidates=[[110,230],[210,180],[315,215],[435,205],[565,205],[665,210],[850,235],[120,330],[330,300],[625,305],[850,350],[120,530],[250,515],[370,525],[520,520],[650,520],[855,530],[320,365],[620,405],[520,300],[215,270],[780,270],[300,150],[670,150]];

/* ------------------------------------------------------------------ save data */
const SAVE_KEY='littleSweep.v2';
function freshSave(){return {mode:'hard',muted:false,unlocked:{},stars:{},best:{}}}
function loadSave(){try{return Object.assign(freshSave(),JSON.parse(localStorage.getItem(SAVE_KEY)||'null')||{})}catch(e){return freshSave()}}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch(e){}}
let save=loadSave();
if(!MODES[save.mode])save.mode=MODE_KEYS[0];

/* ------------------------------------------------------------------ state */
let mode=save.mode,selectedLevel=0;
let roomIndex=0,completed=0,cleaned=0,dust=[],hazards=[],walkers=[],cats=[],powerups=[],particles=[],floaters=[];
let elapsed=0,timeLeft=0,timeLimit=0,battery=100,lives=MODES[mode].lives,score=0,scoreAtLevelStart=0,combo=0,comboTimer=0,hitsThisLevel=0,levelStats=null;
let player={x:DOCK.x,y:DOCK.y,r:21},state='menu',keys={},lastTime=0,facing=0,moving=false,charging=false;
let fx={turbo:0,magnet:0,shield:0},invuln=0,stun=0,dashTime=0,dashCd=0,shake=0,powerTimer=7,beepTimer=0;
const pointer={active:false,x:0,y:0};
const M=()=>MODES[mode];
const pad=n=>String(n).padStart(2,'0');
function tuning(){const L=difficulty[roomIndex],m=M();return {hazard:L.hazard*m.hazard,walk:L.walk*m.walk,prints:Math.max(1,Math.round(L.prints*m.prints)),interval:L.interval/Math.sqrt(m.walk),spills:L.spills}}

/* ------------------------------------------------------------------ drawing helpers */
const FONT='ui-rounded,"Trebuchet MS",system-ui,sans-serif';
function rounded(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
function ring(x,y,r,color,width=3,from=0,to=Math.PI*2){ctx.beginPath();ctx.arc(x,y,r,from,to);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function text(t,x,y,size,color='#fff',weight=''){ctx.fillStyle=color;ctx.font=`${weight} ${size}px ${FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y)}
function rectHit(x,y,r,o){let nx=Math.max(o[1],Math.min(x,o[1]+o[3])),ny=Math.max(o[2],Math.min(y,o[2]+o[4]));return (x-nx)**2+(y-ny)**2<r*r}
function blockedAt(x,y,r){return x<25+r||x>935-r||y<25+r||y>575-r||rooms[roomIndex].furniture.some(o=>rectHit(x,y,r,o))}
function validDust(x,y,room){return !room.furniture.some(o=>rectHit(x,y,48,o))&&!room.fragile.some(o=>Math.hypot(x-o[1],y-o[2])<70)&&Math.hypot(x-DOCK.x,y-DOCK.y)>55}

/* ------------------------------------------------------------------ sound */
let actx=null,noiseBuf=null;
function audio(){if(save.muted)return null;try{if(!actx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;actx=new AC()}if(actx.state==='suspended')actx.resume();return actx}catch(e){return null}}
function tone(f,d,type='sine',vol=.05,slide=0,delay=0){const a=actx,t0=a.currentTime+delay,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(a.destination);o.start(t0);o.stop(t0+d+.03)}
function noise(d,vol=.12){const a=actx;if(!noiseBuf){noiseBuf=a.createBuffer(1,a.sampleRate*.5,a.sampleRate);const c=noiseBuf.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}const s=a.createBufferSource(),g=a.createGain();s.buffer=noiseBuf;g.gain.setValueAtTime(vol,a.currentTime);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+d);s.connect(g).connect(a.destination);s.start();s.stop(a.currentTime+d)}
function sfx(name){if(!audio())return;try{switch(name){
 case 'pick':tone(560+Math.min(combo,12)*55,.07,'triangle',.045);break;
 case 'spill':tone(300,.05,'sine',.03,420);break;
 case 'power':[523,659,784,1046].forEach((f,i)=>tone(f,.09,'square',.03,0,i*.06));break;
 case 'crash':noise(.45,.16);tone(900,.35,'sawtooth',.05,90);break;
 case 'shield':tone(300,.25,'sine',.08,900);break;
 case 'dash':tone(220,.18,'sawtooth',.03,660);break;
 case 'level':[523,659,784,1046,1318].forEach((f,i)=>tone(f,.16,'triangle',.06,0,i*.09));break;
 case 'lose':[392,330,262,196].forEach((f,i)=>tone(f,.22,'triangle',.06,0,i*.16));break;
 case 'meow':tone(700,.12,'triangle',.06,520);tone(520,.2,'triangle',.06,820,.12);break;
 case 'beep':tone(440,.08,'square',.03);break;
 case 'tick':tone(1200,.04,'square',.02);break;
 case 'click':tone(660,.05,'triangle',.04);break;
}}catch(e){}}

/* ------------------------------------------------------------------ effects */
function puff(x,y,color,n=6,speed=60){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=speed*(.4+Math.random());particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.5+Math.random()*.3,max:.8,color,r:2+Math.random()*3})}}
function burst(x,y,color,n=18){puff(x,y,color,n,170)}
function floater(t,x,y,color='#fff',size=18){floaters.push({t,x,y,color,size,life:1.1})}
function updateEffects(dt){particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.92;p.vy*=.92;p.life-=dt});particles=particles.filter(p=>p.life>0);floaters.forEach(f=>{f.y-=40*dt;f.life-=dt});floaters=floaters.filter(f=>f.life>0);shake=Math.max(0,shake-dt)}

/* ------------------------------------------------------------------ room setup */
function initRoom(){
 const room=rooms[roomIndex],T=tuning(),m=M();
 player={x:DOCK.x,y:DOCK.y,r:21};elapsed=0;facing=-Math.PI/2;
 dust=dirtCandidates.filter(([x,y])=>validDust(x,y,room)).map(([x,y])=>({x,y,done:false,kind:'dust'}));
 const target=17+roomIndex*3;
 for(let y=60;y<560&&dust.length<target;y+=45)for(let x=60;x<920&&dust.length<target;x+=45){if(validDust(x,y,room)&&dust.every(d=>Math.hypot(x-d.x,y-d.y)>48))dust.push({x,y,done:false,kind:'dust'})}
 for(let k=0;k<T.spills;k++){const d=dust[(k*7+3)%dust.length];if(d.kind==='dust'){d.kind='spill';d.need=.75;d.prog=0}}
 function clearHazard(x,y){return x>48&&x<912&&y>48&&y<552&&Math.hypot(x-DOCK.x,y-DOCK.y)>85&&!room.furniture.some(o=>rectHit(x,y,32,o))}
 hazards=room.fragile.map((o,i)=>{let best={axis:'x',amp:0};for(const axis of ['x','y']){let amp=0;for(let a=10;a<=95;a+=5){if([-1,1].every(sign=>clearHazard(o[1]+(axis==='x'?sign*a:0),o[2]+(axis==='y'?sign*a:0))))amp=a;else break}if(amp>best.amp)best={axis,amp}}return {name:o[0],x:o[1],y:o[2],icon:o[3],baseX:o[1],baseY:o[2],axis:best.axis,amp:best.amp,phase:i*Math.PI/2}});
 const safe=dirtCandidates.filter(([x,y])=>validDust(x,y,room)&&Math.hypot(x-player.x,y-player.y)>150);
 walkers=[{kind:'dog',icon:'🐕',x:safe[1][0],y:safe[1][1],angle:.45,timer:1.8,remaining:T.prints},{kind:'human',icon:'🚶',x:safe[safe.length-2][0],y:safe[safe.length-2][1],angle:3.2,timer:3,remaining:T.prints}];
 walkers.forEach(w=>{w.lastSafe={x:w.x,y:w.y}});
 cats=[];
 if(roomIndex>=m.cat)for(let i=0;i<m.cats;i++){const p=safe[Math.floor(safe.length*(i+1)/(m.cats+1))];cats.push({x:p[0],y:p[1],angle:i*2+1,cool:2.5,mode:'wander'})}
 powerups=[];particles=[];floaters=[];fx={turbo:0,magnet:0,shield:0};invuln=0;stun=0;dashTime=0;dashCd=0;shake=0;powerTimer=7;beepTimer=0;
 battery=100;combo=0;comboTimer=0;hitsThisLevel=0;cleaned=0;keys={};pointer.active=false;levelStats=null;
 timeLimit=Math.round((25+(dust.length+T.prints*2)*2.2)*m.time);timeLeft=timeLimit;
 updateUI();
}

/* ------------------------------------------------------------------ flow */
function startRun(level){roomIndex=level;completed=0;score=0;lives=M().lives;beginLevel()}
function beginLevel(){initRoom();scoreAtLevelStart=score;state='playing';hideModal();floater('LEVEL '+(roomIndex+1)+' · GO!',W/2,H/2,'#fff',30)}
function goMenu(){state='menu';roomIndex=selectedLevel;lives=M().lives;score=0;completed=0;initRoom();showModal('menu')}
function togglePause(){if(state==='playing'){state='paused';keys={};pointer.active=false;showModal('paused')}else if(state==='paused'){state='playing';hideModal()}}
function primaryAction(){
 sfx('click');
 if(state==='menu')startRun(selectedLevel);
 else if(state==='between'){roomIndex++;beginLevel()}
 else if(state==='lost'){score=scoreAtLevelStart;lives=M().lives;beginLevel()}
 else if(state==='won')goMenu();
 else if(state==='paused')togglePause();
}
function recordBest(){const isBest=score>(save.best[mode]||0);if(isBest)save.best[mode]=score;persist();return isBest}
function levelComplete(){
 const m=M(),timeBonus=Math.ceil(timeLeft)*5,perfect=hitsThisLevel===0?250:0,batteryBonus=Math.round(battery)*2;
 const stars=1+(hitsThisLevel===0?1:0)+(timeLeft/timeLimit>=.35?1:0);
 levelStats={stars,timeBonus:Math.round(timeBonus*m.score),perfect:Math.round(perfect*m.score),batteryBonus:Math.round(batteryBonus*m.score)};
 score+=levelStats.timeBonus+levelStats.perfect+levelStats.batteryBonus;
 completed++;keys={};pointer.active=false;
 levelStats.heart=lives<m.lives;if(levelStats.heart)lives++;
 save.unlocked[mode]=Math.max(save.unlocked[mode]||1,Math.min(rooms.length,roomIndex+2));
 const st=save.stars[mode]||(save.stars[mode]=[]);st[roomIndex]=Math.max(st[roomIndex]||0,stars);
 if(roomIndex>=rooms.length-1){state='won';levelStats.isBest=recordBest();sfx('level');showModal('won')}
 else{state='between';persist();sfx('level');showModal('between')}
}
function loseLife(reason){
 lives--;hitsThisLevel++;combo=0;comboTimer=0;shake=.45;invuln=2;sfx('crash');
 if(lives<=0){lives=0;state='lost';keys={};pointer.active=false;levelStats={reason,isBest:recordBest()};setTimeout(()=>sfx('lose'),250);showModal('lost')}
 updateUI();
}
function breakItem(h){
 if(invuln>0||state!=='playing')return;
 if(fx.shield>0){fx.shield=0;invuln=1.3;sfx('shield');floater('SHIELD SAVED IT!',player.x,player.y-46,'#8fd8ff');burst(player.x,player.y,'#8fd8ff',16);return}
 hazards=hazards.filter(o=>o!==h);burst(h.x,h.y,'#dff4ff',24);
 for(let k=0;k<3;k++){const a=k*2.1+.4,x=h.x+Math.cos(a)*26,y=h.y+Math.sin(a)*26;if(!blockedAt(x,y,22))dust.push({x,y,done:false,kind:'shard'})}
 floater(h.name.toUpperCase()+' BROKE!',h.x,h.y-44,'#ff9aa8');
 breakItem.last=h;loseLife('break');
}

/* ------------------------------------------------------------------ player */
function tryDash(){if(state!=='playing'||dashCd>0||stun>0||battery<6)return;dashTime=.22;dashCd=2.2;battery-=6;sfx('dash');puff(player.x,player.y,'#ffffff',10,120)}
function inputDir(){
 let dx=(keys.right?1:0)-(keys.left?1:0),dy=(keys.down?1:0)-(keys.up?1:0);
 if(!dx&&!dy&&pointer.active){const px=pointer.x-player.x,py=pointer.y-player.y,d=Math.hypot(px,py);if(d>10){dx=px/d;dy=py/d}}
 if(!dx&&!dy&&dashTime>0){dx=Math.cos(facing);dy=Math.sin(facing)}
 return [dx,dy];
}
function move(dt){
 moving=false;if(stun>0)return;
 let [dx,dy]=inputDir();if(!dx&&!dy)return;
 const len=Math.hypot(dx,dy),speed=BASE_SPEED*(fx.turbo>0?1.45:1)*(dashTime>0?2.4:1)*(battery<=0?.45:1);
 dx=dx/len*speed*dt;dy=dy/len*speed*dt;facing=Math.atan2(dy,dx);moving=true;
 const room=rooms[roomIndex];
 function step(nx,ny){nx=Math.max(32,Math.min(928,nx));ny=Math.max(32,Math.min(568,ny));const obj=invuln>0?null:hazards.find(o=>Math.hypot(nx-o.x,ny-o.y)<player.r+22);if(obj){breakItem(obj);return}if(!room.furniture.some(o=>rectHit(nx,ny,player.r,o))){player.x=nx;player.y=ny}}
 step(player.x+dx,player.y);if(state==='playing')step(player.x,player.y+dy);
 if((fx.turbo>0||dashTime>0)&&Math.random()<.6)particles.push({x:player.x-Math.cos(facing)*20,y:player.y-Math.sin(facing)*20,vx:0,vy:0,life:.35,max:.35,color:dashTime>0?'#ffffff':'#ffd65c',r:6});
}
function collect(dt){
 const reach=player.r+13+(fx.magnet>0?40:0);
 for(const d of dust){
  if(d.done||state!=='playing')continue;
  const dist=Math.hypot(player.x-d.x,player.y-d.y);
  if(d.kind==='spill'){if(dist<player.r+20){d.prog+=dt;if(Math.random()<.35){puff(d.x,d.y,'#9c7a55',1,40);sfx('spill')}if(d.prog>=d.need)finishDust(d)}else d.prog=Math.max(0,d.prog-dt*.5);continue}
  if(dist<reach)finishDust(d);
 }
}
function finishDust(d){
 d.done=true;cleaned++;combo=comboTimer>0?combo+1:1;comboTimer=1.4;
 const mult=1+Math.min(combo-1,8)*.25,pts=Math.round((POINTS[d.kind]||10)*mult*M().score);score+=pts;
 floater('+'+pts+(combo>2?' x'+mult.toFixed(2).replace(/\.?0+$/,''):''),d.x,d.y-12,combo>2?'#ffdd83':'#ffffff',combo>2?18:15);
 puff(d.x,d.y,d.kind==='shard'?'#dff4ff':'#c89970',7);sfx('pick');
 if(cleaned===dust.length)levelComplete();
}
function spawnPowerup(){
 const room=rooms[roomIndex],spots=dirtCandidates.filter(([x,y])=>validDust(x,y,room)&&Math.hypot(x-player.x,y-player.y)>140&&!powerups.some(p=>Math.hypot(p.x-x,p.y-y)<60));
 if(!spots.length)return;const [x,y]=spots[Math.floor(Math.random()*spots.length)];
 const pool=['turbo','magnet','shield','clock','battery'];if(battery<40)pool.push('battery','battery');if(timeLeft<timeLimit*.35)pool.push('clock');
 powerups.push({x,y,type:pool[Math.floor(Math.random()*pool.length)],life:10});
}
function applyPower(p){
 const P=POWERUPS[p.type];
 if(p.type==='clock')timeLeft+=12;else if(p.type==='battery')battery=Math.min(100,battery+40);else fx[p.type]=P.dur;
 score+=Math.round(25*M().score);floater(P.label,p.x,p.y-30,P.color,20);burst(p.x,p.y,P.color,14);sfx('power');
}

/* ------------------------------------------------------------------ world update */
function updateMoving(dt){
 const room=rooms[roomIndex],T=tuning();elapsed+=dt;
 hazards.forEach((h,i)=>{const offset=Math.sin(elapsed*(T.hazard+i*.12)+h.phase)*h.amp;h.x=h.baseX+(h.axis==='x'?offset:0);h.y=h.baseY+(h.axis==='y'?offset:0)});
 const hit=invuln>0?null:hazards.find(h=>Math.hypot(player.x-h.x,player.y-h.y)<player.r+22);if(hit){breakItem(hit);if(state!=='playing')return}
 walkers.forEach((w,i)=>{const speed=(i?48:65)*T.walk,nx=w.x+Math.cos(w.angle)*speed*dt,ny=w.y+Math.sin(w.angle)*speed*dt;const blocked=nx<45||nx>915||ny<45||ny>555||room.furniture.some(o=>rectHit(nx,ny,22,o))||hazards.some(h=>Math.hypot(nx-h.x,ny-h.y)<60);if(blocked){w.angle+=1.8+i*.45}else{w.x=nx;w.y=ny}if(validDust(w.x,w.y,room))w.lastSafe={x:w.x,y:w.y};w.timer-=dt;if(w.timer<=0&&w.remaining>0){const p=w.lastSafe;if(Math.hypot(p.x-player.x,p.y-player.y)>55){dust.push({x:p.x,y:p.y,done:false,kind:w.kind});w.remaining--}w.timer=T.interval+i*.4}});
 cats.forEach((c,i)=>{
  c.cool-=dt;const dx=player.x-c.x,dy=player.y-c.y,dist=Math.hypot(dx,dy);let ang,speed;
  if(c.cool>0&&c.mode!=='wander'){ang=Math.atan2(-dy,-dx);speed=115*T.walk;c.mode='flee';if(c.cool<1)c.mode='wander'}
  else if(c.cool<=0&&dist<230&&stun<=0){ang=Math.atan2(dy,dx);speed=92*T.walk;c.mode='chase'}
  else{ang=c.angle;speed=55*T.walk;c.mode='wander'}
  const nx=c.x+Math.cos(ang)*speed*dt,ny=c.y+Math.sin(ang)*speed*dt;
  if(!blockedAt(nx,ny,20)){c.x=nx;c.y=ny}else if(!blockedAt(nx,c.y,20))c.x=nx;else if(!blockedAt(c.x,ny,20))c.y=ny;else c.angle+=1.7+i;
  if(c.mode==='wander'&&Math.random()<dt*.4)c.angle+=(Math.random()-.5)*2;
  if(c.mode==='chase'&&dist<player.r+19&&invuln<=0){stun=.8;c.cool=3.5;c.mode='flee';combo=0;shake=.2;sfx('meow');floater('MEOW! STUNNED',player.x,player.y-44,'#ffd65c')}
 });
}
function update(dt){
 invuln=Math.max(0,invuln-dt);stun=Math.max(0,stun-dt);dashTime=Math.max(0,dashTime-dt);dashCd=Math.max(0,dashCd-dt);
 for(const k in fx)fx[k]=Math.max(0,fx[k]-dt);
 comboTimer-=dt;if(comboTimer<=0)combo=0;
 updateMoving(dt);if(state!=='playing')return;
 move(dt);if(state!=='playing')return;
 collect(dt);if(state!=='playing')return;
 const atDock=Math.hypot(player.x-DOCK.x,player.y-DOCK.y)<38;charging=atDock&&battery<100;
 if(atDock)battery=Math.min(100,battery+32*dt);else battery=Math.max(0,battery-(moving?1.6:.25)*M().drain*dt);
 if(battery<20&&!atDock){beepTimer-=dt;if(beepTimer<=0){sfx('beep');beepTimer=battery<=0?.6:1.4}}
 powerTimer-=dt;if(powerTimer<=0){powerTimer=10+Math.random()*6;if(powerups.length<2)spawnPowerup()}
 powerups.forEach(p=>{p.life-=dt;if(p.life>0&&Math.hypot(player.x-p.x,player.y-p.y)<player.r+20){p.life=0;applyPower(p)}});powerups=powerups.filter(p=>p.life>0);
 const before=Math.ceil(timeLeft);timeLeft-=dt;
 if(timeLeft<=10&&timeLeft>0&&Math.ceil(timeLeft)!==before)sfx('tick');
 if(timeLeft<=0){timeLeft=0;if(lives>1){timeLeft=20;floater('OUT OF TIME! +20s',W/2,H/2,'#ff9aa8',26)}loseLife('time')}
 updateEffects(dt);
}

/* ------------------------------------------------------------------ UI */
const uiCache={};
function setText(id,v){if(uiCache[id]!==v){uiCache[id]=v;$(id).textContent=v}}
function setHTML(id,v){if(uiCache['h:'+id]!==v){uiCache['h:'+id]=v;$(id).innerHTML=v}}
function setWidth(id,v){if(uiCache['w:'+id]!==v){uiCache['w:'+id]=v;$(id).style.width=v}}
function effectsLabel(){const a=[];if(fx.turbo>0)a.push('⚡ TURBO '+Math.ceil(fx.turbo)+'s');if(fx.magnet>0)a.push('🧲 MAGNET '+Math.ceil(fx.magnet)+'s');if(fx.shield>0)a.push('🛡️ SHIELD');if(stun>0)a.push('💫 STUNNED');if(battery<=0)a.push('🪫 NO POWER');return a.join(' · ')}
function updateUI(){
 const m=M(),pct=dust.length?Math.round(cleaned/dust.length*100):0,b=Math.ceil(battery);
 setText('roomNumber','LEVEL '+pad(roomIndex+1));setText('modeLabel',m.label.toUpperCase()+' MODE');setText('modeIcon',m.icon);
 setText('roomName',rooms[roomIndex].name.toUpperCase());setText('roomDesc',rooms[roomIndex].desc);
 setText('roomPercent',pct+'%');setWidth('roomBar',pct+'%');
 setText('batteryPercent',b+'%');setWidth('batteryBar',b+'%');
 const low=battery<25;if(uiCache.low!==low){uiCache.low=low;$('batteryBox').classList.toggle('low',low)}
 setText('batteryHint',battery<=0?'No power! Get to the dock ⚡':charging?'Charging at the dock…':low?'Low! Head back to the dock ⚡':'Dock ⚡ recharges you');
 setText('score',score.toLocaleString());
 setText('bestScore','BEST '+(save.best[mode]||0).toLocaleString()+(combo>1?'  ·  COMBO ×'+combo:''));
 setText('roomsDone',completed+' level'+(completed===1?'':'s')+' cleared this run');
 setText('lives','♥'.repeat(Math.max(0,lives))+'♡'.repeat(Math.max(0,m.lives-lives)));
 setText('muteBtn',save.muted?'🔇':'🔊');
 setText('boardLabel',state==='playing'?(effectsLabel()||'CLEANING IN PROGRESS'):state==='paused'?'PAUSED':state==='lost'?'OH NO!':state==='between'||state==='won'?'SPARKLING CLEAN!':'READY TO PLAY');
 const unlocked=save.unlocked[mode]||1,st=save.stars[mode]||[];
 setHTML('roomList',rooms.map((r,i)=>{const done=st[i]>0;return `<div class="room-item ${i===roomIndex?'active':''} ${done?'done':''} ${i>=unlocked?'locked':''}" title="Level ${i+1}: ${r.name}${done?' · '+'★'.repeat(st[i]):''}">${done&&i!==roomIndex?'✓':i+1}</div>`}).join(''));
}
function renderMenu(){
 const unlocked=save.unlocked[mode]||1,st=save.stars[mode]||[];
 if(selectedLevel>=unlocked)selectedLevel=0;
 $('modeLabelRow').classList.toggle('hidden',MODE_KEYS.length<2);$('modeList').classList.toggle('hidden',MODE_KEYS.length<2);
 setHTML('modeList',MODE_KEYS.map(k=>`<button class="mode-chip ${k===mode?'active':''}" data-mode="${k}"><span>${MODES[k].icon}</span>${MODES[k].label.toUpperCase()}</button>`).join(''));
 const best=save.best[mode]||0,totalStars=st.reduce((a,b)=>a+(b||0),0);
 setText('modeBlurb',MODES[mode].blurb+(best?`  ·  Best ${best.toLocaleString()}`:'')+(totalStars?`  ·  ★ ${totalStars}/${rooms.length*3}`:''));
 setHTML('levelSelect',rooms.map((r,i)=>{const locked=i>=unlocked,s=st[i]||0;return `<button class="lvl ${i===selectedLevel?'active':''} ${locked?'locked':''}" data-level="${i}" ${locked?'disabled':''} title="${locked?'Clear the previous level to unlock':r.name}"><b>${locked?'🔒':i+1}</b><small>${'★'.repeat(s)}${'☆'.repeat(3-s)}</small></button>`}).join(''));
 setText('levelName','· '+rooms[selectedLevel].name.toUpperCase());
 $('startBtn').innerHTML=`PLAY LEVEL ${selectedLevel+1} <span>▶</span>`;
}
function starsHTML(n){return `<div class="stars">${[0,1,2].map(i=>`<span class="${i<n?'':'off'}">★</span>`).join('')}</div>`}
function row(label,value){return `<div class="stat-row"><span>${label}</span><b>${value}</b></div>`}
function showModal(kind){
 const m=M(),s=levelStats||{};let icon,eyebrow,title,body,btn,menu=null,stats='';
 if(kind==='menu'){icon='🔥';eyebrow='HARD MODE · ONE HEART · NO MERCY';title='Ready to roll?';body='Suck up every speck, paw print and spill before the clock runs out. Fragile things are on the move — bump one and it shatters! Park on the ⚡ dock to recharge.';btn=null}
 else if(kind==='paused'){icon='⏸';eyebrow='GAME PAUSED';title='Take a breather';body='The dust will wait for you. Press P or Esc to jump back in.';btn='RESUME';menu='QUIT TO MENU'}
 else if(kind==='between'){icon='✦';eyebrow='LEVEL '+(roomIndex+1)+' COMPLETE';title='Level cleared!';body=`Next up: ${rooms[roomIndex+1].name} — ${rooms[roomIndex+1].desc.toLowerCase()}.`;btn='NEXT LEVEL';menu='MENU';
  stats=starsHTML(s.stars)+row('Time bonus',s.timeBonus)+row('Perfect clean (no breaks)',s.perfect||'—')+row('Battery bonus',s.batteryBonus)+(s.heart?row('Heart restored','+1 ♥'):'')+row('Total score',score.toLocaleString())}
 else if(kind==='won'){icon='🏆';eyebrow='ALL '+rooms.length+' LEVELS COMPLETE';title='You cleaned it all!';body=`From a small home to the museum gala, every space is sparkling. You beat Hard mode — now go for 3 stars on every level!`;btn='PLAY AGAIN';menu=null;
  stats=starsHTML(s.stars)+row('Time bonus',s.timeBonus)+row('Perfect clean',s.perfect||'—')+row('Final score',score.toLocaleString())+(s.isBest?'<div class="new-best">★ NEW BEST SCORE ★</div>':'')}
 else if(kind==='lost'){icon='💔';eyebrow='GAME OVER';const b=breakItem.last;title=s.reason==='time'?'Out of time!':'Oops! Something broke.';body=s.reason==='time'?'The clock beat you this time. Grab ⏱️ power-ups and chain combos to move faster!':`You bumped the ${b?b.name.toLowerCase():'fragile item'}. Watch the dotted lines — they show where fragile things move.`;btn='RETRY LEVEL';menu='MENU';
  stats=row('Level reached',(roomIndex+1)+' · '+rooms[roomIndex].name)+row('Score',score.toLocaleString())+(s.isBest?'<div class="new-best">★ NEW BEST SCORE ★</div>':'')}
 setText('modalIcon',icon);setText('modalEyebrow',eyebrow);setText('modalTitle',title);setText('modalText',body);
 $('statsBox').innerHTML=stats;$('statsBox').classList.toggle('hidden',!stats);
 $('menuBox').classList.toggle('hidden',kind!=='menu');
 if(kind==='menu')renderMenu();else $('startBtn').innerHTML=btn+' <span>▶</span>';
 $('menuBtn').classList.toggle('hidden',!menu);if(menu)$('menuBtn').textContent=menu;
 $('overlay').classList.remove('hidden');updateUI();
}
function hideModal(){$('overlay').classList.add('hidden');updateUI()}

/* ------------------------------------------------------------------ input */
$('startBtn').addEventListener('click',primaryAction);
$('menuBtn').addEventListener('click',()=>{sfx('click');goMenu()});
$('restart').addEventListener('click',()=>{sfx('click');goMenu()});
$('pauseBtn').addEventListener('click',()=>{sfx('click');togglePause()});
function toggleMute(){save.muted=!save.muted;persist();updateUI();sfx('click')}
$('muteBtn').addEventListener('click',toggleMute);
$('modeList').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b||state!=='menu')return;mode=b.dataset.mode;save.mode=mode;persist();sfx('click');goMenu()});
$('levelSelect').addEventListener('click',e=>{const b=e.target.closest('[data-level]');if(!b||b.disabled||state!=='menu')return;selectedLevel=+b.dataset.level;sfx('click');goMenu()});
const keyMap={arrowup:'up',w:'up',arrowdown:'down',s:'down',arrowleft:'left',a:'left',arrowright:'right',d:'right'};
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase(),d=keyMap[k];
 if(d){e.preventDefault();keys[d]=true;return}
 if(k===' '||k==='shift'){e.preventDefault();if(!e.repeat)tryDash();return}
 if(k==='p'||k==='escape'){e.preventDefault();togglePause();return}
 if(k==='m'){toggleMute();return}
 if(k==='enter'&&!$('overlay').classList.contains('hidden')&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();primaryAction()}
});
window.addEventListener('keyup',e=>{const d=keyMap[e.key.toLowerCase()];if(d){e.preventDefault();keys[d]=false}});
window.addEventListener('blur',()=>{keys={};pointer.active=false;if(state==='playing')togglePause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')togglePause()});
document.querySelectorAll('[data-dir]').forEach(b=>{const d=b.dataset.dir;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[d]=true});for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>keys[d]=false)});
document.querySelectorAll('[data-action="dash"]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();tryDash()}));
function canvasPoint(e){const r=canvas.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width*W;pointer.y=(e.clientY-r.top)/r.height*H}
canvas.addEventListener('pointerdown',e=>{if(state!=='playing')return;e.preventDefault();canvas.setPointerCapture(e.pointerId);pointer.active=true;canvasPoint(e)});
canvas.addEventListener('pointermove',e=>{if(pointer.active)canvasPoint(e)});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>pointer.active=false);

/* ------------------------------------------------------------------ rendering */
function furniture(o){let [type,x,y,w,h]=o;if(type==='wall'){rounded(x,y+4,w,h,5,'#6d6280');rounded(x,y,w,h,5,'#eee4d8','#a99ba7');return}ctx.save();ctx.shadowColor='#765c4630';ctx.shadowBlur=10;ctx.shadowOffsetY=5;let colors={sofa:'#799c8c',table:'#a77b5e',shelf:'#b99471',plant:'#c38e72',bed:'#e4ddd7',toybox:'#d19e74',desk:'#ad8b72',cushion:'#dab29e',chair:'#88a19c',counter:'#95ada2',pedestal:'#cfc6b8',bench:'#8a6f5c'};rounded(x,y,w,h,type==='pedestal'?8:15,colors[type]||'#aaa');ctx.restore();if(type==='sofa'){rounded(x+10,y+10,w-20,h*.36,9,'#9dbbaa');rounded(x+12,y+h*.5,w/2-17,h*.36,8,'#a8c4b2');rounded(x+w/2+5,y+h*.5,w/2-17,h*.36,8,'#a8c4b2')}if(type==='bed'){rounded(x+8,y+8,w-16,h-16,10,'#faf5e9');rounded(x+10,y+h*.43,w-20,h*.5,5,'#adc8bb');rounded(x+20,y+17,w*.35,25,7,'#fff');rounded(x+w*.58,y+17,w*.32,25,7,'#fff')}if(type==='table'||type==='desk'||type==='counter'){rounded(x+7,y+7,w-14,h-14,9,type==='counter'?'#dfe4d3':'#d2b28d');if(type==='desk'){rounded(x+w*.35,y+10,w*.3,35,4,'#6c8b82');rounded(x+w*.42,y+14,w*.16,20,2,'#c7ded4')}if(type==='table'){circle(x+w/2,y+h/2,17,'#b5c9ad');text('✿',x+w/2,y+h/2,18,'#fff')}}if(type==='shelf'){for(let i=0;i<4;i++)rounded(x+13+i*(w-30)/4,y+12,(w-45)/4,h-24,3,['#d6c1a3','#9fb9a3','#e8d9ba','#b8c8b8'][i])}if(type==='plant'){circle(x+w/2,y+h/2,Math.min(w,h)*.31,'#d6aa86');for(let a=0;a<6;a++){let angle=a*Math.PI/3;circle(x+w/2+Math.cos(angle)*18,y+h/2+Math.sin(angle)*18,14,'#6b9b75')}circle(x+w/2,y+h/2,10,'#8db58a')}if(type==='chair'||type==='cushion'){rounded(x+10,y+10,w-20,h-20,12,'#b6cbc0')}if(type==='toybox'){rounded(x+8,y+8,w-16,h-16,8,'#e7bd91');text('★  ●  ▲',x+w/2,y+h/2,22,'#f7ebd8')}if(type==='pedestal'){rounded(x+7,y+7,w-14,h-14,6,'#f1ece2');circle(x+w/2,y+h/2,Math.min(w,h)*.2,'#e0b85c')}if(type==='bench'){for(let i=0;i<3;i++)rounded(x+8,y+8+i*(h-16)/3,w-16,(h-16)/3-3,3,'#a88a72')}}
function drawDock(){const pulse=charging?(Math.sin(elapsed*8)+1)/2:0;rounded(DOCK.x-40,DOCK.y-34,80,68,16,'#3c4370cc','#8ee9c4');ring(DOCK.x,DOCK.y,29,charging?`rgba(142,233,196,${.5+pulse*.5})`:'#8ee9c466',charging?5:3);text('⚡',DOCK.x+29,DOCK.y-26,16);text('DOCK',DOCK.x,DOCK.y+42,11,'#4b3151','900')}
function drawDust(d){
 if(d.kind==='spill'){ctx.beginPath();ctx.ellipse(d.x,d.y,24,17,.3,0,Math.PI*2);ctx.fillStyle='#7a4e26b0';ctx.fill();ctx.beginPath();ctx.ellipse(d.x-6,d.y-4,9,5,.3,0,Math.PI*2);ctx.fillStyle='#b9895c99';ctx.fill();if(d.prog>0)ring(d.x,d.y,28,'#ffffff',4,-Math.PI/2,-Math.PI/2+Math.PI*2*d.prog/d.need);return}
 circle(d.x,d.y,12,'#8d67402a');
 if(d.kind==='human')text('👣',d.x,d.y,22);else if(d.kind==='dog')text('🐾',d.x,d.y,20);
 else if(d.kind==='shard'){ctx.fillStyle='#e6f6ff';ctx.strokeStyle='#7fb2cc';ctx.lineWidth=1.5;for(const [ox,oy,s] of [[-5,-2,7],[5,3,6],[0,6,5]]){ctx.beginPath();ctx.moveTo(d.x+ox,d.y+oy-s);ctx.lineTo(d.x+ox+s,d.y+oy+s*.6);ctx.lineTo(d.x+ox-s*.8,d.y+oy+s*.4);ctx.closePath();ctx.fill();ctx.stroke()}}
 else{circle(d.x-3,d.y+1,4,'#9b7454');circle(d.x+4,d.y-3,3,'#a67f5a');circle(d.x+5,d.y+5,2.5,'#8f694b')}
}
function drawPlayer(){
 ctx.save();ctx.translate(player.x,player.y);
 if(invuln>0&&Math.floor(invuln*12)%2)ctx.globalAlpha=.45;
 if(fx.magnet>0){ctx.setLineDash([4,6]);ring(0,0,player.r+40,'#ff8fa388',2);ctx.setLineDash([])}
 ctx.shadowColor='#604b3b55';ctx.shadowBlur=11;ctx.shadowOffsetY=6;circle(0,0,23,battery<=0?'#6a4a55':'#426a63');ctx.shadowColor='transparent';
 circle(0,-3,20,'#eaf1e8');circle(0,-4,14,fx.turbo>0?'#ffe39a':'#b8d5c3');circle(0,-5,8,'#e5f2e9');
 circle(-9,-13,3,battery<20&&Math.floor(elapsed*4)%2?'#ff5a6e':'#8ee9c4');
 ctx.save();ctx.rotate(facing);rounded(11,-7,8,14,4,'#5d9081');ctx.restore();
 if(fx.shield>0)ring(0,0,31,`rgba(143,216,255,${.6+Math.sin(elapsed*6)*.3})`,4);
 ctx.restore();
 if(stun>0)text('💫',player.x,player.y-34,22);
}
function drawTimer(){
 const t=Math.max(0,Math.ceil(timeLeft)),urgent=timeLeft<=10&&state==='playing',label=`⏱ ${Math.floor(t/60)}:${pad(t%60)}`;
 rounded(W-152,14,138,40,10,urgent&&Math.floor(elapsed*4)%2?'#c2414fe8':'#242a4ee8','#ffffff2b');text(label,W-83,35,20,'#fff','900');
 const bar=Math.max(0,Math.min(1,timeLeft/timeLimit));rounded(W-146,49,126*bar,3,2,urgent?'#ff9aa8':'#8ee9c4');
 if(combo>1&&state==='playing'){rounded(W-152,60,138,28,9,'#ffdd83e8');text('COMBO ×'+combo,W-83,74,14,'#4b3151','900');rounded(W-146,84,126*Math.max(0,comboTimer/1.4),2,1,'#c68233')}
}
function draw(){
 const room=rooms[roomIndex];
 ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake*24,(Math.random()-.5)*shake*24);
 ctx.fillStyle=room.floor;ctx.fillRect(-20,-20,1000,640);ctx.strokeStyle='#8e6f5422';ctx.lineWidth=2;for(let y=0;y<600;y+=60){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(960,y);ctx.stroke();for(let x=(y/60%2)*90;x<960;x+=180){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+60);ctx.stroke()}}
 rounded(18,18,924,564,12,'#ffffff12','#ffffff75');rounded(325,200,310,210,70,room.rug+'88');ctx.strokeStyle='#ffffff45';ctx.lineWidth=2;ctx.setLineDash([5,8]);ctx.strokeRect(340,215,280,180);ctx.setLineDash([]);
 drawDock();room.furniture.forEach(furniture);
 hazards.forEach(h=>{ctx.beginPath();ctx.setLineDash([5,7]);ctx.strokeStyle='#c76e55aa';ctx.lineWidth=2;ctx.moveTo(h.baseX-(h.axis==='x'?h.amp:0),h.baseY-(h.axis==='y'?h.amp:0));ctx.lineTo(h.baseX+(h.axis==='x'?h.amp:0),h.baseY+(h.axis==='y'?h.amp:0));ctx.stroke();ctx.setLineDash([])});
 dust.forEach(d=>{if(!d.done)drawDust(d)});
 powerups.forEach(p=>{if(p.life<3&&Math.floor(p.life*8)%2)return;const P=POWERUPS[p.type],bob=Math.sin(elapsed*4+p.x)*4;ring(p.x,p.y+bob,24,P.color,4);circle(p.x,p.y+bob,21,'#fffdf5');text(P.icon,p.x,p.y+bob+1,22)});
 hazards.forEach(h=>{const near=Math.hypot(player.x-h.x,player.y-h.y)<95&&state==='playing';if(near)ring(h.x,h.y,36+Math.sin(elapsed*12)*3,'#ff5a6e',3);circle(h.x,h.y,31,'#fff9ec');circle(h.x,h.y,26,'#e9a785');text(h.icon,h.x,h.y+1,27);circle(h.x+23,h.y-23,12,'#ce765c');text('!',h.x+23,h.y-23,15,'white','900')});
 walkers.forEach(w=>{circle(w.x,w.y,23,'#ffffffb8');text(w.icon,w.x,w.y,31)});
 cats.forEach(c=>{circle(c.x,c.y,22,c.mode==='chase'?'#ffe1e1d0':'#ffffffb8');text('🐈',c.x,c.y,29);if(c.mode==='chase'){circle(c.x+18,c.y-20,10,'#ff5a6e');text('!',c.x+18,c.y-20,13,'#fff','900')}if(c.mode==='flee')text('💨',c.x-20,c.y+10,16)});
 drawPlayer();
 particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life/p.max);circle(p.x,p.y,p.r,p.color)});ctx.globalAlpha=1;
 floaters.forEach(f=>{ctx.globalAlpha=Math.min(1,f.life*2);ctx.lineWidth=4;ctx.strokeStyle='#2a2445aa';ctx.font=`900 ${f.size}px ${FONT}`;ctx.textAlign='center';ctx.strokeText(f.t,f.x,f.y);text(f.t,f.x,f.y,f.size,f.color,'900')});ctx.globalAlpha=1;
 ctx.restore();
 if(battery<=0&&state==='playing'){const g=ctx.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.85);g.addColorStop(0,'#ff000000');g.addColorStop(1,'#c2414f55');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 drawTimer();
}
function frame(t){const dt=Math.min((t-lastTime)/1000||0,.04);lastTime=t;if(state==='playing')update(dt);else updateEffects(dt);draw();updateUI();requestAnimationFrame(frame)}
roomIndex=selectedLevel;initRoom();showModal('menu');requestAnimationFrame(frame);
