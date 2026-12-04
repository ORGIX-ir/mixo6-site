import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = (id) => document.getElementById(id);
const canvas = $('room-canvas');
const fallback = $('webgl-fallback');
const panel = $('detail-panel');
const panelContent = $('panel-content');
const toast = $('toast');

const state = {
  started: false,
  night: false,
  stage: 0,
  visitor: '',
  rating: 0,
  lastWheel: 0
};

const stages = ['room','games','pc','audio','profile','project'];
const stageLabels = ['THE ROOM','GAME VAULT','PC CORE','SOUND ROOM','PLAYER FILE','WORKSHOP'];

const games = [
  {name:'RAINBOW SIX SIEGE',app:'359550',tag:'TACTICAL / FPS'},
  {name:'COUNTER-STRIKE 2',app:'730',tag:'COMPETITIVE / FPS'},
  {name:'ARENA BREAKOUT INFINITE',app:'2073620',tag:'EXTRACTION / FPS'},
  {name:'BATTLEFIELD 6',app:'2807960',tag:'ALL-OUT WARFARE'},
  {name:'RUST',app:'252490',tag:'SURVIVAL / BUILD'},
  {name:'VICTORIA 3',app:'529340',tag:'GRAND STRATEGY'},
  {name:'GTA ONLINE',app:'271590',tag:'OPEN WORLD'},
  {name:'OTHER GAMES',app:'',tag:'NEXT IN ROTATION'}
];

const music = {
  melatonin: {
    title:'Melatonin',
    artist:'XWHISKY × Pidar',
    service:'APPLE MUSIC',
    url:'https://embed.music.apple.com/us/album/melatonin-single/6839274064'
  },
  toxic: {
    title:'TOXIC LUV',
    artist:'Gucciflame',
    service:'SPOTIFY',
    url:'https://open.spotify.com/embed/album/2LYyK1gaEs9hHmYq6VDN78?utm_source=generator'
  },
  naro: {
    title:'Naro / 30imps',
    artist:'SoundCloud',
    service:'SOUNDCLOUD',
    url:'https://w.soundcloud.com/player/?url=https%3A//soundcloud.com/oevkeggf5vdb&auto_play=false&visual=true'
  }
};

let scene;
let camera;
let renderer;
let controls;
let raycaster;
let pointer;
let ambientLight;
let dayLight;
let windowGlow;
let monitorGlow;
let pcGlow;
let deskGlow;
let shelfGlow;
let dayTexture;
let nightTexture;
let windowMaterial;
let sunObject;
let moonObject;
let fanRotors = [];
let circuitPackets = [];
let ceilingLights = [];
let cameraTransition = null;
let roomCameraPosition = null;
let roomCameraTarget = null;
let rackRotation = -Math.PI/2;
let rackTilt = -0.08;
let rackDragging = false;
let rackDragStart = null;
let rackDragMoved = 0;
let rackSuppressClick = false;
let hoverSection = '';
const clock = new THREE.Clock();
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2300);
}

function material(color, roughness=0.55, metalness=0.12, emissive='#000000', emissiveIntensity=0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity
  });
}

const cyan = material('#5df2df',0.28,0.2,'#24d9ce',1.25);
const pink = material('#f06ba7',0.3,0.2,'#bd3c78',1.1);
const dark = material('#111827',0.4,0.5);
const graphite = material('#20283a',0.3,0.68);
const silver = material('#758197',0.25,0.76);
const black = material('#090c15',0.34,0.5);
const purple = material('#30273f',0.66,0.12);
const glass = new THREE.MeshPhysicalMaterial({
  color:'#9bb9d0',
  roughness:0.1,
  metalness:0.12,
  transmission:0.16,
  transparent:true,
  opacity:0.28,
  thickness:0.1,
  ior:1.45
});

function addBox(parent,name,size,pos,mat,options={}) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(size[0],size[1],size[2]),
    mat
  );
  mesh.name = name;
  mesh.position.set(pos[0],pos[1],pos[2]);
  mesh.castShadow = options.castShadow !== false;
  mesh.receiveShadow = options.receiveShadow !== false;
  if(options.rotation) mesh.rotation.set(options.rotation[0],options.rotation[1],options.rotation[2]);
  parent.add(mesh);
  return mesh;
}

function addSphere(parent,name,radius,pos,mat,segments=24) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius,segments,segments),mat);
  mesh.name = name;
  mesh.position.set(pos[0],pos[1],pos[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent,name,rTop,rBottom,height,pos,mat,segments=32,rotation=[0,0,0]) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop,rBottom,height,segments),mat);
  mesh.name = name;
  mesh.position.set(pos[0],pos[1],pos[2]);
  mesh.rotation.set(rotation[0],rotation[1],rotation[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function clickable(name,section,pos=[0,0,0]) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(pos[0],pos[1],pos[2]);
  group.userData.section = section;
  group.userData.label = name;
  scene.add(group);
  return group;
}

function makeWindowTexture(isNight) {
  const canvasEl = document.createElement('canvas');
  canvasEl.width = 640;
  canvasEl.height = 520;
  const ctx = canvasEl.getContext('2d');
  const gradient = ctx.createLinearGradient(0,0,0,520);
  if(isNight) {
    gradient.addColorStop(0,'#10172d');
    gradient.addColorStop(.55,'#263356');
    gradient.addColorStop(1,'#75456c');
  } else {
    gradient.addColorStop(0,'#dca0b3');
    gradient.addColorStop(.52,'#95668b');
    gradient.addColorStop(1,'#354467');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,640,520);
  if(isNight) {
    for(let i=0;i<100;i++) {
      ctx.fillStyle = 'rgba(230,239,255,'+(0.22+Math.random()*.55)+')';
      ctx.beginPath();
      ctx.arc(Math.random()*640,Math.random()*245,Math.random()*1.7+.3,0,Math.PI*2);
      ctx.fill();
    }
    ctx.fillStyle = '#d6e5ff';
    ctx.beginPath();
    ctx.arc(440,145,54,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle = '#11172e';
    ctx.beginPath();
    ctx.arc(462,123,49,0,Math.PI*2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#f6c18d';
    ctx.beginPath();
    ctx.arc(440,150,68,0,Math.PI*2);
    ctx.fill();
  }
  const buildings = [
    [0,300,75,220],[82,260,65,260],[155,326,84,194],[250,278,70,242],
    [330,315,84,205],[420,245,70,275],[500,292,88,228],[592,330,48,190]
  ];
  buildings.forEach(([x,y,w,h]) => {
    ctx.fillStyle = isNight ? '#222742' : '#65476c';
    ctx.fillRect(x,y,w,h);
    for(let yy=y+18;yy<520;yy+=25) {
      for(let xx=x+9;xx<x+w-5;xx+=17) {
        ctx.fillStyle = isNight
          ? (Math.random()>.35 ? '#85c9d0' : '#ed9fbe')
          : '#efb4a2';
        ctx.globalAlpha = .68;
        ctx.fillRect(xx,yy,5,7);
      }
    }
    ctx.globalAlpha = 1;
  });
  const texture = new THREE.CanvasTexture(canvasEl);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeCeilingLights() {
  const fixtureFrame = material('#202433',0.28,0.62);
  const diffuser = material('#fff0ed',0.24,0.04,'#ff4059',2.7);
  [-520,0,520].forEach((x,index)=>{
    addBox(scene,'Ceiling lamp frame '+(index+1),[225,18,112],[x,887,95],fixtureFrame);
    addBox(scene,'Ceiling lamp diffuser '+(index+1),[196,5,84],[x,875,95],diffuser,{castShadow:false});
    addBox(scene,'Ceiling lamp red trim '+(index+1),[202,3,5],[x,871,140],pink,{castShadow:false});
    const spot=new THREE.SpotLight('#ff5868',index===1?28:20,1250,Math.PI/4.5,0.68,1.35);
    spot.position.set(x,858,95); spot.target.position.set(x,165,40); spot.castShadow=index===1;
    if(spot.castShadow){spot.shadow.mapSize.set(768,768);spot.shadow.camera.near=10;spot.shadow.camera.far=1350;spot.shadow.bias=-0.00018;spot.shadow.normalBias=0.025;}
    scene.add(spot); scene.add(spot.target); ceilingLights.push(spot);
    const bounce=new THREE.PointLight('#ff435c',index===1?3.2:2.1,680,1.75); bounce.position.set(x,850,90); scene.add(bounce); ceilingLights.push(bounce);
  });
}

function transitionCamera(position,target,duration=850,onComplete=null) {
  if(!camera||!controls){if(onComplete)onComplete();return;}
  controls.enabled=false;
  cameraTransition={fromPosition:camera.position.clone(),toPosition:position.clone(),fromTarget:controls.target.clone(),toTarget:target.clone(),started:performance.now(),duration,onComplete};
}

function animateProfileCounters() {
  panelContent.querySelectorAll('[data-count]').forEach(element=>{
    const target=Number(element.dataset.count); if(!Number.isFinite(target))return;
    if(reduceMotion){element.textContent=target.toLocaleString('en-US');return;}
    const start=performance.now(),duration=1350;
    function tick(now){const t=Math.min(1,(now-start)/duration);element.textContent=Math.round(target*(1-Math.pow(1-t,3))).toLocaleString('en-US');if(t<1)requestAnimationFrame(tick);}
    requestAnimationFrame(tick);
  });
}

function makeRoom() {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(1700,1450),
    material('#171725',.86,.1)
  );
  floor.rotation.x = -Math.PI/2;
  floor.receiveShadow = true;
  scene.add(floor);

  addBox(scene,'Back wall',[1700,920,48],[0,460,-700],purple);
  addBox(scene,'Left wall',[48,920,1400],[-850,460,0],material('#211d33',.82,.08));
  addBox(scene,'Ceiling',[1700,28,1450],[0,920,0],material('#151522',.78,.12),{castShadow:false});
  addBox(scene,'Ceiling cyan line',[12,12,410],[680,865,-410],cyan,{castShadow:false});
  addBox(scene,'Ceiling pink line',[12,12,280],[-680,865,-410],pink,{castShadow:false});
  makeCeilingLights();

  const windowGroup = clickable('Panoramic Window','profile',[-470,540,-668]);
  dayTexture = makeWindowTexture(false);
  nightTexture = makeWindowTexture(true);
  windowMaterial = new THREE.MeshBasicMaterial({map:dayTexture,side:THREE.DoubleSide});
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(480,500),windowMaterial);
  sky.name = 'City skyline glass';
  windowGroup.add(sky);
  const frame = material('#40304d',.32,.52);
  addBox(windowGroup,'Window left frame',[18,520,24],[-249,0,6],frame);
  addBox(windowGroup,'Window right frame',[18,520,24],[249,0,6],frame);
  addBox(windowGroup,'Window upper frame',[510,18,24],[0,260,6],frame);
  addBox(windowGroup,'Window lower frame',[510,18,24],[0,-260,6],frame);
  addBox(windowGroup,'Window central bar',[9,500,18],[0,0,12],silver);
  addBox(windowGroup,'Window crossbar',[490,8,18],[0,-40,12],silver);
  sunObject = addSphere(windowGroup,'Day sun',52,[130,115,8],material('#ffca91',.7,0,'#ffb979',.65),32);
  moonObject = addSphere(windowGroup,'Night moon',42,[130,115,10],material('#d6e5ff',.55,0,'#90b8ff',.8),32);
  moonObject.visible = false;

  const city = new THREE.Group();
  city.position.z = 12;
  windowGroup.add(city);
  for(let i=0;i<9;i++) {
    const width = 30+(i%3)*10;
    const height = 80+(i*31)%145;
    addBox(city,'City silhouette '+i,[width,height,9],[-215+i*52,-190+height/2,0],material(i%2?'#30334f':'#392c50',.9,.05));
  }

  for(let i=0;i<6;i++) {
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(33,33,8,6),i%2?pink:cyan);
    hex.rotation.x = Math.PI/2;
    hex.position.set(-220+i*88,670,-650);
    scene.add(hex);
  }
  addBox(scene,'Acoustic wall panel',[390,145,22],[310,760,-660],material('#201c31',.72,.1));
  for(let i=0;i<8;i++) {
    addBox(scene,'Acoustic fin '+i,[9,130,6],[150+i*46,760,-645],i%2?pink:silver);
  }
  const wallArt = clickable('Wall art','profile',[610,490,-650]);
  addBox(wallArt,'Art backing',[290,190,14],[0,0,-6],black);
  addBox(wallArt,'Art canvas',[265,165,4],[0,0,4],material('#514069',.4,.15,'#2b2140',.25));
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(42,4,10,40),pink);
  orbit.position.set(-20,0,8);
  wallArt.add(orbit);
  addSphere(wallArt,'Art orb',22,[44,0,10],cyan);
}

function makeDesk() {
  const desk = clickable('Gaming Desk','keyboard');
  addBox(desk,'Desk top',[1120,34,480],[0,285,-55],material('#242236',.32,.42));
  addBox(desk,'Desk front cyan edge',[1080,6,8],[0,265,185],cyan,{castShadow:false});
  addBox(desk,'Desk rear pink edge',[1050,5,6],[0,302,-294],pink,{castShadow:false});
  for(const x of [-500,500]) for(const z of [-240,130]) {
    addBox(desk,'Steel desk leg',[28,265,28],[x,132,z],material('#171b2a',.28,.8));
  }
  addBox(desk,'Cable tray',[750,16,40],[0,205,-130],black);
  addBox(desk,'Desk drawer',[180,105,145],[390,205,15],material('#29243c',.48,.35));
  addBox(desk,'Drawer pull',[90,7,9],[390,220,92],silver);
  addBox(desk,'XL mouse mat',[820,8,310],[-35,307,5],material('#101522',.95,.02));
  addBox(desk,'Mouse mat edge',[815,2,4],[-35,312,158],cyan,{castShadow:false});
}

function makeMonitor() {
  const monitor = clickable('MiXO Monitor','games',[-105,0,-290]);
  addBox(monitor,'Monitor shell',[560,326,32],[0,480,0],black);
  addBox(monitor,'Monitor screen frame',[534,300,4],[0,480,18],graphite);
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1000;
  screenCanvas.height = 560;
  const ctx = screenCanvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0,0,1000,560);
  gradient.addColorStop(0,'#53385d');
  gradient.addColorStop(.5,'#182c50');
  gradient.addColorStop(1,'#0c172e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,1000,560);
  ctx.strokeStyle = '#5df2df';
  ctx.globalAlpha = .72;
  ctx.lineWidth = 3;
  for(let i=0;i<9;i++) {
    ctx.beginPath();
    ctx.moveTo(80+i*20,390+i*9);
    ctx.lineTo(920-i*20,390+i*9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.font = '900 100px Arial';
  ctx.fillStyle = '#f6eafa';
  ctx.textAlign = 'center';
  ctx.fillText('MiXO',500,230);
  ctx.font = '900 150px Arial';
  ctx.fillStyle = '#5df2df';
  ctx.fillText('6',680,240);
  ctx.font = '700 25px monospace';
  ctx.fillStyle = '#f06ba7';
  ctx.fillText('NO SLEEP CLUB / ONLINE',500,290);
  const texture = new THREE.CanvasTexture(screenCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const display = new THREE.Mesh(new THREE.PlaneGeometry(522,288),new THREE.MeshBasicMaterial({map:texture}));
  display.position.set(0,480,21);
  monitor.add(display);
  addBox(monitor,'Monitor lower bezel',[560,30,30],[0,312,0],black);
  addBox(monitor,'Monitor status led',[120,3,3],[0,300,18],cyan,{castShadow:false});
  addCylinder(monitor,'Monitor neck',13,17,84,[0,267,-2],graphite,24);
  addBox(monitor,'Monitor stand',[200,16,96],[0,225,-8],graphite);
}

function makeComputer() {
  const pc = clickable('RTX 4070 Ti PC','pc',[480,420,-80]);
  addBox(pc,'PC case body',[300,450,300],[0,0,0],material('#101522',.32,.72));
  addBox(pc,'PC rear panel',[282,430,10],[0,0,-150],material('#171d2d',.5,.5));
  addBox(pc,'PC glass panel',[282,430,7],[0,0,153],glass,{castShadow:false});
  for(const x of [-145,145]) addBox(pc,'PC glass rail',[12,450,18],[x,0,145],graphite);
  for(const y of [-220,220]) addBox(pc,'PC glass rail',[300,12,18],[0,y,145],graphite);

  const board = new THREE.Group();
  board.name = 'Motherboard';
  pc.add(board);
  addBox(board,'Motherboard PCB',[218,350,10],[-5,0,-135],material('#172b2e',.6,.24));
  addBox(board,'CPU socket frame',[82,82,13],[-70,92,-124],graphite);
  addBox(board,'CPU IHS',[62,62,7],[-70,92,-114],silver);
  addBox(board,'CPU die',[44,44,3],[-70,92,-109],material('#3c627f',.28,.4,'#163e67',.5));
  addBox(board,'CPU socket retention arm',[7,76,6],[-111,92,-108],silver);
  addBox(board,'CPU socket top clamp',[76,7,6],[-70,133,-108],silver);
  addBox(board,'CPU socket bottom clamp',[76,7,6],[-70,51,-108],silver);
  addBox(board,'CPU nameplate',[43,12,2],[-70,92,-105],material('#dce5ef',.25,.7));
  for(let i=0;i<8;i++) addBox(board,'VRM heatsink fin '+i,[5,84,18],[-135+i*10,95,-116],silver);
  for(let i=0;i<6;i++) addBox(board,'VRM power stage '+i,[17,23,12],[-143+i*12,32,-119],material('#222d3b',.32,.68));
  for(let i=0;i<4;i++) addCylinder(board,'Solid state capacitor '+i,9,9,19,[-140+i*18,-24,-118],material('#222735',.24,.55),20,[Math.PI/2,0,0]);
  for(let i=0;i<2;i++) {
    addBox(board,'DDR5 RAM module '+i,[18,128,14],[34+i*29,95,-119],graphite);
    addBox(board,'DDR5 RGB strip '+i,[10,112,3],[34+i*29,95,-110],i?pink:cyan,{castShadow:false});
  }
  addBox(board,'M2 NVMe module',[104,34,7],[-32,-32,-119],material('#343c4f',.4,.55));
  addBox(board,'M2 NVMe thermal cover',[112,42,5],[-32,-32,-111],graphite);
  addBox(board,'M2 NVMe label',[54,14,2],[-32,-32,-107],material('#a9b5c5',.25,.5));
  addCylinder(board,'M2 anchor screw',4,4,5,[20,-32,-105],silver,16,[Math.PI/2,0,0]);
  addBox(board,'Chipset heatsink',[65,54,10],[74,-88,-119],silver);
  addBox(board,'Chipset top plate',[49,38,3],[74,-88,-112],graphite);
  addBox(board,'Chipset red accent',[27,3,2],[74,-88,-109],pink,{castShadow:false});
  addBox(board,'PCIe reinforced slot',[140,13,14],[-4,-148,-119],material('#2a3447',.3,.7));
  addBox(board,'PCIe secondary slot',[110,8,10],[38,-184,-119],graphite);
  addBox(board,'PCIe gold contacts',[128,3,4],[-4,-156,-108],material('#d9b36b',.25,.84));
  addBox(board,'Motherboard rear IO shroud',[38,75,27],[-130,-112,-122],material('#303a4b',.32,.62));
  for(let i=0;i<5;i++) addBox(board,'PCB trace '+i,[3,88,2],[-92+i*12,-35,-108],i%2?pink:cyan,{castShadow:false});
  for(let i=0;i<12;i++) addBox(board,'Motherboard port '+i,[7,14,7],[-106+i*18,-188,-118],i%2?cyan:silver);

  addBox(pc,'GPU shroud',[244,118,92],[0,-116,-45],material('#171d2b',.3,.68));
  addBox(pc,'GPU backplate',[236,108,8],[0,-116,6],material('#232c3c',.25,.8));
  addBox(pc,'GPU brand strip',[184,8,4],[0,-70,11],material('#ff415c',.26,.6,'#a20c2a',1.25),{castShadow:false});
  addBox(pc,'GPU PCIe edge connector',[168,8,8],[0,-187,-86],material('#cfac64',.24,.82));
  for(let i=0;i<6;i++) addBox(pc,'GPU backplate vent '+i,[5,34,2],[-90+i*36,-116,12],silver,{castShadow:false});
  for(let i=0;i<8;i++) addBox(pc,'GPU heat fin '+i,[5,95,24],[-92+i*26,-116,-5],silver);

  for(let i=0;i<3;i++) {
    const fan = new THREE.Group();
    fan.name = 'GPU fan rotor '+(i+1);
    fan.position.set(-80+i*80,-116,63);
    pc.add(fan);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(42,5,12,48),i===1?pink:cyan);
    fan.add(ring);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(36,36,8,40),material('#1d2434',.24,.62));
    base.rotation.x = Math.PI/2;
    fan.add(base);
    for(let b=0;b<7;b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(15,38,5),material('#68788e',.28,.56));
      const angle = b*Math.PI*2/7;
      blade.position.set(Math.cos(angle)*17,Math.sin(angle)*17,6);
      blade.rotation.z = angle+.38;
      fan.add(blade);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(11,11,11,32),silver);
    hub.rotation.x = Math.PI/2;
    hub.position.z = 9;
    fan.add(hub);
    const core = new THREE.Mesh(new THREE.CircleGeometry(5,24),i===1?pink:cyan);
    core.position.z = 15;
    fan.add(core);
    fanRotors.push(fan);
  }

  addBox(pc,'GPU power connector',[34,22,18],[100,-65,30],material('#d0b57d',.35,.8));
  const cableMaterial = material('#222735',.45,.25);
  for(let i=0;i<3;i++) {
    const points = [
      new THREE.Vector3(100+i*9,-65,34),
      new THREE.Vector3(128+i*10,-20,28),
      new THREE.Vector3(122+i*10,28,8),
      new THREE.Vector3(96+i*10,64,-24)
    ];
    const curve = new THREE.CatmullRomCurve3(points);
    pc.add(new THREE.Mesh(new THREE.TubeGeometry(curve,24,4,8,false),cableMaterial));
  }
  addBox(pc,'Case bottom RGB',[270,5,4],[0,-215,157],pink,{castShadow:false});
  addBox(pc,'Case top RGB',[270,5,4],[0,215,157],cyan,{castShadow:false});
}

function makeKeyboardMouse() {
  const keyboard = clickable('Mechanical Keyboard','keyboard',[-70,0,80]);
  addBox(keyboard,'Keyboard body',[470,24,150],[0,318,0],material('#151c2d',.32,.56));
  const geometry = new THREE.BoxGeometry(24,12,22);
  const keys = new THREE.InstancedMesh(geometry,material('#46546f',.35,.3),52);
  const dummy = new THREE.Object3D();
  let index = 0;
  for(let row=0;row<4;row++) {
    for(let col=0;col<13;col++) {
      dummy.position.set(-210+col*35,336,-50+row*31);
      dummy.updateMatrix();
      keys.setMatrixAt(index,dummy.matrix);
      keys.setColorAt(index,new THREE.Color((row+col)%8===0?'#e56ba9':((row+col)%5===0?'#5df2df':'#46546f')));
      index++;
    }
  }
  keys.instanceMatrix.needsUpdate = true;
  keyboard.add(keys);

  const mouse = clickable('Gaming Mouse','keyboard',[275,0,70]);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1,32,24),material('#22283a',.3,.45));
  body.scale.set(35,12,57);
  body.position.set(0,326,0);
  mouse.add(body);
  const scroll = new THREE.Mesh(new THREE.TorusGeometry(7,2.4,8,24),cyan);
  scroll.position.set(0,338,-6);
  mouse.add(scroll);
  addBox(mouse,'Mouse seam',[2,3,42],[0,338,15],pink,{castShadow:false});
}

function makeAudioObjects() {
  const headset = clickable('Headset Station','audio',[-360,0,95]);
  addCylinder(headset,'Headset stand base',42,42,12,[0,314,0],graphite,32);
  addCylinder(headset,'Headset stand stem',7,7,110,[0,374,0],silver,20);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(62,9,12,48,Math.PI),graphite);
  arc.rotation.z = Math.PI;
  arc.position.set(0,450,0);
  headset.add(arc);
  for(const x of [-60,60]) {
    addBox(headset,'Headset ear cup',[42,76,45],[x,425,0],graphite);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(26,4,10,32),x<0?pink:cyan);
    ring.position.set(x,425,24);
    headset.add(ring);
  }

  [[-610,310,-150],[650,310,-150]].forEach((pos,i) => {
    const speaker = clickable(i?'Right Speaker':'Left Speaker','audio',pos);
    addBox(speaker,'Speaker cabinet',[126,130,92],[0,0,0],material('#131928',.42,.4));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(42,5,12,42),i?cyan:pink);
    ring.position.z = 48;
    speaker.add(ring);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(33,38,15,40),material('#303a50',.3,.35));
    cone.rotation.x = Math.PI/2;
    cone.position.z = 47;
    speaker.add(cone);
    addSphere(speaker,'Speaker dome',13,[0,0,57],silver);
  });

  const mic = clickable('Studio Microphone','audio',[240,0,130]);
  addCylinder(mic,'Microphone base',36,36,12,[0,315,0],graphite);
  addCylinder(mic,'Microphone stand',5,5,160,[0,390,0],silver);
  const boom = addBox(mic,'Microphone boom',[15,160,14],[45,470,0],silver);
  boom.rotation.z = -.42;
  addCylinder(mic,'Microphone capsule',18,18,72,[95,520,0],black,28,[0,0,Math.PI/2]);
  const micRing = new THREE.Mesh(new THREE.TorusGeometry(22,3,10,36),cyan);
  micRing.position.set(95,520,38);
  mic.add(micRing);

  const controller = clickable('Wireless Gamepad','games',[410,0,-395]);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1,32,20),material('#252a3d',.35,.4));
  shell.scale.set(95,31,56);
  shell.position.y = 324;
  controller.add(shell);
  addBox(controller,'Controller Dpad vertical',[9,31,8],[-36,346,10],silver);
  addBox(controller,'Controller Dpad horizontal',[31,9,8],[-36,346,10],silver);
  for(let i=0;i<4;i++) addSphere(controller,'Controller face button',7,[38+(i%2)*18,343+Math.floor(i/2)*15,20],i%2?pink:cyan,16);
}

function makeChairDecor() {
  const chair = clickable('Gaming Chair','chair',[160,0,430]);
  addBox(chair,'Chair seat',[280,52,240],[0,165,0],material('#25243d',.8,.05));
  addBox(chair,'Chair back',[280,340,75],[0,360,-78],material('#191d31',.78,.05));
  addBox(chair,'Chair left piping',[8,285,8],[-126,360,-35],pink);
  addBox(chair,'Chair right piping',[8,285,8],[126,360,-35],cyan);
  addBox(chair,'Chair cushion accent',[210,12,16],[0,205,118],material('#604367',.8,.05));
  addCylinder(chair,'Chair gas lift',13,13,120,[0,95,0],silver);
  addCylinder(chair,'Chair base hub',29,29,18,[0,34,0],graphite);
  for(let i=0;i<5;i++) {
    const angle = i*Math.PI*2/5;
    const leg = addBox(chair,'Chair star base',[110,12,18],[Math.cos(angle)*52,25,Math.sin(angle)*52],graphite);
    leg.rotation.y = -angle;
    addSphere(chair,'Chair caster',12,[Math.cos(angle)*105,17,Math.sin(angle)*105],black,16);
  }

  const plant = clickable('Plant Corner','profile',[-665,0,330]);
  addCylinder(plant,'Plant pot',50,42,78,[0,40,0],material('#704f7b',.8,.02));
  for(let i=0;i<8;i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(22,180,8),material(i%2?'#346b70':'#3e8983',.8,.02));
    const angle = i*Math.PI*2/8;
    leaf.position.set(Math.cos(angle)*32,160,Math.sin(angle)*28);
    leaf.rotation.z = Math.cos(angle)*.35;
    leaf.rotation.x = Math.sin(angle)*.28;
    plant.add(leaf);
  }

  const shelf = clickable('Collectibles Shelf','profile',[220,0,-650]);
  addBox(shelf,'Wall shelf',[510,18,110],[0,710,0],material('#28233d',.42,.35));
  for(let i=0;i<5;i++) {
    addBox(shelf,'Collectible book',[28,110+(i%2)*22,58],[-190+i*88,770,0],material(['#744b77','#405a73','#8e5b7b','#4a777b','#66547e'][i],.6,.1));
  }
}

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  } catch(error) {
    fallback.hidden = false;
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
  renderer.setSize(window.innerWidth,window.innerHeight,false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  scene.background = new THREE.Color('#161326');
  scene.fog = new THREE.FogExp2('#161326',0.00034);

  camera = new THREE.PerspectiveCamera(42,window.innerWidth/window.innerHeight,1,4000);
  camera.position.set(0,760,2300);
  controls = new OrbitControls(camera,renderer.domElement);
  controls.target.set(0,420,-65);
  controls.enableDamping = true;
  controls.dampingFactor = .06;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minDistance = 900;
  controls.maxDistance = 2550;
  controls.minPolarAngle = .95;
  controls.maxPolarAngle = 1.45;
  controls.minAzimuthAngle = -.55;
  controls.maxAzimuthAngle = .55;
  controls.update();
  roomCameraPosition=camera.position.clone();roomCameraTarget=controls.target.clone();

  ambientLight = new THREE.HemisphereLight('#d8d6ff','#252033',1.35);
  scene.add(ambientLight);
  dayLight = new THREE.DirectionalLight('#fff0e0',1.8);
  dayLight.position.set(-520,1050,450);
  dayLight.castShadow = true;
  dayLight.shadow.mapSize.set(1024,1024);
  dayLight.shadow.camera.left = -1200;
  dayLight.shadow.camera.right = 1200;
  dayLight.shadow.camera.top = 1200;
  dayLight.shadow.camera.bottom = -1200;
  scene.add(dayLight);

  windowGlow = new THREE.PointLight('#d88bbb',4.5,1100,1.6);
  windowGlow.position.set(-470,540,-420);
  scene.add(windowGlow);
  monitorGlow = new THREE.PointLight('#67e6de',3.3,720,1.7);
  monitorGlow.position.set(-100,480,-175);
  scene.add(monitorGlow);
  pcGlow = new THREE.PointLight('#e65f9f',3.6,650,1.7);
  pcGlow.position.set(480,420,70);
  scene.add(pcGlow);
  deskGlow = new THREE.PointLight('#ffdbab',3.2,470,1.7);
  deskGlow.position.set(600,450,120);
  scene.add(deskGlow);
  shelfGlow = new THREE.PointLight('#55dacf',2.5,650,1.8);
  shelfGlow.position.set(220,710,-480);
  scene.add(shelfGlow);

  makeRoom();
  makeDesk();
  makeMonitor();
  makeComputer();
  makeKeyboardMouse();
  makeAudioObjects();
  makeChairDecor();

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  renderer.domElement.addEventListener('pointermove',onPointerMove);
  renderer.domElement.addEventListener('pointerdown',onPointerDown);
  window.addEventListener('resize',onResize);
  return true;
}

function onResize() {
  if(!renderer||!camera)return;
  camera.aspect = window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth,window.innerHeight,false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
}

function pointFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX-rect.left)/rect.width)*2-1;
  pointer.y = -((event.clientY-rect.top)/rect.height)*2+1;
}

function findClickable(object) {
  let current = object;
  while(current) {
    if(current.userData && current.userData.section)return current;
    current = current.parent;
  }
  return null;
}

function onPointerMove(event) {
  if(!state.started||panel.classList.contains('is-open'))return;
  pointFromEvent(event);
  raycaster.setFromCamera(pointer,camera);
  const intersections = raycaster.intersectObjects(scene.children,true);
  const target = intersections.length ? findClickable(intersections[0].object) : null;
  const section = target ? target.userData.section : '';
  if(section!==hoverSection) {
    hoverSection = section;
    $('hint-copy').textContent = target
      ? 'CLICK / '+String(target.userData.label||target.name).toUpperCase()
      : 'CLICK AN OBJECT TO EXPLORE / روی وسایل کلیک کن';
    canvas.style.cursor = target ? 'pointer' : 'grab';
  }
}

function onPointerDown(event) {
  if(!state.started||panel.classList.contains('is-open'))return;
  pointFromEvent(event);
  raycaster.setFromCamera(pointer,camera);
  const intersections = raycaster.intersectObjects(scene.children,true);
  if(!intersections.length)return;
  const target = findClickable(intersections[0].object);
  if(target)openSection(target.userData.section,target);
}

function setLighting(isNight) {
  state.night = isNight;
  $('day-mode').classList.toggle('is-active',!isNight);
  $('night-mode').classList.toggle('is-active',isNight);
  scene.background.set(isNight?'#090d1d':'#161326');
  scene.fog.color.set(isNight?'#090d1d':'#161326');
  ambientLight.intensity = isNight?1.08:1.35;
  dayLight.intensity = isNight?.72:2.25;
  ceilingLights.forEach((light,index)=>{light.intensity=isNight?(index%2===0?28:3.3):(index%2===0?13:2.1)});
  windowGlow.color.set(isNight?'#637fe5':'#d88bbb');
  windowGlow.intensity = isNight?6.1:4.5;
  monitorGlow.intensity = isNight?5:3.3;
  pcGlow.intensity = isNight?6.2:4.2;
  pcGlow.color.set(isNight?'#ff3e58':'#e65f9f');
  deskGlow.intensity = isNight?5.5:4.0;
  shelfGlow.intensity = isNight?4.6:3.0;
  sunObject.visible = !isNight;
  moonObject.visible = isNight;
  windowMaterial.map = isNight?nightTexture:dayTexture;
  windowMaterial.needsUpdate = true;
  showToast(isNight?'NIGHT MODE / چراغ‌ها روشن‌تر شدند':'DAY MODE / حالت روز');
}

function gamesMarkup() {
  const cards = games.map((game,index)=>{
    const cover = game.app ? 'https://cdn.cloudflare.steamstatic.com/steam/apps/'+game.app+'/header.jpg' : '';
    const artwork = cover ? '<img src="'+cover+'" alt="'+game.name+' cover" loading="lazy">' : '<div class="game-placeholder">+</div>';
    const link = game.app ? 'https://store.steampowered.com/app/'+game.app+'/' : 'https://store.steampowered.com/';
    return '<a class="rack-card" style="--angle:'+(index*45)+'deg" href="'+link+'" target="_blank" rel="noopener">'+artwork+'<span class="rack-number">0'+(index+1)+'</span><span class="rack-title">'+game.name+'</span><small>'+game.tag+'</small></a>';
  }).join('');
  return '<div class="rack-intro"><span class="eyebrow">GAME VAULT / 08 TITLES</span><p>DRAG TO ROTATE THE COLLECTION / با ماوس بچرخون</p></div><div class="game-rack-stage" id="game-rack-stage"><div class="rack-glow"></div><div class="game-rack" id="game-rack">'+cards+'</div><div class="rack-floor"></div></div><div class="rack-foot"><span>MiXO 6 · ROTATING GAME DISPLAY</span><span>CLICK A COVER TO OPEN STEAM ↗</span></div>';
}

function statsMarkup(items) {
  return '<div class="stats-grid">'+items.map(item=>'<div class="stat-tile"><small>'+item[0]+'</small><strong>'+item[1]+'</strong></div>').join('')+'</div>';
}

function visualMarkup(kind,label) {
  let art = '<div class="orb"></div>';
  if(kind==='pc') {
    art = '<div class="pc-exploded"><div class="pc-motherboard"><div class="pc-io"></div><div class="pc-vrm">'+Array.from({length:6},()=>'<i></i>').join('')+'</div><div class="pc-cpu"><b>INTEL</b><small>i5-14600KF</small></div><div class="pc-ram">'+Array.from({length:2},()=>'<i></i>').join('')+'</div><div class="pc-m2"><b>NVMe</b></div><div class="pc-chipset">Z790</div><div class="pc-pcie"></div><div class="pc-gpu"><b>RTX 4070 Ti</b><div class="pc-fan-bank">'+Array.from({length:3},()=>'<i class="pc-fan-real"><i></i></i>').join('')+'</div></div><div class="pc-contacts"></div></div><div class="pc-part-label pc-cpu-label">CPU / 14TH GEN</div><div class="pc-part-label pc-ram-label">DDR5 / 6000 MHz</div><div class="pc-part-label pc-gpu-label">TRIPLE FAN GPU</div></div>';
  } else if(kind==='games') art = '';
  else if(kind==='project') art = '<div class="workshop-visual"><div class="gear-wheel gear-wheel-large">⚙</div><div class="gear-core">RTX<br>LAB</div><span class="gear-orbit"></span></div>';
  else if(kind==='profile') art = '<div class="player-visual"><div class="player-emblem">M<span>6</span></div><div class="player-wave">'+Array.from({length:22},(_,i)=>'<i style="--h:'+(15+(i*19)%48)+'px"></i>').join('')+'</div><div class="player-online"><i></i> PLAYER ONLINE</div></div>';
  else if(kind==='audio') art = '<div class="vinyl"></div>';
  else if(kind==='keyboard') art = '<div class="keygrid">'+Array.from({length:4},()=>'<div class="keyrow">'+Array.from({length:10},()=>'<i class="keycap"></i>').join('')+'</div>').join('')+'</div>';
  return '<div class="panel-visual"><div class="panel-art">'+art+'</div><div class="visual-tag">'+label+'</div></div>';
}

function openSection(section,clickedTarget=null) {
  state.stage = Math.max(0,stages.indexOf(section));
  const titles = {
    games:['OBJECT 01 // MONITOR','GAME <em>VAULT</em>','THE GAMES I KEEP COMING BACK TO.','SELECTED / 08'],
    pc:['OBJECT 02 // THE RIG','THE <em>RIG</em>','BUILT TO PLAY. BUILT TO LAST.','RTX / INTEL / DDR5'],
    audio:['OBJECT 03 // SOUND SYSTEM','SOUND <em>ROOM</em>','HEADPHONES ON. WORLD OFF.','NOW PLAYING / YOUR PICK'],
    profile:['OBJECT 04 // PLAYER','PLAYER <em>FILE</em>','HAMID MIXO · ONLINE','NO SLEEP CLUB'],
    keyboard:['OBJECT 05 // CONTROLS','INPUT <em>ZONE</em>','EVERY CLICK COUNTS.','KEYBOARD / MOUSE'],
    chair:['OBJECT 06 // THE SEAT','PLAYER <em>STATION</em>','LOCK IN. GET COMFORTABLE.','READY / 24-7'],
    project:['SIDE QUEST // CURRENT BUILD','THE <em>WORKSHOP</em>','CURRENTLY IN DEVELOPMENT.','WORK IN PROGRESS'],
    rate:['SIDE QUEST // FEEDBACK','RATE THE <em>HIDEOUT</em>','DROP A SCORE. NO PRESSURE.','COMMUNITY SCORE']
  };
  const title = titles[section] || titles.profile;
  $('panel-kicker').textContent = title[0];
  $('panel-title').innerHTML = title[1];
  $('panel-subtitle').textContent = title[2];
  $('panel-footnote').textContent = title[3];
  panelContent.classList.toggle('single',section==='games');

  let main = '';
  let visual = '';
  if(section==='games') {
    main = gamesMarkup();
    visual = '';
  } else if(section==='pc') {
    main = '<div class="hardware-grid">'+statsMarkup([
      ['GPU','RTX 4070 Ti'],['CPU','i5-14600KF'],['MEMORY','64 GB DDR5'],
      ['RAM SPEED','6000 MHz'],['CS2 RANK','15,000'],['R6 RANK','GOLD']
    ])+'</div><div class="pill-row"><span class="pill">TRIPLE FAN</span><span class="pill">NVMe</span><span class="pill">DDR5</span><span class="pill">PCIe</span></div>';
    visual = visualMarkup('pc','MOTHERBOARD / LIVE CIRCUITS');
  } else if(section==='audio') {
    main = '<div class="track-list">'+
      '<div class="track-row"><div class="track-disc"></div><div><b>XWHISKY × Pidar — Melatonin</b><small>APPLE MUSIC / TRACK 01</small></div><button data-music="melatonin">PLAY</button></div>'+
      '<div class="track-row"><div class="track-disc"></div><div><b>Gucciflame — TOXIC LUV</b><small>SPOTIFY / TRACK 02</small></div><button data-music="toxic">PLAY</button></div>'+
      '<div class="track-row"><div class="track-disc"></div><div><b>Naro — 30imps</b><small>SOUNDCLOUD / YOUR LINK</small></div><button data-music="naro">PLAY</button></div>'+
      '<div class="track-row"><div class="track-disc"></div><div><b>Dige Luvi Ni — Frazi Boi</b><small>AMAZON MUSIC / CATALOG</small><a href="https://music.amazon.com/artists/B0CLY13KC2/frazi-boi" target="_blank" rel="noopener">OPEN ↗</a></div></div>'+
      '</div><iframe class="music-embed" id="music-embed" title="Music player" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>';
    visual = visualMarkup('audio','AUDIO / LIVE FREQUENCIES');
  } else if(section==='profile') {
    main = '<div class="player-dashboard"><div class="player-metric hero-metric"><small>CS2 PREMIER RATING</small><strong data-count="15000">0</strong><div class="metric-meter"><i></i></div><span>COMPETITIVE / PREMIER</span></div><div class="player-metric gold-metric"><small>RAINBOW SIX</small><strong>GOLD</strong><span>RANK STATUS</span></div><div class="player-metric ping-metric"><small>AVERAGE PING</small><strong>110–220 <em>ms</em></strong><div class="ping-bars">'+Array.from({length:18},(_,i)=>'<i style="--i:'+i+';--h:'+((i%5)*3+7)+'px"></i>').join('')+'</div></div><div class="player-metric online-metric"><small>PLAYER STATUS</small><strong><i></i> ONLINE</strong><span>NO SLEEP CLUB</span></div></div><div class="pill-row"><span class="pill">CS2</span><span class="pill">R6</span><span class="pill">RUST</span><span class="pill">BF6</span><span class="pill">ARENA BREAKOUT</span><span class="pill">VICTORIA 3</span><span class="pill">GTA ONLINE</span></div><div class="profile-links"><a href="https://steamcommunity.com/id/MIXO6/" target="_blank" rel="noopener">STEAM PROFILE ↗</a><a href="https://instagram.com/HAMID_MIXO" target="_blank" rel="noopener">INSTAGRAM ↗</a></div><div class="age-line">AGE: NONE OF YOUR BUSINESS.</div>';
    visual = visualMarkup('profile','HAMID MIXO / ONLINE');
  } else if(section==='keyboard') {
    main = statsMarkup([['KEYBOARD','MECHANICAL'],['MOUSE','GAMING'],['INPUT','LOW LATENCY'],['SETUP','MiXO 6']]);
    visual = visualMarkup('keyboard','PRECISION / CONTROL');
  } else if(section==='chair') {
    main = statsMarkup([['MODE','LOCKED IN'],['COMFORT','MAX'],['SESSION','NIGHT SHIFT'],['CLUB','NO SLEEP']]);
    visual = visualMarkup('chair','PLAYER STATION / READY');
  } else if(section==='project') {
    main = '<div class="workshop-card"><div class="workshop-status"><span class="live-dot"></span> PROJECT STATUS / IN PROGRESS</div><div class="workshop-gear-scene"><div class="gear-wheel gear-wheel-main">⚙</div><div class="gear-wheel gear-wheel-small">⚙</div><div class="gear-core">RTX<br>GAME</div></div><h3 dir="rtl">کارگران مشغول کارند!</h3><p>این پروژه هنوز در حال ساخته‌شدن و آزمایش است. به‌زودی خبرهای بیشتری می‌رسد.</p><a class="project-cta" href="https://rtx-game.rtx-game.workers.dev/" target="_blank" rel="noopener"><span class="cta-gear">⚙</span><span>ورود به پروژه RTX GAME</span><b>↗</b></a><small class="workshop-foot">BUILD / TEST / IMPROVE — REPEAT</small></div>';
    visual = visualMarkup('project','BUILD / TEST / REPEAT');
  } else if(section==='rate') {
    main = '<div class="project-card"><span class="eyebrow">YOUR SCORE</span><div id="rate-value" class="rating-value">— <small>/ 5</small></div><div class="rating-stars">'+[1,2,3,4,5].map(n=>'<button type="button" data-rating="'+n+'" aria-label="Rate '+n+' out of 5">★</button>').join('')+'</div><label class="name-label" for="rating-name">YOUR NAME <span>/ OPTIONAL</span></label><input id="rating-name" class="inline-input" maxlength="24" placeholder="Name (optional)"><button class="main-action" id="submit-rating">SUBMIT RATING ↗</button><p class="panel-subnote" id="rating-note">Saved only in this browser.</p></div>';
    visual = visualMarkup('profile','SIDE QUEST / FEEDBACK');
  }

  panelContent.innerHTML = '<div class="panel-main">'+main+'</div>'+visual;
  panel.classList.remove('is-open');
  panel.classList.add('is-preparing');
  panel.setAttribute('aria-hidden','false');
  const revealPanel=()=>{panel.classList.remove('is-preparing');panel.classList.add('is-open');};
  if(clickedTarget&&camera&&controls){
    const focus=clickedTarget.getWorldPosition(new THREE.Vector3());
    const offsets={games:480,pc:0,audio:390,profile:300,keyboard:325,chair:355,project:700};
    focus.y+=offsets[section]??300;
    const direction=camera.position.clone().sub(controls.target).normalize();
    const approach=focus.clone().add(direction.multiplyScalar(1120));
    transitionCamera(approach,focus,880,revealPanel);
  } else revealPanel();
  if(section==='profile') animateProfileCounters();
  $('stage-number').textContent = String(state.stage+1).padStart(2,'0');
  $('stage-name').textContent = stageLabels[state.stage] || 'THE ROOM';
  document.querySelectorAll('.nav-chip').forEach(button=>button.classList.toggle('is-active',Number(button.dataset.stage)===state.stage));
  wirePanel();
}

function wirePanel() {
  const rackStage=$('game-rack-stage');
  const rack=$('game-rack');
  if(rackStage&&rack){
    rackStage.addEventListener('pointerdown',event=>{
      rackDragging=true;rackDragMoved=0;rackDragStart={x:event.clientX,y:event.clientY,rotation:rackRotation,tilt:rackTilt};
      rackStage.classList.add('is-dragging');rackStage.setPointerCapture?.(event.pointerId);
    });
    rackStage.addEventListener('pointermove',event=>{
      if(!rackDragging||!rackDragStart)return;
      const dx=event.clientX-rackDragStart.x,dy=event.clientY-rackDragStart.y;
      rackDragMoved=Math.max(rackDragMoved,Math.abs(dx)+Math.abs(dy));
      rackRotation=rackDragStart.rotation+dx*.008;rackTilt=Math.max(-.35,Math.min(.22,rackDragStart.tilt-dy*.0025));
      rack.style.transform='translate(-50%,-50%) rotateX('+rackTilt+'rad) rotateY('+rackRotation+'rad)';
    });
    const releaseRack=()=>{if(!rackDragging)return;rackDragging=false;rackSuppressClick=rackDragMoved>8;rackStage.classList.remove('is-dragging');};
    rackStage.addEventListener('pointerup',releaseRack);rackStage.addEventListener('pointercancel',releaseRack);
    rackStage.addEventListener('click',event=>{if(rackSuppressClick){event.preventDefault();event.stopPropagation();rackSuppressClick=false;}},true);
  }
  panelContent.querySelectorAll('[data-music]').forEach(button=>{
    button.addEventListener('click',()=>{
      const track = music[button.dataset.music];
      const frame = $('music-embed');
      if(!track||!frame)return;
      frame.src = track.url;
      $('panel-subtitle').textContent = 'NOW LOADING / '+track.title.toUpperCase();
      showToast('LOADING / '+track.title.toUpperCase());
    });
  });
  panelContent.querySelectorAll('[data-rating]').forEach(button=>{
    button.addEventListener('click',()=>{
      state.rating = Number(button.dataset.rating);
      $('rate-value').innerHTML = state.rating+' <small>/ 5</small>';
      panelContent.querySelectorAll('[data-rating]').forEach(star=>star.classList.toggle('is-selected',Number(star.dataset.rating)<=state.rating));
    });
  });
  const submit = $('submit-rating');
  if(submit) submit.addEventListener('click',()=>{
    if(!state.rating) {
      $('rating-note').textContent = 'PICK A STAR FIRST.';
      return;
    }
    const record = {score:state.rating,name:$('rating-name').value.trim()};
    try { localStorage.setItem('mixo6-rating',JSON.stringify(record)); } catch(error) {}
    $('rating-note').textContent = 'THANKS / RATING SAVED ON THIS DEVICE.';
  });
}

function closePanel() {
  panel.classList.remove('is-open','is-preparing');
  panel.setAttribute('aria-hidden','true');
  cameraTransition=null;
  if(camera&&controls&&roomCameraPosition&&roomCameraTarget) transitionCamera(roomCameraPosition,roomCameraTarget,720,()=>{controls.enabled=true;});
  state.stage = 0;
  $('stage-number').textContent = '01';
  $('stage-name').textContent = 'THE ROOM';
  document.querySelectorAll('.nav-chip').forEach(button=>button.classList.toggle('is-active',button.dataset.stage==='0'));
}

function goStage(index) {
  const next = (index+stages.length)%stages.length;
  state.stage = next;
  if(next===0) {
    closePanel();
    return;
  }
  openSection(stages[next]);
}

function startExperience() {
  const visitor = $('visitor-name').value.trim();
  try { localStorage.setItem('mixo6-name',visitor); } catch(error) {}
  state.visitor = visitor;
  state.started = true;
  $('welcome-screen').classList.add('is-hidden');
  if(visitor) $('.brand-sub').textContent = 'WELCOME, '+visitor.toUpperCase()+' / NO SLEEP CLUB';
  showToast('WELCOME TO THE HIDEOUT');
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(),.04);
  if(!reduceMotion) fanRotors.forEach((fan,index)=>{
    fan.rotation.z += delta*(index===1?-8:7.2);
  });
  if(cameraTransition&&camera&&controls){
    const move=cameraTransition;const t=Math.min(1,(performance.now()-move.started)/move.duration);const eased=t*t*(3-2*t);
    camera.position.lerpVectors(move.fromPosition,move.toPosition,eased);controls.target.lerpVectors(move.fromTarget,move.toTarget,eased);
    if(t>=1){cameraTransition=null;controls.enabled=true;if(move.onComplete)move.onComplete();}
  }
  const rack=$('game-rack');
  if(rack){if(!rackDragging&&!reduceMotion&&panel.classList.contains('is-open'))rackRotation+=delta*.12;rack.style.transform='translate(-50%,-50%) rotateX('+rackTilt+'rad) rotateY('+rackRotation+'rad)';}
  if(controls)controls.update();
  if(renderer&&scene&&camera)renderer.render(scene,camera);
}

function initControls() {
  $('start-button').addEventListener('click',startExperience);
  $('day-mode').addEventListener('click',()=>setLighting(false));
  $('night-mode').addEventListener('click',()=>setLighting(true));
  $('back-button').addEventListener('click',closePanel);
  $('home-button').addEventListener('click',()=>goStage(0));
  $('rate-shortcut').addEventListener('click',()=>{
    startExperience();
    openSection('rate');
  });
  document.querySelectorAll('.nav-chip').forEach(button=>{
    button.addEventListener('click',()=>goStage(Number(button.dataset.stage)));
  });
  $('visitor-name').addEventListener('keydown',event=>{
    if(event.key==='Enter')startExperience();
  });
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape') {
      closePanel();
      return;
    }
    if(!state.started)return;
    if(event.key==='ArrowDown'||event.key==='PageDown')goStage(state.stage+1);
    if(event.key==='ArrowUp'||event.key==='PageUp')goStage(state.stage-1);
  });
  let touchStart = 0;
  window.addEventListener('touchstart',event=>{
    touchStart = event.changedTouches[0].clientY;
  },{passive:true});
  window.addEventListener('touchend',event=>{
    if(!state.started)return;
    const delta = touchStart-event.changedTouches[0].clientY;
    if(Math.abs(delta)>55)goStage(state.stage+(delta>0?1:-1));
  },{passive:true});
  window.addEventListener('wheel',event=>{
    if(!state.started)return;
    if(Math.abs(event.deltaY)<20)return;
    const now = performance.now();
    if(now-state.lastWheel<720)return;
    state.lastWheel = now;
    event.preventDefault();
    goStage(state.stage+(event.deltaY>0?1:-1));
  },{passive:false});
}

function boot() {
  try {
    const savedName = localStorage.getItem('mixo6-name');
    if(savedName)$('visitor-name').value = savedName;
  } catch(error) {}

  let webgl;
  try {
    webgl = new THREE.WebGLRenderer({
      canvas,
      antialias:true,
      alpha:false,
      powerPreference:'high-performance'
    });
  } catch(error) {
    fallback.hidden = false;
    initControls();
    return;
  }
  renderer = webgl;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
  renderer.setSize(window.innerWidth,window.innerHeight,false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  scene.background = new THREE.Color('#161326');
  scene.fog = new THREE.FogExp2('#161326',.00034);
  camera = new THREE.PerspectiveCamera(42,window.innerWidth/window.innerHeight,1,4000);
  camera.position.set(0,760,2300);
  controls = new OrbitControls(camera,renderer.domElement);
  controls.target.set(0,420,-65);
  controls.enableDamping = true;
  controls.dampingFactor = .06;
  controls.enablePan = false;
  controls.minDistance = 900;
  controls.maxDistance = 2550;
  controls.minPolarAngle = .95;
  controls.maxPolarAngle = 1.45;
  controls.minAzimuthAngle = -.55;
  controls.maxAzimuthAngle = .55;
  controls.update();
  roomCameraPosition=camera.position.clone();roomCameraTarget=controls.target.clone();

  ambientLight = new THREE.HemisphereLight('#d8d6ff','#252033',1.35);
  scene.add(ambientLight);
  dayLight = new THREE.DirectionalLight('#fff0e0',1.8);
  dayLight.position.set(-520,1050,450);
  dayLight.castShadow = true;
  dayLight.shadow.mapSize.set(1024,1024);
  dayLight.shadow.camera.left = -1200;
  dayLight.shadow.camera.right = 1200;
  dayLight.shadow.camera.top = 1200;
  dayLight.shadow.camera.bottom = -1200;
  scene.add(dayLight);
  windowGlow = new THREE.PointLight('#d88bbb',4.5,1100,1.6);
  windowGlow.position.set(-470,540,-420);
  scene.add(windowGlow);
  monitorGlow = new THREE.PointLight('#67e6de',3.3,720,1.7);
  monitorGlow.position.set(-100,480,-175);
  scene.add(monitorGlow);
  pcGlow = new THREE.PointLight('#e65f9f',3.6,650,1.7);
  pcGlow.position.set(480,420,70);
  scene.add(pcGlow);
  deskGlow = new THREE.PointLight('#ffdbab',3.2,470,1.7);
  deskGlow.position.set(600,450,120);
  scene.add(deskGlow);
  shelfGlow = new THREE.PointLight('#55dacf',2.5,650,1.8);
  shelfGlow.position.set(220,710,-480);
  scene.add(shelfGlow);

  makeRoom();
  makeDesk();
  makeMonitor();
  makeComputer();
  makeKeyboardMouse();
  makeAudioObjects();
  makeChairDecor();

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  canvas.addEventListener('pointermove',event=>{
    if(!state.started||panel.classList.contains('is-open'))return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX-rect.left)/rect.width)*2-1;
    pointer.y = -((event.clientY-rect.top)/rect.height)*2+1;
    raycaster.setFromCamera(pointer,camera);
    const hits = raycaster.intersectObjects(scene.children,true);
    const target = hits.length?findClickable(hits[0].object):null;
    const section = target?target.userData.section:'';
    if(section!==hoverSection) {
      hoverSection = section;
      $('hint-copy').textContent = target
        ? 'CLICK / '+String(target.userData.label||target.name).toUpperCase()
        : 'CLICK AN OBJECT TO EXPLORE / روی وسایل کلیک کن';
      canvas.style.cursor = target?'pointer':'grab';
    }
  });
  canvas.addEventListener('pointerdown',event=>{
    if(!state.started||panel.classList.contains('is-open'))return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX-rect.left)/rect.width)*2-1;
    pointer.y = -((event.clientY-rect.top)/rect.height)*2+1;
    raycaster.setFromCamera(pointer,camera);
    const hits = raycaster.intersectObjects(scene.children,true);
    if(!hits.length)return;
    const target = findClickable(hits[0].object);
    if(target)openSection(target.userData.section);
  });
  window.addEventListener('resize',()=>{
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth,window.innerHeight,false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
  });

  initControls();
  animate();
}
boot();
