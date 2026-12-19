import * as T from 'three'

// Original typesetting, printed into a shared transparent atlas. The stamp
// coordinates are in the undeformed garment, so the design bends with it.
let print: T.Texture | undefined
function campusPrint() {
  if (print) return print
  const page = document.createElement('canvas')
  page.width = 1024
  page.height = 1024
  const ctx = page.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  function arch(label: string, size: number, base: number, sag: number) {
    ctx.font = '900 ' + size + 'px Georgia,serif'
    for (let i = 0; i < label.length; i++) {
      const t = (i - (label.length - 1) / 2) / label.length
      ctx.save()
      ctx.translate(512 + t * 935, base + sag * t * t * 4)
      ctx.rotate(Math.atan((t * 8 * sag) / 935))
      ctx.fillText(label[i], 0, 0, 112)
      ctx.restore()
    }
  }
  arch('MARYLAND', 146, 122, 87)
  ctx.font = 'bold 56px Arial,sans-serif'
  ctx.fillText('COLLEGE   PARK', 512, 262)
  ctx.fillRect(193, 257, 79, 6)
  ctx.fillRect(752, 257, 79, 6)
  ctx.font = '900 italic 136px Arial,sans-serif'
  ctx.fillText('MARYLAND', 512, 480, 851)
  ctx.lineWidth = 10
  ctx.beginPath()
  ctx.moveTo(85, 576)
  ctx.lineTo(926, 553)
  ctx.lineTo(287, 585)
  ctx.closePath()
  ctx.fill()
  ctx.font = '900 230px Georgia,serif'
  ctx.fillText('1856', 512, 804)
  ctx.font = 'bold 67px Arial,sans-serif'
  ctx.fillText('C O L L E G E   P A R K', 512, 950)
  print = new T.CanvasTexture(page)
  print.anisotropy = 4
  return print
}

// Both meshes carry an explicit material region per connected component.
// Use the same bind-space shape and colouring in the close and crowd paths.
// The per-person data is supplied either as uniforms or instanced attributes.
type Portrait = {
  clothing: T.Vector4
  complexion: T.Color
  fibers: T.Vector4
  expression: T.Vector4
}

function vector(hex: number, w: number) {
  const c = new T.Color(hex)
  return new T.Vector4(c.r, c.g, c.b, w)
}
export function portrait(tint: number, skin: number, hair: number, id: number) {
  return {
    clothing: vector(tint, 0),
    complexion: new T.Color(skin),
    fibers: vector(hair, id + 1),
    expression: new T.Vector4(0, 0, 0, 0),
  }
}

export function personalMaterial(
  s: T.WebGLProgramParametersWithUniforms,
  jacket: boolean,
  person?: Portrait,
) {
  s.uniforms.campusInk = { value: campusPrint() }
  if (person) for (const [name, value] of Object.entries(person)) s.uniforms[name] = { value }
  const fields = person ? 'uniform' : 'attribute'
  const vary = `varying vec4 vArea;
    varying vec4 vPigment;
    varying vec2 vTrait;`
  s.vertexShader =
    `
    attribute float _surface;
    ${fields} vec4 clothing;
    ${fields} vec3 complexion;
    ${fields} vec4 fibers;
    ${person ? 'uniform vec4 expression;' : 'const vec4 expression=vec4(0.);'}
    ${vary}
  ` +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
    vec3 shaped=position;
    float id=fibers.w;
    float variation=fract(id*.75487766);
    float cut=fract(id*.41421356);
    float breadth=fract(id*.381966);
    float region=_surface;
    vec3 dye=clothing.rgb;
    vec3 spot=position;
    if(region==1.){
      spot.z+=${jacket ? '-.066' : '.061'};
      // In the rest pose the sleeve axis runs diagonally from the neck
      // seam to the cuff. Reshape the radius around that axis rather than
      // painting bands onto an unchanging shoulder.
      float ax=abs(spot.x);
      float arm=smoothstep(.185,.256,ax)*smoothstep(.53,.758,ax+spot.y);
      float reach=(ax-spot.y+.45)*.707;
      float side=spot.z-(.006+.19*max(0.,ax-.32));
      float seam=(ax+spot.y-.838)*.5;
      vec3 radial=vec3(seam*sign(spot.x),seam,side);
      float cap=1.-smoothstep(.07,.22,reach);
      float hem=smoothstep(.535,.60,reach);
      float fold=sin(reach*82.+side*29.+variation*6.)*.054+sin(reach*167.-seam*42.)*.043;
      float shortSleeve=1.-smoothstep(.228,.242,reach);
      float layer=cut<.26?.19*shortSleeve:cut>.7?.086:0.;
      float lower=smoothstep(.235,.37,reach);
      shaped+=arm*radial*mix(.044+fold*.66+layer-.23*cap-.22*lower,-.128,hem);
      float trunk=1.-arm;
      float waist=trunk*(1.-smoothstep(.22,.62,spot.y));
      float loose=.022+.106*cut;
      float crease=.023*sin(spot.y*91.+spot.x*19.+spot.z*9.)+.015*cos(spot.y*138.+spot.x*27.);
      shaped.x*=1.+waist*(loose+crease);
      shaped.z+=spot.z*waist*(loose+.055+crease);
      // Fold down the rear of selected hoods, or raise a fleece collar.
      float collar=smoothstep(.549,.745,spot.y)*trunk;
      shaped.y+=collar*(breadth-.18)*.048;
      shaped.z-=collar*min(0.,spot.z)*smoothstep(.54,.93,cut)*.37;
      spot.z=mix(spot.z,side,arm);
    }else if(region==2.){
      float denim=fract(id*.220757);
      dye=denim<.24 ? vec3(.46,.4,.385) : denim<.53 ? vec3(.57,.68,.8) : denim<.76 ? vec3(1.38,1.12,.78) : vec3(1.37,1.65,1.94);
    }else if(region==3.||region==4.||region==5.){
      // Joint-relative metres, independent of the two sets of bind origins.
      const float size=${jacket ? '.8512' : '.8938'};
      vec3 h=position*size+${jacket ? 'vec3(0.,-.68,-.0598)' : 'vec3(0.,-.7098,.0467)'};
      spot=h;
      dye=region==3.?complexion:region==4.?fibers.rgb:vec3(1.);
      if(region==4.){
        // Tuck the stock tail away beneath the custom cut or ponytail.
        float tail=max(0.,-.009-h.y);
        shaped.y+=tail*1.145;
        // The jacket base rig has a tied plume falling behind the nape.
        // Recess its entire length, including the knot at ear height.
        float back=mix(-.041,-.095,smoothstep(-.018,.037,h.y));
        float tuck=1.-smoothstep(.056,.105,h.y);
        shaped.z+=tuck*max(0.,back-h.z)*1.133;
      }else{
        float center=1.-smoothstep(.017,.044,abs(h.x));
        float front=smoothstep(.048,.091,h.z);
        float lower=1.-smoothstep(-.059,.012,h.y);
        float lip=1.-smoothstep(.006,.024,abs(h.y+.024));
        // Keep the cut base of the neck inside the moving collar.
        // Jaw and trapezius overlap in height in both meshes. Only
        // narrow the flared base, retaining the chin and throat profile.
        float shoulder=smoothstep(.051,.121,abs(h.x));
        float neck=1.-smoothstep(-.116,-.057,h.y);
        shaped.x*=1.-neck*(.276+.238*shoulder);
        shaped.z-=h.z*.29*neck;
        shaped.y-=neck*(.051+.041*shoulder);
        float nape=(1.-smoothstep(-.069,.013,h.y))*(1.-smoothstep(.003,.055,h.z));
        shaped.x*=1.-nape*${jacket ? '.119' : '.219'};
        shaped.z-=(h.z+.013)*nape*.132;
        float chin=front*(1.-smoothstep(-.073,-.038,h.y));
        shaped.z-=chin*(.006+.004*variation);
        shaped.y+=chin*.006*smoothstep(.005,.042,abs(h.x));
        // Soften the projecting nose and taper the jaw. Raise the mouth
        // corners a little during a greeting rather than rotating the head.
        shaped.z-=center*max(0.,h.z-.096)*(.27+.21*cut);
        float cheek=smoothstep(.026,.051,abs(h.x))*(1.-smoothstep(.01,.045,abs(h.y+.003)));
        shaped.z+=front*cheek*(.003+.003*breadth);
        shaped.x*=1.-.052*lower*front;
        shaped.y+=lower*front*(.008+.008*variation);
        shaped.x+=front*h.x*(lower*(breadth-.41)*.41+lip*center*.24);
        float brow=1.-smoothstep(.005,.019,abs(h.y-.069));
        shaped.y+=front*brow*(expression.y*.003+.006*(variation-.54));
        if(region==5.)spot.xy-=expression.zw;
        shaped.y+=front*lip*center*smoothstep(.005,.017,abs(h.x))*(.002+.002*cut+.0045*expression.y);
        shaped.y+=front*lip*center*(h.y+.024)*.17*expression.y;
        // Close upper and lower lids together, withdrawing the eyeball.
        float socket=(1.-smoothstep(.012,.024,abs(abs(h.x)-.031)))*(1.-smoothstep(.007,.021,abs(h.y-.047)))*front;
        float blink=expression.x;
        // Both eyes close about their own lid seam, a little below
        // the iris centre. Keep a sliver of the iris under the top lid.
        const float eyeHeight=${jacket ? '.0457' : '.0483'};
        shaped.y-=(h.y-eyeHeight)*socket*mix(.155+.117*variation,.86,blink);
        shaped.y+=socket*(abs(h.x)-.031)*(.061+.079*breadth);
        shaped.y-=socket*front*.0013*expression.y;
        if(region==5.)shaped.z-=.007*blink;
        shaped.x+=h.x*socket*(breadth-.5)*.062;
      }
    }else if(region==6.)dye=cut>.52?vec3(.96,.94,.9):vec3(.23,.245,.257);
    else dye=complexion;
    vArea=vec4(spot,region);
    vPigment=vec4(dye,variation);
    vTrait=vec2(cut,breadth);
    vec3 transformed=${person ? 'shaped' : '(pose*vec4(shaped,1.)).xyz'};
  `,
    )
  s.vertexShader = s.vertexShader.replace(
    '#include <skinning_vertex>',
    `
    #include <skinning_vertex>
    if(region==1.){
      float armTop=smoothstep(.109,.26,abs(position.x))*(1.-smoothstep(.26,.427,abs(position.x)));
      transformed.y-=armTop*smoothstep(.436,.676,position.y)*.025;
      transformed.x*=1.-armTop*.064;
    }
  `,
  )
  s.fragmentShader =
    'uniform sampler2D campusInk;\n' +
    vary +
    '\n' +
    s.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
    float nap=0.;
    vec3 p=vArea.xyz;
    float kind=vArea.w;
    float cut=vTrait.x;
    float seed=vPigment.w;
    vec3 albedo=diffuseColor.rgb;
    vec3 dye=vPigment.rgb;
    float luma=dot(albedo,vec3(.26,.65,.09));
    float fine=1.-smoothstep(.0008,.003,length(fwidth(p)));
    if(kind<1.5){
      // Preserve stitched seams, zip tape, hood cords and fabric shadows
      // from the original material map independent of the garment hue.
      float fabric=${jacket ? '(.11+1.48*sqrt(luma))' : '(.061+1.19*sqrt(luma))'};
      float edge=clamp(fwidth(p.y)*1.6,.0007,.035);
      float x=abs(p.x);
      float sleeve=smoothstep(.183,.255,x)*smoothstep(.53,.748,x+p.y);
      float reach=(x-p.y+.45)*.707;
      vec3 trim=mix(vec3(.67,.63,.53),vec3(.027,.028,.032),step(.35,dot(dye,vec3(.23,.65,.12))));
      if(cut<.26){
        float under=smoothstep(.224-edge,.224+edge,reach)*sleeve;
        dye=mix(dye,trim,under*.88);
        fabric*=1.-.34*(1.-smoothstep(.002,.011+edge,abs(reach-.224)))*sleeve;
      }else if(seed>.265&&seed<.4){
        float yoke=smoothstep(.495-edge,.495+edge,p.y+.21*abs(p.x));
        dye=mix(dye,vec3(.058,.067,.08),max(yoke,sleeve)*.81);
      }else if(seed>.4&&seed<.54){
        float tape=1.-smoothstep(.011-edge,.011+edge,abs(abs(reach-.225)-.021));
        dye=mix(dye,trim,tape*.82*sleeve);
      }
      float hem=max(1.-smoothstep(.023,.034+edge,p.y),sleeve*smoothstep(.531,.542+edge,reach));
      float rib=sin(p.x*1160.+p.z*768.);
      float weave=sin(1440.*p.y)*cos(1217.*p.x+1080.*p.z);
      float knuckle=sin(36.*p.y+seed*47.+p.x*18.);
      float folds=mix(p.y+.29*p.x*sin(15.*p.y+cut)+.013*knuckle,reach+.58*p.z+.011*knuckle,sleeve);
      float seams=1.-smoothstep(.002,.006+edge,abs(x-(.177-.13*(p.y-.479))));
      float pressure=mix(.3+.49*(1.-smoothstep(.18,.415,p.y)),.39+.61*exp(-90.*(reach-.38)*(reach-.38)),sleeve);
      float wrinkle=(.68*sin(72.*folds+seed*2.)+.32*sin(147.*folds-26.*p.z))*pressure;
      float gather=(1.-smoothstep(.0025,.018,length(fwidth(p))))*(1.-hem);
      nap=.0012*wrinkle*gather-.0005*seams+.000108*fine*(weave+.62*hem*rib);
      fabric*=1.+fine*(.046*weave+.077*hem*rib)-.16*hem-.13*seams+.095*wrinkle*gather;
      if(seed>.86){
        // An unzipped overlayer with a lighter inner shirt, turned placket
        // and dark edging. Set the seam back from the pocket.
        float openEdge=x-(.056+.061*smoothstep(.27,.67,p.y));
        float shirt=(1.-smoothstep(-edge,edge,openEdge))*smoothstep(.018,.072,p.z);
        dye=mix(dye,mix(vec3(.71,.67,.56),vec3(.125,.147,.161),step(.41,cut)),shirt);
        float placket=1.-smoothstep(.002,.005+edge,abs(openEdge));
        nap+=.0032*placket*step(.0,p.z);
        fabric*=1.-.56*placket*step(.0,p.z);
      }else if(seed>.715){
        float zip=1.-smoothstep(.005,.009+edge,x);
        float pip=1.-smoothstep(.001,.003+edge,abs(x-.007));
        dye=mix(dye,vec3(.014),zip*step(.0,p.z));
        fabric+=pip*step(.0,p.z)*.24;
      }else if(seed<.265 || (seed>.555&&seed<.696)){
        bool back=p.z<0.;
        float tile=seed<.124?0.:seed<.265?1.:2.;
        float smallPrint=step(.27,seed);
        vec2 inkUV=vec2(p.x*(back?-1.:1.)-smallPrint*.086,p.y-(back?.255:.464));
        inkUV/=mix(vec2(.296,.139),vec2(.114,.058),smallPrint);
        float coverage=1.-smoothstep(.467,.5,max(abs(inkUV.x),abs(inkUV.y)));
        vec2 atlas=vec2(clamp(inkUV.x+.5,0.,1.),(clamp(inkUV.y,-.48,.48)+2.5-tile)/3.);
        float ink=texture2D(campusInk,atlas).a*coverage*(back?(cut>.745?1.:0.):1.);
        dye=mix(dye,trim,ink);
      }
      diffuseColor.rgb=dye*fabric;
    }else if(kind<2.5){
      diffuseColor.rgb=mix(albedo,vec3(luma),.47)*dye;
    }else if(kind<3.5||kind>6.5){
      float chin=p.y-.023*smoothstep(.019,.06,abs(p.x));
      float jaw=kind<3.5 ? (1.-smoothstep(-.046,-.019,chin))*smoothstep(.004,.067,p.z) : 0.;
      float grain=fract(52.982*fract(dot(floor(p.xy*1477.+p.z*529.),vec2(.06711,.005837))));
      // Compress the baked contrast under the lower lip and over
      // cheekbones before the directional lighting is applied.
      vec3 complexionMix=mix(dye,sqrt(dye),.158);
      diffuseColor.rgb=(albedo*.929+vec3(.036,.023,.018))*complexionMix*vec3(.932,.975,1.015);
      if(kind<3.5){
        vec2 cheek=vec2((abs(p.x)-.044)/.02,p.y/.019);
        float flush=exp(-.9*dot(cheek,cheek));
        diffuseColor.rgb*=1.+flush*smoothstep(.053,.081,p.z)*vec3(.081,-.016,-.026);
      }
      diffuseColor.rgb*=1.+fine*(grain-.5)*.097;
      ${jacket ? '' : 'if(seed<.36)diffuseColor.rgb*=1.-jaw*(.079+.158*cut+.197*fine*grain);'}
    }else if(kind<4.5){
      float thread=sin(1711.*p.x+1710.*p.z+33.*sin(45.*p.y));
      diffuseColor.rgb=(dye+vec3(.009,.007,.006))*(.477+2.3*sqrt(luma))*(1.+.107*fine*thread);
    }else if(kind<5.5){
      vec2 pupil=vec2(abs(p.x)-${jacket ? '.03013' : '.03195'},p.y-${jacket ? '.04662' : '.04902'});
      pupil.y*=.878;
      float r=length(pupil);
      vec3 iris=seed<.72?vec3(.103,.051,.022):seed<.89?vec3(.055,.105,.090):vec3(.077,.12,.156);
      iris*=.66+.45*smoothstep(.001,.005,r);
      iris=mix(vec3(.007,.005,.004),iris,smoothstep(.0021,.0031,r));
      iris*=1.-.68*smoothstep(.0046,.0058,r);
      vec3 sclera=vec3(.332,.312,.291)*(1.-.38*smoothstep(.006,.012,r));
      diffuseColor.rgb=mix(iris,sclera,smoothstep(.0051,.0061,r));
      diffuseColor.rgb+=vec3(.83,.88,.91)*(1.-smoothstep(.0003,.0012,length(pupil-vec2(sign(p.x)*.0016,.0017))))*fine;
    }else diffuseColor.rgb*=dye;
    `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
      vec3 smoothNormal=normal;
      #include <normal_fragment_maps>
      if(abs(vArea.w-3.)<.5)normal=normalize(mix(normal,smoothNormal,.315));
      ${
        person
          ? `
       vec3 tx=dFdx(-vViewPosition),ty=dFdy(-vViewPosition);
       vec3 gx=cross(ty,normal), gy=cross(normal,tx);
       float det=dot(tx,gx);
       vec3 grad=sign(det)*(dFdx(nap)*gx+dFdy(nap)*gy);
       normal=normalize(normal-grad/max(1.e-8,abs(det)));
      `
          : ''
      }
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      float eye=step(4.5,vArea.w)*(1.-step(5.5,vArea.w));
      roughnessFactor=mix(max(roughnessFactor,vArea.w<2.5?.82:.65),.37,eye);
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      // A little diffuse fill in the eye sockets and under the cheekbone.
      if(abs(vArea.w-3.)<.5||abs(vArea.w-5.)<.5)outgoingLight+=diffuseColor.rgb*vec3(.063,.045,.04);
      #include <opaque_fragment>
    `,
      )
}
