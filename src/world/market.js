import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {random} from './atlas.js'
import {illuminate} from './light.js'

const palette=[0xad5550,0xd8b27b,0x647c88,0x85748a,0x53716a,0xe6cfbf,0xb67b67,0x495367,0x958353,0xa7b0a4]
const pick=r=>palette[Math.floor(r()*palette.length)]
const tau=Math.PI*2

// Four fabrics, six kinds of hooked stock, packages, carton and price tags.
function atlas() {
  if(typeof document==='undefined') return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d'),r=random(173)
  function rect(x,y,w,h,color) {
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  function oval(x,y,w,h,color) {
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,tau)
    c.fill()
  }
  function line(color,width,...pts) {
    c.strokeStyle=color
    c.lineWidth=width
    c.beginPath()
    for(const [x,y] of pts)c.lineTo(x,y)
    c.stroke()
  }
  for(let i=0;i<16;i++) {
    c.setTransform(1,0,0,1,256*(i%4),256*Math.floor(i/4))
    const ink='#493d37',cream='#fff5dd'
    if(i<4) {
      rect(0,0,256,256,'#eee9df')
      for(let k=0;k<256;k+=4) {
        rect(k,0,1,256,'#55433023')
        rect(0,k,256,1,'#fff8')
        if(i===1 && k%32===0)rect(k,0,12,256,'#766867')
        if(i===2 && k%32===0)rect(0,k,256,9,'#847366')
      }
      if(i===3)for(let x=16;x<256;x+=32)for(let y=16;y<256;y+=32) {
        for(let a=0;a<tau;a+=tau/5)oval(x+6*Math.cos(a),y+6*Math.sin(a),4,4,'#906e61')
        oval(x,y,3,3,'#fff')
      }
    } else if(i<10) {
      line('#b4a99c',6,[110,22],[110,11],[128,6],[137,14],[128,36],[128,65])
      if(i===4) { // woven sun hat
        oval(128,146,116,90,'#93704b')
        oval(128,140,116,89,cream)
        for(let k=0;k<12;k++)oval(128,133,110-k*4,84-k*3,k%2?'#ecd6a8':'#c1a276')
        oval(128,132,70,61,ink)
        oval(128,115,66,59,'#f9e8bf')
      } else if(i===5) {
        for(const w of [17,7])line(w===17?ink:'#ac9273',w,[70,130],[87,57],[128,36],[168,57],[188,130])
        rect(26,96,204,142,ink)
        rect(33,103,190,124,'#eee0ce')
        rect(33,151,190,8,'#977157')
        rect(111,142,34,25,'#d6ac59')
        for(let k=0;k<2;k++)rect(66+116*k,98,12,37,ink)
      } else if(i===6) {
        for(const s of [-1,1]) {
          oval(128+s*59,65,30,31,'#c49476')
          oval(128+s*58,168,39,23,'#e0bc97')
          oval(128+s*35,215,31,28,'#eed4bc')
        }
        oval(128,171,49,54,'#aa5653')
        oval(128,103,75,64,'#ffe1bd')
        for(const s of [-1,1])oval(128+s*30,96,7,10,ink)
        oval(128,127,31,22,'white')
        oval(128,117,12,8,ink)
      } else if(i===7) {
        rect(38,36,180,201,cream)
        for(let y=75;y<229;y+=54)for(let x=82;x<200;x+=91) {
          for(const s of [-1,1])oval(x+s*17,y,19,21,y===129?'#bba4a4':'#b45454')
          oval(x,y,9,12,'#ffcd74')
        }
      } else if(i===8) {
        for(const x of [77,178]) {
          oval(x,138,45,106,ink)
          oval(x,133,43,102,cream)
          line('#957163',14,[x-34,137],[x,79],[x+34,137])
          oval(x,184,17,8,'#ba8472')
        }
      } else {
        rect(42,38,172,203,'#efede1')
        for(let x=58;x<200;x+=24) {
          rect(x,70,17,146,x%48===10?'#b93a31':'#44698a')
          rect(x,70,17,38,ink)
        }
      }
    } else if(i===10 || i===11) {
      rect(0,0,256,256,i===10?'#d5bd98':'#eee7df')
      if(i===10)for(let k=0;k<420;k++)oval(r()*246+5,r()*200+29,5,8,r()<.5?'#966336':'#c08955')
      for(let y of [5,12,19,228,234,241])rect(0,y,256,3,'#fffa')
      for(let x of [11,32,203,215])line('#fff9',7,[x,23],[x+20,90],[x+6,178],[x+16,227])
      rect(53,81,150,84,cream)
      rect(53,81,150,18,'#a8423d')
      c.fillStyle=ink;c.font='bold 32px Thai, sans-serif';c.fillText(i===10?'อบแห้ง':'สินค้า',72,143,115)
    } else if(i===12) {
      rect(0,0,256,256,'#b88956')
      rect(109,0,37,256,'#d9b685')
      rect(124,0,3,256,'#856747')
      rect(24,100,98,69,cream)
      for(let k=30;k<110;k+=4)rect(k,111,r()*4,32,ink)
      c.fillStyle=ink;c.font='bold 40px sans-serif';c.fillText('↑↑',175,222)
    } else {
      rect(0,0,256,256,i===14?'#fff2ae':cream)
      c.translate(128,128);c.rotate(-.07)
      c.textAlign='center';c.fillStyle='#253859';c.font='italic 52px Thai, sans-serif'
      c.fillText('ขายส่ง',0,-43,215)
      c.fillStyle='#b12b23';c.font='italic bold 130px cursive'
      c.fillText(['20.-','59.-','100'][i-13],0,78,217)
      line('#b12b23',5,[-96,98],[105,90])
    }
    c.setTransform(1,0,0,1,256*(i%4),256*Math.floor(i/4))
    for(let j=0;j<1300;j++) {
      c.globalCompositeOperation='source-atop'
      rect(r()*254,r()*254,2,2,'#32180516')
    }
    c.globalCompositeOperation='source-over'
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

function model() {
  const parts=[]
  function add(g,x,y,z,tint,tile=0) {
    const {uv}=g.attributes,c=new T.Color(tint),colors=[]
    for(let i=0;i<uv.count;i++) {
      uv.setXY(i,(tile%4+.02+.96*uv.getX(i))/4,(3-Math.floor(tile/4)+.02+.96*uv.getY(i))/4)
      colors.push(c.r,c.g,c.b)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    parts.push(g.translate(x,y,z))
  }
  const box=(x,y,z,w,h,d,c,i)=>add(new T.BoxGeometry(w,h,d),x,y,z,c,i)
  return {add,box,finish:()=>mergeGeometries(parts)}
}

function cloth(w,h,n,m,deform) {
  const g=new T.PlaneGeometry(w,h,n,m),p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,...deform(p.getX(i),p.getY(i)))
  g.computeVertexNormals()
  return g
}

function stall(trade) {
  const r=random(56+trade),{add,box,finish}=model(),steel=0x857972
  const wrap=model()
  box(0,.925,0,2.64,.085,.98,0x876248)
  const skirt=pick(r)
  for(const s of [-1,1]) {
    box(s*1.27,.46,0,.055,.87,.92,skirt)
    box(s*1.28,1.62,-.43,.043,3.24,.043,steel)
  }
  add(cloth(2.6,.84,72,3,(x,y)=>[x,y+.018*Math.sin(x*13),(.026-y*.021)*Math.sin(39*x)+.011*Math.cos(x*15+y)]),0,.46,.433,skirt,trade%3)
  // Stockroom shelves stay inside the back edge of the original counter.
  box(0,2.09,-.47,2.54,2.24,.035,0x443b34)
  for(let j=0;j<5;j++) {
    const y=1+j*.437
    box(0,y,-.337,2.53,.037,.279,steel)
    for(let i=-4;i<=4;i++) {
      const h=.23+r()*.16,carton=r()<.24
      box(i*.275,y+.02+h/2,-.34,.259,h,.21,carton?0xffffff:pick(r),carton?12:trade===4?10:11)
    }
  }
  for(let i=-10;i<=10;i++)box(i*.125,2.06,-.184,.009,2.06,.009,steel)
  for(let j=0;j<15;j++)box(0,1.13+j*.137,-.17,2.53,.009,.009,steel)
  for(let i=-4;i<=4;i++) {
    const x=.274*i
    if(trade===0 && i<0) {
      for(let j=0;j<2;j++) {
        const h=.48+r()*.35,z=.004+j*.28
        add(new T.CylinderGeometry(.123,.123,h,10),x,.97+h/2,z,pick(r),1+Math.floor(r()*3))
        add(new T.RingGeometry(.032,.116,10).rotateX(-Math.PI/2),x,.971+h,z,0xe4cbac)
      }
    } else if(trade===0 || trade===5) {
      for(let j=0;j<4+i%3;j++)
        box(x+r()*.018,.999+j*.061,.13,.25,.059,.48,pick(r),trade===5?11:j%4)
    } else {
      for(let j=0;j<3;j++) {
        const h=.21+r()*.14+j*.083
        // Crimped clear film sits proud of the product and catches the tube light.
        wrap.add(cloth(.25,h,4,3,(u,v)=>[u,v,.005*Math.sin(46*u+8*v)-.012*(2*u/.25)**2]),
          x,.97+h/2,.484-j*.19,0xffffff,11)
        const packet=new T.BoxGeometry(.245,h,.163,1,2,1),p=packet.attributes.position
        for(let k=0;k<p.count;k++)if(p.getY(k)>0)p.setZ(k,p.getZ(k)*.24)
        packet.computeVertexNormals()
        add(packet.rotateY(r()*.09),x,.97+h/2,.372-j*.19,trade===4?0xffffff:pick(r),trade===4?10:11)
        if(trade!==4)add(new T.PlaneGeometry(.19,h*.86).rotateX(-.14),x,.97+h/2,.463-j*.19,pick(r),[4,5,6,7,8,9][trade])
      }
    }
  }
  for(const s of [-1,1])add(new T.PlaneGeometry(.287,.195).rotateZ(s*.06),s*.77,.86,.489,0xffffff,13+(trade+(s+1)/2)%3)
  return {body:finish(),film:trade>0 && trade<5 ? wrap.finish() : null}
}

function hooks(trade) {
  const {add,box,finish}=model(),r=random(trade+246)
  for(let j=0;j<2;j++) {
    const y=2.58+j*.364
    box(0,y+.17,-.09,2.59,.018,.024,0x706151)
    for(let i=-4;i<=4;i++) {
      const x=i*.28
      box(x,y+.17,-.09,.013,.013,.19,0xb2a996)
      const tile=trade===4?10:trade===1 && !j?8:4+trade
      add(new T.PlaneGeometry(.269,.356).rotateZ(r()*.12-.06).rotateY(r()*.32-.16),
        x,y,.012,tile===10?0xffffff:pick(r),tile)
    }
  }
  return finish()
}

function awning(kind) {
  const {add,box,finish}=model()
  if(kind===2) {
    box(0,3.37,0,.037,.61,.037,0x6a5142)
    box(0,3.115,-.21,.037,.04,.47,0x6a5142)
    const g=new T.CylinderGeometry(.05,1.56,.62,24,3,true),p=g.attributes.position
    for(let i=0;i<p.count;i++)if(i%25%3)p.setY(i,p.getY(i)-.065)
    g.computeVertexNormals()
    add(g,0,3.42,0,0xffffff,0)
    for(let i=0;i<8;i++) {
      const a=i*tau/8
      add(new T.BoxGeometry(.019,.021,1.67).rotateX(.38).rotateY(a),
        .79*Math.sin(a),3.39,.79*Math.cos(a),0x746758)
    }
  } else {
    add(cloth(3.36,2.48,32,10,(x,z)=>[x,
      .19*z-.22*Math.cos(x*.935)-.08*Math.cos(z*1.27)+.024*Math.sin(18*x+z*2),z]),
      0,3.67,.36,0xffffff,kind)
  }
  box(0,3.13,-.43,2.61,.036,.04,0x64584a)
  return finish()
}

function fixtures(lit) {
  const {add,box,finish}=model()
  const height=x=>2.81+.11*x*x
  if(lit)box(0,2.96,0,1.88,.048,.064,0xfff2da)
  else box(0,3.016,0,1.98,.063,.117,0x92887f)
  for(let i=-3;i<=3;i++) {
    const x=i*.51,y=height(x)
    if(lit)add(new T.SphereGeometry(.055,6,4),x,y-.093,.76,0xffca7e)
    else {
      box(x,y-.036,.76,.043,.071,.043,0x453a33)
      if(i<3)add(new T.BoxGeometry(.53,.015,.015).rotateZ(Math.atan2(height(x+.51)-y,.51)),
        x+.255,(y+height(x+.51))/2,.76,0x413833)
    }
  }
  return finish()
}

export function sampeng(group,grid,index,lights,collision) {
  const solids=[],locations=Array.from({length:10},()=>[])
  for(const s of index.all) {
    if(!s.market)continue
    const {at,len,rot}=s,r=random(s.road.id+Math.round(s.x))
    for(let t=1.65;t<len-1.3;t+=3.35) {
      const [x,z]=at(t)
      if(index.junction(s,x,z,1.5))continue
      const kind=r()<.61?Math.floor(r()*2):2
      locations[9].push({x,z,rot})
      lights.push({x,y:2.81,z,color:0xffdfae,power:7})
      for(const side of [-1,1]) {
        const [a,b]=at(t,side*1.51)
        if(index.near(a,b).some(q=>q.market&&q!==s&&q.distance(a,b)<2.36))continue
        if(collision.blocked(a,b,.29))continue
        solids.push({x:a,z:b,hw:1.32,hd:.49,rotY:rot})
        const pose={x:a,z:b,rot:rot+(side>0?Math.PI:0)}
        locations[Math.floor(r()*6)].push(pose)
        locations[6+kind].push({...pose,color:pick(r)})
      }
    }
  }
  const map=atlas()
  const material=roughness=>illuminate(new T.MeshStandardMaterial({
    map,vertexColors:true,side:T.DoubleSide,alphaTest:.42,roughness
  }),grid)
  const dry=material(.86),plastic=material(.34),lamp=material(.38)
  const cellophane=material(.14)
  cellophane.transparent=true
  cellophane.depthWrite=false
  cellophane.side=T.FrontSide
  cellophane.opacity=.21
  cellophane.alphaTest=0
  lamp.emissive.set(0xffbe79)
  const batches=[]
  function batch(name,geometry,mat,poses) {
    const mesh=new T.InstancedMesh(geometry,mat,poses.length)
    mesh.name=name
    mesh.count=0
    mesh.frustumCulled=false
    group.add(mesh)
    batches.push({mesh,poses})
  }
  for(let i=0;i<6;i++) {
    const {body,film}=stall(i)
    batch('stall',body,i===4?plastic:dry,locations[i])
    if(film)batch('film',film,cellophane,locations[i])
    batch('overhead',hooks(i),plastic,locations[i])
  }
  for(let i=0;i<3;i++)batch('overhead',awning(i),i===1?plastic:dry,locations[6+i])
  batch('overhead',fixtures(false),dry,locations[9])
  batch('overhead',fixtures(true),lamp,locations[9])
  const matrix=new T.Matrix4(),color=new T.Color()
  function update(x,z) {
    for(const {mesh,poses} of batches) {
      mesh.count=0
      for(const p of poses) {
        if((x-p.x)**2+(z-p.z)**2>60**2)continue
        if(p.color)mesh.setColorAt(mesh.count,color.set(p.color))
        mesh.setMatrixAt(mesh.count++,matrix.makeRotationY(p.rot).setPosition(p.x,0,p.z))
      }
      mesh.visible=mesh.count>0
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
  return {solids,update}
}
