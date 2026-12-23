const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
const cell=n=>Math.floor(n/16)

function nearest(x,z,[a,b],[c,d]) {
  const u=c-a, v=d-b
  const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
  const dx=x-a-u*t, dz=z-b-v*t
  return [dx,dz,dx*dx+dz*dz]
}

// Even-odd across all contours also makes courtyards walkable.
function contact(x,z,r,rings) {
  let inside=false, best=Infinity, nx=0,nz=0
  for(const p of rings) {
    let a=p.at(-1)
    for(const b of p) {
      if((a[1]>z)!==(b[1]>z) && x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])) inside=!inside
      const [dx,dz,d2]=nearest(x,z,a,b)
      if(d2<best) { best=d2; nx=dx; nz=dz }
      a=b
    }
  }
  const d=Math.sqrt(best)
  if(!inside && d>r) return
  const scale=(inside?-1:1)*(r+0.00001+(inside?d:-d))/(d||1)
  return [nx*scale,nz*scale]
}

export function createCollision({bounds,buildings=[],roads=[],water=[]}) {
  const [left,top,right,bottom]=bounds
  const grid=new Map(), bridges=[]
  function insert({p,holes=[]},wet=false) {
    const xs=p.map(v=>v[0]), zs=p.map(v=>v[1])
    const item={rings:[p,...holes],wet}
    for(let i=cell(Math.min(...xs));i<=cell(Math.max(...xs));i++)
      for(let j=cell(Math.min(...zs));j<=cell(Math.max(...zs));j++) {
        const key=i*65536+j
        if(!grid.has(key)) grid.set(key,[])
        grid.get(key).push(item)
      }
  }
  for(const b of buildings) insert(b)
  for(const w of water) insert(w,true)
  for(const {p,w,bridge} of roads) if(bridge)
    for(let i=1;i<p.length;i++) bridges.push([p[i-1],p[i],w/2])

  function addBox(x,z,hw,hd,rotY=0) {
    const c=Math.cos(rotY),s=Math.sin(rotY)
    insert({p:[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v])})
  }

  function hit(x,z,r) {
    const dx=clamp(x,left+r,right-r)-x, dz=clamp(z,top+r,bottom-r)-z
    if(dx||dz) return [dx,dz]
    for(let i=cell(x-r);i<=cell(x+r);i++) for(let j=cell(z-r);j<=cell(z+r);j++) {
      const items=grid.get(i*65536+j)
      if(!items) continue
      for(const {rings,wet} of items) {
        const push=contact(x,z,r,rings)
        if(!push) continue
        if(!wet) return push
        // Over water the closest free surface can be a bridge, not the bank.
        let correction=push, best=Math.hypot(...push)
        for(const [a,b,w] of bridges) {
          if(w<r) continue
          const [u,v,d2]=nearest(x,z,a,b)
          const d=Math.sqrt(d2), gap=d-(w-r)
          if(gap<=0) { correction=null; break }
          if(gap<best) {
            best=gap
            const scale=-(gap+.00001)/d
            correction=[u*scale,v*scale]
          }
        }
        if(correction) return correction
      }
    }
  }
  const blocked=(x,z,r=0)=>!!hit(x,z,r)

  // Three-argument calls track a single walker. Independent walkers may
  // supply their previous coordinates explicitly. Long jumps are teleports.
  let lastX,lastZ
  function resolve(x,z,r,fromX=lastX,fromZ=lastZ) {
    const distance=Math.hypot(x-fromX,z-fromZ)
    const walk=distance<=1 && !blocked(fromX,fromZ,r)
    let a=walk?fromX:x,b=walk?fromZ:z
    const steps=walk?Math.max(1,Math.ceil(distance/clamp(r/2,0.01,0.1))):1
    const dx=(x-a)/steps,dz=(z-b)/steps
    for(let i=0;i<steps;i++) {
      let u=a+dx,v=b+dz
      for(let j=0;j<8;j++) {
        const push=hit(u,v,r)
        if(!push) break
        if(walk && Math.hypot(...push)>Math.hypot(dx,dz)+.0001) break
        u+=push[0]; v+=push[1]
      }
      if(!blocked(u,v,r)) { a=u; b=v }
    }
    lastX=a; lastZ=b
    return [a,b]
  }
  return {resolve,blocked,addBox}
}
