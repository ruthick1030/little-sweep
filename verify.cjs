const fs=require('fs'),vm=require('vm');
const els={};
function el(id){return els[id]??={style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},addEventListener(){},getContext(){return {}},innerHTML:'',textContent:''}}
const sandbox={document:{getElementById:el,querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},requestAnimationFrame(){},setTimeout(){},console,Math};
const source=fs.readFileSync('dist/classic/game.js','utf8')+`
function check(c,msg){if(!c)throw Error(msg)}
for(let i=1;i<difficulty.length;i++){const a=difficulty[i-1],b=difficulty[i];check(b.hazard>a.hazard&&b.walk>a.walk&&b.prints>=a.prints&&b.interval<a.interval,'difficulty does not rise at level '+(i+1))}
check(difficulty.length===rooms.length,'tuning/room count mismatch');
for(let i=1;i<MODE_KEYS.length;i++){const a=MODES[MODE_KEYS[i-1]],b=MODES[MODE_KEYS[i]];check(b.hazard>a.hazard&&b.lives<=a.lives&&b.time<a.time&&b.drain>a.drain,'mode '+MODE_KEYS[i]+' is not harder')}
let counts=[];
for(const mk of MODE_KEYS){mode=mk;
 for(let i=0;i<rooms.length;i++){
  roomIndex=i;initRoom();if(mk==='hard')counts.push(dust.length);
  const room=rooms[i],seen=new Set(),queue=[[110,530]];seen.add('110,530');
  function clear(x,y){return x>=32&&x<=928&&y>=32&&y<=568&&!room.furniture.some(o=>rectHit(x,y,21,o))&&!room.fragile.some(o=>Math.hypot(x-o[1],y-o[2])<43)}
  for(let q=0;q<queue.length;q++){let [x,y]=queue[q];for(let [dx,dy] of [[10,0],[-10,0],[0,10],[0,-10]]){let nx=x+dx,ny=y+dy,k=nx+','+ny;if(!seen.has(k)&&clear(nx,ny)){seen.add(k);queue.push([nx,ny])}}}
  const unreachable=dust.filter(d=>!queue.some(([x,y])=>Math.hypot(x-d.x,y-d.y)<34));
  check(!unreachable.length,room.name+' unreachable dust '+JSON.stringify(unreachable));
  check(dust.length>0,room.name+' has no dust');
  check(hazards.every(h=>h.amp>0),room.name+' has a hazard that cannot move');
  check(timeLimit>30,room.name+' time limit too small: '+timeLimit);
  for(const c of cats)check(!blockedAt(c.x,c.y,20),room.name+' cat spawned inside furniture');
 }
}
mode='hard';
for(let i=0;i<rooms.length;i++){
 roomIndex=i;initRoom();state='playing';const old=hazards.map(h=>[h.x,h.y]);
 for(let j=0;j<300;j++){updateMoving(.04);invuln=5}
 check(hazards.some((h,k)=>Math.hypot(h.x-old[k][0],h.y-old[k][1])>1),rooms[i].name+' hazards did not move');
 for(const kind of ['dog','human'])check(dust.some(d=>d.kind===kind),rooms[i].name+' missing '+kind+' footprints');
 if(i>=MODES.hard.cat)check(cats.length===1,rooms[i].name+' should have a cat on hard');
 if(difficulty[i].spills)check(dust.some(d=>d.kind==='spill'),rooms[i].name+' missing spills');
}
// hard mode: one break ends the game
mode='hard';lives=MODES.hard.lives;roomIndex=0;initRoom();state='playing';let f=rooms[0].fragile[0];player.x=f[1]-50;player.y=f[2];keys={right:true};move(.04);check(state==='lost','hard: fragile collision did not end game');
// normal mode: first break costs a heart, item shatters into shards, invulnerability follows
mode='hard';lives=2;roomIndex=0;initRoom();state='playing';const n0=dust.length,h0=hazards.length;player.x=hazards[0].x;player.y=hazards[0].y;keys={};updateMoving(.01);
check(state==='playing'&&lives===1,'normal: break should cost one heart, state='+state+' lives='+lives);
check(hazards.length===h0-1&&dust.length>n0&&dust.some(d=>d.kind==='shard'),'normal: broken item should leave shards');
check(invuln>0,'normal: no invulnerability after a break');
// shield absorbs a hit
roomIndex=0;lives=2;initRoom();state='playing';fx.shield=5;player.x=hazards[0].x;player.y=hazards[0].y;updateMoving(.01);check(lives===2&&state==='playing'&&fx.shield===0,'shield did not absorb the hit');
// timer running out costs a heart and gives extra time
roomIndex=0;lives=2;initRoom();state='playing';timeLeft=.01;player.x=500;player.y=520;update(.02);check(lives===1&&timeLeft>15,'timeout should cost a heart and add time');
roomIndex=0;lives=1;initRoom();state='playing';timeLeft=.01;player.x=500;player.y=520;update(.02);check(state==='lost','timeout with last heart should end game');
// battery drains away from dock, recharges at dock, and no power slows the robot
roomIndex=0;initRoom();state='playing';player.x=500;player.y=520;battery=50;keys={left:true};for(let j=0;j<10;j++)update(.04);check(battery<50,'battery did not drain');
player.x=DOCK.x;player.y=DOCK.y;keys={};const b0=battery;update(.04);check(battery>b0,'battery did not recharge at dock');
player.x=500;player.y=520;battery=0;keys={left:true};let x0=player.x;move(.04);check(Math.abs(x0-player.x)<BASE_SPEED*.04*.5,'no-power robot is not slowed');
// spills need the robot to stay on them
roomIndex=1;initRoom();state='playing';const sp=dust.find(d=>d.kind==='spill');player.x=sp.x;player.y=sp.y;collect(.1);check(!sp.done,'spill cleaned instantly');for(let j=0;j<10;j++)collect(.1);check(sp.done,'spill never cleaned');
// combo multiplies points
roomIndex=0;initRoom();state='playing';score=0;const [d1,d2]=dust;player.x=d1.x;player.y=d1.y;collect(.01);const s1=score;player.x=d2.x;player.y=d2.y;collect(.01);check(score-s1>s1,'combo did not raise points');
// power-ups apply
roomIndex=0;initRoom();state='playing';battery=10;applyPower({type:'battery',x:0,y:0});check(battery===50,'battery power-up');const t0=timeLeft;applyPower({type:'clock',x:0,y:0});check(timeLeft===t0+12,'clock power-up');
// dash
roomIndex=0;initRoom();state='playing';tryDash();check(dashTime>0&&dashCd>0,'dash did not trigger');
// winning the final level saves stars and best score
roomIndex=rooms.length-1;lives=2;score=0;completed=rooms.length-1;initRoom();state='playing';dust.forEach(d=>d.done=true);let d=dust[0];d.done=false;cleaned=dust.length-1;player.x=d.x-30;player.y=d.y;keys={right:true};move(.04);collect(.04);
check(state==='won'&&completed===rooms.length,'final dust did not win');check(save.stars.hard[rooms.length-1]>=1,'stars not saved');check(save.best.hard===score,'best score not saved');
// clearing a level unlocks the next
mode='hard';save.unlocked.hard=1;roomIndex=0;initRoom();state='playing';dust.forEach(x=>x.done=true);cleaned=dust.length-1;dust[0].done=false;player.x=dust[0].x;player.y=dust[0].y;collect(.01);check(state==='between'&&save.unlocked.hard===2,'level 2 not unlocked');
console.log('Dust counts (hard):',counts.join(', '));
console.log('All '+rooms.length+' levels reachable in all '+MODE_KEYS.length+' modes; hazards, tracks, cats, spills, hearts, shield, timer, battery, combos, power-ups, dash, unlocks and victory passed.');`;
vm.runInNewContext(source,sandbox);
