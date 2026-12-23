import * as T from 'three'
import {illuminate} from './light.js'

const color=new T.Color()
const white=[0.002,0.998,0.002,0.998]
export function batch() {
  const layers=[],pos=[],uv=[],rgb=[],index=[]
  function vertex(p,u,v,tint,layer=0) {
    layers.push(layer)
    pos.push(...p);uv.push(u,v)
    color.set(tint)
    rgb.push(color.r,color.g,color.b)
  }
  function quad(a,b,c,d,tint=0xffffff,[u,v,U,V]=white,layer=0) {
    const i=pos.length/3
    vertex(a,u,v,tint,layer); vertex(b,U,v,tint,layer); vertex(c,U,V,tint,layer); vertex(d,u,V,tint,layer)
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  function cap(p,y,tint,holes=[]) {
    const i=pos.length/3
    const rings=[p,...holes].map(r=>r.map(([x,z])=>{
      vertex([x,y,z],white[0],white[1],tint)
      return new T.Vector2(x,z)
    }))
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(rings[0],rings.slice(1))) index.push(i+c,i+b,i+a)
  }
  function build(group,material) {
    if(!pos.length) return
    const geo=new T.BufferGeometry()
    for(const [name,v,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])
      geo.setAttribute(name,new T.Float32BufferAttribute(v,n))
    if(material.normalMap) geo.setAttribute('layer',new T.Float32BufferAttribute(layers,1))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,material)
    group.add(mesh)
    return mesh
  }
  return {quad,cap,build}
}

export function chunk(x,z) {
  return Math.max(-5,Math.min(5,Math.floor((x+75)/150)))*100+
    Math.max(-4,Math.min(4,Math.floor((z+75)/150)))
}

export function props(grid) {
  const groups=new Map(), dummy=new T.Object3D()
  const cube=new T.BoxGeometry(), tank=new T.CylinderGeometry(.5,.5,1,10)
  const crown=new T.DodecahedronGeometry(.55), umbrella=new T.ConeGeometry(.5,1,10)
  function box(x,y,z,w,h,d,rot,tint,shape=cube,tilt=0) {
    // Keep kerbs, trees and poles in the skyline. Cull small stock and facade props.
    const detail=h<4 && !(shape===crown && w>1) && !(shape===cube && y<.1 && h<=.16)
    const ix=Math.floor(x/90),iz=Math.floor(z/90)
    const key=detail ? shape.id+':'+ix+':'+iz : shape
    if(!groups.has(key)) groups.set(key,{shape,detail,ix,iz,matrices:[],colors:[]})
    const {matrices,colors}=groups.get(key)
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d)
    dummy.rotation.set(tilt,rot,0,'YXZ')
    dummy.updateMatrix()
    matrices.push(...dummy.matrix.elements)
    color.set(tint)
    colors.push(color.r,color.g,color.b)
  }
  function build(group) {
    const mat=illuminate(new T.MeshStandardMaterial({roughness:.81}),grid)
    const nearby=[]
    for(const {shape,detail,ix,iz,matrices,colors} of groups.values()) {
      const mesh=new T.InstancedMesh(shape,mat,colors.length/3)
      mesh.instanceMatrix.array.set(matrices)
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3)
      group.add(mesh)
      if(detail) nearby.push({mesh,x:ix*90+45,z:iz*90+45})
    }
    groups.clear()
    return (x,z)=>{
      for(const p of nearby) {
        const dx=Math.max(0,Math.abs(x-p.x)-45), dz=Math.max(0,Math.abs(z-p.z)-45)
        p.mesh.visible=dx*dx+dz*dz<120**2
      }
    }
  }
  return {box,tank,crown,umbrella,build}
}
