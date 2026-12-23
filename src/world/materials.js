import * as T from 'three'
import {illuminate} from './light.js'

const names=['plastered_wall_04','painted_plaster_wall','painted_concrete','peeling_painted_wall',
  'concrete_wall_006','painted_metal_shutter','rusted_shutter','corrugated_iron_02',
  'rusty_corrugated_iron','clay_roof_tiles_02','concrete_pavement_02','asphalt_02']

export async function photos() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.translate(0,512)
  ctx.scale(1,-1)
  async function array(channel) {
    const stride=512*512*4, bytes=new Uint8Array(names.length*stride)
    await Promise.all(names.map(async (name,i)=>{
      const image=new Image()
      image.src=new URL('../../assets/tex/'+name+'_'+channel+'.jpg',import.meta.url)
      await image.decode()
      ctx.drawImage(image,0,0)
      const {data}=ctx.getImageData(0,0,512,512)
      // Wall photos vary from near black to moss green; keep their detail, let the paint tint decide the colour.
      if(channel==='color' && i<5) for(let c=0;c<3;c++) {
        let sum=0
        for(let k=c;k<stride;k+=4) sum+=data[k]
        const gain=[158,153,146][c]*stride/4/sum
        for(let k=c;k<stride;k+=4) data[k]*=gain
      }
      bytes.set(data,i*stride)
    }))
    const map=new T.DataArrayTexture(bytes,512,512,names.length)
    if(channel==='color') map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.generateMipmaps=true
    map.minFilter=T.LinearMipmapLinearFilter
    map.magFilter=T.LinearFilter
    map.needsUpdate=true
    return map
  }
  const [albedo,normals,arm]=await Promise.all(['color','normal','arm'].map(array))
  return {albedo,normals,arm}
}

const noise=`
  float hashStreet(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float wear(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hashStreet(i),hashStreet(i+vec2(1,0)),f.x),
               mix(hashStreet(i+vec2(0,1)),hashStreet(i+1.),f.x),f.y);
  }
`

export function surface(grid,maps,kind,options={},extra) {
  const wall=kind==='wall', road=kind==='road'
  // Request Three's derivative tangent frame. The array replaces the normal lookup.
  const normalMap=new T.DataTexture(new Uint8Array([128,128,255,255]),1,1)
  normalMap.needsUpdate=true
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,normalMap,...options})
  return illuminate(mat,grid,kind,shader=>{
    for(const [key,value] of Object.entries(maps)) shader.uniforms[key]={value}
    shader.vertexShader=(wall?'attribute float layer;\nvarying float photo;\n':'')+
      shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        ${wall?'photo=layer;':'vNormalMapUv=position.xz/4.;'}
      `)
    shader.fragmentShader=`
      ${wall?'varying float photo;':''}
      uniform highp sampler2DArray albedo;
      uniform highp sampler2DArray normals;
      uniform highp sampler2DArray arm;
      ${noise}
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 street=districtPos.xz;
      vec3 lookup=vec3(vNormalMapUv,${wall?'photo':road?'11.':'10.'});
      vec3 texelStreet=texture(albedo,lookup).rgb;
      vec3 orm=texture(arm,lookup).rgb;
      ${wall?`
        float altitude=districtPos.y;
        float base=1.-smoothstep(.05,1.8+wear(street)*.8,altitude);
        float sill=mod(4.68-altitude,3.3);
        float drip=(1.-smoothstep(.0,1.6,sill))*smoothstep(3.,5.,altitude);
        float dirt=wear(street*5.+altitude*.09)*.7+wear(street*1.4)*.3;
        diffuseColor.rgb*=texelStreet*(photo<4.5?1.58:1.16)
          *(1.-(.27+.59*dirt)*max(base,drip*.8))*(.76+.37*wear(street*.16+altitude*.18));
      `:road?`
        float roadPatch=smoothstep(.6,.64,wear(street*.23)+.11*wear(street*2.));
        diffuseColor.rgb*=texelStreet*(.84-.31*roadPatch);
      `:`
        diffuseColor.rgb*=texelStreet*(1.12+.42*wear(street*.65));
      `}
      diffuseColor.rgb*=orm.r;
    `).replace('#include <normal_fragment_maps>',`
      roughnessFactor=clamp(orm.g,.24,1.);
      metalnessFactor=orm.b;
      vec3 bump=texture(normals,lookup).xyz*2.-1.;
      bump.xy*=.72;
      normal=normalize(tbn*bump);
    `)
    extra?.(shader)
  })
}

export function glass(grid) {
  return illuminate(new T.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:.39,
    side:T.DoubleSide}),grid,'glass',shader=>{
    shader.vertexShader='varying vec2 pane;\n'+shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\n pane=uv;')
    shader.fragmentShader='varying vec2 pane;\n'+shader.fragmentShader.replace('#include <lights_physical_fragment>',`
      float fold=.65+.19*sin(pane.x*61.)+.1*sin(pane.x*114.);
      float curtain=mix(.14,fold,smoothstep(.06,.11,abs(pane.x-.46)));
      totalEmissiveRadiance+=diffuseColor.rgb*curtain*(.64+.48*pane.y);
      #include <lights_physical_fragment>
    `)
  })
}
