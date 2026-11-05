// Match a pure mixed world without deforming any asset positions.
// Only the environment uses this projection; the near boat remains perspective.
export function installMixedCamera(viewer, referenceZ) {
 const material=viewer.splatMesh.material;
 const uniform={value:1};
 material.uniforms.mixedCamera=uniform;
 material.uniforms.mixedReferenceZ={value:referenceZ};
 material.vertexShader='uniform float mixedCamera;\nuniform float mixedReferenceZ;\n'+material.vertexShader;
 const center='vec4 clipCenter = projectionMatrix * viewCenter;';
 const jacobian='mat3 W = transpose(mat3(transformModelViewMatrix));';
 if(!material.vertexShader.includes(center)||!material.vertexShader.includes(jacobian))throw Error('Unsupported Gaussian shader version');
 material.vertexShader=material.vertexShader.replace(center,center+'\nif (mixedCamera > 0.5) { clipCenter.x = projectionMatrix[0][0] * viewCenter.x * (-viewCenter.z) / mixedReferenceZ; }');
 material.vertexShader=material.vertexShader.replace(jacobian,'if (mixedCamera > 0.5) { J[0] = vec3(-focal.x / mixedReferenceZ, 0.0, 0.0); }\n'+jacobian);
 material.needsUpdate=true;
 // The stock CPU culler assumes a perspective horizontal frustum. Include all
 // nodes for sorting so it cannot discard valid orthographic-horizontal splats.
 const gather=viewer.gatherSceneNodesForSort.bind(viewer);
 viewer.gatherSceneNodesForSort=()=>gather(true);
 return enabled=>{uniform.value=enabled?1:0;};
}
