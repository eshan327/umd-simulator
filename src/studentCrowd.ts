import * as T from 'three'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'
import { studentCount } from './studentLife'
import type { Motion } from './studentMotion'
import { headShape, styles } from './studentAccessories'
import { personalMaterial } from './studentMaterials'
import {
  bodyTime,
  cycle,
  frameCount,
  idles,
  idleStart,
  lowering,
  lowerStart,
  steps,
  study,
  studyPeriod,
  studyStart,
} from './studentAnimation'

type Look = {
  model: number
  tint: number
  tone: number
  scale: number
  pack?: number
  build: number
  style: number
  visibleColor: number
  hairColor: number
}
type Actor = {
  root: T.Group
  bone: (name: string) => T.Object3D
  mixer: T.AnimationMixer
  play: (name: string) => T.AnimationAction
}
type Sample = (seconds: number, blend: number) => void
const template = new T.Matrix4()
const color = new T.Color()

// Store the pose of each joint, not a copy of each vertex. Both GLBs use the
// same skin transforms as the near rig. Baking once keeps work independent
// of the number of people sitting in a lecture or crossing the entrance.
export async function bakeCrowd(actor: Actor, sit: () => Sample, idle: (phase: number) => void) {
  let body!: T.SkinnedMesh
  actor.root.traverse((o) => {
    if (o instanceof T.SkinnedMesh) body = o
  })
  const n = body.skeleton.bones.length
  const matrices = new Float32Array(n * 16 * frameCount)
  const bags: T.Matrix4[] = []
  const heads: T.Matrix4[] = []
  const chest = actor.bone('chest')
  const head = actor.bone('head')
  const joint = new T.Matrix4()
  let frame = 0
  function record() {
    actor.root.updateMatrixWorld(true)
    body.skeleton.update()
    for (let i = 0; i < n; i++) {
      joint.fromArray(body.skeleton.boneMatrices!, 16 * i).multiply(body.bindMatrix)
      joint.toArray(matrices, (frame * n + i) * 16)
    }
    bags.push(chest.matrixWorld.clone())
    heads.push(head.matrixWorld.clone())
    frame++
  }
  const cycle = (clip: string, count: number) => {
    actor.mixer.stopAllAction()
    const duration = actor.play(clip).getClip().duration
    for (let i = 0; i <= count; i++) {
      const phase = (i % count) / count
      actor.mixer.setTime(phase * duration)
      if (clip === 'look_around') idle(phase)
      record()
    }
    return duration
  }
  const stepTime = cycle('walk', steps)
  const idleTime = cycle('look_around', idles)
  actor.mixer.stopAllAction()
  const seated = sit()
  for (let i = 0; i < lowering; i++) {
    seated(0, i / lowering)
    record()
  }
  for (let i = 0; i <= study; i++) {
    seated(((i % study) * studyPeriod) / study, 1)
    record()
  }
  // RGBA16F is linearly filterable in WebGL 2 without a floating-point
  // extension. Fetch each matrix column at its center and blend only in Y.
  const poses = new T.DataTexture(
    Uint16Array.from(matrices, T.DataUtils.toHalfFloat),
    4 * n,
    frameCount,
    T.RGBAFormat,
    T.HalfFloatType,
  )
  poses.minFilter = poses.magFilter = T.LinearFilter
  poses.needsUpdate = true
  const material = (body.material as T.MeshStandardMaterial).clone()
  material.vertexColors = false
  material.side = T.FrontSide
  const jacket = body.name.includes('hiker')
  material.onBeforeCompile = (shader) => {
    shader.uniforms.poseAtlas = { value: poses }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `
        #include <common>
        attribute vec4 skinIndex;
        attribute vec4 skinWeight;
        uniform highp sampler2D poseAtlas;
        mat4 jointFor(float bone) {
          vec2 texel=1./vec2(textureSize(poseAtlas,0));
          vec2 p=vec2(bone*4.+.5,clothing.w+.5);
          return mat4(textureLod(poseAtlas,p*texel,0.),
            textureLod(poseAtlas,(p+vec2(1.,0.))*texel,0.),
            textureLod(poseAtlas,(p+vec2(2.,0.))*texel,0.),
            textureLod(poseAtlas,(p+vec2(3.,0.))*texel,0.));
        }`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `
        #include <beginnormal_vertex>
        mat4 pose = skinWeight.x * jointFor(skinIndex.x);
        if (skinWeight.y > 0.) pose += skinWeight.y * jointFor(skinIndex.y);
        if (skinWeight.z > 0.) pose += skinWeight.z * jointFor(skinIndex.z);
        if (skinWeight.w > 0.) pose += skinWeight.w * jointFor(skinIndex.w);
        objectNormal=mat3(pose)*objectNormal;
      `,
      )
    personalMaterial(shader, jacket)
  }
  material.customProgramCacheKey = () => (jacket ? 'campus-jacket-crowd' : 'campus-hoodie-crowd')
  const g = body.geometry
  let indices = g.index!
  if (MeshoptSimplifier.supported) {
    await MeshoptSimplifier.ready
    const vertex = g.attributes.position
    const positions = new Float32Array(vertex.count * 3)
    for (let i = 0; i < vertex.count; i++) {
      positions[3 * i] = vertex.getX(i)
      positions[3 * i + 1] = vertex.getY(i)
      positions[3 * i + 2] = vertex.getZ(i)
    }
    const [compact] = MeshoptSimplifier.simplify(Uint32Array.from(indices.array), positions, 3, 6600, 0.018)
    indices = new T.BufferAttribute(Uint16Array.from(compact), 1)
  }
  return { g, indices, material, stepTime, idleTime, bags, heads }
}
type CrowdAsset = Awaited<ReturnType<typeof bakeCrowd>>

// Use the same locks, bun and brim in a crowd. A small position tolerance
// removes hidden and nearly coplanar triangles. The three scene layers
// share the reduced indices and the near mesh's vertex attributes.
const hats = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
function crowdHair(source: T.BufferGeometry) {
  if (!MeshoptSimplifier.supported || !source.index) return source
  const prior = hats.get(source)
  if (prior) return prior
  const [index] = MeshoptSimplifier.simplify(
    Uint32Array.from(source.index.array),
    source.attributes.position.array as Float32Array,
    3,
    1368,
    0.009,
  )
  const g = new T.BufferGeometry()
  for (const [name, a] of Object.entries(source.attributes)) g.setAttribute(name, a)
  g.setIndex(new T.BufferAttribute(Uint16Array.from(index), 1))
  hats.set(source, g)
  return g
}

function instances(geometry: T.BufferGeometry, material: T.Material | T.Material[]) {
  const mesh = new T.InstancedMesh(geometry, material, studentCount)
  mesh.frustumCulled = false
  mesh.count = 0
  mesh.receiveShadow = true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}
export function crowdLayer(parent: T.Group, assets: CrowdAsset[], pack: T.Mesh, shadow: T.Mesh) {
  const packs = instances(pack.geometry, pack.material)
  const headwear = styles.map((n) => {
    const source = headShape(n)
    return instances(crowdHair(source.geometry), source.material)
  })
  const matrix = new T.Matrix4()
  const shade = instances(shadow.geometry, shadow.material)
  const groups = assets.map((asset) => {
    const g = new T.BufferGeometry()
    for (const [name, a] of Object.entries(asset.g.attributes)) if (name !== 'color') g.setAttribute(name, a)
    g.setIndex(asset.indices)
    const clothing = new T.InstancedBufferAttribute(new Float32Array(studentCount * 4), 4).setUsage(
      T.DynamicDrawUsage,
    )
    const skin = new T.InstancedBufferAttribute(new Float32Array(studentCount * 3), 3).setUsage(
      T.DynamicDrawUsage,
    )
    g.setAttribute('clothing', clothing)
    g.setAttribute('complexion', skin)
    const fibers = new T.InstancedBufferAttribute(new Float32Array(studentCount * 4), 4).setUsage(
      T.DynamicDrawUsage,
    )
    g.setAttribute('fibers', fibers)
    const mesh = instances(g, asset.material)
    return { ...asset, mesh, clothing, skin, fibers }
  })
  const meshes = [...groups.map((g) => g.mesh), packs, shade, ...headwear]
  parent.add(...meshes)
  // Match the filtered body pose exactly, including hats and straps.
  const joint = new T.Matrix4()
  function attached(samples: T.Matrix4[], frame: number) {
    const i = Math.floor(frame),
      u = frame - i
    const a = samples[i].elements,
      b = samples[i + 1].elements
    for (let j = 0; j < 16; j++) joint.elements[j] = a[j] + u * (b[j] - a[j])
    return matrix.multiplyMatrices(template, joint)
  }
  return {
    start() {
      for (const mesh of meshes) mesh.count = 0
    },
    draw(p: Motion, look: Look, y: number, t: number, close: boolean) {
      const a = groups[look.model]
      const i = a.mesh.count++
      const phase = p.person.index * 5.412
      const time = bodyTime(t, p.person.index)
      const blend = p.seated ?? 1
      const pose = p.seat
        ? blend < 1
          ? lowerStart + blend * lowering
          : studyStart + cycle(time, studyPeriod, study)
        : Number.isFinite(p.gait)
          ? cycle(phase + p.gait / (1.3 * look.scale), a.stepTime, steps)
          : idleStart + cycle(time * 0.77, a.idleTime, idles)
      color.setHex(look.tint)
      a.clothing.setXYZW(i, color.r, color.g, color.b, pose)
      color.setHex(look.tone)
      a.skin.setXYZ(i, color.r, color.g, color.b)
      color.setHex(look.hairColor)
      a.fibers.setXYZW(i, color.r, color.g, color.b, p.person.index + 1)
      const s = look.scale
      template.makeRotationY(p.yaw)
      template.elements[0] *= s * look.build
      template.elements[2] *= s * look.build
      template.elements[5] *= s
      template.elements[8] *= s
      template.elements[10] *= s
      template.setPosition(p.x, y, p.z)
      a.mesh.setMatrixAt(i, template)
      if (look.style && close) {
        const hat = headwear[look.style - 1]
        hat.setColorAt(hat.count, color.setHex(look.visibleColor))
        hat.setMatrixAt(hat.count++, attached(a.heads, pose))
      }
      if (look.pack && !p.seat && close) {
        packs.setColorAt(packs.count, color.setHex(look.pack))
        packs.setMatrixAt(packs.count++, attached(a.bags, pose))
      }
      if (!p.seat && close) shade.setMatrixAt(shade.count++, template.makeTranslation(p.x, y + 0.035, p.z))
    },
    finish() {
      for (const group of groups)
        if (group.mesh.count) {
          group.skin.needsUpdate = true
          group.fibers.needsUpdate = true
          group.clothing.needsUpdate = true
        }
      for (const mesh of meshes) {
        mesh.visible = !!mesh.count
        if (mesh.count) mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
    },
  }
}
