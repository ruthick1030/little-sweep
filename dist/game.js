'use strict';
(()=>{
const $=id=>document.getElementById(id);
const THREE=window.THREE;
if(!THREE){$('loadMsg').textContent='Could not load the 3D engine. Check your internet connection and reload.';return}

/* =========================================================== constants */
const R=.175,CLEAN_R=.30,SIDE_R=.42,CPM=16,MAX_V=1.4,STEER=7.5,TARGET=.85,ROOM_TARGET=.8,DOCK_OFF=.38;
const MODES=[{label:'Quiet',power:.5,drain:.04,hum:.4},{label:'Balanced',power:.72,drain:.11,hum:.6},{label:'Turbo',power:.9,drain:.22,hum:.8},{label:'Max',power:1,drain:.36,hum:1}];
const HAZ={sock:{name:'Sock',r:.11,jam:5,tangle:12},cable:{name:'Charging cable',r:.05,jam:6,tangle:40},lego:{name:'Toy brick',r:.05,jam:4,tangle:6},poop:{name:'Pet accident',r:.08}};
const SAVE_KEY='littleSweep3d.v2';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const angDiff=(a,b)=>{let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d};
function rng(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* =========================================================== levels (metres; x right, z down the plan) */
const LEVELS=[
{name:'Small Home',desc:'Cosy 1-bed cottage · cat',size:[9,7],seed:11,binTrips:.9,paws:0,
 floors:[[0,0,6,7,'wood'],[0,0,3.9,1.2,'tile'],[6,0,3,4.2,'wood'],[6,4.2,3,2.8,'tile']],
 walls:[[6,0,6,1.6],[6,2.5,6,4.2],[6,4.2,6,5.2],[6,6.1,6,7],[6,4.2,9,4.2]],
 rugs:[[1.9,5.4,2.4,2.0,'#9b5a48'],[7.5,2.0,2.4,1.7,'#557a8c']],
 furn:[['counter',1.45,.32,2.9,.6],['fridge',3.28,.38,.75,.7],['table',1.7,2.1,1.2,.8],['chair',1.35,2.85,.44,.44,'s'],['chair',2.05,2.85,.44,.44,'s'],['chair',1.35,1.35,.44,.44,'n'],
  ['tvstand',.27,5.4,.45,1.6,'w'],['sofa',3.45,5.4,.95,2.1,'e'],['coffee',1.9,5.4,.6,1.1],['plant',5.65,.45,.24],
  ['bed',7.5,1.25,1.6,2.1,'n'],['nightstand',8.65,.3,.42,.42,'n'],['nightstand',6.35,.3,.42,.42,'n'],['wardrobe',8.7,3.35,.5,1.4,'e'],
  ['tub',7.6,4.65,1.7,.72,'n'],['toilet',8.62,6.4,.62,.45,'e'],['vanity',7.2,6.72,.9,.5,'s']],
 fragile:[[5.55,6.5]],bowls:[[4.05,.3]],dock:[4.7,.25,'n'],pets:['cat'],
 hazards:[['sock',7.4,3.3],['cable',[[.5,4.62],[.9,4.4],[1.3,4.55],[1.55,4.3]]]],
 stains:[[2.6,1.4,.22,'coffee'],[.8,3.2,.2,'juice'],[7.3,5.9,.25,'mud']]},
{name:'Apartment',desc:'2-bed flat · carpets · dog',size:[11,8],seed:23,binTrips:1.3,paws:5,
 floors:[[0,0,6,8,'wood'],[0,0,3.3,2.9,'tile'],[6,0,5,3.4,'carpet'],[6,3.4,5,1.6,'tile'],[6,5,5,3,'carpet']],
 walls:[[6,0,6,2.2],[6,3.1,6,3.8],[6,4.7,6,5.4],[6,6.3,6,8],[6,3.4,11,3.4],[6,5,11,5]],
 rugs:[[3,6.35,2.8,1.8,'#3f5f7a']],
 furn:[['counter',1.5,.32,3.0,.6],['fridge',3.38,.38,.75,.7],['island',1.5,1.95,1.6,.75],['table',4.6,1.7,1.4,.9],['chair',4.25,2.4,.42,.42,'s'],['chair',4.95,2.4,.42,.42,'s'],['chair',4.25,1.0,.42,.42,'n'],['chair',4.95,1.0,.42,.42,'n'],
  ['tvstand',3,7.75,1.8,.45,'s'],['sofa',3,5.3,2.2,.92,'n'],['coffee',3,6.45,1.1,.6],['armchair',.55,6.9,.85,.85,'w'],['plant',5.6,7.55,.25],['bookshelf',.25,4.0,.42,1.4,'w'],
  ['bed',8.5,1.15,1.8,2.1,'n'],['nightstand',7.3,.3,.42,.42,'n'],['nightstand',9.7,.3,.42,.42,'n'],['wardrobe',10.7,2.4,.55,1.6,'e'],
  ['vanity',7.0,3.68,.9,.5,'n'],['tub',9.6,4.62,1.8,.7,'s'],['toilet',10.65,3.75,.62,.45,'e'],
  ['bed',9.4,6.95,1.6,2.0,'s'],['desk',7.0,7.62,1.2,.6,'s'],['chair',7.0,7.0,.44,.44,'n'],['dresser',10.7,5.7,.5,1.0,'e']],
 fragile:[[.45,3.0],[10.6,.4]],bowls:[[4.0,.25]],dock:[5.0,7.75,'s'],pets:['dog'],
 hazards:[['sock',8.2,2.8],['cable',[[6.9,7.25],[7.3,6.95],[7.7,7.05],[7.95,6.75]]],['poop',4.9,4.3],['sock',2.0,3.6]],
 stains:[[1.0,1.2,.22,'coffee'],[3.6,2.0,.2,'juice'],[4.6,3.4,.22,'juice'],[8.0,4.4,.24,'mud']]},
{name:'Townhome',desc:'Upper floor · open stairwell · cat',size:[10,7.5],seed:37,binTrips:1.4,paws:0,
 floors:[[3.5,2.6,3,4.9,'wood'],[3.5,0,.7,2.6,'wood'],[5.4,0,1.1,2.6,'wood'],[0,0,3.5,3.8,'carpet'],[0,3.8,3.5,3.7,'wood'],[6.5,0,3.5,4.5,'carpet'],[6.5,4.5,3.5,3,'tile']],
 walls:[[3.5,0,3.5,2.6],[3.5,3.5,3.5,3.8],[0,3.8,3.5,3.8],[3.5,6.6,3.5,7.5],[6.5,0,6.5,2.8],[6.5,3.7,6.5,5.2],[6.5,6.1,6.5,7.5],[6.5,4.5,10,4.5]],
 rails:[[4.2,0,4.2,2.6],[5.4,0,5.4,2.6]],cliffs:[[4.26,.06,1.08,2.54]],
 rugs:[[1.6,2.7,1.8,1.1,'#d98c5f'],[1.5,5.6,2.0,2.2,'#5f8a6a']],
 furn:[['bed',.75,1.1,1.0,1.95,'n'],['toybox',2.7,.35,.8,.5,'n'],['sofa',.5,5.6,.92,2.1,'w'],['coffee',1.55,5.6,.6,1.0],['bookshelf',1.6,7.25,1.6,.42,'s'],
  ['console',5.0,7.25,1.2,.4,'s'],['plant',6.1,.4,.22],
  ['bed',8.3,1.2,1.9,2.1,'n'],['nightstand',7.05,.3,.42,.42,'n'],['nightstand',9.55,.3,.42,.42,'n'],['dresser',8.3,4.19,1.4,.5,'s'],['armchair',9.55,3.3,.75,.75,'e'],
  ['vanity',8.0,4.8,1.2,.5,'n'],['tub',8.9,7.1,1.8,.7,'s'],['toilet',9.65,5.4,.62,.45,'e']],
 fragile:[[3.95,7.1]],bowls:[[6.15,7.2]],dock:[2.9,7.3,'s'],pets:['cat'],
 hazards:[['lego',2.2,1.9],['lego',1.3,3.2],['sock',8.6,2.9],['cable',[[9.6,.58],[9.45,.95],[9.75,1.3]]]],
 stains:[[7.4,6.0,.23,'coffee'],[9.1,5.9,.22,'juice'],[5.0,5.4,.24,'mud'],[4.0,3.2,.2,'juice']]},
{name:'Mansion',desc:'Grand estate · gallery of vases · dog & cat',size:[16,12],seed:51,binTrips:2.2,paws:6,
 floors:[[0,0,6,5,'wood'],[0,5,6,7,'wood'],[6,0,4,12,'marble'],[10,0,6,6,'tile'],[10,6,6,6,'wood']],
 walls:[[6,0,6,2.0],[6,3.2,6,7.2],[6,9.0,6,12],[0,5,2.4,5],[3.4,5,6,5],[10,0,10,2.4],[10,3.6,10,7.6],[10,9.4,10,12],[10,6,11.6,6],[13.4,6,16,6]],
 rugs:[[3,2.6,3,2.2,'#7a3b3b'],[2.8,9.4,4,3,'#2f4f6f'],[13,9,4.4,2.6,'#6d5a3a'],[8,11.2,2.2,1.2,'#8a2f3a']],
 furn:[['bookshelf',1.5,.25,2.8,.42,'n'],['bookshelf',4.5,.25,2.4,.42,'n'],['desk',3,2.4,1.6,.8,'n'],['chair',3,3.15,.46,.46,'s'],['armchair',.6,4.2,.8,.8,'w'],['globe',5.3,4.3,.25],
  ['sofa',2.8,11.5,3.0,.9,'s'],['sofa',.5,9.2,.9,2.4,'w'],['coffee',2.8,9.6,1.4,.7],['piano',1.6,6.4,1.5,1.4,'n'],['plant',5.6,11.6,.26],
  ['bench',8,3.0,1.4,.45],['roundtable',8,8.8,.55],['plant',6.5,11.5,.26],['plant',9.5,11.5,.26],
  ['fridge',10.45,.38,.75,.7],['counter',13.4,.32,5.0,.6],['counter',15.68,3.0,.6,3.0,'e'],['island',13,3,2.4,1.0],['stool',12.5,3.8,.38,.38],['stool',13.5,3.8,.38,.38],
  ['table',13,9,3.2,1.1],['chair',12,8.0,.46,.46,'n'],['chair',13,8.0,.46,.46,'n'],['chair',14,8.0,.46,.46,'n'],['chair',12,10.0,.46,.46,'s'],['chair',13,10.0,.46,.46,'s'],['chair',14,10.0,.46,.46,'s'],
  ['sideboard',15.7,9,.5,2.0,'e'],['plant',10.6,11.5,.26],['plant',15.5,11.5,.26]],
 fragile:[[5.55,5.45],[6.45,1.4],[9.55,1.4],[6.45,4.4],[9.55,4.4]],bowls:[[11.2,5.6]],dock:[8,.25,'n'],pets:['dog','cat'],
 hazards:[['sock',3.6,6.6],['cable',[[3.9,2.95],[4.3,3.2],[4.8,3.1],[5.1,3.4]]],['poop',8.7,7.3],['lego',13.6,7.0],['sock',12.6,4.6]],
 stains:[[11.4,1.6,.22,'coffee'],[14.6,1.8,.23,'juice'],[12.5,5.0,.24,'coffee'],[7.2,8.0,.24,'mud'],[9.2,10.2,.22,'mud'],[8.0,4.9,.22,'juice']]}
];

/* =========================================================== rooms & missions */
const ROOMS=[
 [['Kitchen',0,0,6,3],['Living room',0,3,6,7],['Bedroom',6,0,9,4.2],['Bathroom',6,4.2,9,7]],
 [['Kitchen',0,0,6,3.4],['Living room',0,3.4,6,8],['Bedroom',6,0,11,3.4],['Bathroom',6,3.4,11,5],["Kids' room",6,5,11,8]],
 [["Kids' room",0,0,3.5,3.8],['Loft',0,3.8,3.5,7.5],['Hallway',3.5,0,6.5,7.5],['Master bedroom',6.5,0,10,4.5],['Bathroom',6.5,4.5,10,7.5]],
 [['Library',0,0,6,5],['Great room',0,5,6,12],['Gallery',6,0,10,6],['Foyer',6,6,10,12],['Kitchen',10,0,16,6],['Dining room',10,6,16,12]]];
const DEEP={name:'Deep clean',type:'deep',brief:'The full job: 85% of the whole home, every stain mopped, then back on the dock.'};
const MISSIONS=[
 [{name:'First sweep',type:'room',rooms:['Living room'],brief:'Vacuum the living room before the family wakes up.'},
  {name:'Cereal disaster',type:'debris',rooms:['Kitchen'],n:35,item:'cereal',brief:'The cereal box hit the kitchen floor. Suck up every piece.'},
  {name:'Muddy paws',type:'stains',rooms:['Kitchen','Living room','Bathroom'],n:7,item:'paw',brief:'Mochi walked in from the garden. Mop all the paw prints.'},
  {name:'Bedroom refresh',type:'room',rooms:['Bedroom'],brief:'Guests are coming. Get the bedroom spotless.'},DEEP],
 [{name:'Movie night mess',type:'room',rooms:['Living room'],brief:'Popcorn dust everywhere. Clean the living room.'},
  {name:'Crumbs everywhere',type:'debris',rooms:['Kitchen'],n:45,item:'crumb',brief:'Toast for breakfast, crumbs for you. Pick up every one.'},
  {name:"Biscuit's mud trail",type:'stains',rooms:['Kitchen','Living room','Bathroom'],n:9,item:'paw',brief:'Biscuit came back from the park. Mop the muddy paws.'},
  {name:'Bedroom swap',type:'room',rooms:['Bedroom',"Kids' room"],brief:'Both bedrooms, before bedtime.'},DEEP],
 [{name:'Loft tidy-up',type:'room',rooms:['Loft'],brief:'Clean the loft. Mind the open stairwell!'},
  {name:'Toy explosion',type:'debris',rooms:["Kids' room"],n:40,item:'confetti',brief:'Craft time went wrong. Vacuum up all the confetti.'},
  {name:'Bath time splashes',type:'stains',rooms:['Bathroom','Hallway'],n:8,item:'juice',brief:'Bubble bath and juice everywhere. Mop every spill.'},
  {name:'Master suite',type:'room',rooms:['Master bedroom'],brief:'Clean the master bedroom.'},DEEP],
 [{name:'Gallery dusting',type:'room',rooms:['Gallery'],brief:'Dust the gallery without touching a single vase.'},
  {name:'After-party',type:'debris',rooms:['Dining room'],n:60,item:'confetti',brief:'Last night was a party. Vacuum all the confetti.'},
  {name:'Kitchen spills',type:'stains',rooms:['Kitchen'],n:8,item:'coffee',brief:'Coffee everywhere. Mop all the spills.'},
  {name:'Grand rooms',type:'room',rooms:['Great room','Foyer'],brief:'Clean the great room and the foyer.'},DEEP]];
const MCOUNT=MISSIONS.reduce((a,m)=>a+m.length,0);
const mid=(h,m)=>h+'-'+m,gIndex=(h,m)=>{let g=0;for(let i=0;i<h;i++)g+=MISSIONS[i].length;return g+m};
function fromG(g){for(let h=0;h<MISSIONS.length;h++){if(g<MISSIONS[h].length)return[h,g];g-=MISSIONS[h].length}return null}
function unlocked(h,m){const g=gIndex(h,m);if(g===0)return true;const [ph,pm]=fromG(g-1);return (save.stars[mid(ph,pm)]||0)>0}

/* =========================================================== save */
function loadSave(){const d={stars:{},best:{},muted:false};try{return Object.assign(d,JSON.parse(localStorage.getItem(SAVE_KEY)||'null')||{})}catch(e){return d}}
const save=loadSave();
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch(e){}}

/* =========================================================== renderer & scene */
const canvas=$('view');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color('#dfe6ec');
const camera=new THREE.PerspectiveCamera(55,1,.03,80);
const hemi=new THREE.HemisphereLight(0xfffaf0,0x8c7b66,.62);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0dc,.95);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;scene.add(sun);scene.add(sun.target);
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?70:55;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

/* =========================================================== procedural textures */
function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const tr=rng(7);
const TEX={
 wood:canvasTex(512,512,(g,w,h)=>{const rows=8,ph=h/rows;for(let r=0;r<rows;r++){let x=-(tr()*w);while(x<w){const len=w*(.45+tr()*.5),tone=150+tr()*40;g.fillStyle=`rgb(${tone+40},${tone+8},${tone-38})`;g.fillRect(x,r*ph,len,ph);g.strokeStyle='rgba(90,55,25,.18)';g.lineWidth=1;for(let k=0;k<7;k++){g.beginPath();const y0=r*ph+tr()*ph;g.moveTo(x,y0);for(let s=0;s<=len;s+=16)g.lineTo(x+s,y0+Math.sin(s*.03+k)*2.5);g.stroke()}g.fillStyle='rgba(60,35,15,.45)';g.fillRect(x,r*ph,2,ph);x+=len}g.fillStyle='rgba(50,30,12,.5)';g.fillRect(0,r*ph,w,2)}}),
 tile:canvasTex(512,512,(g,w,h)=>{g.fillStyle='#bfc3c4';g.fillRect(0,0,w,h);const n=4,s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const t=226+tr()*14;g.fillStyle=`rgb(${t},${t-2},${t-6})`;g.fillRect(i*s+3,j*s+3,s-6,s-6);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(i*s+3,j*s+3,s-6,4)}}),
 marble:canvasTex(512,512,(g,w,h)=>{g.fillStyle='#f1efea';g.fillRect(0,0,w,h);for(let k=0;k<14;k++){g.strokeStyle=`rgba(120,120,128,${.08+tr()*.18})`;g.lineWidth=.6+tr()*1.8;g.beginPath();let x=tr()*w,y=tr()*h;g.moveTo(x,y);for(let s=0;s<40;s++){x+=(tr()-.4)*30;y+=(tr()-.5)*30;g.lineTo(x,y)}g.stroke()}g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=2;g.strokeRect(0,0,w,h)}),
 carpet:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#cdbfa9';g.fillRect(0,0,w,h);for(let k=0;k<9000;k++){const t=tr();g.fillStyle=t<.5?'rgba(255,255,255,.12)':'rgba(70,50,30,.12)';g.fillRect(tr()*w,tr()*h,1.5,1.5)}})
};
const TEX_SCALE={wood:2,tile:2.4,marble:3,carpet:1.2};
function rugTex(color){return canvasTex(256,256,(g,w,h)=>{g.fillStyle=color;g.fillRect(0,0,w,h);for(let k=0;k<5000;k++){g.fillStyle=tr()<.5?'rgba(255,255,255,.08)':'rgba(0,0,0,.1)';g.fillRect(tr()*w,tr()*h,2,2)}g.strokeStyle='rgba(255,240,210,.55)';g.lineWidth=10;g.strokeRect(14,14,w-28,h-28);g.lineWidth=3;g.strokeRect(34,34,w-68,h-68);g.fillStyle='rgba(255,240,210,.35)';g.beginPath();g.moveTo(w/2,60);g.lineTo(w-60,h/2);g.lineTo(w/2,h-60);g.lineTo(60,h/2);g.closePath();g.fill()},false)}
function stainTex(type){return canvasTex(128,128,(g,w,h)=>{const col={coffee:'92,52,22',juice:'200,70,40',mud:'82,60,38',paw:'78,56,34'}[type];if(type==='paw'){g.fillStyle=`rgba(${col},.85)`;for(const [x,y,r] of [[64,78,20],[38,50,9],[54,38,9],[74,38,9],[90,50,9]]){g.beginPath();g.ellipse(x,y,r,r*1.15,0,0,Math.PI*2);g.fill()}return}for(let k=0;k<22;k++){g.fillStyle=`rgba(${col},${.08+tr()*.12})`;g.beginPath();g.arc(64+(tr()-.5)*40,64+(tr()-.5)*40,12+tr()*30,0,Math.PI*2);g.fill()}if(type==='coffee'){g.strokeStyle=`rgba(${col},.5)`;g.lineWidth=4;g.beginPath();g.arc(64,64,46,0,Math.PI*2);g.stroke()}},false)}
const STAIN_TEX={};for(const k of ['coffee','juice','mud','paw'])STAIN_TEX[k]=stainTex(k);

/* =========================================================== mesh helpers */
const M=(color,rough=.75,metal=0,extra={})=>new THREE.MeshStandardMaterial(Object.assign({color,roughness:rough,metalness:metal},extra));
function add(parent,geo,mat,x=0,y=0,z=0,cast=true){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m}
const box=(p,w,h,d,mat,x,y,z)=>add(p,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
const cyl=(p,rt,rb,h,mat,x,y,z,seg=20)=>add(p,new THREE.CylinderGeometry(rt,rb,h,seg),mat,x,y,z);
function legs(p,W,D,h,r,mat,inset=.05){for(const sx of [-1,1])for(const sz of [-1,1])cyl(p,r,r*.8,h,mat,sx*(W/2-inset),h/2,sz*(D/2-inset),10)}

/* =========================================================== furniture (canonical: back at -z, width W on x, depth D on z) */
const LEGGED={bed:{h:.22,leg:.035},table:{h:.74,leg:.03},desk:{h:.74,leg:.03},chair:{h:.44,leg:.02},coffee:{h:.38,leg:.025},piano:{h:.62,leg:.06},stool:{h:.62,leg:.02},bench:{h:.42,leg:.03},console:{h:.78,leg:.025}};
const CIRCLE={plant:1,globe:1,roundtable:1};
function buildFurniture(type,W,D){
 const g=new THREE.Group(),wood=M('#a7794f',.6),dark=M('#3a2f28',.6),white=M('#f3f1ec',.55);
 switch(type){
 case 'sofa':case 'armchair':{const c=M(type==='sofa'?'#6f8a84':'#b0794f',.9);box(g,W,.36,D,c,0,.2,0);box(g,W,.5,.2,c,0,.55,-D/2+.1);box(g,.16,.58,D,c,-W/2+.08,.33,0);box(g,.16,.58,D,c,W/2-.08,.33,0);const n=type==='sofa'?Math.max(2,Math.round(W/.75)):1,cw=(W-.36)/n;for(let i=0;i<n;i++)box(g,cw-.03,.12,D-.28,M(type==='sofa'?'#7f9b94':'#c48a5d',.95),-W/2+.18+cw*(i+.5),.44,.06);box(g,W,.04,D,dark,0,.02,0);break}
 case 'bed':{legs(g,W,D,.22,.035,dark);box(g,W,.1,D,wood,0,.27,0);box(g,W-.06,.22,D-.08,white,0,.43,.02);box(g,W-.02,.06,D*.62,M('#9db6c9',.95),0,.56,D*.18);box(g,W*.4,.1,.32,white,-W*.24,.6,-D/2+.25);box(g,W*.4,.1,.32,white,W*.24,.6,-D/2+.25);box(g,W,.95,.08,wood,0,.48,-D/2+.04);break}
 case 'table':case 'desk':case 'console':case 'coffee':case 'bench':case 'piano':{const L=LEGGED[type],top=type==='piano'?M('#121216',.25,.2):type==='coffee'?M('#7b5a3e',.5):wood;legs(g,W,D,L.h,L.leg,type==='piano'?top:dark);box(g,W,.05,D,top,0,L.h+.025,0);if(type==='piano'){box(g,W,.3,D,top,0,L.h+.2,0);box(g,W*.9,.06,.2,M('#fafafa',.4),0,L.h+.06,D/2-.12)}if(type==='desk'){box(g,.5,.3,.03,M('#1b1d22',.3),0,L.h+.22,-D/2+.15);box(g,.4,.02,.14,M('#30333a',.5),0,L.h+.06,.05)}if(type==='table'){cyl(g,.06,.05,.18,M('#e9f0ef',.1,0,{transparent:true,opacity:.6}),0,L.h+.14,0)}break}
 case 'chair':case 'stool':{const L=LEGGED[type];legs(g,W,D,L.h,L.leg,dark,.04);if(type==='stool')cyl(g,W/2,W/2,.05,M('#2f3338',.5),0,L.h+.02,0,24);else{box(g,W,.05,D,wood,0,L.h+.025,0);box(g,W,.45,.04,wood,0,L.h+.25,-D/2+.02)}break}
 case 'counter':case 'island':{box(g,W,.84,D,white,0,.44,0);box(g,W+.03,.04,D+.03,M('#2d3237',.35),0,.88,0);box(g,W-.02,.08,D-.02,M('#d9d6cf',.7),0,.04,0);for(let x=-W/2+.3;x<W/2;x+=.6)box(g,.12,.015,.015,M('#9aa1a8',.3,.8),x,.75,D/2+.008);break}
 case 'fridge':box(g,W,1.8,D,M('#cfd4d8',.25,.7),0,.9,0);box(g,.03,.5,.03,M('#8b9198',.3,.8),W/2-.1,1.2,D/2+.02);break;
 case 'wardrobe':case 'dresser':case 'nightstand':case 'sideboard':case 'tvstand':case 'vanity':case 'toybox':{const h={wardrobe:2,dresser:.85,nightstand:.55,sideboard:.85,tvstand:.5,vanity:.85,toybox:.45}[type],c=type==='toybox'?M('#e9a23b',.6):type==='vanity'?white:wood;box(g,W,h-.04,D,c,0,h/2+.02,0);box(g,W-.04,.04,D-.04,dark,0,.02,0);const rows=type==='wardrobe'?1:type==='nightstand'?2:3;for(let i=0;i<rows;i++)box(g,W*.85,.01,.01,dark,0,.1+(h-.12)*(i+.5)/rows,D/2+.006);if(type==='tvstand'){box(g,W*.85,.5,.04,M('#111318',.2,.3),0,.78,-D/2+.08)}if(type==='vanity'){box(g,W*.5,.05,D*.6,M('#ffffff',.15),0,h+.02,0)}break}
 case 'bookshelf':{box(g,W,1.9,D,wood,0,.95,0);const cols=['#b23a48','#2d6a8f','#e3b23c','#3d8b5a','#6b4b8c','#d9d1c4'];for(let s=0;s<5;s++){let x=-W/2+.05;while(x<W/2-.08){const bw=.03+tr()*.05;box(g,bw,.26+tr()*.08,D*.7,M(cols[Math.floor(tr()*cols.length)],.8),x+bw/2,.22+s*.36,.04);x+=bw+.005}}break}
 case 'tub':box(g,W,.55,D,white,0,.275,0);box(g,W-.14,.03,D-.14,M('#bfe3ef',.1,0,{transparent:true,opacity:.8}),0,.52,0);break;
 case 'toilet':cyl(g,.15,.12,.4,white,0,.2,.06);box(g,W*.9,.36,.16,white,0,.55,-D/2+.08);break;
 }
 return g;
}
function buildCircle(type,r){const g=new THREE.Group();if(type==='plant'){cyl(g,r,r*.78,.42,M('#c06a43',.8),0,.21,0);cyl(g,r*.92,r*.92,.03,M('#4a3a2c',.9),0,.41,0);for(let i=0;i<9;i++){const a=i*.7,s=add(g,new THREE.SphereGeometry(r*.55,10,8),M(i%2?'#3f7f4c':'#5c9a5a',.85),Math.cos(a)*r*.45,.62+(i%3)*.16,Math.sin(a)*r*.45);s.scale.y=1.4}}else if(type==='globe'){cyl(g,r*.7,r,.06,M('#4a3626',.6),0,.03,0);cyl(g,.025,.025,.7,M('#b08d57',.3,.7),0,.4,0);add(g,new THREE.SphereGeometry(r*.85,24,16),M('#4c86a8',.5),0,.85,0)}else{cyl(g,.08,.2,.74,M('#3b2f28',.6),0,.37,0);cyl(g,r,r,.04,M('#a07a52',.45),0,.76,0,40);add(g,new THREE.SphereGeometry(.12,12,10),M('#e8e2f0',.3),0,.88,0)}return g}
function buildVase(){const pts=[[.0,0],[.1,0],[.13,.08],[.15,.22],[.12,.36],[.06,.46],[.065,.55],[.09,.6]].map(p=>new THREE.Vector2(p[0],p[1]));const g=new THREE.Group();add(g,new THREE.LatheGeometry(pts,28),M('#2f63b4',.18,.1));const band=add(g,new THREE.CylinderGeometry(.152,.152,.05,28,1,true),M('#f3f1ea',.2),0,.22,0);band.material.side=THREE.DoubleSide;for(let i=0;i<4;i++){const s=add(g,new THREE.CylinderGeometry(.006,.006,.5,5),M('#4b7d3b',.8),Math.sin(i)*.03,.8,Math.cos(i)*.03);s.rotation.z=(i-1.5)*.15;add(g,new THREE.SphereGeometry(.045,8,6),M(['#e85d75','#ffd166','#f7f7f7','#c77dff'][i],.6),Math.sin(i)*.03+(i-1.5)*-.075,1.05,Math.cos(i)*.03)}return g}

function buildBowl(){const g=new THREE.Group();add(g,new THREE.CylinderGeometry(.12,.09,.06,28,1,true),M('#c7ccd2',.2,.85),0,.03,0).material.side=THREE.DoubleSide;cyl(g,.09,.09,.004,M('#9aa3ab',.3,.8),0,.002,0,24);cyl(g,.112,.112,.004,M('#7fc4e8',.05,0,{transparent:true,opacity:.75}),0,.045,0,28);return g}
/* =========================================================== robot model */
function buildRobot(){
 const g=new THREE.Group(),body=M('#f5f7f9',.32),dark=M('#22262b',.45),parts={};
 const shell=new THREE.Group();g.add(shell);parts.shell=shell;
 cyl(shell,R,R,.07,body,0,.047,0,48);cyl(shell,R*.96,R,.006,M('#dfe4e8',.4),0,.085,0,48);
 cyl(shell,R*.68,R*.68,.004,M('#e8ecef',.25),0,.0895,0,40);
 const bumper=add(shell,new THREE.CylinderGeometry(R+.008,R+.008,.05,40,1,true,-Math.PI/2,Math.PI),dark,0,.04,0);bumper.material.side=THREE.DoubleSide;parts.bumper=bumper;
 const lidar=new THREE.Group();lidar.position.set(0,.1,.05);shell.add(lidar);cyl(lidar,.046,.046,.026,M('#e9edf0',.3),0,0,0,32);const spin=new THREE.Group();lidar.add(spin);cyl(spin,.04,.04,.012,dark,0,.017,0,24);add(spin,new THREE.BoxGeometry(.012,.008,.02),M('#ff2a2a',.3,0,{emissive:'#ff2a2a',emissiveIntensity:2}),0,.017,.038,false);parts.lidar=spin;
 const led=add(shell,new THREE.TorusGeometry(.022,.004,8,24),M('#10a89c',.3,0,{emissive:'#10a89c',emissiveIntensity:1.6}),0,.09,-.09,false);led.rotation.x=Math.PI/2;parts.led=led;
 add(shell,new THREE.BoxGeometry(.05,.012,.01),M('#0d0f12',.1),0,.05,R+.004,false);
 parts.brushes=[];for(const sx of [-1,1]){const b=new THREE.Group();b.position.set(sx*.12,.012,.12);g.add(b);for(let i=0;i<3;i++){const arm=add(b,new THREE.BoxGeometry(.006,.004,.085),M('#2a2d33',.6),0,0,0,false);arm.geometry.translate(0,0,.042);arm.rotation.y=i*Math.PI*2/3}parts.brushes.push(b)}
 parts.mops=[];for(const sx of [-1,1]){const m=add(g,new THREE.CylinderGeometry(.062,.062,.012,24),M('#8fa6b8',.95),sx*.07,.007,-.08,false);parts.mops.push(m)}
 g.userData.parts=parts;return g;
}
function buildDock(){const g=new THREE.Group(),w=M('#f2f4f6',.35),d=M('#2a2e33',.5);box(g,.42,.5,.36,w,0,.25,-.02);box(g,.42,.012,.34,d,0,.006,.3);box(g,.16,.2,.14,M('#bfe1f5',.1,0,{transparent:true,opacity:.75}),-.1,.6,-.04);box(g,.16,.2,.14,M('#9c8a6a',.2,0,{transparent:true,opacity:.75}),.1,.6,-.04);const led=box(g,.12,.012,.01,M('#10a89c',.3,0,{emissive:'#10a89c',emissiveIntensity:1.5}),0,.42,.165);g.userData.led=led;box(g,.06,.01,.03,M('#c9a64a',.2,.9),-.08,.02,.22);box(g,.06,.01,.03,M('#c9a64a',.2,.9),.08,.02,.22);return g}
function buildPet(kind){const g=new THREE.Group(),legsArr=[];if(kind==='dog'){const c=M('#c98b4b',.85),d=M('#7a4f2a',.85);box(g,.2,.19,.5,c,0,.33,0);box(g,.17,.17,.2,c,0,.45,.3);box(g,.09,.08,.12,M('#e3b07a',.85),0,.41,.42);box(g,.04,.1,.06,d,-.08,.52,.28);box(g,.04,.1,.06,d,.08,.52,.28);add(g,new THREE.SphereGeometry(.02,8,6),M('#111',.3),0,.44,.48);for(const [x,z] of [[-.07,.18],[.07,.18],[-.07,-.18],[.07,-.18]]){const l=new THREE.Group();l.position.set(x,.25,z);g.add(l);box(l,.06,.25,.06,c,0,-.125,0);legsArr.push(l)}const t=box(g,.04,.04,.22,c,0,.42,-.33);t.rotation.x=-.6;g.userData.tail=t}else{const c=M('#8d8f96',.85);box(g,.13,.13,.34,c,0,.2,0);add(g,new THREE.SphereGeometry(.075,14,10),c,0,.29,.2);for(const sx of [-1,1]){const e=add(g,new THREE.ConeGeometry(.025,.05,4),c,sx*.04,.37,.2)}for(const [x,z] of [[-.04,.12],[.04,.12],[-.04,-.12],[.04,-.12]]){const l=new THREE.Group();l.position.set(x,.14,z);g.add(l);box(l,.035,.14,.035,c,0,-.07,0);legsArr.push(l)}const t=box(g,.025,.025,.3,c,0,.3,-.28);t.rotation.x=-1.0;g.userData.tail=t}g.userData.legs=legsArr;return g}
function buildHazard(h){const g=new THREE.Group();if(h.type==='sock'){const m=M('#d94f70',.9);const a=box(g,.07,.035,.2,m,0,.018,0);const b=box(g,.07,.035,.1,M('#f2f2f2',.9),.05,.018,.1);b.rotation.y=.9;g.rotation.y=h.x*3}else if(h.type==='lego'){box(g,.064,.04,.032,M('#e3342f',.35),0,.02,0);for(const x of [-.016,.016])cyl(g,.01,.01,.012,M('#e3342f',.35),x,.046,0,10);g.rotation.y=h.z*2}else if(h.type==='poop'){const m=M('#6b4226',.6);add(g,new THREE.SphereGeometry(.06,12,8),m,0,.03,0).scale.y=.6;add(g,new THREE.SphereGeometry(.045,12,8),m,0,.06,0).scale.y=.7;add(g,new THREE.SphereGeometry(.028,10,8),m,0,.088,0)}else if(h.type==='cable'){const curve=new THREE.CatmullRomCurve3(h.pts.map(p=>new THREE.Vector3(p[0],.012,p[1])));add(g,new THREE.TubeGeometry(curve,40,.008,6,false),M('#1d1f22',.5));const end=h.pts[h.pts.length-1];box(g,.04,.02,.06,M('#f0f0f0',.4),end[0],.012,end[1]);return g}g.position.set(h.x,0,h.z);return g}

/* =========================================================== world state */
let L=null,LI=0,levelRoot=null,colliders=[],dirt=null,dirt0=null,grit=null,cleanable=null,walk=null,solidMask=null,reveal=null,gw=0,gh=0,totalDirt=1,dirtCanvas,dirtCtx,dirtImg,dirtTex;
let robot,robotMesh,dockMesh,dockPos,dockHeading,stains=[],debris=[],hazards=[],vases=[],pets=[],fadeRoots=[],legRects=[],rugRects=[],floorZones=[],cliffRects=[];
let state='menu',timeLeft=0,timeLimit=0,score=0,elapsed=0,lidarHits=[],autopath=null,autoKind='',cam={mode:1,dist:1,yaw:0},incidents=0,debrisTaken=0,stainsDone=0,lowBatteryHandled=false,announced={};
let countable=null,MI=0,MIS=null,roomOf=null,rooms=[],misRooms=[],misTaken=0,misTotal=0,fresh=null,freshList=[],combo=0,lastPick=-9,bestCombo=0,sparkles=[],marker=null;
const keys={},joy={x:0,y:0,active:false};

function disposeTree(o){o.traverse(c=>{if(c.geometry)c.geometry.dispose();if(c.material){const ms=Array.isArray(c.material)?c.material:[c.material];ms.forEach(m=>{if(m.map&&!Object.values(TEX).includes(m.map)&&!Object.values(STAIN_TEX).includes(m.map))m.map.dispose();m.dispose()})}})}

function buildLevel(i,mi=0){
 LI=i;L=LEVELS[i];MI=mi;MIS=MISSIONS[i][mi];const deep=MIS.type==='deep';const [W,H]=L.size,rand=rng(L.seed);
 if(levelRoot){scene.remove(levelRoot);disposeTree(levelRoot)}
 levelRoot=new THREE.Group();scene.add(levelRoot);
 colliders=[];stains=[];debris=[];hazards=[];vases=[];pets=[];fadeRoots=[];legRects=[];rugRects=[];floorZones=[];cliffRects=[];lidarHits=[];autopath=null;autoKind='';announced={};sparkles=[];freshList=[];combo=0;lastPick=-9;bestCombo=0;misTaken=0;misTotal=0;
 marker=new THREE.Mesh(new THREE.RingGeometry(.12,.17,32),new THREE.MeshBasicMaterial({color:'#2f7df6',transparent:true,opacity:.9,depthWrite:false}));marker.rotation.x=-Math.PI/2;marker.position.y=.02;marker.visible=false;marker.renderOrder=3;levelRoot.add(marker);
 // floors
 const under=add(levelRoot,new THREE.PlaneGeometry(W+6,H+6),M('#9aa5ae',.9),W/2,-.02,H/2,false);under.rotation.x=-Math.PI/2;
 L.floors.forEach(([x,z,w,d,type],k)=>{const t=TEX[type].clone();t.needsUpdate=true;t.repeat.set(w/TEX_SCALE[type],d/TEX_SCALE[type]);const m=add(levelRoot,new THREE.PlaneGeometry(w,d),M('#ffffff',{wood:.55,tile:.32,marble:.22,carpet:.95}[type],0,{map:t}),x+w/2,.0004*k,z+d/2,false);m.rotation.x=-Math.PI/2;floorZones.push({x0:x,z0:z,x1:x+w,z1:z+d,type})});
 // stair void
 (L.cliffs||[]).forEach(([x,z,w,d])=>{cliffRects.push({x0:x,z0:z,x1:x+w,z1:z+d});colliders.push({t:'r',x0:x,z0:z,x1:x+w,z1:z+d,k:'cliff'});const steps=10;for(let s=0;s<steps;s++)box(levelRoot,w,.04,d/steps,M(s%2?'#b58a62':'#a87d57',.6),x+w/2,-.18*(s+1),z+d*(1-(s+.5)/steps));box(levelRoot,w,.01,.04,M('#e8c070',.4),x+w/2,.005,z+d-.02)});
 // rugs
 L.rugs.forEach(([cx,cz,w,d,color])=>{const m=add(levelRoot,new THREE.BoxGeometry(w,.012,d),M('#ffffff',.98,0,{map:rugTex(color)}),cx,.006,cz,false);m.receiveShadow=true;rugRects.push({x0:cx-w/2,z0:cz-d/2,x1:cx+w/2,z1:cz+d/2})});
 // walls (outer + inner + rails)
 const T=.12,wallMat=M('#f4f1ea',.85),capMat=M('#cfc8bd',.7),baseMat=M('#8c7a68',.7);
 const segs=[[0,0,W,0],[W,0,W,H],[0,H,W,H],[0,0,0,H],...L.walls];
 const addWall=([x1,z1,x2,z2],rail)=>{const horiz=z1===z2,len=Math.abs(horiz?x2-x1:z2-z1)+T,cx=(x1+x2)/2,cz=(z1+z2)/2,ww=horiz?len:T,dd=horiz?T:len,h=rail?.9:.95;const grp=new THREE.Group();levelRoot.add(grp);const mat=rail?M('#cfe6ef',.1,0,{transparent:true,opacity:.35}):wallMat.clone();box(grp,ww,h,dd,mat,cx,h/2,cz);if(!rail){box(grp,ww+.002,.02,dd+.002,capMat.clone(),cx,h+.01,cz);box(grp,ww+.012,.08,dd+.012,baseMat.clone(),cx,.04,cz)}else box(grp,ww,.04,dd,M('#8a7357',.5),cx,h,cz);grp.userData.wall=true;fadeRoots.push({root:grp,fade:1,wall:true});colliders.push({t:'r',x0:cx-ww/2,z0:cz-dd/2,x1:cx+ww/2,z1:cz+dd/2,k:'wall'})};
 segs.forEach(s=>addWall(s,false));(L.rails||[]).forEach(s=>addWall(s,true));
 // furniture
 for(const f of L.furn){const [type,cx,cz]=f;
  if(CIRCLE[type]){const r=f[3],g=buildCircle(type,r);g.position.set(cx,0,cz);levelRoot.add(g);colliders.push({t:'c',x:cx,z:cz,r:type==='roundtable'?.21:r,k:'furn'});fadeRoots.push({root:g,fade:1});continue}
  const w=f[3],d=f[4],x0=cx-w/2,z0=cz-d/2,x1=cx+w/2,z1=cz+d/2;
  let back=f[5];if(!back){const ds={n:z0,s:H-z1,w:x0,e:W-x1};back=Object.keys(ds).sort((a,b)=>ds[a]-ds[b])[0]}
  const side=back==='w'||back==='e',g=buildFurniture(type,side?d:w,side?w:d);g.rotation.y={n:0,s:Math.PI,w:Math.PI/2,e:-Math.PI/2}[back];g.position.set(cx,0,cz);levelRoot.add(g);
  const fr={root:g,fade:1,rect:{x0,z0,x1,z1}};fadeRoots.push(fr);
  if(LEGGED[type]){const lg=LEGGED[type],inset=type==='chair'||type==='stool'?.04:.05;for(const lx of [x0+inset,x1-inset])for(const lz of [z0+inset,z1-inset])colliders.push({t:'c',x:lx,z:lz,r:lg.leg+.005,k:'leg'});legRects.push(Object.assign({fr},fr.rect))}
  else colliders.push({t:'r',x0,z0,x1,z1,k:'furn'});
 }
 // fragile vases
 for(const [x,z] of L.fragile){const g=buildVase();g.position.set(x,0,z);levelRoot.add(g);const v={x,z,r:.16,mesh:g,wobble:0,detected:false,name:'Fragile vase',type:'vase'};vases.push(v);colliders.push({t:'c',x,z,r:.16,k:'fragile',ref:v})}
 for(const [x,z] of L.bowls||[]){const g=buildBowl();g.position.set(x,0,z);levelRoot.add(g);const v={x,z,r:.12,mesh:g,wobble:0,detected:false,name:'Pet water bowl',type:'bowl'};vases.push(v);colliders.push({t:'c',x,z,r:.12,k:'fragile',ref:v})}
 // dock
 const [dx,dz,dd]=L.dock,dv={n:[0,1],s:[0,-1],w:[1,0],e:[-1,0]}[dd];dockMesh=buildDock();dockMesh.position.set(dx,0,dz);dockMesh.rotation.y=Math.atan2(dv[0],dv[1]);levelRoot.add(dockMesh);fadeRoots.push({root:dockMesh,fade:1});
 dockPos={x:dx+dv[0]*DOCK_OFF,z:dz+dv[1]*DOCK_OFF};dockHeading=Math.atan2(dv[0],dv[1]);
 const sw=dd==='n'||dd==='s'?.42:.36,sd=dd==='n'||dd==='s'?.36:.42;colliders.push({t:'r',x0:dx-sw/2,z0:dz-sd/2,x1:dx+sw/2,z1:dz+sd/2,k:'dock'});
 // grids
 gw=Math.ceil(W*CPM);gh=Math.ceil(H*CPM);const N=gw*gh;
 walk=new Uint8Array(N);solidMask=new Uint8Array(N);reveal=new Uint8Array(N);cleanable=new Uint8Array(N);dirt=new Float32Array(N);dirt0=new Float32Array(N);grit=new Float32Array(N);fresh=new Float32Array(N);roomOf=new Int8Array(N).fill(-1);
 rooms=ROOMS[i].map(([name,x0,z0,x1,z1])=>({name,x0,z0,x1,z1,total:0,rem:0,cnt:0,cdone:0,cells:0,done:false}));
 for(let j=0;j<gh;j++)for(let ii=0;ii<gw;ii++){const x=(ii+.5)/CPM,z=(j+.5)/CPM;for(let r=0;r<rooms.length;r++){const o=rooms[r];if(x>=o.x0&&x<o.x1&&z>=o.z0&&z<o.z1){roomOf[j*gw+ii]=r;break}}}
 for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const x=(i+.5)/CPM,z=(j+.5)/CPM,k=j*gw+i;walk[k]=hitsStatic(x,z,R)?0:1;for(const c of colliders){if(c.t==='r'&&x>=c.x0&&x<=c.x1&&z>=c.z0&&z<=c.z1){solidMask[k]=c.k==='wall'?2:c.k==='cliff'?4:3;break}if(c.t==='c'&&c.k!=='leg'&&Math.hypot(x-c.x,z-c.z)<c.r){solidMask[k]=3;break}}}
 // flood fill reachable centres from the dock
 const reach=new Uint8Array(N),q=[cellOf(dockPos.x,dockPos.z)];reach[q[0]]=1;
 for(let h=0;h<q.length;h++){const k=q[h],i=k%gw,j=(k/gw)|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const ni=i+a,nj=j+b;if(ni<0||nj<0||ni>=gw||nj>=gh)continue;const nk=nj*gw+ni;if(!reach[nk]&&walk[nk]){reach[nk]=1;q.push(nk)}}}
 walk=reach;
 const rad=3.4,off=[];for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)if(a*a+b*b<=rad*rad)off.push([a,b]);
 for(const k of q){const i=k%gw,j=(k/gw)|0;for(const [a,b] of off){const ni=i+a,nj=j+b;if(ni>=0&&nj>=0&&ni<gw&&nj<gh&&solidMask[nj*gw+ni]!==2&&solidMask[nj*gw+ni]!==4)cleanable[nj*gw+ni]=1}}
 // dirt: heavier along edges, under furniture and in random patches
 const blobs=[];for(let b=0;b<Math.round(W*H/5);b++)blobs.push([rand()*W,rand()*H,.4+rand()*1.1,60+rand()*110]);
 totalDirt=0;let area=0;
 for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const k=j*gw+i;grit[k]=.82+rand()*.28;if(!cleanable[k])continue;area++;const x=(i+.5)/CPM,z=(j+.5)/CPM;let v=30+rand()*35;let edge=0;for(let a=-4;a<=4;a+=2)for(let b=-4;b<=4;b+=2){const ni=i+a,nj=j+b;if(ni<0||nj<0||ni>=gw||nj>=gh||solidMask[nj*gw+ni]){edge++}}v+=Math.min(edge,8)*12;for(const lr of legRects)if(x>lr.x0&&x<lr.x1&&z>lr.z0&&z<lr.z1)v+=70;for(const [bx,bz,br,bs] of blobs){const d=Math.hypot(x-bx,z-bz);if(d<br)v+=bs*(1-d/br)}if(Math.hypot(x-dockPos.x,z-dockPos.z)<.5)v*=.2;dirt[k]=dirt0[k]=Math.min(255,v);totalDirt+=dirt[k];if(roomOf[k]>=0){rooms[roomOf[k]].total+=dirt[k];rooms[roomOf[k]].cells++}}
 area/=CPM*CPM;
 countable=new Uint8Array(N);for(let k=0;k<N;k++){if(!cleanable[k]||roomOf[k]<0||dirt0[k]<20)continue;const i0=k%gw,j0=(k/gw)|0;let ok=false;for(let a=-3;a<=3&&!ok;a++)for(let b=-3;b<=3;b++){const ni=i0+a,nj=j0+b;if(ni>=0&&nj>=0&&ni<gw&&nj<gh&&walk[nj*gw+ni]){ok=true;break}}if(ok){countable[k]=1;rooms[roomOf[k]].cnt++}}
 misRooms=(MIS.rooms||[]).map(n=>rooms.find(r=>r.name===n)).filter(Boolean);
 // dirt overlay texture
 dirtCanvas=document.createElement('canvas');dirtCanvas.width=gw;dirtCanvas.height=gh;dirtCtx=dirtCanvas.getContext('2d');dirtImg=dirtCtx.createImageData(gw,gh);
 dirtTex=new THREE.CanvasTexture(dirtCanvas);dirtTex.encoding=THREE.sRGBEncoding;
 const dp=add(levelRoot,new THREE.PlaneGeometry(gw/CPM,gh/CPM),new THREE.MeshBasicMaterial({map:dirtTex,transparent:true,depthWrite:false}),gw/CPM/2,.015,gh/CPM/2,false);dp.rotation.x=-Math.PI/2;dp.receiveShadow=false;dp.renderOrder=2;
 paintDirt(true);
 // stains
 if(deep)for(const [x,z,r,type] of L.stains)addStain(x,z,r,type);
 // hazards
 for(const h of L.hazards){const o=h[0]==='cable'?{type:'cable',pts:h[1],x:h[1][1][0],z:h[1][1][1]}:{type:h[0],x:h[1],z:h[2]};o.detected=false;o.name=HAZ[o.type].name;o.mesh=buildHazard(o);levelRoot.add(o.mesh);hazards.push(o)}
 // debris
 const types=['crumb','crumb','cereal','bunny','leaf'];if(L.pets.length)types.push('hair','hair');
 const reachCells=q.filter(k=>{const x=(k%gw+.5)/CPM,z=((k/gw|0)+.5)/CPM;return Math.hypot(x-dockPos.x,z-dockPos.z)>.8});
 // mission-specific mess
 const mrand=rng(L.seed*31+mi*7),inMis=k=>misRooms.includes(rooms[roomOf[k]]);
 const hazNear=(x,z)=>hazards.some(h=>Math.hypot(h.x-x,h.z-z)<.5)||vases.some(v=>Math.hypot(v.x-x,v.z-z)<.45);
 if(MIS.type==='debris'){const cells=reachCells.filter(k=>inMis(k));const cx=[],cz=[];for(let c=0;c<4;c++){const k=cells[Math.floor(mrand()*cells.length)];cx.push((k%gw+.5)/CPM);cz.push(((k/gw|0)+.5)/CPM)}
  let n=0,guard=0;while(n<MIS.n&&guard++<5000){const c=n%4,x=cx[c]+(mrand()-.5)*1.6,z=cz[c]+(mrand()-.5)*1.6,k=cellOf(x,z);if(!walk[k]||!inMis(k)||hazNear(x,z))continue;addDebris(x,z,MIS.item,mrand,true);n++}misTotal=n}
 if(MIS.type==='stains'){const cells=reachCells.filter(k=>{if(!inMis(k))return false;const x=(k%gw+.5)/CPM,z=((k/gw|0)+.5)/CPM;for(const [ox,oz] of [[0,0],[.32,0],[-.32,0],[0,.32],[0,-.32]]){const f=floorAt(x+ox,z+oz);if(f==='rug'||f==='carpet')return false}return !hazNear(x,z)});let guard=0;while(stains.length<MIS.n&&guard++<3000){const k=cells[Math.floor(mrand()*cells.length)],x=(k%gw+.5)/CPM,z=((k/gw|0)+.5)/CPM;if(stains.some(s=>Math.hypot(s.x-x,s.z-z)<.9))continue;addStain(x,z,MIS.item==='paw'?.12:.2,MIS.item)}misTotal=stains.length}
 const nDebris=Math.round(area*(deep?1.3:.5));for(let n=0;n<nDebris;n++){const k=reachCells[Math.floor(rand()*reachCells.length)];addDebris((k%gw+.5)/CPM+(rand()-.5)*.05,((k/gw|0)+.5)/CPM+(rand()-.5)*.05,types[Math.floor(rand()*types.length)],rand)}
 for(const lr of legRects){const cells=reachCells.filter(k=>{const x=(k%gw+.5)/CPM,z=((k/gw|0)+.5)/CPM;return x>lr.x0&&x<lr.x1&&z>lr.z0&&z<lr.z1});for(let n=0;n<Math.min(6,cells.length/40);n++){const k=cells[Math.floor(rand()*cells.length)];addDebris((k%gw+.5)/CPM,((k/gw|0)+.5)/CPM,'bunny',rand)}}
 // pets
 L.pets.forEach((kind,n)=>{const mesh=buildPet(kind);levelRoot.add(mesh);const k=reachCells[Math.floor(reachCells.length*(n+1)/(L.pets.length+1))];const p={kind,name:kind==='dog'?'Biscuit':'Mochi',mesh,x:(k%gw+.5)/CPM,z:((k/gw|0)+.5)/CPM,a:0,r:kind==='dog'?.2:.13,speed:kind==='dog'?.55:.42,path:null,wait:2+n*2,hairT:5+n*3,pawT:1,paws:deep?L.paws:0,phase:0,scare:0};pets.push(p)});
 // robot
 robotMesh=buildRobot();levelRoot.add(robotMesh);dying=null;
 robot={x:dockPos.x,z:dockPos.z,a:dockHeading,v:0,battery:100,bin:0,water:100,mop:0,tangle:0,mode:1,mopOn:true,docked:true,jam:0,jamWhat:'',boost:0,boostCd:0,detangle:0,detangleCd:0,bump:0,lastBump:0,y:0,carpet:false,mopping:false,dockT:0,aligning:false,emptying:0};
 // lighting fit
 const S=Math.max(W,H)*.75;sun.position.set(W*.35,10,-H*.15);sun.target.position.set(W/2,0,H/2);Object.assign(sun.shadow.camera,{left:-S,right:S,top:S,bottom:-S,near:1,far:30});sun.shadow.camera.updateProjectionMatrix();
 // timing
 const roomArea=misRooms.reduce((a,r)=>a+r.cells,0)/(CPM*CPM);
 const travel=misRooms.length?Math.min(...misRooms.map(r=>Math.abs((r.x0+r.x1)/2-dockPos.x)+Math.abs((r.z0+r.z1)/2-dockPos.z)))*1.4:0;
 timeLimit=Math.round(travel)+Math.round(deep?50+area/.24:MIS.type==='room'?20+roomArea/.2:MIS.type==='debris'?20+misTotal*.9:25+misTotal*7);timeLeft=timeLimit;score=0;elapsed=0;incidents=0;debrisTaken=0;stainsDone=0;lowBatteryHandled=false;
 lidarScan();cam.yaw=robot.a;
 L.area=area;
}
function cellOf(x,z){return clamp(Math.floor(z*CPM),0,gh-1)*gw+clamp(Math.floor(x*CPM),0,gw-1)}
function hitsStatic(x,z,r){for(const c of colliders){if(c.t==='r'){const nx=clamp(x,c.x0,c.x1),nz=clamp(z,c.z0,c.z1);if((x-nx)**2+(z-nz)**2<r*r)return true}else if((x-c.x)**2+(z-c.z)**2<(r+c.r)**2)return true}return false}
function addStain(x,z,r,type){const mat=new THREE.MeshBasicMaterial({map:STAIN_TEX[type],transparent:true,depthWrite:false});const m=add(levelRoot,new THREE.PlaneGeometry(r*2,r*2),mat,x,.0135,z,false);m.rotation.x=-Math.PI/2;m.rotation.z=x*7;m.renderOrder=1;stains.push({x,z,r,type,amount:1,mesh:m,mat,detected:false})}
const DEBRIS_GEO={crumb:new THREE.BoxGeometry(.018,.012,.014),cereal:new THREE.TorusGeometry(.011,.005,6,10),bunny:new THREE.SphereGeometry(.03,8,6),leaf:new THREE.PlaneGeometry(.05,.03),hair:new THREE.TorusGeometry(.025,.0015,4,14)};
const DEBRIS_MAT={crumb:M('#c79a5b',.9),cereal:M('#e8b84a',.7),bunny:M('#9b9a96',1,0,{transparent:true,opacity:.85}),leaf:M('#7a8b3b',.9,0,{side:THREE.DoubleSide}),hair:M('#3b2a1e',.9)};
DEBRIS_GEO.confetti=new THREE.PlaneGeometry(.035,.035);
const CONF_MATS=['#ff4d6d','#ffd166','#06d6a0','#4cc9f0','#b388ff'].map(c=>M(c,.6,0,{side:THREE.DoubleSide}));
function addDebris(x,z,type,rand=Math.random,mis=false){const m=new THREE.Mesh(DEBRIS_GEO[type],type==='confetti'?CONF_MATS[Math.floor(rand()*CONF_MATS.length)]:DEBRIS_MAT[type]);m.position.set(x,type==='bunny'?.012:.008,z);if(type==='bunny')m.scale.y=.4;else m.rotation.set(type==='crumb'?0:-Math.PI/2,rand()*6,0);if(mis){m.scale.multiplyScalar(type==='crumb'?2.2:1.7);m.position.y+=.004}levelRoot.add(m);debris.push({x,z,type,mesh:m,taken:0,vx:0,vz:0,mis})}

function paintDirt(dt=0){const d=dirtImg.data;
 for(let n=freshList.length-1;n>=0;n--){const k=freshList[n];fresh[k]-=dt/1.1;if(fresh[k]<=0){fresh[k]=0;freshList[n]=freshList[freshList.length-1];freshList.pop()}}
 for(let k=0;k<gw*gh;k++){const o=k*4;if(!cleanable[k]){d[o+3]=0;continue}const fr=fresh[k];if(fr>0){const a=Math.min(1,fr)*.5;d[o]=255;d[o+1]=255;d[o+2]=255;d[o+3]=Math.max(a*150,Math.min(220,dirt[k]*grit[k]*1.45))}else{d[o]=84;d[o+1]=70;d[o+2]=56;d[o+3]=Math.min(220,dirt[k]*grit[k]*1.45)}}
 dirtCtx.putImageData(dirtImg,0,0);dirtTex.needsUpdate=true}

/* =========================================================== collision */
function floorAt(x,z){for(const r of rugRects)if(x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1)return 'rug';for(let i=floorZones.length-1;i>=0;i--){const f=floorZones[i];if(x>=f.x0&&x<=f.x1&&z>=f.z0&&z<=f.z1)return f.type}return 'wood'}
function resolve(p,r){const hits=[];for(let it=0;it<3;it++){for(const c of colliders){if(c.t==='r'){let nx=clamp(p.x,c.x0,c.x1),nz=clamp(p.z,c.z0,c.z1),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d<1e-5){const opts=[[p.x-c.x0,-1,0],[c.x1-p.x,1,0],[p.z-c.z0,0,-1],[c.z1-p.z,0,1]].sort((a,b)=>a[0]-b[0])[0];p.x+=opts[1]*(opts[0]+r);p.z+=opts[2]*(opts[0]+r);hits.push({c,nx:opts[1],nz:opts[2]});continue}p.x+=dx/d*(r-d);p.z+=dz/d*(r-d);hits.push({c,nx:dx/d,nz:dz/d})}else{const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=r+c.r;if(d>=m||d<1e-6)continue;p.x+=dx/d*(m-d);p.z+=dz/d*(m-d);hits.push({c,nx:dx/d,nz:dz/d})}}}return hits}

/* =========================================================== path finding (A*) for auto-docking and pets */
function astar(sx,sz,tx,tz,avoid){const N=gw*gh,s=cellOf(sx,sz),t=cellOf(tx,tz);if(!walk[t])return null;const block=new Uint8Array(N);if(avoid)for(const h of hazards){const rr=h.type==='poop'?.42:.3;const pts=h.type==='cable'?h.pts:[[h.x,h.z]];for(const [x,z] of pts){const ci=Math.floor(x*CPM),cj=Math.floor(z*CPM),rc=Math.ceil(rr*CPM);for(let a=-rc;a<=rc;a++)for(let b=-rc;b<=rc;b++){const i=ci+a,j=cj+b;if(i>=0&&j>=0&&i<gw&&j<gh&&a*a+b*b<=rc*rc)block[j*gw+i]=1}}}
 const g=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),closed=new Uint8Array(N),heap=[];const ti=t%gw,tj=(t/gw)|0,hf=k=>Math.hypot(k%gw-ti,((k/gw)|0)-tj);
 const push=(f,k)=>{heap.push([f,k]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
 g[s]=0;push(hf(s),s);let found=false,iter=0;
 while(heap.length&&iter++<60000){const [,k]=pop();if(k===t){found=true;break}if(closed[k])continue;closed[k]=1;const i=k%gw,j=(k/gw)|0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const ni=i+a,nj=j+b;if(ni<0||nj<0||ni>=gw||nj>=gh)continue;const nk=nj*gw+ni;if(!walk[nk]||closed[nk]||(block[nk]&&nk!==t))continue;if(a&&b&&(!walk[j*gw+ni]||!walk[nj*gw+i]))continue;const ng=g[k]+(a&&b?1.414:1);if(ng<g[nk]){g[nk]=ng;from[nk]=k;push(ng+hf(nk),nk)}}}
 if(!found)return null;const path=[];let k=t;while(k!==-1){path.push(k);k=from[k]}path.reverse();
 const wp=[];for(let n=2;n<path.length;n+=2)wp.push({x:(path[n]%gw+.5)/CPM,z:(((path[n]/gw)|0)+.5)/CPM});wp.push({x:tx,z:tz});return wp}

/* =========================================================== audio */
let actx=null,hum=null,noiseBuf=null;
function audio(){if(save.muted)return null;try{if(!actx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;actx=new AC()}if(actx.state==='suspended')actx.resume();return actx}catch(e){return null}}
function getNoise(a){if(!noiseBuf){noiseBuf=a.createBuffer(1,a.sampleRate*2,a.sampleRate);const c=noiseBuf.getChannelData(0);let last=0;for(let i=0;i<c.length;i++){last=(last+.02*(Math.random()*2-1))/1.02;c[i]=last*3.5}}return noiseBuf}
function startHum(){const a=audio();if(!a||hum)return;const src=a.createBufferSource();src.buffer=getNoise(a);src.loop=true;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=600;const gn=a.createGain();gn.gain.value=0;const o=a.createOscillator();o.type='sawtooth';o.frequency.value=140;const og=a.createGain();og.gain.value=0;o.connect(og).connect(f);src.connect(f).connect(gn).connect(a.destination);src.start();o.start();hum={src,f,gn,o,og}}
function stopHum(){if(hum){try{hum.src.stop();hum.o.stop()}catch(e){}hum=null}}
function tone(f,d,type='sine',vol=.05,slide=0,delay=0){const a=actx;if(!a)return;const t0=a.currentTime+delay,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(a.destination);o.start(t0);o.stop(t0+d+.05)}
function whoosh(d,vol=.2){const a=actx;if(!a)return;const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=getNoise(a);f.type='bandpass';f.frequency.setValueAtTime(300,a.currentTime);f.frequency.exponentialRampToValueAtTime(1800,a.currentTime+d);g.gain.setValueAtTime(vol,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);s.connect(f).connect(g).connect(a.destination);s.start();s.stop(a.currentTime+d)}
function sfx(n){if(!audio())return;try{switch(n){case 'pick':tone(900+Math.random()*500,.03,'square',.012);break;case 'bump':tone(120,.12,'sine',.12,60);break;case 'beep':tone(880,.09,'sine',.06);tone(1320,.12,'sine',.06,0,.11);break;case 'warn':tone(660,.12,'square',.04);tone(520,.16,'square',.04,0,.15);break;case 'jam':for(let i=0;i<3;i++)tone(440,.1,'square',.05,0,i*.16);break;case 'dock':[523,659,784].forEach((f,i)=>tone(f,.14,'sine',.07,0,i*.1));break;case 'empty':whoosh(2.2,.25);break;case 'win':[523,659,784,1046,1318].forEach((f,i)=>tone(f,.2,'triangle',.07,0,i*.11));break;case 'fail':[392,311,262,196].forEach((f,i)=>tone(f,.28,'triangle',.07,0,i*.18));break;case 'detect':tone(1500,.05,'sine',.03);break;case 'crash':whoosh(.6,.4);tone(1800,.4,'triangle',.06,300);break;case 'mop':tone(300,.05,'sine',.02,380);break;case 'shine':[1318,1760,2093].forEach((f,i)=>tone(f,.12,'sine',.035,0,i*.06));break;case 'room':[784,988,1175,1568].forEach((f,i)=>tone(f,.22,'triangle',.06,0,i*.08));break;case 'boost':whoosh(.5,.3);tone(300,.4,'sawtooth',.03,900);break}}catch(e){}}

/* =========================================================== UI helpers */
const toastsEl=$('toasts');let toastCd={};
function toast(text,kind='',key=text,cd=6){if(toastCd[key]&&elapsed<toastCd[key])return;toastCd[key]=elapsed+cd;const d=document.createElement('div');d.className='toast '+kind;d.textContent=text;toastsEl.appendChild(d);while(toastsEl.children.length>3)toastsEl.firstChild.remove();setTimeout(()=>d.remove(),2800)}
const fmt=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const ui={};function setT(id,v){if(ui[id]!==v){ui[id]=v;$(id).textContent=v}}function setW(id,v,low){const k='w'+id;const s=v.toFixed(1)+'%';if(ui[k]!==s){ui[k]=s;$(id).style.width=s}const lk='l'+id;if(ui[lk]!==low){ui[lk]=low;$(id).classList.toggle('low',!!low)}}
$('modes').innerHTML=MODES.map((m,i)=>`<button data-mode="${i}">${m.label}</button>`).join('');
function cleanFrac(){let s=0;for(let k=0;k<dirt.length;k++)s+=dirt[k];return 1-s/totalDirt}
let cleanCache=0,stainLeft=0;
function roomFrac(list){let t=0,r=0;for(const o of list){t+=o.cnt;r+=o.cdone}return t?r/t:1}
function goalInfo(){const roomsTxt=(MIS.rooms||[]).join(' + ');
 if(MIS.type==='room'){const f=roomFrac(misRooms);return{label:roomsTxt+' cleaned',val:Math.floor(f*100)+'%',bar:f,target:ROOM_TARGET,done:f>=ROOM_TARGET,hint:f>=ROOM_TARGET?'Done!':`Clean the ${roomsTxt.toLowerCase()} to ${ROOM_TARGET*100}%. Tap the map or floor to drive there.`}}
 if(MIS.type==='debris'){const name={cereal:'Cereal',crumb:'Crumbs',confetti:'Confetti'}[MIS.item];return{label:name+' picked up',val:misTaken+'/'+misTotal,bar:misTotal?misTaken/misTotal:1,target:1,done:misTaken>=misTotal,hint:`Suck up every piece in the ${roomsTxt.toLowerCase()}. Yellow dots on the map show what is left.`}}
 if(MIS.type==='stains'){return{label:(MIS.item==='paw'?'Paw prints':'Spills')+' mopped',val:stainsDone+'/'+misTotal,bar:misTotal?stainsDone/misTotal:1,target:1,done:stainsDone>=misTotal,hint:`Drive over each brown dot on the map with the mop down.${robot.water<20?' Water is low: refill at the dock!':''}`}}
 const c=cleanCache,ready=c>=TARGET&&stainLeft===0;return{label:'Whole home cleaned',val:Math.floor(c*100)+'%',bar:c,target:TARGET,done:false,ready,hint:ready?'Job done! Drive back onto the dock to finish.':c<TARGET?`Reach ${TARGET*100}% clean${stainLeft?' and mop '+stainLeft+' stain'+(stainLeft>1?'s':''):''}, then dock.`:`Mop the last ${stainLeft} stain${stainLeft>1?'s':''}, then dock.`}}
function updateHUD(){
 setT('mTitle',`${L.name} · ${MIS.name}`);setT('timer',fmt(timeLeft));const tf=timeLeft/timeLimit;$('timer').classList.toggle('urgent',(tf<.2||timeLeft<15)&&state==='playing');
 const tw=Math.max(0,tf*100).toFixed(1)+'%';if(ui.tw!==tw){ui.tw=tw;const tb=$('timeBar');tb.style.width=tw;tb.style.background=tf>=.45?'#2f7df6':tf>=.25?'#f0a020':'#e5484d'}
 const g=goalInfo();setT('goalLabel',g.label);setT('goalPct',g.val);setW('goalBar',Math.min(100,g.bar*100));$('goalTarget').style.left=g.target*100+'%';$('goalTarget').style.display=g.target<1?'':'none';
 setT('scoreVal',Math.round(score).toLocaleString());setT('objHint',g.hint);$('objHint').classList.toggle('go',!!(g.ready||g.done));
 setW('gBattery',robot.battery,robot.battery<20);setT('vBattery',Math.ceil(robot.battery)+'%');
 setW('gBin',robot.bin,robot.bin>=95);setT('vBin',Math.floor(robot.bin)+'%');
 setW('gWater',robot.water,robot.water<15);setT('vWater',Math.ceil(robot.water)+'%');
 setW('gMop',100-robot.mop,robot.mop>70);setT('vMop',robot.mop<20?'Clean':robot.mop<60?'Used':'Dirty');
 setW('gBrush',100-robot.tangle,robot.tangle>60);setT('vBrush',Math.round(100-robot.tangle)+'%');
 const st=robotStatus();setT('statusText',st[0]);const led=$('led');if(ui.led!==st[1]){ui.led=st[1];led.className='led '+st[1]}
 const ledCol=st[1]==='bad'?'#e5484d':st[1]==='warn'?'#f0a020':'#10a89c';robotMesh.userData.parts.led.material.emissive.set(ledCol);robotMesh.userData.parts.led.material.color.set(ledCol);
 document.querySelectorAll('#modes button').forEach((b,i)=>b.classList.toggle('on',i===robot.mode));
 setT('btnMop',robot.mopOn?'Mop on':'Mop lifted');$('btnMop').classList.toggle('on',robot.mopOn);$('btnDock').classList.toggle('on',autoKind==='home');
 $('btnBoost').classList.toggle('on',robot.boost>0);$('btnBoost').disabled=robot.boostCd>0&&robot.boost<=0;setT('btnBoost',robot.boost>0?'Boost!':robot.boostCd>0?'Boost '+Math.ceil(robot.boostCd)+'s':'Boost');
 $('btnTangle').disabled=robot.detangleCd>0;setT('btnTangle',robot.detangleCd>0?'Detangle '+Math.ceil(robot.detangleCd)+'s':'Detangle');
 $('btnCam').title=['Close camera','Normal camera','Overview camera'][cam.mode]+' (C)';$('btnMute').classList.toggle('off',save.muted);
}
function robotStatus(){if(robot.jam>0)return['Brush jammed: '+robot.jamWhat,'bad'];if(robot.detangle>0)return['Cutting tangled hair…','warn'];if(robot.docked)return[robot.battery<99||robot.emptying>0||robot.mop>1||robot.water<99?'Docked · servicing':'Docked · ready',''];if(robot.battery<=0)return['Battery empty','bad'];if(autopath)return autoKind==='home'?['Returning to dock','warn']:['Driving to your target',''];if(robot.boost>0)return['Boost!',''];if(robot.bin>=100)return['Dustbin full','bad'];if(robot.battery<15)return['Low battery','warn'];if(robot.tangle>70)return['Brush heavily tangled','warn'];let s=robot.carpet?'Carpet boost · Max':MODES[robot.mode].label;if(robot.mopping)s+=' · mopping';else if(!robot.mopOn)s+=' · vacuum only';else if(robot.carpet)s+=' · mop lifted';return['Cleaning · '+s,'']}

/* =========================================================== LiDAR + map */
const mapC=$('map'),mapX=mapC.getContext('2d'),mapOff=document.createElement('canvas');let mapImg=null,mapT_={ox:0,oy:0,s:1};
function lidarScan(){const rays=180,maxD=5.5*CPM;lidarHits=lidarHits.filter(h=>elapsed-h.t<.6);const ci=robot.x*CPM,cj=robot.z*CPM;for(let r=0;r<rays;r++){const a=r/rays*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a);for(let s=0;s<maxD;s++){const i=Math.floor(ci+dx*s),j=Math.floor(cj+dz*s);if(i<0||j<0||i>=gw||j>=gh)break;const k=j*gw+i;reveal[k]=1;if(solidMask[k]&&solidMask[k]!==4){if(r%3===0)lidarHits.push({x:(i+.5)/CPM,z:(j+.5)/CPM,t:elapsed});break}}}}
function drawMap(){
 if(!mapImg||mapOff.width!==gw){mapOff.width=gw;mapOff.height=gh;mapImg=mapX.createImageData(gw,gh)}
 const d=mapImg.data;for(let k=0;k<gw*gh;k++){const o=k*4;if(!reveal[k]){d[o+3]=0;continue}const s=solidMask[k];let c;if(s===2)c=[52,66,84,255];else if(s===4)c=[240,160,32,160];else if(s===3)c=[190,201,212,255];else if(cleanable[k]){const cl=dirt0[k]>0?1-dirt[k]/dirt0[k]:1;c=cl>.75?[78,156,240,255]:[208,228,248,255]}else c=[232,237,242,255];d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=c[3]}
 mapOff.getContext('2d').putImageData(mapImg,0,0);
 const W=mapC.width,H=mapC.height,s=Math.min(W/gw,H/gh)*.96,ox=(W-gw*s)/2,oy=(H-gh*s)/2;mapX.clearRect(0,0,W,H);mapX.fillStyle='#f2f6f9';mapX.fillRect(0,0,W,H);mapX.imageSmoothingEnabled=false;mapX.drawImage(mapOff,ox,oy,gw*s,gh*s);
 const P=(x,z)=>[ox+x*CPM*s,oy+z*CPM*s];mapT_={ox,oy,s};
 for(const r of misRooms){const [x0,y0]=P(r.x0,r.z0),[x1,y1]=P(r.x1,r.z1);mapX.fillStyle=r.done?'rgba(16,168,156,.12)':'rgba(47,125,246,.10)';mapX.fillRect(x0,y0,x1-x0,y1-y0);mapX.strokeStyle=r.done?'#10a89c':'#2f7df6';mapX.lineWidth=2;mapX.setLineDash([4,3]);mapX.strokeRect(x0+1,y0+1,x1-x0-2,y1-y0-2);mapX.setLineDash([])}
 if(MIS.type==='debris'){mapX.fillStyle='#f5b400';for(const d of debris)if(d.mis&&!d.taken){const [x,y]=P(d.x,d.z);mapX.fillRect(x-1.5,y-1.5,3,3)}}
 if(marker.visible){const [x,y]=P(marker.position.x,marker.position.z);mapX.strokeStyle='#2f7df6';mapX.lineWidth=2;mapX.beginPath();mapX.arc(x,y,5,0,7);mapX.stroke()}
 mapX.fillStyle='rgba(255,40,60,.8)';for(const h of lidarHits){const [x,y]=P(h.x,h.z);mapX.fillRect(x-1,y-1,2,2)}
 if(autopath){mapX.strokeStyle=autoKind==='home'?'#f0a020':'#2f7df6';mapX.lineWidth=2;mapX.setLineDash([3,3]);mapX.beginPath();const [x0,y0]=P(robot.x,robot.z);mapX.moveTo(x0,y0);for(const p of autopath){const [x,y]=P(p.x,p.z);mapX.lineTo(x,y)}mapX.stroke();mapX.setLineDash([])}
 for(const st of stains)if(st.amount>.05&&(reveal[cellOf(st.x,st.z)]||MIS.type==='stains')){const [x,y]=P(st.x,st.z);mapX.fillStyle='#a0612a';mapX.beginPath();mapX.arc(x,y,3.2,0,7);mapX.fill()}
 for(const h of [...hazards,...vases])if(h.detected&&!h.gone){const [x,y]=P(h.x,h.z);mapX.fillStyle=h.type==='vase'?'#f0a020':'#e5484d';mapX.fillRect(x-3,y-3,6,6)}
 for(const p of pets)if(reveal[cellOf(p.x,p.z)]){const [x,y]=P(p.x,p.z);mapX.fillStyle='#7b5cd6';mapX.beginPath();mapX.arc(x,y,3,0,7);mapX.fill()}
 {const [x,y]=P(dockPos.x,dockPos.z);mapX.fillStyle='#10a89c';mapX.fillRect(x-4,y-4,8,8);mapX.fillStyle='#fff';mapX.font='bold 7px sans-serif';mapX.fillText('⚡',x-3,y+3)}
 {const [x,y]=P(robot.x,robot.z);mapX.save();mapX.translate(x,y);mapX.rotate(-robot.a+Math.PI/2);mapX.fillStyle='#fff';mapX.strokeStyle='#14202b';mapX.lineWidth=1.5;mapX.beginPath();mapX.arc(0,0,5,0,7);mapX.fill();mapX.stroke();mapX.fillStyle='#14202b';mapX.beginPath();mapX.moveTo(6,0);mapX.lineTo(1,-3);mapX.lineTo(1,3);mapX.fill();mapX.restore()}
}

/* =========================================================== AI labels */
const labelsEl=$('labels'),labelPool=[];const v3=new THREE.Vector3();
function updateLabels(){let n=0;const f={x:Math.sin(robot.a),z:Math.cos(robot.a)};
 for(const h of [...hazards,...vases]){if(h.gone)continue;const dx=h.x-robot.x,dz=h.z-robot.z,d=Math.hypot(dx,dz),dot=(dx*f.x+dz*f.z)/(d||1);
  if(!h.detected&&d<1.6&&dot>.45&&state==='playing'){h.detected=true;sfx('detect');toast('AI camera: '+h.name+' detected',h.type==='poop'?'bad':'warn','det'+h.name,3)}
  if(!h.detected||d>3)continue;v3.set(h.x,h.type==='vase'?.75:.18,h.z).project(camera);if(v3.z>1||Math.abs(v3.x)>1.1||Math.abs(v3.y)>1.1)continue;
  const el=labelPool[n]||(labelPool[n]=labelsEl.appendChild(document.createElement('div')));el.className='ai'+(h.type==='vase'?' safe':'');el.style.display='';el.textContent=`${h.name} · ${d.toFixed(1)} m`;el.style.left=((v3.x+1)/2*innerWidth)+'px';el.style.top=((1-v3.y)/2*innerHeight)+'px';n++}
 for(let i=n;i<labelPool.length;i++)labelPool[i].style.display='none'}

/* =========================================================== simulation */
function update(dt){
 elapsed+=dt;timeLeft-=dt;
 robot.detangleCd=Math.max(0,robot.detangleCd-dt);robot.boost=Math.max(0,robot.boost-dt);robot.boostCd=Math.max(0,robot.boostCd-dt);
 // ---- input / autopilot (screen-relative: up on screen = -z)
 let thr=0,steer=null,steerRate=STEER;
 let ix=(keys.right?1:0)-(keys.left?1:0),iz=(keys.down?1:0)-(keys.up?1:0);if(joy.active){ix+=joy.x;iz+=joy.y}
 const im=Math.min(1,Math.hypot(ix,iz));
 if(im>.2){if(autopath){autopath=null;autoKind='';marker.visible=false;toast('Manual control','', 'manual',3)}const want=Math.atan2(ix,iz);steer=angDiff(robot.a,want);thr=Math.abs(steer)<1.2?im*Math.cos(steer):0}
 else if(autopath){const wp=autopath[0];const dx=wp.x-robot.x,dz=wp.z-robot.z,d=Math.hypot(dx,dz);if(d<.2&&autopath.length>1){autopath.shift()}else if(d<.1){autopath=null;autoKind='';marker.visible=false}else{steer=angDiff(robot.a,Math.atan2(dx,dz));steerRate=6;const last=autopath.length===1,rem=last?d:d+.12*(autopath.length-1);thr=Math.abs(steer)<.9?clamp(rem*1.8,.22,1)*Math.max(0,Math.cos(steer*1.6)):0}}
 const busy=robot.jam>0||robot.detangle>0||robot.battery<=0;
 if(busy){thr=0;steer=null}
 // stuck while auto-driving (pet in the way, wedged on a leg): nudge pets away, re-plan, then give up
 robot.chkT=(robot.chkT||0)+dt;if(robot.chkT>1.2){const moved=Math.hypot(robot.x-(robot.chkX||0),robot.z-(robot.chkZ||0));robot.chkT=0;robot.chkX=robot.x;robot.chkZ=robot.z;
  if(autopath&&!busy&&moved<.06){for(const p of pets)if(Math.hypot(p.x-robot.x,p.z-robot.z)<.7){p.scare=2;p.wait=0;p.path=null}robot.stuck=(robot.stuck||0)+1;const end=autopath[autopath.length-1];
   if(robot.stuck>3){autopath=null;autoKind='';marker.visible=false;robot.stuck=0;toast("Can't get there. Try another spot",'warn','blocked',3)}else{const p=astar(robot.x,robot.z,end.x,end.z,false);if(p)autopath=p}}else if(moved>=.06)robot.stuck=0}
 // ---- docking alignment
 const dDock=Math.hypot(robot.x-dockPos.x,robot.z-dockPos.z);
 if(!robot.docked&&!autopath&&dDock<.24&&steer===null&&Math.abs(robot.v)<.35&&!busy){robot.aligning=true}
 if(robot.aligning){if(steer!==null){robot.aligning=false}else{robot.x=lerp(robot.x,dockPos.x,Math.min(1,dt*6));robot.z=lerp(robot.z,dockPos.z,Math.min(1,dt*6));robot.a+=angDiff(robot.a,dockHeading)*Math.min(1,dt*6);robot.v=0;if(Math.hypot(robot.x-dockPos.x,robot.z-dockPos.z)<.01&&Math.abs(angDiff(robot.a,dockHeading))<.03){robot.aligning=false;dockIn()}}}
 if(robot.docked&&steer!==null&&!busy){robot.docked=false;toast('Leaving dock · cleaning started','good','leave',4)}
 // ---- drive
 robot.carpet=['rug','carpet'].includes(floorAt(robot.x,robot.z));
 let vmax=MAX_V;if(robot.carpet)vmax*=.85;if(robot.boost>0)vmax*=1.7;
 const f={x:Math.sin(robot.a),z:Math.cos(robot.a)};
 for(const h of [...hazards,...vases]){if(h.gone||!h.detected||(h.type!=='poop'&&h.type!=='vase'&&h.type!=='bowl'))continue;const dx=h.x-robot.x,dz=h.z-robot.z,d=Math.hypot(dx,dz);if(d<.65&&(dx*f.x+dz*f.z)/d>.3&&thr>0){vmax=Math.min(vmax,.32);toast('AI avoidance: slowing near '+h.name.toLowerCase(),'warn','slow'+h.name,8)}}
 const target=Math.max(0,thr)*vmax;robot.v+=clamp(target-robot.v,-4*dt,(robot.boost>0?5:2.8)*dt);
 if(!robot.aligning&&!robot.docked&&steer!==null){const tr=steerRate*dt*(robot.carpet?.85:1);robot.a+=clamp(steer,-tr,tr)}
 if(!robot.docked&&!robot.aligning){
  const p={x:robot.x+f.x*robot.v*dt,z:robot.z+f.z*robot.v*dt};const hits=resolve(p,R);
  for(const pet of pets){const dx=p.x-pet.x,dz=p.z-pet.z,d=Math.hypot(dx,dz),m=R+pet.r;if(d<m&&d>1e-5){p.x+=dx/d*(m-d);p.z+=dz/d*(m-d);if(Math.abs(robot.v)>.35&&pet.scare<=0){pet.scare=2;pet.path=null;pet.wait=0;toast(`Oops, sorry ${pet.name}!`,'warn','pet'+pet.name,6);sfx('bump')}if(pet.scare<=0)pet.wait=Math.max(pet.wait,.3)}}
  for(const h of hits){const impact=-(f.x*h.nx+f.z*h.nz)*robot.v;if(h.c.k==='fragile'){const v=h.c.ref;if(impact>.3){breakVase(v);return}if(impact>.05){v.wobble=1;toast(v.type==='bowl'?'Careful! The water bowl sloshed':'Careful! The vase wobbled','warn','wob',3)}}if(h.c.k==='cliff'){if(impact>.8){robot.x=p.x;robot.z=p.z;fail('stairs');return}toast('Cliff sensors: stairs detected — stopping. Too fast and you will fall!','warn','cliff',6)}if(impact>.25&&elapsed-robot.lastBump>.4){robot.bump=1;robot.lastBump=elapsed;sfx('bump')}if(impact>0)robot.v*=.6}
  robot.x=p.x;robot.z=p.z;
 }
 // ---- hazards under the robot
 for(const h of hazards){if(h.gone)continue;let d;if(h.type==='cable'){d=1e9;for(let i=0;i<h.pts.length-1;i++)d=Math.min(d,segDist(robot.x,robot.z,h.pts[i],h.pts[i+1]))}else d=Math.hypot(h.x-robot.x,h.z-robot.z);
  if(h.type==='poop'&&d<R*.7){fail('poop');return}
  if(h.type!=='poop'&&d<R*.7&&robot.jam<=0){const H=HAZ[h.type];robot.jam=H.jam;robot.jamWhat=h.name.toLowerCase();robot.tangle=Math.min(100,robot.tangle+H.tangle);robot.v=0;incidents++;h.gone=true;h.mesh.visible=false;sfx('jam');toast(`Jammed! The ${h.name.toLowerCase()} got sucked into the brush`,'bad','jam'+h.name,2);score=Math.max(0,score-100)}}
 if(robot.jam>0){robot.jam-=dt;if(robot.jam<=0)toast('Brush cleared · back to work','good','clear',2)}
 if(robot.detangle>0){robot.detangle-=dt;robot.tangle=Math.max(0,robot.tangle-dt*25);if(robot.detangle<=0)toast('Anti-tangle cutter finished','good','cut',2)}
 // ---- cleaning
 const mode=MODES[robot.mode],power=robot.carpet?1:mode.power,eff=.4+.6*(1-robot.tangle/100),canSuck=robot.bin<100&&robot.jam<=0&&!robot.docked&&robot.battery>0;
 if(canSuck){let removed=0;const ci=Math.floor(robot.x*CPM),cj=Math.floor(robot.z*CPM),rc=Math.ceil(CLEAN_R*CPM),rate=5.6*power*eff*(robot.carpet?.75:1)*255*dt;
  for(let a=-rc;a<=rc;a++)for(let b=-rc;b<=rc;b++){const i=ci+a,j=cj+b;if(i<0||j<0||i>=gw||j>=gh)continue;const k=j*gw+i;if(!cleanable[k]||dirt[k]<=0)continue;const x=(i+.5)/CPM,z=(j+.5)/CPM,dx=x-robot.x,dz=z-robot.z,d=Math.hypot(dx,dz);if(d>CLEAN_R)continue;const side=d>R*.75?.6:1,r=Math.min(dirt[k],rate*side),was=dirt[k];dirt[k]-=r;removed+=r;if(roomOf[k]>=0){rooms[roomOf[k]].rem+=r;if(countable[k]&&was>dirt0[k]*.25&&dirt[k]<=dirt0[k]*.25)rooms[roomOf[k]].cdone++};if(was>6&&dirt[k]<=6&&dirt0[k]>25){if(!fresh[k])freshList.push(k);fresh[k]=1}}
  if(removed>0){robot.bin=Math.min(100,robot.bin+removed/totalDirt*100*L.binTrips);score+=removed/totalDirt*1500;dirtDirty=true}
  if(robot.bin>=100)toast('Dustbin full — head back to the dock to auto-empty','bad','binfull',10);
 }
 for(const d of debris){if(d.taken)continue;const dx=robot.x-d.x,dz=robot.z-d.z,dist=Math.hypot(dx,dz);if(dist<SIDE_R&&canSuck&&!robot.docked){const front=(-dx*f.x+-dz*f.z)>-.05;if(dist<CLEAN_R*.8){d.taken=.15;debrisTaken++;robot.bin=Math.min(100,robot.bin+.35);if(d.type==='hair')robot.tangle=Math.min(100,robot.tangle+1.6);pickup(d)}else if(front){d.x+=dx/dist*.6*dt;d.z+=dz/dist*.6*dt;d.mesh.position.x=d.x;d.mesh.position.z=d.z}}}
 // mopping
 const hard=!robot.carpet;robot.mopping=robot.mopOn&&hard&&robot.water>0&&!robot.docked&&robot.jam<=0;
 if(robot.mopping&&Math.abs(robot.v)>.05){robot.water=Math.max(0,robot.water-.55*dt);robot.mop=Math.min(100,robot.mop+.22*dt)}
 for(const st of stains){if(st.amount<=0)continue;const d=Math.hypot(st.x-robot.x,st.z-robot.z);if(d<R+st.r*.5){if(robot.mopping){const me=Math.max(.25,1-robot.mop/120);st.amount=Math.max(0,st.amount-dt*.65*me);robot.water=Math.max(0,robot.water-1.6*dt);robot.mop=Math.min(100,robot.mop+5*dt);if(Math.random()<dt*6)sfx('mop');if(st.amount<=.04){st.amount=0;stainsDone++;score+=80;sparkBurst(st.x,st.z,12);floater('+80',st.x,st.z,true);sfx('shine');if(MIS.type==='deep')toast('Stain mopped clean','good','st'+stainsDone,1)}}else if(!robot.docked){toast(robot.water<=0?'Water tank empty — refill at the dock':!robot.mopOn?'Mop is lifted — press V to lower it':'Stains need the wet mop','warn','needmop',6)}}st.mat.opacity=Math.min(1,st.amount*1.1)}
 if(robot.water<=0&&robot.mopOn)toast('Clean water tank is empty','warn','water0',15);
 if(robot.mop>80)toast('Mop pad is filthy — the dock will wash it','warn','mopdirty',15);
 if(robot.tangle>70)toast('Main brush tangled — press T to cut hair','warn','tang',12);
 // ---- battery
 if(robot.docked){dockService(dt)}else{const draw=(MIS.type==='deep'?1:.5)*(.2+.32*Math.abs(robot.v)/MAX_V+mode.drain*(robot.carpet?0:1)+(robot.carpet?.36:0)+(robot.mopping?.06:0));robot.battery=Math.max(0,robot.battery-draw*dt);if(robot.battery<15&&!lowBatteryHandled){lowBatteryHandled=true;sfx('warn');toast('Battery low — auto-returning to dock','warn','lowbat',5);goHome()}if(robot.battery<=0){fail('battery');return}}
 // ---- pets
 for(const p of pets)updatePet(p,dt);
 // ---- rooms finished, combo timeout, goal
 for(const r of rooms){if(!r.done&&r.total>0&&r.cnt>0&&r.cdone/r.cnt>=.9){r.done=true;score+=150;sfx('room');sparkBurst(robot.x,robot.z,30);floater('+150',robot.x,robot.z,true);toast(`✨ ${r.name} spotless! +150`,'room','room'+r.name,1)}}
 if(combo&&elapsed-lastPick>1.3){combo=0;$('combo').classList.add('hidden')}
 if(MIS.type!=='deep'&&goalInfo().done){win();return}
 if(timeLeft<=0){fail('time');return}
}
function pickup(d){if(elapsed-lastPick<1.3)combo++;else combo=1;lastPick=elapsed;bestCombo=Math.max(bestCombo,combo);const mult=Math.min(3,1+Math.floor(combo/5)*.5),pts=Math.round((d.mis?20:10)*mult);score+=pts;if(d.mis)misTaken++;
 sfx('pick');if(audio()&&combo>2)tone(600+Math.min(combo,20)*45,.05,'triangle',.025);
 floater('+'+pts,d.x,d.z,false);if(Math.random()<.5)sparkBurst(d.x,d.z,2);
 if(combo>=3){const c=$('combo');c.textContent=`${combo} combo${mult>1?' · ×'+mult:''}`;c.classList.remove('hidden','pop');void c.offsetWidth;c.classList.add('pop')}}
const floatEl=$('floaters');
function floater(text,x,z,big){if(state!=='playing'||!camera)return;v3.set(x,.15,z).project(camera);if(v3.z>1)return;const el=document.createElement('div');el.className='fl'+(big?' big':'');el.textContent=text;el.style.left=((v3.x+1)/2*innerWidth)+'px';el.style.top=((1-v3.y)/2*innerHeight)+'px';floatEl.appendChild(el);while(floatEl.children.length>14)floatEl.firstChild.remove();setTimeout(()=>el.remove(),1000)}
const SPARK_GEO=new THREE.OctahedronGeometry(.018),SPARK_MAT=new THREE.MeshBasicMaterial({color:'#fffbe0',transparent:true,depthWrite:false});
function sparkBurst(x,z,n){for(let i=0;i<n;i++){if(sparkles.length>90)break;const m=new THREE.Mesh(SPARK_GEO,SPARK_MAT.clone());const a=Math.random()*Math.PI*2,sp=.3+Math.random()*.9;m.position.set(x+(Math.random()-.5)*.2,.04,z+(Math.random()-.5)*.2);m.userData={vx:Math.cos(a)*sp,vy:.8+Math.random()*1.2,vz:Math.sin(a)*sp,life:.7+Math.random()*.5};levelRoot.add(m);sparkles.push(m)}}
function updateSparkles(dt){for(let i=sparkles.length-1;i>=0;i--){const m=sparkles[i],u=m.userData;u.life-=dt;if(u.life<=0){levelRoot.remove(m);m.material.dispose();sparkles.splice(i,1);continue}m.position.x+=u.vx*dt;m.position.y=Math.max(.02,m.position.y+u.vy*dt);m.position.z+=u.vz*dt;u.vy-=3*dt;m.rotation.y+=dt*8;m.rotation.x+=dt*5;m.material.opacity=Math.min(1,u.life*2);m.scale.setScalar(.6+u.life)}}
function segDist(px,pz,a,b){const vx=b[0]-a[0],vz=b[1]-a[1],t=clamp(((px-a[0])*vx+(pz-a[1])*vz)/(vx*vx+vz*vz),0,1);return Math.hypot(px-a[0]-vx*t,pz-a[1]-vz*t)}
let dirtDirty=false;
function dockIn(){robot.docked=true;robot.v=0;autopath=null;autoKind='';marker.visible=false;lowBatteryHandled=false;sfx('dock');robot.emptying=robot.bin>3?2.2:0;if(robot.emptying)setTimeout(()=>sfx('empty'),300);toast('Docked · charging and servicing','good','docked',3);
 if(MIS.type==='deep'&&cleanFrac()>=TARGET&&stains.every(s=>s.amount<=0))win()}
function dockService(dt){const info=[];if(robot.emptying>0){robot.emptying-=dt;robot.bin=Math.max(0,robot.bin-dt*50);info.push('Auto-emptying dustbin…')}else if(robot.bin>0)robot.bin=Math.max(0,robot.bin-dt*50);
 if(robot.mop>0){robot.mop=Math.max(0,robot.mop-dt*30);info.push('Washing mop pads with clean water…')}
 if(robot.water<100){robot.water=Math.min(100,robot.water+dt*35);info.push('Refilling water tank…')}
 if(robot.tangle>0){robot.tangle=Math.max(0,robot.tangle-dt*40);info.push('Cutting hair off the main brush…')}
 if(robot.battery<100){robot.battery=Math.min(100,robot.battery+dt*7);info.push(`Fast charging <b>${Math.floor(robot.battery)}%</b>`)}
 const html=info.length?info.join('<br>'):'All set. Drive off to keep cleaning.';if(ui.dock!==html){ui.dock=html;$('dockInfo').innerHTML=html}}
function goHome(){if(robot.docked)return;const p=astar(robot.x,robot.z,dockPos.x,dockPos.z,true)||astar(robot.x,robot.z,dockPos.x,dockPos.z,false);if(p){autopath=p;autoKind='home';marker.visible=false;toast('Planning route to dock','', 'route',3)}else toast('No path to the dock found','bad','nopath',3)}
function breakVase(v){if(v.type==='bowl'){v.mesh.rotation.z=1.4;v.mesh.position.y=.05;const pd=add(levelRoot,new THREE.CircleGeometry(.45,24),M('#8fd0f0',.05,0,{transparent:true,opacity:.6}),v.x+.15,.016,v.z+.1,false);pd.rotation.x=-Math.PI/2;sfx('crash');fail('water');return}v.mesh.visible=false;sfx('crash');const shards=new THREE.Group();for(let i=0;i<14;i++){const s=add(shards,new THREE.TetrahedronGeometry(.03+Math.random()*.03),M(i%3?'#2f63b4':'#f3f1ea',.2),v.x+(Math.random()-.5)*.4,.02,v.z+(Math.random()-.5)*.4);s.rotation.set(Math.random()*3,Math.random()*3,0)}levelRoot.add(shards);fail('vase')}
function updatePet(p,dt){p.scare=Math.max(0,p.scare-dt);
 if(p.wait>0){p.wait-=dt;p.phase*=.9}else{if(!p.path||!p.path.length){let tries=0,t;do{const k=Math.floor(Math.random()*walk.length);if(walk[k])t={x:(k%gw+.5)/CPM,z:(((k/gw)|0)+.5)/CPM};tries++}while((!t||Math.hypot(t.x-p.x,t.z-p.z)<2)&&tries<40);p.path=t?astar(p.x,p.z,t.x,t.z,false):null;if(!p.path){p.wait=1;return}}
  const wp=p.path[0],dx=wp.x-p.x,dz=wp.z-p.z,d=Math.hypot(dx,dz);if(d<.1){p.path.shift();if(!p.path.length){p.path=null;p.wait=1.5+Math.random()*4}}else{const sp=p.speed*(p.scare>0?2.4:1);const want=Math.atan2(dx,dz);p.a+=angDiff(p.a,want)*Math.min(1,dt*6);p.x+=dx/d*sp*dt;p.z+=dz/d*sp*dt;p.phase+=dt*sp*14;
   const fl=floorAt(p.x,p.z);p.pawT-=dt;if(p.kind==='dog'&&p.paws>0&&p.pawT<=0&&fl!=='rug'&&fl!=='carpet'&&cleanable[cellOf(p.x,p.z)]&&walk[cellOf(p.x,p.z)]){p.pawT=2.5;p.paws--;addStain(p.x,p.z,.09,'paw');toast(`${p.name} left muddy paw prints`,'warn','paws',20)}
   p.hairT-=dt;if(p.hairT<=0){p.hairT=5+Math.random()*5;if(walk[cellOf(p.x,p.z)])addDebris(p.x,p.z,'hair')}}}
 p.mesh.position.set(p.x,0,p.z);p.mesh.rotation.y=p.a;const sw=Math.sin(p.phase)*.5;p.mesh.userData.legs.forEach((l,i)=>l.rotation.x=(i%2?sw:-sw)*(i<2?1:-1));if(p.mesh.userData.tail)p.mesh.userData.tail.rotation.y=Math.sin(elapsed*8)*.4}

/* =========================================================== visuals per frame */
const ray=new THREE.Raycaster(),camTarget=new THREE.Vector3(),camPos=new THREE.Vector3();
function animateRobot(dt){const p=robotMesh.userData.parts,on=robot.carpet?.012:0;robot.y=lerp(robot.y,on,Math.min(1,dt*10));robotMesh.position.set(robot.x,robot.y,robot.z);robotMesh.rotation.y=robot.a;
 const active=!robot.docked&&robot.jam<=0&&robot.battery>0&&state==='playing';p.lidar.rotation.y+=dt*(state==='playing'||state==='menu'?14:0);
 p.brushes.forEach((b,i)=>b.rotation.y+=(active?1:0)*dt*18*(i?-1:1));
 const mopDown=robot.mopOn&&!robot.carpet;p.mops.forEach((m,i)=>{m.position.y=lerp(m.position.y,mopDown?.007:.03,Math.min(1,dt*8));m.rotation.y+=(robot.mopping&&active?1:0)*dt*10*(i?1:-1);m.material.color.set(robot.mop>60?'#7a6d5d':'#8fa6b8')});
 robot.bump=Math.max(0,robot.bump-dt*5);p.bumper.position.z=-robot.bump*.012;
 for(const v of vases){if(v.wobble>0){v.wobble=Math.max(0,v.wobble-dt*1.5);v.mesh.rotation.z=Math.sin(elapsed*30)*v.wobble*.08}}
 for(const d of debris){if(d.taken>0){d.taken-=dt;const t=Math.max(0,d.taken/.15);d.mesh.position.x=lerp(robot.x,d.x,t);d.mesh.position.z=lerp(robot.z,d.z,t);d.mesh.scale.setScalar(t);if(d.taken<=0){d.taken=-1;d.mesh.visible=false}}}
 dockMesh.userData.led.material.emissiveIntensity=robot.docked?1+Math.sin(elapsed*4)*.8:.6}
function updateCamera(dt){
 let pos,look;if(state==='menu'){const [W,H]=L.size,t=performance.now()/9000;pos=new THREE.Vector3(W/2+Math.cos(t)*W*.62,Math.max(W,H)*.62,H/2+Math.sin(t)*H*.62);look=new THREE.Vector3(W/2,0,H/2)}
 else{const o=[[1.5,1.25],[3.0,2.3],[6.5,3.2]][cam.mode];pos=new THREE.Vector3(robot.x,o[0]*cam.dist,robot.z+o[1]*cam.dist);look=new THREE.Vector3(robot.x,0,robot.z-(cam.mode===0?.35:.15))}
 camPos.lerp(pos,state==='menu'?1:Math.min(1,dt*5));camTarget.lerp(look,state==='menu'?1:Math.min(1,dt*6));camera.position.copy(camPos);camera.lookAt(camTarget);
 // fade walls/furniture between camera and robot, and furniture the robot is under
 const want=new Map();if(state!=='menu'){const origin=camera.position.clone(),target=new THREE.Vector3(robot.x,.06,robot.z),dir=target.clone().sub(origin),len=dir.length();ray.set(origin,dir.normalize());ray.far=len-.2;const objs=[];for(const fr of fadeRoots)objs.push(fr.root);for(const h of ray.intersectObjects(objs,true)){let o=h.object;while(o&&!fadeRoots.some(fr=>fr.root===o))o=o.parent;if(o)want.set(o,.22)}for(const lr of legRects)if(robot.x>lr.x0-.05&&robot.x<lr.x1+.05&&robot.z>lr.z0-.05&&robot.z<lr.z1+.05)want.set(lr.fr.root,.25)}
 for(const fr of fadeRoots){const t=want.get(fr.root)||1;if(Math.abs(fr.fade-t)<.01&&fr.fade===t)continue;fr.fade=lerp(fr.fade,t,Math.min(1,dt*8));if(Math.abs(fr.fade-t)<.02)fr.fade=t;fr.root.traverse(o=>{if(o.material&&o.isMesh){const m=o.material;if(m.userData.base===undefined)m.userData.base=m.opacity;const tr=fr.fade<.99||m.userData.base<1;if(m.transparent!==tr){m.transparent=tr;m.needsUpdate=true}m.opacity=m.userData.base*fr.fade;m.depthWrite=fr.fade>.9;o.castShadow=fr.fade>.9}})}
}

/* =========================================================== flow */
let hudT=0,mapT=0,dirtT=0,lidarT=0,cleanT=0,last=performance.now(),paintAcc=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
 if(state==='playing'){update(dt);}else if(state==='dying')updateDying(dt);
 if(L){if(state!=='dying')animateRobot(dt);updateSparkles(dt);if(marker.visible){marker.rotation.z+=dt*2;marker.scale.setScalar(1+Math.sin(elapsed*6)*.12)}if(state!=='playing')for(const p of pets)if(state==='menu')updatePet(p,dt*.6);updateCamera(dt);
  if(state==='playing'||state==='paused'||state==='dying'){hudT-=dt;mapT-=dt;dirtT-=dt;lidarT-=dt;cleanT-=dt;
   if(cleanT<=0){cleanT=.25;cleanCache=cleanFrac();stainLeft=stains.filter(s=>s.amount>0).length}
   if(lidarT<=0&&state==='playing'){lidarT=.15;lidarScan()}
   paintAcc+=dt;if(dirtT<=0&&(dirtDirty||freshList.length)){dirtT=.07;dirtDirty=false;paintDirt(paintAcc);paintAcc=0}
   if(mapT<=0){mapT=.15;drawMap()}
   if(hudT<=0){hudT=.1;updateHUD();$('dockInfo').classList.toggle('hidden',!robot.docked||state!=='playing')}
   updateLabels();
   if(hum){const m=MODES[robot.mode],on=!robot.docked&&robot.jam<=0&&state==='playing'&&robot.battery>0;hum.gn.gain.value=lerp(hum.gn.gain.value,on?.05*(robot.carpet?1:m.hum):0,.1);hum.f.frequency.value=350+(robot.carpet?1:m.hum)*900;hum.og.gain.value=on?.012*Math.abs(robot.v):0;hum.o.frequency.value=110+Math.abs(robot.v)*120}
  }}
 renderer.render(scene,camera);requestAnimationFrame(frame)}
function startLevel(i,mi=0){$('downBanner').classList.add('hidden');$('hud').classList.remove('dead');$('combo').classList.add('hidden');floatEl.innerHTML='';buildLevel(i,mi);selLevel=i;selMission=mi;paintAcc=0;state='playing';['menu','result','pause'].forEach(id=>$(id).classList.add('hidden'));$('hud').classList.remove('hidden');camPos.set(robot.x-Math.sin(robot.a)*3,3,robot.z-Math.cos(robot.a)*3);camTarget.set(robot.x,0,robot.z);cleanCache=0;stainLeft=stains.length;paintDirt();drawMap();updateHUD();startHum();toast(`${MIS.name}: ${MIS.brief}`,'', 'start',3);sfx('beep')}
function endLevel(){stopHum();$('combo').classList.add('hidden');labelPool.forEach(l=>l.style.display='none');$('dockInfo').classList.add('hidden')}
function win(){if(state!=='playing')return;state='won';endLevel();sfx('win');sparkBurst(robot.x,robot.z,40);const tl=timeLeft/timeLimit,stars=1+(tl>=.25?1:0)+(tl>=.45?1:0);const bonus=Math.round(timeLeft*5+(incidents?0:200));score+=bonus;const sc=Math.round(score),id=mid(LI,MI);
 save.stars[id]=Math.max(save.stars[id]||0,stars);save.best[id]=Math.max(save.best[id]||0,sc);persist();
 const g=goalInfo(),rows=[[g.label,MIS.type==='deep'?Math.floor(cleanFrac()*100)+'%':g.val]];if(MIS.type==='deep')rows.push(['Stains mopped',stainsDone+'/'+stains.length]);
 rows.push(['Best combo',bestCombo],['Jams',incidents],['Time left',fmt(timeLeft)],['Time bonus',bonus],['Score',sc.toLocaleString()],['Best',(save.best[id]||0).toLocaleString()]);
 const msg=stars===3?'Perfect! Lightning fast.':stars===2?'Great job. Finish faster for 3 stars.':'Done! Try a faster route for more stars.';
 setTimeout(()=>state==='won'&&showResult(true,stars,MIS.name+' complete',msg,rows),600)}
let dying=null;
function fail(reason){if(state!=='playing')return;state='dying';endLevel();sfx('fail');robot.v=0;autopath=null;dying={reason,t:0,smoke:[],x:robot.x,z:robot.z};$('hud').classList.add('dead');const msg={poop:'Robot down — wheels and brushes clogged',vase:'Robot down — crashed into the vase',battery:'Robot down — battery dead',time:'Out of time',stairs:'Robot down — fell down the stairs!',water:'Robot down — water short-circuited the electronics'}[reason];const b=$('downBanner');b.textContent=reason==='time'?'TIME UP':'ROBOT DOWN';b.dataset.sub=msg;b.classList.remove('hidden')}
function updateDying(dt){const d=dying;d.t+=dt;const p=robotMesh.userData.parts;p.led.material.emissive.set('#ff2020');p.led.material.color.set('#ff2020');p.led.material.emissiveIntensity=Math.floor(d.t*6)%2?2:.1;
 if(d.reason==='stairs'){const c=cliffRects[0];const t=Math.min(1,d.t/1.2);robot.z=lerp(d.z,c?c.z0+.4:d.z-1,t);robot.y=-t*1.6;robotMesh.rotation.x=t*2.6;robotMesh.rotation.z=t*.8;robotMesh.position.set(robot.x,robot.y,robot.z)}else if(d.reason!=='time'){robotMesh.rotation.z=Math.sin(d.t*40)*.02*Math.max(0,1-d.t)}
 if(d.reason!=='time'&&d.smoke.length<26&&Math.random()<.5){const s=add(levelRoot,new THREE.SphereGeometry(.03+Math.random()*.03,8,6),M(d.reason==='water'?'#e8f6ff':'#6d6f73',1,0,{transparent:true,opacity:.7}),robot.x+(Math.random()-.5)*.1,(robot.y||0)+.1,robot.z+(Math.random()-.5)*.1,false);d.smoke.push(s);if(Math.random()<.4){const sp=add(levelRoot,new THREE.SphereGeometry(.008,6,4),M('#ffd34d',.3,0,{emissive:'#ffb000',emissiveIntensity:3}),robot.x,(robot.y||0)+.09,robot.z,false);sp.userData.spark=[(Math.random()-.5)*1.2,1+Math.random(),(Math.random()-.5)*1.2];d.smoke.push(sp)}}
 for(const s of d.smoke){if(s.userData.spark){const v=s.userData.spark;s.position.x+=v[0]*dt;s.position.y+=v[1]*dt;s.position.z+=v[2]*dt;v[1]-=4*dt}else{s.position.y+=dt*.35;s.scale.multiplyScalar(1+dt*.9);s.material.opacity=Math.max(0,s.material.opacity-dt*.35)}}
 if(d.t>2.2){state='lost';$('downBanner').classList.add('hidden');$('hud').classList.remove('dead');showFail(d.reason)}}
function showFail(reason){const T={poop:['Pet accident!','The robot drove straight through it and smeared it across the floor. Watch for the red AI warning.'],vase:['Vase broken!','The robot hit a fragile vase too fast. Slow down near anything with an orange label.'],battery:['Battery empty','The robot ran out of power in the middle of the room. Head back to the dock before it gets low.'],time:["Time's up!",'The family came home before the job was done. Use Turbo, and plan your route on the map.'],stairs:['Fell down the stairs!','Cliff sensors need time to react. Approach the stairwell slowly and they will stop the robot safely.'],water:['Water damage!','The robot knocked over the pet water bowl and shorted out. Bump it gently or steer around it.']}[reason];
 const g=goalInfo();showResult(false,0,T[0],T[1],[[g.label,g.val],['Score',Math.round(score).toLocaleString()],['Time left',fmt(timeLeft)]])}
function showResult(ok,stars,title,text,rows){$('result').classList.remove('hidden');$('resIcon').className='res-icon'+(ok?'':' bad');$('resIcon').textContent=ok?'✓':'!';$('resTitle').textContent=title;$('resText').textContent=text;$('resStars').innerHTML=ok?[0,1,2].map(i=>`<span class="${i<stars?'':'off'}">★</span>`).join(''):'';$('resStats').innerHTML=rows.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('');const nx=nextMission();$('resNext').classList.toggle('hidden',!ok||!nx);if(nx)$('resNext').textContent=nx[0]!==LI?'Next home: '+LEVELS[nx[0]].name:'Next mission';$('resRetry').textContent=ok?'Play again':'Retry'}
function nextMission(){const g=gIndex(LI,MI)+1;if(g>=MCOUNT)return null;const n=fromG(g);return unlocked(n[0],n[1])?n:null}
function showMenu(){$('downBanner').classList.add('hidden');$('hud').classList.remove('dead');$('combo').classList.add('hidden');floatEl.innerHTML='';endLevel();state='menu';$('hud').classList.add('hidden');['result','pause'].forEach(id=>$(id).classList.add('hidden'));$('menu').classList.remove('hidden');renderCards();buildLevel(selLevel,selMission);robot.docked=true}
let selLevel=0,selMission=0;
const starStr=s=>'★'.repeat(s)+'☆'.repeat(3-s);
function renderMissions(){$('missionsTitle').textContent=LEVELS[selLevel].name+' missions';$('missionList').innerHTML=MISSIONS[selLevel].map((m,i)=>{const lock=!unlocked(selLevel,i),s=save.stars[mid(selLevel,i)]||0;return `<button class="mission-row ${i===selMission?'on':''} ${lock?'locked':''}" data-m="${i}" ${lock?'disabled':''}><span class="num">${lock?'🔒':i+1}</span><div><b>${m.name}</b><span>${m.brief}</span></div><em>${starStr(s)}</em></button>`}).join('')}
function renderCards(){$('levelCards').innerHTML=LEVELS.map((l,i)=>{const locked=!unlocked(i,0);let s=0;MISSIONS[i].forEach((_,m)=>s+=save.stars[mid(i,m)]||0);return `<button class="card ${i===selLevel?'on':''} ${locked?'locked':''}" data-level="${i}" ${locked?'disabled':''}><canvas class="plan" width="160" height="70" data-plan="${i}"></canvas><b>${locked?'🔒 ':''}${l.name}</b><span>${l.size[0]*l.size[1]} m² · ${l.desc}</span><em>★ ${s}/${MISSIONS[i].length*3}</em></button>`}).join('');renderMissions();
 document.querySelectorAll('[data-plan]').forEach(c=>{const l=LEVELS[+c.dataset.plan],g=c.getContext('2d'),[W,H]=l.size,s=Math.min(150/W,62/H),ox=(160-W*s)/2,oy=(70-H*s)/2;g.fillStyle='#dbe7f1';g.fillRect(ox,oy,W*s,H*s);g.fillStyle='#c3d2df';for(const r of l.rugs)g.fillRect(ox+(r[0]-r[2]/2)*s,oy+(r[1]-r[3]/2)*s,r[2]*s,r[3]*s);g.strokeStyle='#34465a';g.lineWidth=2;g.strokeRect(ox,oy,W*s,H*s);g.beginPath();for(const [a,b,c2,d] of l.walls){g.moveTo(ox+a*s,oy+b*s);g.lineTo(ox+c2*s,oy+d*s)}g.stroke();g.fillStyle='#10a89c';g.fillRect(ox+l.dock[0]*s-3,oy+l.dock[1]*s-3,6,6)})}
function togglePause(){if(state==='playing'){state='paused';$('pause').classList.remove('hidden');if(hum)hum.gn.gain.value=0}else if(state==='paused'){state='playing';$('pause').classList.add('hidden')}}

/* =========================================================== input */
const KEYMAP={arrowup:'up',w:'up',arrowdown:'down',s:'down',arrowleft:'left',a:'left',arrowright:'right',d:'right'};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(KEYMAP[k]){keys[KEYMAP[k]]=true;e.preventDefault();return}
 if(k==='p'||k==='escape'){togglePause();return}if(k==='m'){toggleMute();return}
 if(state!=='playing')return;
 if(k===' '){e.preventDefault();boost();return}
 if('1234'.includes(k)&&k.length===1){setMode(+k-1)}else if(k==='v')toggleMop();else if(k==='h')goHome();else if(k==='t')detangle();else if(k==='c')cycleCam()});
addEventListener('keyup',e=>{const k=KEYMAP[e.key.toLowerCase()];if(k)keys[k]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(state==='playing'&&!window.__noAutoPause)togglePause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing'&&!window.__noAutoPause)togglePause()});
addEventListener('wheel',e=>{if(state==='playing')cam.dist=clamp(cam.dist*(e.deltaY>0?1.08:.93),.6,2.2)},{passive:true});
function setMode(i){robot.mode=i;sfx('beep');toast('Suction: '+MODES[i].label,'', 'mode',.5)}
function toggleMop(){robot.mopOn=!robot.mopOn;sfx('beep');toast(robot.mopOn?'Mop pads lowered':'Mop pads lifted · vacuum only','', 'mopt',.5)}
function detangle(){if(robot.detangleCd>0||robot.docked)return;robot.detangle=2.2;robot.detangleCd=15;robot.v=0;sfx('warn')}
function cycleCam(){cam.mode=(cam.mode+1)%3;toast(['Close camera','Normal camera','Overview camera'][cam.mode],'','cam',.3)}
function boost(){if(state!=='playing'||robot.boostCd>0||robot.jam>0||robot.battery<=2)return;if(robot.docked)robot.docked=false;robot.boost=1.2;robot.boostCd=5;robot.battery=Math.max(0,robot.battery-1.5);sfx('boost');sparkBurst(robot.x,robot.z,6)}
// tap / click the floor or the minimap to drive there
function driveTo(x,z){if(state!=='playing'||robot.jam>0)return false;let k=cellOf(x,z);if(!walk[k]){let best=-1,bd=1e9;const ci=Math.floor(x*CPM),cj=Math.floor(z*CPM);for(let a=-14;a<=14;a++)for(let b=-14;b<=14;b++){const i=ci+a,j=cj+b;if(i<0||j<0||i>=gw||j>=gh)continue;const kk=j*gw+i;if(walk[kk]&&a*a+b*b<bd){bd=a*a+b*b;best=kk}}if(best<0)return false;k=best}
 const tx=(k%gw+.5)/CPM,tz=((k/gw|0)+.5)/CPM,p=astar(robot.x,robot.z,tx,tz,true)||astar(robot.x,robot.z,tx,tz,false);if(!p)return false;
 if(robot.docked)robot.docked=false;robot.aligning=false;autopath=p;autoKind='tap';marker.position.set(tx,.02,tz);marker.visible=true;sfx('detect');return true}
const groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),tapV=new THREE.Vector2(),tapHit=new THREE.Vector3();let tapStart=null;
canvas.addEventListener('pointerdown',e=>{tapStart={x:e.clientX,y:e.clientY,t:performance.now()}});
canvas.addEventListener('pointerup',e=>{if(!tapStart||state!=='playing')return;const moved=Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y),dt=performance.now()-tapStart.t;tapStart=null;if(moved>12||dt>600)return;
 tapV.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(tapV,camera);ray.far=Infinity;if(ray.ray.intersectPlane(groundPlane,tapHit))driveTo(tapHit.x,tapHit.z)});
mapC.addEventListener('click',e=>{if(state!=='playing')return;const r=mapC.getBoundingClientRect(),px=(e.clientX-r.left)*mapC.width/r.width,py=(e.clientY-r.top)*mapC.height/r.height,{ox,oy,s}=mapT_;driveTo((px-ox)/(CPM*s),(py-oy)/(CPM*s))});
function toggleMute(){save.muted=!save.muted;persist();if(save.muted)stopHum();else if(state==='playing')startHum()}
$('modes').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b&&state==='playing')setMode(+b.dataset.mode)});
$('btnMop').onclick=()=>state==='playing'&&toggleMop();$('btnDock').onclick=()=>{if(state!=='playing')return;if(autoKind==='home'){autopath=null;autoKind=''}else goHome()};$('btnBoost').onclick=boost;$('btnTangle').onclick=()=>state==='playing'&&detangle();$('btnCam').onclick=cycleCam;
$('btnPause').onclick=togglePause;$('btnMute').onclick=toggleMute;
function lastUnlocked(h){let m=0;while(m+1<MISSIONS[h].length&&unlocked(h,m+1))m++;return m}
$('levelCards').addEventListener('click',e=>{const b=e.target.closest('[data-level]');if(!b||b.disabled)return;selLevel=+b.dataset.level;selMission=lastUnlocked(selLevel);renderCards();buildLevel(selLevel,selMission)});
$('missionList').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b||b.disabled)return;selMission=+b.dataset.m;renderMissions()});
$('missionList').addEventListener('dblclick',e=>{const b=e.target.closest('[data-m]');if(!b||b.disabled)return;audio();startLevel(selLevel,+b.dataset.m)});
$('btnPlay').onclick=()=>{audio();startLevel(selLevel,selMission)};
$('resNext').onclick=()=>{const n=nextMission();if(n)startLevel(n[0],n[1])};$('resRetry').onclick=()=>startLevel(LI,MI);$('resMenu').onclick=showMenu;
$('pResume').onclick=togglePause;$('pRetry').onclick=()=>startLevel(LI,MI);$('pMenu').onclick=showMenu;
const joyEl=$('joy'),knob=$('knob');
function joyMove(e){const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,max=r.width/2;let dx=(e.clientX-cx)/max,dy=(e.clientY-cy)/max;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}joy.x=dx;joy.y=dy;knob.style.transform=`translate(${dx*max*.6}px,${dy*max*.6}px)`}
joyEl.addEventListener('pointerdown',e=>{e.preventDefault();joyEl.setPointerCapture(e.pointerId);joy.active=true;joyMove(e)});joyEl.addEventListener('pointermove',e=>{if(joy.active)joyMove(e)});
for(const t of ['pointerup','pointercancel','lostpointercapture'])joyEl.addEventListener(t,()=>{joy.active=false;joy.x=joy.y=0;knob.style.transform=''});

/* =========================================================== boot */
{let g=0;while(g+1<MCOUNT&&unlocked(...fromG(g+1)))g++;[selLevel,selMission]=fromG(g)}showMenu();$('loading').classList.add('hidden');requestAnimationFrame(frame);
window.__sweep={keys,step(dt,n=1){for(let i=0;i<n;i++){if(state==='playing')update(dt);else if(state==='dying')updateDying(dt)}},get robot(){return robot},get state(){return state},LEVELS,startLevel,cleanFrac,get stains(){return stains},get hazards(){return hazards},get debris(){return debris},get walk(){return walk},get gw(){return gw},cellOf,dirt:()=>dirt,win,fail,goHome,get L(){return L},get timeLeft(){return timeLeft},set timeLeft(v){timeLeft=v},get timeLimit(){return timeLimit},get MIS(){return MIS},get rooms(){return rooms},get misRooms(){return misRooms},goalInfo,driveTo,boost,get score(){return score},get combo(){return combo},get autopath(){return autopath},MISSIONS,save};
})();
