import * as THREE from 'three';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.149.0/examples/jsm/loaders/GLTFLoader.js';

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
// Fine-grain procedural asphalt: generated locally, no external texture download required.
function makeAsphaltTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d');const image=ctx.createImageData(512,512);
 let seed=93471;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<image.data.length;i+=4){const n=rand(),v= n<.08?45+rand()*15: n>.94?100+rand()*20:66+rand()*25;image.data[i]=v;image.data[i+1]=v+1;image.data[i+2]=v+3;image.data[i+3]=255;}
 ctx.putImageData(image,0,0);
 const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(8,80);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex;
}
const asphaltTexture=makeAsphaltTexture();
const trackGroup=new THREE.Group();scene.add(trackGroup);
const trackLevels=[
{id:1,name:"COASTLINE CIRCUIT",road:"Coastal highway",rx:43,rz:27,width:17,ground:0x537a55,roadColor:0x30343b,sky:0x8fb4c4,ai:26,grip:1,laps:3,desc:"Wide ocean-side highway"},
{id:2,name:"DOWNTOWN RUSH",road:"City streets",rx:38,rz:24,width:17,ground:0x555b63,roadColor:0x252a32,sky:0x77869a,ai:30,grip:.96,laps:3,desc:"Tight urban racing"},
{id:3,name:"RED DUNE RUN",road:"Desert route",rx:48,rz:22,width:14,ground:0xb88b52,roadColor:0x51443a,sky:0xe2b77d,ai:34,grip:.91,laps:3,desc:"Loose desert surface"},
{id:4,name:"PINE SHADOW",road:"Forest road",rx:35,rz:31,width:12,ground:0x294b38,roadColor:0x303b35,sky:0x819b8d,ai:37,grip:.9,laps:3,desc:"Narrow forest bends"},
{id:5,name:"ALPINE PASS",road:"Mountain pass",rx:52,rz:19,width:12,ground:0x737d83,roadColor:0x353b42,sky:0x9bb6c9,ai:40,grip:.88,laps:4,desc:"Long mountain curves"},
{id:6,name:"NEON NIGHT",road:"Night city",rx:32,rz:28,width:17,ground:0x202a3c,roadColor:0x171c2a,sky:0x252d50,ai:44,grip:.94,laps:4,desc:"Neon-lit night circuit"},
{id:7,name:"CANYON EDGE",road:"Canyon road",rx:46,rz:25,width:11,ground:0x9a6247,roadColor:0x3e3432,sky:0xc58b68,ai:48,grip:.86,laps:4,desc:"Narrow canyon racing"},
{id:8,name:"JUNGLE SPRINT",road:"Jungle route",rx:34,rz:34,width:11,ground:0x315c35,roadColor:0x293b32,sky:0x71978a,ai:52,grip:.84,laps:4,desc:"Technical jungle course"},
{id:9,name:"FROSTLINE GP",road:"Snow road",rx:50,rz:23,width:14,ground:0xc5d0d7,roadColor:0x59616c,sky:0xb7d0e0,ai:56,grip:.8,laps:4,desc:"Slippery frozen track"},
{id:10,name:"STORM HARBOR",road:"Harbor route",rx:42,rz:30,width:11,ground:0x46565b,roadColor:0x252d35,sky:0x657b89,ai:61,grip:.78,laps:5,desc:"Wet narrow harbor roads"},
{id:11,name:"VOLCANO RING",road:"Volcanic road",rx:54,rz:20,width:11,ground:0x4b3935,roadColor:0x292729,sky:0x9c6554,ai:67,grip:.76,laps:5,desc:"Demanding high-speed bends"},
{id:12,name:"LEGENDS GP",road:"Championship circuit",rx:45,rz:33,width:10,ground:0x3d5147,roadColor:0x20262d,sky:0x7d91a4,ai:74,grip:.73,laps:5,desc:"The ultimate racing challenge"}
];
let currentLevel=trackLevels[0],roadWidth=13,trackLength=1,trackCurve=null;
function unlockedLevel(){const saved=Number(localStorage.getItem('lavieUnlockedLevel')||1);return Number.isFinite(saved)?Math.max(1,Math.min(12,Math.floor(saved))):1;}
function buildTrack(level){
 currentLevel=level;roadWidth=level.width;
 while(trackGroup.children.length){
  const o=trackGroup.children[0];trackGroup.remove(o);
  if(o.geometry)o.geometry.dispose();
  if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else if(o.material)o.material.dispose();
 }
 scene.background=new THREE.Color(level.sky);scene.fog=new THREE.Fog(level.sky,95,260);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(650,650),mat(level.ground));ground.rotation.x=-Math.PI/2;ground.position.y=-.2;trackGroup.add(ground);
 // A proper winding circuit, with straights, tight corners and sweeping bends.
 const templates=[
  // Coastal expressway: long fast straights with broad sweeping bends.
  [[-70,-22],[-52,-34],[-28,-36],[4,-35],[38,-32],[66,-20],[72,2],[54,22],[28,30],[-8,31],[-42,26],[-68,8]],
  // Downtown street circuit: tighter right-angle style city blocks.
  [[-62,-30],[-25,-30],[8,-30],[40,-30],[52,-12],[52,18],[24,28],[-8,28],[-42,28],[-58,10],[-58,-10],[-35,-18]],
  // Desert canyon: flowing bends between rock walls.
  [[-66,-8],[-52,-31],[-26,-38],[0,-24],[28,-36],[60,-22],[68,4],[42,18],[50,38],[18,42],[-14,28],[-54,24]],
  // Forest switchbacks: tighter alternating corners.
  [[-52,-32],[-25,-40],[0,-24],[26,-38],[48,-18],[34,2],[56,24],[24,38],[-4,22],[-30,40],[-55,18],[-60,-8]],
  // Alpine pass: long mountain sweep and a sequence of climbing bends.
  [[-70,-20],[-45,-38],[-15,-40],[16,-32],[44,-18],[62,4],[42,22],[12,18],[-10,2],[-36,8],[-60,28],[-72,8]],
  // Night city: broad boulevard with a technical central section.
  [[-60,-26],[-25,-26],[12,-26],[48,-26],[60,-4],[42,14],[12,14],[-18,14],[-48,14],[-60,0],[-38,-8],[-10,-8]],
  // Snow circuit: sweeping fast corners with one narrow technical section.
  [[-70,-12],[-45,-34],[-12,-38],[22,-30],[54,-18],[66,8],[42,30],[10,34],[-20,22],[-48,32],[-68,12],[-58,-8]],
  // Harbor route: wide S-bends and a long waterfront straight.
  [[-66,-28],[-36,-34],[-4,-26],[24,-12],[54,-18],[68,4],[42,26],[10,32],[-22,24],[-54,18],[-68,-2],[-42,-12]],
  // Championship GP: flowing race circuit with multiple overtaking zones.
  [[-64,-22],[-42,-40],[-8,-38],[24,-30],[52,-16],[62,8],[38,30],[4,36],[-30,28],[-58,12],[-64,-8],[-32,-16]]
 ];
 const template=templates[(level.id-1)%templates.length];
 const sx=level.id===5||level.id===11?1.12:level.id===8?.9:1;
 const sz=level.id===4||level.id===8?1.12:level.id===6?.92:1;
 const pts=template.map(([x,z],i)=>new THREE.Vector3(x*sx+(i%3===0?level.id%3:0),0,z*sz));
 trackCurve=new THREE.CatmullRomCurve3(pts,true,"catmullrom",.42);
 trackLength=trackCurve.getLength();
 const segments=240,half=roadWidth/2;
 const positions=[],uvs=[],indices=[];
 for(let i=0;i<=segments;i++){
  const u=i/segments,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u);
  const n=new THREE.Vector3(-t.z,0,t.x).normalize();
  positions.push(p.x+n.x*half,.085,p.z+n.z*half,p.x-n.x*half,.085,p.z-n.z*half);uvs.push(0,i/segments,1,i/segments);
  if(i<segments){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
 }
 const roadGeo=new THREE.BufferGeometry();roadGeo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));roadGeo.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));roadGeo.setIndex(indices);roadGeo.computeVertexNormals();
 const roadMaterial=new THREE.MeshStandardMaterial({color:0xffffff,map:asphaltTexture,bumpMap:asphaltTexture,bumpScale:.055,roughness:.96,metalness:0,side:THREE.DoubleSide});
 const road=new THREE.Mesh(roadGeo,roadMaterial);road.rotation.x=0;road.receiveShadow=true;trackGroup.add(road);
 const lineMat=mat(0xf0eee2,.7),edgeMat=mat(0xfff6d5,.7);
 function ribbon(offset,width,y,material){
  const v=[],idx=[];
  for(let i=0;i<=segments;i++){const u=i/segments,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize(),a=offset-width/2,b=offset+width/2;v.push(p.x+n.x*a,y,p.z+n.z*a,p.x+n.x*b,y,p.z+n.z*b);if(i<segments){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3);}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();const ribbonMat=material.clone();ribbonMat.side=THREE.DoubleSide;trackGroup.add(new THREE.Mesh(g,ribbonMat));
 }
 ribbon(-half+.28,.34,.145,edgeMat);ribbon(half-.28,.34,.145,edgeMat);
 // Modern multi-lane road markings, including a dashed centre line.
 for(const laneOffset of [-roadWidth/6,0,roadWidth/6]){
  if(laneOffset===0)continue;
  for(let i=0;i<segments;i+=7){const u=(i+1)/segments,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();const dash=new THREE.Mesh(new THREE.BoxGeometry(.12,.025,1.65),lineMat);dash.position.set(p.x+n.x*laneOffset,.17,p.z+n.z*laneOffset);dash.rotation.y=Math.atan2(t.x,t.z);trackGroup.add(dash);}
 }
 // Broken white centre line for clear lane guidance.
 for(let i=0;i<segments;i+=6){
  const u=(i+1)/segments,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
  const g=new THREE.BoxGeometry(.16,.035,2.2),dash=new THREE.Mesh(g,lineMat);
  dash.position.set(p.x,.17,p.z);dash.rotation.y=Math.atan2(t.x,t.z);trackGroup.add(dash);
 }
 // Start/finish stripe across the full road.
 const startP=trackCurve.getPointAt(0),startT=trackCurve.getTangentAt(0),startN=new THREE.Vector3(-startT.z,0,startT.x).normalize();
 for(let i=0;i<12;i++){const tile=new THREE.Mesh(new THREE.BoxGeometry(roadWidth/12,.045,1.1),mat(i%2?0x17191e:0xf5f5f1));tile.position.set(startP.x+startN.x*(-half+(i+.5)*roadWidth/12),.19,startP.z+startN.z*(-half+(i+.5)*roadWidth/12));tile.rotation.y=Math.atan2(startT.x,startT.z);trackGroup.add(tile);}
 // Red and white racing kerbs on both road edges.
 const curbRed=mat(0xd92335,.72),curbWhite=mat(0xf4f4f1,.72);
 for(let i=0;i<segments;i+=2){
  const u=(i+.5)/segments,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
  for(const side of [-1,1]){
   const curb=new THREE.Mesh(new THREE.BoxGeometry(.72,.12,1.35),Math.floor(i/2)%2?curbRed:curbWhite);
   curb.position.set(p.x+n.x*(half-.12)*side,.18,p.z+n.z*(half-.12)*side);
   curb.rotation.y=Math.atan2(t.x,t.z);trackGroup.add(curb);
  }
 }
 // Safety barriers following the bends.
 const barrierMat=mat(level.id===6?0x7768d8:0xd6d9df,.55,.35);
 for(let i=0;i<segments;i+=2){const u=i/segments,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
  for(const side of [-1,1]){const x=p.x+n.x*(half+1.25)*side,z=p.z+n.z*(half+1.25)*side;
   const rail=new THREE.Mesh(new THREE.BoxGeometry(.42,.72,3.15),barrierMat);rail.position.set(x,.72,z);rail.rotation.y=Math.atan2(t.x,t.z);trackGroup.add(rail);
  }
 }
 // Wider modern highway shoulders with a darker asphalt safety strip.
 const shoulderMat=mat(0x20262d,.94),shoulderEdge=mat(0xe7e9e7,.75);
 ribbon(-half-1.15,2.25,.045,shoulderMat);ribbon(half+1.15,2.25,.045,shoulderMat);
 ribbon(-half-2.32,.16,.075,shoulderEdge);ribbon(half+2.32,.16,.075,shoulderEdge);
 // Reflective road studs along the shoulder improve night-time route readability.
 const studMat=new THREE.MeshStandardMaterial({color:0xe8f3ff,emissive:0x536a83,emissiveIntensity:.45,roughness:.25,metalness:.25});
 for(let i=0;i<segments;i+=5){const u=(i+.5)/segments,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
  for(const side of [-1,1]){const stud=new THREE.Mesh(new THREE.BoxGeometry(.13,.045,.22),studMat);stud.position.set(p.x+n.x*(half+1.85)*side,.105,p.z+n.z*(half+1.85)*side);stud.rotation.y=Math.atan2(t.x,t.z);trackGroup.add(stud);}
 }
 // Continuous crash rails and guardrail posts close the gaps between barrier sections.
 const railMetal=mat(0xb8c2ce,.38,.72),postMetal=mat(0x687583,.58,.55);
 for(let i=0;i<segments;i+=2){
  const u=i/segments,p=trackCurve.getPointAt(u),q=trackCurve.getPointAt((i+2)/segments),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
  for(const side of [-1,1]){
   const a=new THREE.Vector3(p.x+n.x*(half+1.25)*side,1.02,p.z+n.z*(half+1.25)*side);
   const b=new THREE.Vector3(q.x+n.x*(half+1.25)*side,1.02,q.z+n.z*(half+1.25)*side);
   const mid=a.clone().add(b).multiplyScalar(.5),delta=b.clone().sub(a);
   const beam=new THREE.Mesh(new THREE.BoxGeometry(.18,.2,delta.length()+.18),railMetal);
   beam.position.copy(mid);beam.rotation.y=Math.atan2(delta.x,delta.z);trackGroup.add(beam);
   if(i%6===0){const post=new THREE.Mesh(new THREE.BoxGeometry(.16,.95,.16),postMetal);post.position.set(a.x,.52,a.z);trackGroup.add(post);}
  }
 }
 // Modern over-road gantries on urban and coastal highways.
 if([1,2,6,10,12].includes(level.id)){
  const gantryMat=mat(0x343d49,.42,.65),signMat=mat(0x10283b,.45,.2);
  for(const u of [.19,.53,.82]){
   const p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize(),gate=new THREE.Group();
   for(const side of [-1,1]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.32,7.2,.32),gantryMat);leg.position.set(n.x*(half+2.8)*side,3.6,n.z*(half+2.8)*side);gate.add(leg);}
   const beam=new THREE.Mesh(new THREE.BoxGeometry(roadWidth+6,.34,.34),gantryMat);beam.position.y=7.05;gate.add(beam);
   const sign=new THREE.Mesh(new THREE.BoxGeometry(roadWidth*.42,1.05,.16),signMat);sign.position.set(-roadWidth*.23,6.25,0);gate.add(sign);
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d');c.fillStyle='#0d3047';c.fillRect(0,0,512,128);c.fillStyle='#f5f8fc';c.font='bold 43px Arial';c.fillText(level.id===2||level.id===6?'CITY RACEWAY':'LAVIE MOTORWAY',20,55);c.font='bold 26px Arial';c.fillStyle='#d6ff3f';c.fillText('TRACK '+String(level.id).padStart(2,'0')+'  →',22,98);
   const tex=new THREE.CanvasTexture(canvas);const face=new THREE.Mesh(new THREE.PlaneGeometry(roadWidth*.42,1.05),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));face.position.set(-roadWidth*.23,6.25,.095);gate.add(face);
   gate.position.set(p.x,0,p.z);gate.rotation.y=Math.atan2(t.x,t.z);trackGroup.add(gate);
  }
 }
 // Tunnel portals and repeating roof lights for mountain, snow and night routes.
 if([5,6,9,10].includes(level.id)){
  const portalMat=mat(0x4b5664,.72,.25),innerMat=mat(0x171d27,.92);
  [.28,.72].forEach((u,portalIndex)=>{const p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize(),portal=new THREE.Group();
   for(const side of [-1,1]){const wall=new THREE.Mesh(new THREE.BoxGeometry(.8,7.8,.9),portalMat);wall.position.set(n.x*(half+.15)*side,3.9,n.z*(half+.15)*side);portal.add(wall);}
   const roof=new THREE.Mesh(new THREE.BoxGeometry(roadWidth+1.1,.85,1.15),portalMat);roof.position.y=7.45;portal.add(roof);
   const dark=new THREE.Mesh(new THREE.BoxGeometry(roadWidth-.1,6.9,.16),innerMat);dark.position.set(0,3.45,-.35);portal.add(dark);
   for(let k=0;k<5;k++){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.22,.08,.35),new THREE.MeshBasicMaterial({color:level.id===6?0x5fdfff:0xffedc4}));lamp.position.set(-roadWidth*.35+k*roadWidth*.175,6.95,.15);portal.add(lamp);}
   portal.position.set(p.x,0,p.z);portal.rotation.y=Math.atan2(t.x,t.z);trackGroup.add(portal);
  });
 }
 // Modern urban infrastructure: raised sidewalks, kerbs, pedestrian crossings and road signs.
 if([1,2,6,10,12].includes(level.id)){
  const sidewalkMat=mat(level.id===6?0x34394e:0x9299a2,.88,.04);
  const sidewalkEdgeMat=mat(0xd6d9dc,.8,.05);
  ribbon(-half-4.05,2.8,.095,sidewalkMat);
  ribbon(half+4.05,2.8,.095,sidewalkMat);
  ribbon(-half-2.62,.18,.16,sidewalkEdgeMat);
  ribbon(half+2.62,.18,.16,sidewalkEdgeMat);
  // Kerb ramps and zebra crossings on the downtown street circuit.
  if(level.id===2||level.id===6){
   const crosswalkMat=mat(0xf4f5f3,.72);
   for(const u of [.13,.39,.66,.88]){
    const p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
    for(let stripe=0;stripe<9;stripe++){
     const across=-half+1.1+stripe*((roadWidth-2.2)/8);
     const mark=new THREE.Mesh(new THREE.BoxGeometry(.72,.035,1.75),crosswalkMat);
     mark.position.set(p.x+n.x*across,.18,p.z+n.z*across);
     mark.rotation.y=Math.atan2(t.x,t.z);
     trackGroup.add(mark);
    }
   }
  }
  // Direction boards and speed-limit signs positioned beyond the safety shoulder.
  const signPostMat=mat(0x66717c,.55,.45);
  for(const u of [.08,.31,.57,.79]){
   const p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
   const side=u<.5?1:-1;
   const signGroup=new THREE.Group();
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,2.8,7),signPostMat);post.position.y=1.4;signGroup.add(post);
   const board=new THREE.Mesh(new THREE.BoxGeometry(2.15,1.05,.14),mat(level.id===6?0x252b4c:0x123b50,.48,.18));board.position.y=2.55;signGroup.add(board);
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#123b50';ctx.fillRect(0,0,512,256);
   ctx.strokeStyle='#f5f7f9';ctx.lineWidth=12;ctx.strokeRect(8,8,496,240);
   ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.font='bold 76px Arial';
   ctx.fillText(level.id===2||level.id===6?'CITY': 'MOTORWAY',256,104);
   ctx.font='bold 58px Arial';ctx.fillStyle='#d6ff3f';ctx.fillText(u<.5?'EXIT  →':'←  RACE',256,190);
   const face=new THREE.Mesh(new THREE.PlaneGeometry(2.05,1.0),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),side:THREE.DoubleSide}));
   face.position.set(0,2.55,.085);signGroup.add(face);
   signGroup.position.set(p.x+n.x*(half+8.2)*side,0,p.z+n.z*(half+8.2)*side);
   signGroup.rotation.y=Math.atan2(t.x,t.z);trackGroup.add(signGroup);
  }
 }
 // High-visibility modern expressway structures, including a real elevated flyover.
 if([1,2,6,10,12].includes(level.id)){
  const concrete=mat(0x929ba5,.82,.12),deckMat=mat(0x353c46,.92),railMat=mat(0xd5dce2,.48,.62);
  const u=.47,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
  const flyover=new THREE.Group();
  const deck=new THREE.Mesh(new THREE.BoxGeometry(roadWidth+19,.8,9.5),concrete);deck.position.set(0,7.4,0);flyover.add(deck);
  const topRoad=new THREE.Mesh(new THREE.BoxGeometry(roadWidth+17,.16,8.1),deckMat);topRoad.position.set(0,7.9,0);flyover.add(topRoad);
  for(const side of [-1,1]){
   const parapet=new THREE.Mesh(new THREE.BoxGeometry(.38,1.15,9.5),railMat);parapet.position.set(side*(roadWidth/2+8.7),8.35,0);flyover.add(parapet);
   for(const x of [-roadWidth/2-5,roadWidth/2+5]){
    const pier=new THREE.Mesh(new THREE.BoxGeometry(1.05,7.1,1.15),concrete);pier.position.set(x,3.55,0);flyover.add(pier);
   }
  }
  const flySign=new THREE.Mesh(new THREE.BoxGeometry(5.2,1.5,.18),mat(0x103d55,.5,.18));flySign.position.set(0,8.9,0);flyover.add(flySign);
  const signCanvas=document.createElement('canvas');signCanvas.width=640;signCanvas.height=180;
  const sc=signCanvas.getContext('2d');sc.fillStyle='#103d55';sc.fillRect(0,0,640,180);sc.strokeStyle='#f4f7fa';sc.lineWidth=9;sc.strokeRect(6,6,628,168);sc.fillStyle='#fff';sc.font='bold 62px Arial';sc.textAlign='center';sc.fillText('LAVIE EXPRESSWAY',320,78);sc.fillStyle='#d6ff3f';sc.font='bold 42px Arial';sc.fillText('CITY  •  EXIT  →',320,140);
  const signFace=new THREE.Mesh(new THREE.PlaneGeometry(5.05,1.42),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(signCanvas),side:THREE.DoubleSide}));signFace.position.set(0,8.9,.12);flyover.add(signFace);
  flyover.position.set(p.x,0,p.z);flyover.rotation.y=Math.atan2(t.x,t.z);trackGroup.add(flyover);
 }
 // Modern LED streetlights on city and harbour routes.
 if(level.id===2||level.id===6||level.id===10){
  const poleMat=mat(0x303b4b,.55,.55),lampMat=new THREE.MeshBasicMaterial({color:level.id===6?0x8d9bff:0xfff2ce});
  for(let i=0;i<30;i+=2){const u=i/30,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();for(const side of [-1,1]){const x=p.x+n.x*(half+3.5)*side,z=p.z+n.z*(half+3.5)*side;const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,7,7),poleMat);pole.position.set(x,3.5,z);trackGroup.add(pole);const arm=new THREE.Mesh(new THREE.BoxGeometry(1.2,.1,.16),poleMat);arm.position.set(x-n.x*.55*side,6.85,z-n.z*.55*side);trackGroup.add(arm);const lamp=new THREE.Mesh(new THREE.BoxGeometry(.55,.12,.35),lampMat);lamp.position.set(x-n.x*1.05*side,6.8,z-n.z*1.05*side);trackGroup.add(lamp);}}
 }
 // Themed roadside world: trees, city blocks, rocks and distant mountain silhouettes.
 const treeMat=mat(level.id===9?0xdce8ef:level.id===3||level.id===7||level.id===11?0x806044:0x245338);
 const trunkMat=mat(0x65482f),buildingMat=mat(level.id===6?0x313653:0x697481);
 for(let i=0;i<64;i++){
  const u=(i/64+.013)%1,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
  for(const side of [-1,1]){
   const dist=half+7+(i%4)*2.8,x=p.x+n.x*dist*side,z=p.z+n.z*dist*side;
   if(level.id===2||level.id===6||level.id===10){
    const h=8+(i*7%17),b=new THREE.Mesh(new THREE.BoxGeometry(5+(i%3),h,5+(i%4)),buildingMat);b.position.set(x,h/2-.1,z);trackGroup.add(b);
    if(level.id===6){const glow=new THREE.Mesh(new THREE.BoxGeometry(3,.16,.12),mat(i%2?0x32e6ff:0xff3d9a,.35,.25));glow.position.set(x,h*.65,z+2.56);trackGroup.add(glow);}
   }else{
    const h=2.8+(i%5)*.55,tr=new THREE.Mesh(new THREE.CylinderGeometry(.18,.28,h,5),trunkMat);tr.position.set(x,h/2,z);trackGroup.add(tr);
    const crown=new THREE.Mesh(new THREE.ConeGeometry(level.id===3||level.id===7?1.8:2.25,4.2,6),treeMat);crown.position.set(x,h+1.7,z);trackGroup.add(crown);
   }
  }
 }
 // Modern challenge props: reflective crash drums and low road blocks.
 const obstacleMat=mat(0xff6a18,.5,.1),obstacleStripe=mat(0xf5f5f2,.42);
 const obstacleCount=level.id<5?10:16;
 for(let i=0;i<obstacleCount;i++){
  const u=(.075+i/obstacleCount*.84)%1,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
  const side=(i%2===0?-1:1),offset=side*(1.4+(i%3)*.85);
  const drum=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.48,.58,1.05,10),obstacleMat);body.position.y=.55;drum.add(body);
  for(let band=0;band<2;band++){const stripe=new THREE.Mesh(new THREE.CylinderGeometry(.5-band*.04,.56-band*.04,.13,10),obstacleStripe);stripe.position.y=.38+band*.38;drum.add(stripe);}
  drum.position.set(p.x+n.x*offset,.04,p.z+n.z*offset);drum.rotation.y=Math.atan2(t.x,t.z);drum.userData.trackDistance=u*trackLength;drum.userData.trackOffset=offset;drum.userData.isChallengeObstacle=true;trackGroup.add(drum);
 }
 // Eight checkpoint gantries for the time-attack challenge.
 const gateMat=mat(0x252e3c,.48,.5),gateGlow=new THREE.MeshBasicMaterial({color:0xd6ff3f});
 for(let i=0;i<8;i++){
  const u=(i+.08)/8,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize(),gate=new THREE.Group();
  for(const side of [-1,1]){const post=new THREE.Mesh(new THREE.BoxGeometry(.32,5.2,.32),gateMat);post.position.set(n.x*(half-.45)*side,2.6,n.z*(half-.45)*side);gate.add(post);}
  const beam=new THREE.Mesh(new THREE.BoxGeometry(roadWidth-.5,.34,.4),gateMat);beam.position.y=5.1;gate.add(beam);
  const strip=new THREE.Mesh(new THREE.BoxGeometry(roadWidth-.7,.09,.44),gateGlow);strip.position.y=4.86;gate.add(strip);
  gate.position.set(p.x,.05,p.z);gate.rotation.y=Math.atan2(t.x,t.z);gate.userData.isCheckpointGate=true;gate.userData.checkpointIndex=i;gate.userData.trackDistance=u*trackLength;trackGroup.add(gate);
 }
 // Distant hills give the road a visible horizon without heavy geometry.
 const hillMat=mat(level.id===9?0xd5e0e8:level.id===3||level.id===7||level.id===11?0x8b654b:0x49634f);
 for(let i=0;i<22;i++){const a=i/22*Math.PI*2,r=105+(i%4)*12,h=15+(i%5)*7;const hill=new THREE.Mesh(new THREE.ConeGeometry(12+(i%3)*5,h,7),hillMat);hill.position.set(Math.cos(a)*r,h/2-1,Math.sin(a)*r);trackGroup.add(hill);}
 if(level.id===1||level.id===10){const seaMat=new THREE.MeshStandardMaterial({color:0x176b91,roughness:.32,metalness:.12});const sea=new THREE.Mesh(new THREE.PlaneGeometry(900,900),seaMat);sea.rotation.x=-Math.PI/2;sea.position.set(0,-.34,0);trackGroup.add(sea);const coast=new THREE.Mesh(new THREE.PlaneGeometry(650,650),mat(level.id===1?0xc9b783:0x59656a));coast.rotation.x=-Math.PI/2;coast.position.y=-.18;trackGroup.add(coast);}
 // Distinct large-scale scenery: layered skyline, dunes, cliffs, forests and alpine peaks.
 const rockMats=[mat(0x776b5b),mat(0x98836b),mat(0x5d554e)];
 if([2,6].includes(level.id)){
  const towerMats=[mat(0x293b50,.42,.35),mat(0x52677b,.4,.25),mat(0x38465c,.45,.3)];
  for(let ring=0;ring<3;ring++)for(let i=0;i<22;i++){
   const a=i/22*Math.PI*2+ring*.12,r=95+ring*27+(i%4)*5,h=18+(i*13%42);
   const w=7+(i%3)*2,d=7+(i%4)*1.5;
   const tower=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),towerMats[(i+ring)%3]);tower.position.set(Math.cos(a)*r,h/2-0.2,Math.sin(a)*r);tower.rotation.y=-a*.35;trackGroup.add(tower);
   if(level.id===6||i%3===0){const windowMat=new THREE.MeshBasicMaterial({color:(i+ring)%2?0x43dfff:0xffc65c});for(let floor=2;floor<h-2;floor+=4){const win=new THREE.Mesh(new THREE.BoxGeometry(w*.62,.65,.06),windowMat);win.position.set(tower.position.x,floor,tower.position.z+d/2+.04);trackGroup.add(win);}}
  }
  // Elevated city skyline landmark
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(13,.42,8,36),mat(0x9ba8b8,.4,.65));wheel.position.set(0,18,-112);trackGroup.add(wheel);
  for(let i=0;i<12;i++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.18,26,.18),mat(0x77899c,.45,.6));spoke.position.copy(wheel.position);spoke.rotation.z=i*Math.PI/12;trackGroup.add(spoke);}
 }else if([3,7,11].includes(level.id)){
  // Layered desert dunes and rugged canyon walls
  for(let i=0;i<34;i++){const a=i*2.399,r=72+(i%7)*15;const dune=new THREE.Mesh(new THREE.SphereGeometry(1,9,6),rockMats[i%3]);dune.position.set(Math.cos(a)*r,-.8,Math.sin(a)*r);dune.scale.set(15+(i%4)*5,3+(i%3)*2,10+(i%5)*3);trackGroup.add(dune);}
  for(let side=-1;side<=1;side+=2)for(let i=0;i<15;i++){const u=i/15,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize(),h=10+(i*7%19);const cliff=new THREE.Mesh(new THREE.BoxGeometry(5+(i%3)*3,h,8+(i%4)*3),rockMats[i%3]);cliff.position.set(p.x+n.x*(half+24+(i%3)*8)*side,h/2-1,p.z+n.z*(half+24+(i%3)*8)*side);cliff.rotation.y=Math.atan2(t.x,t.z);trackGroup.add(cliff);}
 }else if([4,8].includes(level.id)){
  // Dense multi-layer woodland with broad leafy crowns
  const leafMats=[mat(0x173f2d),mat(0x28613b),mat(0x397449)];
  for(let i=0;i<95;i++){const a=i*2.399,r=70+(i%6)*12,x=Math.cos(a)*r,z=Math.sin(a)*r,h=8+(i%5)*2;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.25,.42,h,6),trunkMat);trunk.position.set(x,h/2,z);trackGroup.add(trunk);for(let k=0;k<3;k++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(3.2+(k%2),1),leafMats[(i+k)%3]);crown.position.set(x+(k-1)*1.8,h+1.5+k*1.3,z+(k%2)*1.5);trackGroup.add(crown);}}
 }else if([5,9].includes(level.id)){
  // Alpine mountain silhouettes and snow-covered ridgelines
  const snow=level.id===9;
  for(let i=0;i<32;i++){const a=i/32*Math.PI*2,r=88+(i%5)*18,h=24+(i*11%38);const peak=new THREE.Mesh(new THREE.ConeGeometry(13+(i%4)*4,h,7),mat(snow?0xe4edf2:(i%2?0x687987:0x536879)));peak.position.set(Math.cos(a)*r,h/2-1,Math.sin(a)*r);trackGroup.add(peak);if(snow){const cap=new THREE.Mesh(new THREE.ConeGeometry(7+(i%3)*2,h*.34,7),mat(0xf4f8fb));cap.position.set(peak.position.x,h*.78,peak.position.z);trackGroup.add(cap);}}
 }else{
  // Open-country landmarks and rolling green hills
  for(let i=0;i<26;i++){const a=i/26*Math.PI*2,r=90+(i%4)*18,h=9+(i%5)*5;const mound=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),mat(i%2?0x536e4a:0x718354));mound.position.set(Math.cos(a)*r,-1,Math.sin(a)*r);mound.scale.set(19,h,14);trackGroup.add(mound);}
 }
 // Distant cloud banks add depth to the horizon without expensive effects.
 const cloudMat=new THREE.MeshStandardMaterial({color:0xf1f4f5,roughness:1,transparent:true,opacity:level.id===6?.16:.58});
 for(let i=0;i<15;i++){const cloud=new THREE.Group();for(let k=0;k<4;k++){const puff=new THREE.Mesh(new THREE.SphereGeometry(1,7,5),cloudMat);puff.position.set(k*3,Math.sin(k)*.5,0);puff.scale.set(3.5,1.35,2);cloud.add(puff);}const a=i/15*Math.PI*2;cloud.position.set(Math.cos(a)*145,32+(i%4)*5,Math.sin(a)*145);trackGroup.add(cloud);}
}
buildTrack(currentLevel);
// Real vehicle models are loaded from CC0 GLB assets, not built from primitive boxes.
const gltfLoader=new GLTFLoader();
const carModelUrls={
 player:'https://cdn.mint.gg/owned-artifacts/acc954efb46bff72fba0f3f1135e5a658b6bce6c5882ff1c2259c78f5ab1bfe4',
 red:'https://cdn.mint.gg/owned-artifacts/a48562173ee793d79703636cb0ccc623ae9b75bd3299837797fbad45f7dc6946',
 blue:'https://cdn.mint.gg/owned-artifacts/ae7f89e79ee0f1ac526fe373eaf9c452a6e4840aebdeeca741fa8aac7dd50947',
 black:'https://cdn.mint.gg/owned-artifacts/976c83fc5cb1b2fa07eb22a3b938efe95ad8bdb77c5e1650950ce33d3a4da6d6',
 widebody:'https://cdn.mint.gg/owned-artifacts/0550bc19beea7e892e22f4d18bdfc7fc334998e40f9e31718b34ad017a1130f2',
 silver:'https://cdn.mint.gg/owned-artifacts/753edc31f9099d776bdec89ead6f6a4b697ec30608512a9e1482f6fb1cfcb6b9',
 muscle:'https://cdn.mint.gg/owned-artifacts/dd36fbf555e89d61484236d00643b3b5fb1b617a2944090ef9a8a751a2e70294'
};
const loadedCarModels={};
async function loadCarModel(key,url){
 const gltf=await gltfLoader.loadAsync(url);
 const model=gltf.scene;
 const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());
 const length=Math.max(size.x,size.z),scale=4.25/length;
 model.scale.setScalar(scale);
 const scaledBox=new THREE.Box3().setFromObject(model);
 model.position.x-=(scaledBox.min.x+scaledBox.max.x)/2;
 model.position.z-=(scaledBox.min.z+scaledBox.max.z)/2;
 model.position.y-=scaledBox.min.y;
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.roughness=Math.max(.22,o.material.roughness??.5);}}});
 loadedCarModels[key]=model;
 document.querySelectorAll('[data-car-loading]').forEach(el=>el.remove());
 return model;
}
const carAssetPromise=Promise.all(Object.entries(carModelUrls).map(([key,url])=>loadCarModel(key,url).catch(err=>{console.error('Car model failed:',key,err);return null;})));
function attachCarModel(group,key){
 const source=loadedCarModels[key]||loadedCarModels.player;
 if(!source)return false;
 group.clear();
 const model=source.clone(true);
 model.rotation.y=Math.PI;
 group.add(model);
 group.userData.modelReady=true;
 return true;
}
function makeCar(color,accent=0xffffff,spec={}){
 const group=new THREE.Group();
 group.userData.assetKey=spec.assetKey||'player';
 return group;
}
const carCatalog=[
 {id:"apex",name:"APEX GT",type:"WIDEBODY SUPERCAR",color:0x9bff32,accent:0x182015,top:360,accel:34,handling:3.5,brake:48,assetKey:"widebody"},
 {id:"vortex",name:"VORTEX X",type:"RED SUPERCAR",color:0xff315f,accent:0xffffff,top:425,accel:39,handling:3.1,brake:50,assetKey:"red"},
 {id:"gt3",name:"STORM GT3",type:"BLUE SPORTS COUPE",color:0x42a5ff,accent:0xffffff,top:315,accel:31,handling:3.8,brake:52,assetKey:"blue"},
 {id:"tourer",name:"SILVER GT",type:"GRAND TOURER",color:0xbfcbd8,accent:0xffffff,top:350,accel:36,handling:3.7,brake:54,assetKey:"silver"},
 {id:"muscle",name:"IRON V8",type:"MODERN MUSCLE",color:0x59616c,accent:0x202020,top:335,accel:38,handling:3.4,brake:52,assetKey:"muscle"},
 {id:"street",name:"NIGHT RX",type:"BLACK STREET CAR",color:0x30343c,accent:0xff477e,top:295,accel:33,handling:4.5,brake:43,assetKey:"black"},
 {id:"proto",name:"LE MANS P1",type:"TRACK SPEC",color:0xe5e8ed,accent:0x303846,top:395,accel:37,handling:3.9,brake:55,assetKey:"player"}
];
let selectedCar=carCatalog[0];
let player=makeCar(selectedCar.color,selectedCar.accent,selectedCar);scene.add(player);
const bots=[makeCar(0xff477e,0xffffff,{assetKey:'red'}),makeCar(0x42a5ff,0xffffff,{assetKey:'blue'}),makeCar(0xffa23b,0x252525,{assetKey:'black'})];bots.forEach(b=>scene.add(b));
carAssetPromise.then(()=>{
 attachCarModel(player,selectedCar.assetKey||'player');
 bots.forEach((bot,i)=>attachCarModel(bot,['red','blue','muscle'][i]));
 placeCar(player,state.distance,state.lane);
 botState.forEach((b,i)=>placeCar(bots[i],b.distance,b.offset));
}).catch(err=>console.error('Vehicle setup failed:',err));

let totalLaps=currentLevel.laps;
const state={running:false,paused:false,finished:false,speed:0,lane:0,distance:0,heading:0,vx:0,vz:0,lap:1,time:0,last:0,steer:0,gas:false,brake:false,hand:false,damage:0,nitro:100,boosting:false,challengeScore:0,checkpoint:0,impactCooldown:0,cameraShake:0};
let challengeMode='grandprix';
let difficulty='extreme';
const difficultyScale={hard:1.12,extreme:1.28,insane:1.43};
function aiSpeedMultiplier(){return difficultyScale[difficulty]||1.28;}
const impactEffects=[];
const damageMarks=[];
function syncChallengeProps(){
 trackGroup.children.forEach(o=>{
  if(o.userData.isChallengeObstacle)o.visible=challengeMode==='obstacles'||challengeMode==='survival';
  if(o.userData.isCheckpointGate)o.visible=challengeMode==='timeattack';
 });
 const names={grandprix:'GRAND PRIX · 3 RIVALS',traffic:'TRAFFIC DODGE · RIVALS',obstacles:'OBSTACLE COURSE · BARRELS',survival:'SURVIVAL · CAR CONDITION',timeattack:'TIME ATTACK · CHECKPOINTS'};
 const label=ui('challenge-label');if(label)label.textContent=names[challengeMode]||names.grandprix;
}
function updateNitroHud(){
 const fill=ui('nitro-fill'),value=ui('nitro-value');
 if(fill)fill.style.width=state.nitro+'%';
 if(value)value.textContent=Math.round(state.nitro)+'%';
 const button=ui('nitro-btn');if(button)button.disabled=state.nitro<8||!state.running||state.paused;
}
function updateDamageHud(){
 const health=Math.max(0,100-state.damage),fill=ui('damage-fill'),value=ui('damage-value');
 if(fill){fill.style.width=health+'%';fill.style.background=health<30?'#ff477e':health<60?'#ffb347':'#d6ff3f';}
 if(value){value.textContent=Math.round(health)+'%';value.style.color=health<30?'#ff477e':health<60?'#ffb347':'#d6ff3f';}
}
function impact(amount,label){
 if(state.impactCooldown>0)return;
 state.damage=Math.min(100,state.damage+amount);state.impactCooldown=.65;state.cameraShake=Math.min(1.2,state.cameraShake+.8);state.nitro=Math.max(0,state.nitro-8);
 const dent=new THREE.Mesh(new THREE.BoxGeometry(.48,.075,.62),new THREE.MeshStandardMaterial({color:0x252a31,roughness:.95,metalness:.05}));
 dent.position.set((Math.random()-.5)*1.15,.72,-1.05+(Math.random()-.5)*.8);dent.rotation.set((Math.random()-.5)*.3,Math.random()*.7,(Math.random()-.5)*.45);player.add(dent);damageMarks.push(dent);
 state.speed*=.58;updateDamageHud();
 toast(label+' · VEHICLE DAMAGE '+Math.round(state.damage)+'%');
 const puff=new THREE.Group(),origin=player.position.clone();
 for(let i=0;i<9;i++){const particle=new THREE.Mesh(new THREE.SphereGeometry(.12+Math.random()*.16,6,5),new THREE.MeshBasicMaterial({color:i%3===0?0xff9b36:0x454b54,transparent:true,opacity:.8}));particle.position.set((Math.random()-.5)*1.4,.5+Math.random()*.9,(Math.random()-.5)*1.4);puff.add(particle);}
 puff.position.copy(origin);scene.add(puff);impactEffects.push({object:puff,life:1.1});
 if(state.damage>=100){state.speed=0;state.running=false;toast('CAR WRECKED · RESTART TO REPAIR');}
}
function checkCollisions(dt){
 state.impactCooldown=Math.max(0,state.impactCooldown-dt);
 if(Math.abs(state.lane)>roadWidth/2-1.35)impact(8,'WALL COLLISION');
 bots.forEach((bot,i)=>{
  const rival=botState[i];let gap=Math.abs(((rival.distance-state.distance+trackLength/2)%trackLength+trackLength)%trackLength-trackLength/2);
  if(gap<3.2&&Math.abs(rival.offset-state.lane)<2.1)impact(13,'RIVAL COLLISION');
 });
 if(challengeMode==='obstacles'||challengeMode==='survival'){
  trackGroup.children.forEach(o=>{
   if(!o.userData.isChallengeObstacle||o.userData.hit) return;
   let gap=Math.abs(((o.userData.trackDistance-state.distance%trackLength+trackLength/2)%trackLength+trackLength)%trackLength-trackLength/2);
   if(gap<2.25&&Math.abs(o.userData.trackOffset-state.lane)<1.5){o.userData.hit=true;o.visible=false;impact(11,'OBSTACLE HIT');}
  });
 }
 if(challengeMode==='traffic'){
  bots.forEach((bot,i)=>{const rival=botState[i];let gap=Math.abs(((rival.distance-state.distance+trackLength/2)%trackLength+trackLength)%trackLength-trackLength/2);if(gap<4.2&&Math.abs(rival.offset-state.lane)<2.6)impact(9,'TRAFFIC CRASH');});
 }
 if(challengeMode==='timeattack'){
  const passed=Math.floor(state.distance/Math.max(1,trackLength/8));
  if(passed>state.checkpoint){state.checkpoint=passed;state.challengeScore++;toast('CHECKPOINT '+state.challengeScore+'/8');}
 }
 impactEffects.forEach((fx,i)=>{fx.life-=dt;fx.object.position.y+=dt*.65;fx.object.scale.multiplyScalar(1+dt*.45);fx.object.children.forEach(p=>{p.material.opacity=Math.max(0,fx.life);});if(fx.life<=0){scene.remove(fx.object);impactEffects.splice(i,1);}});
}
const botState=bots.map((_,i)=>({distance:10+i*5,speed:currentLevel.ai*aiSpeedMultiplier()+i*2.2,offset:(i-1)*2.5,personality:['aggressive','tactical','defensive'][i],changeTimer:0}));
const ui=id=>document.getElementById(id);
function positionOnTrack(distance,offset=0){
 const u=((distance%trackLength)+trackLength)%trackLength/trackLength;
 const p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
 return {x:p.x+n.x*offset,z:p.z+n.z*offset,t:Math.atan2(-t.x,-t.z),tangent:t};
}
function projectToTrack(x,z,previousDistance){
 let best={d:Infinity,distance:0,lane:0};
 const samples=360;
 for(let i=0;i<samples;i++){
  const u=i/samples,p=trackCurve.getPointAt(u),t=trackCurve.getTangentAt(u);
  const dx=x-p.x,dz=z-p.z,dist=dx*dx+dz*dz;
  if(dist<best.d){const n=new THREE.Vector3(-t.z,0,t.x).normalize();best={d:dist,distance:u*trackLength,lane:dx*n.x+dz*n.z};}
 }
 let distance=best.distance;
 while(distance-previousDistance>trackLength/2)distance-=trackLength;
 while(previousDistance-distance>trackLength/2)distance+=trackLength;
 return {...best,distance};
}
function placeCar(car,distance,offset=0){const p=positionOnTrack(distance,offset);car.position.set(p.x,.08,p.z);car.rotation.y=p.t;return p;}
function toast(s){const el=ui('toast');el.textContent=s;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1700);}
function start(){if(state.finished)reset();totalLaps=currentLevel.laps;state.running=true;state.paused=false;ui('start-screen').classList.add('hidden');ui('pause-screen').classList.add('hidden');ui('status').textContent='RACE IN PROGRESS';state.last=performance.now();}
function pause(){if(!state.running||state.finished)return;state.paused=!state.paused;ui('pause-screen').classList.toggle('hidden',!state.paused);ui('status').textContent=state.paused?'PAUSED':'RACE IN PROGRESS';state.last=performance.now();}
function reset(){state.running=false;state.paused=false;state.finished=false;state.speed=0;state.lane=0;state.distance=0;state.vx=0;state.vz=0;state.heading=positionOnTrack(0).t;state.lap=1;state.time=0;state.damage=0;state.nitro=100;state.boosting=false;state.cameraShake=0;state.challengeScore=0;state.checkpoint=0;state.impactCooldown=0;damageMarks.forEach(mark=>{if(mark.parent)mark.parent.remove(mark);});damageMarks.length=0;updateDamageHud();updateNitroHud();trackGroup.children.forEach(o=>{if(o.userData.isChallengeObstacle){o.userData.hit=false;o.visible=true;}});botState.forEach((b,i)=>{b.distance=10+i*5;b.speed=currentLevel.ai*aiSpeedMultiplier()+i*2.2;b.offset=(i-1)*2.5;b.targetOffset=b.offset;b.changeTimer=0;});placeCar(player,0);botState.forEach((b,i)=>placeCar(bots[i],b.distance,b.offset));ui('lap').innerHTML='1<span> / '+totalLaps+'</span>';ui('position').innerHTML='1<span> / 4</span>';ui('timer').textContent='00:00.000';ui('speed').textContent='000';ui('gear').textContent='1';ui('finish-screen').classList.add('hidden');ui('pause-screen').classList.add('hidden');ui('start-screen').classList.remove('hidden');ui('status').textContent='READY TO RACE';}
function finish(){state.finished=true;state.running=false;updateResults();if(currentLevel.id>=unlockedLevel()&&currentLevel.id<12)localStorage.setItem('lavieUnlockedLevel',String(currentLevel.id+1));ui('finish-screen').classList.remove('hidden');const rank=rankOfPlayer();ui('finish-title').textContent=rank===1?'YOU WIN!':'RACE COMPLETE';ui('finish-copy').textContent='Finished in '+formatTime(state.time)+' · Position '+rank+' of 4'+(currentLevel.id<12?' · Next level unlocked!':' · World Tour complete!');ui('status').textContent='FINISHED';}
function rankOfPlayer(){return 1+botState.filter(b=>b.distance>state.distance).length;}
function updateResults(){
 const rank=rankOfPlayer();
 ui('results-message').textContent=rank===1?'Victory! You finished ahead of the AI rivals.':'Race completed. Keep practicing to improve your position.';
 ui('result-position').textContent=rank+' / 4';
 ui('result-time').textContent=formatTime(state.time);
 ui('result-track').textContent=currentLevel.name;
 ui('result-car').textContent=selectedCar.name;
 ui('results-message').textContent+=' · Vehicle condition '+Math.max(0,100-state.damage)+'%';
}
function formatTime(t){const m=Math.floor(t/60),s=Math.floor(t%60),ms=Math.floor((t%1)*1000);return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+'.'+String(ms).padStart(3,'0');}
function update(dt){
 if(state.running&&!state.paused&&!state.finished){
  state.time+=dt;
  state.boosting=!!keys.ShiftLeft||!!keys.ShiftRight||!!keys.Nitro;
  if(state.boosting&&state.nitro>0){state.nitro=Math.max(0,state.nitro-26*dt);}else{state.nitro=Math.min(100,state.nitro+5.5*dt);state.boosting=false;}
  const accel=state.gas?selectedCar.accel*(state.boosting?2.05:1):0, braking=state.brake?selectedCar.brake:0;
  state.speed+=accel*dt+(state.boosting?15*dt:0);
  updateNitroHud();state.speed-=braking*dt;state.speed-= (state.gas?1.8:7.5)*dt;
  if(state.hand)state.speed-=24*dt;
  state.speed=THREE.MathUtils.clamp(state.speed,0,selectedCar.top/3.6*(state.boosting?1.18:1));
  state.lane=THREE.MathUtils.clamp(state.lane+state.steer*dt*(state.hand?selectedCar.handling*1.8:selectedCar.handling),-roadWidth/2-1.1,roadWidth/2+1.1);
  if(state.damage>0)state.speed=Math.max(0,state.speed-(state.damage*.012)*dt);
  if(challengeMode==='survival'&&state.damage>=75){state.speed=Math.min(state.speed,16);}

  if(Math.abs(state.lane)>roadWidth*.31)state.speed=Math.max(0,state.speed-(16/currentLevel.grip)*dt);
  // Free steering: the car is no longer magnetically attached to the spline.
  // The player must turn into bends and physically keep the vehicle on the road.
  const steerAuthority=0.42+Math.min(state.speed,65)*0.032;
  state.heading+=state.steer*steerAuthority*dt*(state.hand?1.45:1);
  const forwardX=-Math.sin(state.heading),forwardZ=-Math.cos(state.heading);
  const driveSpeed=state.speed/3.6;
  player.position.x+=forwardX*driveSpeed*dt;
  player.position.z+=forwardZ*driveSpeed*dt;
  player.rotation.y=state.heading;
  const projected=projectToTrack(player.position.x,player.position.z,state.distance);
  state.distance=Math.max(0,projected.distance);
  state.lane=projected.lane;
  // Keep the vehicle physically on the circuit: off-road momentum must not
  // carry it endlessly away from the track.
  const roadLimit=roadWidth/2-1.05;
  if(Math.abs(state.lane)>roadLimit){
   const side=Math.sign(state.lane)||1;
   const edge=positionOnTrack(state.distance,side*roadLimit);
   player.position.x=edge.x;
   player.position.z=edge.z;
   state.lane=side*roadLimit;
   state.speed=Math.max(0,state.speed-48*dt/currentLevel.grip);
   const targetHeading=edge.t;
   const angleDelta=Math.atan2(Math.sin(targetHeading-state.heading),Math.cos(targetHeading-state.heading));
   state.heading+=angleDelta*Math.min(1,dt*2.8);
   player.rotation.y=state.heading;
  }else if(Math.abs(state.lane)>roadWidth*.31){
   state.speed=Math.max(0,state.speed-16*dt/currentLevel.grip);
  }
  botState.forEach((b,i)=>{
   const playerGap=state.distance-b.distance;
   const base=currentLevel.ai*aiSpeedMultiplier()+i*2.2;
   const catchUp=playerGap>18?Math.min(9,playerGap*.035):playerGap< -24?-Math.min(5,Math.abs(playerGap)*.018):0;
   const aggression=b.personality==='aggressive'?1.08:b.personality==='tactical'?1.035:.99;
   const targetSpeed=(base+catchUp)*aggression;
   b.speed=THREE.MathUtils.lerp(b.speed,targetSpeed,Math.min(1,dt*(b.personality==='aggressive'?1.8:1.25)));
   b.distance+=b.speed*dt;if(b.distance>=trackLength*totalLaps)b.distance=trackLength*totalLaps;
   b.changeTimer-=dt;
   if(b.changeTimer<=0){b.changeTimer=1.1+i*.55;const laneChoice=b.personality==='aggressive'?Math.sign(state.lane||1)*-.55:b.personality==='tactical'?Math.sign(state.lane||-1)*.8:Math.sin(state.time+i*2)*.45;b.targetOffset=(i-1)*2.65+laneChoice;}
   const weave=Math.sin(state.time*(.9+i*.17)+i*2.1)*.42;
   b.offset=THREE.MathUtils.clamp(THREE.MathUtils.lerp(b.offset,b.targetOffset??(i-1)*2.7,.035)+weave,-roadWidth*.31,roadWidth*.31);
   placeCar(bots[i],b.distance,b.offset);
  });
  checkCollisions(dt);
  if(state.damage>=100){updateDamageHud();return;}
  if(challengeMode==='traffic'||challengeMode==='obstacles')state.challengeScore+=dt;

  const lapNow=Math.min(totalLaps,Math.floor(state.distance/trackLength)+1);
  if(lapNow!==state.lap){state.lap=lapNow;toast('LAP '+lapNow);}
  ui('lap').innerHTML=Math.min(state.lap,totalLaps)+'<span> / '+totalLaps+'</span>';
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
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='KeyP')pause();if(e.code==='KeyR')reset();if(e.code==='ShiftLeft'||e.code==='ShiftRight')keys.Nitro=true;});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='ShiftLeft'||e.code==='ShiftRight')keys.Nitro=false;});
function bindHold(id,key){const el=ui(id);const on=()=>{keys[key]=true;};const off=()=>{keys[key]=false;};el.addEventListener('pointerdown',e=>{e.preventDefault();on();});['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,off));}
bindHold('left-btn','ArrowLeft');bindHold('right-btn','ArrowRight');bindHold('gas-btn','ArrowUp');bindHold('brake-btn','ArrowDown');
const nitroButton=ui('nitro-btn');
if(nitroButton){nitroButton.addEventListener('pointerdown',e=>{e.preventDefault();keys.Nitro=true;});['pointerup','pointerleave','pointercancel'].forEach(ev=>nitroButton.addEventListener(ev,()=>keys.Nitro=false));}
let selectedLevel=currentLevel;
function renderLevels(){const grid=ui('level-grid');grid.innerHTML='';const unlocked=unlockedLevel();trackLevels.forEach(level=>{const locked=level.id>unlocked,card=document.createElement('button');card.className='level-option'+(selectedLevel.id===level.id?' active':'')+(locked?' locked':'');card.disabled=locked;card.innerHTML='<span class="level-number">LEVEL '+String(level.id).padStart(2,'0')+'</span><strong>'+level.name+'</strong><small>'+level.road+' · '+level.laps+' laps</small><p>'+level.desc+'</p><b class="level-difficulty">DIFFICULTY '+level.id+'/12</b>'+(locked?'<span class="lock-label">LOCKED</span>':'');card.onclick=()=>{selectedLevel=level;renderLevels();};grid.appendChild(card);});ui('level-selected').textContent='LEVEL '+selectedLevel.id+' · '+selectedLevel.name;}
function openLevels(){selectedLevel=currentLevel;renderLevels();ui('level-screen').classList.remove('hidden');}
function confirmLevel(){buildTrack(selectedLevel);totalLaps=currentLevel.laps;state.distance=0;state.lap=1;state.lane=0;state.speed=0;botState.forEach((bot,i)=>{bot.distance=10+i*5;bot.speed=currentLevel.ai*aiSpeedMultiplier()+i*2.2;bot.offset=(i-1)*2.5;bot.targetOffset=bot.offset;bot.changeTimer=0;});placeCar(player,0);botState.forEach((bot,i)=>placeCar(bots[i],bot.distance,bot.offset));const label=document.querySelector('.track-label');if(label)label.innerHTML='<span class="track-line"></span><span>'+currentLevel.name+'</span><span class="track-line"></span>';ui('selected-level-label').textContent='LEVEL '+currentLevel.id+' · '+currentLevel.name;ui('level-screen').classList.add('hidden');reset();}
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
function applySelectedCar(){scene.remove(player);player=makeCar(selectedCar.color,selectedCar.accent,selectedCar);attachCarModel(player,selectedCar.assetKey||'player');scene.add(player);placeCar(player,state.distance,state.lane);}
ui('level-btn').onclick=openLevels;ui('close-levels').onclick=()=>ui('level-screen').classList.add('hidden');ui('confirm-level').onclick=confirmLevel;ui('garage-btn').onclick=openGarage;ui('close-garage').onclick=closeGarage;ui('confirm-car').onclick=()=>{applySelectedCar();closeGarage();toast(selectedCar.name+' SELECTED');};
ui('start-btn').onclick=()=>{applySelectedCar();start();};ui('resume-btn').onclick=pause;ui('pause-btn').onclick=pause;ui('restart-btn').onclick=reset;ui('again-btn').onclick=reset;
ui('sound-btn').onclick=()=>toast('Engine audio is not available yet.');
updateNitroHud();
const difficultySelect=ui('difficulty-mode');
if(difficultySelect){difficultySelect.value=difficulty;difficultySelect.addEventListener('change',e=>{difficulty=e.target.value;reset();toast('AI DIFFICULTY: '+difficulty.toUpperCase());});}
const challengeSelect=ui('challenge-mode');
if(challengeSelect)challengeSelect.addEventListener('change',e=>{
 challengeMode=e.target.value;
 syncChallengeProps();
 reset();toast('CHALLENGE: '+challengeMode.toUpperCase());
});
function closeUtilityScreens(){['level-screen','garage-screen','settings-screen','results-screen'].forEach(id=>ui(id).classList.add('hidden'));}
function setActiveTab(tab){document.querySelectorAll('.game-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));}
document.querySelectorAll('.game-tab').forEach(button=>button.addEventListener('click',()=>{
 const tab=button.dataset.tab;closeUtilityScreens();setActiveTab(tab);
 if(tab==='race'){if(!state.running||state.paused)ui('start-screen').classList.remove('hidden');else ui('start-screen').classList.add('hidden');}
 if(tab==='tracks'){ui('start-screen').classList.add('hidden');openLevels();}
 if(tab==='garage'){ui('start-screen').classList.add('hidden');openGarage();}
 if(tab==='settings'){ui('start-screen').classList.add('hidden');ui('settings-screen').classList.remove('hidden');}
 if(tab==='results'){ui('start-screen').classList.add('hidden');ui('results-screen').classList.remove('hidden');}
}));
['close-settings','settings-done'].forEach(id=>ui(id).addEventListener('click',()=>{ui('settings-screen').classList.add('hidden');setActiveTab('race');if(!state.running)ui('start-screen').classList.remove('hidden');}));
['close-results'].forEach(id=>ui(id).addEventListener('click',()=>{ui('results-screen').classList.add('hidden');setActiveTab('race');if(!state.running)ui('start-screen').classList.remove('hidden');}));
ui('results-race').onclick=()=>{ui('results-screen').classList.add('hidden');setActiveTab('race');if(!state.running)ui('start-screen').classList.remove('hidden');};
ui('graphics-quality').addEventListener('change',e=>{
 const ratio=e.target.value==='low'?.8:e.target.value==='high'?Math.min(devicePixelRatio,1.5):Math.min(devicePixelRatio,1.15);
 renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);
 toast('GRAPHICS: '+e.target.value.toUpperCase());
});
renderGarage();renderLevels();syncChallengeProps();updateDamageHud();
let steeringMode=localStorage.getItem('lavieSteeringMode')||'buttons';
let touchControlsEnabled=localStorage.getItem('lavieTouchControls')===null?(navigator.maxTouchPoints>0):localStorage.getItem('lavieTouchControls')==='true';
function applyTouchControls(){
 document.body.classList.toggle('touch-controls-enabled',touchControlsEnabled);
 const toggle=ui('touch-controls-toggle');if(toggle)toggle.checked=touchControlsEnabled;
}
const touchToggle=ui('touch-controls-toggle');
if(touchToggle)touchToggle.addEventListener('change',e=>{
 touchControlsEnabled=e.target.checked;localStorage.setItem('lavieTouchControls',String(touchControlsEnabled));applyTouchControls();
 toast(touchControlsEnabled?'ON-SCREEN CONTROLS ENABLED':'ON-SCREEN CONTROLS HIDDEN');
});
applyTouchControls();
let steeringSensitivity=Number(localStorage.getItem('lavieSteeringSensitivity')||1);
let tiltSteer=0,orientationEnabled=false;
function applySteeringMode(){
 const modeSelect=ui('steering-mode'),sensitivity=ui('steering-sensitivity'),value=ui('steering-sensitivity-value');
 if(modeSelect)modeSelect.value=steeringMode;
 if(sensitivity)sensitivity.value=String(steeringSensitivity);
 if(value)value.textContent=steeringSensitivity.toFixed(1)+'×';
 document.querySelector('.steer-controls')?.classList.toggle('tilt-mode',steeringMode==='tilt');
}
async function enableTiltSteering(){
 try{
  if(typeof DeviceOrientationEvent==='undefined')throw new Error('not supported');
  if(typeof DeviceOrientationEvent.requestPermission==='function'){
   const permission=await DeviceOrientationEvent.requestPermission();
   if(permission!=='granted')throw new Error('permission denied');
  }
  orientationEnabled=true;
  toast('TILT STEERING ENABLED · TILT YOUR PHONE');
 }catch(error){steeringMode='buttons';localStorage.setItem('lavieSteeringMode',steeringMode);applySteeringMode();toast('MOTION ACCESS UNAVAILABLE · TOUCH BUTTONS ACTIVE');}
}
addEventListener('deviceorientation',event=>{
 if(!orientationEnabled||steeringMode!=='tilt'||event.gamma===null)return;
 tiltSteer=THREE.MathUtils.clamp(event.gamma/24,-1,1);
});
const steeringSelect=ui('steering-mode');
if(steeringSelect)steeringSelect.addEventListener('change',async e=>{
 steeringMode=e.target.value;localStorage.setItem('lavieSteeringMode',steeringMode);
 if(steeringMode==='tilt')await enableTiltSteering();else{orientationEnabled=false;tiltSteer=0;applySteeringMode();toast('TOUCH BUTTON STEERING');}
});
const sensitivityControl=ui('steering-sensitivity');
if(sensitivityControl)sensitivityControl.addEventListener('input',e=>{
 steeringSensitivity=Number(e.target.value);localStorage.setItem('lavieSteeringSensitivity',String(steeringSensitivity));
 ui('steering-sensitivity-value').textContent=steeringSensitivity.toFixed(1)+'×';
});
applySteeringMode();
let lastFrame=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-lastFrame)/1000,.04);lastFrame=now;state.gas=!!(keys.ArrowUp||keys.KeyW);state.brake=!!(keys.ArrowDown||keys.KeyS);const keyboardSteer=(keys.ArrowLeft||keys.KeyA?-1:0)+(keys.ArrowRight||keys.KeyD?1:0);state.steer=(steeringMode==='tilt'&&orientationEnabled?tiltSteer:keyboardSteer)*steeringSensitivity;state.hand=!!keys.Space;
 if(state.cameraShake>0){state.cameraShake=Math.max(0,state.cameraShake-dt*2.8);camera.position.x+=(Math.random()-.5)*state.cameraShake*.35;camera.position.y+=(Math.random()-.5)*state.cameraShake*.25;}
 update(dt);renderer.render(scene,camera);}
requestAnimationFrame(frame);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.15));});

window.__lavieGameReady = true;
