const icons={
 capture:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 play:'M8 5l11 7-11 7z',
 sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 boat:'M2 14q8 2 20-1l-4 5H6zM6 14l2-6h8l2 6M9 8V6h6v2M3 21q4-2 9-1t9 0',
 roll:'M5 5h14v14H5zM5 3H2v18h3zM19 3h3v18h-3zM7 15l4-5 2 2 2-2 2 4M14 8h1',
 full:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
 gear:'M10 2h4l.8 2.5 2 .9 2.6-1 2 3.5-1.9 2v4.2l1.9 2-2 3.5-2.6-1-2 .9L14 22h-4l-.8-2.5-2-.9-2.6 1-2-3.5 1.9-2V9.9l-1.9-2 2-3.5 2.6 1 2-.9zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 keys:'M2 5h20v14H2zM6 9h.3M10 9h.3M14 9h.3M18 9h.3M6 12h.3M10 12h.3M14 12h.3M18 12h.3M8 15h8',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15',
 target:'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 2v6m0 8v6M2 12h6m8 0h6',
 eye:'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
};
const $=id=>document.getElementById(id);
const stops=['西端','西段','河谷','主峰','中东段','东段','东端'];
const titles=['卷尾题跋','青崖村舍','两岸人家','栈桥飞瀑','重峦叠翠','江上廊桥','卷首御题'];
const mark=['壹','贰','叁','肆','伍','陆','柒'];
let timer;
function tell(text){
  clearTimeout(timer);
  $('toast').textContent=text;$('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,1700);
}
function glyph(el,id){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke="black" stroke-linejoin="round" fill="none" stroke-linecap="round" stroke-width="1.55"><path d="'+icons[id]+'"/></svg>';
 el.style.setProperty('--icon','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
}
function hide(on){
 document.body.classList.toggle('clean',on);
 $('restore').hidden=!on;
 if(!on){clearTimeout(timer);$('toast').hidden=true;}
 if(on)tell(matchMedia('(pointer:coarse)').matches?'轻触画面恢复界面':'按 H 恢复界面');
}
export function setupHUD(c,s,go,halt){
 const [lo,hi]=c.bounds;
 const ratio=x=>Math.min(1,Math.max(0,(x-lo)/(hi-lo)));
 const atlas=$('atlas'),seek=$('seek');
 const shortcuts={'voyage-film':'P',sound:'G','boat-camera':'V','show-original':'R','show-settings':'O',shot:'X',fullscreen:'F','mobile-route':'M',controls:'?'};
 for(const el of document.querySelectorAll('[data-icon]')){
  const sync=()=>{
   glyph(el,el.id==='sound'&&el.getAttribute('aria-pressed')==='false'?'mute':el.dataset.icon);
   const name=el.textContent||el.getAttribute('aria-label');
   if(name)el.dataset.tip=name+(shortcuts[el.id]?'  '+shortcuts[el.id]:'');
  };
  sync();
  new MutationObserver(sync).observe(el,{childList:true,attributes:true,attributeFilter:['aria-pressed']});
 }
 for(const el of document.querySelectorAll('[data-close]'))if(el.textContent==='×')el.setAttribute('aria-label','关闭');
 function preview(v){
  const x=lo+v*(hi-lo);
  $('needle').style.left=(v*100)+'%';
  const i=c.stops.reduce((a,z,i)=>Math.abs(z-x)<Math.abs(c.stops[a]-x)?i:a,0);
  $('location').textContent=stops[i]+'　·　'+titles[i];
  [...$('stops').children].forEach((b,k)=>b.classList.toggle('aim',i===k));
 }
 function open(id){
  halt();
  if(document.pointerLockElement)document.exitPointerLock();
  if(id==='atlas'){
   seek.value=ratio(s.x);preview(+seek.value);
  }
  $(id).showModal();
  if(id==='atlas')$('stops').querySelector('.aim')?.scrollIntoView({block:'nearest',inline:'center'});
 }
 document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.querySelector('canvas')?.focus()}));
 for(const id of ['show-settings','show-original','voyage-film'])$(id).addEventListener('click',halt,true);
 $('mobile-route').onclick=()=>open('atlas');
 $('controls').onclick=()=>open('guide');
 $('how').onclick=()=>{$('settings').close();open('guide')};
 $('hide-ui').onclick=()=>{$('settings').close();hide(true)};
 $('shot').onclick=()=>{if(s.settled)s.capture=true;else tell('画段载入后再留影')};
 $('mobile-shot').onclick=()=>{$('settings').close();$('shot').click()};
 $('restore').onclick=()=>hide(false);
 document.querySelector('canvas').addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&document.body.classList.contains('clean'))hide(false)});
 $('atlas-original').onclick=()=>{atlas.close();$('show-original').click()};
 $('original').addEventListener('close',halt);
 $('show-original').addEventListener('click',()=>{
   const p=document.querySelector('.paper-scroll');
   p.scrollLeft=ratio(s.x)*p.scrollWidth-p.clientWidth/2;
 });
 seek.oninput=()=>preview(+seek.value);
 $('sail').onclick=()=>{go(lo+(hi-lo)*Number(seek.value),true);atlas.close()};
 $('center').onclick=()=>{s.pitch=0;s.yaw=0;tell('镜头已回正')};
 [...document.querySelectorAll('.tabs button')].forEach((b,i)=>{
  b.onclick=()=>{
   [...b.parentNode.children].forEach((t,k)=>t.setAttribute('aria-pressed',String(i===k)));
   document.querySelectorAll('fieldset').forEach((f,k)=>f.hidden=i!==k);
  };
  if(i===0)b.click();
 });
 $('bindings').innerHTML=[['W A S D','前后左右航行'],['Shift','加速横移'],['鼠标 / 方向键','环顾山水'],['Esc','释放鼠标或退出观景'],['M','打开舆图'],['Q / E','上一站 / 下一站'],['1 – 7','直达画段'],['V / C','切换视角 / 回正'],['P / G','观景短片 / 江声'],['R / O','原卷 / 设置'],['F / H','全屏 / 隐藏界面'],['X','保存留影'],['?','操作指南']].map(([key,value])=>'<div><kbd>'+key+'</kbd>'+value+'</div>').join('');
 c.stops.forEach((x,i)=>{
  const pin=document.createElement('span');
  pin.style.left=ratio(x)*100+'%';pin.title=stops[i];$('pins').append(pin);
 });
 queueMicrotask(()=>[...$('stops').children].forEach((b,i)=>{
   b.style.backgroundImage='linear-gradient(0deg,#071b1af5,transparent 75%),url(./assets/stop-'+i+'.jpg)';
   b.innerHTML='<small>'+mark[i]+'</small><strong>'+stops[i]+'</strong><span>'+titles[i]+'</span>';
   b.addEventListener('click',()=>tell(titles[i]));
 }));
 queueMicrotask(()=>{
   const scroll=document.createElement('button');
   scroll.id='more-art';
   scroll.innerHTML='<strong>原卷</strong><span>题跋与印章</span>';
   scroll.onclick=()=>$('atlas-original').click();
   $('stops').append(scroll);
 });
 const jump=i=>{if(i>=0&&i<c.stops.length){halt();$('stops').children[i].click()}};
 $('prev').onclick=()=>jump(c.stops.findLastIndex(x=>x<s.x-.025));
 $('next').onclick=()=>jump(c.stops.findIndex(x=>x>s.x+.025));
 const paper=document.querySelector('.paper-scroll');
 paper.onwheel=e=>{if(e.deltaY&&!e.ctrlKey){e.preventDefault();paper.scrollLeft+=e.deltaY}};
 paper.querySelector('img').draggable=false;
 let drag;
 paper.onpointerdown=e=>{if(e.pointerType==='mouse'){drag=[e.clientX,paper.scrollLeft];paper.setPointerCapture(e.pointerId)}};
 paper.onpointermove=e=>{if(drag)paper.scrollLeft=drag[1]+drag[0]-e.clientX};
 paper.onlostpointercapture=()=>drag=null;
 for(const d of document.querySelectorAll('dialog')){
  d.addEventListener('click',e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()});
 }
 $('route').onchange=()=>$('route').blur();
 window.addEventListener('keydown',ev=>{
   if(ev.repeat||ev.metaKey||ev.ctrlKey||ev.altKey||document.body.classList.contains('screening'))return;
   if(document.querySelector('dialog[open]')){
     if(ev.code==='KeyM'&&atlas.open)atlas.close();
     return;
   }
   const k=ev.code;
   if(k==='KeyH'||(k==='Escape'&&document.body.classList.contains('clean'))){hide(!document.body.classList.contains('clean'));return}
   if(/^Digit[1-7]$/.test(k)){jump(+k.slice(-1)-1);return}
   const id={KeyQ:'prev',KeyE:'next',KeyC:'center',Slash:'controls',...Object.fromEntries(Object.entries(shortcuts).map(([id,k])=>['Key'+k,id]))}[k];
   if(id){ev.preventDefault();$(id).click();if(id==='sound'||id==='boat-camera')setTimeout(()=>tell($(id).getAttribute('aria-pressed')==='true'?(id==='sound'?'江声已开':'跟船视角'):(id==='sound'?'江声已关':'舟中视角')),150)}
 });
 document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'退出全屏':'全屏'});
 document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)$('help').classList.add('faded')});
 $('help').textContent='W A S D   航行　·　点击画面转头　·　Esc 释放鼠标';
 setTimeout(()=>$('help').classList.add('faded'),8500);
 updateHUD(s,c,3);
}
export function updateHUD(s,c,i){
 const v=(s.x-c.bounds[0])/(c.bounds[1]-c.bounds[0]);
 $('ship').style.left=v*100+'%';
 $('prev').disabled=v<.0013;$('next').disabled=s.x>=c.stops.at(-1)-.025;
 [...$('pins').children].forEach((pin,k)=>pin.classList.toggle('here',k===i));
}
export function takePhoto(canvas){
 canvas.toBlob(blob=>{
   if(!blob){tell('留影失败');return}
   const a=document.createElement('a');
   a.href=URL.createObjectURL(blob);
   a.download='千里江山-'+$('status').textContent.split(' · ')[0]+'-'+Date.now()+'.png';
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   tell('已生成留影');
 },'image/png');
}
