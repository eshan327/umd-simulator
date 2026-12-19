import * as T from 'three'
import type { projection } from './lecture'
import { Masonry, pattern } from './archMesh'
import { weather } from './conditions'
import type { Wing } from './interiorProgram'

export function interiorMaterials(
  b: Masonry,
  theme: Wing,
  W: number,
  D: number,
  h: number,
  index: number,
  aisle: number,
  cross: number,
  terrace: boolean,
) {
  const textures: T.Texture[] = [],
    materials: T.Material[] = []
  function keep<M extends T.Material>(m: M) {
    materials.push(m)
    return m
  }
  const day = { value: weather.day }
  const make = (draw?: Parameters<typeof pattern>[2], size = 256, rough = 0.83) => {
    const map = draw ? pattern(size, size, draw) : null
    if (map) textures.push(map)
    const m = keep(new T.MeshStandardMaterial({ map, vertexColors: true, roughness: rough }))
    // Baked edge falloff, successive pools of ceiling light and directional shafts
    // from the outer windows keep lighting local without a light per fixture.
    m.onBeforeCompile = (s) => {
      s.uniforms.roomDay = day
      s.uniforms.hallWidth = { value: new T.Vector2(aisle, cross) }
      s.uniforms.roomDimensions = { value: new T.Vector3(W, h, D) }
      s.vertexShader =
        'varying vec3 roomPoint;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n roomPoint=position;',
        )
      s.fragmentShader =
        'varying vec3 roomPoint; uniform float roomDay; uniform vec3 roomDimensions; uniform vec2 hallWidth;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      vec3 p=roomPoint;
      vec3 border=roomDimensions-abs(p);
      float wall=min(border.x,border.z);
      vec2 axis=abs(fract(p.xz/4.+.5)-.5);
      float overhead=pow(1.-min(1.,length(axis)*1.32),2.);
      float ceiling=smoothstep(.28,1.3,border.y);
      float edges=1.-smoothstep(0.,.51,abs(wall));
      float ao=.66+.34*smoothstep(0.,.46,abs(p.y));
      vec2 corridor=abs(p.xz)-hallWidth;
      float wallBase=min(abs(corridor.x)+max(-corridor.y,0.),abs(corridor.y)+max(-corridor.x,0.));
      ao*=1.-.28*(1.-smoothstep(0.,.54,wallBase))*(1.-smoothstep(0.,.33,p.y));
      ao*=1.-.18*(1.-smoothstep(0.,.52,border.y))*(1.-smoothstep(.14,.43,wallBase));
      ao*=1.-.21*edges;
      vec2 projected=vec2(p.x+.39*(border.z+p.y),border.z+.78*p.y);
      float mullion=abs(fract(projected.x/3.55)-.5);
      float panes=(1.-smoothstep(.32,.42,mullion))*smoothstep(.72,1.29,projected.y)*(1.-smoothstep(3.3,4.6,projected.y));
      float light=roomDay*(1.-smoothstep(.5,8.,wall));
      outgoingLight*=ao*(.87+.36*overhead+.10*ceiling+.21*light);
      outgoingLight+=diffuseColor.rgb*light*(vec3(.23,.27,.32)+panes*vec3(.79,.53,.24));
      #include <opaque_fragment>
     `,
        )
    }
    return m
  }
  const plain = make()
  const wood = make(
    (ctx, r) => {
      ctx.fillStyle = '#f3e5cf'
      ctx.fillRect(0, 0, 256, 256)
      for (let k = 0; k < 520; k++) {
        ctx.strokeStyle = r() > 0.42 ? '#54260212' : '#ffffee2e'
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
    (ctx, r) => {
      ctx.fillStyle = '#f0eae1'
      ctx.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 23000; i++) {
        ctx.fillStyle = r() > 0.55 ? '#58535021' : '#ffffff70'
        const w = 0.28 + r() * 2.8
        ctx.fillRect(r() * 512, r() * 512, w, w * 0.79)
      }
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#685d5145'
        ctx.fillRect(128 * i, 0, 1.2, 512)
        ctx.fillRect(0, 128 * i, 512, 1.2)
        ctx.fillStyle = '#fff7ed91'
        ctx.fillRect(128 * i + 1, 0, 1, 512)
        ctx.fillRect(0, 128 * i + 1, 512, 1)
      }
    },
    512,
    0.4,
  )
  const rug = make((ctx, r) => {
    ctx.fillStyle = '#d2d2d2'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 11000; i++) {
      ctx.fillStyle = r() > 0.5 ? '#11111122' : '#ffffff6d'
      const x = r() * 256,
        y = r() * 256
      if (x > 128 === y > 128) ctx.fillRect(x, y, 6 * r(), 0.94)
      else ctx.fillRect(x, y, 0.94, 6 * r())
    }
  })
  const metal = keep(
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.25 }),
  )
  const lamp = keep(new T.MeshBasicMaterial({ color: 0xffebc1, vertexColors: true, toneMapped: false }))
  const glass = keep(
    new T.MeshBasicMaterial({
      color: 0xa9c6ce,
      transparent: true,
      opacity: 0.13,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  const shelf = make((ctx, r) => {
    ctx.fillStyle = '#281710'
    ctx.fillRect(0, 0, 512, 512)
    for (let row = 1; row <= 4; row++) {
      for (let x = 0; x < 512;) {
        const w = 7 + r() * 14,
          y = row * 128 - 13,
          spine = 72 + r() * 42
        ctx.fillStyle = [
          '#763b39',
          '#294358',
          '#8b7755',
          '#546242',
          '#cabd9a',
          '#685449',
          '#294f56',
          '#a35031',
        ][Math.floor(r() * 8)]
        ctx.fillRect(x, y - spine, w - 1, spine)
        ctx.fillStyle = '#ffffff21'
        ctx.fillRect(x + 1, y - spine, 2, spine)
        ctx.fillStyle = '#e4c780'
        ctx.fillRect(x + 2, y - spine + 8, w - 4, 1)
        ctx.fillRect(x + 2, y - spine + 14, w - 4, 3)
        ctx.fillStyle = '#dfdbca'
        ctx.fillRect(x + 1, y - 18, w - 2, 12)
        ctx.fillStyle = '#453e3b'
        ctx.fillRect(x + 2, y - 14, w - 4, 1)
        x += w
      }
      ctx.fillStyle = '#7f6952'
      ctx.fillRect(0, row * 128 - 12, 512, 8)
    }
  }, 512)
  const contact = pattern(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32)
    g.addColorStop(0, '#150f0beb')
    g.addColorStop(0.48, '#150b06ac')
    g.addColorStop(1, '#150b0600')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  })
  textures.push(contact)
  const shade = keep(
    new T.MeshBasicMaterial({ map: contact, transparent: true, opacity: 0.57, depthWrite: false }),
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
  const prints = pattern(1024, 1024, (g, r) => {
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
        for (let j = 0; j < 54; j++)
          mark('#51593f', r() * 264, 138 + r() * 78, 7 + r() * 35, 25 + r() * 32)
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
  textures.push(prints)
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
  const signs = pattern(2048, 2048, () => {})
  textures.push(signs)
  const lettering = keep(new T.MeshBasicMaterial({ map: signs }))
  const ctx = signs.image.getContext('2d')!
  const atlas = new Map<string, number>()
  function sign(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    t: number,
    angle = 0,
    dark = true,
  ) {
    const key = String(dark) + text
    let id = atlas.get(key)
    if (id === undefined) {
      id = atlas.size
      if (id >= 96) return
      atlas.set(key, id)
      ctx.save()
      ctx.translate((id % 4) * 512, Math.floor(id / 4) * 84)
      ctx.fillStyle = dark ? '#20323b' : '#eee5ce'
      ctx.fillRect(0, 0, 512, 84)
      ctx.fillStyle = dark ? '#e2aa48' : '#963f37'
      ctx.fillRect(11, 9, 5, 66)
      ctx.font = theme.modern ? '600 43px "Helvetica Neue",Arial,sans-serif' : 'bold 41px Georgia,serif'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.fillStyle = dark ? '#fff9ea' : '#392619'
      ctx.fillText(text, 262, 44, 466)
      ctx.restore()
    }
    const u = ((id % 4) * 512 + 2) / 2048,
      v = 1 - (Math.floor(id / 4) * 84 + 2) / 2048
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
        [u, v - 0.039],
        [u + 0.248, v - 0.039],
        [u + 0.248, v],
        [u, v],
      ],
    )
  }
  // Painted tree line and brick pavilions on four planes behind the window lattice.
  // Planes stand well outside the floor plate for parallax while walking past.
  const panorama = pattern(2048, 512, (ctx, r) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 512)
    sky.addColorStop(0, '#77b6e0')
    sky.addColorStop(0.51, '#dce9ef')
    sky.addColorStop(0.52, '#99a94e')
    sky.addColorStop(1, '#688034')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 2048, 512)
    for (let i = 0; i < 230; i++) {
      ctx.fillStyle = '#fffef22e'
      ctx.beginPath()
      ctx.ellipse(r() * 2048, r() * 155, 6 + r() * 70, 3 + r() * 15, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    for (let i = 0; i < 5; i++) {
      const x = i * 410 + 21,
        y = 161 + Math.round(r() * 38)
      ctx.fillStyle = '#944d36'
      ctx.fillRect(x, y, 344, 274 - y)
      ctx.fillStyle = '#453f39'
      ctx.beginPath()
      ctx.moveTo(x - 4, y)
      ctx.lineTo(x + 34, y - 23)
      ctx.lineTo(x + 315, y - 23)
      ctx.lineTo(x + 347, y)
      ctx.fill()
      ctx.fillStyle = '#ffeacf'
      ctx.fillRect(x, y, 344, 5)
      for (let j = 0; j < 14; j++)
        for (let k = 0; k < 3; k++) {
          ctx.fillStyle = '#efe7d6'
          ctx.fillRect(x + 9 + j * 24, y + 12 + k * 25, 12, 17)
          ctx.fillStyle = '#4a6375'
          ctx.fillRect(x + 11 + j * 24, y + 14 + k * 25, 8, 13)
        }
    }
    for (let i = 0; i < 54; i++) {
      const x = r() * 2048,
        y = 295 + r() * 79,
        w = 18 + r() * 39
      ctx.fillStyle = '#51402e'
      ctx.fillRect(x - 4, y - w * 1.68, 8, w * 1.68)
      for (let j = 0; j < 184; j++) {
        const a = r() * Math.PI * 2,
          t = Math.sqrt(r()) * w
        const base = r() > 0.91 ? '#ae6526' : r() > 0.55 ? '#777e31' : '#3c5e24'
        ctx.fillStyle = t * Math.sin(a) > 4 ? '#334024d6' : base
        ctx.beginPath()
        ctx.arc(x + t * Math.cos(a), y - w * 1.86 + t * Math.sin(a), 2 + w * r() * 0.19, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.fillStyle = '#c3b69b'
    ctx.fillRect(0, 423, 2048, 33)
  })
  textures.push(panorama)
  const view = keep(new T.MeshBasicMaterial({ map: panorama, side: T.DoubleSide, fog: false }))
  const mid = 2 - index * 1.92
  for (const k of [-1, 1]) {
    const y0 = mid - 11,
      y1 = mid + 12,
      dx = W + 16,
      dz = D + 16
    if (!(terrace && k === 1))
      b.face(
        view,
        0xffffff,
        [
          [-dx, y0, k * dz],
          [dx, y0, k * dz],
          [dx, y1, k * dz],
          [-dx, y1, k * dz],
        ],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      )
    b.face(
      view,
      0xffffff,
      [
        [k * dx, y0, -dz],
        [k * dx, y0, dz],
        [k * dx, y1, dz],
        [k * dx, y1, -dz],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    )
  }
  const projectors: Array<() => void> = []
  function screen(projector: ReturnType<typeof projection>) {
    textures.push(projector.map)
    projectors.push(projector.update)
    return keep(projector.material)
  }
  function update() {
    for (const project of projectors) project()
    day.value = weather.day
    const a = weather.day
    view.color.setRGB(0.038 + 1.37 * a, 0.064 + 1.48 * a, 0.145 + 1.55 * a)
    lettering.color.setScalar(0.52 + 0.43 * a)
    glass.opacity = 0.108 + 0.12 * weather.night
  }
  return {
    plain,
    wood,
    tile,
    rug,
    lamp,
    metal,
    glass,
    shelf,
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
