import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {nightSky} from './world/light.js'
import {createWorld} from './world.js'
import {createCollision} from './collision.js'
import {createLandmarks,landmarkBuildingIds} from './landmarks.js'
import {createPlayer} from './player.js'
import {createLife} from './life.js'
import {createTraffic} from './traffic.js'
import {person,batches} from './people.js'
import {MISSIONS,createMissionEngine} from './missions.js'
import {createUI} from './ui.js'

const game=window.__game={ready:false}
const progress=document.getElementById('progress')
const key='yaowarat-nights-v1'
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
function ambience() {
  let ctx
  return {
    muted:false,
    start(){
      if(!window.AudioContext) return
      ctx=new AudioContext()
      const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
      const samples=noise.getChannelData(0)
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
      const street=ctx.createBufferSource(), low=ctx.createBiquadFilter(), volume=ctx.createGain()
      low.frequency.value=510
      street.buffer=noise
      street.loop=true
      volume.gain.value=.135
      street.connect(low).connect(volume).connect(ctx.destination)
      street.start()
      for(const hz of [64,65.2,191]) {
        const motor=ctx.createOscillator(), gain=ctx.createGain()
        motor.frequency.value=hz
        gain.gain.value=.009
        motor.connect(gain).connect(ctx.destination)
        motor.start()
      }
    },
    toggle(){
      this.muted=!this.muted
      if(this.muted) ctx?.suspend()
      else ctx?.resume()
    }
  }
}

function objectives(scene,missions) {
  const pool=batches(scene)
  const gem=new T.OctahedronGeometry(.32)
  const gold=new T.Color(3,1.6,.25), ivory=new T.Color(1.3,1.25,1)
  const transform=new T.Matrix4()
  const actors=MISSIONS.map((m,i)=>person(i+1))
  return (time,pos)=>{
    pool.reset()
    MISSIONS.forEach(({id},i)=>{
      const s=missions.objective(id)
      if(!s) return
      const actor=actors[i], tracked=missions.tracked===id
      if(s.speaker) {
        actor.group.position.set(s.x+.55,0,s.z)
        actor.meet(s.speaker,pos.x-s.x-.55,pos.z-s.z)
        pool.person(actor,actors.length)
      }
      transform.makeRotationY(reduced?0:time).setPosition(s.x,2.6+(reduced?0:.12*Math.sin(time*3)),s.z)
      pool.put(gem,actors.length,tracked?gold:ivory,transform,true)
    })
    pool.flush()
  }
}

function procession(scene,life,missions) {
  const group=new T.Group()
  scene.add(group)
  const pool=batches(group), ball=new T.SphereGeometry(1,12,8), pole=new T.CylinderGeometry(1,1,1,8)
  const carriers=Array.from({length:12},(_,i)=>person(i*6))
  const transform=new T.Matrix4(), base=new T.Matrix4(), tint=new T.Color()
  function part(geo,color,x,y,z,w,h,d) {
    transform.makeScale(w,h,d).setPosition(x,y,z).premultiply(base)
    pool.put(geo,100,tint.set(color),transform)
  }
  let distance=0
  return (dt,time,pos)=>{
    const a=missions.active.dragon
    group.visible=!!a && a.index>=11
    if(!group.visible){distance=0;return}
    const head=life.route(distance)
    const lead=(pos.x-head.x)*Math.sin(head.rotY)+(pos.z-head.z)*Math.cos(head.rotY)
    const speed=T.MathUtils.clamp((lead+15)*.32,0,5.5)
    distance+=dt*speed
    pool.reset()
    for(let i=0;i<36;i++){
      const d=distance-i*.78
      if(d<0) break
      const p=life.route(d,4.25+Math.sin(d*.36)*.56)
      const height=3.05+.41*Math.sin(i*.53-time*3)
      const r=.59*Math.min(1,(37-i)/8)
      base.makeRotationY(p.rotY).setPosition(p.x,height,p.z)
      part(ball,0xe5291f,0,0,0,r,r,.63)
      part(ball,0xffbd32,0,0,.19,r*1.05,r*1.05,.15)
      part(ball,0xff9928,0,r,0,.1,.22,.24)
      if(!i) {
        part(ball,0xdd2716,0,.11,.36,.78,.7,.8)
        part(ball,0xffae31,0,-.16,1,.65,.33,.52)
        for(const side of [-1,1]){
          part(ball,0xfff2cd,side*.45,.35,.84,.26,.26,.23)
          part(ball,0x171223,side*.45,.36,1.04,.11,.13,.09)
          part(ball,0xffce41,side*.43,.84,.14,.11,.54,.1)
          part(ball,0xffe899,side*.51,-.5,1.25,.045,.46,.05)
        }
      }
      if(i%3===0) {
        const actor=carriers[i/3]
        actor.group.position.set(p.x,0,p.z)
        actor.group.rotation.y=p.rotY
        actor.animate('procession',dt,speed)
        pool.person(actor)
        part(pole,0xd9a154,0,(1-height)/2,.32,.038,height-1,.038)
      }
    }
    pool.flush()
  }
}

async function boot(){
  const canvas=document.getElementById('view')
  const context=canvas.getContext('webgl2',{antialias:false})
  if(!context){
    progress.textContent='WebGL 2 is unavailable. Enable hardware acceleration or use a WebGL 2 browser.'
    return
  }
  const renderer=new T.WebGLRenderer({canvas,context})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.02
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.055,2200)
  scene.background=new T.Color(0x0b0811)
  const haze=new T.FogExp2(0x332630,.0046)
  scene.environment=nightSky()
  scene.environmentIntensity=.63
  scene.fog=haze
  const moon=new T.DirectionalLight(0xc2cdf5,.8)
  moon.position.set(-40,70,-23)
  scene.add(moon)
  const composer=new EffectComposer(renderer,new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,samples:4
  }))
  const render=new RenderPass(scene,camera)
  const bloom=new UnrealBloomPass(new T.Vector2(1,1),.15,0,.93)
  // One extreme specular pixel would otherwise bloom into a white ball.
  const glare=bloom.materialHighPassFilter
  glare.fragmentShader=glare.fragmentShader.replace('65504.0','8.0')
  bloom.compositeMaterial.uniforms.bloomFactors.value=[1,.32,.07,0,0]
  composer.addPass(render)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  progress.textContent='Loading the street map and lettering…'
  async function json(name){
    const response=await fetch('./data/'+name+'.json')
    if(!response.ok) throw Error(name+' could not load')
    return response.json()
  }
  const [data,signs]=await Promise.all([json('world'),json('signs'),
    ...[['Thai','NotoSansThai-Bold.ttf'],['Han','SignCJK.otf']].map(async ([name,file])=>{
      document.fonts.add(await new FontFace(name,'url(./vendor/fonts/'+file+')').load())
    })])
  progress.textContent='Building Chinatown…'
  await new Promise(resolve=>requestAnimationFrame(resolve))
  const skipBuildingIds=new Set(landmarkBuildingIds)
  const collision=createCollision({...data,buildings:data.buildings.filter(b=>!skipBuildingIds.has(b.id))})
  const world=await createWorld(data,signs,{skipBuildingIds})
  scene.add(world.group)
  const landmarks=createLandmarks({grid:world.grid,maps:world.maps,illuminate:world.illuminate})
  function solids(boxes=[]) {
    for(const b of boxes) collision.addBox(b.x,b.z,b.hw,b.hd,b.rotY||0)
  }
  solids(world.solids)
  for(const l of landmarks) {
    l.group.position.set(l.x,0,l.z)
    l.group.rotation.y=l.rotY
    scene.add(l.group)
    const c=Math.cos(l.rotY),s=Math.sin(l.rotY)
    for(const b of l.solids) collision.addBox(l.x+c*b.x+s*b.z,l.z-s*b.x+c*b.z,b.hw,b.hd,l.rotY+(b.rotY||0))
  }
  progress.textContent='Setting up the night market…'
  const life=await createLife(data,collision,world.lightAt)
  solids(life.solids)
  const traffic=await createTraffic(data,collision,life.route)
  solids(traffic.solids)
  scene.add(traffic.group)
  const player=await createPlayer(collision,camera,canvas)
  scene.add(player.group,life.group)
  let saved
  try {saved=JSON.parse(localStorage.getItem(key))} catch {}
  const missions=createMissionEngine(saved)
  const [x0,z0,x1,z1]=data.bounds
  if(saved?.version===1 && Number.isFinite(saved.x) && Number.isFinite(saved.z)
    && saved.x>=x0 && saved.x<=x1 && saved.z>=z0 && saved.z<=z1 && !collision.blocked(saved.x,saved.z))
    player.teleport(saved.x,saved.z)
  let saveFailed=false
  function save(){
    try {
      localStorage.setItem(key,JSON.stringify({...missions.serialise(),x:player.position.x,z:player.position.z}))
    } catch {
      if(!saveFailed) ui.toast('Storage unavailable. Progress will last only this session.')
      saveFailed=true
    }
  }
  const markers=objectives(scene,missions), dragon=procession(scene,life,missions)
  const overhead=new T.OrthographicCamera(-1,1,1,-1,.1,3000)
  overhead.up.set(0,0,-1)
  overhead.position.set((x0+x1)/2,1500,(z0+z1)/2)
  overhead.lookAt(overhead.position.x,0,overhead.position.z)
  function resize(){
    const aspect=innerWidth/innerHeight
    const h=Math.max(z1-z0,(x1-x0)/aspect)/2
    Object.assign(overhead,{left:-h*aspect,right:h*aspect,top:h,bottom:-h})
    overhead.updateProjectionMatrix()
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    const ratio=Math.min(devicePixelRatio,1.5)
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth,innerHeight)
    composer.setPixelRatio(ratio)
    composer.setSize(innerWidth,innerHeight)
  }
  resize()
  window.addEventListener('resize',resize)
  const ui=createUI(data,player,missions,ambience(),save)
  window.addEventListener('pagehide',save)
  let time=0,lastSave=0
  function step(dt){
    time+=dt
    player.update(dt)
    world.update(dt,player.position)
    traffic.update(dt,player.position)
    life.update(dt,player.position,traffic.riders)
    missions.update(player.position,dt)
    markers(time,player.position)
    dragon(dt,time,player.position)
    ui.update(dt)
    if(time-lastSave>=4){save();lastSave=time}
  }
  function topDown(on){
    document.body.classList.toggle('overhead',!!on)
    render.camera=on?overhead:camera
    scene.fog=on?null:haze
    bloom.enabled=!on
    composer.render(0)
  }
  function advance(seconds){
    if(!Number.isFinite(seconds)||seconds<0) return
    for(let i=0,n=Math.round(seconds*30);i<n;i++) step(1/30)
    composer.render(0)
  }
  function teleport(x,z){
    player.teleport(x,z)
    step(0)
    composer.render(0)
  }
  step(0)
  composer.render(0)
  Object.assign(game,{collision,ready:true,player,teleport,missions,world,renderer,advance,topDown})
  let previous=performance.now()
  function frame(now){
    const dt=Math.min(.05,(now-previous)/1000)
    previous=now
    ui.events()
    if(!ui.paused){
      step(dt)
      composer.render(dt)
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
boot().catch(error=>{
  console.error(error)
  progress.textContent='Chinatown could not load. Check the local game files, world data and WebGL 2 support, then reload.'
})
