import * as T from 'three'
import { heights as grade, west, north, south, width, depth } from './extension'
import { seeded } from './world'

// Deterministic rings of crossed blade tufts. Snapping by whole cells keeps individual
// roots stationary as the camera advances. All roots use the same surveyed elevation field.
export function createLawn(
  scene: T.Scene,
  mask: T.Texture,
  climate: { value: T.Vector4 },
  phase: { value: number },
) {
  const rng = seeded(1232)
  const heights = new T.DataTexture(grade, width + 1, depth + 1, T.RedFormat, T.FloatType)
  heights.needsUpdate = true
  const g = new T.InstancedBufferGeometry()
  const xyz = [],
    normal = [],
    colors = []
  for (let b = 0; b < 3; b++) {
    const phi = b * 2.0944
    const x = Math.cos(phi),
      z = Math.sin(phi)
    xyz.push(
      0.019 * x,
      0,
      0.019 * z,
      -0.019 * x,
      0,
      -0.019 * z,
      -0.38 * z + 0.1 * x,
      1 - b * 0.13,
      0.38 * x + 0.1 * z,
    )
    for (let i = 0; i < 3; i++) {
      normal.push(0.18 * x, 0.96, 0.18 * z)
      colors.push(...(i < 2 ? [0.049, 0.093, 0.015] : [0.17, 0.241, 0.052]))
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const amount = 42500,
    seeds = new Float32Array(amount * 4)
  for (let i = 0; i < amount; i++) seeds.set([rng(), rng(), rng(), rng()], 4 * i)
  g.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4))
  g.instanceCount = amount
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const center = { value: new T.Vector3() }
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      climate,
      phase,
      center,
      heights: { value: heights },
      mask: { value: mask },
    })
    s.vertexShader =
      `uniform vec4 climate;uniform float phase;uniform vec3 center;
 uniform sampler2D heights,mask;
 attribute vec4 seed;
 float ground(vec2 p){
  vec2 ij=clamp(p+vec2(${-west}.,${-north}.),vec2(0.),vec2(${width - 1}.99,${depth - 1}.99));
  ivec2 i=ivec2(ij);
  vec2 f=fract(ij);
  return mix(mix(texelFetch(heights,i,0).r,texelFetch(heights,i+ivec2(1,0),0).r,f.x),
  mix(texelFetch(heights,i+ivec2(0,1),0).r,texelFetch(heights,i+ivec2(1),0).r,f.x),f.y);
 }\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
  vec2 d=mod(seed.xy*22.-center.xz+11.,22.)-11.;
  vec2 root=center.xz+d;
  float h=ground(root);
  vec2 uv=(vec2(root.x,-root.y)+vec2(${-west}.,${south}.))/vec2(${width}.,${depth}.);
  float blocked=dot(textureLod(mask,uv,0.).rgb,vec3(1.));
  float dist=length(d);
  float vis=(1.-smoothstep(5.6,10.9,dist))*(1.-smoothstep(3.,12.,center.y-h))*step(blocked,.28);
  if(root.x> -1.&&root.x<75.&&abs(root.y+2.61+.0145*root.x)<3.44)vis=0.;
  float a=seed.z*6.283;
  vec2 offset=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xz;
  float patchiness=sin(root.x*1.55+.16*root.y)*sin(root.y*.95+.42*root.x);
  float size=(.047+.038*seed.w+.012*patchiness)*vis;
  float wind=sin(phase*1.66+root.x*.9+root.y*.6)*(.9+climate.z);
  offset=position.y>0.?size*(offset+vec2(.14*wind,.05)):offset*vis*.42;
  vec3 transformed=vec3(root.x+offset.x,h-.02+size*position.y,root.y+offset.y);
  vColor.rgb*=vec3(1.+climate.x*.6,1.-climate.x*.26,1.+climate.y*.42)*(.77+seed.z*.48+.14*patchiness);
 `,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal*=faceDirection;',
    )
  }
  const patch = new T.Mesh(g, mat)
  patch.frustumCulled = false
  patch.receiveShadow = true
  scene.add(patch)
  return (camera: T.Camera, quality: number) => {
    center.value.copy(camera.position)
    patch.visible = climate.value.w < 0.1 && camera.position.y < 26
    g.instanceCount = quality === 0 ? 16500 : amount
  }
}
