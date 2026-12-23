import * as T from 'three'
import {surface} from './materials.js'
import {illuminate} from './light.js'
import {batch} from './geometry.js'
import {random} from './atlas.js'

export function segment([x,z],[a,b]) {
  const len=Math.hypot(a-x,b-z), u=(a-x)/len,v=(b-z)/len
  return {x,z,len,u,v,rot:Math.atan2(-v,u),
    at:(t,d=0)=>[x+u*t-v*d,z+v*t+u*d],
    distance:(X,Z)=>{
      const t=Math.min(len,Math.max(0,(X-x)*u+(Z-z)*v))
      return Math.hypot(X-x-u*t,Z-z-v*t)
    }}
}

export function streetIndex(roads) {
  const all=[], grid=new Map()
  const cell=n=>Math.floor(n/32)
  for(const road of roads) for(let i=1;i<road.p.length;i++) {
    const [a,b]=road.p[i], s=segment(road.p[i-1],road.p[i])
    if(!s.len) continue
    s.road=road
    s.major=['primary','secondary'].includes(road.cls)
    s.walk=['footway','pedestrian','path'].includes(road.cls)
    s.market=road.name==='Soi Wanit 1' && !['footway'].includes(road.cls) && s.z<300
    s.neon=s.walk?0:road.name==='Yaowarat Road'?2:
      /^(Charoen Krung|Ratchawong|Plaeng Nam|Phadung Dao) Road$/.test(road.name)?1:0
    all.push(s)
    for(let x=cell(Math.min(a,s.x)-26);x<=cell(Math.max(a,s.x)+26);x++)
      for(let z=cell(Math.min(b,s.z)-26);z<=cell(Math.max(b,s.z)+26);z++) {
        const id=x*10000+z
        if(!grid.has(id))grid.set(id,[])
        grid.get(id).push(s)
      }
  }
  const near=(x,z)=>grid.get(cell(x)*10000+cell(z))||[]
  function junction(s,x,z,pad) {
    return near(x,z).some(t=>t!==s && t.road.id!==s.road.id &&
      Math.abs(s.u*t.v-s.v*t.u)>.22 && t.distance(x,z)<t.road.w/2+pad)
  }
  return {all,near,junction}
}

export function terrain(group,water,grid,maps) {
  const ground=batch(),river=batch(),walls=batch()
  const extent=1100
  // Independent cutouts allow canals to meet the river without overlapping holes in earcut.
  const mask=document.createElement('canvas')
  mask.width=mask.height=4096
  const ctx=mask.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,4096,4096)
  ctx.translate(2048,2048);ctx.scale(2048/extent,2048/extent)
  ctx.fillStyle='black'
  for(const {p,holes=[]} of water) {
    river.cap(p,-1.5,0x17313b,holes)
    ctx.beginPath()
    for(const ring of [p,...holes]) {
      ctx.moveTo(...ring.at(-1))
      let [x,z]=ring.at(-1)
      for(const [a,b] of ring) {
        ctx.lineTo(a,b)
        walls.quad([x,-1.6,z],[a,-1.6,b],[a,0,b],[x,0,z],0x524b46)
        x=a;z=b
      }
    }
    ctx.fill('evenodd')
  }
  const alphaMap=new T.CanvasTexture(mask)
  alphaMap.generateMipmaps=false;alphaMap.minFilter=T.LinearFilter
  const e=extent
  ground.quad([-e,0,e],[e,0,e],[e,0,-e],[-e,0,-e],0xcec6c2,[0,0,1,1])
  const base={side:T.DoubleSide,vertexColors:true}
  ground.build(group,surface(grid,maps,'terrain',{...base,alphaMap,alphaTest:.5}))
  walls.build(group,new T.MeshLambertMaterial(base))
  river.build(group,new T.MeshPhongMaterial({...base,specular:0x887766,shininess:25}))
}

function asphalt(reflections,grid,maps) {
  return surface(grid,maps,'road',{},shader=>{
    shader.uniforms.beacons={value:reflections.positions}
    shader.uniforms.hues={value:reflections.colors}
    shader.fragmentShader=`
      uniform vec4 beacons[32];
      uniform vec3 hues[32];
    `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float grain=wear(street*73.)-.5;
      float pool=smoothstep(.36,.78,wear(street*.43)+.27*wear(street*2.7));
      roughnessFactor=mix(.77,.13,pool);
      float ripple=wear(street*8.)-.5;
      normal=normalize(normal+mat3(viewMatrix)*vec3(grain,0.,ripple)*.096);
      diffuseColor.rgb*=(1.+.52*grain-.36*pool);
      vec2 ray=street-cameraPosition.xz;
      float dist=max(.01,length(ray));
      vec2 dir=ray/dist;
      float eye=max(.1,cameraPosition.y-.024);
      vec3 streak=vec3(0.);
      for(int i=0;i<32;i++){
        vec2 delta=beacons[i].xy-cameraPosition.xz;
        float along=dot(delta,dir);
        if(along<dist || along>105.) continue;
        float across=dot(delta,vec2(-dir.y,dir.x));
        float width=beacons[i].w+.012*along;
        float lateral=abs(across+width*(.72*ripple+.25*grain))/width;
        if(lateral>1.5) continue;
        float mirror=eye*along/(eye+beacons[i].z);
        float falloff=(dist-mirror)/max(1.4,mirror*.85);
        float power=exp2(-3.5*lateral*lateral-1.25*falloff*falloff);
        streak+=hues[i]*power*(1.-smoothstep(45.,105.,along));
      }
      totalEmissiveRadiance+=min(streak,vec3(1.3))*(.13+.68*pool)*(.83+.76*ripple+.34*grain);
    `)
  })
}

function pier(box) {
  // The mapped jetty runs parallel to the bank, 7.45 m out from shore.
  const deck=segment([-491.8,218.7],[-476.9,224.6])
  const rand=random(172)
  for(let i=0;i<80;i++) {
    const t=(i+.5)*deck.len/80
    for(const offset of [0,-7.4]) {
      const [x,z]=deck.at(t,offset)
      box(x,.014,z,deck.len/80-.009,.06,7.39,deck.rot,rand()<.5?0x87644a:0x73533e)
    }
  }
  for(const d of [-7.5,3.53]) {
    const bays=d<0?[[0,3],[5,8]]:[[0,8]]
    for(const [a,b] of bays) {
      for(let i=a;i<=b;i++) {
        const [x,z]=deck.at(i*deck.len/8,d)
        box(x,.54,z,.14,1.08,.14,deck.rot,0x484b4b)
      }
      const [x,z]=deck.at((a+b)*deck.len/16,d)
      for(const y of [.46,1.05]) box(x,y,z,(b-a)*deck.len/8,.075,.085,deck.rot,0xc4b699)
    }
  }
}

export function streets(group,index,props,glow,lights,grid,maps,add) {
  const asphaltMesh=batch(),paving=batch(),paint=batch()
  const {box}=props
  pier(box)
  for(const s of index.all) {
    const {road,at,len,rot,market,walk,major}=s
    const r=road.w/2
    const rand=random(road.id+Math.floor(s.x*100))
    function strip(mesh,a,b,d,w,y,color) {
      const pt=(t,f)=>{const [x,z]=at(t,f);return [x,y,z]}
      mesh.quad(pt(a,d+w),pt(b,d+w),pt(b,d-w),pt(a,d-w),color)
    }
    const paved=walk||market, y=paved?.012:.024
    const mesh=paved?paving:asphaltMesh, tint=paved?0xdad8d4:0xffffff
    strip(mesh,0,len,0,r,y,tint)
    for(const t of [0,len]) {
      const p=Array.from({length:12},(_,i)=>at(t+r*Math.cos(i*Math.PI/6),r*Math.sin(i*Math.PI/6)))
      mesh.cap(p,y,tint)
    }
    if(market) for(let t=.5;t<len;t+=.55) strip(paving,t-.016,t,0,r,y+.004,0x52454a)
    if(!major&&!market&&!walk) {
      for(let t=5;t<len;t+=26) {
        const [x,z]=at(t,r-.45)
        lights.push({x,z,y:7.2,color:0xffac59,power:11,spill:.43})
        box(x,6.8,z,.45,.18,.58,rot,0x605c4e)
        strip(glow,t-.19,t+.19,r-.45,.25,6.69,0xffc173)
        const [a,b]=at(t,r+.12)
        box(a,3.4,b,.09,6.8,.09,rot,0x383436)
        box(a,6.8,b,.1,.1,1.3,rot,0x383436)
      }
    }
    if(!major) continue
    for(let t=5;t<len;t+=27) {
      const [x,z]=at(t,r*.59)
      box(x,.025,z,.76,.03,.76,rot,0x353332,props.tank)
      box(x,.04,z,.66,.012,.66,rot,0x605856,props.tank)
      for(let k=-2;k<=2;k++) strip(paint,t-.19,t+.19,r*.59+.083*k,.014,.049,0x292728)
    }
    const lanes=Math.max(2,Math.round(road.w/3.1))
    for(let t=1;t<len-1;t+=6) {
      const end=Math.min(len,t+2.6)
      if(index.junction(s,...at(t),3)) continue
      for(let i=1;i<lanes;i++)
        strip(paint,t,end,-r+2*r*i/lanes,.065,.033,!road.oneway&&i*2===lanes?0xf3bd46:0xe4e2d6)
    }
    for(const side of [-1,1]) {
      const n=Math.ceil(len/1.35),step=len/n
      for(let i=0;i<n;i++) {
        const t=(i+.5)*step, [x,z]=at(t,side*(r+.12))
        if(index.junction(s,x,z,1.6)||index.junction(s,...at(t,side*(r+1.8)),1.4)) continue
        const [a,b]=at(t,side*(r+1.12))
        box(a,.055,b,step,.11,1.8,rot,0x958f87)
        strip(paving,i*step,(i+1)*step,side*(r+1.12),.90,.114,0xe1d8cb)
        box(x,.08,z,step,.16,.24,rot,i%2?0xf0e6d8:0xd32324)
      }
      for(let t=6+rand()*8;t<len;t+=23) {
        const [x,z]=at(t,side*(r+.6))
        if(index.junction(s,x,z,1)) continue
        box(x,4.5,z,.18,9,.18,rot,0x515358)
        const [a,b]=at(t,side*(r-.45))
        box(a,8.9,b,.12,.13,2.3,rot,0x696460)
        const [u,v]=at(t,side*(r-1.55))
        box(u,8.82,v,.5,.2,1.2,rot,0x383842)
        glow.quad([u-.21,8.7,v-.45],[u+.21,8.7,v-.45],[u+.21,8.7,v+.45],[u-.21,8.7,v+.45],0xffeac8)
        lights.push({x:u,y:8.3,z:v,color:0xffd4a0,power:46})
      }
      // Cables sag between pole crossarms.
      const spans=Math.ceil(len/21)
      for(let j=0;j<=spans;j++) {
        const [x,z]=at(j*len/spans,side*(r+1.7))
        if(!index.junction(s,x,z,.5)) {
          add(x,z,put=>put('pole',x,.12,z,1,1.24,1,rot))
          box(x,3.65,z,.105,7.3,.105,rot,0x534e48)
          box(x,6.7,z,.12,.12,1.1,rot,0x302c2c)
        }
      }
      for(let i=0;i<spans*5;i++) for(let k=0;k<8;k++) {
        const step=len/(spans*5)
        const [x,z]=at((i+.5)*step,side*(r+1.5+k*.067+.06*Math.sin(i+k)))
        const h=j=>6.75-.118*k-(.3+.18*(k%4))*Math.sin((j%5)*Math.PI/5)
        const rise=h(i+1)-h(i)
        // The long local Z axis points along the street.
        box(x,(h(i)+h(i+1))/2,z,.065,k===3?.13:.055,Math.hypot(step,rise),rot+Math.PI/2,0x090913,undefined,-Math.atan2(rise,step))
      }
    }
  }
  const reflections={
    positions:Array.from({length:32},()=>new T.Vector4()),
    colors:Array.from({length:32},()=>new T.Color(0))
  }
  asphaltMesh.build(group,asphalt(reflections,grid,maps))
  paving.build(group,surface(grid,maps,'paving'))
  paint.build(group,illuminate(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),grid,'paint',shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 grain=floor(districtPos.xz*38.);
      float chip=fract(sin(dot(grain,vec2(12.9898,78.233)))*43758.54);
      diffuseColor.rgb*=.22+.66*smoothstep(.07,.42,chip);
    `)
  }))
  return sources=>{
    let blade=0,shop=16
    for(const {reflection:r,d} of sources) {
      if(d>110**2 || blade===16 && shop===32) break
      if(!r) continue
      const tall=r.low>=5
      if(tall?blade===16:shop===32) continue
      const i=tall?blade++:shop++
      reflections.positions[i].set(r.x,r.z,(r.low+r.high)/2,r.width*(tall?.53:.36))
      const c=reflections.colors[i].set(r.color)
      c.multiplyScalar((tall?.88:.39)/Math.max(c.r,c.g,c.b,.01))
    }
    for(let i=blade;i<16;i++) reflections.colors[i].set(0)
    for(let i=shop;i<32;i++) reflections.colors[i].set(0)
  }
}
