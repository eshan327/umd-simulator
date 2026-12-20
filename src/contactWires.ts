import * as T from 'three'
import type { Point } from './archMesh'

// A 38 mm cable can be much narrower than a screen pixel. A cylinder then
// drops entire runs of pixels, even before the walking camera moves. Draw
// a camera-facing strip with a one-pixel margin and integrate the width
// of the physical conductor over each pixel. Poles remain solid geometry.
export function contactWires(color: number) {
  const pos: number[] = [],
    axis: number[] = [],
    widths: number[] = [],
    index: number[] = []
  function line(a: Point, b: Point, radius: number) {
    const n = pos.length / 3
    for (const p of [a, b])
      for (const side of [-1, 1]) {
        pos.push(...p)
        axis.push(b[0] - a[0], b[1] - a[1], b[2] - a[2])
        widths.push(side, radius)
      }
    index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
  }
  function mesh() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geometry.setAttribute('wireAxis', new T.Float32BufferAttribute(axis, 3))
    geometry.setAttribute('wireWidth', new T.Float32BufferAttribute(widths, 2))
    geometry.setIndex(index)
    const height = { value: 1 }
    const material = new T.MeshBasicMaterial({
      color,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    })
    material.forceSinglePass = true
    material.onBeforeCompile = (shader) => {
      shader.uniforms.wireHeight = height
      shader.vertexShader =
        `attribute vec3 wireAxis;
        attribute vec2 wireWidth;
        uniform float wireHeight;
        varying vec2 vWire;
      ` +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        vec3 along = mat3(modelViewMatrix) * wireAxis;
        vec2 projected = along.xy * (-mvPosition.z) + mvPosition.xy * along.z;
        vec2 normalXY = vec2(-projected.y,projected.x) / max(length(projected),1.e-6);
        float pixel = 2. * abs(mvPosition.z) / (wireHeight * projectionMatrix[1][1]);
        vWire = vec2(wireWidth.x * (wireWidth.y + pixel),wireWidth.y);
        mvPosition.xy += normalXY * vWire.x;
        gl_Position = projectionMatrix * mvPosition;
      `,
        )
      shader.fragmentShader =
        'varying vec2 vWire;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float halfPixel = max(1.e-6, .5*fwidth(vWire.x));
        float covered = min(vWire.x+halfPixel,vWire.y) - max(vWire.x-halfPixel,-vWire.y);
        diffuseColor.a *= clamp(covered / (2.*halfPixel),0.,1.);
      `,
        )
    }
    const wires = new T.Mesh(geometry, material)
    wires.name = 'Campus Drive · contact wire'
    const viewport = new T.Vector4()
    wires.onBeforeRender = (renderer) => {
      height.value = Math.max(1, renderer.getCurrentViewport(viewport).w)
    }
    return wires
  }
  return { line, mesh }
}
