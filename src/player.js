import * as T from 'three'
import {person,lead,loadPeople} from './people.js'

export async function createPlayer(collision,camera,dom) {
  await loadPeople()
  const actor=person(0), {group}=actor, position=group.position, animate=lead(actor)
  const keys=new Set()
  camera.fov=66
  camera.updateProjectionMatrix()
  let yaw=-2.84, pitch=.12, zoom=5.3, dragging=false
  group.rotation.y=yaw
  window.addEventListener('keydown',e=>{if(!e.repeat) keys.add(e.code)})
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',()=>keys.clear())
  dom.addEventListener('pointerdown',e=>{
    dom.setPointerCapture(e.pointerId)
    dragging=true
  })
  dom.addEventListener('lostpointercapture',()=>dragging=false)
  dom.addEventListener('pointermove',e=>{
    if (!dragging) return
    yaw-=e.movementX*.005
    pitch=T.MathUtils.clamp(pitch+e.movementY*.004,-.09,1.2)
  })
  dom.addEventListener('wheel',e=>{
    zoom=T.MathUtils.clamp(zoom+e.deltaY*.006,1.7,10)
    e.preventDefault()
  },{passive:false})
  function teleport(x,z) {
    const [a,b]=collision.resolve(x,z,.35)
    position.set(a,0,b)
  }
  function update(dt) {
    const down=(...codes)=>Number(codes.some(c=>keys.has(c)))
    const forward=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')
    const right=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
    yaw+=(down('KeyQ')-down('KeyR'))*dt*1.95
    const running=down('ShiftLeft','ShiftRight')
    const x=position.x,z=position.z
    if (forward||right) {
      const direction=yaw-Math.atan2(right,forward)
      const delta=direction-group.rotation.y
      group.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-13*dt))
      const stride=(running?5.5:1.8)*dt
      teleport(position.x+Math.sin(direction)*stride,position.z+Math.cos(direction)*stride)
    }
    animate(dt,dt?Math.hypot(position.x-x,position.z-z)/dt:0,running)
    const dx=-Math.sin(yaw)*Math.cos(pitch), dz=-Math.cos(yaw)*Math.cos(pitch)
    let length=zoom
    for(let d=.15;d<=zoom+.15;d+=.15) {
      if(collision.blocked(position.x+dx*d,position.z+dz*d)) {
        length=Math.max(.1,d-.25)
        break
      }
    }
    group.visible=length>.72
    camera.position.set(position.x+dx*length,1.46+Math.sin(pitch)*length,position.z+dz*length)
    camera.lookAt(position.x,1.46+.13*length,position.z)
  }
  teleport(396,349)
  update(0)
  return {group,position,get heading(){return yaw},update,teleport,clear:()=>keys.clear()}
}
