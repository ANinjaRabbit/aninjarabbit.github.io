import * as T from './three.module.js';
import { makeSkyInscriptions, inkDeclarations, inkFragment } from './inscriptions.js';

export const atmosphere = {
  time: {value:0},
  reflection: {value:null},
  reflectionStrength: {value:1},
  shoreFlow: {value:null},
  reflectionMatrix: {value:new T.Matrix4()},
  boat: {value:new T.Vector2()},
  strength: {value:0},
  haze: {value:new T.Color(0xb0a17b)}
};

function uniforms(shader) {
  shader.uniforms.riverReflection = atmosphere.reflection;
  shader.uniforms.reflectionStrength = atmosphere.reflectionStrength;
  shader.uniforms.shoreFlow = atmosphere.shoreFlow;
  shader.uniforms.reflectionMatrix = atmosphere.reflectionMatrix;
  shader.uniforms.boatXZ = atmosphere.boat;
  shader.uniforms.riverTime = atmosphere.time;
  shader.uniforms.atmosphereStrength = atmosphere.strength;
  shader.uniforms.hazeColor = atmosphere.haze;
}

const declarations = `
uniform float riverTime, atmosphereStrength;
uniform sampler2D riverReflection;
uniform float reflectionStrength;
uniform sampler2D shoreFlow;
uniform mat4 reflectionMatrix;
uniform vec2 boatXZ;
uniform vec3 hazeColor;
varying vec3 vWorld;
`;

// Shared world-space current for each water tile and the painted inner channels.
export const currentSpeed = .145;
const waterNoise = `
  float riverHash(vec2 p) {
    vec3 h = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    h += dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  float riverNoise(vec2 p) {
    vec2 cell=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(riverHash(cell),riverHash(cell+vec2(1,0)),f.x),
               mix(riverHash(cell+vec2(0,1)),riverHash(cell+vec2(1)),f.x),f.y);
  }
`;

const waterTint = `
  vec2 q=vWorld.xz;
  vec2 shoreUV=(q-vec2(-12.,-4.4))/vec2(24.,6.5);
  vec3 shoreMap=texture2D(shoreFlow,clamp(shoreUV,0.,1.)).rgb;
  float bank=shoreMap.r;
  bank*=step(0.,shoreUV.x)*step(shoreUV.x,1.)*step(0.,shoreUV.y)*step(shoreUV.y,1.);
  // Translate persistent features downstream so motion reads with the camera at rest.
  vec2 drift=q-vec2(riverTime*${currentSpeed},0.);
  vec2 stream=drift;
  stream.y+=.018*sin(8.*drift.x+q.y*5.)+.009*sin(19.*drift.x-q.y*11.);
  float folds=riverNoise(stream*vec2(5.6,39.));
  float broken=riverNoise(drift*vec2(11.,16.));
  float line=1.-smoothstep(.018,.112,abs(folds-.54));
  float flecks=line*smoothstep(.48,.78,broken);
  float finer=sin(149.*stream.y+17.*stream.x+5.*folds-riverTime*.8);
  float nearDetail=1.-smoothstep(.006,.036,length(fwidth(q)));
  // Long broken crests are visible even in the narrow strip above the gunwale.
  // Each crest keeps its shape as it passes a fixed point on the bank.
  vec2 run=drift*vec2(2.1,9.0);
  run.x+=floor(run.y)*.618;
  vec2 cell=floor(run);
  vec2 local=fract(run)-.5;
  float seed=riverHash(cell);
  float bend=local.y-(seed-.5)*.48-.075*sin(local.x*6.+seed*7.);
  float feather=max(fwidth(drift.y)*9.,.014);
  float ridge=1.-smoothstep(.017,.029+feather,abs(bend));
  float echo=1.-smoothstep(.009,.022+feather,abs(bend+.096));
  float ends=1.-smoothstep(.07,.24+seed*.20,abs(local.x));
  float brokenCrest=(ridge+.32*echo)*ends*smoothstep(.20,.52,seed);
  float broadDetail=1.-smoothstep(.018,.066,length(fwidth(q)));
  vec2 slope=vec2((folds-.5)*1.7,(broken-.5)*.8+.23*finer);
  vec4 reflected=reflectionMatrix*vec4(vWorld,1.);
  vec2 uv=reflected.xy/max(reflected.w,.001)*.5+.5;
  uv+=vec2(.027,.022)*slope*nearDetail;
  float border=smoothstep(0.,.055,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  float grazing=pow(1.-abs(normalize(vWorld-cameraPosition).y),2.);
  vec3 mirrorColor=texture2D(riverReflection,clamp(uv,0.,1.)).rgb;
  float farWater=smoothstep(1.9,4.75,length(vWorld-cameraPosition));
  float rollEnd=smoothstep(9.6,10.8,abs(q.x));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.188,.133),max(farWater,rollEnd));
  diffuseColor.rgb=mix(diffuseColor.rgb,mirrorColor,reflectionStrength*border*(.10+.36*grazing)*mix(1.,.69,bank));
  diffuseColor.rgb*=1.+nearDetail*(folds-.5)*.35;
  diffuseColor.rgb+=nearDetail*(flecks*vec3(.108,.113,.083)+max(finer-.64,0.)*vec3(.015,.018,.013));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.66,.52),brokenCrest*broadDetail*mix(.59,.24,farWater)*(1.-bank*.85));
  diffuseColor.rgb*=1.-.14*bank*bank;
  vec2 tangent=vec2(shoreMap.b-.5,.5-shoreMap.g);
  float bankRipples=pow(max(0.,sin(bank*16.+riverNoise((q-tangent*riverTime*.095)*vec2(33.,49.))*8.)),5.);
  diffuseColor.rgb+=vec3(.056,.064,.045)*bankRipples*smoothstep(.12,.43,bank)*(1.-bank)*nearDetail;
  vec2 hull=(q-boatXZ)/vec2(.36,.109);
  diffuseColor.rgb*=1.-.45*exp(-2.6*dot(hull,hull));
`;

export function addAtmosphereToMaterial(shader, role) {
  uniforms(shader);
  const water = role === 'water' || role === 'channel';
  shader.fragmentShader = declarations + (water ? waterNoise : '') + shader.fragmentShader.replace('#include <opaque_fragment>', `
    ${role === 'water' || role === 'channel' ? waterTint : ''}
    float distanceToEye = length(vWorld-cameraPosition);
    float valley = exp(-max(vWorld.y+.20,0.0)*3.8);
    float haze = atmosphereStrength * smoothstep(.48,4.9,distanceToEye) * (.09+.31*valley);
    diffuseColor.rgb = mix(diffuseColor.rgb,hazeColor,haze);
    outgoingLight = diffuseColor.rgb;
    #include <opaque_fragment>
  `);
}

export function flowingWater(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vWorld;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvWorld = (modelMatrix * vec4(position,1.)).xyz;');
    addAtmosphereToMaterial(shader,'water');
  };
  material.customProgramCacheKey = () => 'flowing-river';
}

function distantHills(scene) {
  const ridges = [
    {depth:10.9,base:.55,color:0x999a88,opacity:.58,heights:[.12,.49,.69,.51,.32,.59,.74,.69,.49,.32,.41,.65,.81,.37,.53,.75,.56,.36,.61,.48,.18]},
    {depth:7.9,base:.22,color:0x788a76,opacity:.67,heights:[.08,.18,.46,.27,.42,.63,.35,.29,.53,.44,.28,.31,.58,.42,.48,.59,.71,.39,.25,.44,.12]}
  ];
  for (const {depth,base,color,opacity,heights} of ridges) {
    const curve = new T.CatmullRomCurve3(heights.map((h,i)=>new T.Vector3(-36+i*75/(heights.length-1),base+h,-depth)));
    const pts=[], uv=[], indices=[];
    for(let i=0;i<=180;i++) {
      const top=curve.getPoint(i/180);
      top.y += .016*Math.sin(i*.61)+.014*Math.sin(i*.28);
      pts.push(top.x,-.37,top.z,top.x,top.y,top.z);
      uv.push(i/180,0,i/180,1);
      if(i<180){const a=i*2; indices.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    const material=new T.ShaderMaterial({
      side:T.DoubleSide, transparent:true, depthWrite:false,
      uniforms:{tint:{value:new T.Color(color)},opacity:{value:opacity}},
      vertexShader:`
        varying vec2 ridgeUv;
        varying float rollX;
        void main(){
          ridgeUv=uv;
          rollX=position.x;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 ridgeUv;
        varying float rollX;
        uniform vec3 tint;
        uniform float opacity;
        void main(){
          float edge=smoothstep(0.,.13,ridgeUv.x)*(1.-smoothstep(.87,1.,ridgeUv.x));
          float grain=sin(ridgeUv.x*167.0+ridgeUv.y*33.0)*sin(ridgeUv.x*89.0-ridgeUv.y*57.0);
          float mist=exp(-pow((rollX+6.7)/2.6,2.))*.24+exp(-pow((rollX-8.8)/2.3,2.))*.28;
          float visible=smoothstep(.25+mist,.87+mist*.29,ridgeUv.y);
          gl_FragColor=vec4(tint*(.96+.05*grain),opacity*edge*visible);
          #include <colorspace_fragment>
        }`
    });
    scene.add(new T.Mesh(geometry,material));
  }
}

function oppositeBank(scene,level) {
  const profile=[.20,.27,.15,.33,.45,.19,.25,.44,.35,.20,.14,.34,.44,.24,.18,.37,.50,.34,.19,.28,.14];
  const shore=new T.CatmullRomCurve3(profile.map((height,i)=>{
    const x=-34+i*71/(profile.length-1);
    return new T.Vector3(x,height,-4.55-.50*Math.sin(x*.73)-.31*Math.cos(x*1.51));
  }));
  const points=[], indices=[];
  // Headlands differ in reach, breadth and elevation along the scroll.
  // The spaces between them leave longer views down the river bends.
  const headlands=[
    {x:-12.8,width:1.72,advance:1.15,rise:.26},
    {x:-8.45,width:1.49,advance:1.36,rise:.33},
    {x:-5.55,width:1.13,advance:1.60,rise:.20},
    {x:-.95,width:1.38,advance:.92,rise:.28},
    {x:2.65,width:1.20,advance:1.21,rise:.38},
    {x:7.10,width:.91,advance:1.45,rise:.24},
    {x:11.35,width:1.46,advance:1.18,rise:.17},
    {x:15.9,width:1.82,advance:.98,rise:.34}
  ];
  const rows=18, segments=420;
  for(let i=0;i<=segments;i++){
    const crest=shore.getPoint(i/segments);
    let advance=0,rise=0;
    for(const headland of headlands) {
      const ridge=Math.exp(-Math.pow((crest.x-headland.x)/headland.width,2));
      advance+=headland.advance*ridge;
      rise+=headland.rise*ridge;
    }
    for(let j=0;j<=rows;j++){
      const across=j/rows;
      const relief=Math.sin(Math.PI*across)**1.15;
      const detail=.031*Math.sin(crest.x*4.4+across*3.)+.019*Math.sin(crest.x*11.6+10.*across);
      points.push(crest.x,level-.029+(crest.y+.21+rise+detail)*relief,crest.z-2.5*across+advance*(1-across));
      if(i<segments && j<rows) {
        const k=i*(rows+1)+j;
        indices.push(k,k+rows+1,k+1,k+1,k+rows+1,k+rows+2);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setIndex(indices);
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{level:{value:level},hazeColor:atmosphere.haze},
    vertexShader:`
      varying vec3 bankPoint;
      void main(){
        bankPoint=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 bankPoint;
      uniform vec3 hazeColor;
      uniform float level;
      ${waterNoise}
      void main(){
        float height=bankPoint.y-level;
        if(height<0.)discard;
        float coarse=riverNoise(bankPoint.xz*vec2(2.7,5.8));
        float brush=riverNoise(bankPoint.xz*vec2(13.,9.));
        vec3 normal=normalize(cross(dFdx(bankPoint),dFdy(bankPoint)));
        float shade=abs(dot(normal,normalize(vec3(-.42,.81,.41))));
        vec3 pigment=mix(vec3(.112,.166,.132),vec3(.263,.275,.169),coarse);
        float mist=smoothstep(3.,10.,length(cameraPosition-bankPoint))*.33;
        mist+=.24*(1.-smoothstep(0.,.19,height));
        vec3 color=mix(pigment*(.84+.20*shade+.24*brush),hazeColor,mist);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name='雾中对岸';
  scene.add(mesh);
}

function distantWater(scene,level) {
  const material=new T.MeshBasicMaterial({color:0x686c53,side:T.DoubleSide});
  flowingWater(material);
  const plane=new T.Mesh(new T.PlaneGeometry(77,18.2),material);
  plane.rotation.x=-Math.PI/2;
  plane.position.set(1,level-.008,-7.0);
  plane.layers.set(2);
  plane.name='连续远水';
  scene.add(plane);
}

function driftingLeaves(scene,level) {
  // A folded willow leaf, with its midrib raised just above the water.
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -.012,0,0, -.003,.0001,.0026, .001,.0011,.0004,
    .004,.0001,.0021, .014,0,-.001, .001,.0001,-.0023
  ],3));
  geometry.setIndex([0,1,2,1,3,2,2,3,4,0,2,5,2,4,5]);
  const count=72;
  const leaves=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}),count);
  const palette=[0x90834c,0x8d713f,0x788051,0xb29b65];
  for(let i=0;i<count;i++) leaves.setColorAt(i,new T.Color(palette[i%palette.length]));
  leaves.layers.set(2);
  leaves.frustumCulled=false;
  scene.add(leaves);
  const pose=new T.Object3D();
  const random=i=>T.MathUtils.euclideanModulo(Math.sin(i*127.1+31.7)*43758.545,1);
  const seeds=Array.from({length:count},(_,i)=>({
    x:random(i)*26,z:-.17-random(i+count)*.47,scale:.53+random(i+2*count)*.40,
    angle:random(i+3*count)*Math.PI
  }));
  return time=>{
    seeds.forEach((seed,i)=>{
      const x=(seed.x+time*currentSpeed)%26-13;
      pose.position.set(x,level+.0015,seed.z+.011*Math.sin(x*5.4+i));
      pose.rotation.y=seed.angle+.25*Math.sin(time*.64+i);
      pose.scale.setScalar(seed.scale);
      pose.updateMatrix();
      leaves.setMatrixAt(i,pose.matrix);
    });
    leaves.instanceMatrix.needsUpdate=true;
  };
}

function makeWake(scene,level) {
  const history=[];
  const length=52;
  let lastTime=0, previous=null;
  const ribbons=[-1,1].map(side=>{
    const position=new T.BufferAttribute(new Float32Array(length*6),3);
    const alpha=new T.BufferAttribute(new Float32Array(length*2),1);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',position);
    geometry.setAttribute('fade',alpha);
    const indices=[];
    for(let i=0;i<length-1;i++){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
    geometry.setIndex(indices);
    const material=new T.ShaderMaterial({
      side:T.DoubleSide, transparent:true, depthWrite:false,
      vertexShader:`attribute float fade; varying float a; void main(){ a=fade; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`varying float a; void main(){gl_FragColor=vec4(.45,.49,.36,a);
      #include <colorspace_fragment>
      }`
    });
    const mesh=new T.Mesh(geometry,material);
    mesh.visible=false;
    mesh.frustumCulled=false;
    mesh.renderOrder=3;
    mesh.layers.set(2);
    scene.add(mesh);
    return {side,position,alpha,mesh};
  });
  return (x,z,time,enabled)=>{
    if (previous && Math.hypot(x-previous.x,z-previous.z)>.35) { history.length=0; previous=null; }
    if (!previous) previous={x,z};
    if(time-lastTime>.055){
      const dx=x-previous.x,dz=z-previous.z;
      const distance=Math.hypot(dx,dz);
      if(enabled && distance>.004 && distance<.35){
        const nx=-dz/distance,nz=dx/distance;
        history.unshift({x:x-dx/distance*.13,z:z-dz/distance*.13,nx,nz,time});
        history.length=Math.min(history.length,length);
      }
      if(distance>.004) previous={x,z};
      lastTime=time;
    }
    while(history.length && time-history.at(-1).time>=2.35)history.pop();
    const active=enabled && history.length>1;
    for(const {side,position,alpha,mesh} of ribbons){
      mesh.visible=active;
      if(!active)continue;
      for(let i=0;i<length;i++){
        const sample=history[i] ?? history.at(-1);
        const age=sample ? time-sample.time : 4;
        const fade=enabled && i<history.length ? Math.max(0,1-age/2.35)*.42 : 0;
        for(let k=0;k<2;k++){
          const offset=side*(.034+Math.min(age,2.35)*.042+k*.009);
          position.setXYZ(i*2+k,(sample?.x ?? x)+currentSpeed*Math.min(age,2.35)+(sample?.nx ?? 0)*offset,level+.003,(sample?.z ?? z)+(sample?.nz ?? 0)*offset);
          alpha.setX(i*2+k,fade*(k===0 ? .25 : 1));
        }
      }
      position.needsUpdate=alpha.needsUpdate=true;
    }
  };
}

export function setWaterReflection(enabled) {
  atmosphere.reflectionStrength.value=Number(enabled);
}

export function makeReflection(renderer, scene, level) {
  const target = new T.WebGLRenderTarget(512,288,{depthBuffer:true});
  atmosphere.reflection.value=target.texture;
  const mirror = new T.PerspectiveCamera();
  const direction = new T.Vector3();
  const clipping = new T.Plane(new T.Vector3(0,1,0),-level+.002);
  let lastTime=-1;
  return (camera,time)=>{
    if (!atmosphere.reflectionStrength.value || time-lastTime<1/18)return;
    lastTime=time;
    mirror.position.copy(camera.position);
    mirror.position.y=2*level-camera.position.y;
    camera.getWorldDirection(direction);
    direction.y *= -1;
    mirror.lookAt(mirror.position.clone().add(direction));
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.updateMatrixWorld();
    atmosphere.reflectionMatrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    renderer.clippingPlanes = [clipping];
    renderer.setRenderTarget(target);
    renderer.render(scene,mirror);
    renderer.setRenderTarget(null);
    renderer.clippingPlanes = [];
  };
}

export function setupAtmosphere(scene, sky, level, onInscription) {
  const dryMap=new T.DataTexture(new Uint8Array([0,128,128,255]),1,1);
  dryMap.needsUpdate=true;
  atmosphere.shoreFlow.value=dryMap;
  new T.TextureLoader().load('./assets/shore_flow.png?v=14-1214',map=>{
    map.generateMipmaps=false;
    map.minFilter=T.LinearFilter;
    atmosphere.shoreFlow.value=map;
    dryMap.dispose();
  });
  const inscriptions=makeSkyInscriptions(onInscription);
  const skyMaterial=new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    uniforms:{time:atmosphere.time,tint:{value:new T.Color(...sky)},...inscriptions.uniforms},
    vertexShader:`
      varying vec3 skyDir;
      void main(){
        skyDir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`
      varying vec3 skyDir;
      uniform float time;
      uniform vec3 tint;
      ${waterNoise}
      ${inkDeclarations}
      float cloudDensity(vec2 p){
        return .56*riverNoise(p)+.28*riverNoise(p*2.11+vec2(13.,7.))
             + .11*riverNoise(p*4.23-vec2(8.,11.))+.05*riverNoise(p*8.49);
      }
      void main(){
        vec3 ray=normalize(skyDir);
        vec3 sunlight=normalize(vec3(-.62,.15,-.78));
        float lightward=pow(max(dot(ray,sunlight),0.),4.);
        float elevation=max(ray.y,0.);
        vec3 horizon=mix(tint,vec3(.67,.55,.38),.77);
        vec3 zenith=vec3(.155,.268,.326);
        vec3 tone=mix(horizon,zenith,smoothstep(.015,.65,elevation));
        tone+=vec3(.13,.075,.026)*lightward*exp(-elevation*3.);

        // Intersect two distant horizontal cloud layers by sky direction,
        // keeping their horizon perspective and drift as the viewer turns.
        vec2 clouds=ray.xz/max(.085,elevation);
        vec2 bank=clouds*vec2(.54,1.05)+vec2(7.5,12.)-vec2(time*.008,0.);
        float body=cloudDensity(bank);
        float coverage=smoothstep(.39,.59,body)*smoothstep(.032,.15,elevation);
        float shaded=smoothstep(.47,.71,body);
        vec3 edge=mix(vec3(.71,.72,.69),vec3(.91,.79,.59),lightward*.70);
        vec3 underside=mix(vec3(.34,.43,.47),vec3(.57,.52,.44),lightward*.66);
        tone=mix(tone,mix(edge,underside,shaded*.85),coverage*.84);

        vec2 upper=vec2(clouds.x-clouds.y*.43,clouds.y+clouds.x*.14);
        float wisps=cloudDensity(upper*vec2(.52,2.35)+vec2(19.,5.)-vec2(time*.012,0.));
        float cirrus=smoothstep(.52,.76,wisps)*smoothstep(.11,.39,elevation)*(1.-coverage*.75);
        tone=mix(tone,vec3(.74,.78,.75),cirrus*.49);
        float distantMist=exp(-abs(ray.y-.035)*16.)*.37;
        tone=mix(tone,horizon+vec3(.075,.065,.045),distantMist);
        ${inkFragment}
        tone+=(riverHash(gl_FragCoord.xy)-.5)*.003;
        gl_FragColor=vec4(tone,1.);
        #include <colorspace_fragment>
      }`
  });
  const skyDome=new T.Mesh(new T.SphereGeometry(35,32,20),skyMaterial);
  // Fill only the remaining background pixels after all opaque surfaces.
  skyDome.renderOrder=100;
  scene.add(skyDome);
  distantWater(scene,level);
  oppositeBank(scene,level);
  distantHills(scene);
  const wake=makeWake(scene,level);
  const leaves=driftingLeaves(scene,level);
  return (camera,state,time,enabled)=>{
    atmosphere.time.value=time;
    inscriptions.update(camera,state.x,time);
    const x=state.x;
    atmosphere.boat.value.set(x,state.z);
    atmosphere.strength.value=T.MathUtils.smoothstep(x,-4.2,-2.75)*(1-T.MathUtils.smoothstep(x,.45,2.0));
    skyDome.position.copy(camera.position);
    wake(x,state.z,time,enabled);
    leaves(time);
  };
}
