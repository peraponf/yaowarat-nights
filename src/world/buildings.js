import * as T from 'three'
import {batch,chunk} from './geometry.js'
import {random} from './atlas.js'
import {segment} from './streets.js'

import {surface,glass} from './materials.js'
import {furnish} from './bays.js'

const choose=(rand,list)=>list[Math.floor(rand()*list.length)]
const steel=0x343038
const height=([x,z],y)=>[x,y,z]
const palette=[0xffefd6,0xffe49b,0xbfe3cd,0xf2babb,0xc4c3bd,0xb1d3ec,0xbbb2a4]

function frontage(index,s,x,z) {
  let nearest=null,best=Infinity
  for(const r of index.near(x,z)) {
    const t=Math.max(0,Math.min(r.len,(x-r.x)*r.u+(z-r.z)*r.v))
    const [a,b]=r.at(t)
    const d=Math.hypot(a-x,b-z)
    if(d>r.road.w/2+14 || (b-z)*s.u-(a-x)*s.v<.64*d) continue
    const cost=d-r.road.w/2-r.neon*3
    if(cost<best) {best=cost;nearest=r}
  }
  return nearest
}

function pitched(mesh,p,h,rust) {
  const [a,b,c,d]=p.map(v=>height(v,h))
  const peak=(u,v)=>[(u[0]+v[0])/2,h+1.65,(u[2]+v[2])/2]
  const l=peak(a,b),r=peak(d,c)
  mesh.quad(a,b,l,l,0x826357);mesh.quad(d,c,r,r,0x826357)
  for(const [u,v] of [[a,d],[b,c]]) {
    const n=Math.hypot(l[0]-u[0],l[2]-u[2])/3
    mesh.quad(u,v,r,l,0xffffff,[0,0,Math.hypot(u[0]-v[0],u[2]-v[2])/3,n],rust?9:7)
  }
}

export function buildings(group,data,skip,index,props,atlas,lights,collision,grid,maps,add) {
  const panes=batch(),lamps=batch()
  const chunks=new Map(), signs=batch(), tubes=batch(), blades=[]
  const {box,tank}=props
  for(const b of data.buildings) {
    if(skip.has(b.id)) continue
    const {p,h,levels,holes=[]}=b
    const rand=random(b.id),key=chunk(...p[0])
    if(!chunks.has(key)) chunks.set(key,batch())
    const mesh=chunks.get(key)
    const tint=choose(rand,palette), layer=choose(rand,[0,1,1,0,3,4])
    const phase=rand()*6
    const pitch=levels<=4 && p.length===4 && !holes.length && rand()<.52
    if(pitch) pitched(mesh,p,h,rand()<.6)
    else {
      mesh.cap(p,h,choose(rand,[0xaaa493,0x938b7f,0x848484]),holes)
      const x=p.reduce((s,v)=>s+v[0],0)/p.length,z=p.reduce((s,v)=>s+v[1],0)/p.length
      if(!holes.length && rand()<.67 && collision.blocked(x,z)) {
        const rot=segment(p[0],p[1]).rot
        box(x,h+.88,z,1.24,1.76,1.24,rot,0x8999a1,tank)
        box(x,h+1.8,z,1.3,.16,1.3,rot,steel,tank)
        if(rand()<.44) box(x+1.8,h+1,z,2.1,2,2.3,rot,0x706c69)
      }
    }

    for(const ring of [p,...holes]) {
      const area=ring.reduce((sum,[x,z],i)=>{
        const [a,b]=ring[(i+1)%ring.length]
        return sum+x*b-a*z
      },0)
      const q=(area>0)===(ring===p)?ring.slice().reverse():ring
      for(let i=0;i<q.length;i++) {
        const s=segment(q[i],q[(i+1)%q.length])
        const {len,rot,at}=s
        if(len<.01) continue
        const [cx,cz]=at(len/2)
        if(!pitch && len>1) box(cx,h+.19,cz,len,.38,.16,rot,0x837b75)
        const n=Math.max(1,Math.round(len/4)),w=len/n
        for(let j=0;j<n;j++) {
          const t=(j+.5)*w,[x,z]=at(t)
          const road=w>1.55 && ring===p && frontage(index,s,x,z)
          const front=road&&!collision.blocked(...at(t,.52))
          const neon=front?road.neon:0
          const detailed=front&&(road.road.name||road.market||road.major)
          const row=front?random(road.road.id+Math.floor(((x*road.u+z*road.v)+20)/44)*131)():0
          const style=neon&&rand()<.17?4:row<.25?0:row<.6?1:row<.86?2:3
          const lit=detailed&&(style===4||rand()<(neon?.78:.37))
          const kind=style===4?0:rand()<.8?1:2
          const paint=tint
          const point=(u,y,d=0)=>height(at(t+u,d),y)
          function wall(l,r,y,Y,d=0,c=paint,m=layer) {
            mesh.quad(point(l,y,d),point(r,y,d),point(r,Y,d),point(l,Y,d),c,
              [phase+(t+l)/4,y/4,phase+(t+r)/4,Y/4],m)
          }
          const L=-w/2,R=w/2
          if(!detailed) {
            wall(L,R,0,h)
            // Plain walls still get shutters and windows where they are not party walls.
            if(w>2.2 && !collision.blocked(...at(t,.5))) {
              if(rand()<.6) wall(-w*.4,w*.4,.02,2.9,.03,0xcfcac2,rand()<.6?5:6)
              for(let k=1;k<levels;k++) {
                const y=4+(k-1)*3.3,a=w*.27
                wall(-a-.1,a+.1,y+.6,y+2.35,.03,0xe9e2d4,0)
                panes.quad(point(-a,y+.7,.05),point(a,y+.7,.05),point(a,y+2.25,.05),
                  point(-a,y+2.25,.05),rand()<.2?choose(rand,[0xffc57a,0xffe0ae,0xbddfff]):0x283442,[0,0,1,1])
              }
            }
            continue
          }
          const back=lit?-1.32:-.85
          wall(L,R,0,3.3,back,lit?style===4?0xc4231a:0xffe3bd:0xf1e2d4,lit?1:rand()<.72?5:6)
          for(const u of [L,R]) mesh.quad(point(u,0),point(u,0,back),point(u,3.3,back),
            point(u,3.3),paint,[0,0,.35,.9],layer)
          for(const y of [0.015,3.3]) mesh.quad(point(L,y),point(R,y),point(R,y,back),
            point(L,y,back),0xd3beaa,[0,0,w/3,.35],2)
          wall(L,R,3.3,4,0,style===4?0x9c1a1a:paint)
          if(lit) {
            lamps.quad(point(-w*.36,3.22,-.27),point(w*.36,3.22,-.27),
              point(w*.36,3.22,-.39),point(-w*.36,3.22,-.39),kind===2?0xc9faff:0xffe8b2)
            lights.push({x,z,y:2.72,color:kind===2?0xb6f4ff:kind?0xffdca1:0xffb753,
              power:kind?8:10,spill:kind?.5:.6})
          }
          const a=w*(style===3?.4:.29)
          for(let k=1;k<levels;k++) {
            const y=4+(k-1)*3.3,d=k<=4?-.18:0
            wall(L,R,y,y+.69)
            wall(L,R,y+2.54,y+3.3)
            wall(L,-a,y+.69,y+2.54)
            wall(a,R,y+.69,y+2.54)
            const c=rand()<.24?choose(rand,[0xffc57a,0xffe0ae,0xbddfff]):0x283442
            panes.quad(point(-a,y+.69,d),point(a,y+.69,d),point(a,y+2.54,d),
              point(-a,y+2.54,d),c,[0,0,1,1])
            if(d) {
              for(const u of [-a,a]) mesh.quad(point(u,y+.69),point(u,y+.69,d),
                point(u,y+2.54,d),point(u,y+2.54),paint,[0,0,.06,.5],layer)
              for(const Y of [y+.69,y+2.54]) mesh.quad(point(-a,Y),point(a,Y),
                point(a,Y,d),point(-a,Y,d),paint,[0,0,a*.5,.06],layer)
            }
          }
          const awning=Math.hypot(x-127,z+138)>10?choose(rand,[0,1,1,2]):0
          if(awning===2) mesh.quad(point(L,2.9,1.3),point(R,2.9,1.3),point(R,3.3),
            point(L,3.3),0xd6dddd,[0,0,w/2,.6],rand()<.72?7:8)
          const seed=b.id+i*539+j
          add(x,z,put=>furnish(put,s,t,w,h,levels,style,lit,seed,awning))
          function part(d,y,width,H,depth,c,offset=0,tilt=0) {
            const [a,b]=at(t+offset,d)
            box(a,y,b,width,H,depth,rot,c,undefined,tilt)
          }
          if(neon||lit&&rand()<.45) {
            const id=lit?choose(rand,[[0,1],[2,3,6,7,11,14],[5]][kind]):Math.floor(rand()*atlas.horizontal.length)
            const board=atlas.horizontal[id] || atlas.horizontal[0]
            const [X,Z]=at(t,.2)
            if(lit || neon) lights.push({x:X,z:Z,y:3.8,color:board.color,power:0,
              reflection:{x:X,z:Z,width:w,low:3.03,high:3.91,color:board.color}})
            const a=at(t-w*.48,.18),b=at(t+w*.48,.18)
            part(.08,3.47,w*.98,.96,.17,style===4?0xffb62f:steel)
            signs.quad(height(a,3.03),height(b,3.03),height(b,3.91),height(a,3.91),lit?0xf5f5f5:0xbcbcbc,board.uv)
          }
          const corridor=neon===2 && x>=-240 && x<=300
          if(!neon || !corridor && rand()>(neon===2?.55:.19)) continue
          const width=1.5+rand()*1.5,start=.7+rand()*.3,end=start+width
          const low=5+rand()*Math.min(5,h*.36),high=low+Math.min(14,Math.max(5,width*(3+rand()*2)))
          const [X,Z]=at(t,(start+end)/2)
          if(blades.some(([a,b])=>Math.hypot(X-a,Z-b)<(corridor?3.7:neon===2?6:10))) continue
          // Overlapping test discs cover the full depth of the projecting frame.
          let clear=true
          for(let d=.25;d<end+.21;d+=.22)
            if(collision.blocked(...at(t,d),.21)) {clear=false;break}
          if(!clear) continue
          const neighbors=blades.filter(([a,b])=>Math.hypot(X-a,Z-b)<12)
          const choices=atlas.vertical.filter(v=>!neighbors.some(n=>n[2]===v.color))
          const board=choose(rand,choices.length?choices:atlas.vertical)
          blades.push([X,Z,board.color])
          part((start+end)/2,(low+high)/2,.31,high-low+.14,width+.12,steel)
          for(const y of [low+.25,(low+high)/2,high-.25]) {
            part(end/2,y,.18,.16,end,steel)
            part(start/2,y+.36,.09,.09,Math.hypot(start,.72),steel,0,Math.atan2(.72,start))
          }
          part(.19,(Math.min(h,low)+high)/2,.18,high-Math.min(h,low),.2,steel)
          for(const side of [-1,1]) {
            // Four-sided luminous tubes raised off the face.
            const tube=(d,y,vertical,length)=>{
              if(rand()<.085) return
              function point(i,f) {
                const angle=i*Math.PI/2
                const r=.035*Math.sin(angle)
                return height(at(t+side*(.215+.035*Math.cos(angle)),d+(vertical?r:f)),y+(vertical?f:r))
              }
              for(let k=0;k<4;k++) tubes.quad(point(k,0),point(k,length),point(k+1,length),point(k+1,0),
                board.color==='#ffc51a'?0xff2110:0xffdf76)
            }
            for(const d of [start,end]) tube(d,low,true,high-low)
            for(const y of [low,high]) tube(start,y,false,width)
            const a=at(t+side*.17,side>0?end:start),b=at(t+side*.17,side>0?start:end)
            signs.quad(height(a,low),height(b,low),height(b,high),height(a,high),choose(rand,[0xffffff,0xdddddd,0xf4f4f4]),board.uv)
          }
          const [bx,bz]=at(t,end+.55)
          lights.push({x:bx,y:low+.35,z:bz,color:board.color,power:38,
            reflection:{x:X,z:Z,width,low,high,color:board.color}})
        }
      }
    }
  }
  const material=surface(grid,maps,'wall')
  panes.build(group,glass(grid))
  lamps.build(group,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,color:new T.Color(1.5,1.5,1.5)}))
  for(const mesh of chunks.values()) mesh.build(group,material)
  tubes.build(group,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:new T.Color(1.5,1.5,1.5)}))
  signs.build(group,new T.MeshBasicMaterial({map:atlas.map,vertexColors:true,side:T.DoubleSide,color:new T.Color(.88,.88,.88)}))
}
