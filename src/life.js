import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {person,batches,loadPeople,seatRider} from './people.js'
import {MISSIONS} from './missions.js'

function segments(road) {
  return road.p.slice(1).map(([x,z],i)=>{
    const [a,b]=road.p[i], length=Math.hypot(x-a,z-b)
    return {x:a,z:b,length,dx:(x-a)/length,dz:(z-b)/length,w:road.w}
  }).filter(s=>s.length>.05)
}
function along(s,d,side=0) {
  return {x:s.x+s.dx*d+s.dz*side,z:s.z+s.dz*d-s.dx*side,rotY:Math.atan2(s.dx,s.dz)}
}
function roundedCounter(){
  const shape=new T.Shape()
  shape.moveTo(.5,.43)
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2
    shape.absarc(.43*Math.sign(Math.cos(a+.5)),.43*Math.sign(Math.sin(a+.5)),.07,a,a+Math.PI/2)
  }
  shape.closePath()
  return new T.ExtrudeGeometry(shape,{depth:.96,bevelSize:.014,bevelThickness:.02,
    bevelSegments:2,curveSegments:3}).center().rotateX(-Math.PI/2)
}

function menuBoard(){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=300
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#8c1717'
  ctx.fillRect(0,0,512,300)
  ctx.strokeStyle='#ffc459'
  ctx.lineWidth=6
  ctx.strokeRect(8,8,496,284)
  ctx.fillStyle='#ffdb76'
  ctx.font='bold 56px sans-serif'
  ctx.fillText('ครัวเยาวราช',36,72)
  ctx.font='bold 40px sans-serif'
  ctx.fillStyle='#fff5d2'
  ;['ผัดไทย','ข้าวผัดกุ้ง','ก๋วยเตี๋ยว'].forEach((dish,i)=>{
    ctx.fillText(dish,36,138+i*59)
    ctx.fillText(['๕๐','๖๐','๔๕'][i],402,138+i*59)
  })
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return new T.Mesh(new T.PlaneGeometry(.86,.5),new T.MeshStandardMaterial({map,roughness:.7}))
}

async function stallProps(group){
  const loader=new GLTFLoader()
  const props=await Promise.all(['plastic_monobloc_chair_01','metal_stool_02','cardboard_box_01'].map(async name=>{
    try {
      const {scene}=await loader.loadAsync(new URL('../assets/props/'+name+'.glb',import.meta.url).href)
      return scene.children[0]
    } catch { return null }
  }))
  const steel=new T.MeshStandardMaterial({color:0xbcc7c9,roughness:.31,metalness:.73})
  props.push(menuBoard(),new T.Mesh(roundedCounter(),steel))
  const meshes=props.map(prop=>{
    if(!prop) return
    const mesh=new T.InstancedMesh(prop.geometry,prop.material,512)
    mesh.count=0
    group.add(mesh)
    return mesh
  })
  const m=new T.Matrix4(), scale=new T.Vector3()
  return (i,base,x,y,z,angle=0,w=1,h=1,d=1)=>{
    const mesh=meshes[i]
    if(!mesh) return false
    m.makeRotationY(angle).scale(scale.set(w,h,d)).setPosition(x,y,z).premultiply(base)
    mesh.setMatrixAt(mesh.count++,m)
    return true
  }
}

export function createLife(data,collision,lightAt) {
  const group=new T.Group()
  // Collision tools need synchronous placement without a DOM or image decoder.
  if(typeof document==='undefined') return buildLife(data,collision,group,()=>false)
  return Promise.all([stallProps(group),loadPeople(lightAt)])
    .then(([prop])=>buildLife(data,collision,group,prop))
}

function buildLife(data,collision,group,prop){
  const solids=[]
  const fixed=batches(group), moving=batches(group)
  const roads=data.roads.filter(r=>/Yaowarat Road|ถนนเยาวราช/i.test(r.name) && r.cls==='primary' && r.oneway && r.p[0][1]<360)
    .sort((a,b)=>b.p[0][0]-a.p[0][0])
  const path=roads.flatMap(segments)
  let length=0
  for (const s of path) {
    s.start=length
    length+=s.length
  }
  function route(d,side=0) {
    d=T.MathUtils.clamp(d,0,length)
    const s=path.findLast(s=>s.start<=d)
    return along(s,d-s.start,side)
  }
  const box=new T.BoxGeometry(), wheel=new T.CylinderGeometry(.5,.5,1,10).rotateZ(Math.PI/2)
  const cylinder=new T.CylinderGeometry(.5,.5,1,12)
  const cone=new T.ConeGeometry(.5,1,10), bowl=new T.SphereGeometry(.5,12,6,0,2*Math.PI,Math.PI/2,Math.PI/2)
  const puff=new T.IcosahedronGeometry(.5,0)
  const base=new T.Matrix4(), matrix=new T.Matrix4(), color=new T.Color()
  function place({x,z,rotY}) { base.makeRotationY(rotY).setPosition(x,0,z) }
  const scale=new T.Vector3()
  function part(batch,geo,c,x,y,z,w,h,d,glow=0,tilt=0) {
    matrix.makeRotationX(tilt).scale(scale.set(w,h,d)).setPosition(x,y,z).premultiply(base)
    batch.put(geo,batch===fixed?(geo===box?6000:2400):1200,color.set(c).multiplyScalar(glow||1),matrix,!!glow)
  }
  const dark=0x191522, steel=0xb5bab6, red=0xd3272c
  const carts=[], targets=MISSIONS.flatMap(m=>[...m.steps,m.giver].filter(Boolean))
    .flatMap(s=>[[s.x,s.z],...(s.more||[])])
  const glass=new T.InstancedMesh(box,new T.MeshStandardMaterial({
    color:0x9dd9ef,transparent:true,opacity:.23,depthWrite:false,roughness:.15
  }),160)
  glass.count=0
  group.add(glass)
  function clear({x,z,rotY},halfLength) {
    if(targets.some(([a,b])=>Math.hypot(x-a,z-b)<halfLength+1)) return false
    for(const d of [1-halfLength,0,halfLength-1])
      if(collision.blocked(x+d*Math.sin(rotY),z+d*Math.cos(rotY),1)) return false
    return true
  }
  function cart(p) {
    const {x,z,rotY}=p
    if (!clear(p,2.5) || carts.some(c=>Math.hypot(x-c.x,z-c.z)<6)) return
    carts.push(p)
    const paint=[red,0x266794,0x189893][carts.length%3]
    place(p)
    solids.push({x,z,rotY,hw:.59,hd:2.4})
    const panel=(...args)=>part(fixed,box,...args)
    prop(4,base,.16,.54,-1,0,.71,.69,1.96)
    prop(2,base,-.36,0,-1.42)
    panel(0x596571,0,.22,-1,1.04,.09,2)
    prop(4,base,.16,.92,-1,0,.76,.09,2.08)
    panel(paint,.16,.79,-1,.72,.12,1.97)
    for(const s of [-1,1]) {
      for(const z of [-1.73,-.26]) {
        part(fixed,wheel,dark,s*.48,.15,z,.09,.3,.3)
        part(fixed,wheel,steel,s*.53,.15,z,.025,.14,.14)
      }
      part(fixed,cylinder,steel,0,1.95,-1+s*.94,.044,2.07,.044)
      // Slim display case, shelves and trays.
      for(const t of [-1,1]) panel(steel,s*.4,1.3,-1.5+t*.4,.034,.69,.034)
      panel(steel,0,1.46+s*.17,-1.5,.87,.04,.86)
      for(const t of [-1,1]) {
        panel(0x646e72,s*.19,1.17+t*.17,-1.5,.34,.07,.64)
        for(let j=-1;j<=1;j++)
          part(fixed,puff,t>0?0xffd98c:s>0?0xd54f25:0x60994b,s*.19,1.25+t*.17,-1.5+j*.19,.29,.14,.21)
      }
      const seat=1.23+s*.75
      if(!prop(s>0?0:1,base,0,0,seat,s>0?Math.PI:0)){
        part(fixed,cylinder,red,0,.42,seat,.39,.07,.39)
        for(const t of [-1,1]) panel(red,t*.15,.21,seat,.065,.41,.34)
      }
      for(const t of [-1,1]) panel(steel,t*.32,.37,1.23,.034,.88,.034,0,s*.58)
      prop(3,base,s>0?.536:-.55,.51,-1.45,s*Math.PI/2)
      part(fixed,cylinder,dark,s*.3,2.82,-.98,.018,.32,.018)
      part(fixed,puff,0xffcd72,s*.3,2.58,-.98,.12,.17,.12,3)
    }
    glass.setMatrixAt(glass.count++,matrix.makeScale(.81,.65,.81).setPosition(0,1.29,-1.5).premultiply(base))
    part(fixed,cone,paint,0,3.19,-1,2.05,.54,2.68)
    part(fixed,cylinder,paint,0,2.88,-1,2.05,.09,2.68)
    part(fixed,cylinder,0xffe4b1,0,2.84,-1,2.06,.024,2.69)
    part(fixed,puff,steel,0,3.47,-1,.1,.14,.1)
    part(fixed,cylinder,dark,0,2.76,-.55,.027,.34,.027)
    part(fixed,cone,steel,0,2.61,-.55,.4,.2,.4)
    part(fixed,puff,0xffedba,0,2.54,-.55,.2,.22,.2,2)
    part(fixed,cylinder,dark,.18,.994,-.55,.51,.06,.51)
    part(fixed,cylinder,0xff6716,.18,1.045,-.55,.53,.061,.53,2.8)
    part(fixed,bowl,dark,.18,1.22,-.55,.72,.41,.72)
    part(fixed,cylinder,0xda7726,.18,1.2,-.55,.64,.04,.64)
    part(fixed,cylinder,0x217b89,0,.32,.13,.33,.58,.33)
    part(fixed,cylinder,steel,0,.65,.13,.14,.12,.14)
    panel(steel,0,.77,1.23,.84,.065,.82)
    part(fixed,bowl,0xfff4dd,0,.91,1.36,.23,.21,.23)
    const chef=p.chef=person(carts.length)
    chef.id=14
    chef.group.position.set(-.39,0,-.56).applyMatrix4(base)
    chef.group.rotation.y=rotY+Math.PI/2
    fixed.person(chef)
    if(carts.length%3!==0){
      const diner=p.diner=person([2,3,6,9,12][carts.length%5])
      diner.group.position.set(0,0,1.98).applyMatrix4(base)
      diner.group.rotation.y=rotY+Math.PI
      diner.clip='sit'
      fixed.person(diner)
    }
  }
  for(const s of path) for(const side of [-1,1]) {
    const edge=side*(s.w/2-.87)
    for(let d=5+(side+1)*2;d<s.length-4;d+=18) {
      cart(along(s,d,edge))

    }
  }
  for(const s of data.roads.filter(r=>/Phadung Dao Road|ถนนผดุงด้าว/i.test(r.name)).flatMap(segments))
    for(let d=7;d<s.length-4;d+=11) cart(along(s,d,(s.w/2-.68)*(d%2?1:-1)))

  const streets=data.roads.flatMap(segments).filter(s=>s.length>9)
  const walkers=Array.from({length:56},(_,i)=>({actor:person(i+1),speed:1+i%7*.09}))
  let nearby=[], center={x:Infinity,z:Infinity}, tick=0, seed=457
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const passengers=[]
  function update(dt,pos,riders=[]) {
    tick+=dt
    moving.reset()
    riders.forEach((r,i)=>{
      const actor=passengers[i]??=person(i+2)
      moving.person(seatRider(actor,r,dt))
    })
    if(Math.hypot(center.x-pos.x,center.z-pos.z)>18) {
      center={x:pos.x,z:pos.z}
      nearby=streets.filter(s=>{
        const d=T.MathUtils.clamp((pos.x-s.x)*s.dx+(pos.z-s.z)*s.dz,0,s.length)
        return Math.hypot(s.x+s.dx*d-pos.x,s.z+s.dz*d-pos.z)<67
      })
    }
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
    for(const w of walkers) {
      const {actor}=w, here=actor.group.position
      if(w.s && distance(here,pos)>88) w.s=null
      for(let attempt=0;!w.s && nearby.length && attempt<12;attempt++){
        const s=nearby[Math.floor(random()*nearby.length)]
        const mid=(pos.x-s.x)*s.dx+(pos.z-s.z)*s.dz
        const d=T.MathUtils.clamp(mid+random()*104-52,.4,s.length-.4)
        const side=(random()>.5?1:-1)*(s.w>5?s.w/2+.38+random()*.73:random()*s.w*.34)
        const p=along(s,d,side)
        if(distance(p,pos)<(w.spawned?32:2) || distance(p,pos)>78 || collision.blocked(p.x,p.z,.29)
          || walkers.some(v=>v.s && distance(p,v.actor.group.position)<.85)) continue
        actor.opacity=w.spawned?0:1
        Object.assign(w,{s,d,side,dir:d>s.length/2?-1:1,until:0,friend:null,spawned:true})
        here.set(p.x,0,p.z)
        actor.group.rotation.y=p.rotY+(w.dir<0?Math.PI:0)
      }
      if(!w.s) continue
      actor.opacity=Math.min(1,actor.opacity+dt*1.8)
      const s=w.s
      if(w.until<=tick){
        w.friend=null
        if(random()<dt*.055){
          const partner=walkers.find(v=>v!==w && v.s && v.until<=tick &&
            distance(here,v.actor.group.position)<1.65)
          w.until=tick+1.7+random()*3
          if(partner){
            w.friend=partner
            partner.friend=w
            partner.until=w.until
          }
        }
      }
      let angle=Math.atan2(s.dx,s.dz)+(w.dir<0?Math.PI:0)
      let speed=0
      if(w.until>tick && distance(here,pos)>.72){
        const target=w.friend?.actor.group.position
        angle=target?Math.atan2(target.x-here.x,target.z-here.z):angle+1.2
      } else {
        const d=w.d+w.dir*w.speed*dt
        let moved=false
        if(d>.1 && d<s.length-.1) for(const offset of [0,.85,-.85]){
          const side=w.side+offset*dt, edge=Math.abs(side)
          if(s.w>5?edge<s.w/2+.27||edge>s.w/2+1.3:edge>s.w*.4) continue
          const p=along(s,d,side)
          const close=(q,r)=>distance(p,q)<r && distance(p,q)<=distance(here,q)
          if(close(pos,.83)||walkers.some(v=>v!==w&&v.s&&close(v.actor.group.position,.67))
            ||collision.blocked(p.x,p.z,.29)) continue
          speed=dt?distance(p,here)/dt:0
          here.set(p.x,0,p.z)
          Object.assign(w,{side,d})
          moved=true
          break
        }
        if(!moved && dt){
          w.dir*=-1
          w.until=tick+.45+random()
        }
      }
      const delta=angle-actor.group.rotation.y
      actor.group.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-8*dt))
      actor.animate(speed?'walk':w.friend?'talk':'idle',dt,speed)
      moving.person(actor)
    }
    for(const p of carts) {
      if(Math.hypot(pos.x-p.x,pos.z-p.z)>105) continue
      p.chef.animate(Math.sin(tick*.8+p.x)>-.4?'talk':'idle',dt)
      p.diner?.animate('sit',dt)
      if(Math.hypot(pos.x-p.x,pos.z-p.z)>50) continue
      place(p)
      for(let i=0;i<4;i++) {
        const f=(tick*.74+i/4)%1, r=.14*(1-f)
        part(moving,puff,0xffead6,.18+Math.sin(tick+i)*.11,1.25+f*.84,-.55,r,r*1.6,r)
      }
    }
    moving.flush()
  }
  fixed.flush()
  return {group,solids,update,route}
}
