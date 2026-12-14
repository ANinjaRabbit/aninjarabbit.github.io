import * as T from './three.module.js';
import { authoredSites } from './authored-sites.js?v=16-1214';
import { currentSpeed } from './atmosphere.js?v=16-1214';

const channel = [
  [-2.525,.034,-.764],[-2.516,-.015,-.732],[-2.507,-.055,-.725],
  [-2.498,-.090,-.725],[-2.471,-.124,-.720],[-2.425,-.150,-.656],
  [-2.406,-.173,-.651],[-2.381,-.188,-.587],[-2.365,-.200,-.577],
  [-2.354,-.215,-.551]
];

const creekPaths=[channel,...authoredSites.streams];
export const creekMouths=creekPaths.map(path=>new T.Vector2(path.at(-1)[0],path.at(-1)[2]));

export function addCreeks(scene,riverLevel) {
  const widths=[1,.54,.74,.84,.63,.67];
  const updates=creekPaths.map((path,i)=>{
    const bank=new T.Group(); scene.add(bank);
    const update=addCreek(bank,riverLevel,path,creekMouths[i],widths[i]);
    return (time,x,visible)=>{bank.visible=visible && Math.abs(x-creekMouths[i].x)<2.9;if(bank.visible)update(time);};
  });
  return (time,x,visible)=>updates.forEach(update=>update(time,x,visible));
}

function addCreek(scene,riverLevel,points,creekMouth,scale) {
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z+.009)));
  const time={value:0};
  const tangent=new T.Vector3();
  const across=new T.Vector3();
  function strip(widthFactor,material,outerBed) {
    const positions=[],uv=[],index=[];
    const rows=88, columns=12;
    for(let row=0;row<=rows;row++){
      const along=row/rows;
      const center=path.getPointAt(along);
      path.getTangentAt(along,tangent);
      across.set(-tangent.y,tangent.x,0).normalize();
      const width=scale*widthFactor*(.0055+.0038*Math.sin(along*16.)**2+.007*along**3);
      for(let column=0;column<=columns;column++){
        const u=column/columns;
        const side=u*2-1;
        const ridge=outerBed ? .003*Math.sin(along*140.+side*8.)*side**2-.002 : .003+.005*(1-side**2);
        positions.push(center.x+across.x*width*side,center.y+across.y*width*side,center.z+ridge);
        uv.push(u,along);
        if(row<rows && column<columns){
          const a=row*(columns+1)+column;
          index.push(a,a+1,a+columns+1,a+1,a+columns+2,a+columns+1);
        }
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(index);
    scene.add(new T.Mesh(geometry,material));
  }
  const vertexShader=`
    varying vec2 ribbon;
    void main(){
      ribbon=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const bank=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader,
    fragmentShader:`
      varying vec2 ribbon;
      void main(){
        float rim=abs(ribbon.x*2.-1.);
        float ledge=sin(ribbon.y*153.+ribbon.x*11.+1.3*sin(ribbon.y*36.));
        vec3 rock=mix(vec3(.10,.116,.082),vec3(.28,.238,.138),.57+.29*ledge);
        float fade=smoothstep(0.,.075,ribbon.y)*(1.-smoothstep(.87,1.,ribbon.y));
        gl_FragColor=vec4(rock,(1.-smoothstep(.34,1.,rim))*.78*fade);
        #include <colorspace_fragment>
      }`
  });
  strip(2.65,bank,true);

  const water=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time},vertexShader,
    fragmentShader:`
      varying vec2 ribbon;
      uniform float time;
      void main(){
        float along=ribbon.y;
        float lateral=ribbon.x-.5;
        float ripple=sin(along*157.-time*13.+sin(lateral*21.)*2.);
        float streak=sin(along*63.-time*7.8+lateral*13.)*sin(lateral*31.+along*6.);
        float edges=1.-smoothstep(.19,.49,abs(lateral+.05*sin(along*37.)));
        float cascades=.49+.27*smoothstep(.1,.55,sin(along*21.+.4))+.24*max(streak,0.);
        float fade=smoothstep(0.,.11,along)*(1.-smoothstep(.96,1.,along));
        vec3 color=mix(vec3(.26,.37,.34),vec3(.75,.78,.63),smoothstep(-.53,.89,ripple)*.75+.08);
        gl_FragColor=vec4(color,edges*cascades*fade);
        #include <colorspace_fragment>
      }`
  });
  strip(1,water,false);

  const poolMaterial=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time},vertexShader,
    fragmentShader:`
      varying vec2 ribbon;
      uniform float time;
      void main(){
        vec2 p=ribbon-vec2(.33,.50);
        float d=length(vec2(p.x*.76,p.y));
        float fade=1.-smoothstep(.15,.47,d);
        float ripples=pow(max(0.,sin(d*62.-time*4.6)),9.);
        float broken=.4+.6*pow(abs(sin(p.x*46.+p.y*55.-time*${currentSpeed}*26.)),2.);
        gl_FragColor=vec4(.57,.65,.53,fade*ripples*broken*.40);
        #include <colorspace_fragment>
      }`
  });
  const pool=new T.Mesh(new T.PlaneGeometry(.26,.147),poolMaterial);
  pool.rotation.x=-Math.PI/2;
  pool.position.set(creekMouth.x+.028,riverLevel+.008,creekMouth.y+.014);
  pool.layers.set(2);
  pool.renderOrder=2;
  scene.add(pool);
  const sprayMaterial=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time},vertexShader,
    fragmentShader:`
      varying vec2 ribbon;
      uniform float time;
      void main(){
        float up=ribbon.y;
        float sideways=(ribbon.x-.5)-up*.15;
        float body=exp(-sideways*sideways/(.021+up*.068));
        float drift=.50+.50*sin(up*18.-time*3.8+ribbon.x*20.);
        float alpha=.18*body*(1.-smoothstep(.12,1.,up))*(.5+.5*drift);
        gl_FragColor=vec4(.71,.74,.65,alpha);
        #include <colorspace_fragment>
      }`
  });
  const spray=new T.Mesh(new T.PlaneGeometry(.061,.045),sprayMaterial);
  spray.position.set(creekMouth.x+.008,riverLevel+.0225,creekMouth.y+.021);
  spray.rotation.y=-.19;
  spray.renderOrder=3;
  scene.add(spray);
  const crossSpray=spray.clone();
  crossSpray.rotation.y+=Math.PI*.5;
  scene.add(crossSpray);
  return seconds=>{time.value=seconds;};
}
