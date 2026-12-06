import * as THREE from 'three';

const root = document.getElementById('viewport');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fb4c4);
scene.fog = new THREE.Fog(0x8fb4c4, 85, 230);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 8, 16);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.15));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdcecff, 0x52634e, 2.1));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.0);
sun.position.set(-35, 65, 30); sun.castShadow = false;
scene.add(sun);

const mat = (color, roughness=0.85, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
const grassMat = mat(0x537a55), roadMat = mat(0x30343b), lineMat = mat(0xe7e8df), curbRed = mat(0xd94c4c), curbWhite = mat(0xe9e6dc);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(500,500), grassMat); ground.rotation.x=-Math.PI/2; ground.position.y=-.12; ground.receiveShadow=true; scene.add(ground);

// Oval circuit, with a broad asphalt ribbon.
const rx=43, rz=27, roadWidth=13;
const curve = new THREE.EllipseCurve(0,0,rx,rz,0,Math.PI*2,false,0);
const pts=curve.getPoints(220).map(p=>new THREE.Vector3(p.x,0,p.y));
const trackShape = new THREE.Shape();
trackShape.absellipse(0,0,rx+roadWidth/2,rz+roadWidth/2,0,Math.PI*2,false,0);
const hole = new THREE.Path(); hole.absellipse(0,0,rx-roadWidth/2,rz-roadWidth/2,0,Math.PI*2,true,0); trackShape.holes.push(hole);
const road = new THREE.Mesh(new THREE.ShapeGeometry(trackShape,180),roadMat); road.rotation.x=-Math.PI/2; road.position.y=.015; road.receiveShadow=true; scene.add(road);

function ellipseLine(a,b,y,color,thick=0.22){
 const points=[]; for(let i=0;i<=260;i++){const t=i/260*Math.PI*2;points.push(new THREE.Vector3(Math.cos(t)*a,y,Math.sin(t)*b));}
 const geo=new THREE.BufferGeometry().setFromPoints(points);
 const mesh=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),260,thick,5,true),mat(color,.9));
 scene.add(mesh); return mesh;
}
ellipseLine(rx+roadWidth/2-.3,rz+roadWidth/2-.3,.12,0xe6e0cf,.18);
ellipseLine(rx-roadWidth/2+.3,rz-roadWidth/2+.3,.12,0xe6e0cf,.18);
ellipseLine(rx,rz,.055,0xd6d9d4,.055);

// Dashed centerline markers.
for(let i=0;i<90;i++){const t=i/90*Math.PI*2;const dash=new THREE.Mesh(new THREE.BoxGeometry(2.1,.035,.13),lineMat);dash.position.set(Math.cos(t)*rx,.09,Math.sin(t)*rz);dash.rotation.y=-t;scene.add(dash);}
// Start / finish stripe across the track.
for(let i=0;i<12;i++){const tile=new THREE.Mesh(new THREE.BoxGeometry(.9,.06,.9),mat(i%2?0x20232a:0xf5f5ed));tile.position.set(-rx+roadWidth/2-.2,.14,-(roadWidth/2)+i*.9);scene.add(tile);}

// Decorative low-poly trees and trackside lamps.
const trunkMat=mat(0x63472f), leafMat=mat(0x244d39);
for(let i=0;i<54;i++){const t=i/54*Math.PI*2;for(const side of [-1,1]){const x=Math.cos(t)*(rx+roadWidth/2+7+Math.random()*9),z=Math.sin(t)*(rz+roadWidth/2+7+Math.random()*9);const h=2.4+Math.random()*2.5;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.24,h,5),trunkMat);trunk.position.set(x,h/2,z);trunk.castShadow=true;scene.add(trunk);const crown=new THREE.Mesh(new THREE.ConeGeometry(1.35+Math.random()*.5,3.2,6),leafMat);crown.position.set(x,h+1,z);crown.castShadow=true;scene.add(crown);}}
const water=new THREE.Mesh(new THREE.PlaneGeometry(500,500),mat(0x5b9bab,.55));water.rotation.x=-Math.PI/2;water.position.set(0,-.18,-190);scene.add(water);

// Car builder: body, cabin, wheels and lights.
function makeCar(color, accent=0xffffff, spec={}){
 const group=new THREE.Group(); const bodyMat=mat(color,.35,.25), glass= new THREE.MeshStandardMaterial({color:0x172638,roughness:.2,metalness:.3});
 const body=new THREE.Mesh(new THREE.BoxGeometry(2.15,.62,4.15),bodyMat);body.position.y=.72;body.castShadow=true;group.add(body);
 const hood=new THREE.Mesh(new THREE.BoxGeometry(1.92,.18,1.25),bodyMat);hood.position.set(0,1.05,-1.18);group.add(hood);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.55,.72,1.85),glass);cabin.position.set(0,1.27,.25);cabin.castShadow=true;group.add(cabin);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(1.42,.12,1.55),bodyMat);roof.position.set(0,1.66,.28);group.add(roof);
 if(spec.wing){const wing=new THREE.Mesh(new THREE.BoxGeometry(2.25,.12,.38),mat(accent,.35,.25));wing.position.set(0,1.55,1.92);group.add(wing);for(const x of [-.72,.72]){const post=new THREE.Mesh(new THREE.BoxGeometry(.08,.34,.1),bodyMat);post.position.set(x,1.38,1.9);group.add(post);}}
 if(spec.formula){const nose=new THREE.Mesh(new THREE.BoxGeometry(.48,.22,2.2),bodyMat);nose.position.set(0,.72,-2.7);group.add(nose);const fin=new THREE.Mesh(new THREE.BoxGeometry(2.3,.1,.45),bodyMat);fin.position.set(0,.68,2.2);group.add(fin);}
 for(const x of [-1,1])for(const z of [-1.35,1.35]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.28,12),mat(0x101216,.95));wheel.rotation.z=Math.PI/2;wheel.position.set(x, .46,z);wheel.castShadow=true;group.add(wheel);}
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(.13,.025,2.7),mat(accent,.45,.1));stripe.position.set(0,1.08,.25);group.add(stripe);
 for(const x of [-.7,.7]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.08),mat(0xf8f0cf,.2));lamp.position.set(x,.84,-2.1);group.add(lamp);}
 return group;
}
const carCatalog=[
 {id:"apex",name:"APEX GT",type:"SUPERCAR",color:0xd6ff3f,accent:0x182015,top:360,accel:34,handling:3.3,brake:48,wing:true},
 {id:"vortex",name:"VORTEX X",type:"HYPERCAR",color:0xff315f,accent:0xffffff,top:425,accel:39,handling:2.9,brake:50,wing:true},
 {id:"gt3",name:"STORM GT3",type:"GT RACING",color:0x42a5ff,accent:0xffffff,top:315,accel:31,handling:3.8,brake:52,wing:true},
 {id:"formula",name:"FORMULA X",type:"FORMULA",color:0xffa23b,accent:0x202020,top:380,accel:42,handling:4.2,brake:58,formula:true},
 {id:"volt",name:"VOLT E-R",type:"ELECTRIC",color:0x9c7bff,accent:0xffffff,top:340,accel:45,handling:3.6,brake:49},
 {id:"drift",name:"SLIDE RX",type:"DRIFT",color:0xffffff,accent:0xff477e,top:295,accel:33,handling:4.5,brake:43,wing:true},
 {id:"rally",name:"DIRT HAWK",type:"RALLY",color:0x43c78b,accent:0x13261c,top:270,accel:30,handling:4.1,brake:46},
 {id:"proto",name:"LE MANS P1",type:"PROTOTYPE",color:0xe5e8ed,accent:0x303846,top:395,accel:37,handling:3.7,brake:55,wing:true}
];
let selectedCar=carCatalog[0];
let player=makeCar(selectedCar.color,selectedCar.accent,selectedCar);scene.add(player);
const bots=[makeCar(0xff477e,0xffffff),makeCar(0x42a5ff,0xffffff),makeCar(0xffa23b,0x252525)];bots.forEach(b=>scene.add(b));

const totalLaps=3, trackLength=2*Math.PI*Math.sqrt((rx*rx+rz*rz)/2);
const state={running:false,paused:false,finished:false,speed:0,lane:0,distance:0,lap:1,time:0,last:0,steer:0,gas:false,brake:false,hand:false};
const botState=bots.map((_,i)=>({distance:10+i*5,speed:27+i*2.5,offset:(i-1)*2.5}));
const ui=id=>document.getElementById(id);
function positionOnTrack(distance,offset=0){const t=distance/trackLength*Math.PI*2;const x=Math.cos(t)*(rx+offset),z=Math.sin(t)*(rz+offset);return {x,z,t};}
function placeCar(car,distance,offset=0){const p=positionOnTrack(distance,offset);car.position.set(p.x,0,p.z);car.rotation.y=-p.t;return p;}
placeCar(player,0);botState.forEach((b,i)=>placeCar(b.distance,b.offset));
function toast(s){const el=ui('toast');el.textContent=s;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1700);}
function start(){if(state.finished)reset();state.running=true;state.paused=false;ui('start-screen').classList.add('hidden');ui('pause-screen').classList.add('hidden');ui('status').textContent='RACE IN PROGRESS';state.last=performance.now();}
function pause(){if(!state.running||state.finished)return;state.paused=!state.paused;ui('pause-screen').classList.toggle('hidden',!state.paused);ui('status').textContent=state.paused?'PAUSED':'RACE IN PROGRESS';state.last=performance.now();}
function reset(){state.running=false;state.paused=false;state.finished=false;state.speed=0;state.lane=0;state.distance=0;state.lap=1;state.time=0;botState.forEach((b,i)=>{b.distance=10+i*5;b.speed=17+i*1.2;});placeCar(player,0);botState.forEach((b,i)=>placeCar(bots[i],b.distance,b.offset));ui('lap').innerHTML='1<span> / 3</span>';ui('position').innerHTML='1<span> / 4</span>';ui('timer').textContent='00:00.000';ui('speed').textContent='000';ui('gear').textContent='1';ui('finish-screen').classList.add('hidden');ui('pause-screen').classList.add('hidden');ui('start-screen').classList.remove('hidden');ui('status').textContent='READY TO RACE';}
function finish(){state.finished=true;state.running=false;ui('finish-screen').classList.remove('hidden');const rank=rankOfPlayer();ui('finish-title').textContent=rank===1?'YOU WIN!':'RACE COMPLETE';ui('finish-copy').textContent='Finished in '+formatTime(state.time)+' · Position '+rank+' of 4';ui('status').textContent='FINISHED';}
function rankOfPlayer(){return 1+botState.filter(b=>b.distance>state.distance).length;}
function formatTime(t){const m=Math.floor(t/60),s=Math.floor(t%60),ms=Math.floor((t%1)*1000);return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+'.'+String(ms).padStart(3,'0');}
function update(dt){
 if(state.running&&!state.paused&&!state.finished){
  state.time+=dt;
  const accel=state.gas?selectedCar.accel:0, braking=state.brake?selectedCar.brake:0;
  state.speed+=accel*dt;state.speed-=braking*dt;state.speed-= (state.gas?1.8:7.5)*dt;
  if(state.hand)state.speed-=24*dt;
  state.speed=THREE.MathUtils.clamp(state.speed,0,selectedCar.top/3.6);
  state.lane=THREE.MathUtils.clamp(state.lane+state.steer*dt*(state.hand?selectedCar.handling*1.8:selectedCar.handling),-4.5,4.5);
  // Keep player near the racing line; steering changes angular travel speed.
  state.distance+=(state.speed/3.6)*dt;
  const t=state.distance/trackLength*Math.PI*2;
  const p=positionOnTrack(state.distance,state.lane);
  player.position.set(p.x,0,p.z);player.rotation.y=-p.t-state.steer*.12;
  botState.forEach((b,i)=>{b.distance+=(b.speed*dt);if(b.distance>=trackLength*totalLaps)b.distance=trackLength*totalLaps;placeCar(bots[i],b.distance,b.offset);});
  const lapNow=Math.min(totalLaps,Math.floor(state.distance/trackLength)+1);
  if(lapNow!==state.lap){state.lap=lapNow;toast('LAP '+lapNow);}
  ui('lap').innerHTML=Math.min(state.lap,totalLaps)+'<span> / 3</span>';
  ui('position').innerHTML=rankOfPlayer()+'<span> / 4</span>';
  ui('timer').textContent=formatTime(state.time);
  ui('speed').textContent=String(Math.round(state.speed*3.6)).padStart(3,'0');
  ui('gear').textContent=state.speed<1?'N':String(Math.min(6,Math.floor(state.speed/10)+1));
  if(state.distance>=trackLength*totalLaps)finish();
 }
 // Smooth chase camera.
 const target=new THREE.Vector3(player.position.x,1.2,player.position.z);
 const forward=new THREE.Vector3(-Math.sin(player.rotation.y),0,-Math.cos(player.rotation.y));
 const desired=target.clone().add(forward.clone().multiplyScalar(-10)).add(new THREE.Vector3(0,6,0));
 camera.position.lerp(desired,.08);camera.lookAt(target.clone().add(forward.multiplyScalar(5)));
}
const keys={};
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='KeyP')pause();if(e.code==='KeyR')reset();});
addEventListener('keyup',e=>keys[e.code]=false);
function bindHold(id,key){const el=ui(id);const on=()=>{keys[key]=true;};const off=()=>{keys[key]=false;};el.addEventListener('pointerdown',e=>{e.preventDefault();on();});['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,off));}
bindHold('left-btn','ArrowLeft');bindHold('right-btn','ArrowRight');bindHold('gas-btn','ArrowUp');bindHold('brake-btn','ArrowDown');
function renderGarage(){
 const grid=ui('garage-grid');grid.innerHTML='';
 carCatalog.forEach(car=>{
  const card=document.createElement('button');card.className='car-option'+(car.id===selectedCar.id?' active':'');
  card.innerHTML='<div class="car-swatch" style="--car-color:#'+car.color.toString(16).padStart(6,'0')+'"></div><strong>'+car.name+'</strong><small>'+car.type+'</small><div class="car-stats"><span>TOP SPEED <b>'+car.top+'</b></span><span>ACCEL <b>'+car.accel+'</b></span><span>HANDLING <b>'+car.handling.toFixed(1)+'</b></span><span>BRAKES <b>'+car.brake+'</b></span></div>';
  card.onclick=()=>{selectedCar=car;renderGarage();ui('garage-selected').textContent=car.name+' · '+car.type;ui('selected-car-label').textContent='SELECTED: '+car.name;};
  grid.appendChild(card);
 });
 ui('garage-selected').textContent=selectedCar.name+' · '+selectedCar.type;
}
function openGarage(){renderGarage();ui('garage-screen').classList.remove('hidden');}
function closeGarage(){ui('garage-screen').classList.add('hidden');}
function applySelectedCar(){scene.remove(player);player=makeCar(selectedCar.color,selectedCar.accent,selectedCar);scene.add(player);placeCar(player,state.distance,state.lane);}
ui('garage-btn').onclick=openGarage;ui('close-garage').onclick=closeGarage;ui('confirm-car').onclick=()=>{applySelectedCar();closeGarage();toast(selectedCar.name+' SELECTED');};
ui('start-btn').onclick=()=>{applySelectedCar();start();};ui('resume-btn').onclick=pause;ui('pause-btn').onclick=pause;ui('restart-btn').onclick=reset;ui('again-btn').onclick=reset;
ui('sound-btn').onclick=()=>toast('Engine audio will be added in a later update.');
renderGarage();
let lastFrame=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-lastFrame)/1000,.04);lastFrame=now;state.gas=!!(keys.ArrowUp||keys.KeyW);state.brake=!!(keys.ArrowDown||keys.KeyS);state.steer=(keys.ArrowLeft||keys.KeyA?-1:0)+(keys.ArrowRight||keys.KeyD?1:0);state.hand=!!keys.Space;update(dt);renderer.render(scene,camera);}
requestAnimationFrame(frame);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.15));});
