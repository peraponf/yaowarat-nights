import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const roster=['Male_Adult_09','Female_Adult_03','Male_Adult_01','Female_Adult_08',
  'Male_Adult_20','Female_Adult_05','Male_Adult_14','Female_Adult_02','Male_Adult_10',
  'Female_Adult_14','Male_Adult_02','Female_Adult_12','Male_Adult_08','Business_Male_06',
  'Chef_Female_01','Female_Child_01']
const cast={Nok:1,Lek:6,Dao:7,Kit:2,Lin:9,Somchai:13,Pim:5,Joy:3,Chai:4,
  'Lek Noi':8,Aom:11,Dee:10,Don:12,Bee:1,Sun:0,Fon:5,Nan:7,Mali:15,May:3}
const colors=[0xffffff,0xff8769,0x65dfcc,0x8daeff].map(c=>new T.Color(c))
const models=[], sources=[]
let loading, clock=0, lightAt
export function loadPeople(light) {
  if(light) lightAt=light
  return loading??=(async()=>{
    const loader=new GLTFLoader()
    const load=name=>loader.loadAsync(new URL('../assets/people/'+name+'.glb',import.meta.url).href)
    const clips=await load('clips')
    await Promise.all(roster.map(async(name,i)=>{
      models[i]=bake(await load(name),clips)
    }))
  })()
}

// One texture per rig. Each row contains the complete skin palette at 30 Hz,
// with all six clips packed consecutively. Only the frame indices change at runtime.
function bake({scene},library) {
  const meshes=[0,1].map(i=>scene.getObjectByName('LOD'+i))
  const {skeleton,material}=meshes[0], root=skeleton.bones[0]
  const scale=root.position.y/.895, clips={}
  const frames=Object.values(scene.userData.ground).reduce((n,a)=>n+a.length,0)
  const width=skeleton.bones.length*4, data=new Float32Array(width*frames*4)
  let row=0
  library.animations.forEach((clip,index)=>{
    const heights=scene.userData.ground[clip.name]
    const speed=library.parser.json.animations[index].extras.groundSpeed*scale
    clips[clip.name]={start:row,length:heights.length-1,speed}
    const tracks=clip.tracks.map(track=>{
      const [name,property]=track.name.split('.')
      return [scene.getObjectByName(name)[property],track.createInterpolant()]
    })
    for(let i=0;i<heights.length;i++){
      for(const [target,sampler] of tracks) target.fromArray(sampler.evaluate(i/30))
      root.position.multiplyScalar(scale)
      root.position.y=heights[i]
      root.updateMatrixWorld(true)
      skeleton.update()
      data.set(skeleton.boneMatrices,row++*width*4)
    }
  })
  const texture=new T.DataTexture(data,width,frames,T.RGBAFormat,T.FloatType)
  texture.needsUpdate=true
  material.onBeforeCompile=shader=>{
    shader.uniforms.poses={value:texture}
    shader.vertexShader=`
      uniform highp sampler2D poses;
      attribute vec4 skinIndex, skinWeight, motion, _shirt;
      attribute vec3 streetLight;
      varying vec4 shirt;
      varying float coverage;
      mat4 bone(float index,float row){
        ivec2 p=ivec2(int(index)*4,int(row));
        return mat4(texelFetch(poses,p,0),texelFetch(poses,p+ivec2(1,0),0),
          texelFetch(poses,p+ivec2(2,0),0),texelFetch(poses,p+ivec2(3,0),0));
      }
      mat4 palette(float row){
        mat4 m=bone(skinIndex.x,row)*skinWeight.x;
        if(skinWeight.y>0.) m+=bone(skinIndex.y,row)*skinWeight.y;
        if(skinWeight.z>0.) m+=bone(skinIndex.z,row)*skinWeight.z;
        if(skinWeight.w>0.) m+=bone(skinIndex.w,row)*skinWeight.w;
        return m;
      }
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      mat4 pose=palette(motion.x)*(1.-motion.z)+palette(motion.y)*motion.z;
      vec3 objectNormal=mat3(pose)*normal;
      shirt=vec4(instanceColor,_shirt.r);
      coverage=motion.w;
    `).replace('#include <begin_vertex>','vec3 transformed=(pose*vec4(position,1.)).xyz;')
      .replace('#include <color_vertex>','vColor=vec4(streetLight,1.);')
    shader.fragmentShader='varying vec4 shirt; varying float coverage;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      if(coverage>0.?noise>=coverage:noise<1.+coverage) discard;
      #include <map_fragment>
      vec3 c=diffuseColor.rgb;
      float skin=smoothstep(.02,.12,c.r-c.g)*smoothstep(.01,.08,c.g-c.b);
      diffuseColor.rgb*=mix(vec3(1.),shirt.rgb,shirt.a*(1.-skin));
    `)
  }
  return {clips,meshes:meshes.map(m=>m.geometry),material}
}

export function person(id) {
  const group=new T.Group()
  let last=0
  return {
    group,id:id%14,tint:colors[Math.floor(id/14)%4],clip:'idle',time:id*.247,
    animate(clip,dt,speed=0){
      if(this.clip!==clip){
        this.previous=this.frame()
        this.fade=.16
        this.clip=clip
        if(speed) this.time=0
      }
      this.fade=Math.max(0,(this.fade||0)-dt)
      const stride=models[this.id].clips[clip].speed
      this.time+=dt*(stride?speed/stride:1)
    },
    frame(){
      const c=models[this.id].clips[this.clip]
      return c.start+this.time*30%c.length
    },
    meet(name,dx,dz){
      this.id=cast[name]??this.id
      this.tint=colors[(name?.charCodeAt(0)||0)%4]
      const dt=clock-last
      last=clock
      const close=Math.hypot(dx,dz)<5
      if(close){
        const delta=Math.atan2(dx,dz)-group.rotation.y
        group.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-9*dt))
      }
      this.animate(close?'talk':'idle',dt)
    }
  }
}

export function lead(actor) {
  sources.push({group:actor.group,actors:[actor]})
  return (dt,speed,running)=>{
    clock+=dt
    actor.animate(speed>.05?running?'run':'walk':'idle',dt,speed)
  }
}

export function seatRider(actor,{position,rotY},dt){
  actor.group.position.copy(position)
  actor.group.position.y-=.45
  actor.group.rotation.y=rotY
  actor.animate('sit',dt)
  return actor
}

function installCrowd(scene) {
  const capacity=512, pools=new Map()
  const sphere=new T.Sphere(new T.Vector3(),1.38), frustum=new T.Frustum(), matrix=new T.Matrix4()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d'), gradient=ctx.createRadialGradient(32,32,0,32,32,32)
  gradient.addColorStop(0,'#120b18af')
  gradient.addColorStop(1,'#120b1800')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,64,64)
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1.06,.86).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),capacity)
  shadows.frustumCulled=false
  scene.add(shadows)
  function pool(id,lod) {
    const key=id*2+lod
    if(!pools.has(key)){
      const {meshes,material}=models[id], geo=meshes[lod]
      geo.setAttribute('motion',new T.InstancedBufferAttribute(new Float32Array(capacity*4),4))
      geo.setAttribute('streetLight',new T.InstancedBufferAttribute(new Float32Array(capacity*3),3))
      const mesh=new T.InstancedMesh(geo,material,capacity)
      mesh.frustumCulled=false
      mesh.count=0
      scene.add(mesh)
      pools.set(key,mesh)
    }
    return pools.get(key)
  }
  const before=scene.onBeforeRender
  scene.onBeforeRender=function(renderer,scene,camera,target){
    before.call(this,renderer,scene,camera,target)
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    shadows.count=0
    for(const m of pools.values()) m.count=0
    for(const source of sources) if(source.group.visible) for(const a of source.actors){
      const p=a.group.position
      sphere.center.copy(p).y+=.9
      if(!frustum.intersectsSphere(sphere)) continue
      const d=p.distanceTo(camera.position)
      const fade=camera.isOrthographicCamera?1:1-T.MathUtils.smoothstep(d,68,82)
      const weight=fade*(a.opacity??1)
      if(!weight) continue
      const low=T.MathUtils.smoothstep(d,23,30)
      const f=a.frame(), first=Math.floor(f), light=lightAt?.(p.x,p.z)
      a.group.updateMatrix()
      // Complementary screen-door masks keep depth writing on during LOD changes.
      for(let lod=0;lod<2;lod++){
        const coverage=lod?-low:1-low
        if(!coverage) continue
        const mesh=pool(a.id,lod), i=mesh.count++
        mesh.setMatrixAt(i,a.group.matrix)
        mesh.setColorAt(i,a.tint)
        mesh.geometry.attributes.motion.setXYZW(i,a.fade?Math.floor(a.previous):first,
          a.fade?first:first+1,a.fade?1-a.fade/.16:f-first,coverage*weight)
        mesh.geometry.attributes.streetLight.setXYZ(i,1+(light?.r||0),1+(light?.g||0),1+(light?.b||0))
      }
      if(p.y<.1) shadows.setMatrixAt(shadows.count++,matrix.makeScale(weight,1,weight).setPosition(p.x,.025,p.z))
    }
    shadows.instanceMatrix.needsUpdate=true
    for(const m of pools.values()) if(m.count){
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
      m.geometry.attributes.motion.needsUpdate=m.geometry.attributes.streetLight.needsUpdate=true
    }
  }
}

export function batches(group) {
  if(group.isScene && !sources.some(s=>s.group===group)) installCrowd(group)
  const actors=[], pools=new Map()
  sources.push({actors,group})
  const matte=new T.MeshStandardMaterial(), light=new T.MeshBasicMaterial()
  function put(geometry,capacity,color,transform,lit=false) {
    const key=geometry.uuid+lit
    let mesh=pools.get(key)
    if (!mesh) {
      mesh=new T.InstancedMesh(geometry,lit?light:matte,capacity)
      mesh.count=0
      mesh.frustumCulled=false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      pools.set(key,mesh)
      group.add(mesh)
    }
    mesh.setColorAt(mesh.count,color)
    mesh.setMatrixAt(mesh.count++,transform)
  }
  return {
    put,
    person(actor){ actors.push(actor) },
    reset(){actors.length=0;for (const mesh of pools.values()) mesh.count=0},
    flush(){
      for (const mesh of pools.values()) {
        mesh.instanceMatrix.needsUpdate=true
        mesh.instanceColor.needsUpdate=true
      }
    }
  }
}
