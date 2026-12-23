import {MISSIONS} from './missions.js'

const sizes={sedan:[4.6,1.97],sedan_old:[4.6,1.88],pickup:[5.1,2.01],bus:[9.5,2.87],
  scooter_a:[1.85,.72],scooter_b:[1.85,.8],tuktuk:[2.9,1.52]}
const mainRoad=r=>/Yaowarat Road|ถนนเยาวราช/i.test(r.name)&&r.cls==='primary'&&r.oneway&&r.p[0][1]<360
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function segments({p,w}) {
  return p.slice(1).map(([a,b],i)=>{
    const [x,z]=p[i], length=Math.hypot(a-x,b-z)
    return {x,z,w,length,dx:(a-x)/length,dz:(b-z)/length}
  }).filter(s=>s.length>.05)
}
function along(s,d,side=0) {
  return {x:s.x+d*s.dx+side*s.dz,z:s.z+d*s.dz-side*s.dx,rotY:Math.atan2(s.dx,s.dz)}
}

function parking(roads,collision) {
  const targets=MISSIONS.flatMap(m=>[m.giver,...m.steps].filter(Boolean))
    .flatMap(s=>[[s.x,s.z],...(s.more||[])])
  const paths=roads.filter(r=>['footway','pedestrian','path'].includes(r.cls)).flatMap(segments)
  const parked=[]
  function park(type,s,d,side) {
    const [l,w]=sizes[type],hw=w/2,hd=l/2
    const p=along(s,d,side*(s.w/2-hw-.17))
    if(targets.some(([x,z])=>distance(p,{x,z})<hd+1.6) ||
       parked.some(v=>distance(v.p,p)<hd+v.hd+.27)) return
    // Cover the corners as well as the centreline with overlapping disks.
    const radius=Math.hypot(hw,hd/6)+.06
    for(let i=0;i<=6;i++) {
      const q=along(s,d+hd*(i/3-1),side*(s.w/2-hw-.17))
      if(collision.blocked(q.x,q.z,radius)) return
      for(const a of paths) {
        if(Math.abs(a.x-q.x)>a.length+radius+a.w) continue
        const t=Math.min(a.length,Math.max(0,(q.x-a.x)*a.dx+(q.z-a.z)*a.dz))
        if(distance(q,along(a,t))<radius+a.w/2+.2) return
      }
    }
    parked.push({p,hw,hd,type,paint:parked.length,parked:true})
  }
  for(const r of roads) for(const s of segments(r)) {
    if(mainRoad(r)&&s.w>=14) {
      for(const side of [-1,1]) {
        if(s.length>17) park('tuktuk',s,s.length-4,side)
        for(let d=10+(side+1)*2;d<s.length-6;d+=18)
          for(let j=0;j<3;j++) park(j===1?'scooter_b':'scooter_a',s,d+j*2.23,side)
      }
    } else if(['residential','tertiary','unclassified'].includes(r.cls)&&s.w>=5.5) {
      for(let d=9;d<s.length-8;d+=31)
        park(['pickup','sedan_old','sedan'][parked.length%3],s,d,parked.length%2?1:-1)
    }
  }
  return parked
}

export function trafficPlan(data,collision,route) {
  const parked=parking(data.roads,collision),lanes=[]
  const mix=['sedan','tuktuk','sedan','scooter_a','tuktuk','sedan','pickup','sedan','scooter_b','tuktuk','sedan_old']
  function road(parts,main) {
    let length=0
    for(const s of parts) { s.start=length; length+=s.length }
    if(length<20) return
    for(const side of main?[-3.42,0,3.42]:[0]) {
      const at=main&&route?d=>route(d,side):d=>{
        const s=parts.findLast(s=>s.start<=d)
        return along(s,d-s.start,side)
      }
      const count=Math.max(2,Math.round(length/(main?18:57)))
      const cars=Array.from({length:count},(_,i)=>{
        const id=i*3+lanes.length
        const type=main&&side===0&&i%14===3?'bus':mix[id%mix.length]
        const d=(i+.15+lanes.length%3*.31)*length/count
        return {type,paint:id,d,p:at(d),speed:0,spin:0,hd:sizes[type][0]/2}
      })
      lanes.push({cars,length,at,main,cruise:main?8+side/3.42:7})
    }
  }
  road(data.roads.filter(mainRoad).sort((a,b)=>b.p[0][0]-a.p[0][0]).flatMap(segments),true)
  for(const name of ['Charoen Krung Road','Ratchawong Road']) {
    const roads=data.roads.filter(r=>r.name===name&&r.w>=6).sort((a,b)=>a.p[0][0]-b.p[0][0])
    let chain=[]
    for(const r of roads) {
      if(chain.length&&distance(along(chain.at(-1),chain.at(-1).length),{x:r.p[0][0],z:r.p[0][1]})>1) {
        road(chain,false)
        chain=[]
      }
      chain.push(...segments(r))
    }
    road(chain,false)
  }
  const moving=lanes.flatMap(l=>l.cars)
  function advance(dt,pos) {
    for(const lane of lanes) {
      const {cars,length,at,cruise}=lane
      for(const [i,v] of cars.entries()) {
        const next=cars[(i+1)%cars.length]
        let gap=(next.d-v.d+length)%length-v.hd-next.hd-1.6
        const {x,z,rotY}=v.p,s=Math.sin(rotY),c=Math.cos(rotY)
        const ahead=(pos.x-x)*s+(pos.z-z)*c
        if(ahead>=0&&Math.abs((pos.x-x)*c-(pos.z-z)*s)<1.85)
          gap=Math.min(gap,ahead-v.hd-1.15)
        // Cross streets yield to Yaowarat at the junction.
        if(!lane.main) for(const other of moving) {
          const dx=other.p.x-x,dz=other.p.z-z
          if(Math.abs(dx)>15||Math.abs(dz)>15) continue
          const t=dx*s+dz*c
          if(t>0&&Math.abs(dx*c-dz*s)<other.hd+3&&Math.abs(Math.sin(other.p.rotY-rotY))>.4)
            gap=Math.min(gap,t-v.hd-2.2)
        }
        v.speed=Math.max(0,Math.min(cruise,v.speed+dt*3,gap*1.6))
        const step=Math.min(v.speed*dt,Math.max(0,gap))
        v.d=(v.d+step)%length
        v.spin=(v.spin+step/(v.type==='pickup'?.38:v.type==='sedan_old'?.295:.334))%(2*Math.PI)
        v.p=at(v.d)
      }
    }
  }
  return {lanes,parked,moving,advance}
}

export async function createTraffic(data,collision,route) {
  const T=await import('three')
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const {parked,moving,advance}=trafficPlan(data,collision,route)
  const solids=parked.map(({p,hw,hd})=>({...p,hw,hd}))
  const group=new T.Group(),riders=[],loader=new GLTFLoader(),models={}
  const all=[...moving,...parked]
  function batch(geometry,material,capacity) {
    const mesh=new T.InstancedMesh(geometry,material,capacity)
    mesh.count=0
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  }
  await Promise.all(Object.keys(sizes).flatMap(type=>['','_lod'].map(async suffix=>{
    const key=type+suffix
    const {scene}=await loader.loadAsync(new URL('../assets/vehicles/'+key+'.glb',import.meta.url).href)
    const capacity=all.filter(v=>v.type===type).length
    const parts=models[key]=[]
    scene.updateMatrixWorld()
    scene.traverse(o=>{
      if(!o.isMesh) return
      const m=o.material,name=m.name
      if(name==='Body'||name==='Upper') m.color.set(0xffffff)
      const wheel=/^Wheel/.test(o.name)||/^Wheel/.test(o.parent.name)
      parts.push({mesh:batch(o.geometry,m,capacity),name,wheel,local:o.matrixWorld.clone()})
    })
  })))
  const plane=new T.PlaneGeometry().rotateX(-Math.PI/2)
  function pool(glow) {
    const pixels=new Uint8Array(64*64*4)
    for(let i=0;i<4096;i++) {
      const x=(i%64-31.5)/32,z=(Math.floor(i/64)-31.5)/32
      const a=glow?Math.max(0,1-x*x-z*z)**2:Math.min(1,Math.max(0,1-x**4-z**4)*1.6)
      pixels.set([255,255,255,Math.round(a*255)],4*i)
    }
    const map=new T.DataTexture(pixels,64,64)
    map.magFilter=T.LinearFilter
    map.needsUpdate=true
    return batch(plane,new T.MeshBasicMaterial({map,color:glow?0xffe3aa:0x07040e,
      transparent:true,opacity:glow?.25:.63,depthWrite:false,
      blending:glow?T.AdditiveBlending:T.NormalBlending}),all.length)
  }
  const shadow=pool(false),beam=pool(true)
  const cargo=batch(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.8}),all.length*12)
  const base=new T.Matrix4(),matrix=new T.Matrix4(),spin=new T.Matrix4(),color=new T.Color()
  function put(mesh,transform,tint) {
    mesh.setMatrixAt(mesh.count,transform)
    if(tint!==undefined) mesh.setColorAt(mesh.count,color.set(tint))
    mesh.count++
  }
  function draw(v,dist) {
    const {type,p,paint}=v,[l,w]=sizes[type]
    const taxi=type==='sedan'&&!v.parked&&paint%5!==4
    const twoTone=taxi&&paint%3!==1
    const body=taxi?(twoTone?0x00844e:0xee217a):type==='pickup'?(paint%2?0x12376b:0xf9f9f5):
      [0xf7f7fa,0xaeb8c4,0x1c2028][Math.floor(paint/2)%3]
    base.makeRotationY(p.rotY).setPosition(p.x,0,p.z)
    spin.makeRotationX(v.spin||0)
    for(const {name,mesh,local,wheel} of models[type+(dist>48?'_lod':'')]) {
      if(type==='sedan'&&!taxi&&(name==='Sign'||name==='Letter')) continue
      const tint=name==='Upper'&&twoTone?0xffd116:name==='Upper'||name==='Body'?body:
        name==='Finish'?[0xffffff,0xffac9b,0x97c5ff,0xafffdf][paint%4]:undefined
      matrix.multiplyMatrices(base,local)
      if(wheel) matrix.multiply(spin)
      put(mesh,matrix,tint)
    }
    put(shadow,matrix.makeScale(w*1.32,1,l*1.14).setPosition(0,.026,0).premultiply(base))
    if(!v.parked) {
      put(beam,matrix.makeScale(w*1.85,1,5.4).setPosition(0,.032,l/2+1.65).premultiply(base))
      if(type==='tuktuk'||type.startsWith('scooter')) {
        const tuk=type==='tuktuk'
        const position=new T.Vector3(0,tuk?.79:type==='scooter_a'?.88:.8,tuk?.31:-.13).applyMatrix4(base)
        riders.push({position,rotY:p.rotY,kind:tuk?'tuktuk':'scooter'})
      }
    }
    if(type==='pickup'&&Math.floor(paint/2)%3&&dist<65) {
      for(const x of [-.34,.34]) for(const z of [-1.74,-1.04]) {
        put(cargo,matrix.makeScale(.64,.54,.65).setPosition(x,1.23,z).premultiply(base),0xac713c)
        for(const y of [1.08,1.38])
          put(cargo,matrix.makeScale(.66,.07,.67).setPosition(x,y,z).premultiply(base),0xe3ad66)
      }
    }
  }
  function update(dt,pos) {
    advance(dt,pos)
    riders.length=0
    for(const mesh of group.children) mesh.count=0
    for(const v of all) {
      const d=distance(v.p,pos)
      if(d<(v.parked?100:165)) draw(v,d)
    }
    for(const mesh of group.children) {
      mesh.visible=mesh.count>0
      if(!mesh.visible) continue
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true
    }
  }
  return {group,solids,update,riders}
}
