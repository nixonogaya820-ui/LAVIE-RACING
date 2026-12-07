import * as THREE from 'three';

const root=document.querySelector('#viewport');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x8bc7d1);
scene.fog=new THREE.Fog(0x8bc7d1,38,145);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,260);
camera.position.set(0,6.2,12.5);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdaf6ff,0x35452b,2.1));
const sun=new THREE.DirectionalLight(0xffe2b4,2.7);
sun.position.set(-14,25,10);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);scene.add(sun);

const mat=(c,r=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const stone=mat(0x77786d),pathMat=mat(0x9b8970),edgeMat=mat(0x51483b),moss=mat(0x3e6941),leaf=mat(0x28613c),leaf2=mat(0x4a8247),wood=mat(0x654329),skin=mat(0x75452f),shirt=mat(0xf0eee6),red=mat(0xc72e3b),dark=mat(0x191b20),denim=mat(0x244c79),shoe=mat(0xd87532),gold=mat(0xffca35);
const water=new THREE.MeshStandardMaterial({color:0x1d9fbd,roughness:.2,metalness:.16,transparent:true,opacity:.92});
const world=new THREE.Group();scene.add(world);
function mesh(parent,geo,material,x=0,y=0,z=0){const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function box(parent,x,y,z,w,h,d,m){return mesh(parent,new THREE.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(parent,x,y,z,r1,r2,h,m,n=12){return mesh(parent,new THREE.CylinderGeometry(r1,r2,h,n),m,x,y,z)}
function ball(parent,x,y,z,r,m){return mesh(parent,new THREE.SphereGeometry(r,16,12),m,x,y,z)}

// A visible, continuous stone causeway: three playable lanes, raised borders and water below.
const ground=mesh(scene,new THREE.PlaneGeometry(260,300),mat(0x244c32),0,-1.25,-105);ground.rotation.x=-Math.PI/2;
const road=new THREE.Group();scene.add(road);
let roadSpawn=-276;const roadTiles=[];
function makeRoadTile(z){const g=new THREE.Group();g.position.z=z;box(g,0,-.12,0,7.3,.34,15.7,pathMat);for(let x of [-3.82,3.82])box(g,x,.02,0,.32,.48,15.7,edgeMat);for(let x of [-1.08,1.08])box(g,x,.055,0,.035,.025,15.3,mat(0xc9b99b));road.add(g);roadTiles.push(g)}
for(let i=0;i<18;i++)makeRoadTile(12-i*16);
const river=mesh(scene,new THREE.PlaneGeometry(220,300),water,0,-.95,-105);river.rotation.x=-Math.PI/2;
const worldObjects=[],lanes=[-2.15,0,2.15];
function tree(x,z){const g=new THREE.Group();g.position.set(x,0,z);cyl(g,0,1.15,0,.2,.27,2.3,wood);for(let i=0;i<4;i++){const c=mesh(g,new THREE.ConeGeometry(1.2-i*.16,2,8),i%2?leaf:leaf2,0,2+i*.62,0);c.castShadow=true}world.add(g);worldObjects.push(g)}
function ruin(z){const g=new THREE.Group();g.position.z=z;for(let x of [-4.5,4.5]){box(g,x,1.5,0,.6,3,.7,stone);box(g,x,3,0,.85,.35,.95,moss)}box(g,0,3.05,0,9.5,.55,1,stone);world.add(g);worldObjects.push(g)}
function bridge(z){const g=new THREE.Group();g.position.z=z;box(g,0,-.04,0,7.2,.38,22,wood);for(let x of [-3.5,3.5]){box(g,x,.6,0,.22,1.2,22,wood);for(let i=0;i<6;i++)cyl(g,x,.0,-9+i*3.5,.1,.1,1.1,wood)}world.add(g);worldObjects.push(g)}
function waterSection(z){const g=new THREE.Group();g.position.z=z;const w=mesh(g,new THREE.BoxGeometry(7.2,.08,26),water,0,-.18,0);for(let x of [-3.72,3.72])box(g,x,.12,0,.3,.42,26,stone);for(let i=0;i<7;i++){const p=mesh(g,new THREE.CylinderGeometry(.72,.82,.26,8),stone,i%2?1.0:-1.0,.08,-10+i*3.3);p.rotation.y=.2}world.add(g);worldObjects.push(g)}
function obstacle(l,z,type){const g=new THREE.Group();g.position.set(lanes[l],0,z);
 if(type==='log'){cyl(g,0,.55,0,.4,.4,2.5,wood).rotation.z=Math.PI/2}
 else if(type==='fire'){const flame=mesh(g,new THREE.ConeGeometry(.55,1.5,8),mat(0xff6a16),0,.75,0);ball(g,0,.15,0,.42,mat(0xffb52e))}
 else if(type==='gap'){box(g,0,-.4,0,2.05,.2,3.4,mat(0x102c35))}
 else if(type==='arch'){box(g,0,2.05,0,2.05,.28,.45,wood);for(let x of [-.86,.86])box(g,x,1,0,.2,2,.3,wood)}
 else{box(g,0,.72,0,1.85,1.44,.7,stone);box(g,0,1.48,0,2.05,.18,.85,red)}
 world.add(g);worldObjects.push(g);items.push({mesh:g,type,lane:l,hit:false});
}
function coinsLine(l,z){for(let i=0;i<6;i++){const c=mesh(world,new THREE.TorusGeometry(.27,.085,8,18),gold,lanes[l],1.25,z-i*1.5);c.rotation.y=Math.PI/2;items.push({mesh:c,type:'coin',hit:false})}}
function chunk(z){for(let side of [-1,1])for(let i=0;i<3;i++)tree(side*(6.5+Math.random()*4),z-i*10);
 if(Math.random()<.24)ruin(z-23);
 if(Math.random()<.22)bridge(z-34);
 if(Math.random()<.2)waterSection(z-45);
 const l=Math.floor(Math.random()*3),types=['log','fire','barrier','arch','gap'];
 obstacle(l,z-18,types[Math.floor(Math.random()*types.length)]);
 if(Math.random()<.8)coinsLine((l+1+Math.floor(Math.random()*2))%3,z-8);
}
const runner=new THREE.Group();scene.add(runner);runner.position.set(0,0,3.1);
const body=new THREE.Group();runner.add(body);
// Original human-shaped runner outfit: cap, red-sleeved white jersey, backpack, jeans and orange shoes.
const torso=mesh(body,new THREE.CapsuleGeometry(.34,.58,5,12),shirt,0,1.25,0);torso.scale.set(1,.95,.72);
box(body,-.37,1.25,0,.19,.62,.28,red);box(body,.37,1.25,0,.19,.62,.28,red);
box(body,0,1.25,.255,.26,.13,.025,red);
box(body,.46,1.35,-.2,.4,.72,.28,dark);
ball(body,0,2.02,0,.27,skin);
const cap=mesh(body,new THREE.SphereGeometry(.3,16,10,0,Math.PI*2,0,Math.PI/2),dark,0,2.18,0);box(body,0,2.15,.26,.43,.045,.24,dark);
const arms=[],legs=[];
for(const s of [-1,1]){
 const arm=new THREE.Group();arm.position.set(s*.43,1.55,0);body.add(arm);
 cyl(arm,s*.05,-.27,0,.115,.13,.55,skin);ball(arm,s*.08,-.57,0,.11,skin);arms.push(arm);
 const leg=new THREE.Group();leg.position.set(s*.17,.82,0);body.add(leg);
 cyl(leg,0,-.27,0,.14,.12,.58,denim);box(leg,0,-.58,.13,.27,.17,.42,shoe);legs.push(leg);
}
const chaser=new THREE.Group();scene.add(chaser);chaser.position.set(0,0,7.5);
cyl(chaser,0,1,0,.38,.42,1.4,mat(0x44352a));ball(chaser,0,1.9,0,.42,mat(0x30251f));
const items=[];let lane=1,speed=17,score=0,coins=0,elapsed=0,alive=false,paused=false,spawn=-18;
function clearWorld(){for(const o of [...world.children])world.remove(o);for(const o of [...road.children])road.remove(o);items.length=0;worldObjects.length=0}
function reset(){
 clearWorld();for(const tile of [...roadTiles])road.remove(tile);roadTiles.length=0;road.position.z=0;world.position.z=0;roadSpawn=-276;spawn=-18;
 // Rebuild the causeway on restart.
 for(let i=0;i<18;i++)makeRoadTile(12-i*16)
 for(let i=0;i<9;i++){chunk(spawn);spawn-=30}
 lane=1;runner.position.set(0,0,3.1);runner.userData.vy=0;runner.userData.slide=0;score=coins=elapsed=0;speed=17;alive=true;paused=false;$('pause').textContent='Ⅱ';ui();
}
const $=id=>document.getElementById(id);
function ui(){$('score').textContent=Math.floor(score).toLocaleString();$('coins').textContent=coins;$('best').textContent=localStorage.getItem('lavieRunBest')||0}
function finish(){alive=false;const best=Math.max(+localStorage.getItem('lavieRunBest')||0,Math.floor(score));localStorage.setItem('lavieRunBest',best);$('best').textContent=best;$('final-score').textContent=Math.floor(score);$('final-coins').textContent=coins;$('gameover').classList.remove('hidden')}
function act(a){if(!alive||paused)return;if(a==='left')lane=Math.max(0,lane-1);if(a==='right')lane=Math.min(2,lane+1);if(a==='jump'&&runner.position.y<.03)runner.userData.vy=8.2;if(a==='slide')runner.userData.slide=.78}
$('start').onclick=()=>{$('start-screen').classList.add('hidden');reset()};
$('again').onclick=()=>{$('gameover').classList.add('hidden');reset()};
$('pause').onclick=()=>{if(alive){paused=!paused;$('pause').textContent=paused?'▶':'Ⅱ'}};
for(const a of ['left','right','jump','slide'])$(a).onclick=()=>act(a);
addEventListener('keydown',e=>{if(['ArrowLeft','a','A'].includes(e.key))act('left');if(['ArrowRight','d','D'].includes(e.key))act('right');if(['ArrowUp','w','W',' '].includes(e.key)){e.preventDefault();act('jump')}if(['ArrowDown','s','S'].includes(e.key))act('slide');if(e.key==='Escape')$('pause').click()});
let sx=null,sy=null;renderer.domElement.addEventListener('touchstart',e=>{sx=e.changedTouches[0].clientX;sy=e.changedTouches[0].clientY},{passive:true});
renderer.domElement.addEventListener('touchend',e=>{if(sx===null)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>30)act(dx<0?'left':'right');else if(Math.abs(dy)>30)act(dy<0?'jump':'slide');sx=sy=null},{passive:true});
function update(dt){
 if(!alive||paused)return;
 elapsed+=dt;speed=Math.min(30,17+elapsed*.16);score+=speed*dt;
 runner.position.x+=(lanes[lane]-runner.position.x)*Math.min(1,dt*12);
 let vy=runner.userData.vy||0;if(vy||runner.position.y>0){runner.userData.vy=vy-19*dt;runner.position.y+=vy*dt;if(runner.position.y<0){runner.position.y=0;runner.userData.vy=0}}
 const sliding=(runner.userData.slide||0)>0;runner.userData.slide=Math.max(0,(runner.userData.slide||0)-dt);body.scale.y=sliding?.68:1;body.position.y=sliding?-.3:0;
 const t=elapsed*11;legs.forEach((l,i)=>l.rotation.x=Math.sin(t+i*Math.PI)*.82);arms.forEach((a,i)=>a.rotation.x=Math.sin(t+i*Math.PI+Math.PI)*.65);
 world.position.z+=speed*dt;road.position.z+=speed*dt;
 while(roadSpawn+road.position.z>-260){makeRoadTile(roadSpawn);roadSpawn-=16}
 for(let i=roadTiles.length-1;i>=0;i--){if(roadTiles[i].position.z+road.position.z>24){road.remove(roadTiles[i]);roadTiles.splice(i,1)}}
 for(const o of items){const z=o.mesh.position.z+world.position.z;if(z>1.7&&!o.hit&&Math.abs(o.mesh.position.x-runner.position.x)<1.05){if(o.type==='coin'){o.hit=true;coins++;world.remove(o.mesh)}else if(z<3.8){const jumpSafe=runner.position.y>.82&&['log','fire','gap'].includes(o.type),slideSafe=sliding&&o.type==='arch';if(!jumpSafe&&!slideSafe){o.hit=true;finish();break}}}}
 for(let i=items.length-1;i>=0;i--)if(items[i].hit||items[i].mesh.position.z+world.position.z>14){world.remove(items[i].mesh);items.splice(i,1)}
 for(let i=worldObjects.length-1;i>=0;i--)if(worldObjects[i].position.z+world.position.z>18){world.remove(worldObjects[i]);worldObjects.splice(i,1)}
 if(spawn+world.position.z>-165){chunk(spawn);spawn-=30}
 camera.position.x+=(runner.position.x*.25-camera.position.x)*dt*2;camera.lookAt(runner.position.x*.2,1.1,-7);
 chaser.position.x=runner.position.x*.3;chaser.position.z=7.4+Math.sin(t)*.12;
 $('score').textContent=Math.floor(score).toLocaleString();$('coins').textContent=coins;
}
let last=performance.now();function loop(now){requestAnimationFrame(loop);const dt=Math.min(.04,(now-last)/1000);last=now;update(dt);renderer.render(scene,camera)}requestAnimationFrame(loop);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
