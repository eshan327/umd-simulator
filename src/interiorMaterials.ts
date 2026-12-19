import * as T from 'three'
import { climate } from './environment'
import type { projection } from './lecture'
import { Masonry, pattern, surfacePattern } from './archMesh'
import { weather } from './conditions'
import type { Wing } from './interiorProgram'
import { floorLight, roomLighting } from './interiorLight'

/** One wall opening. The aperture center and dimensions are in metres in floor
 * space. Rotate +Z by yaw to obtain the inward normal of its glass. */
export type IndoorWindow = {
  x: number
  y: number
  z: number
  width: number
  height: number
  shade: number
  yaw: number
}

export function interiorMaterials(
  b: Masonry,
  theme: Wing,
  W: number,
  D: number,
  h: number,
  index: number,
  aisle: number,
  cross: number,
  yaw: number,
  bridge: number,
  landingHalfWidth: number,
  backWindows: boolean,
  sill: number,
  code: string,
) {
  const textures: T.Texture[] = [],
    materials: T.Material[] = []
  function keep<M extends T.Material>(m: M) {
    materials.push(m)
    return m
  }
  const day = { value: weather.day }
  const indirect = floorLight(W, D)
  textures.push(indirect.contact, indirect.apertures)
  const solar = { value: new T.Vector4() }
  const miller = code === 'ADM'
  const lineLight = ['ESJ', 'LEE', 'CHC', 'HJP'].includes(code)
  const lights = {
    value: new T.Vector4(
      lineLight ? 0.095 : 0.312,
      lineLight ? 1.292 : 0.586,
      code === 'ESJ' ? 0.41 : miller ? 0.35 : theme.modern ? 0.217 : 0.127,
      pitchEnd(),
    ),
  }
  function pitchEnd() {
    const count = Math.round((2 * cross) / (theme.modern ? 4.14 : 3.34))
    return (2 * cross) / Math.max(1, count)
  }
  // Keep a glazed bay on the hall axis. The solar projection uses the same
  // spacing as the masonry so that the shafts of light follow the frames.
  const bays = (length: number, central: boolean) => {
    const n = Math.max(1, Math.round(length / (theme.modern ? 4.14 : 3.34)))
    return central && n % 2 === 0 ? n + 1 : n
  }
  const pitch = (w: number) => (2 * w) / bays(2 * w, true)
  const frontBay = {
    value: new T.Vector3(landingHalfWidth, pitch(landingHalfWidth), sill),
  }
  const glazing = {
    value: new T.Vector4(
      bridge,
      backWindows ? pitch(aisle) : 0,
      theme.modern ? 0.44 : 0.36,
      theme.modern ? 0 : 1,
    ),
  }
  const make = (name: string, draw: Parameters<typeof pattern>[2], size = 256, rough = 0.83) => {
    return litSurface(surfacePattern(name, size, size, draw), rough)
  }
  function litSurface(map: T.Texture, rough: number) {
    const m = keep(new T.MeshStandardMaterial({ map, vertexColors: true, roughness: rough }))
    // Use room space for both instanced and batched geometry. Never darken
    // a rigid world Y=0 band through a sloped classroom's walls.
    m.onBeforeCompile = (s) => {
      s.uniforms.roomDay = day
      s.uniforms.contactField = { value: indirect.contact }
      s.uniforms.wallApertures = { value: indirect.apertures }
      s.uniforms.hallSun = solar
      s.uniforms.fixture = lights
      s.uniforms.floorFinish = { value: m === tile ? 1 : 0 }
      s.uniforms.glazing = glazing
      s.uniforms.frontBay = frontBay
      s.uniforms.hallWidth = { value: new T.Vector2(aisle, cross) }
      s.uniforms.roomDimensions = { value: new T.Vector3(W, h, D) }
      s.vertexShader =
        'varying vec3 roomPoint;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n roomPoint=position;\n#ifdef USE_INSTANCING\nroomPoint = (instanceMatrix * vec4(position,1.)).xyz;\n#endif\nroomPoint=(modelMatrix*vec4(roomPoint,1.)).xyz;\n',
        )
      s.fragmentShader =
        'uniform sampler2D contactField,wallApertures;\n' +
        'varying vec3 roomPoint; uniform float roomDay,floorFinish; uniform vec3 roomDimensions; uniform vec2 hallWidth; uniform vec4 hallSun,glazing,fixture; uniform vec3 frontBay;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      vec3 p=roomPoint;
      vec3 border=roomDimensions-abs(p);
      float wall=min(border.x,border.z);
      vec2 axis=abs(fract(p.xz/3.66+.5)-.5);
      float overhead=pow(1.-min(1.,length(axis)*1.10),1.65);
      float ceiling=smoothstep(.28,1.3,border.y);
      float edges=1.-smoothstep(0.,.51,abs(wall));
      float ao=.88+.12*smoothstep(.06,1.16,p.y);
      vec2 corridor=abs(p.xz)-hallWidth;
      float wallBase=min(abs(corridor.x)+max(-corridor.y,0.),abs(corridor.y)+max(-corridor.x,0.));
      ao*=1.-.43*(1.-smoothstep(0.,.727,wallBase))*(1.-smoothstep(0.,.33,p.y));
      ao*=1.-.18*(1.-smoothstep(0.,.52,border.y))*(1.-smoothstep(.14,.43,wallBase));
      ao*=1.-.17*edges;
      ao*=1.-.16*edges*(1.-smoothstep(.04,.32,abs(border.y)));
      // Broad, indirect daylight falls away over a couple of desk rows.
      float wallGlow = .6 + .4 * smoothstep(.3,1.9,p.y);
      float light=roomDay*(1.-smoothstep(.5,8.,wall));
      outgoingLight*=ao*(.71+.46*overhead+.105*ceiling+.12*light);
      outgoingLight+=diffuseColor.rgb*light*(wallGlow*vec3(.27,.32,.42));
      ${roomLighting}
      // Reflect the ceiling grid in the polish. Project onto the ceiling
      // in room coordinates so the highlight slides as the eye moves.
      if(floorFinish>.5 && p.y>=-.014 && p.y<.025){
        vec3 look=cameraPosition-p;
        float tilt=max(.05,look.y/length(look));
        vec2 hit=p.xz-look.xz*roomDimensions.y/max(.24,look.y);
        float limit=min(roomDimensions.x-abs(hit.x),roomDimensions.z-abs(hit.y));
        vec2 stripe=abs(fract(hit/3.66+.5)-.5)*3.66;
        float scatter=.16+.41*(1.-tilt);
        vec2 d=max(vec2(0.), stripe-fixture.xy);
        float shine=exp(-dot(d,d)/(scatter*scatter));
        float Fresnel=.31+.69*pow(1.-tilt,2.);
        float energy=fixture.z*Fresnel*smoothstep(0.,1.16,limit)*ao*.38;
        outgoingLight+=shine*vec3(1.,.965,.901)*energy;
        // Reflected sky at the far end of the transverse corridor.
        float side=look.x>0.?-1.:1.;
        float run=(roomDimensions.x-side*p.x)/max(.03,abs(look.x));
        vec2 windowHit=p.zy+run*vec2(-look.z,look.y);
        float band=abs(fract((windowHit.x+hallWidth.y)/fixture.w)-.5);
        float skyAperture=(1.-smoothstep(.28,.53,band))*smoothstep(frontBay.z-.33,frontBay.z+.16,windowHit.y)
           *(1.-smoothstep(roomDimensions.y-.58,roomDimensions.y,windowHit.y));
        float gallery=1.-smoothstep(hallWidth.y-.25,hallWidth.y,max(abs(windowHit.x),abs(p.z)));
        outgoingLight+=roomDay*gallery*skyAperture*ao*fixture.z*vec3(.46,.58,.71);
        // Warm, softer afternoon shafts from the end windows.
        float sunRun=(roomDimensions.x-sign(hallSun.x)*p.x)/max(abs(hallSun.x),.02);
        vec2 lightHit=p.zy+sunRun*hallSun.zy;
        vec2 clearance=vec2(hallWidth.y-max(abs(lightHit.x),abs(p.z)),min(lightHit.y-frontBay.z,roomDimensions.y-.445-lightHit.y));
        float jamb=abs(fract((lightHit.x+hallWidth.y)/fixture.w)-.5)*fixture.w;
        float opening=min(min(clearance.x,clearance.y),min(fixture.w*glazing.z-jamb,jamb-.032));
        float blur=.025+.019*sunRun;
        outgoingLight+=hallSun.w*diffuseColor.rgb*vec3(1.74,1.49,1.15)*smoothstep(-blur,blur,opening)*ao;
      }
      // Back-project floor points to the actual gallery openings. Keep the
      // light confined to the central gallery so it never crosses a classroom wall.
      if(hallSun.w>.01 && abs(p.x)<hallWidth.x-.12 && p.y<.12 && p.y>-.05){
        bool front=hallSun.z>0.;
        float len=((front?glazing.x:-roomDimensions.z)-p.z)/hallSun.z;
        vec2 hit=p.xy+len*hallSun.xy;
        if(len>0. && len<8. && abs(hit.x)<hallWidth.x){
          float blur=.022+.015*len;
          float aperture;
          if(front && frontBay.x<.01){
            aperture=min(min(.94-abs(hit.x),abs(hit.x)-.046),min(hit.y-.25,2.28-hit.y));
            aperture=min(aperture,abs(hit.y-.91)-.046);
          }else{
            float halfWall=front?frontBay.x:hallWidth.x;
            float pitch=max(.01,front?frontBay.y:glazing.y);
            float pos=abs(fract((hit.x+halfWall)/pitch)-.5)*pitch;
            float head=roomDimensions.y-.445;
            float sill=frontBay.z;
            aperture=min(min(pitch*glazing.z-pos,pos-.029),min(head-hit.y-.036,hit.y-sill-.037));
            if(sill<2.) aperture=min(aperture,abs(hit.y-head+.56)-.031);
            if(glazing.w>.5){
              float gap=(head-sill-.56)/(head-sill<2.25?2.:3.);
              aperture=min(aperture,min(abs(pos-pitch*glazing.z*.5)-.019,abs(hit.y-sill-gap)-.018));
              if(head-sill>=2.25) aperture=min(aperture,abs(hit.y-sill-2.*gap)-.018);
            }
            if(abs(hit.x)>halfWall || (!front&&glazing.y<.01))aperture=-1.;
          }
          float sunpatch=smoothstep(-blur,blur,aperture)*(1.-smoothstep(4.,8.,len));
          outgoingLight+=diffuseColor.rgb*vec3(1.18,1.04,.86)*sunpatch*hallSun.w*ao;
        }
      }
      #include <opaque_fragment>
     `,
        )
    }
    return m
  }
  const plain = make(
    'plaster',
    (ctx, r) => {
      const data = ctx.createImageData(256, 256)
      for (let i = 0; i < data.data.length; i += 4) {
        const value = 251 - 8 * r() - 2 * r()
        data.data[i] = data.data[i + 1] = data.data[i + 2] = value
        data.data[i + 3] = 255
      }
      ctx.putImageData(data, 0, 0)
    },
    256,
    0.731,
  )
  const ceiling = make(
    'acoustic',
    (ctx, r) => {
      ctx.fillStyle = '#f0eeea'
      ctx.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 13152; i++) {
        ctx.fillStyle = r() > 0.643 ? '#aba39751' : '#fcfbefd7'
        ctx.fillRect(r() * 512, r() * 512, 1.63, 0.91)
      }
      for (const step of [128, 256]) {
        for (let k = 0; k < 512; k += step) {
          ctx.fillStyle = '#7e7e785d'
          ctx.fillRect(k, 0, 1.52, 512)
          ctx.fillStyle = '#efeeec'
          ctx.fillRect(k + 1.5, 0, 1.82, 512)
        }
        ctx.translate(512, 0)
        ctx.rotate(Math.PI / 2)
      }
    },
    512,
    0.927,
  )
  const wood = make(
    'oak',
    (ctx, r) => {
      ctx.fillStyle = '#e0dcd4'
      ctx.fillRect(0, 0, 256, 256)
      for (let k = 0; k < 520; k++) {
        ctx.strokeStyle = r() > 0.42 ? '#4527090c' : '#ffffee2e'
        const y = r() * 260
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.bezierCurveTo(71, y - 5 * r(), 175, y + 4 * r(), 256, y)
        ctx.stroke()
      }
    },
    256,
    0.54,
  )
  const tile = make(
    miller ? 'ceremonial-terrazzo' : 'terrazzo',
    (ctx, r) => {
      ctx.fillStyle = '#efede8'
      ctx.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 23000; i++) {
        ctx.fillStyle = r() > 0.57 ? '#514e4952' : '#ffffffac'
        const w = 0.26 + r() * 2.31
        ctx.fillRect(r() * 512, r() * 512, w, w * 0.79)
      }
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 27; j++) {
          ctx.strokeStyle = j % 3 ? '#48474012' : '#fff7e648'
          ctx.lineWidth = 0.47 + r() * 0.52
          ctx.beginPath()
          ctx.ellipse(512 * r(), 512 * r(), 7 + r() * 17, 3 + r() * 7, r() * Math.PI, r() * 3, r() * 5)
          ctx.stroke()
        }
        ctx.fillStyle = '#635d545a'
        ctx.fillRect(128 * i, 0, 1.2, 512)
        ctx.fillRect(0, 128 * i, 512, 1.2)
        ctx.fillStyle = '#fff7ed91'
        ctx.fillRect(128 * i + 1, 0, 1, 512)
        ctx.fillRect(0, 128 * i + 1, 512, 1)
      }
      if (miller) {
        ctx.globalCompositeOperation = 'multiply'
        for (let x = 0; x <= 512; x += 128)
          for (let y = 0; y <= 512; y += 128) {
            ctx.fillStyle = '#8b907d'
            ctx.beginPath()
            ctx.moveTo(x - 33, y)
            ctx.lineTo(x, y - 33)
            ctx.lineTo(x + 33, y)
            ctx.lineTo(x, y + 33)
            ctx.closePath()
            ctx.fill()
            ctx.lineWidth = 1.4
            ctx.strokeStyle = '#7f8379'
            ctx.stroke()
          }
      }
    },
    512,
    miller || code === 'ESJ' ? 0.305 : 0.462,
  )
  const blockwork = make(
    'painted block',
    (ctx, r) => {
      ctx.fillStyle = '#b5b3ac'
      ctx.fillRect(0, 0, 512, 512)
      for (let j = 0; j < 8; j++)
        for (let i = -1; i < 4; i++) {
          const u = 128 * i + (j % 2) * 64
          ctx.fillStyle = '#fffefb'
          ctx.fillRect(u + 1, j * 64 + 1, 126, 62)
          ctx.fillStyle = r() > 0.5 ? '#f0f0ed' : '#efefea'
          ctx.fillRect(u + 1, j * 64 + 1, 126, 60)
        }
      for (let i = 0; i < 13570; i++) {
        ctx.fillStyle = r() > 0.5 ? '#ffffff77' : '#77736330'
        ctx.fillRect(512 * r(), 512 * r(), r() * 1.83, r() * 1.58)
      }
    },
    512,
  )
  const rug = make(
    'rug',
    (ctx, r) => {
      const size = 512
      const data = ctx.createImageData(size, size)
      // Four quarter-turn carpet tiles per repeat. Short tufts, narrow ribs and
      // a recessed seam stay legible between chairs at normal eye height.
      const ribs = Float32Array.from({ length: size }, () => 22 * r())
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const u = x % 256,
            v = y % 256
          const a = x < 256 === y < 256 ? x : y
          const b = a === x ? y : x
          const seam = Math.min(u, v, 255 - u, 255 - v)
          const band = ribs[(a >> 3) * 8] * 0.63 + ribs[a] * 0.57
          const shade = 184 + band + r() * 49 + Math.sin(b * 1.97) * 6 - (seam < 1 ? 31 : seam < 3 ? 7 : 0)
          const i = (x + size * y) * 4
          data.data[i] = data.data[i + 1] = data.data[i + 2] = shade
          data.data[i + 3] = 255
        }
      ctx.putImageData(data, 0, 0)
    },
    512,
    0.955,
  )
  const metal = keep(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.36,
      metalness: 0.25,
    }),
  )
  const lamp = keep(
    new T.MeshBasicMaterial({
      color: 0xfff3de,
      vertexColors: true,
      toneMapped: false,
    }),
  )
  const glass = keep(
    new T.MeshBasicMaterial({
      color: 0xa9c6ce,
      transparent: true,
      opacity: 0.13,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  // Single sheets rather than pairs of opposing box faces. The exterior is
  // supplied by the live district pass. Never clear its depth or color here.
  for (const surface of [plain, ceiling, tile, rug]) surface.userData.solidShell = true
  const windows: IndoorWindow[] = []
  const pane = keep(
    new T.MeshBasicMaterial({
      color: 0xb8cace,
      transparent: true,
      opacity: 0.048,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
      name: 'Indoor window glass',
    }),
  )
  function windowPane(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    yaw: number,
    shade = 0,
  ) {
    windows.push({ x, y, z, width, height, yaw, shade })
    const dx = (Math.cos(yaw) * width) / 2,
      dz = (-Math.sin(yaw) * width) / 2
    b.face(pane, 0xffffff, [
      [x - dx, y - height / 2, z - dz],
      [x + dx, y - height / 2, z + dz],
      [x + dx, y + height / 2, z + dz],
      [x - dx, y + height / 2, z - dz],
    ])
  }
  const shelf = make(
    'shelf',
    (ctx, r) => {
      ctx.fillStyle = '#231f1c'
      ctx.fillRect(0, 0, 512, 512)
      for (let row = 1; row <= 4; row++) {
        for (let x = 0; x < 512;) {
          const w = 4 + Math.pow(r(), 1.4) * 17,
            y = row * 128 - 13,
            spine = 52 + r() * 57
          ctx.fillStyle = [
            '#763b39',
            '#294358',
            '#8b7755',
            '#546242',
            '#cabd9a',
            '#685449',
            '#294f56',
            '#a35031',
            '#676572',
            '#757772',
            '#9f9a8d',
            '#475055',
            '#8d6336',
            '#745236',
            '#684232',
            '#3c5468',
            '#833d31',
            '#cdbfb2',
            '#1e2b33',
            '#a5aaa0',
          ][Math.floor(r() * 20)]
          ctx.fillRect(x, y - spine, w - 1, spine)
          ctx.fillStyle = '#ffffff21'
          ctx.fillRect(x + 1, y - spine, 2, spine)
          ctx.fillStyle = '#e4c780'
          ctx.fillRect(x + 2, y - spine + 8, w - 4, 1)
          if (r() > 0.32) ctx.fillRect(x + 2, y - spine + 14, w - 4, r() * 3 + 0.4)
          ctx.fillStyle = '#dfdbca'
          if (r() > 0.193) ctx.fillRect(x + 1, y - 13 - r() * 9, w - 2, 6 + r() * 7)
          ctx.fillStyle = '#453e3b'
          ctx.fillRect(x + 2, y - 14, w - 4, 1)
          x += w
        }
        ctx.fillStyle = '#655c4a'
        ctx.fillRect(0, row * 128 - 12, 512, 8)
      }
    },
    512,
  )
  const contact = surfacePattern('contact', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32)
    g.addColorStop(0, '#150f0beb')
    g.addColorStop(0.48, '#150b06ac')
    g.addColorStop(1, '#150b0600')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  })
  const shade = keep(
    new T.MeshBasicMaterial({
      map: contact,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  )
  function shadow(x: number, z: number, w: number, d: number) {
    const a = w * 0.87 + 0.29,
      c = d * 0.87 + 0.29,
      y = 0.014
    b.face(
      shade,
      0xffffff,
      [
        [x - a, y, z - c],
        [x - a, y, z + c],
        [x + a, y, z + c],
        [x + a, y, z - c],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    )
  }
  // Original framed studies. Draw once into a shared print atlas.
  const prints = surfacePattern('prints', 1024, 1024, (g, r) => {
    const grounds = [
      '#eed2ad',
      '#203439',
      '#ecc37f',
      '#b1c8c5',
      '#dbd4b9',
      '#8c3b2b',
      '#1c464d',
      '#e6d6ad',
      '#bc9678',
      '#9ba994',
      '#343747',
      '#f7ede2',
      '#484343',
      '#d69963',
      '#524333',
      '#1d4552',
    ]
    const mark = (c: string, x: number, y: number, rx: number, ry: number, a = 0) => {
      g.fillStyle = c
      g.beginPath()
      g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2)
      g.fill()
    }
    for (let i = 0; i < 16; i++) {
      g.save()
      g.translate((i % 4) * 256, Math.floor(i / 4) * 256)
      g.beginPath()
      g.rect(0, 0, 256, 256)
      g.clip()
      g.fillStyle = grounds[i]
      g.fillRect(0, 0, 256, 256)
      if (i % 4 === 0) {
        // Campus elevations under a setting sun.
        mark('#ffdda5', 177, 56, 39, 39)
        for (let j = 0; j < 54; j++) mark('#51593f', r() * 264, 138 + r() * 78, 7 + r() * 35, 25 + r() * 32)
        g.fillStyle = '#994634'
        g.fillRect(21, 132, 216, 78)
        g.fillStyle = '#353b42'
        g.beginPath()
        g.moveTo(18, 132)
        g.lineTo(43, 107)
        g.lineTo(211, 107)
        g.lineTo(238, 132)
        g.fill()
        for (let k = 0; k < 14; k++)
          for (let j = 0; j < 3; j++) {
            g.fillStyle = r() > 0.7 ? '#ffdda3' : '#30383b'
            g.fillRect(25 + k * 15.45, 140 + j * 21, 8, 14)
          }
        g.fillStyle = '#fff1d7'
        g.beginPath()
        g.moveTo(79, 135)
        g.lineTo(128, 98)
        g.lineTo(177, 135)
        g.fill()
        for (let j = 0; j < 6; j++) g.fillRect(88 + j * 15, 134, 5, 74)
        g.fillStyle = '#cdad8a'
        g.fillRect(73, 209, 108, 7)
      } else if (i % 4 === 1) {
        // Botanical plate.
        g.strokeStyle = '#ba9961'
        g.lineWidth = 2.3
        for (let k = 0; k < 6; k++) {
          const x = 56 + r() * 147
          g.beginPath()
          g.moveTo(128, 226)
          g.lineTo(x, 45)
          g.stroke()
          for (let j = 0; j < 10; j++) {
            const t = j / 10,
              side = j % 2 ? -1 : 1
            mark(
              grounds[(i + (j % 3) + 2) % 16],
              128 + (x - 128) * t + side * 14,
              196 - t * 148,
              11,
              23,
              0.5 * side,
            )
          }
        }
      } else if (i % 4 === 2) {
        for (let j = 0; j < 8; j++)
          mark(
            grounds[(i + j + 6) % 16],
            45 + r() * 175,
            32 + r() * 197,
            13 + r() * 34,
            17 + r() * 62,
            r() * Math.PI,
          )
      } else {
        mark('#ffe1a2', 54, 56, 28, 28)
        for (let j = 0; j < 6; j++) {
          g.fillStyle = grounds[(j + i + 1) % 16]
          g.beginPath()
          g.moveTo(0, 256)
          for (let k = 0; k < 12; k++) g.lineTo(k * 24, 70 + j * 27 + r() * 56)
          g.lineTo(256, 256)
          g.fill()
        }
      }
      for (let j = 0; j < 1100; j++) {
        g.fillStyle = '#37160b12'
        g.fillRect(r() * 256, r() * 256, 2, 2)
      }
      g.restore()
    }
  })
  const picture = keep(new T.MeshStandardMaterial({ map: prints, roughness: 0.92 }))
  let pictureNumber = index + theme.name.length
  function art(batch: Masonry, u: number, y: number, z: number, w: number, d: number) {
    const i = pictureNumber++ % 16
    const left = (i % 4) * 0.25 + 0.003,
      top = 1 - Math.floor(i / 4) * 0.25 - 0.003
    batch.face(
      picture,
      0xffffff,
      [
        [u - w / 2, y - d / 2, z],
        [u + w / 2, y - d / 2, z],
        [u + w / 2, y + d / 2, z],
        [u - w / 2, y + d / 2, z],
      ],
      [
        [left, top - 0.244],
        [left + 0.244, top - 0.244],
        [left + 0.244, top],
        [left, top],
      ],
    )
  }
  // A single compact texture atlas for door numbers, egress and chair tags.
  const signs = pattern(768, 1024, () => {})
  textures.push(signs)
  const lettering = keep(new T.MeshBasicMaterial({ map: signs }))
  const ctx = signs.image.getContext('2d')!
  const atlas = new Map<string, number>()
  function sign(text: string, x: number, y: number, z: number, w: number, t: number, angle = 0) {
    let id = atlas.get(text)
    if (id === undefined) {
      id = atlas.size
      if (id >= 64) return
      atlas.set(text, id)
      ctx.save()
      ctx.translate((id % 4) * 192, Math.floor(id / 4) * 64)
      const exit = text === 'EXIT',
        seat = /^\d{1,2}$/.test(text)
      ctx.fillStyle = exit ? '#f8efda' : seat ? '#393d3e' : '#242727'
      ctx.fillRect(0, 0, 192, 64)
      ctx.font = exit
        ? 'bold 57px Arial,sans-serif'
        : seat
          ? 'bold 49px Arial,sans-serif'
          : '600 41px Arial,sans-serif'
      ctx.fillStyle = exit ? '#c50615' : '#fff8df'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.translate(96, 34)
      ctx.scale(1.352, 1)
      ctx.fillText(text, 0, 0, 129)
      ctx.restore()
    }
    const u = ((id % 4) * 192 + 1) / 768,
      v = 1 - (Math.floor(id / 4) * 64 + 1) / 1024
    const dx = Math.cos(angle) * w * 0.5,
      dz = -Math.sin(angle) * w * 0.5
    b.face(
      lettering,
      0xffffff,
      [
        [x - dx, y - t * 0.5, z - dz],
        [x + dx, y - t * 0.5, z + dz],
        [x + dx, y + t * 0.5, z + dz],
        [x - dx, y + t * 0.5, z - dz],
      ],
      [
        [u, v - 62 / 1024],
        [u + 190 / 768, v - 62 / 1024],
        [u + 190 / 768, v],
        [u, v],
      ],
    )
  }
  // Each Jiménez floor needs just one dynamic atlas cell. All visible digital
  // clocks advance with the same civil minute, including time travel.
  let clockMinute = -1
  function clockFace() {
    const id = atlas.get('clock')
    const minute = Math.floor(climate.hour * 60)
    if (id === undefined || clockMinute === minute) return
    clockMinute = minute
    ctx.save()
    ctx.translate((id % 4) * 192, Math.floor(id / 4) * 64)
    ctx.fillStyle = '#131415'
    ctx.fillRect(0, 0, 192, 64)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ff4c35'
    ctx.font = 'bold 55px monospace'
    ctx.fillText(
      (Math.floor(minute / 60) % 12 || 12) + ':' + String(minute % 60).padStart(2, '0'),
      96,
      35,
      173,
    )
    ctx.restore()
    signs.needsUpdate = true
  }
  const projectors: Array<() => void> = []
  function screen(projector: ReturnType<typeof projection>) {
    textures.push(projector.map)
    projectors.push(projector.update)
    return keep(projector.material)
  }
  function update() {
    clockFace()
    for (const project of projectors) project()
    day.value = weather.day
    const { sun, rain, snow, mist } = weather,
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    const dir = sun.x * s + sun.z * c
    solar.value.set(
      sun.x * c - sun.z * s,
      sun.y,
      dir,
      Math.abs(dir) < 0.05 ? 0 : Math.max(0, sun.y) * (1 - Math.max(rain, snow, mist)),
    )
    const a = weather.day
    lettering.color.setScalar(0.52 + 0.43 * a)
    glass.opacity = 0.084 + 0.086 * weather.night
    pane.opacity = 0.044 + 0.027 * weather.night + 0.014 * weather.rain
    pane.color.setRGB(0.33 + 0.14 * a, 0.39 + 0.19 * a, 0.42 + 0.2 * a)
  }
  return {
    surfaceMap(texture: T.Texture, roughness = 0.81) {
      textures.push(texture)
      return litSurface(texture, roughness)
    },
    plain,
    wood,
    tile,
    rug,
    lamp,
    metal,
    glass,
    windowPane,
    bakeLight: (obstacles: Parameters<typeof indirect.bake>[0]) => indirect.bake(obstacles, windows),
    blockwork,
    windows,
    bays,
    shelf,
    ceiling,
    screen,
    shadow,
    sign,
    art,
    update,
    dispose() {
      for (const t of textures) t.dispose()
      for (const m of materials) m.dispose()
    },
  }
}
