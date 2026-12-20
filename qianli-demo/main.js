import {setupHUD,updateHUD,takePhoto} from './hud.js?v=17';
import { makeRiverAudio } from './river-scene.js?v=16-1214';
import { addCreeks, creekMouths } from './creek.js?v=16-1214';
import { addPaintedLandmarks } from './landmarks.js?v=16-1214';
import * as THREE from './three.module.js';

import { createSkiff } from './skiff.js?v=16-1214';
import { addAtmosphereToMaterial, currentSpeed, flowingWater, makeReflection, setWaterReflection, setupAtmosphere } from './atmosphere.js?v=16-1214';

const element = id => document.getElementById(id);
const stage = element('stage');
const state = {ready:false, x:0, z:0, yaw:0, pitch:0, frames:0, chunks:0, mouseLocked:false, chase:false};
window.demoState = state;
const keys = new Set();
const touchDrive=new THREE.Vector2();
const prefersTouch=matchMedia('(pointer: coarse)');
const storageKey='qianli-voyage-preferences';
const preferenceIds=['fov','quality','reflection','boat','sensitivity','sail-speed','reduced-motion','invert-look','volume'];
const inputKeys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight']);
const stops = ['西端','西段','河谷','主峰','中东段','东段','东端'];
const landmarks=[
  {x:-3.60,radius:.30,label:'河谷 · 两岸村舍'},
  {x:-9.88,radius:.39,label:'西端 · 卷尾题跋'},
  {x:-4.89,radius:.51,label:'西湾 · 溪水入江'},
  {x:-2.38,radius:.66,label:'主峰 · 栈桥与飞瀑'},
  {x:3.82,radius:.63,label:'中段 · 瀑布峡口'},
  {x:5.10,radius:.58,label:'东段 · 江上廊桥'},
  {x:7.68,radius:.63,label:'东湾 · 隔江远望'},
  {x:10.20,radius:.38,label:'东端 · 卷首御题'}
];
const inscriptionStorage='qianli-voyage-inscriptions';
const limit = THREE.MathUtils.clamp;
const textureLoader = new THREE.TextureLoader();
const meshes = new Map();
const materials = new Map();
const repairMeshes = new Set();
const inkMeshes = new Set();
let config, renderer, camera, scene, vessel;
let mixedView=false;
let loadingCount = 0;
let batchFailure = false;
const foregroundWater = new Map();
const horizontalRiver = new Map();
let waterGrain, pigmentTexture, updateAtmosphere, renderReflection, splash, updateCreek;
const riverAudio=makeRiverAudio();
window.voyageAudio=riverAudio;
const velocity=new THREE.Vector2();
let strokePhase=0;
let voyageStart=null;


async function read(url, type) {
  const response = await fetch(url, {cache:'no-cache'});
  if (!response.ok) throw new Error(`载入失败 (${response.status}) · ${url}`);
  return response[type]();
}

const solidLand=new THREE.ShaderMaterial({
  side:THREE.DoubleSide,
  vertexShader:`
    varying vec3 vNormalView;
    void main() {
      vNormalView=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec3 vNormalView;
    void main() {
      vec3 n=normalize(vNormalView);
      if(n.z<0.) n=-n;
      vec3 key=normalize(vec3(-.58,.84,.36));
      float light=.115+.57*max(0.,dot(n,key))+.13*max(0.,n.z);
      light+=.09*pow(max(0.,dot(n,normalize(key+vec3(0.,0.,1.)))),18.);
      gl_FragColor=vec4(vec3(.98,.99,1.)*light,1.);
      #include <colorspace_fragment>
    }`
});
const solidWater=new THREE.MeshBasicMaterial({color:0x839694,side:THREE.DoubleSide});
let solidView=false;

function showSurface(mesh) {
  if(mesh.name.includes('烟岚')){mesh.visible=!solidView;return;}
  if (solidView && !mesh.geometry.hasAttribute('normal')) mesh.geometry.computeVertexNormals();
  mesh.material=solidView ? (mesh.userData.channel ? solidWater : solidLand) : mesh.userData.paint;
}

const textureTasks=new Map();
let groveTexture,cliffTexture,updateSites;
function materialFor(key, role, grove=false, slope=false) {
  const cache = `${key}:${role}:${grove}:${slope}`;
  if (materials.has(cache)) return materials.get(cache);
  if(!textureTasks.has(key)) textureTasks.set(key,textureLoader.loadAsync(`assets/${config.textures[key].file}?v=16-1214`).catch(error=>{textureTasks.delete(key);throw error;}));
  const task=textureTasks.get(key).then(texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), role === 'terrain' ? 16 : 8);
    const ink = role === 'ink';
    const material=new THREE.MeshBasicMaterial({map:texture, side:THREE.DoubleSide, transparent:ink, alphaTest:ink ? .035 : 0, depthWrite:!ink});
    if (config.final_voyage) installScrollMaterial(material, role, config.textures[key].crop, grove, slope);
    else if (mixedView) installReferenceProjection(material);
    else if (!config.ground_river && (role==='terrain'||role==='repair')) installWaterShading(material);
    return material;
  }).catch(error => {
    materials.delete(cache);
    throw error;
  });
  materials.set(cache,task);
  return task;
}

function installScrollMaterial(material, role, crop, grove=false, slope=false) {
  if (role === 'channel' || role === 'mist') {
    // Vertex weights fade the river edge or the upper-valley backdrop.
    material.transparent = true;
    material.depthWrite = false;
  }
  material.customProgramCacheKey = () => role + (grove ? '-grove' : '') + (slope ? '-slope' : '');
  material.onBeforeCompile = shader => {
    shader.uniforms.cliff = {value:cliffTexture};
    shader.uniforms.pigment = {value: pigmentTexture};
    if (grove) {
      shader.uniforms.groveMap = {value: groveTexture};
      shader.vertexShader = 'attribute vec3 groveUV; varying vec3 vGrove;\n' +
        shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvGrove = groveUV;');
      shader.fragmentShader = 'uniform sampler2D groveMap; varying vec3 vGrove;\n' + shader.fragmentShader;
    }
    if (role === 'bank') {
      shader.vertexShader = 'attribute vec4 bankDetail; varying vec4 vBankDetail;\n' +
        shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvBankDetail = bankDetail;');
      shader.fragmentShader = 'varying vec4 vBankDetail;\n' + shader.fragmentShader;
    }
    shader.uniforms.paintCrop = {value: new THREE.Vector2(...(crop ?? [0,1]))};
    shader.vertexShader = 'attribute float waterBlend; varying float vBlend; varying vec3 vWorld;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvBlend = waterBlend; vWorld = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = 'uniform sampler2D cliff; uniform sampler2D pigment; uniform vec2 paintCrop; varying float vBlend;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `#include <map_fragment>
      ${role === 'channel' ? 'diffuseColor.a *= vBlend;' : ''}
      ${role === 'mist' ? `
        // The web sky is cooler than the silk in Blender. Feather into it over the ridge.
        float oblique = abs(normalize(cameraPosition - vWorld).x);
        float mistHeight = vWorld.y + .012 * sin(27. * vWorld.x) + .006 * sin(47. * vWorld.x);
        diffuseColor.a *= vBlend * (1. - smoothstep(.37, .72, oblique))
                           * (1. - smoothstep(-.084, .109, mistHeight));` : ''}
      ${role === 'bank' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map, vBankDetail.xy).rgb, vBankDetail.z) * vBankDetail.w;' : ''}
      ${role === 'terrain' || role === 'rock' ? `
        vec2 guideUv = vec2(paintCrop.x + vMapUv.x * paintCrop.y, vMapUv.y);
        vec3 p = vWorld;

        vec3 n = abs(normalize(cross(dFdx(p),dFdy(p))));
        vec3 w = n*n*n; w/=max(.0001,w.x+w.y+w.z);
        vec3 q = p*vec3(2.16,1.68,2.16);
        q.y+=.063*sin(12.*p.x+8.*p.z)+.015*cos(26.*p.z-17.*p.x);
        q.xz+=.034*sin(p.y*14.+p.zx*8.);
        vec3 detail=texture2D(cliff,q.zy).rgb*w.x+texture2D(cliff,q.xz).rgb*w.y+texture2D(cliff,q.xy).rgb*w.z;
        vec3 fleck=texture2D(cliff,vec2(q.x-q.z,-q.y)*2.37+.17).rgb;
        float ink=dot(fleck,vec3(.24,.66,.10));
        vec3 stone=detail*(.89+.68*ink);
        float ochre=.45+.27*sin(13.*p.x+5.*p.y+3.*p.z)+.17*cos(9.*p.z-11.*p.y);
        stone=mix(stone,mix(vec3(.11,.165,.135),vec3(.34,.235,.089),ochre),.27);
        vec3 pigmentSample=texture2D(pigment,guideUv).rgb;
        float west=(1.-smoothstep(-10.41,-10.03,p.x))*smoothstep(-.64,-.42,p.z);
        float restored=max(west,vBlend);
        stone=mix(stone,pigmentSample,${role==='rock'?'0.0':'.24'});
        diffuseColor.rgb=mix(diffuseColor.rgb,stone,${role==='rock'?'1.0':'smoothstep(.05,.98,restored)'});
        float shore = 1.-smoothstep(.002,.033,p.y+.212);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.77,.74),shore*.45);
      ` : ''}
      `);
    if (grove) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
        'diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(groveMap, vGrove.xy).rgb, vGrove.z);\n#include <color_fragment>');
    }
    if (slope) {
      shader.uniforms.slopeMap = {value: groveTexture};
      shader.vertexShader = 'attribute vec3 slopeUV; varying vec3 vSlope;\n' +
        shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvSlope = slopeUV;');
      shader.fragmentShader = 'uniform sampler2D slopeMap; varying vec3 vSlope;\n' + shader.fragmentShader.replace(
        '#include <color_fragment>',
        'diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(slopeMap, vSlope.xy).rgb, vSlope.z);\n#include <color_fragment>');
    }
    addAtmosphereToMaterial(shader, role);
  };
}

function installReferenceProjection(material) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\ngl_Position.x = projectionMatrix[0][0] * mvPosition.x * gl_Position.w;');
  };
}

function installWaterShading(material) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.waterGrain={value:waterGrain};
    shader.uniforms.waterTint={value:new THREE.Color(0x626647)};
    shader.vertexShader='attribute float waterBlend; varying float vWaterBlend; varying vec2 vWaterWorld;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvWaterBlend = waterBlend;\nvWaterWorld = (modelMatrix * vec4(position, 1.0)).xz;');
    shader.fragmentShader='uniform sampler2D waterGrain; uniform vec3 waterTint; varying float vWaterBlend; varying vec2 vWaterWorld;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>', `#include <map_fragment>
      if (vWaterBlend > 0.0) {
        vec3 pigment = texture2D(map, vMapUv, 6.5).rgb;
        float grain = texture2D(waterGrain, vWaterWorld * vec2(0.71, 0.42)).r - 0.5;
        vec3 flatWater = mix(waterTint, pigment, 0.19) * (1.0 + 0.35 * grain);
        diffuseColor.rgb = mix(diffuseColor.rgb, flatWater, smoothstep(0.008, 0.24, vWaterBlend));
      }`);
  };
}

function triangles(quads, vertexCount) {
  const out = vertexCount <= 65536 ? new Uint16Array(quads.length*1.5) : new Uint32Array(quads.length*1.5);
  for (let i=0,j=0;i<quads.length;i+=4,j+=6) {
    out[j]=quads[i]; out[j+1]=quads[i+1]; out[j+2]=quads[i+2];
    out[j+3]=quads[i]; out[j+4]=quads[i+2]; out[j+5]=quads[i+3];
  }
  return new THREE.BufferAttribute(out,1);
}

function decodeBatch(data,batch,material) {
  const qpos=new Uint16Array(data,batch.bytes,3*batch.count);
  const quv=new Uint16Array(data,batch.uv ?? batch.bytes+6*batch.count,2*batch.count);
  const position=new Float32Array(qpos.length);
  const uv=new Float32Array(quv.length);
  const [offset,span]=batch.texture_crop ?? [0,1];
  for (let i=0;i<qpos.length;i+=3) {
    position[i]=batch.min[0]+qpos[i]*batch.span[0]/65535;
    position[i+1]=batch.min[1]+qpos[i+1]*batch.span[1]/65535;
    position[i+2]=batch.min[2]+qpos[i+2]*batch.span[2]/65535;
  }
  for (let i=0;i<quv.length;i+=2) {
    uv[i]=(quv[i]/65535-offset)/span;
    uv[i+1]=quv[i+1]/65535;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3));
  geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  const level=batch.water===undefined ? new Uint8Array(batch.count) : new Uint8Array(data,batch.water,batch.count);
  geometry.setAttribute('waterBlend',new THREE.BufferAttribute(level,1,true));
  if (batch.grove !== undefined) {
    geometry.setAttribute('groveUV',new THREE.BufferAttribute(new Uint16Array(data,batch.grove,3*batch.count),3,true));
  }
  if (batch.slope !== undefined) {
    geometry.setAttribute('slopeUV',new THREE.BufferAttribute(new Uint16Array(data,batch.slope,3*batch.count),3,true));
  }
  if (batch.detail !== undefined) {
    geometry.setAttribute('bankDetail',new THREE.BufferAttribute(new Uint16Array(data,batch.detail,4*batch.count),4,true));
  }
  if (batch.triangles) {
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(data,batch.index,3*batch.triangles),1));
  } else {
    geometry.setIndex(triangles(new Uint32Array(data,batch.index,4*batch.quads),batch.count));
  }
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name=batch.name ?? batch.role;
  mesh.renderOrder=batch.order ?? 0;
  mesh.userData.paint=material;
  mesh.userData.channel=batch.role==='channel';
  showSurface(mesh);

  if (['terrain','rock','rightbank','bank','house','mist'].includes(batch.role)) {
    const heightScale=config.terrain_height_scale ?? 1.25;
    mesh.scale.y=heightScale;
    mesh.position.y=config.ground_river.level*(1-heightScale);
  }
  if (batch.role==='channel') mesh.layers.set(2);
  if (batch.role==='silk' && !mixedView) mesh.visible=false;
  if (batch.role==='support' && mixedView) mesh.visible=false;
  if (batch.role==='repair') { repairMeshes.add(mesh); mesh.visible=element('repairs').checked; }
  if (batch.role==='ink') { inkMeshes.add(mesh); mesh.visible=element('ink').checked; }
  return mesh;
}

function requestChunk(chunk) {
  if (meshes.has(chunk)) return meshes.get(chunk).promise;
  const entry={group:null,promise:null,lastUse:performance.now()};
  loadingCount++;
  const assets=Promise.all(chunk.batches.map(batch=>materialFor(batch.texture,batch.role,batch.grove!==undefined,batch.slope!==undefined)));
  const buffer=(async()=>{
    const response=await fetch(`assets/${chunk.file}?v=16-1214`);
    if (!response.ok) throw new Error(`画段载入失败 · ${chunk.file}`);
    const payload=await response.arrayBuffer();
    const signature=new Uint8Array(payload,0,Math.min(2,payload.byteLength));
    // Some static hosts use Content-Encoding and the browser already
    // unwraps the gzip. Decode at most once in either configuration.
    if(signature[0]!==0x1f || signature[1]!==0x8b)return payload;
    const stream=new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  })();
  entry.promise=Promise.all([buffer,assets]).then(([data,loaded])=>{
    entry.group=new THREE.Group();
    entry.group.name=chunk.file;
    chunk.batches.forEach((batch,i)=>entry.group.add(decodeBatch(data,batch,loaded[i])));
    entry.group.traverse(object=>{
      object.updateMatrix();
      object.matrixAutoUpdate=false;
    });
    scene.add(entry.group);
    state.chunks++;
    return entry.group;
  }).catch(error=>{
    meshes.delete(chunk);
    throw error;
  }).finally(()=>loadingCount--);
  meshes.set(chunk,entry);
  return entry.promise;
}

const distance = chunk => Math.max(chunk.x[0]-state.x,state.x-chunk.x[1],0);

function streamNearby() {
  const now=performance.now();
  for (const [chunk,entry] of meshes) {
    const near=distance(chunk)<4.4;
    if (near) entry.lastUse=now;
    if (!entry.group) continue;
    entry.group.visible=near;
    if (!near && now-entry.lastUse>9000) {
      entry.group.children.forEach(mesh=>{
        mesh.geometry.dispose();
        repairMeshes.delete(mesh);
        inkMeshes.delete(mesh);
      });
      entry.group.removeFromParent();
      meshes.delete(chunk);
      state.chunks--;
    }
  }
  if (loadingCount>=3 || batchFailure) return;
  const next=config.chunks.filter(chunk=>distance(chunk)<3.4&&!meshes.has(chunk)).sort((a,b)=>distance(a)-distance(b));
  if (next[0]) requestChunk(next[0]).catch(error=>{
    batchFailure=true;state.error=error.message;
    element('status').textContent=`${error.message}，点击航线重试`;
  });
  for (const tile of config.foreground_water) {
    const near=distance(tile)<2.4;
    const found=foregroundWater.get(tile);
    if (found) { if (found.mesh) found.mesh.visible=near; continue; }
    if (near) loadWater(tile);
  }
  for (const tile of config.ground_river?.tiles ?? []) {
    const near=distance(tile)<4.2;
    const found=horizontalRiver.get(tile);
    if (found) { if (found.mesh) found.mesh.visible=near; continue; }
    if (near) loadGroundRiver(tile);
  }
}

async function loadBoat() {
  const boat = createSkiff();
  scene.add(boat);
  return boat;
}

function loadWater(tile) {
  if (foregroundWater.has(tile)) return foregroundWater.get(tile).promise;
  const item={mesh:null,promise:null};
  item.promise=textureLoader.loadAsync(`assets/${tile.file}`).then(texture=>{
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.wrapT=THREE.MirroredRepeatWrapping;
    texture.repeat.y=3.7;
    const left=tile.x[0],right=tile.x[1];
    const geometry=new THREE.PlaneGeometry(right-left,.99);
    let waterCanvas=geometry;
    const template=config.template_camera;
    if (template) {
      geometry.dispose();
      waterCanvas=new THREE.PlaneGeometry(right-left,.9-template.river_edge);
    }
    const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide});
    if (mixedView) installReferenceProjection(material);
    const mesh=new THREE.Mesh(waterCanvas,material);
    mesh.rotation.x=-Math.PI/2;
    mesh.position.set((left+right)/2,template ? template.water_level-.001 : -.2235,
      template ? (template.river_edge+.9)/2-.008 : .345);
    item.mesh=mesh;
    scene.add(mesh);
  }).catch(()=>{foregroundWater.delete(tile);});
  foregroundWater.set(tile,item);
  return item.promise;
}

function loadGroundRiver(tile) {
  if (horizontalRiver.has(tile)) return horizontalRiver.get(tile).promise;
  const item={mesh:null,promise:null};
  item.promise=textureLoader.loadAsync(`assets/${tile.file}`).then(texture=>{
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
    const {far,near,level}=config.ground_river;
    const [left,right]=tile.x;
    const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide});
    if (config.final_voyage) flowingWater(material);
    else if (mixedView) installReferenceProjection(material);
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(right-left,near-far),material);
    mesh.rotation.x=-Math.PI/2;
    mesh.position.set((left+right)/2,level-.002,(near+far)/2);
    mesh.name='右段水平江面';
    mesh.layers.set(2);
    item.mesh=mesh;
    scene.add(mesh);
  }).catch(error=>{
    horizontalRiver.delete(tile);
    throw error;
  });
  horizontalRiver.set(tile,item);
  return item.promise;
}

function applyPreferences(resizeView=true) {
  if(resizeView)resize();
  element('sensitivity-label').value=`${Number(element('sensitivity').value).toFixed(1)}×`;
  element('speed-label').value=`${Number(element('sail-speed').value).toFixed(1)}×`;
  element('volume-label').value=`${element('volume').value}%`;
  setWaterReflection(element('reflection').checked);
  riverAudio.setVolume(Number(element('volume').value)/100);
}

function savePreferences() {
  const values=Object.fromEntries(preferenceIds.map(id=>{
    const input=element(id);
    return [id,input.type==='checkbox'?input.checked:input.value];
  }));
  try { localStorage.setItem(storageKey,JSON.stringify(values)); } catch { /* Storage may be disabled. */ }
}

function loadPreferences(defaultsOnly=false) {
  const values={fov:String(config.fov),quality:prefersTouch.matches?'0.85':'1',reflection:!prefersTouch.matches,
    boat:true,sensitivity:'1','sail-speed':'1','reduced-motion':matchMedia('(prefers-reduced-motion: reduce)').matches,
    'invert-look':false,volume:'85'};
  if(!defaultsOnly){
    try { Object.assign(values,JSON.parse(localStorage.getItem(storageKey)||'{}')); } catch { /* Recover defaults. */ }
  }
  for(const id of preferenceIds){
    const input=element(id);
    if(input.type==='checkbox') input.checked=Boolean(values[id]);
    else if(input.type==='select-one'){
      if(Array.from(input.options).some(option=>option.value===values[id]))input.value=values[id];
    }else if(Number.isFinite(Number(values[id]))) input.value=values[id];
  }
  applyPreferences();
}

function resize() {
  const factor=Number(element('quality').value);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)*factor);
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  const requested=Number(element('fov').value);
  const portraitFit=Math.max(1,.69/camera.aspect);
  camera.fov=Math.min(105,THREE.MathUtils.radToDeg(2*Math.atan(portraitFit*Math.tan(THREE.MathUtils.degToRad(requested)/2))));
  camera.updateProjectionMatrix();
  element('fov-label').value=`${requested}°`;
  element('render-size').value=`${renderer.domElement.width}×${renderer.domElement.height}`;
}

function go(x,resetLook=false) {
  velocity.set(0,0);
  state.x=limit(x,...config.bounds);
  batchFailure=false;
  if (resetLook) { state.yaw=0; state.pitch=0; state.z=mixedView ? 0 : .025; }
  streamNearby();
}

function turn(x,y) {
  const rate=.0022*Number(element('sensitivity').value);
  state.yaw=limit(state.yaw+x*rate,-.85,.85);
  state.pitch=limit(state.pitch-y*rate*(element('invert-look').checked?-1:1),-.70,.42);
}

function attachControls() {
  element('solid').onchange=event=>{
    solidView=event.target.checked;
    for(const entry of meshes.values()) entry.group?.children.forEach(showSurface);
  };
  let drag=null;
  const canvas=renderer.domElement;
  const help=element('help');
  addEventListener('resize',resize);
  for(const id of preferenceIds) element(id).addEventListener('input',()=>{
    applyPreferences(id==='quality' || id==='fov');
    savePreferences();
  });
  element('defaults').onclick=()=>{if(element('solid').checked)element('solid').click();loadPreferences(true);savePreferences();};
  setupHUD(config,state,go,()=>{keys.clear();touchDrive.set(0,0);velocity.set(0,0);drag=null;});
  const joystick=element('joystick');
  const thumb=joystick.querySelector('i');
  let joystickPointer=null;
  const moveJoystick=e=>{
    if(e.pointerId!==joystickPointer)return;
    const rect=joystick.getBoundingClientRect();
    const dx=e.clientX-rect.left-rect.width/2;
    const dy=e.clientY-rect.top-rect.height/2;
    const radius=rect.width*.32;
    const distance=Math.hypot(dx,dy);
    const scale=Math.min(1,radius/Math.max(distance,1));
    thumb.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;
    if(distance<5)touchDrive.set(0,0);
    else touchDrive.set(dx*scale/radius,dy*scale/radius);
  };
  joystick.onpointerdown=e=>{
    if(joystickPointer!==null)return;
    joystickPointer=e.pointerId;
    joystick.setPointerCapture(e.pointerId);
    moveJoystick(e);
  };
  joystick.onpointermove=moveJoystick;
  joystick.onlostpointercapture=()=>{
    joystickPointer=null;
    thumb.style.transform='';
    touchDrive.set(0,0);
  };
  element('repairs').onchange=e=>repairMeshes.forEach(mesh=>mesh.visible=e.target.checked);
  element('ink').onchange=e=>inkMeshes.forEach(mesh=>mesh.visible=e.target.checked);
  if (config.ground_river && !config.final_voyage) {
    const mode=element('view-mode');
    mode.hidden=false;
    mode.textContent=mixedView?'透视游览':'混合对比';
    mode.onclick=()=>{
      const url=new URL(location.href);
      if (mixedView) url.searchParams.delete('view');
      else url.searchParams.set('view','mixed');
      url.searchParams.set('x',state.x.toFixed(5));
      location.href=url;
    };
  }
  const setSoundButtons=enabled=>{
    for(const id of ['sound','settings-sound']){
      element(id).setAttribute('aria-pressed',String(enabled));
      element(id).textContent=enabled?'静音':'开启江声';
    }
  };
  element('sound').onclick=element('settings-sound').onclick=async()=>setSoundButtons(await riverAudio.toggle());
  for(const [id,action] of [['settings-film','voyage-film'],['settings-original','show-original']]){
    element(id).onclick=()=>{
      element('settings').close();
      element(action).click();
    };
  }
  element('voyage-film').onclick=async()=>{
    if (voyageStart!==null) { stopVoyage(); return; }
    if (document.pointerLockElement) document.exitPointerLock();
    state.beforeFilm={x:state.x,z:state.z,pitch:state.pitch,yaw:state.yaw,chase:state.chase,sound:element('sound').getAttribute('aria-pressed')==='true'};
    go(-2.48,true);
    state.chase=false;
    element('boat-camera').setAttribute('aria-pressed','false');
    element('boat-camera').textContent='查看小舟';
    state.z=.08;
    state.pitch=.08;
    voyageStart=performance.now()/1000;
    document.body.classList.add('screening');
    element('voyage-film').textContent='退出观景';
    setSoundButtons(await riverAudio.toggle(true));
  };
  element('boat-camera').onclick=()=>{
    state.chase=!state.chase;
    element('boat-camera').textContent=state.chase?'回到船上':'查看小舟';
    element('boat-camera').setAttribute('aria-pressed',String(state.chase));
    canvas.focus();
  };
  element('reset').onclick=()=>{
    go(config.initial_x,true);
    element('settings').close();
  };
  if (config.template_camera) {
    const reference=element('reference-view');
    reference.hidden=false;
    reference.onclick=()=>{
      state.chase=false;
      element('boat-camera').textContent='船上';
      element('boat-camera').setAttribute('aria-pressed','false');
      element('fov').value=config.fov;
      resize();
      go(state.x,true);
      element('settings').close();
      canvas.focus();
    };
  }
  for (const name of ['settings','original']) {
    element(`show-${name}`).onclick=()=>{
      keys.clear();
      if (document.pointerLockElement) document.exitPointerLock();
      element(name).showModal();
    };
  }
  document.querySelectorAll('[data-close]').forEach(button=>button.onclick=()=>element(button.dataset.close).close());
  element('fullscreen').onclick=async()=>{
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { help.textContent='当前浏览器无法开启全屏'; }
  };
  element('route').oninput=e=>go(THREE.MathUtils.lerp(...config.bounds,Number(e.target.value)));
  config.stops.forEach((x,i)=>{
    const button=document.createElement('button');
    button.textContent=stops[i];
    button.onclick=()=>{ go(x,true);if(i===2)state.pitch=-.19;element('atlas').close();canvas.focus(); };
    element('stops').append(button);
  });
  addEventListener('keydown',e=>{
    if (e.code==='Escape' && voyageStart!==null) { stopVoyage(); return; }
    if (e.code==='Escape' && document.pointerLockElement) { document.exitPointerLock(); return; }
    if(document.querySelector('dialog[open]')||voyageStart!==null)return;
    if (!inputKeys.has(e.code) || e.target.closest?.('input, select, dialog')) return;
    e.preventDefault();
    keys.add(e.code);
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{keys.clear();touchDrive.set(0,0);drag=null;joystickPointer=null;thumb.style.transform='';});
  document.addEventListener('pointerlockchange',()=>{
    state.mouseLocked=document.pointerLockElement===canvas;
    drag=null;
    keys.clear();
    document.body.classList.toggle('locked',state.mouseLocked);
    help.textContent=state.mouseLocked?'WASD 航行 · 移动鼠标转头 · Esc 释放鼠标':'点击画面转头 · WASD 航行 · Esc 释放鼠标';
  });
  document.addEventListener('mousemove',e=>{ if (state.mouseLocked&&!document.querySelector('dialog[open]')) turn(e.movementX,e.movementY); });
  canvas.tabIndex=0;
  canvas.addEventListener('pointerdown',e=>{
    if(voyageStart!==null||e.button!==0 || drag)return;
    canvas.focus();
    if(document.pointerLockElement===canvas)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);
    if(e.pointerType==='mouse' && canvas.requestPointerLock && !state.mouseLocked){
      try { canvas.requestPointerLock()?.catch(()=>{}); } catch { /* Drag remains available. */ }
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId || state.mouseLocked)return;
    turn(e.clientX-drag.x,e.clientY-drag.y);
    drag.x=e.clientX;
    drag.y=e.clientY;
  });
  const endDrag=e=>{if(drag?.id===e.pointerId)drag=null;};
  canvas.addEventListener('pointerup',endDrag);
  canvas.addEventListener('pointercancel',endDrag);
  canvas.addEventListener('lostpointercapture',endDrag);

}

let last=0;
let lastStatus=0;
const direction=new THREE.Vector3();
const look=new THREE.Vector3();
const zBounds=[-.10,.17];
function stopVoyage() {
  voyageStart=null;
  if(state.beforeFilm){
    const {sound,x,...pose}=state.beforeFilm;
    go(x);Object.assign(state,pose);delete state.beforeFilm;
    if(!sound&&element('sound').getAttribute('aria-pressed')==='true')element('sound').click();
  }
  document.body.classList.remove('screening');
  element('voyage-film').textContent='观景短片';
  element('boat-camera').setAttribute('aria-pressed',String(state.chase));
  element('boat-camera').textContent=state.chase?'回到船上':'查看小舟';
}

function revealOriginalInk(key) {
  const entry=document.querySelector(`[data-inscription="${key}"]`);
  if(!entry)return;
  entry.hidden=false;
  element('discovered-ink').hidden=false;
  try {
    const discovered=Array.from(document.querySelectorAll('[data-inscription]:not([hidden])'),
      item=>item.dataset.inscription);
    localStorage.setItem(inscriptionStorage,JSON.stringify(discovered));
  } catch { /* Rediscovery still works when storage is unavailable. */ }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt=Math.min(last?(now-last)/1000:0,voyageStart===null ? .06 : .16);
  last=now;
  const key=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
  const time=now/1000;
  const elapsed=voyageStart===null ? -1 : time-voyageStart;
  const film=elapsed>=0;
  const boost=keys.has('ShiftLeft')||keys.has('ShiftRight') ? 1.65 : 1;
  const sailSpeed=Number(element('sail-speed').value);
  const targetX=film ? (elapsed>5 && elapsed<56 ? .046 : 0) : limit(key('KeyD','KeyA')+touchDrive.x,-1,1)*.39*boost*sailSpeed;
  const targetZ=film ? (elapsed>17 && elapsed<27 ? -.009 : elapsed>39 && elapsed<49 ? .009 : 0) : limit(key('KeyS','KeyW')+touchDrive.y,-1,1)*.17*sailSpeed;
  const pulling=Math.hypot(targetX,targetZ)>.002;
  const previousPhase=strokePhase;
  strokePhase=pulling ? (strokePhase+dt*(film?.67:.89))%1 : 0;
  const phase=strokePhase;
  const drive=pulling ? .72+.56*Math.max(0,Math.sin(phase*Math.PI*2)) : 1;
  const blend=1-Math.exp(-dt*(pulling?2.4:1.75));
  velocity.x=THREE.MathUtils.lerp(velocity.x,targetX*drive,blend);
  velocity.y=THREE.MathUtils.lerp(velocity.y,targetZ*drive,blend);
  state.x=limit(state.x+velocity.x*dt,...config.bounds);
  state.z=limit(state.z+velocity.y*dt,...zBounds);
  if (film) {
    const reveal=THREE.MathUtils.smoothstep(elapsed,35,53);
    state.yaw=.06 + .51*reveal - .49*THREE.MathUtils.smoothstep(elapsed,56,64);
    state.pitch=.045-.12*THREE.MathUtils.smoothstep(elapsed,9,20)+.10*THREE.MathUtils.smoothstep(elapsed,27,37);
    state.chase=elapsed>=22 && elapsed<32;
    if(elapsed>=67)stopVoyage();
  } else {
    state.yaw=limit(state.yaw+key('ArrowRight','ArrowLeft')*.62*dt,-.85,.85);
    state.pitch=limit(state.pitch+key('ArrowUp','ArrowDown')*.46*dt,-.70,.42);
  }
  const motion=element('reduced-motion').checked?0:1;
  const bob=Math.sin(time*2.3)*.0045;
  camera.position.set(state.x-(state.chase ? .07 : 0),(state.chase ? .23 : -.092)+bob*motion,state.z+(state.chase ? .62 : 0));
  const river=config.ground_river;
  const pitch=state.pitch+(state.chase ? -.44 : .19)+motion*Math.sin(time*1.4)*.006;
  direction.set(Math.sin(state.yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(state.yaw)*Math.cos(pitch));
  camera.lookAt(look.copy(camera.position).add(direction));
  const boatLevel=config.template_camera?.water_level ?? river?.level ?? -.224;
  vessel.position.set(state.x,boatLevel+.035+bob,state.z);
  vessel.rotation.x=Math.sin(time*1.5)*.024;
  vessel.rotation.z=Math.sin(time*1.1)*.014;
  if(pulling && previousPhase<.19 && phase>=.19){
    const side=targetX<0 ? 1 : -1;
    const surfaceX=state.x-Math.sign(targetX)*.11;
    splash.position.set(surfaceX,boatLevel+.004,state.z+side*.132);
    splash.userData.originX=surfaceX;
    splash.userData.born=time;
    if(element('boat').checked)riverAudio.stroke(side,Math.min(1,velocity.length()*2));
  }
  const age=time-splash.userData.born;
  if(age<1) splash.position.x=splash.userData.originX+currentSpeed*age;
  splash.scale.setScalar(.017+.106*Math.min(1,age));
  splash.material.opacity=.5*Math.max(0,1-age);
  splash.visible=age<1 && element('boat').checked;
  let creekDistance=Infinity,creekX=0,creekZ=0;
  for(const mouth of creekMouths){
    const x=mouth.x-camera.position.x;
    const z=mouth.y-camera.position.z;
    const distance=Math.hypot(x,z);
    if(distance<creekDistance){
      creekDistance=distance;
      creekX=x;
      creekZ=z;
    }
  }
  const creekPan=(creekX*Math.cos(state.yaw)+creekZ*Math.sin(state.yaw))/Math.max(.001,creekDistance);
  riverAudio.update(Math.min(1,velocity.length()*2),state.x,time,creekDistance,creekPan);
  vessel.visible=element('boat').checked;
  updateAtmosphere(camera,state,now/1000,vessel.visible);
  updateCreek(time,state.x,!solidView);
  updateSites(state.x,!solidView);
  // During long jumps keep the last complete frame until the new banks arrive.
  state.settled=config.chunks.every(c=>distance(c)>=1.95 || meshes.get(c)?.group?.visible);
  if (!state.settled && !batchFailure) {
    streamNearby();
    element('status').textContent='正在载入沿岸山水';
    return;
  }
  if (state.settled) state.lastReadyX=state.x;
  renderReflection(camera,time);
  renderer.render(scene,camera);
  if(state.capture){state.capture=false;takePhoto(renderer.domElement)}
  state.frames++;
  if (now-lastStatus>160) {
    lastStatus=now;
    streamNearby();
    const [min,max]=config.bounds;
    if (document.activeElement!==element('route') || document.pointerLockElement) element('route').value=(state.x-min)/(max-min);
    const nearest=config.stops.reduce((best,x,i,a)=>Math.abs(x-state.x)<Math.abs(a[best]-state.x)?i:best,0);
    Array.from(element('stops').children).forEach((button,i)=>button.setAttribute('aria-current',i===nearest?'location':'false'));
    const landmark=landmarks.find(point=>Math.abs(state.x-point.x)<point.radius);
    updateHUD(state,config,nearest);
    const status=landmark?.label ?? stops[nearest];
    if(!batchFailure && element('status').textContent!==status)element('status').textContent=status;
  }
}

async function start() {
  config=await read('./scene.json?v=16-1214','json');
  const query=new URLSearchParams(location.search);
  mixedView=Boolean(config.template_camera || (config.ground_river && query.get('view')==='mixed'));
  state.projection=mixedView?'mixed':'perspective';
  if (config.template_camera) {
    document.title='千里江山 · 原画河道重建';
    element('repairs').closest('label').hidden=true;
    element('ink').closest('label').hidden=true;
    window.demoTemplateCamera=config.template_camera;
  } else if (!config.ground_river) {
    waterGrain=await textureLoader.loadAsync('./assets/water_grain.png');
    waterGrain.wrapS=waterGrain.wrapT=THREE.MirroredRepeatWrapping;
  }
  if (config.ground_river && mixedView) {
    document.title='千里江山 · 混合相机对比';
    element('boat').checked=false;
  }
  if (config.direct_depth) element('boat').checked=false;
  const requestedX=query.get('x');
  state.x=requestedX!==null&&Number.isFinite(Number(requestedX))?limit(Number(requestedX),...config.bounds):config.initial_x;
  if (Math.abs(state.x+3.60)<.22) state.pitch=-.19;
  state.z=mixedView ? 0 : .025;
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.setClearColor(new THREE.Color(...config.sky));
  renderer.domElement.setAttribute('aria-label','交互游览画面');
  stage.appendChild(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    element('loading-message').textContent='图形上下文中断，请重新载入';
    element('loading').hidden=false;
    element('progress').hidden=true;
    element('retry').hidden=false;
  });
  scene=new THREE.Scene();
  const level=config.ground_river.level;
  updateCreek=addCreeks(scene,level);
  updateSites=addPaintedLandmarks(scene);
  updateAtmosphere=setupAtmosphere(scene,config.sky,level,revealOriginalInk);
  try {
    const discovered=JSON.parse(localStorage.getItem(inscriptionStorage)||'[]');
    if(Array.isArray(discovered)) discovered.filter(key=>['qianlong','caijing','puguang'].includes(key)).forEach(revealOriginalInk);
  } catch { /* Invalid or unavailable storage leaves the archive empty. */ }
  renderReflection=makeReflection(renderer,scene,level);
  splash=new THREE.Mesh(new THREE.RingGeometry(.72,1,36),new THREE.MeshBasicMaterial({
    color:0xd0d0ab,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide
  }));
  splash.rotation.x=-Math.PI/2;
  splash.userData.born=-100;
  splash.layers.set(2);
  scene.add(splash);
  scene.add(new THREE.HemisphereLight(0xffedd2,0x887761,2.1));
  const sunlight = new THREE.DirectionalLight(0xffe3bb,1.4);
  sunlight.position.set(-2,4,3);
  scene.add(sunlight);
  pigmentTexture = await textureLoader.loadAsync('./assets/side_pigment.jpg');
  pigmentTexture.colorSpace = THREE.SRGBColorSpace;
  cliffTexture=await textureLoader.loadAsync('./assets/cliff.jpg?v=16-1214');
  cliffTexture.wrapS=cliffTexture.wrapT=THREE.MirroredRepeatWrapping;
  cliffTexture.colorSpace=THREE.SRGBColorSpace;
  cliffTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  groveTexture=(await materialFor('bank','bank')).map;
  for (const id of ['repairs','ink']) element(id).closest('label').hidden=true;
  element('view-mode').remove();

  camera=new THREE.PerspectiveCamera(60,1,.008,60);
  camera.layers.enable(2);
  window.demoCamera=camera;
  window.demoRenderer=renderer;
  loadPreferences();
  const first=config.chunks.filter(chunk=>distance(chunk)<2.25);
  const progress=element('progress');
  progress.max=first.length+1;
  progress.value=0;
  const boat=loadBoat().then(result=>{ progress.value++; return result; });
  const water=config.foreground_water.filter(tile=>distance(tile)<2.4).map(loadWater);
  const ground=(config.ground_river?.tiles ?? []).filter(tile=>distance(tile)<3.4).map(loadGroundRiver);
  await Promise.all(first.map(chunk=>requestChunk(chunk).then(()=>{progress.value++;})).concat(boat,water,ground));
  vessel=await boat;
  window.demoBoat=vessel;
  attachControls();
  state.ready=true;
  element('loading').hidden=true;
  requestAnimationFrame(frame);
}

element('retry').onclick=()=>location.reload();
start().catch(error=>{
  element('loading-message').textContent=`场景无法打开。${error.message}`;
  element('progress').hidden=true;
  element('retry').hidden=false;
  console.error(error);
});
