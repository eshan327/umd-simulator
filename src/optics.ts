import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'

// Reconstruct view positions directly from the current depth. Because every
// aperture uses the same lens and metric scale, a single pass shades all rooms.
export function optics(renderer: T.WebGLRenderer) {
  const supported = renderer.extensions.has('EXT_color_buffer_float')
  const depth = new T.DepthTexture(1, 1, T.UnsignedInt248Type)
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
  const material = new T.ShaderMaterial({
    uniforms: {
      photo: { value: frame.texture },
      depthMap: { value: depth },
      lens: { value: lens },
      px: { value: px },
      contact: { value: 1 },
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
      rgb+=.29*(1.-edge)*clamp(detail,-.062,.062);
      rgb=mix(rgb,along,edge*.28);
      if(contact>0. && p.z> -50.){
        float occlusion=shade(p,n);
        rgb*=mix(vec3(mix(1.,occlusion,contact)),vec3(1.),vec3(.036,.018,0.));
      }
      gl_FragColor=vec4(max(rgb,vec3(0.)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    depthTest: false,
    depthWrite: false,
  })
  const screen = new FullScreenQuad(material)
  // Switching between a linear target and the canvas invalidates the
  // output color-space and tone-mapping variants of every scene material.
  // Fade the costly sampling in this one pass instead. A zero weight
  // skips all neighbour depth taps without a shader compile at a busy door.
  function begin(camera: T.PerspectiveCamera, enabled: boolean, dt: number) {
    if (!supported) return
    const amount = material.uniforms.contact
    amount.value = T.MathUtils.clamp(amount.value + (enabled ? dt : -dt) * 3.5, 0, 1)
    renderer.getDrawingBufferSize(size)
    frame.setSize(size.x, size.y)
    px.set(1 / size.x, 1 / size.y)
    const f = camera.far / (camera.far - camera.near),
      m = camera.projectionMatrix.elements
    lens.set(camera.near * f, f, 1 / m[0], 1 / m[5])
    renderer.setRenderTarget(frame)
  }
  function finish() {
    if (!supported) return
    renderer.setRenderTarget(null)
    screen.render(renderer)
  }
  return { begin, finish, supported }
}
