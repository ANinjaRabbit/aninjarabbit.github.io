import * as THREE from 'three';
import * as GS from '@mkkellogg/gaussian-splats-3d';
import {installMixedCamera} from './mixed-camera.js';

const $=id=>document.getElementById(id);
const state={ready:false,x:0,z:0,yaw:0,pitch:0,fps:0,frames:0,mouseLocked:false};
try{const pose=JSON.parse(new URLSearchParams(location.search).get('pose'));if(Array.isArray(pose)&&pose.length===4&&pose.every(Number.isFinite)){[state.x,state.z,state.yaw,state.pitch]=pose;}}catch{}
window.demoState=state;
const cfg=await fetch('./scene.json').then(r=>{if(!r.ok)throw Error('场景配置加载失败');return r.json();});
const camera=new THREE.PerspectiveCamera(cfg.camera_fov,innerWidth/innerHeight,.0002,100);
window.demoCamera=camera;
const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false});
const qualityViewers=[];
renderer.setClearColor(0x746c4c);
function resize(){const ratio=Math.min(devicePixelRatio,1.5)*Number($('quality').value);renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);for(const v of qualityViewers){v.devicePixelRatio=ratio;if(v.splatMesh)v.splatMesh.devicePixelRatio=ratio;}camera.aspect=innerWidth/innerHeight;camera.fov=Number($('fov').value);camera.updateProjectionMatrix();$('quality').title=`实际渲染 ${renderer.domElement.width} × ${renderer.domElement.height}`;if($('renderSize'))$('renderSize').value=`${renderer.domElement.width} × ${renderer.domElement.height}`;}
resize();$('stage').appendChild(renderer.domElement);addEventListener('resize',resize);$('quality').onchange=resize;
const skyScene=new THREE.Scene();
const texture=await new THREE.TextureLoader().loadAsync('./sky_texture.jpg');texture.colorSpace=THREE.SRGBColorSpace;
// World-fixed canvas, separate from the reconstructed mountain geometry.
const canvasGeometry=new THREE.PlaneGeometry(14,10,96,1);
const canvasPositions=canvasGeometry.attributes.position;
for(let i=0;i<canvasPositions.count;i++){const x=canvasPositions.getX(i);canvasPositions.setZ(i,-2.6-.025*x*x);}
canvasGeometry.computeVertexNormals();
const sky=new THREE.Mesh(canvasGeometry,new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,depthWrite:false}));sky.renderOrder=-100;skyScene.add(sky);
window.demoBackground=sky;
const options={renderer,camera,rootElement:$('stage'),useBuiltInControls:false,selfDrivenMode:false,sharedMemoryForWorkers:false,enableSIMDInSort:false,gpuAcceleratedSort:false,integerBasedSort:false,dynamicScene:true,enableOptionalEffects:true,splatRenderMode:GS.SplatRenderMode.ThreeD,sceneRevealMode:GS.SceneRevealMode.Instant};
const viewer=new GS.Viewer({...options,threeScene:skyScene});window.demoViewer=viewer;
let boatViewer,boat;
try{
 const scenes=Array.from({length:4},(_,i)=>({path:`./layer${i}.splat`,splatAlphaRemovalThreshold:1}));
 await viewer.addSplatScenes(scenes,false,p=>{$('status').textContent=`正在载入山水… ${Math.min(100,Math.round(p||0))}%`;});
 const setMixed=installMixedCamera(viewer,cfg.reference_z);setMixed(false);$('projection').onchange=()=>setMixed($('projection').value==='mixed');
 $('status').textContent='山水已就绪，正在载入小舟…';
 boatViewer=new GS.Viewer(options);await boatViewer.addSplatScene('./boat.splat', {showLoadingUI:false});window.boatViewer=boatViewer;boat=boatViewer.getSplatScene(0);qualityViewers.push(viewer,boatViewer);resize();state.ready=true;
}catch(e){$('status').textContent='载入失败：'+e.message;$('hint').textContent='请使用HTTP服务打开本页，并检查场景文件是否完整';throw e;}

const keys=new Set(),controlKeys=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
addEventListener('keydown',e=>{if(e.key==='Escape'){keys.clear();if(document.pointerLockElement)document.exitPointerLock();return;}if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName)||$('originalDialog').open)return;const k=e.key.toLowerCase();if(controlKeys.has(k)){e.preventDefault();keys.add(k);}});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
const canvas=renderer.domElement;
function setHint(){const touch=matchMedia('(pointer:coarse)').matches;$('hint').textContent=state.mouseLocked?'WASD 航行 · 鼠标转头 · Esc 释放鼠标':touch?'拖动画面转头 · 设置中可切换视角':'点击画面进入游览 · WASD 航行 · 鼠标 / 方向键转头';}
canvas.addEventListener('click',async()=>{if(!state.ready||document.pointerLockElement===canvas)return;try{await canvas.requestPointerLock();}catch{ $('hint').textContent='可拖动画面或使用方向键转头；再次点击可重试鼠标锁定';}});
document.addEventListener('pointerlockchange',()=>{state.mouseLocked=document.pointerLockElement===canvas;if(!state.mouseLocked)keys.clear();setHint();});
document.addEventListener('pointerlockerror',()=>{$('hint').textContent='鼠标锁定未开启，可拖动画面或使用方向键转头';});
function look(dx,dy){const s=Number($('sensitivity').value)*.0015;state.yaw=THREE.MathUtils.clamp(state.yaw+dx*s,-cfg.yaw_limit,cfg.yaw_limit);state.pitch=THREE.MathUtils.clamp(state.pitch-dy*s,...cfg.pitch_limits);}
document.addEventListener('mousemove',e=>{if(state.mouseLocked)look(e.movementX,e.movementY);});
let drag=null;
canvas.addEventListener('pointerdown',e=>{if(!state.mouseLocked)drag={x:e.clientX,y:e.clientY};});
canvas.addEventListener('pointermove',e=>{if(drag&&!state.mouseLocked){look(e.clientX-drag.x,e.clientY-drag.y);drag={x:e.clientX,y:e.clientY};}});
addEventListener('pointerup',()=>drag=null);
function panel(open){if(open&&state.mouseLocked)document.exitPointerLock();$('panel').hidden=!open;$('settings').setAttribute('aria-expanded',String(open));keys.clear();}
$('settings').onclick=()=>panel($('panel').hidden);$('closeSettings').onclick=()=>panel(false);
$('original').onclick=()=>{if(state.mouseLocked)document.exitPointerLock();keys.clear();$('originalDialog').showModal();};$('closeOriginal').onclick=()=>$('originalDialog').close();
$('fov').oninput=()=>{$('fovValue').value=$('fov').value+'°';resize();};
for(const [id,out] of [['distance','distanceValue'],['depthScale','depthValue']])$(id).oninput=()=>$(out).value=Number($(id).value).toFixed(2);
$('reset').onclick=()=>{state.x=state.z=state.yaw=state.pitch=0;$('fov').value=cfg.camera_fov;$('fov').oninput();$('distance').value=$('depthScale').value=1;$('distance').oninput();$('depthScale').oninput();};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{$('hint').textContent='浏览器未开启全屏，可以继续游览';}};
let last=performance.now(),measure=last,frames=0;
const direction=new THREE.Vector3();
function frame(now){
 requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.05);last=now;
 function move(v,dir,bounds,speed){if($('freeMovement').checked)return v+dir*speed*dt;const remaining=dir>0?bounds[1]-v:v-bounds[0];return THREE.MathUtils.clamp(v+dir*speed*dt*Math.max(0,Math.min(1,remaining/.04)),...bounds);}
 state.x=move(state.x,(keys.has('d')?1:0)-(keys.has('a')?1:0),cfg.bounds.x,cfg.move_speed);
 state.z=move(state.z,(keys.has('s')?1:0)-(keys.has('w')?1:0),cfg.bounds.z,$('freeMovement').checked?cfg.move_speed:.02);
 state.yaw=THREE.MathUtils.clamp(state.yaw+((keys.has('arrowright')?1:0)-(keys.has('arrowleft')?1:0))*dt*.45,-cfg.yaw_limit,cfg.yaw_limit);
 state.pitch=THREE.MathUtils.clamp(state.pitch+((keys.has('arrowup')?1:0)-(keys.has('arrowdown')?1:0))*dt*.4,...cfg.pitch_limits);
 camera.position.set(state.x,0,state.z);direction.set(Math.sin(state.yaw)*Math.cos(state.pitch),Math.sin(state.pitch),-Math.cos(state.yaw)*Math.cos(state.pitch));camera.lookAt(camera.position.clone().add(direction));camera.updateMatrixWorld();
 // Vessel translation follows navigation; its world orientation never follows the head.
 boat.position.set(state.x,0,state.z);boat.visible=$('boat').checked;boat.scale.setScalar(1);boat.updateMatrixWorld();
 const depthScale=Number($('depthScale').value),distance=Number($('distance').value);
 let anyLayer=false;
 for(let i=0;i<4;i++){
  const layer=viewer.getSplatScene(i),show=$('layer'+i).checked;anyLayer ||= show;
  layer.visible=show;layer.scale.set(1,depthScale,depthScale);layer.position.z=-(distance-1)*.25;layer.updateMatrixWorld();
 }
 viewer.update();if(anyLayer)viewer.render();else renderer.render(skyScene,camera);renderer.autoClear=false;boatViewer.update();boatViewer.render();renderer.autoClear=true;
 frames++;state.frames++;
 if(now-measure>1000){state.fps=frames*1000/(now-measure);const edge=Math.abs(state.x)>.62||Math.abs(state.z)>.022;$('status').textContent=`${Math.round(state.fps)} FPS · ${$('freeMovement').checked?`自由移动 · X ${state.x.toFixed(2)} / Z ${state.z.toFixed(2)}`:edge?'已接近河域边界':'局部画段 · 舟行'}`;frames=0;measure=now;}
}
setHint();requestAnimationFrame(frame);
