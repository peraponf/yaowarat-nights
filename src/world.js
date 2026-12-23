import * as T from 'three'
import {createCollision} from './collision.js'
import {boards,random} from './world/atlas.js'
import {batch,props} from './world/geometry.js'
import {streetIndex,streets,terrain} from './world/streets.js'
import {photos} from './world/materials.js'
import {lightGrid,illuminate} from './world/light.js'
import {details} from './world/details.js'
import {buildings} from './world/buildings.js'

import {sampeng} from './world/market.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

function leafSpray() {
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const c=canvas.getContext('2d'),r=random(831)
  c.translate(128,128)
  for(let i=0;i<17;i++) {
    c.rotate(2.4)
    const length=60+r()*50
    c.strokeStyle='#594730'
    c.lineWidth=2
    c.beginPath()
    c.moveTo(0,0)
    c.lineTo(length,0)
    c.stroke()
    for(let j=1;j<=9;j++) {
      c.save()
      c.translate(length*j/10,0)
      c.rotate((j%2?1:-1)*(.47+r()*.87))
      c.fillStyle=['#728944','#b2bf63','#779752','#56793b','#91a754'][Math.floor(r()*5)]
      c.beginPath()
      c.moveTo(0,0)
      c.bezierCurveTo(10,-11,23,-6,30,0)
      c.bezierCurveTo(18,9,6,8,0,0)
      c.fill()
      c.fillStyle='#fff4'
      c.fillRect(0,0,23,1)
      c.restore()
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function trees(group,grid,points) {
  const bark=illuminate(new T.MeshStandardMaterial({color:0x765846}),grid)
  const leaves=illuminate(new T.MeshStandardMaterial({map:leafSpray(),alphaTest:.39,
    side:T.DoubleSide,roughness:.81}),grid)
  for(let variant=0;variant<3;variant++) {
    const r=random(143+variant),branches=[],cards=[],width=[1.52,1.13,1.91][variant]
    branches.push(new T.CylinderGeometry(.093,.19,4.5,7).translate(0,2.25,0))
    for(let j=0;j<7;j++) {
      const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a),y=3.9+j*.23
      const dir=new T.Vector3(width*.65*dx,1.46,width*.65*dz)
      const limb=new T.CylinderGeometry(.02,.085,dir.length(),5,1,true)
      limb.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()))
      branches.push(limb.translate(dir.x/2,y-.73,dir.z/2))
      for(let k=0;k<4;k++) {
        const radius=width*(.31+.66*r())
        const x=dx*radius+r()-.5,z=dz*radius+r()-.5
        for(let s=0;s<2;s++)cards.push(new T.PlaneGeometry(1.8,1.7)
          .rotateZ(r()*6).rotateX(r()*1.8-.9).rotateY(a+s*Math.PI/2)
          .translate(x,y+.85*r(),z))
      }
    }
    const subset=points.filter((_,i)=>i%3===variant)
    for(const [parts,mat] of [[branches,bark],[cards,leaves]]) {
      const mesh=new T.InstancedMesh(mergeGeometries(parts),mat,subset.length)
      subset.forEach(([x,z],i)=>{
        const rand=random(Math.round(x*1000+z*10)),h=(3+rand()*4)/4.5,w=.78+rand()*.38
        mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(rand()*6).scale(new T.Vector3(w,h,w)).setPosition(x,0,z))
        if(mat===leaves)mesh.setColorAt(i,new T.Color().setHSL(.22+rand()*.08,.23,.74+rand()*.2))
      })
      group.add(mesh)
    }
  }
}

function sky(group) {
  const dome=new T.Mesh(new T.SphereGeometry(1450,32,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying float altitude;
      void main(){
        altitude=normalize(position).y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float altitude;
      void main(){
        gl_FragColor=vec4(mix(vec3(.005,.005,.010),vec3(.085,.042,.022),
          exp(-max(altitude,0.)*6.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  dome.renderOrder=-10
  group.add(dome)
  group.addEventListener('added',()=>{
    if(group.parent.isScene && !group.parent.fog)
      group.parent.fog=new T.FogExp2(0x1d1512,.0042)
  })
  return dome
}

export async function createWorld(data,signs,{skipBuildingIds=new Set()}={}) {
  const grid=lightGrid(), group=new T.Group()
  const [atlas,maps,nearby]=await Promise.all([boards(signs),photos(),details(group,grid)])
  const items=props(grid),glow=batch(),sources=[]
  const index=streetIndex(data.roads),collision=createCollision(data)
  const dome=sky(group)
  terrain(group,data.water,grid,maps)
  const reflect=streets(group,index,items,glow,sources,grid,maps,nearby.add)
  buildings(group,data,skipBuildingIds,index,items,atlas,sources,collision,grid,maps,nearby.add)
  const {solids,update:updateMarket}=sampeng(group,grid,index,sources,collision)
  trees(group,grid,data.trees)
  grid.bake(sources)
  const cull=items.build(group)
  glow.build(group,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,color:new T.Color(1.55,1.55,1.55)}))
  group.add(new T.HemisphereLight(0xb2bddd,0xb79882,2.35))
  const pool=Array.from({length:7},()=>new T.PointLight(0xffffff,0,24,2))
  group.add(...pool)
  let lastX=Infinity,lastZ=Infinity
  function update(dt,{x,z}) {
    if(Math.hypot(x-lastX,z-lastZ)<.6) return
    lastX=x;lastZ=z
    dome.position.set(x,0,z)
    cull(x,z)
    updateMarket(x,z)
    nearby.update(x,z)
    for(const p of sources) p.d=(p.x-x)**2+(p.z-z)**2
    sources.sort((a,b)=>a.d-b.d)
    reflect(sources)
    let i=0
    pool.forEach(light=>{
      while(sources[i]?.power===0) i++
      const p=sources[i++]
      if(!p) return
      light.position.set(p.x,p.y,p.z)
      light.color.set(p.color)
      light.intensity=p.power
    })
  }
  update(0,{x:0,z:0})
  function lightLandmark(root) {
    root.traverse(o=>{
      const mat=o.material
      if(mat?.isMeshStandardMaterial&&mat.vertexColors&&!mat.map) illuminate(mat,grid)
    })
  }
  return {group,update,solids,grid,maps,illuminate,lightAt:grid.lightAt,lightMap:{texture:grid.texture,bounds:grid.bounds},lightLandmark}
}
