function groupItems(values, key) {
  const groups=new Map();
  for (const value of values) {
    const id=key(value);
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(value);
  }
  return groups;
}
import * as T from './three.module.js';
import { authoredSites } from './authored-sites.js?v=16-1214';

export function addPaintedLandmarks(scene) {
  const group=new T.Group();
  group.name='Jiangnan pavilion, footbridge and hillside groves';
  scene.add(group);
  const material=(color)=>new T.MeshStandardMaterial({color,roughness:.94});
  const timber=material(0x65503a);
  const shadow=material(0x403629);
  const stone=material(0x81755a);
  const tile=material(0x4e5146);
  tile.side=T.DoubleSide;
  const plaster=material(0xaa9771);
  const unitBox=new T.BoxGeometry(1,1,1);
  function box(parent,x,y,z,dx,dy,dz,finish){
    const mesh=new T.Mesh(unitBox,finish);
    mesh.position.set(x,y,z);
    mesh.scale.set(dx,dy,dz);
    parent.add(mesh);
    return mesh;
  }
  function beam(parent,from,to,width,depth,finish) {
    const mid=from.clone().lerp(to,.5);
    const length=from.distanceTo(to);
    const mesh=box(parent,mid.x,mid.y,mid.z,width,length,depth,finish);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.clone().sub(from).normalize());
  }

  // Screen-matched against the painted trestle. Footings descend into the ravine.
  const mainBridge=new T.CatmullRomCurve3([
    new T.Vector3(-2.438,-.130,-.697),new T.Vector3(-2.417,-.121,-.704),
    new T.Vector3(-2.389,-.111,-.720),new T.Vector3(-2.360,-.109,-.726),
    new T.Vector3(-2.333,-.108,-.728),new T.Vector3(-2.311,-.108,-.731)
  ]);
  function buildBridge(bridge,planks,posts){
    const span=bridge.getLength();
    for(let i=0;i<=planks;i++){
      const t=i/planks;
      const p=bridge.getPoint(t);
      const dir=bridge.getTangent(t);
      const plank=box(group,p.x,p.y,p.z,span/planks*1.13,.0028,.021,i%4===0?shadow:timber);
      plank.rotation.y=-Math.atan2(dir.z,dir.x);
    }
    for(const side of [-1,1]){
      let previous;
      for(let i=0;i<=posts;i++){
        const p=bridge.getPoint(i/posts);
        p.z+=side*.009;
        const top=p.clone().add(new T.Vector3(0,.010,0));
        beam(group,p,top,.0019,.0021,timber);
        if(previous)beam(group,previous,top,.0016,.0018,timber);
        if(i>0 && i<posts && i%2===0){
          const foot=p.clone();
          foot.y-=.029+.027*Math.sin(Math.PI*i/posts);
          beam(group,foot,p,.0036,.0038,shadow);
          const brace=bridge.getPoint((i+1.15)/posts);
          brace.z=p.z;
          beam(group,foot.clone().lerp(p,.56),brace,.0017,.0019,timber);
        }
        previous=top;
      }
    }
  }
  buildBridge(mainBridge,26,9);
  const coveredBridge=new T.CatmullRomCurve3(authoredSites.bridge.map(point=>new T.Vector3(...point)));
  buildBridge(coveredBridge,64,20);

  function roof(parent,x,y,z,width,depth,rise){
    for(const side of [-1,1]){
      const positions=[], indices=[];
      const rows=9,cols=16;
      const profile=(u,v)=>new T.Vector3(x+u*width*.5,y+rise*(1-v)**1.65+.0035*Math.abs(u)**5*v**1.7,z+side*v*depth*.5);
      for(let row=0;row<=rows;row++){
        for(let col=0;col<=cols;col++){
          const p=profile(2*col/cols-1,row/rows);
          positions.push(p.x,p.y,p.z);
          if(row<rows&&col<cols){
            const a=row*(cols+1)+col;
            indices.push(a,a+cols+1,a+1,a+1,a+cols+1,a+cols+2);
          }
        }
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      parent.add(new T.Mesh(geometry,tile));
      for(let col=0;col<=12;col++){
        const u=2*col/12-1;
        for(let j=0;j<4;j++){
          const a=profile(u,j/4),b=profile(u,(j+1)/4);
          a.y+=.0008;
          b.y+=.0008;
          beam(parent,a,b,.001,.001,shadow);
        }
      }
      beam(parent,profile(-.97,1),profile(.97,1),.0018,.0018,shadow);
    }
    box(parent,x,y+rise+.0007,z,width*.99,.0022,.0023,shadow);
  }
  function pavilion(x,y,z,scale,angle,open){
    const house=new T.Group();
    house.position.set(x,y,z);
    house.rotation.y=angle;
    house.scale.setScalar(scale);
    group.add(house);
    box(house,0,-.006,0,.042,.018,.029,stone);
    box(house,0,.003,0,.043,.0035,.030,timber);
    if(!open)box(house,0,.013,0,.034,.019,.020,plaster);
    for(const a of [-1,1])for(const b of [-1,1]){
      box(house,a*.017,.015,b*.0105,.0025,.025,.0026,shadow);
    }
    if(open){
      for(const z of [-.011,.011])box(house,0,.009,z,.034,.0018,.002,timber);
    }else{
      box(house,0,.010,.0106,.006,.012,.0013,shadow);
      for(const x of [-.010,.010])box(house,x,.016,.0107,.006,.0045,.001,shadow);
    }
    box(house,0,.025,0,.039,.003,.027,timber);
    roof(house,0,.027,0,.051,.037,.012);
  }
  pavilion(-2.071,-.054,-.819,1,-.18,true);
  pavilion(-2.047,-.057,-.829,.64,.29,false);
  for(const site of authoredSites.houses)pavilion(...site);
  const gate=coveredBridge.getPointAt(.48);
  const footing=-.224;
  box(group,gate.x,(gate.y+footing)/2,gate.z,.035,gate.y-footing,.024,stone);
  pavilion(gate.x,gate.y+.002,gate.z,1.06,0,true);

  // Each grove is positioned at the roots of the corresponding painted trees.
  const trees=[
    [-2.625,-.175,-.549,.034],[-2.610,-.171,-.546,.039],[-2.593,-.174,-.544,.031],
    [-2.580,-.175,-.547,.047],[-2.557,-.175,-.543,.035],[-2.539,-.174,-.550,.042],
    [-2.524,-.170,-.552,.037],[-2.508,-.173,-.551,.027],
    [-2.452,-.125,-.698,.029],[-2.444,-.131,-.715,.042],[-2.433,-.126,-.721,.033],
    [-2.419,-.062,-.751,.022],[-2.369,-.058,-.809,.028],[-2.328,-.036,-.804,.029],
    [-2.190,-.053,-.712,.030],[-2.151,-.063,-.730,.035],[-2.122,-.081,-.728,.041],
    [-2.094,-.089,-.721,.025],[-2.072,-.092,-.710,.034],[-2.046,-.098,-.711,.028],
    [-2.025,-.106,-.738,.039],[-2.008,-.099,-.750,.032],[-1.981,-.113,-.720,.037]
  ];
  trees.push(...authoredSites.groves);
  const trunkGeometry=new T.CylinderGeometry(.56,1,1,5);
  const canopy=material(0xffffff);
  const sharedLeaves=makeCanopyGeometry();
  // Preserve the shape and pigment seed of each existing tree while
  // allowing the renderer to cull smaller stands independently.
  for(const bank of groupItems(trees,tree=>Math.floor(tree[0]/1.5)).values()){
    const groups=groupItems(bank.map((tree,seed)=>[tree,seed]),([tree])=>Math.floor(tree[0]/.48));
    for(const grove of groups.values())plantGrove(grove);
  }

  function plantGrove(trees){
    const wood=new T.InstancedMesh(trunkGeometry,shadow,trees.length*5);
    const leaves=new T.InstancedMesh(sharedLeaves,canopy,trees.length*25);
    group.add(wood,leaves);
    const pose=new T.Object3D(), up=new T.Vector3(0,1,0);
    const greens=[0x49513a,0x5a613e,0x646647,0x767450,0x51573b].map(color=>new T.Color(color));
    function branch(i,a,b,radius){
      pose.position.copy(a).lerp(b,.5);
      pose.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());
      pose.scale.set(radius,a.distanceTo(b),radius);
      pose.updateMatrix();
      wood.setMatrixAt(i,pose.matrix);
    }
    trees.forEach(([[x,y,z,h],seed],i)=>{
      const trunk=new T.Vector3(x,y-.033,z-.012);
      const crown=new T.Vector3(x+h*.105*Math.sin(seed*5.3),y+h*.80,z+h*.13*Math.cos(seed));
      branch(i*5,trunk,crown,h*.035);
      for(let j=0;j<4;j++){
        const angle=seed*2.4+j*1.57;
        const root=trunk.clone().lerp(crown,.54+j*.067);
        const end=crown.clone().add(new T.Vector3(Math.cos(angle)*h*.29,-h*.06*j,Math.sin(angle)*h*.25));
        branch(i*5+j+1,root,end,h*.021);
      }
      for(let j=0;j<25;j++){
        const phase=seed*3.27+j*2.4;
        const reach=Math.sqrt(j/25)*h;
        pose.position.set(crown.x+Math.cos(phase)*reach*.35,crown.y+j%5*h*.045,crown.z+Math.sin(phase)*reach*.29);
        pose.rotation.set(.07*Math.sin(phase),phase,.16*Math.cos(phase));
        pose.scale.set(h*(.091+.037*Math.sin(2.4*j+seed)),h*.058,h*.088);
        pose.updateMatrix();
        leaves.setMatrixAt(i*25+j,pose.matrix);
        leaves.setColorAt(i*25+j,greens[(seed+j*3)%greens.length]);
      }
    });
    wood.computeBoundingSphere();
    leaves.computeBoundingSphere();
  }

  group.updateMatrixWorld(true);
  const boxes=[];
  group.traverse(child=>{if(child.isMesh && child.geometry===unitBox) boxes.push(child);});
  const byMaterial=groupItems(boxes,box=>box.material);
  for(const [finish,matching] of byMaterial) {
    const sections=groupItems(matching,box=>Math.floor(box.matrixWorld.elements[12]/1.5));
    for(const section of sections.values()){
      const batch=new T.InstancedMesh(unitBox,finish,section.length);
      section.forEach((box,i)=>{
        batch.setMatrixAt(i,box.matrixWorld);
        box.removeFromParent();
      });
      batch.computeBoundingSphere();
      group.add(batch);
    }
  }

  const items=[];
  group.traverse(o=>{
    if(!o.isMesh)return;
    const box=new T.Box3().setFromObject(o);
    if (!box.isEmpty()) items.push([o,box.getCenter(new T.Vector3()).x]);
  });
  return (x,visible)=>{for(const [o,c] of items)o.visible=visible && Math.abs(c-x)<2.9;};
}

function makeCanopyGeometry() {
  const source=new T.IcosahedronGeometry(1,4);
  const position=source.attributes.position;
  const normal=source.attributes.normal;
  const unique=new Map(), points=[], normals=[], indices=[];
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const direction=[normal.getX(i),normal.getY(i),normal.getZ(i)];
    const key=[x,y,z,...direction].map(value=>Math.round(value*1e6)).join(',');
    if(!unique.has(key)){
      unique.set(key,points.length/3);
      const contour=1+.17*Math.sin(9*x+4*z)*Math.cos(6*y-3*z)+.055*Math.sin(31*z-15*x);
      points.push(x*contour,y*contour,z*contour);
      normals.push(...direction);
    }
    indices.push(unique.get(key));
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setIndex(indices);
  source.dispose();
  return geometry;
}
