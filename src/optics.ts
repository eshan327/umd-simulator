import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'

// Three normally switches a camera on its first draw. Set the convention
// before culling and before cropping any doorway or reflection projection.
export class CampusCamera extends T.PerspectiveCamera {
  private reverse: boolean
  constructor(reverse = false) {
    super(52, 1, 0.035, 1050)
    this.reverse = reverse
    this.updateProjectionMatrix()
  }
  override get reversedDepth() {
    return this.reverse
  }
}

// Reflect the eye and its local up axis across a horizontal pool. Replace
// the near clip plane with the water surface. The opposite corner stays on
// the far plane, which is at zero in reverse depth and one in regular GL.
export function poolCamera(reverse: boolean) {
  const reflected = new CampusCamera(reverse)
  const plane = new T.Plane()
  const clip = new T.Vector4(),
    corner = new T.Vector4()
  return (view: T.PerspectiveCamera, height: number, texture: T.Matrix4) => {
    reflected.copy(view, false)
    reflected.position.y = 2 * height - view.position.y
    const q = view.quaternion
    reflected.quaternion.set(-q.x, q.y, -q.z, q.w)
    reflected.updateMatrixWorld()
    const projection = reflected.projectionMatrix
    plane.setComponents(0, 1, 0, -height).applyMatrix4(reflected.matrixWorldInverse)
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    corner.set(Math.sign(clip.x), Math.sign(clip.y), reverse ? 0 : 1, 1)
    corner.applyMatrix4(view.projectionMatrixInverse)
    clip.multiplyScalar((reverse ? -1 : 2) / clip.dot(corner))
    const p = projection.elements
    p[2] = clip.x
    p[6] = clip.y
    p[10] = clip.z + (reverse ? -1 : 1)
    p[14] = clip.w
    reflected.projectionMatrixInverse.copy(projection).invert()
    texture
      .makeScale(0.5, 0.5, 1)
      .setPosition(0.5, 0.5, 0)
      .multiply(projection)
      .multiply(reflected.matrixWorldInverse)
    return reflected
  }
}

// Reconstruct view positions directly from the current depth. Because every
// aperture uses the same lens and metric scale, a single pass shades all rooms.
export function optics(renderer: T.WebGLRenderer) {
  const supported = renderer.extensions.has('EXT_color_buffer_float')
  const reverse = renderer.capabilities.reversedDepthBuffer
  const depth = new T.DepthTexture(1, 1, reverse ? T.FloatType : T.UnsignedInt248Type)
  depth.format = T.DepthStencilFormat
  const frame = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    stencilBuffer: true,
    depthTexture: depth,
    generateMipmaps: false,
  })
  const size = new T.Vector2(),
    lens = new T.Vector4(),
    px = new T.Vector2()
  // The canvas MSAA only sees a full-screen triangle after the depth pass.
  // Keep two compact display-space targets to reproject exterior detail.
  // Alpha stores logarithmic eye distance, so foreground silhouettes never
  // blindly reuse background pixels. No camera jitter or persistence indoors.
  const target = () => new T.WebGLRenderTarget(1, 1, { depthBuffer: false, generateMipmaps: false })
  let read = target(),
    write = target()
  const prior = new T.Matrix4(),
    reprojection = new T.Matrix4()
  const lastPosition = new T.Vector3(),
    lastRotation = new T.Quaternion()
  let valid = false,
    accumulating = false
  const material = new T.ShaderMaterial({
    uniforms: {
      photo: { value: frame.texture },
      depthMap: { value: depth },
      lens: { value: lens },
      px: { value: px },
      contact: { value: 1 },
      previousFrame: { value: read.texture },
      previousView: { value: reprojection },
      retention: { value: 0 },
      toneMappingExposure: { value: 1.05 },
    },
    vertexShader: `varying vec2 coord;
    void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
    varying vec2 coord;
    uniform sampler2D photo;
    uniform highp sampler2D depthMap;
    uniform vec4 lens;
    uniform vec2 px;
    uniform float contact;
    #ifndef TONE_MAPPING
      #include <tonemapping_pars_fragment>
      uniform sampler2D previousFrame;
      uniform mat4 previousView;
      uniform float retention;
    #endif
    vec3 point(vec2 p){
      float z=texture2D(depthMap,p).r;
      float d=lens.x/(lens.y-z);
      return vec3((p*2.-1.)*lens.zw,-1.)*d;
    }
    float shade(vec3 origin,vec3 normal) {
      float range=clamp(-origin.z*.043,.16,.79);
      float radius=clamp(.5*range/(-origin.z*lens.w*px.y),2.,62.);
      // A fixed spiral of paired, pixel-aligned samples avoids temporal grain.
      vec2 axis=vec2(.92388,.38268);
      float sum=0.;
      for(int i=0;i<7;i++){
        vec2 off=px*floor(axis*(1.35+radius*pow((float(i)+.5)/7.,1.64))+.5);
        for(int j=0;j<2;j++){
          vec3 v=point(coord+off)-origin;
          float l=length(v)+.00001;
          float facing=max(0.,dot(normal,v)/l-.06);
          sum+=facing*(1.-smoothstep(.09,1.,l/range));
          off=-off;
        }
        axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
      }
      return 1.-min(.57,sum*.158)*(1.-smoothstep(18.,50.,-origin.z));
    }
    float luma(vec3 c){return dot(c,vec3(.25,.6,.15));}
    void main(){
      vec3 p=point(coord);
      vec3 dx=dFdx(p),dy=dFdy(p);
      vec3 n=normalize(cross(dx,dy)+vec3(0.,0.,1.e-11));
      vec3 rgb=texture2D(photo,coord).rgb;
      // Smooth the most distinct silhouettes and preserve type and wood grain.
      vec3 a=texture2D(photo,coord+vec2(px.x,0.)).rgb;
      vec3 b=texture2D(photo,coord-vec2(px.x,0.)).rgb;
      vec3 c=texture2D(photo,coord+vec2(0.,px.y)).rgb;
      vec3 d=texture2D(photo,coord-vec2(0.,px.y)).rgb;
      float h=abs(luma(a-b)),v=abs(luma(c-d));
      float edge=smoothstep(.075,.39,max(h,v)/(luma(rgb)+.44));
      vec3 along=mix((c+d)*.5,(a+b)*.5,v/(v+h+.001));
      vec3 detail=rgb-(a+b+c+d)*.25;
      // Restore low contrast material detail without halos along hard edges.
      // A subpixel highlight or railing can have equal neighbours on
      // opposite sides. The two-sided gradient alone misses that case.
      float L=luma(rgb);
      float kink=abs(luma(detail))/(.35+L);
      float thin=smoothstep(.085,.42,kink);
      float contrast=max(thin,edge);
      rgb+=.24*(1.-contrast)*clamp(detail,-.062,.062);
      rgb=mix(rgb,along,edge*.34);
      rgb-=detail*thin*.29;
      if(contact>0. && p.z> -50.){
        float occlusion=shade(p,n);
        rgb*=mix(vec3(mix(1.,occlusion,contact)),vec3(1.),vec3(.036,.018,0.));
      }
      gl_FragColor=vec4(max(rgb,vec3(0.)),1.);
      #ifdef TONE_MAPPING
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      #else
        // Identical ACES exposure and sRGB transfer to the canvas path.
        vec3 now=sRGBTransferOETF(vec4(ACESFilmicToneMapping(gl_FragColor.rgb),1.)).rgb;
        vec4 oldPosition=previousView*vec4(p,1.);
        vec2 uv=.5+.5*oldPosition.xy/max(oldPosition.w,.001);
        vec4 old=texture2D(previousFrame,uv);
        float expected=log2(max(.0625,oldPosition.w));
        // Linear filtering at a railing can invent a depth between
        // foreground and background. Require a real sample there as well.
        ivec2 dim=textureSize(previousFrame,0);
        ivec2 tap=clamp(ivec2(clamp(uv,0.,1.)*vec2(dim)),ivec2(0),dim-1);
        float nearest=texelFetch(previousFrame,tap,0).a;
        float error=max(abs(old.a*15.-4.-expected),abs(nearest*15.-4.-expected));
        float trust=1.-smoothstep(.042,.16,error);
        vec2 travel=abs((uv-coord)/px);
        trust*=1.-smoothstep(11.,48.,max(travel.x,travel.y));
        vec2 border=min(uv,1.-uv)/px;
        trust*=step(1.,min(border.x,border.y));
        // Clip history to local contrast. Limit retention of moving water,
        // wind-blown leaves and reflections even at matching depths.
        float delta=max(max(abs(luma(a)-L),abs(luma(b)-L)),max(abs(luma(c)-L),abs(luma(d)-L)));
        float room=clamp(.018+.32*delta/(.16+L),.018,.205);
        vec3 change=old.rgb-now;
        trust*=1.-smoothstep(.23,.54,abs(luma(change)));
        gl_FragColor=vec4(now+retention*trust*clamp(change,-room,room),
                           (log2(max(.0625,-p.z))+4.)/15.);
      #endif
    }`,
    depthTest: false,
    depthWrite: false,
  })
  const screen = new FullScreenQuad(material)
  const present = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: { resolved: { value: write.texture } },
      vertexShader: material.vertexShader,
      fragmentShader: `varying vec2 coord; uniform sampler2D resolved;
      void main(){gl_FragColor=vec4(texture2D(resolved,coord).rgb,1.);}`,
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
    }),
  )
  // Switching between a linear target and the canvas invalidates the
  // output color-space and tone-mapping variants of every scene material.
  // Fade the costly sampling in this one pass instead. A zero weight
  // skips all neighbour depth taps without a shader compile at a busy door.
  function begin(camera: T.PerspectiveCamera, enabled: boolean, dt: number, exterior = 0) {
    if (!supported) return
    const amount = material.uniforms.contact
    amount.value = T.MathUtils.clamp(amount.value + (enabled ? dt : -dt) * 3.5, 0, 1)
    renderer.getDrawingBufferSize(size)
    material.uniforms.toneMappingExposure.value = renderer.toneMappingExposure
    accumulating = exterior > 0 && size.x * size.y <= 4_200_000
    if (size.x * size.y > 4_200_000 && read.width > 1) {
      // A large native resolution can otherwise retain an extra 32 MiB.
      read.setSize(1, 1)
      write.setSize(1, 1)
    }
    if (accumulating) {
      const resized = read.width !== size.x || read.height !== size.y
      if (resized) {
        read.setSize(size.x, size.y)
        write.setSize(size.x, size.y)
      }
      camera.updateMatrixWorld()
      const continuous =
        valid &&
        !resized &&
        dt > 0 &&
        dt < 0.09 &&
        lastPosition.distanceToSquared(camera.position) < 1 &&
        Math.abs(lastRotation.dot(camera.quaternion)) > 0.998
      material.uniforms.retention.value = continuous ? exterior * Math.min(0.71, Math.exp(-dt * 19)) : 0
      material.uniforms.previousFrame.value = read.texture
      reprojection.multiplyMatrices(prior, camera.matrixWorld)
      prior.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      lastPosition.copy(camera.position)
      lastRotation.copy(camera.quaternion)
    }
    valid = accumulating
    frame.setSize(size.x, size.y)
    px.set(1 / size.x, 1 / size.y)
    const f = camera.far / (camera.far - camera.near),
      m = camera.projectionMatrix.elements
    if (reverse) lens.set(-m[14], -m[10], 1 / m[0], 1 / m[5])
    else lens.set(camera.near * f, f, 1 / m[0], 1 / m[5])
    renderer.setRenderTarget(frame)
  }
  function finish() {
    if (!supported) return
    renderer.setRenderTarget(accumulating ? write : null)
    screen.render(renderer)
    if (accumulating) {
      renderer.setRenderTarget(null)
      ;(present.material as T.ShaderMaterial).uniforms.resolved.value = write.texture
      present.render(renderer)
      const old = read
      read = write
      write = old
    }
  }
  return { begin, finish, supported }
}
