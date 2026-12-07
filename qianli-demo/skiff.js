import * as T from './three.module.js';

function woodTexture(bank) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(canvas.width, canvas.height);
  let seed = 38;
  const base = bank ? [99,65,42] : [157,112,65];
  for (let y=0; y<256; y++) for (let x=0; x<1024; x++) {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    const knot = Math.sin(x*.012+y*.039)*2 + Math.sin(x*.035-y*.025)*.55;
    const fibers = Math.sin(y*1.43+knot)*7 + Math.sin(y*.24+knot*.6)*9;
    const ink = Math.pow(Math.max(0,Math.sin(y*.62+knot)),12)*22;
    const i = 4*(x+1024*y);
    for (let c=0;c<3;c++) pixels.data[i+c]=base[c]+fibers-ink+(seed/4294967296-.5)*13;
    pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createSkiff() {
  const boat = new T.Group();
  const paint = (color,map) => new T.MeshStandardMaterial({color,map,roughness:.87,side:T.DoubleSide});
  const hull = paint(0xffffff,woodTexture(true));
  const deck = paint(0xffffff,woodTexture(false));
  const trim = paint(0x33251c);
  const copper = paint(0x80613c);
  const hemp = paint(0xc4a776);
  const teal = paint(0x263c36);
  const samples = 64;
  const width = t => .174*Math.pow(Math.max(.003,1-t*t),.73);
  const sheer = t => .081+.068*Math.pow(Math.abs(t),4)+.014*t;
  const point = (t, across, height) => new T.Vector3(.56*t,height,width(t)*across);
  const sides = [1,-1];
  function strip(sample, material) {
    const p=[], uv=[], idx=[];
    for (let i=0;i<=samples;i++) {
      const f=i/samples;
      for (let j=0;j<2;j++) { p.push(...sample(f,j)); uv.push(f,j); }
      if(i<samples) { const a=2*i; idx.push(a,a+1,a+2,a+1,a+3,a+2); }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);
    g.computeVertexNormals();
    boat.add(new T.Mesh(g,material));
  }
  function tube(points,r,material,s=36) {
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),s,r,6,false);
    boat.add(new T.Mesh(g,material));
  }
  function box(x,y,z,sx,sy,sz,material) {
    const o=new T.Mesh(new T.BoxGeometry(sx,sy,sz),material);
    o.position.set(x,y,z);
    boat.add(o);
    return o;
  }
  for (const side of sides) {
    for(let band=0;band<4;band++) {
      strip((f,j)=>{
        const t=2*f-1;
        const h=(band+(j===0?0:1))/4;
        return point(t,side*(.24+.76*Math.pow(h,.69)),sheer(t)*h-.060*(1-h));
      },hull);
    }
    for(let seam=1;seam<4;seam++) {
      const h=seam/4;
      tube(Array.from({length:33},(_,i)=>{
        const t=i/16-1;
        return point(t,side*(.247+.76*Math.pow(h,.69)),sheer(t)*h-.060*(1-h));
      }),.0012,trim,64);
    }
    for(const [offset,r,mat] of [[0,.007,trim],[-.014,.003,teal]]) {
      tube(Array.from({length:33},(_,i)=>{ const t=i/16-1; return point(t,side,sheer(t)+offset); }),r,mat,64);
    }
    for(const t of [-.68,-.48,-.28,0,.28,.48,.68]) {
      tube([point(t,side*.43,-.021),point(t,side*.77,.021),point(t,side*.94,sheer(t)-.013)],.004,hull,12);
    }
  }
  for(let board=0;board<9;board++) {
    strip((f,j)=>{
      const t=(2*f-1)*.965;
      return point(t,((board+(j===0?.025:.975))/9*2-1)*.67,-.007+.05*Math.pow(Math.abs(t),4));
    },deck);
  }
  for(const t of [-.61,.12,.57]) {
    const z=width(t)*.87;
    box(.56*t,.05,0,.063,.015,2*z,deck);
    for(const side of sides) {
      box(.56*t,.039,side*z*.74,.044,.012,.019,trim);
      const pin = new T.Mesh(new T.SphereGeometry(.003,8,6), copper);
      pin.position.set(.56*t,.059,side*z*.77);
      boat.add(pin);
    }
  }
  for(const t of [-.88,.84]) box(.56*t,.051,0,.04,.09,.024,hull);
  const cord=Array.from({length:100},(_,i)=>{
    const t=i/99; const a=9*Math.PI*t; const r=.010+.024*t;
    return new T.Vector3(-.31+r*Math.cos(a),.002,.026+r*.72*Math.sin(a));
  });
  tube(cord,.0021,hemp,95);
  boat.name='古式木舟 · 船板与肋骨';
  boat.scale.setScalar(.62);
  return boat;
}
