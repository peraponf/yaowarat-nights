import * as T from 'three'

const size=1024, step=2, half=size*step/2
export function lightGrid() {
  const pixels=new Uint8Array(size*size*4)
  const texture=new T.DataTexture(pixels,size,size)
  texture.magFilter=texture.minFilter=T.LinearFilter
  const bounds={minX:-half,minZ:-half,maxX:half,maxZ:half}
  const cell=x=>Math.floor((x+half)/step)
  function lightAt(x,z) {
    const i=4*(cell(z)*size+cell(x))
    if(Math.max(Math.abs(x),Math.abs(z))>=half) return new T.Color(0)
    return new T.Color(pixels[i]/128,pixels[i+1]/128,pixels[i+2]/128)
  }
  function bake(sources) {
    const c=new T.Color()
    for(const p of sources) {
      const lamp=p.y>7&&!p.reflection, tall=p.reflection?.low>=5
      const radius=lamp||tall?16:p.reflection?10:8
      c.set(p.color).multiplyScalar(128*(p.spill??(lamp?.66:tall?.74:p.reflection?.36:.48)))
      for(let j=cell(p.z-radius);j<=cell(p.z+radius);j++)
        for(let i=cell(p.x-radius);i<=cell(p.x+radius);i++) {
          if(i<0||j<0||i>=size||j>=size) continue
          const d=((i*step+1-half-p.x)**2+(j*step+1-half-p.z)**2)/radius**2
          if(d>=1) continue
          const f=(1-d)**2/(1+4*d), k=4*(j*size+i)
          pixels[k]=Math.min(255,pixels[k]+Math.round(c.r*f))
          pixels[k+1]=Math.min(255,pixels[k+1]+Math.round(c.g*f))
          pixels[k+2]=Math.min(255,pixels[k+2]+Math.round(c.b*f))
        }
    }
    texture.needsUpdate=true
  }
  return {texture,bounds,bake,lightAt}
}

// Inject after projection has prepared transformed, including instanced props.
export function illuminate(material,grid,variant='fill',customize) {
  material.customProgramCacheKey=()=> 'street-'+variant
  material.onBeforeCompile=shader=>{
    shader.uniforms.streetLight={value:grid.texture}
    shader.vertexShader='varying vec3 districtPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 districtLocal=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        districtLocal=instanceMatrix*districtLocal;
      #endif
      districtPos=(modelMatrix*districtLocal).xyz;
    `)
    shader.fragmentShader=`
      varying vec3 districtPos;
      uniform sampler2D streetLight;
    `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 spill=texture2D(streetLight,districtPos.xz/2048.+.5).rgb*1.992;
      // Compress stacked sources so dense neon does not clip the walls.
      spill/=.95+1.7*max(spill.r,max(spill.g,spill.b));
      totalEmissiveRadiance+=diffuseColor.rgb*spill*(1.-.85*smoothstep(3.,17.,districtPos.y));
    `)
    customize?.(shader)
  }
  return material
}

// Three prefilters this small HDR panorama into a PMREM on first use.
export function nightSky() {
  const w=128,h=64, data=new Uint16Array(w*h*4)
  const palette=[0xff4721,0xffdc84,0x6ceafa,0xff2749,0xffefdc]
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const i=4*(x+w*y), sign=x%11<2 && y>=30 && y<36+(x*7%9)
    const c=new T.Color(sign?palette[Math.floor(x/11)%5]:y>40?0x394668:0x483638)
    c.multiplyScalar(sign?3.4:y<24?.36:1)
    for(const [j,value] of [c.r,c.g,c.b,1].entries()) data[i+j]=T.DataUtils.toHalfFloat(value)
  }
  const env=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
  env.mapping=T.EquirectangularReflectionMapping
  env.magFilter=env.minFilter=T.LinearFilter
  env.needsUpdate=true
  return env
}
