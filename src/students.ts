import * as THREE from 'three'
import { weather } from './conditions'
import { climate } from './environment'
import type { Lectern } from './lecture'
import { buildings } from './campus'
import { seeded } from './world'
import { roster, schoolDay, type Activity, type Student, type Seat, type Threshold } from './studentLife'
import { bakeCrowd, crowdLayer, tiltUmbrella } from './studentCrowd'
import { bodyTime, studyPeriod } from './studentAnimation'
import { journeys } from './studentTime'
import { companions } from './studentRiders'
import { headShape, spectacles } from './studentAccessories'
import { personalMaterial, portrait } from './studentMaterials'
import { studyKit } from './studentDesks'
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
      // These rigs have an extra material-region attribute. Content hashes
      // prevent a cached earlier mesh from being paired with a new shader.
      ['casual-walker-b8b59a44', 'hiker-f6c853f4'].map(async (name) => {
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

function wardrobe(root: THREE.Object3D, look: ReturnType<typeof portrait>) {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.SkinnedMesh)) return
    obj.castShadow = obj.receiveShadow = true
    obj.boundingSphere = new THREE.Sphere(new V(0, 0.83, 0), 1.26)
    const material = (obj.material = obj.material.clone() as THREE.MeshStandardMaterial)
    const jacket = obj.name.includes('hiker')
    material.normalScale.setScalar(0.54)
    material.onBeforeCompile = (s) => personalMaterial(s, jacket, look)
    material.customProgramCacheKey = () => (jacket ? 'field-jacket' : 'campus-hoodie')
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
  function part(box: THREE.BufferGeometry, hex: number) {
    const c = new THREE.Color(hex)
    const attr = new THREE.BufferAttribute(new Float32Array(box.attributes.position.count * 3), 3)
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c.r, c.g, c.b)
    parts.push(box.setAttribute('color', attr))
  }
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
    const box =
      Math.min(w, h, d) < 0.017
        ? new THREE.BoxGeometry(w, h, d).toNonIndexed()
        : new RoundedBoxGeometry(w, h, d, 1, 0.055)
    part(box.rotateZ(turn).translate(x, y, z), hex)
  }
  function finish() {
    const mesh = new THREE.Mesh(
      mergeGeometries(parts),
      new THREE.MeshStandardMaterial({ vertexColors: true }),
    )
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
  return { piece, finish, part }
}

function dayPack(color: number, compact = false) {
  const { piece, finish, part } = accessory()
  const shell = new RoundedBoxGeometry(0.322, 0.425, 0.171, compact ? 1 : 2, 0.071)
  const pos = shell.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const k = THREE.MathUtils.smoothstep(pos.getY(i), 0.09, 0.22)
    pos.setX(i, pos.getX(i) * (1 - k * 0.14))
    pos.setZ(i, pos.getZ(i) + k * 0.013)
  }
  part(shell.translate(0, -0.003, -0.183), color)
  if (compact)
    part(new THREE.BoxGeometry(0.276, 0.143, 0.052).toNonIndexed().translate(0, -0.086, -0.28), color)
  else piece(0.276, 0.143, 0.052, 0, -0.086, -0.28, color)
  piece(0.237, 0.008, 0.012, 0, -0.053, -0.307, 0x292731)
  piece(0.042, 0.031, 0.005, 0, 0.091, -0.269, 0xac8d5e, Math.PI / 4)
  piece(0.011, 0.024, 0.007, 0.093, -0.061, -0.315, 0xb5b1a7, 0.3)
  for (const side of [-1, 1]) {
    // Padded loops follow the curve of the shoulder into the webbing.
    const points = [
      [0.107, 0.16, -0.143],
      [0.114, 0.233, -0.055],
      [0.117, 0.249, 0.027],
      [0.122, 0.219, 0.106],
      [0.129, 0.152, 0.147],
      [0.122, 0.061, 0.167],
      [0.121, -0.018, 0.165],
      [0.136, -0.109, 0.14],
      [0.154, -0.152, 0.101],
      [0.181, -0.178, -0.019],
      [0.135, -0.184, -0.166],
    ]
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new V(x * side, y, z)))
    const segments = compact ? 9 : 16
    const sides = compact ? 3 : 6
    const band = new THREE.TubeGeometry(curve, segments, 1, sides, false)
    const p = band.attributes.position
    for (let i = 0; i <= segments; i++) {
      const c = curve.getPointAt(i / segments)
      for (let j = i * (sides + 1); j < (i + 1) * (sides + 1); j++) {
        const wide = i / segments < 0.75 ? 0.025 : 0.014
        p.setXYZ(
          j,
          c.x + (p.getX(j) - c.x) * wide,
          c.y + (p.getY(j) - c.y) * 0.011,
          c.z + (p.getZ(j) - c.z) * 0.011,
        )
      }
    }
    band.computeVertexNormals()
    part(band.toNonIndexed(), 0x302f31)
    piece(0.027, 0.007, 0.012, 0.121 * side, 0.042, 0.17, 0x606066)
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

function figure(
  model: GLTF,
  tint: number,
  scale: number,
  pack?: number,
  tone = 0xffffff,
  hair = 0x432821,
  id = 0,
) {
  const body = clone(model.scene)
  const appearance = portrait(tint, tone, hair, id)
  wardrobe(body, appearance)
  const bone = (name: string) => body.getObjectByName(name)!
  if (pack) bone('chest').add(prop('pack/' + pack, () => dayPack(pack)))
  const mixer = new THREE.AnimationMixer(body)
  const play = (name: string) =>
    mixer.clipAction(THREE.AnimationClip.findByName(model.animations, name)!).play()
  const root = new THREE.Group()
  root.name = 'Student'
  root.scale.setScalar(scale)
  root.add(body)
  return { root, mixer, bone, play, expression: appearance.expression }
}

// Aim the local long axis while retaining the roll of the original joint.
// Directions are in the figure's frame, before placing it in the scene.
function sit(person: ReturnType<typeof figure>, lawn: boolean, reading = !lawn, attentive = false) {
  const { bone, play, mixer } = person
  play('idle')
  mixer.setTime(0.4)
  const hips = bone('hips'),
    standing = hips.position.y
  const joints = [bone('spine')]
  for (const suffix of ['_L', '_R']) {
    for (const prefix of ['thigh', 'calf', 'foot', 'upperarm', 'forearm', 'hand'])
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
    joint.quaternion.copy(joint.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q))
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
    pose('upperarm' + suffix, 0.08 * side, -1, attentive ? -0.28 : raised ? 0.92 : 0.53)
    pose(
      'forearm' + suffix,
      attentive ? (side > 0 ? -0.25 : 0.63) : -0.32 * side,
      attentive ? -0.43 : raised ? -0.17 : -0.65,
      1,
    )
    if (attentive) {
      pose('hand' + suffix, side > 0 ? -0.4 : 0.8, -0.2, 1)
      bone('hand' + suffix).rotateY(side * 1.35)
    }
  }
  const seated = joints.map((j) => j.quaternion.clone())
  const book = reading && !attentive ? prop('book', paperback) : null
  if (book) person.root.add(book)
  const arm = bone('forearm_L'),
    writing = bone('forearm_R')
  const calf = bone('calf_R'),
    spine = bone('spine')
  const head = bone('head'),
    neck = bone('neck')
  const neutral = head.quaternion.clone(),
    rest = neck.quaternion.clone()
  return (t: number, blend: number) => {
    hips.position.y = standing + (0.15 - standing) * blend
    if (book) book.visible = blend > 0.88
    for (let i = 0; i < joints.length; i++) joints[i].quaternion.copy(seated[i])
    // Integer harmonics close the same twelve-second motion loop in the
    // detailed rig and the baked crowd. Everyone gets their own tempo.
    const phase = t * ((2 * Math.PI) / studyPeriod)
    const breath = Math.sin(phase * 3)
    const note = attentive ? smoothstep(Math.cos(phase), 0.24, 0.92) : 1
    if (!reading || attentive) {
      const gesture = smoothstep(Math.sin(2 * phase), 0.1, 1) * (0.28 + 0.1 * Math.cos(6 * phase))
      arm.rotateX(gesture)
      writing.rotateY(0.08 * Math.sin(phase * 4) + 0.09 * note * Math.sin(phase * 9))
    } else {
      calf.rotateX(0.042 * Math.sin(phase * 4))
      arm.rotateY(0.06 * smoothstep(Math.sin(phase), 0.66, 1))
    }
    neck.quaternion.copy(rest)
    neck.rotateX((!reading ? 0.06 : 0.225 * note) + 0.02 * breath)
    head.quaternion.copy(neutral)
    head.rotateY((!reading ? 0.35 : 0.18) * Math.sin(2 * phase) * Math.sin(phase))
    head.rotateX((!reading ? 0 : 0.47 * note - 0.095) + 0.088 * Math.sin(2 * phase))
    spine.rotateX((attentive ? 0.08 : 0.038) * Math.sin(phase) + 0.019 * breath)
    spine.rotateZ((attentive ? 0.067 : 0.041) * Math.cos(phase))
    if (blend < 1) {
      for (let i = 0; i < joints.length; i++) joints[i].quaternion.slerp(upright[i], 1 - blend)
      spine.rotateX(0.27 * Math.sin(Math.PI * blend))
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
    world.premultiply(new THREE.Quaternion().setFromUnitVectors(axis, (i ? lower : upper).normalize()))
    joint.quaternion.copy(
      joint.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world),
    )
    return joint.quaternion.clone()
  })
  joints.forEach((j, i) => j.quaternion.copy(reset[i]))
  return poses
}

// The original idle loop shifts the head by less than two centimetres.
// Keep the feet planted while shifting weight and adjusting one sleeve.
// Sample this same movement for the crowd atlas and for close skeletons.
function waitingPose(actor: Person) {
  const spine = actor.bone('spine')
  const left = ['upperarm_L', 'forearm_L', 'hand_L'].map(actor.bone)
  const cuff = armPose(actor, new V(0.18, -1, 0.22), new V(-0.84, 0.41, 0.67), 'L')
  return (u: number) => {
    const phase = u * 2 * Math.PI
    spine.rotateZ(0.079 * Math.sin(phase))
    spine.rotateX(0.046 * Math.sin(phase * 2))
    const weight = 0.78 * smoothstep(Math.sin(phase), 0.36, 1)
    left.forEach((arm, i) => arm.quaternion.slerp(cuff[i], weight))
  }
}

function makeUmbrella(color: number, compact = false) {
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
    cylinder.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), axis.normalize()))
    cylinder.translate(...a.clone().lerp(b, 0.5).toArray())
    insert(cylinder, shade)
  }
  // Eight taut gores, scalloped hem, tip, shaft, ribs and wood handle.
  const pole = new V(0, 0.96, 0)
  rod(new V(0, -0.074, 0), pole, 0.008)
  rod(new V(0, -0.106, 0), new V(0, 0.089, 0), 0.019, new THREE.Color(0x6f4421))
  for (let i = 0; i < 8; i++) {
    const p = new THREE.PlaneGeometry(1, 1, compact ? 3 : 6, compact ? 3 : 6)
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
    if (compact) continue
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

function umbrellaGrip(person: Person) {
  const { bone } = person
  const arm = ['upperarm_R', 'forearm_R', 'hand_R'].map(bone)
  const pose = armPose(person, new V(-0.21, -1, 0.11), new V(0.24, 0.66, 1))
  const fingers = ['middle', 'ring', 'index', 'pinky'].flatMap((name) =>
    [1, 2, 3].map((i) => bone(name + '_0' + i + '_R')),
  )
  const open = fingers.map((j) => j.quaternion.clone())
  const grip = open.map((q, i) =>
    q
      .clone()
      .multiply(new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), [-0.66, -0.81, -0.53][i % 3])),
  )
  const unposed = arm.map((j) => j.quaternion.clone())
  return {
    hold() {
      arm.forEach((j, i) => j.quaternion.copy(pose[i]))
      fingers.forEach((j, i) => j.quaternion.copy(grip[i]))
    },
    release() {
      arm.forEach((j, i) => j.quaternion.copy(unposed[i]))
      fingers.forEach((j, i) => j.quaternion.copy(open[i]))
    },
  }
}

function umbrella(person: Person, color: number) {
  const { root, bone } = person
  const hand = bone('hand_R')
  const grip = umbrellaGrip(person)
  const canopy = prop('umbrella/' + color, () => makeUmbrella(color))
  root.add(canopy)
  return (t: number, outside: boolean) => {
    if (!outside || weather.rain < 0.2) {
      if (canopy.visible) grip.release()
      canopy.visible = false
      return
    }
    canopy.visible = true
    grip.hold()
    root.worldToLocal(hand.localToWorld(canopy.position.set(0, 0.072, 0.003)))
    tiltUmbrella(canopy.rotation, t)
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
  const players = [figure(man, 0x98c1ed, 1.015), figure(woman, 0xff914f, 0.995, undefined, 0xad856d)]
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
      arm.forEach((j, k) => j.quaternion.copy(ready[k]).slerp(wind[k], windUp).slerp(reach[k], action))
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
  employee?: boolean
  transfer?: string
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
    0xd7c393, 0x8c353e, 0x4e6f9c, 0x628579, 0xc65333, 0x8c81a4, 0x839eb5, 0xe5e2d9, 0x454d5d, 0xd2983f,
    0x49694a, 0x333132, 0x222a39, 0xa4a09c, 0xc9c8bd, 0x86202c, 0x303637,
  ]
  const tones = [0xf2e9df, 0xe1cabb, 0xffe7d9, 0xb68c79, 0x8c6350, 0xf3e2d9, 0xb79788, 0xd5b497]
  const fabric = [0x932135, 0x2e4667, 0xba8536, 0x316562, 0x382d40, 0x4c5369, 0x2c2f36, 0x474139]
  const choose = (arr: number[]) => arr[Math.floor(random() * arr.length)]
  const profile = seeded(13531 + i * 79)()
  const style =
    profile < 0.21
      ? 0
      : profile < 0.31
        ? 1
        : profile < 0.37
          ? 2
          : profile < 0.56
            ? 3
            : profile < 0.64
              ? 4
              : profile < 0.73
                ? 5
                : profile < 0.86
                  ? 6
                  : profile < 0.93
                    ? 7
                    : 8
  const hair = [
    0x34251d, 0x4d3022, 0x272322, 0x42322c, 0x94693f, 0x653720, 0x2d2420, 0x201d1b, 0xb99667, 0x4d3528,
    0x201d1c,
  ]
  const hairColor = hair[(i * 13) % hair.length]
  return {
    style,
    hairColor,
    visibleColor: style === 1 || style === 2 ? fabric[(i * 19) % fabric.length] : hairColor,
    build: 0.88 + ((i * 17) % 19) * 0.013,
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
    piece(0.013, 0.082, 0.021, 0.088 * side, 0.114, 0, 0x25252a, 0.15 * side)
    piece(0.012, 0.078, 0.021, 0.056 * side, 0.169, 0, 0x25252a, 0.92 * side)
  }
  piece(0.066, 0.012, 0.021, 0, 0.192, 0, 0x26252b)
  return finish()
}

function studentRig(models: GLTF[], person: Student, pose: Pose, shadow: THREE.Mesh) {
  const look = outfit(person)
  const seated = pose !== 'standing'
  const avatar = figure(
    models[look.model],
    look.tint,
    look.scale,
    seated ? undefined : look.pack,
    look.tone,
    look.hairColor,
    person.index,
  )
  const { root, bone, mixer, play } = avatar
  root.scale.x *= look.build
  let headMaterial: THREE.MeshStandardMaterial | undefined
  if (look.style) {
    const headwear = headShape(look.style).clone()
    headwear.material = headwear.material.clone()
    headwear.material.onBeforeCompile = headShape(look.style).material.onBeforeCompile
    headwear.material.color.setHex(look.visibleColor)
    headMaterial = headwear.material
    bone('head').add(headwear)
  } else if (person.index % 7 === 5) bone('head').add(prop('headphones', headphones))
  if ((person.index * 13) % 19 < 5) bone('head').add(prop('spectacles', spectacles))
  const lawn = pose === 'grass' || pose === 'reading on grass'
  const read = pose === 'desk' || pose === 'reading on grass' || pose === 'lecture'
  const sitPose = seated
    ? sit(avatar, lawn, read, pose === 'lecture' || (pose === 'desk' && person.index % 3 !== 0))
    : null
  const bag = seated && look.pack ? prop('pack/' + look.pack, () => dayPack(look.pack!)) : null
  if (bag) {
    bag.scale.setScalar(0.81)
    bag.position.set(lawn ? 0.37 : -0.033, lawn ? 0.19 : -0.29, lawn ? -0.09 : 0.26)
    bag.rotation.z = lawn ? 0.59 : 0.06
    root.add(bag)
  }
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
  const idle = !seated ? waitingPose(avatar) : undefined
  let idleDuration = 1
  let lastMode = ''
  const up = new V(0, 1, 0),
    normal = new V()
  const phase = person.index * 5.412
  // A tall student and a short student share the same physical tablet.
  // Solve the last few centimetres of reach at close range by rotating the
  // forearm toward the keyboard, keeping the elbow on the upper arm.
  const reach =
    pose === 'lecture'
      ? ['_L', '_R'].map((s) => ({
          arm: bone('forearm' + s),
          finger: bone('middle_03' + s),
        }))
      : []
  const pivot = new V(),
    direction = new V(),
    goal = new V(),
    rotation = new THREE.Quaternion(),
    parentRotation = new THREE.Quaternion()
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
    if (bag) bag.visible = blend > 0.6
    const base = position.y ?? (seat && blend === 1 ? seat.y : surface(x, z))
    root.position.set(x, seat ? base + (seat.y - base) * blend : base, z)
    root.rotation.y = yaw
    shade.visible = !seat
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
    const time = bodyTime(t, person.index)
    const period = 3.1 + (person.index % 15) * 0.143
    const lid = (time + 0.3) % period
    const smile = greeting >= 0 ? smoothstep(greeting, 0, 0.32) * (1 - smoothstep(greeting, 1.8, 3)) : 0
    // A brief eye movement precedes a turn. Paper and screens draw the
    // eyes down slightly, even when the listener lifts their chin.
    const lookAside = Math.tanh(4 * Math.sin(time * 1.51)) * 0.00108 * (1 - smile)
    avatar.expression.set(
      1 - smoothstep(Math.abs(lid - 0.099), 0.009, 0.095),
      smile,
      lookAside,
      (read ? -0.0011 : 0) + 0.00044 * Math.sin(time * 1.86),
    )
    head.quaternion.copy(lookStart)
    leftArm.forEach((j, i) => j.quaternion.copy(neutral[i]))
    if (sitPose) sitPose(time, blend)
    else {
      const moving = Number.isFinite(gait)
      const mode = moving ? 'walk' : 'look_around'
      if (mode !== lastMode) {
        mixer.stopAllAction()
        idleDuration = play(mode).getClip().duration
        lastMode = mode
      }
      mixer.setTime(moving ? phase + gait / (1.3 * look.scale) : time * 0.77)
      if (!moving) idle!(((time * 0.77) % idleDuration) / idleDuration)
      head.rotateY((moving ? 0.13 : 0.08) * Math.sin(0.78 * time) * Math.cos(0.43 * time))
      head.rotateX(0.054 * Math.sin(time * 1.29))
      rain?.(t + phase, room === null)
    }
    if (reach.length && blend > 0.94 && d < 4.5) {
      const y0 = root.getWorldPosition(goal).y + 0.267
      const follow = (1 - smoothstep(d, 3.3, 4.5)) * smoothstep(blend, 0.94, 1)
      for (const { arm, finger } of reach) {
        arm.getWorldPosition(pivot)
        finger.getWorldPosition(direction).sub(pivot)
        const gap = y0 - pivot.y - direction.y
        if (gap < 0) continue
        goal.copy(direction)
        goal.y += gap * follow
        rotation.setFromUnitVectors(direction.normalize(), goal.normalize())
        arm.parent!.getWorldQuaternion(parentRotation)
        rotation.multiply(parentRotation).premultiply(parentRotation.invert())
        arm.quaternion.premultiply(rotation)
      }
    }
    const talking = greeting >= 0 && greeting < 3.7
    const glance =
      !seated && !Number.isFinite(gait)
        ? (1 - smoothstep(d, 0.77, 1.74)) * smoothstep(Math.cos(time * 0.86), -0.48, 0.33)
        : 0
    if (talking || glance > 0) {
      const weight = talking ? smoothstep(greeting, 0, 0.32) * (1 - smoothstep(greeting, 2.8, 3.7)) : 0
      const face = Math.atan2(camera.position.x - x, camera.position.z - z) - yaw
      const turn = Math.atan2(Math.sin(face), Math.cos(face))
      const bodyTurn =
        seated || Number.isFinite(gait)
          ? 0
          : THREE.MathUtils.clamp(turn * 0.57, -1.25, 1.25) * Math.max(weight, 0.32 * glance)
      root.rotation.y += bodyTurn
      head.rotateY(THREE.MathUtils.clamp(turn - bodyTurn, -0.98, 0.98) * Math.max(weight, glance * 0.78))
      if (talking) head.rotateX(weight * (0.094 * Math.sin(greeting * 6.3) - (seated ? 0.35 : 0)))
      // In a crowded cab, nod instead of swinging an arm into another face.
      if (talking && !seated && d > 1.3) {
        const hello = weight * (1 - smoothstep(greeting, 1.14, 1.84)) * smoothstep(d, 1.3, 1.8)
        leftArm.forEach((j, i) => j.quaternion.slerp(wave[i], hello))
        leftArm[2].rotateZ(0.26 * hello * Math.sin(13 * greeting))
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
  function dispose() {
    mixer.stopAllAction()
    headMaterial?.dispose()
    root.traverse((child) => {
      if (!(child instanceof THREE.SkinnedMesh)) return
      // Skinned bodies now share the source geometry. Only the skeleton
      // and the per-student material belong to this rig.
      child.skeleton.dispose()
      child.material.dispose()
    })
  }
  return { root, update, dispose }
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
      smoothstep(Math.cos(time * 1.17), 0.17, 0.93) * (0.78 + 0.16 * Math.sin(time * 3.8)) * (1 - notes),
    )
  }
  return { root, update }
}

type Pose = 'standing' | 'desk' | 'grass' | 'reading on grass' | 'seat' | 'lecture'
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
  const kit = studyKit(group)
  const street = new THREE.Group(),
    riders = new THREE.Group(),
    stairPeople = new THREE.Group(),
    lobby = new THREE.Group()
  for (const g of [riders, stairPeople, lobby]) g.userData.students = true
  const lawnGroup = new THREE.Group()
  scene.add(street, lawnGroup)
  const clock = journeys(),
    passengers = companions(clock)
  const exteriorCamera = new THREE.PerspectiveCamera()
  const throughCamera = new THREE.PerspectiveCamera()
  let campusPortal: Threshold | null = null
  let previewKit: ReturnType<typeof studyKit> | undefined
  let thresholds: Threshold[] = []
  const occupied: Seat[] = []
  const passing = new Set<string>()
  let preview = false,
    previewDate = '',
    previewHour = 0
  let crowd: ReturnType<typeof crowdLayer> | undefined
  let outsideCrowd: ReturnType<typeof crowdLayer> | undefined
  let lobbyCrowd: ReturnType<typeof crowdLayer> | undefined
  let previewRoom: Interior | null = null
  let room: Interior | null = null
  const people = roster()
  const looks = people.map(outfit)
  const onThisFloor = new Uint8Array(people.length)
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
  const stride = people.map(() => ({
    last: -Infinity,
    distance: 0,
    gait: NaN,
    yaw: 0,
  }))
  const faculty = new Map<string, ReturnType<typeof instructor>>()
  const neighbors: Classmate[] = []
  const greetings = new Map<string, number>()
  const shadow = contactShadow()
  let models: GLTF[] | undefined, playDisc: ReturnType<typeof discGame> | undefined
  let seconds = 0
  const ready = loadFigures(renderer)
    .then(async (loaded) => {
      const assets = await Promise.all(
        loaded.map((model) => {
          const actor = figure(model, 0xffffff, 1)
          return bakeCrowd(
            actor,
            (read, attentive) => sit(actor, false, read, attentive),
            waitingPose(actor),
            umbrellaGrip(actor).hold,
          )
        }),
      )
      const pack = dayPack(0xffffff, true)
      const book = prop('book', paperback)
      const rain = makeUmbrella(0xffffff, true)
      crowd = crowdLayer(group, assets, pack, shadow, book, rain)
      outsideCrowd = crowdLayer(street, assets, pack, shadow, book, rain)
      lobbyCrowd = crowdLayer(lobby, assets, pack, shadow, book, rain)
      models = loaded
      playDisc = discGame(
        loaded[0],
        loaded[1],
        lawnGroup,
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
  function setDoors(doors: Threshold[]) {
    thresholds = doors
    daily = undefined
    planKey = ''
  }
  function portals(
    preview: Interior | null,
    stairs?: THREE.Scene,
    door?: Threshold | null,
    adjacent?: Interior | null,
  ) {
    campusPortal = door ?? null
    // When inside, reuse the lobby layer for an adjoining floor or hallway.
    const next = room ? (adjacent ?? null) : preview
    previewRoom = next
    if (next && lobby.parent !== next.scene) next.scene.add(lobby)
    if (!next) lobby.removeFromParent()
    if (stairs && stairPeople.parent !== stairs) {
      stairs.add(stairPeople)
      // The shell is rotated from stair coordinates into room coordinates.
      // Counter-transform so the same local motion also fits the open floor.
      stairs.updateMatrix()
      stairPeople.matrix.copy(stairs.matrix).invert()
      stairPeople.matrixAutoUpdate = false
      stairPeople.matrixWorldNeedsUpdate = true
    }
    if (!stairs) stairPeople.removeFromParent()
  }
  function setPreview(active: boolean) {
    if (active && !preview) {
      previewDate = climate.date
      previewHour = climate.hour
    }
    preview = active
    clock.preview(active)
  }
  function timeJump(mode: 'rewind' | 'forward' | 'share') {
    for (const step of stride) step.last = -Infinity
    preview = false
    clock.jump(mode)
    if (mode !== 'forward') {
      passengers.reset()
      greetings.clear()
    }
  }
  function greet(id: string) {
    const p = neighbors.find((n) => n.id === id)
    if (!p) return
    greetings.set(id, seconds)
    const person = people.find((q) => q.id === id)
    if (
      person &&
      !passengers.occupants.has(person.index) &&
      (p.activity === 'walking' || p.activity === 'walking together' || p.activity === 'leaving class')
    )
      clock.pause(person, 3.8 + (person.index % 3))
  }
  function actor(person: Student, pose: Pose, parent: THREE.Group, rig: Rig | undefined) {
    if (!rig) {
      rig = studentRig(models!, person, pose, shadow)
      rigs.set(person.id + '/' + pose, rig)
    }
    active.add(rig)
    if (rig.root.parent !== parent) parent.add(rig.root)
    rig.root.visible = true
    return rig
  }
  function update(t: number, camera: THREE.PerspectiveCamera, quality: number) {
    seconds = t
    neighbors.length = 0
    passing.clear()
    for (const s of occupied) if (s !== playerSeat) s.occupied = false
    occupied.length = 0
    street.visible = false
    lawnGroup.visible = false
    riders.visible = false
    stairPeople.visible = false
    lobby.visible = false
    for (const actor of faculty.values()) actor.root.visible = false
    if (!models || !climate.busy) {
      group.visible = false
      return
    }
    function lecturers(level: Interior | null, parent: THREE.Group) {
      if (!level) return
      const lecterns: Lectern[] | undefined = level.scene.userData.lecterns
      if (!lecterns) return
      for (const [i, spot] of lecterns.entries()) {
        if (!spot.course) continue
        const key = level.building.code + '/' + level.floor + '/' + i + '/' + spot.course
        let actor = faculty.get(key)
        if (!actor) {
          actor = instructor(models!, spot.course, shadow)
          faculty.set(key, actor)
        }
        if (actor.root.parent !== parent) parent.add(actor.root)
        actor.update(spot, t)
      }
    }
    lecturers(room, group)
    lecturers(previewRoom, lobby)
    const fair = fairWeather()
    const date = preview ? previewDate : climate.date
    const key = date + '/' + fair
    if (planKey !== key) {
      daily ??= schoolDay(buildings, seat, routes(), blocked, thresholds)
      daily(people, date, fair)
      planKey = key
    }
    const now = (preview ? previewHour : climate.hour) * 3600
    const epoch = clock.advance(date, now)
    const poses = positionAt(people, now, room, camera, playerSeat, clock)
    passengers.update(poses, room, epoch)
    const cabin = passengers.scene()
    if (cabin && riders.parent !== cabin) cabin.add(riders)
    if (!cabin) riders.removeFromParent()
    riders.visible = true
    stairPeople.visible = true
    if (room) {
      const b = room.building
      const door =
        campusPortal ??
        thresholds.find((d) => d.code === b.code && d.floor === room!.floor) ??
        thresholds.find((d) => d.code === b.code && d.floor === b.entryFloor) ??
        b
      const c = Math.cos(door.yaw),
        s = Math.sin(door.yaw),
        x = camera.position.x,
        z = camera.position.z - (room.bridge ?? 0)
      exteriorCamera.position.set(door.x + x * c + z * s, 0, door.z - x * s + z * c)
    }
    const outdoor = room ? positionAt(people, now, null, exteriorCamera, null, clock) : poses
    for (const door of thresholds) {
      if (
        outdoor.some((p) => Math.abs(p.x - door.x) < 2.1 && Math.abs(p.z - door.z) < 2.1) ||
        (room &&
          room.building.code === door.code &&
          room.floor === door.floor &&
          poses.some((p) => Math.abs(p.x) < 1.4 && Math.abs(p.z - (room!.bridge ?? 0)) < 2.1))
      )
        passing.add(door.code + '/' + door.floor)
    }
    outsideCrowd?.start()
    kit.start()
    crowd?.start()
    lobbyCrowd?.start()
    for (const rig of active) rig.root.visible = false
    // Use the same identity, stride and distance policy on either side of
    // an open doorway. Moving between scenes only changes the parent.
    let builds = 0
    function show(
      p: Motion,
      d: number,
      view: THREE.Camera,
      inside: Interior | null,
      parent: THREE.Group,
      instances: ReturnType<typeof crowdLayer> | undefined,
      ride = false,
    ) {
      const { person, seat, activity, course, x, z } = p
      const surface = inside?.surface ?? height
      const step = stride[person.index]
      const dt = t - step.last
      const facing =
        inside && inside.building.code === campusPortal?.code
          ? campusPortal.yaw
          : (inside?.building.yaw ?? 0)
      const raw = !climate.cycle || preview ? NaN : p.gait
      p.gait = raw
      if (dt > 0 && dt < 0.32) {
        const delta = p.yaw + facing - step.yaw
        // Once a turn settles the seated crowd needs no angular filtering.
        if (Math.abs(delta) > 1e-8)
          p.yaw =
            step.yaw - facing + Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 13))
        // A frozen clock or a pause at an endpoint needs a standing pose.
        if (raw === step.distance) p.gait = NaN
        else if (Number.isFinite(raw) && Number.isFinite(step.gait)) {
          // Door, stairs and room paths each start counting at zero.
          const ds = raw - step.distance
          p.gait = step.gait + (Math.abs(ds) > dt * 4 ? dt * person.speed : ds)
        }
      }
      step.last = t
      step.yaw = p.yaw + facing
      step.gait = p.gait
      step.distance = raw
      const pose: Pose = p.lawn
        ? activity === 'reading'
          ? 'reading on grass'
          : 'grass'
        : seat?.room === '0130' && seat.row
          ? 'lecture'
          : seat
            ? activity === 'reading' ||
              activity === 'studying' ||
              activity === 'in class' ||
              ((activity === 'waiting' || activity === 'leaving class') && course)
              ? 'desk'
              : 'seat'
            : 'standing'
      const previous = rigs.get(person.id + '/' + pose)
      const retained = previous && active.has(previous)
      const detailed = inside ? (retained ? 6.25 : 5) : retained ? 18 : 15
      const greeting = t - (greetings.get(person.id) ?? Infinity)
      // Only promote a few new skeletons per frame. The rest already move
      // at full cadence in the batch, even at the peak of a lecture change.
      if (
        instances &&
        !p.lawn &&
        !ride &&
        !p.inStairs &&
        (greeting < 0 || greeting > 3.7) &&
        (d > detailed || (!previous && builds >= 2 && d > 2.6))
      ) {
        const base = p.y ?? (seat && (p.seated ?? 1) === 1 ? seat.y : surface(x, z))
        instances.draw(
          p,
          looks[person.index],
          seat ? base + (seat.y - base) * (p.seated ?? 1) : base,
          t,
          pose === 'seat'
            ? 'rest'
            : pose === 'desk' && person.index % 3 === 0
              ? 'read'
              : seat
                ? 'lecture'
                : !inside && weather.rain >= 0.2
                  ? 'rain'
                  : 'dry',
          !!inside,
        )
      } else {
        if (!previous) builds++
        actor(person, pose, parent, previous).update(p, t, d, view, inside, surface, quality, greeting)
      }
    }
    if (previewRoom && lobbyCrowd) {
      const portal = previewRoom
      const b = portal.building
      const { x, y, z } = camera.position
      if (!room) {
        const door =
          campusPortal ?? thresholds.find((d) => d.code === b.code && d.floor === portal.floor) ?? b
        const c = Math.cos(door.yaw),
          s = Math.sin(door.yaw)
        throughCamera.position.set(
          (x - door.x) * c - (z - door.z) * s,
          y,
          (portal.bridge ?? 0) + (z - door.z) * c + (x - door.x) * s,
        )
      } else if (room.building.code === b.code) {
        // Align the adjacent landing with the open well, as in portals.draw.
        throughCamera.position.set(
          x + (room.aisle ?? 0) - (portal.aisle ?? 0),
          y,
          z + (portal.zCore ?? 0) - (room.zCore ?? 0),
        )
      } else {
        // Connected Key / Taliaferro back walls face in opposite directions.
        throughCamera.position.set(-x, y, -z - ((portal.depth ?? 0) + (room.depth ?? 0)) / 2)
      }
      lobby.visible = true
      const peopleInside = positionAt(people, now, portal, throughCamera, null, clock)
      if (room) {
        onThisFloor.fill(0)
        for (const p of poses) onThisFloor[p.person.index] = 1
      }
      previewKit?.start()
      for (const p of peopleInside) {
        // The open stairwell and occupied elevator each own a single rig.
        if (p.inStairs || (room && onThisFloor[p.person.index])) continue
        if (!room && Math.abs(p.x) < 1.5 && Math.abs(p.z - (portal.bridge ?? 0)) < 2.3)
          passing.add(b.code + '/' + portal.floor)
        if (p.seat) {
          p.seat.occupied = true
          occupied.push(p.seat)
          if (p.seat.room === '0130') (previewKit ??= studyKit(lobby)).add(p)
        }
        const d = Math.hypot(p.x - throughCamera.position.x, p.z - throughCamera.position.z)
        show(p, d, throughCamera, portal, lobby, lobbyCrowd)
      }
      previewKit?.finish()
    }
    if (room && outsideCrowd) {
      street.visible = true
      for (const p of outdoor) {
        const d = Math.hypot(p.x - exteriorCamera.position.x, p.z - exteriorCamera.position.z)
        if (p.activity !== 'playing catch')
          show(p, d, exteriorCamera, null, p.lawn ? lawnGroup : street, outsideCrowd)
      }
    }
    let players = 0
    for (const p of outdoor) if (p.activity === 'playing catch') players++
    const playing = players === 2
    group.visible = true
    playDisc?.(t, room ? exteriorCamera : camera, playing)
    lawnGroup.visible = true
    const surface = room?.surface ?? height
    for (const p of poses) {
      const { person, x, z, seat, activity, destination, course } = p
      const d = Math.hypot(camera.position.x - x, camera.position.z - z)
      if (seat) {
        kit.add(p)
        seat.occupied = true
        occupied.push(seat)
      }
      // Share this frame's ground query with the rendered rig. A chair's
      // contact height differs from the floor used for the sound source.
      if (d < 25) {
        const levelY = p.y ?? (seat && p.seated === 1 ? seat.y - 0.51 : surface(x, z))
        if (!seat || p.seated !== 1) p.y = levelY
        if (Math.abs(levelY + 1.55 - camera.position.y) < 3.1)
          neighbors.push({
            employee: !!person.desk && person.desk === room?.building.code,
            transfer: p.transfer,
            id: person.id,
            name: person.name,
            friend: person.friend,
            course,
            activity,
            destination,
            x,
            z,
            y: levelY,
          })
      }
      if (playing && activity === 'playing catch') continue
      const riding = passengers.occupants.has(person.index) && !!cabin
      const parent = riding ? riders : p.inStairs && stairPeople.parent ? stairPeople : group
      show(p, d, camera, room, parent, crowd, riding)
    }
    crowd?.finish()
    kit.finish()
    outsideCrowd?.finish()
    lobbyCrowd?.finish()
    for (const rig of active)
      if (!rig.root.visible) {
        rig.root.removeFromParent()
        active.delete(rig)
      }
    // Bound inactive skeletons when visiting all buildings in a long session.
    // Reclaim at most one per frame to avoid a burst of driver-side cleanup.
    if (rigs.size > 96)
      for (const [id, old] of rigs) {
        if (active.has(old)) continue
        old.dispose()
        rigs.delete(id)
        break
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
      if (Math.abs(ux * vz - uz * vx) > 0.01 || ux * vx + uz * vz < 0) result.push({ x: p.x, z: p.z })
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
    ride: passengers.ride,
    portals,
    setDoors,
    setPreview,
    timeJump,
    atDoor: (code: string, floor: string) => passing.has(code + '/' + floor),
    nearby: () => neighbors,
    greet,
    directions,
    setPlayerSeat,
  }
}
