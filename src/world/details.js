import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {illuminate} from './light.js'

export async function details(group,grid) {
  const files={ac:'exterior_aircon_unit',pole:'modular_electricity_poles',bin:'metal_trash_can',
    chair:'plastic_monobloc_chair_01',stool:'metal_stool_02',crate:'cardboard_box_01'}
  const loader=new GLTFLoader(), models={}, cells=new Map()
  await Promise.all(Object.entries(files).map(async ([key,name])=>{
    const {scene}=await loader.loadAsync(new URL('../../assets/props/'+name+'.glb',import.meta.url).href)
    scene.updateMatrixWorld()
    models[key]=[]
    scene.traverse(o=>{
      if(o.isMesh) models[key].push([o.geometry.applyMatrix4(o.matrixWorld),illuminate(o.material,grid)])
    })
  }))
  const shade=new Uint8Array(32*32*4)
  for(let i=0;i<1024;i++) {
    const r=Math.hypot(i%32-15.5,Math.floor(i/32)-15.5)/16
    shade[4*i+3]=Math.round(162*Math.max(0,1-r*r)**2)
  }
  const blob=new T.DataTexture(shade,32,32)
  blob.magFilter=blob.minFilter=T.LinearFilter
  blob.needsUpdate=true
  models.contact=[[new T.PlaneGeometry().rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false})]]
  const cube=new T.BoxGeometry(), mat=illuminate(new T.MeshStandardMaterial({roughness:.69}),grid)
  const dummy=new T.Object3D(), tint=new T.Color()
  const active=new Map()
  function add(x,z,fn) {
    const a=Math.floor(x/60),b=Math.floor(z/60),key=a*1000+b
    if(!cells.has(key)) cells.set(key,{x:a*60+30,z:b*60+30,jobs:[]})
    cells.get(key).jobs.push(fn)
  }
  function build(cell) {
    const matrices=[],colors=[],instances={}
    function put(name,x,y,z,w,h,d,yaw,color,roll=0,pitch=0) {
      if(name&&name!=='contact'&&y<.2) put('contact',x,y+.009,z,1.36,1,1.18,yaw)
      dummy.position.set(x,y,z)
      dummy.rotation.set(pitch,yaw,roll,'YXZ')
      dummy.scale.set(w,h,d)
      dummy.updateMatrix()
      if(name) (instances[name]??=[]).push(...dummy.matrix.elements)
      else {
        matrices.push(...dummy.matrix.elements)
        tint.set(color)
        colors.push(tint.r,tint.g,tint.b)
      }
    }
    for(const job of cell.jobs) job(put)
    const mesh=new T.InstancedMesh(cube,mat,colors.length/3)
    mesh.instanceMatrix.array.set(matrices)
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3)
    group.add(mesh)
    return {mesh,instances}
  }
  // Share a draw per GLB primitive across all nearby cells.
  const batches={}
  function update(x,z) {
    let changed=false
    for(const cell of cells.values()) {
      const near=(cell.x-x)**2+(cell.z-z)**2<120**2
      const close=(cell.x-x)**2+(cell.z-z)**2<86**2
      if(near===active.has(cell)&&(!near||close===active.get(cell).close)) continue
      changed=true
      if(near) {
        if(!active.has(cell)) active.set(cell,build(cell))
        active.get(cell).close=close
      }
      else {
        const {mesh}=active.get(cell)
        group.remove(mesh)
        mesh.dispose()
        active.delete(cell)
      }
    }
    if(!changed) return
    for(const [key,parts] of Object.entries(models)) {
      const lists=Array.from(active.values(),v=>(v.close||key==='pole')?(v.instances[key]||[]):[])
      const count=lists.reduce((sum,list)=>sum+list.length/16,0)
      if(!batches[key]||batches[key][0].instanceMatrix.count<count) {
        for(const old of batches[key]||[]) {group.remove(old);old.dispose()}
        batches[key]=parts.map(([geo,material])=>{
          const mesh=new T.InstancedMesh(geo,material,Math.max(16,count*2))
          group.add(mesh)
          return mesh
        })
      }
      for(const mesh of batches[key]) {
        let offset=0
        for(const list of lists) {mesh.instanceMatrix.array.set(list,offset);offset+=list.length}
        mesh.count=count
        mesh.instanceMatrix.needsUpdate=true
        mesh.boundingSphere=null
      }
    }
  }
  return {add,update}
}
