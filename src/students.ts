import * as THREE from 'three'
import { weather } from './conditions'
import { climate } from './environment'
import type { Lectern } from './lecture'
import { buildings } from './campus'
import { seeded } from './world'
import { roster, schoolDay, type Activity, type Student, type Seat } from './studentLife'
import { walkNetwork, type Point, type Blocked } from './studentPaths'
import { positions, type Motion, type Interior } from './studentMotion'
import { asset } from './assets'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import basisScript from 'three/addons/libs/basis/basis_transcoder.js?url'
import basisBinary from 'three/addons/libs/basis/basis_transcoder.wasm?url'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Height = (x: number, z: number) => number
const V = THREE.Vector3
const { smoothstep } = THREE.MathUtils

async function loadFigures(renderer?: THREE.WebGLRenderer) {
  // Explicit asset URLs also work when Vite prebundles KTX2Loader in development.
  const manager = new THREE.LoadingManager()
  manager.setURLModifier((url) =>
    url.endsWith('basis_transcoder.wasm')
      ? basisBinary
      : url.endsWith('basis_transcoder.js')
        ? basisScript
        : url,
  )
  const textures = new KTX2Loader(manager).setWorkerLimit(2)
  if (renderer) textures.detectSupport(renderer)
  else
    textures.workerConfig = {
      astcSupported: false,
      astcHDRSupported: false,
      etc1Supported: false,
      etc2Supported: false,
      dxtSupported: false,
      pvrtcSupported: false,
      bptcSupported: false,
    }
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(textures)
  try {
    const figures = await Promise.all(
      ['casual-walker', 'hiker'].map(async (name) => {
        const gltf = await loader.loadAsync(asset('people/' + name + '.glb'))
        // The first key is at frame 1, not frame 0. Remove the leading hold on each loop.
        for (const clip of gltf.animations) {
          const start = clip.tracks[0].times[0]
          for (const track of clip.tracks) {
            track.times = track.times.slice()
            track.shift(-start)
          }
          clip.resetDuration()
        }
        return gltf
      }),
    )
    return figures
  } finally {
    textures.dispose()
  }
}

// The two GLBs use the same normalized coordinates in their bind pose. Tint
// fabric only, fading to the original texture at the wrists, neck and waist.
function wardrobe(root: THREE.Object3D, tint: number, tone: number) {
  const dye = new THREE.Color(tint)
  const skin = new THREE.Color(tone)
  root.traverse((obj) => {
    if (!(obj instanceof THREE.SkinnedMesh)) return
    obj.castShadow = obj.receiveShadow = true
    obj.boundingSphere = new THREE.Sphere(new V(0, 0.83, 0), 1.26)
    const original = obj.geometry as THREE.BufferGeometry
    const g = new THREE.BufferGeometry()
    g.setIndex(original.index)
    for (const [name, attribute] of Object.entries(original.attributes))
      g.setAttribute(name, attribute)
    const p = g.attributes.position
    const colors = new THREE.BufferAttribute(new Uint8Array(3 * p.count), 3, true)
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      const exposed = Math.max(
        smoothstep(y, 0.693, 0.734),
        smoothstep(Math.abs(p.getX(i)), 0.629, 0.674),
      )
      const mask = (1 - exposed) * smoothstep(y, -0.093, -0.012)
      colors.setXYZ(
        i,
        1 + mask * (dye.r - 1) + exposed * (skin.r - 1),
        1 + mask * (dye.g - 1) + exposed * (skin.g - 1),
        1 + mask * (dye.b - 1) + exposed * (skin.b - 1),
      )
    }
    obj.geometry = g.setAttribute('color', colors)
    obj.material = obj.material.clone()
    obj.material.vertexColors = true
  })
}

// All books, matching packs and canopies share GPU resources. Only their
// transforms and visibility belong to the individual student's skeleton.
const props = new Map<string, THREE.Mesh>()
function prop(name: string, create: () => THREE.Mesh) {
  let base = props.get(name)
  if (!base) {
    base = create()
    props.set(name, base)
  }
  return base.clone()
}

// Merge the parts of each prop into a single draw call.
function accessory() {
  const parts: THREE.BufferGeometry[] = []
  function piece(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    hex: number,
    turn = 0,
  ) {
    const box = new RoundedBoxGeometry(w, h, d, 1, 0.055).rotateZ(turn).translate(x, y, z)
    const c = new THREE.Color(hex)
    const attr = new THREE.BufferAttribute(new Float32Array(box.attributes.position.count * 3), 3)
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c.r, c.g, c.b)
    parts.push(box.setAttribute('color', attr))
  }
  function finish() {
    const mesh = new THREE.Mesh(
      mergeGeometries(parts),
      new THREE.MeshStandardMaterial({ vertexColors: true }),
    )
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
  return { piece, finish }
}

function dayPack(color: number) {
  const { piece, finish } = accessory()
  piece(0.32, 0.445, 0.165, 0, 0.012, -0.19, color)
  piece(0.284, 0.185, 0.065, 0, -0.087, -0.286, color)
  piece(0.268, 0.009, 0.02, 0, -0.027, -0.315, 0x25262c)
  piece(0.055, 0.04, 0.012, 0, 0.108, -0.27, 0xd3b884)
  for (const side of [-1, 1]) {
    piece(0.047, 0.038, 0.285, side * 0.113, 0.235, 0.002, 0x25262c)
    piece(0.041, 0.41, 0.042, side * 0.126, 0.04, 0.135, 0x25262c, side * 0.09)
  }

  return finish()
}

function paperback() {
  const { piece, finish } = accessory()
  for (const side of [-1, 1]) {
    piece(0.143, 0.009, 0.202, side * 0.07, 0, 0, 0x77341f, side * 0.15)
    piece(0.14, 0.016, 0.198, side * 0.069, 0.011, 0, 0xfff0c6, side * 0.15)
    for (let i = 0; i < 10; i++)
      piece(0.093, 0.0008, 0.0035, side * 0.069, 0.019, -0.052 + 0.013 * i, 0x8e8670, side * 0.15)
  }
  const book = finish()
  book.position.set(0, 0.215, 0.415)
  book.rotation.x = -0.32
  return book
}

function figure(model: GLTF, tint: number, scale: number, pack?: number, tone = 0xffffff) {
  const body = clone(model.scene)
  wardrobe(body, tint, tone)
  const bone = (name: string) => body.getObjectByName(name)!
  if (pack) bone('chest').add(prop('pack/' + pack, () => dayPack(pack)))
  const mixer = new THREE.AnimationMixer(body)
  const play = (name: string) =>
    mixer.clipAction(THREE.AnimationClip.findByName(model.animations, name)!).play()
  const root = new THREE.Group()
  root.name = 'Student'
  root.scale.setScalar(scale)
  root.add(body)
  return { root, mixer, bone, play }
}

// Aim the local long axis while retaining the roll of the original joint.
// Directions are in the figure's frame, before placing it in the scene.
function sit(person: ReturnType<typeof figure>, lawn: boolean, reading = !lawn) {
  const { bone, play, mixer } = person
  play('idle')
  mixer.setTime(0.4)
  const hips = bone('hips'),
    standing = hips.position.y
  const joints = [bone('spine')]
  for (const suffix of ['_L', '_R']) {
    for (const prefix of ['thigh', 'calf', 'foot', 'upperarm', 'forearm'])
      joints.push(bone(prefix + suffix))
  }
  const upright = joints.map((j) => j.quaternion.clone())
  hips.position.y = 0.15
  bone('spine').rotateX(lawn ? 0.2 : 0.076)
  const q = new THREE.Quaternion()
  const dir = new V()
  function pose(name: string, x: number, y: number, z: number) {
    const joint = bone(name)
    const direction = dir.set(0, 1, 0).applyQuaternion(joint.getWorldQuaternion(q))
    q.premultiply(new THREE.Quaternion().setFromUnitVectors(direction, new V(x, y, z).normalize()))
    joint.quaternion.copy(
      joint.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q),
    )
  }
  for (const side of [-1, 1]) {
    const suffix = side > 0 ? '_L' : '_R'
    const raised = lawn && !reading && side > 0
    pose('thigh' + suffix, 0.14 * side, lawn ? (raised ? 0.69 : 0.23) : 0.04, 1)
    pose(
      'calf' + suffix,
      -0.05 * side,
      lawn ? (raised ? -0.8 : -0.3) : -1,
      lawn ? 1 : 0.14 + side * 0.13,
    )
    pose('foot' + suffix, 0.14 * side, lawn ? -0.08 : -0.7, 1)
    pose('upperarm' + suffix, 0.14 * side, -1, raised ? 0.92 : 0.53)
    pose('forearm' + suffix, -0.32 * side, raised ? -0.17 : -0.65, 1)
  }
  const seated = joints.map((j) => j.quaternion.clone())
  const book = reading ? prop('book', paperback) : null
  if (book) person.root.add(book)
  const arm = bone('forearm_L'),
    armPose = arm.quaternion.clone()
  const calf = bone('calf_R'),
    calfPose = calf.quaternion.clone()
  const head = bone('head'),
    neck = bone('neck')
  const neutral = head.quaternion.clone(),
    rest = neck.quaternion.clone()
  return (t: number, blend: number) => {
    hips.position.y = standing + (0.15 - standing) * blend
    if (book) book.visible = blend > 0.88
    for (let i = 0; i < joints.length; i++) joints[i].quaternion.copy(seated[i])
    if (!reading) {
      const gesture = smoothstep(Math.sin(0.91 * t), 0.1, 1) * (0.28 + 0.1 * Math.cos(3.3 * t))
      arm.quaternion.copy(armPose)
      arm.rotateX(gesture)
    } else if (!lawn) {
      calf.quaternion.copy(calfPose)
      calf.rotateX(0.042 * Math.sin(t * 2.2))
    }
    neck.quaternion.copy(rest)
    neck.rotateX((!reading ? 0.06 : 0.225) + 0.02 * Math.sin(t * 1.86))
    head.quaternion.copy(neutral)
    head.rotateY((!reading ? 0.29 : 0.09) * Math.sin(0.69 * t) * Math.sin(0.27 * t))
    head.rotateX((!reading ? 0 : 0.375) + 0.088 * Math.sin(0.89 * t))
    if (blend < 1) {
      for (let i = 0; i < joints.length; i++) joints[i].quaternion.slerp(upright[i], 1 - blend)
      bone('spine').rotateX(0.27 * Math.sin(Math.PI * blend))
    }
  }
}

// Pose the arm before the figure is moved into world space. The animated
// shoulder still drives the wrist, so the canopy follows each footfall.
type Person = ReturnType<typeof figure>
function armPose(person: Person, upper: THREE.Vector3, lower: THREE.Vector3, side = 'R') {
  const joints = ['upperarm_', 'forearm_', 'hand_'].map((name) => person.bone(name + side))
  const reset = joints.map((j) => j.quaternion.clone())
  const poses = joints.map((joint, i) => {
    const world = joint.getWorldQuaternion(new THREE.Quaternion())
    const axis = new V(0, 1, 0).applyQuaternion(world)
    world.premultiply(
      new THREE.Quaternion().setFromUnitVectors(axis, (i ? lower : upper).normalize()),
    )
    joint.quaternion.copy(
      joint.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world),
    )
    return joint.quaternion.clone()
  })
  joints.forEach((j, i) => j.quaternion.copy(reset[i]))
  return poses
}

function makeUmbrella(color: number) {
  const parts: THREE.BufferGeometry[] = []
  function insert(g: THREE.BufferGeometry, c: THREE.Color) {
    const shape = g.index ? g.toNonIndexed() : g
    const rgb = new THREE.BufferAttribute(new Float32Array(shape.attributes.position.count * 3), 3)
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, c.r, c.g, c.b)
    parts.push(shape.setAttribute('color', rgb))
  }
  const steel = new THREE.Color(0x383438)
  function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, shade = steel) {
    const axis = b.clone().sub(a)
    const cylinder = new THREE.CylinderGeometry(r, r, axis.length(), 7)
    cylinder.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), axis.normalize()),
    )
    cylinder.translate(...a.clone().lerp(b, 0.5).toArray())
    insert(cylinder, shade)
  }
  // Eight taut gores, scalloped hem, tip, shaft, ribs and wood handle.
  const pole = new V(0, 0.96, 0)
  rod(new V(0, -0.074, 0), pole, 0.008)
  rod(new V(0, -0.106, 0), new V(0, 0.089, 0), 0.019, new THREE.Color(0x6f4421))
  for (let i = 0; i < 8; i++) {
    const p = new THREE.PlaneGeometry(1, 1, 6, 6)
    const { position, uv } = p.attributes
    const a = (i * Math.PI) / 4
    for (let j = 0; j < position.count; j++) {
      const u = uv.getX(j),
        v = 0.013 + 0.987 * uv.getY(j)
      const theta = a + Math.PI * 0.25 * u,
        arc = Math.sin(Math.PI * u)
      const r = v * (0.664 - 0.026 * arc)
      const h = 0.918 - 0.25 * v * v - 0.025 * v + 0.035 * arc * v * v * v
      position.setXYZ(j, r * Math.cos(theta), h, r * Math.sin(theta))
    }
    p.computeVertexNormals()
    insert(p, new THREE.Color(color).multiplyScalar(i % 2 === 0 ? 0.84 : 1))
    const hinge = new V(0.37 * Math.cos(a), 0.807, 0.37 * Math.sin(a))
    rod(new V(0, 0.58, 0), hinge, 0.004)
    rod(hinge, new V(0.669 * Math.cos(a), 0.64, 0.669 * Math.sin(a)), 0.004)
  }
  const canopy = new THREE.Mesh(
    mergeGeometries(parts),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.49,
      side: THREE.DoubleSide,
    }),
  )
  canopy.name = 'Umbrella'
  canopy.castShadow = canopy.receiveShadow = true
  canopy.visible = false
  return canopy
}

function umbrella(person: Person, color: number) {
  const { root, bone } = person
  const arm = ['upperarm_R', 'forearm_R', 'hand_R'].map(bone)
  const pose = armPose(person, new V(-0.21, -1, 0.11), new V(0.24, 0.66, 1))
  const canopy = prop('umbrella/' + color, () => makeUmbrella(color))
  root.add(canopy)
  const fingers = ['middle', 'ring', 'index', 'pinky'].flatMap((name) =>
    [1, 2, 3].map((i) => bone(name + '_0' + i + '_R')),
  )
  const open = fingers.map((j) => j.quaternion.clone())
  const grip = open.map((q, i) =>
    q
      .clone()
      .multiply(
        new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), [-0.66, -0.81, -0.53][i % 3]),
      ),
  )
  const unposed = arm.map((j) => j.quaternion.clone())
  return (t: number, outside: boolean) => {
    if (!outside || weather.rain < 0.2) {
      if (canopy.visible) {
        arm.forEach((j, i) => j.quaternion.copy(unposed[i]))
        fingers.forEach((j, i) => j.quaternion.copy(open[i]))
      }
      canopy.visible = false
      return
    }
    if (!canopy.visible) arm.forEach((j, i) => unposed[i].copy(j.quaternion))
    canopy.visible = true
    fingers.forEach((j, i) => j.quaternion.copy(grip[i]))
    arm.forEach((j, i) => j.quaternion.copy(pose[i]))
    root.worldToLocal(arm[2].localToWorld(canopy.position.set(0, 0.072, 0.003)))
    canopy.rotation.set(-0.2 + 0.022 * Math.sin(2.5 * t), 0, -0.171 + 0.025 * Math.sin(3.2 * t))
  }
}

const fairWeather = () =>
  weather.wet < 0.1 &&
  weather.rain < 0.1 &&
  weather.winter < 0.5 &&
  weather.snow < 0.1 &&
  weather.day > 0.59

function discGame(
  man: GLTF,
  woman: GLTF,
  group: THREE.Group,
  height: Height,
  shadow: THREE.Mesh,
  greeted: (player: number) => number,
) {
  const game = new THREE.Group()
  game.name = 'Lawn disc'
  group.add(game)
  const players = [
    figure(man, 0x98c1ed, 1.015),
    figure(woman, 0xff914f, 0.995, undefined, 0xad856d),
  ]
  const hands = [new V(), new V()]
  const animate = players.map((person, i) => {
    const { root, play, bone, mixer } = person
    play('idle')
    mixer.setTime(0.47 + i)
    const arm = ['upperarm_R', 'forearm_R', 'hand_R'].map(bone)
    const ready = armPose(person, new V(-0.32, -1, 0.3), new V(0.3, -0.24, 1))
    const wind = armPose(person, new V(0.27, -1, 0.54), new V(1, 0.21, 0.36))
    const reach = armPose(person, new V(-0.29, -0.32, 1), new V(0.28, 0.17, 1))
    const x = i === 0 ? 6 : 18,
      z = -21
    root.position.set(x, height(x, z), z)
    root.rotation.y = i === 0 ? Math.PI * 0.5 : -Math.PI * 0.5
    const contact = shadow.clone()
    contact.position.y = 0.036
    root.add(contact)
    game.add(root)
    const torso = bone('spine'),
      rest = torso.quaternion.clone()
    const left = bone('upperarm_L'),
      balance = left.quaternion.clone()
    const head = bone('head'),
      eyes = head.quaternion.clone()
    return (phase: number, t: number, camera?: THREE.Camera) => {
      const action = 1 - smoothstep(Math.abs(phase), 0.03, 0.42)
      const windUp = smoothstep(phase, -1.15, -0.53) * (1 - smoothstep(phase, -0.49, -0.035))
      torso.quaternion.copy(rest)
      torso.rotateY(0.36 * windUp - 0.15 * action)
      torso.rotateX(0.11 * action - 0.08 * windUp)
      left.quaternion.copy(balance)
      left.rotateZ(-0.21 * action - 0.11 * windUp)
      left.rotateX(0.16 * windUp - 0.17 * action + 0.04 * Math.sin(2 * t))
      head.quaternion.copy(eyes)
      head.rotateY(-0.28 * windUp + 0.09 * action)
      head.rotateX(0.035 * Math.sin(t * 2))
      const age = greeted(i)
      if (camera && age >= 0 && age < 2.5) {
        const u = smoothstep(age, 0, 0.24) * (1 - smoothstep(age, 1.55, 2.45))
        const facing = Math.atan2(camera.position.x - x, camera.position.z - z) - root.rotation.y
        head.rotateY(
          THREE.MathUtils.clamp(Math.atan2(Math.sin(facing), Math.cos(facing)), -0.86, 0.86) * u,
        )
        head.rotateX(0.15 * u * Math.sin(age * 7))
      }
      arm.forEach((j, k) =>
        j.quaternion.copy(ready[k]).slerp(wind[k], windUp).slerp(reach[k], action),
      )
      arm[2].localToWorld(hands[i].set(0, 0.146, 0.005))
    }
  })
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.132, 0.14, 0.031, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffb10e,
      roughness: 0.45,
    }),
  )
  disc.castShadow = true
  game.add(disc)
  // The disc flies between fixed points at full extension. Interpolating
  // between moving wrists would make it speed up during the catch.
  animate.forEach((pose) => pose(0, 0))
  const reachPoints = hands.map((point) => point.clone())
  return (t: number, _camera: THREE.PerspectiveCamera, playing: boolean) => {
    game.visible = playing
    if (!game.visible) return
    const period = 3.1,
      duration = 1.68,
      turn = Math.floor(t / period),
      a = turn % 2,
      b = 1 - a,
      dt = t % period
    // A catch, a moment holding the disc, a wind-up, then a banked return.
    animate[a](dt, t, _camera)
    animate[b](dt < 2.08 ? dt - duration : dt - period, t, _camera)
    const u = Math.min(dt / duration, 1)
    const shape = 4 * u * (1 - u)
    if (u < 1) disc.position.lerpVectors(reachPoints[a], reachPoints[b], u)
    else disc.position.copy(hands[b])
    disc.position.y += shape * 0.77
    disc.position.z += shape * (a === 0 ? 0.38 : -0.46)
    disc.rotation.set(0.15 * shape, t * 25, 0.12 * shape * (1 - 2 * u))
  }
}

function contactShadow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(0,0,0,.39)')
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.Mesh(
    new THREE.PlaneGeometry(0.87, 1.03).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  )
}

export type Classmate = Point & {
  id: string
  name: string
  y: number
  destination: string
  activity: Activity
  course: string
  friend: string
}

function outfit(person: Student) {
  const i = person.index
  const random = seeded(i * 461 + 45)
  const colors = [
    0xf2d09a, 0xeaa2a2, 0x74a8e2, 0x86c6b4, 0xf97c60, 0xaca6e2, 0xbad9ea, 0xffffff, 0x7f8fac,
    0xffc24e, 0xa6b078,
  ]
  const tones = [0xffffff, 0xf8d8bd, 0xffe0ce, 0xb6826c, 0x98624d, 0xffebde, 0xb79081, 0xdaaa8c]
  const fabric = [0x932135, 0x2e4667, 0xba8536, 0x316562, 0x382d40, 0x4c5369]
  const choose = (arr: number[]) => arr[Math.floor(random() * arr.length)]
  return {
    scale: i === 6 ? 1.015 : i === 7 ? 0.995 : 0.92 + random() * 0.145,
    tint: i === 6 ? 0x98c1ed : i === 7 ? 0xff914f : choose(colors),
    tone: i === 6 ? 0xffffff : i === 7 ? 0xad856d : choose(tones),
    model: i === 6 ? 0 : i === 0 || i === 7 ? 1 : random() > 0.52 ? 1 : 0,
    pack: i !== 0 && i !== 6 && i !== 7 && random() < 0.64 ? choose(fabric) : undefined,
    canopy: random() < 0.82 ? choose(fabric) : undefined,
  }
}

function headphones() {
  const { piece, finish } = accessory()
  for (const side of [-1, 1]) {
    piece(0.035, 0.08, 0.063, 0.091 * side, 0.058, 0, 0x323238)
    piece(0.028, 0.057, 0.052, 0.107 * side, 0.057, 0, 0xc2b8ad)
    piece(0.013, 0.093, 0.021, 0.088 * side, 0.125, 0, 0x25252a, 0.15 * side)
    piece(0.016, 0.084, 0.021, 0.056 * side, 0.181, 0, 0x25252a, 0.96 * side)
  }
  piece(0.066, 0.012, 0.021, 0, 0.202, 0, 0x26252b)
  return finish()
}

function studentRig(models: GLTF[], person: Student, pose: Pose, shadow: THREE.Mesh) {
  const look = outfit(person)
  const avatar = figure(models[look.model], look.tint, look.scale, look.pack, look.tone)
  const { root, bone, mixer, play } = avatar
  if (person.index % 7 === 5) bone('head').add(prop('headphones', headphones))
  const seated = pose !== 'standing'
  const lawn = pose === 'grass' || pose === 'reading on grass'
  const read = pose === 'desk' || pose === 'reading on grass'
  const sitPose = seated ? sit(avatar, lawn, read) : null
  const rain = !seated && look.canopy ? umbrella(avatar, look.canopy) : null
  const shade = shadow.clone()
  const head = bone('head')
  const lookStart = head.quaternion.clone()
  const leftArm = ['upperarm_L', 'forearm_L', 'hand_L'].map(bone)
  const wave = armPose(avatar, new V(0.79, -0.45, 0.38), new V(0.19, 1, 0.18), 'L')
  const neutral = leftArm.map((j) => j.quaternion.clone())
  root.name = person.name
  root.userData.studentId = person.id
  root.add(shade)
  let previous = -Infinity,
    lastMode = ''
  const up = new V(0, 1, 0),
    normal = new V()
  const phase = person.index * 5.412
  function update(
    position: Motion,
    t: number,
    d: number,
    camera: THREE.Camera,
    room: Interior | null,
    surface: Height,
    quality: number,
    greeting: number,
  ) {
    const { x, z, seat, yaw, gait } = position
    const blend = position.seated ?? 1
    const base = seat && blend === 1 ? seat.y : surface(x, z)
    root.position.set(x, seat ? base + (seat.y - base) * blend : base, z)
    root.rotation.y = yaw
    shade.visible = !seat && d < 37
    if (shade.visible) {
      shade.position.set(0, room ? 0.012 : 0.043, lawn ? 0.16 : 0)
      if (!room) {
        normal.set(
          surface(x - 0.22, z) - surface(x + 0.22, z),
          0.44,
          surface(x, z - 0.22) - surface(x, z + 0.22),
        )
        shade.quaternion.setFromUnitVectors(up, normal.normalize())
      } else shade.quaternion.identity()
    }
    const dt = t - previous
    const interval = d < (quality ? 34 : 22) ? 0 : d < 75 ? 1 / 18 : 1 / 8
    if (dt >= 0 && dt < interval && greeting < 0) return
    previous = t
    head.quaternion.copy(lookStart)
    leftArm.forEach((j, i) => j.quaternion.copy(neutral[i]))
    if (sitPose) sitPose(t + phase, blend)
    else {
      const moving = Number.isFinite(gait)
      const mode = moving ? 'walk' : person.index % 2 ? 'idle' : 'look_around'
      if (mode !== lastMode) {
        mixer.stopAllAction()
        play(mode)
        lastMode = mode
      }
      mixer.setTime(moving ? phase + gait / (1.3 * look.scale) : t * 0.77 + phase)
      head.rotateY(0.13 * Math.sin(0.78 * t + phase) * Math.cos(0.43 * t))
      rain?.(t + phase, room === null)
    }
    if (greeting >= 0 && greeting < 2.6) {
      const weight = smoothstep(greeting, 0, 0.24) * (1 - smoothstep(greeting, 1.64, 2.55))
      const face = Math.atan2(camera.position.x - x, camera.position.z - z) - yaw
      const turn = Math.atan2(Math.sin(face), Math.cos(face))
      head.rotateY(THREE.MathUtils.clamp(turn, -0.89, 0.89) * weight)
      head.rotateX(weight * (0.14 * Math.sin(greeting * 6.3) - (seated ? 0.35 : 0)))
      if (!seated) {
        leftArm.forEach((j, i) => j.quaternion.slerp(wave[i], weight))
        leftArm[2].rotateZ(0.26 * weight * Math.sin(13 * greeting))
      }
    }
    // Animated skeletons and contact shadows remain expensive in a second
    // reflected view. Stop casting tiny distant shadows before reducing poses.
    const cast = d < (quality === 2 ? 47 : quality ? 32 : 19)
    if (root.userData.cast !== cast) {
      root.userData.cast = cast
      root.traverse((child) => {
        if (child instanceof THREE.Mesh && child !== shade) child.castShadow = cast
      })
    }
  }
  return { root, update }
}

// Lecturers stay on the stage, outside the student roster and conversation list.
function instructor(models: GLTF[], course: string, shadow: THREE.Mesh) {
  const economics = course.startsWith('ECON')
  const person = figure(
    models[economics ? 1 : 0],
    economics ? 0xc98472 : 0x8fabcd,
    economics ? 0.989 : 1.031,
    undefined,
    economics ? 0xffdfba : 0xd6a080,
  )
  const { root, bone, play, mixer } = person
  root.name = 'Instructor · ' + course
  const contact = shadow.clone()
  contact.position.y = 0.012
  root.add(contact)
  play('idle')
  mixer.setTime(0.45)
  const head = bone('head'),
    chest = bone('chest')
  const gaze = head.quaternion.clone(),
    torso = chest.quaternion.clone()
  const hands = ['L', 'R'].map((side, i) => {
    const s = i === 0 ? 1 : -1
    const arm = ['upperarm_', 'forearm_', 'hand_'].map((name) => bone(name + side))
    // Forearms clear the top of the podium, even between gestures.
    const rest = armPose(person, new V(0.18 * s, -1, 0.29), new V(-0.36 * s, 0.53, 1), side)
    const open = armPose(person, new V(0.72 * s, -0.78, 0.53), new V(0.31 * s, 0.72, 1), side)
    return (u: number) => {
      for (let j = 0; j < arm.length; j++) arm[j].quaternion.copy(rest[j]).slerp(open[j], u)
    }
  })
  function update(spot: Lectern, t: number) {
    root.position.set(spot.x, spot.y, spot.z)
    root.rotation.y = spot.yaw
    root.visible = true
    const time = t + (economics ? 3.4 : 0),
      gazeAngle = 0.28 * Math.sin(time * 0.54) + 0.12 * Math.cos(0.87 * time)
    const notes = smoothstep(Math.cos(time * 0.43), 0.83, 1)
    head.quaternion.copy(gaze)
    chest.quaternion.copy(torso)
    mixer.setTime(time * 0.81)
    chest.rotateY(0.36 * gazeAngle)
    head.rotateY(gazeAngle * (1 - notes))
    head.rotateX(0.3 * notes + 0.04 * Math.sin(time * 3.5))
    hands[0](
      smoothstep(Math.sin(time * 0.91), -0.05, 0.78) *
        (0.61 + 0.17 * Math.sin(time * 4.7)) *
        (1 - notes),
    )
    hands[1](
      smoothstep(Math.cos(time * 1.17), 0.17, 0.93) *
        (0.78 + 0.16 * Math.sin(time * 3.8)) *
        (1 - notes),
    )
  }
  return { root, update }
}

type Pose = 'standing' | 'desk' | 'grass' | 'reading on grass' | 'seat'
type Rig = ReturnType<typeof studentRig>

export function createStudents(
  scene: THREE.Scene,
  height: Height,
  seat?: Seat,
  renderer?: THREE.WebGLRenderer,
) {
  const group = new THREE.Group()
  group.name = 'Campus life'
  group.visible = false
  scene.add(group)
  let room: Interior | null = null
  const people = roster()
  let blocked: Blocked = () => false,
    paved: (x: number, z: number) => boolean = () => true
  let positionAt = positions(blocked)
  let network: ReturnType<typeof walkNetwork> | undefined
  const routes = () => (network ??= walkNetwork(blocked, paved))
  let playerSeat: Seat | null = null
  let daily: ReturnType<typeof schoolDay> | undefined
  let planKey = ''
  const rigs = new Map<string, Rig>()
  const active = new Set<Rig>()
  const faculty = new Map<string, ReturnType<typeof instructor>>()
  const neighbors: Classmate[] = []
  const greetings = new Map<string, number>()
  const shadow = contactShadow()
  let models: GLTF[] | undefined, playDisc: ReturnType<typeof discGame> | undefined
  let seconds = 0
  const ready = loadFigures(renderer)
    .then((loaded) => {
      models = loaded
      playDisc = discGame(
        loaded[0],
        loaded[1],
        group,
        height,
        shadow,
        (i) => seconds - (greetings.get(people[i + 6].id) ?? Infinity),
      )
    })
    .catch((error) => console.warn('Unable to load the local student models.', error))

  function setNavigation(test: Blocked, isPaved: (x: number, z: number) => boolean) {
    blocked = test
    paved = isPaved
    positionAt = positions(blocked)
    network = undefined
    daily = undefined
    planKey = ''
  }
  function setInterior(next: Interior | null) {
    room = next
    playerSeat = null
    neighbors.length = 0
    group.visible = false
    ;(next?.scene ?? scene).add(group)
  }
  function greet(id: string) {
    if (neighbors.some((n) => n.id === id)) greetings.set(id, seconds)
  }
  function update(t: number, camera: THREE.PerspectiveCamera, quality: number) {
    seconds = t
    neighbors.length = 0
    for (const actor of faculty.values()) actor.root.visible = false
    if (!models || !climate.busy) {
      group.visible = false
      return
    }
    const lecterns: Lectern[] | undefined = room?.scene.userData.lecterns
    if (lecterns)
      for (const [i, spot] of lecterns.entries()) {
        if (!spot.course) continue
        const key = i + '/' + spot.course
        let actor = faculty.get(key)
        if (!actor) {
          actor = instructor(models, spot.course, shadow)
          faculty.set(key, actor)
          group.add(actor.root)
        }
        actor.update(spot, t)
      }
    const fair = fairWeather()
    const key = climate.date + '/' + fair
    if (planKey !== key) {
      daily ??= schoolDay(buildings, seat, routes(), blocked)
      daily(people, climate.date, fair)
      planKey = key
    }
    const now = climate.hour * 3600
    const poses = positionAt(people, now, room, camera, playerSeat)
    const playing = poses.filter((p) => p.activity === 'playing catch').length === 2
    group.visible = true
    playDisc?.(t, camera, playing)
    for (const rig of active) rig.root.visible = false
    const surface = room?.surface ?? height
    for (const p of poses) {
      const { person, x, z, seat, activity, destination, course } = p
      const d = Math.hypot(camera.position.x - x, camera.position.z - z)
      if (d < 25)
        neighbors.push({
          id: person.id,
          name: person.name,
          friend: person.friend,
          course,
          activity,
          destination,
          x,
          z,
          y: surface(x, z),
        })
      if (playing && activity === 'playing catch') continue
      const pose: Pose = p.lawn
        ? activity === 'reading'
          ? 'reading on grass'
          : 'grass'
        : seat
          ? activity === 'reading' ||
            activity === 'studying' ||
            activity === 'in class' ||
            (activity === 'waiting' && course)
            ? 'desk'
            : 'seat'
          : 'standing'
      const key = person.id + '/' + pose
      let rig = rigs.get(key)
      if (!rig) {
        rig = studentRig(models, person, pose, shadow)
        rigs.set(key, rig)
      }
      if (!active.has(rig)) {
        active.add(rig)
        group.add(rig.root)
      }
      rig.root.visible = true
      rig.update(
        p,
        t,
        d,
        camera,
        room,
        surface,
        quality,
        t - (greetings.get(person.id) ?? Infinity),
      )
    }
    for (const rig of active)
      if (!rig.root.visible) {
        group.remove(rig.root)
        active.delete(rig)
      }
  }
  function directions(x: number, z: number, targetX: number, targetZ: number) {
    const route = routes()({ x, z }, { x: targetX, z: targetZ })
    if (!route) return []
    const pts = route.points
    const result = [{ x, z }]
    for (let i = 1; i < pts.length - 1; i++) {
      const a = result[result.length - 1],
        p = pts[i],
        b = pts[i + 1]
      const ux = p.x - a.x,
        uz = p.z - a.z,
        vx = b.x - p.x,
        vz = b.z - p.z
      if (Math.abs(ux * vz - uz * vx) > 0.01 || ux * vx + uz * vz < 0)
        result.push({ x: p.x, z: p.z })
    }
    result.push({ x: targetX, z: targetZ })
    return result
  }
  function setPlayerSeat(seat: Seat | null) {
    playerSeat = seat
  }
  return {
    ready,
    update,
    setInterior,
    setNavigation,
    nearby: () => neighbors,
    greet,
    directions,
    setPlayerSeat,
  }
}
