import * as T from './three.module.js';

const entries=[
  {key:'puguang',x:-10.07,range:.34,ratio:413/509,width:.48},
  {key:'caijing',x:-9.35,range:.48,ratio:166/396,width:.25},
  {key:'qianlong',x:10.21,range:.75,ratio:647/250,width:1.05}
];

export function makeSkyInscriptions(onReveal) {
  const loader=new T.TextureLoader();
  const blank=new T.DataTexture(new Uint8Array([0,0,0,0]),1,1);
  blank.needsUpdate=true;
  const ink={value:blank};
  const panel={value:new T.Vector4(0,.58,1,1)};
  const reveal={value:0};
  const alpha={value:0};
  for(const entry of entries) {
    loader.load(`./assets/inscription_${entry.key}.png`,texture=>{
      texture.anisotropy=2;
      entry.texture=texture;
    });
  }
  let shown=null, started=0, last=0;
  function update(camera,x,time) {
    const dt=Math.min(time-last,.10);
    last=time;
    const entry=entries.find(site=>site.texture && Math.abs(x-site.x)<site.range);
    if(entry!==shown && alpha.value<.025){
      shown=entry ?? null;
      started=time;
      ink.value=shown?.texture ?? blank;
    }
    if(shown){
      const width=Math.min(shown.width,Math.max(.23,camera.aspect*.94));
      const height=Math.min(.51,width/shown.ratio);
      const centerY=shown.key==='qianlong'?.53:.63;
      const centerX=shown.key==='puguang' && camera.aspect>1 ?.19:.02;
      panel.value.set(centerX,centerY,Math.min(width,height*shown.ratio),height);
    }
    const inside=entry && entry===shown;
    const strength=inside ? 1-T.MathUtils.smoothstep(Math.abs(x-entry.x),entry.range*.70,entry.range) : 0;
    alpha.value=T.MathUtils.damp(alpha.value,strength,strength>alpha.value?3.6:2.1,dt);
    reveal.value=T.MathUtils.smoothstep(time-started,0,2.6);
    if(shown && inside && reveal.value>.78 && alpha.value>.60 && !shown.discovered){
      shown.discovered=true;
      onReveal(shown.key);
    }
  }
  return {uniforms:{ink,panel,reveal,inkAlpha:alpha},update};
}

export const inkDeclarations=`
  uniform sampler2D ink;
  uniform vec4 panel;
  uniform float reveal, inkAlpha;
`;

export const inkFragment=`
  if(inkAlpha>.002 && ray.z<-.1){
    vec2 projected=ray.xy/-ray.z;
    vec2 glyph=(projected-panel.xy)/panel.zw+.5;
    if(all(greaterThanEqual(glyph,vec2(0.))) && all(lessThanEqual(glyph,vec2(1.)))){
      float drift=riverNoise(glyph*vec2(18.,12.));
      float stroke=texture2D(ink,glyph).a;
      float head=reveal*1.21-.11-(1.-glyph.x)+(drift-.5)*.09;
      float wash=smoothstep(-.035,.067,head);
      float rim=(1.-smoothstep(.014,.11,abs(head)))*(1.-smoothstep(.78,1.,reveal));
      vec3 luminous=vec3(.91,.61,.26);
      vec3 inkColor=mix(vec3(.046,.065,.058),luminous,rim*.77);
      float bloom=stroke*rim*.37;
      float mote=smoothstep(.983,1.,riverHash(floor(glyph*vec2(105.,63.)+vec2(0.,time*.6))))*rim*.21;
      tone=mix(tone,luminous,(bloom+mote)*inkAlpha);
      tone=mix(tone,inkColor,stroke*wash*inkAlpha*.92);
    }
  }
`;
