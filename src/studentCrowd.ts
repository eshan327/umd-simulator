import * as T from 'three'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'
import { studentCount } from './studentLife.ts'
import { appendInstance, changed } from './studentBatch.ts'
import type { Motion } from './studentMotion'
import { headShape, styles } from './studentAccessories.ts'
import { personalMaterial } from './studentMaterials.ts'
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
} from './studentAnimation.ts'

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
  canopy?: number
}
type Actor = {
  root: T.Group
  bone: (name: string) => T.Object3D
  mixer: T.AnimationMixer
  play: (name: string) => T.AnimationAction
}
type Sample = (seconds: number, blend: number) => void
type Activity = 'lecture' | 'read' | 'rest' | 'rain' | 'dry'
// Alternate seated loops and rainy walk/idle follow the main clips. This
// preserves the original frame numbers and does not add a shader branch.
const readStart = frameCount
const restStart = readStart + study + 1
const rainStart = restStart + study + 1
const frames = rainStart + lowerStart
export function tiltUmbrella(rotation: T.Euler, t: number) {
  rotation.set(-0.2 + 0.022 * Math.sin(2.5 * t), 0, -0.171 + 0.025 * Math.sin(3.2 * t))
}
const template = new T.Matrix4()
// This fixed palette repeats across all three scenes. Linearize once.
const palette = new Map<number, T.Color>()
function pigment(hex: number) {
  let color = palette.get(hex)
  if (!color) palette.set(hex, (color = new T.Color(hex)))
  return color
}

// Store the pose of each joint, not a copy of each vertex. Both GLBs use the
// same skin transforms as the near rig. Baking once keeps work independent
// of the number of people sitting in a lecture or crossing the entrance.
export async function bakeCrowd(
  actor: Actor,
  sit: (reading: boolean, attentive: boolean) => Sample,
  idle: (phase: number) => void,
  grip: () => void,
) {
  let body!: T.SkinnedMesh
  actor.root.traverse((o) => {
    if (o instanceof T.SkinnedMesh) body = o
  })
  const n = body.skeleton.bones.length
  const matrices = new Float32Array(n * 16 * frames)
  const bags: T.Matrix4[] = []
  const heads: T.Matrix4[] = []
  const hands: T.Vector3[] = []
  const chest = actor.bone('chest')
  const head = actor.bone('head')
  const hand = actor.bone('hand_R')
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
    if (frame >= rainStart) hands.push(new T.Vector3(0, 0.072, 0.003).applyMatrix4(hand.matrixWorld))
    frame++
  }
  const cycle = (clip: string, count: number) => {
    actor.mixer.stopAllAction()
    const duration = actor.play(clip).getClip().duration
    for (let i = 0; i <= count; i++) {
      const phase = (i % count) / count
      actor.mixer.setTime(phase * duration)
      if (clip === 'look_around') idle(phase)
      if (frame >= rainStart) grip()
      record()
    }
    return duration
  }
  const stepTime = cycle('walk', steps)
  const idleTime = cycle('look_around', idles)
  for (const mode of ['lecture', 'read', 'rest']) {
    actor.mixer.stopAllAction()
    const seated = sit(mode !== 'rest', mode === 'lecture')
    if (mode === 'lecture')
      for (let i = 0; i < lowering; i++) {
        seated(0, i / lowering)
        record()
      }
    for (let i = 0; i <= study; i++) {
      seated(((i % study) * studyPeriod) / study, 1)
      record()
    }
  }
  cycle('walk', steps)
  cycle('look_around', idles)
  // RGBA16F is linearly filterable in WebGL 2 without a floating-point
  // extension. Fetch each matrix column at its center and blend only in Y.
  const poses = new T.DataTexture(
    Uint16Array.from(matrices, T.DataUtils.toHalfFloat),
    4 * n,
    frames,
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
  // The accessory pass also uses the simplifier when the body is already compact.
  if (MeshoptSimplifier.supported) await MeshoptSimplifier.ready
  if (MeshoptSimplifier.supported && indices.count > 6600) {
    const vertex = g.attributes.position
    const positions = new Float32Array(vertex.count * 3)
    for (let i = 0; i < vertex.count; i++) {
      positions[3 * i] = vertex.getX(i)
      positions[3 * i + 1] = vertex.getY(i)
      positions[3 * i + 2] = vertex.getZ(i)
    }
    const [compact] = MeshoptSimplifier.simplify(
      Uint32Array.from(indices.array),
      positions,
      3,
      6600,
      0.018,
    )
    indices = new T.BufferAttribute(Uint16Array.from(compact), 1)
  }
  return { g, indices, material, stepTime, idleTime, bags, heads, hands }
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
    0.012,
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
export function crowdLayer(
  parent: T.Group,
  assets: CrowdAsset[],
  pack: T.Mesh,
  shadow: T.Mesh,
  book: T.Mesh,
  umbrella: T.Mesh,
) {
  const packs = instances(pack.geometry, pack.material)
  const books = instances(book.geometry, book.material)
  const canopies = instances(umbrella.geometry, umbrella.material)
  const rotation = new T.Euler()
  const handle = new T.Vector3()
  book.updateMatrix()
  const stowed = new T.Matrix4().makeRotationZ(0.06).scale(new T.Vector3().setScalar(0.81))
  stowed.setPosition(-0.033, -0.29, 0.26)
  const headwear = styles.map((n) => {
    const source = headShape(n)
    return instances(crowdHair(source.geometry), source.material)
  })
  const matrix = new T.Matrix4()
  const shade = instances(shadow.geometry, shadow.material)
  const groups = assets.map((asset) => {
    const g = new T.BufferGeometry()
    for (const [name, a] of Object.entries(asset.g.attributes))
      if (name !== 'color') g.setAttribute(name, a)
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
  const meshes = [...groups.map((g) => g.mesh), packs, shade, ...headwear, books, canopies]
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
    draw(p: Motion, look: Look, y: number, t: number, action: Activity, indoor: boolean) {
      const a = groups[look.model]
      const i = a.mesh.count
      const phase = p.person.index * 5.412
      const time = bodyTime(t, p.person.index)
      const blend = p.seated ?? 1
      const seatedStart = action === 'read' ? readStart : action === 'rest' ? restStart : studyStart
      const rain = action === 'rain' && !p.seat && look.canopy
      let pose = p.seat
        ? blend < 1
          ? lowerStart + blend * lowering
          : seatedStart + cycle(time, studyPeriod, study)
        : Number.isFinite(p.gait)
          ? cycle(phase + p.gait / (1.3 * look.scale), a.stepTime, steps)
          : idleStart + cycle(time * 0.77, a.idleTime, idles)
      if (rain) pose += rainStart
      // The ID is already stored alongside the hair tint. Slot order can
      // change on a promotion, doorway crossing, or class change.
      const id = p.person.index + 1
      if (a.fibers.getW(i) !== id) {
        const shirt = pigment(look.tint),
          skin = pigment(look.tone),
          hair = pigment(look.hairColor)
        a.clothing.setXYZW(i, shirt.r, shirt.g, shirt.b, pose)
        a.skin.setXYZ(i, skin.r, skin.g, skin.b)
        a.fibers.setXYZW(i, hair.r, hair.g, hair.b, id)
        changed(a.skin, i)
        changed(a.fibers, i)
        changed(a.clothing, i)
      } else if (a.clothing.getW(i) !== Math.fround(pose)) {
        a.clothing.setW(i, pose)
        changed(a.clothing, i)
      }
      const s = look.scale
      template.makeRotationY(p.yaw)
      template.elements[0] *= s * look.build
      template.elements[2] *= s * look.build
      template.elements[5] *= s
      template.elements[8] *= s
      template.elements[10] *= s
      template.setPosition(p.x, y, p.z)
      appendInstance(a.mesh, template)
      // The camera can zoom, or turn while an otherwise distant student
      // is reflected. Keep the same silhouette for the full visible trip.
      if (look.style)
        appendInstance(headwear[look.style - 1], attached(a.heads, pose), pigment(look.visibleColor))
      if (look.pack && (!p.seat || blend > 0.6))
        appendInstance(
          packs,
          p.seat ? matrix.multiplyMatrices(template, stowed) : attached(a.bags, pose),
          pigment(look.pack),
        )
      if (action === 'read' && blend > 0.88)
        appendInstance(books, matrix.multiplyMatrices(template, book.matrix))
      if (rain) {
        const f = pose - rainStart,
          j = Math.floor(f)
        handle.lerpVectors(a.hands[j], a.hands[j + 1], f - j)
        tiltUmbrella(rotation, t + phase)
        joint.makeRotationFromEuler(rotation).setPosition(handle)
        appendInstance(canopies, matrix.multiplyMatrices(template, joint), pigment(rain))
      }
      if (!p.seat)
        appendInstance(shade, template.makeTranslation(p.x, y + (indoor ? 0.012 : 0.043), p.z))
    },
    finish() {
      for (const mesh of meshes) mesh.visible = !!mesh.count
    },
  }
}
