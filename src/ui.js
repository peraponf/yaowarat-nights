import {MISSIONS} from './missions.js'
import {person,batches} from './people.js'

const $=id=>document.getElementById(id)
const title=id=>MISSIONS.find(m=>m.id===id).title
const compass=['N','NE','E','SE','S','SW','W','NW']
const controls='WASD / arrows   Move     ·     Shift   Run\nDrag or Q / R   Turn     ·     Wheel   Zoom\nE   Interact or photograph     ·     U   Sound\nJ   Journal     ·     M   Map     ·     Esc   Pause'
const clock=t=>Math.ceil(t)+' s'

function streetMap(data,player,engine) {
  const [left,top,right,bottom]=data.bounds
  const base=document.createElement('canvas')
  base.width=(right-left)*2
  base.height=(bottom-top)*2
  const ctx=base.getContext('2d')
  ctx.scale(2,2)
  ctx.translate(-left,-top)
  ctx.fillStyle='#211923'
  ctx.fillRect(left,top,right-left,bottom-top)
  function trace(p){
    ctx.beginPath()
    for(const [x,z] of p) ctx.lineTo(x,z)
  }
  for(const [list,color] of [[data.water,'#264959'],[data.buildings,'#392731']]) {
    ctx.fillStyle=color
    for(const o of list){trace(o.p);ctx.fill()}
  }
  const labels=[]
  ctx.lineCap='round'
  for(const r of data.roads) {
    trace(r.p)
    ctx.strokeStyle=r.w>=10?'#bd8660':'#78605b'
    ctx.lineWidth=Math.max(1.7,r.w)
    ctx.stroke()
    if (!r.name) continue
    for(let i=1;i<r.p.length;i++) {
      const [x,z]=r.p[i-1],dx=r.p[i][0]-x,dz=r.p[i][1]-z
      const len=Math.hypot(dx,dz)
      if(len) labels.push({x,z,dx,dz,len,w:r.w,name:r.name})
    }
  }
  labels.sort((a,b)=>b.w-a.w||b.len-a.len)
  function draw(full=false) {
    const canvas=$(full?'atlas':'mini')
    if(full){canvas.width=1500;canvas.height=Math.round(1500*base.height/base.width)}
    const c=canvas.getContext('2d'), w=canvas.width,h=canvas.height
    const scale=full?w/(right-left):2.8
    const ox=full?left:player.position.x-w/(2*scale),oz=full?top:player.position.z-h/(2*scale)
    c.fillStyle='#130f19'
    c.fillRect(0,0,w,h)
    c.drawImage(base,(left-ox)*scale,(top-oz)*scale,base.width*scale/2,base.height*scale/2)
    c.textAlign='center'
    c.font=full?'bold 26px system-ui,Thai':'bold 22px system-ui,Thai'
    c.lineWidth=5
    c.strokeStyle='#18121c'
    c.fillStyle='#fff0d1'
    const used=new Set(), spots=[]
    let closest=Infinity,street=''
    for(const r of labels) {
      const t=Math.max(0,Math.min(1,((player.position.x-r.x)*r.dx+(player.position.z-r.z)*r.dz)/r.len**2))
      const d=Math.hypot(r.x+r.dx*t-player.position.x,r.z+r.dz*t-player.position.z)
      if(!full && d<closest && d<r.w/2+4){street=r.name;closest=d}
      const u=full?.5:Math.max(.1,Math.min(.9,t))
      const x=(r.x+r.dx*u-ox)*scale,y=(r.z+r.dz*u-oz)*scale
      if(used.has(r.name)||x<40||y<35||x>w-40||y>h-35||r.len<10) continue
      if(spots.some(([a,b])=>Math.abs(x-a)<235 && Math.abs(y-b)<90)) continue
      spots.push([x,y])
      used.add(r.name)
      c.save()
      c.translate(x,y)
      c.rotate(Math.atan(r.dz/r.dx))
      c.strokeText(r.name,0,-9,225)
      c.fillText(r.name,0,-9,225)
      c.restore()
    }
    if(!full && $('street').textContent!==street) $('street').textContent=street
    const names=[]
    for(const s of [...Object.keys(engine.active).map(id=>({id,...engine.objective(id)})),...engine.givers]) {
      const id=s.id, available=!engine.active[id]
      const x=(s.x-ox)*scale,y=(s.z-oz)*scale
      if(!full && Math.hypot(x-w/2,y-h/2)>w/2) continue
      c.fillStyle=available?'#98efaf':id===engine.tracked?'#ffcf54':'white'
      c.beginPath()
      c.arc(x,y,11,0,2*Math.PI)
      c.stroke()
      c.fill()
      if(full || available) {
        const a=full?x:Math.max(111,Math.min(w-111,x))
        let b=y-22
        while(names.some(([u,v])=>Math.abs(u-a)<225 && Math.abs(v-b)<30)) b-=31
        names.push([a,b])
        c.strokeText(title(id),a,b,218)
        c.fillText(title(id),a,b,218)
      }
    }
    c.fillStyle='#fff4cb'
    c.fillText('N',w/2,32)
    c.save()
    c.translate((player.position.x-ox)*scale,(player.position.z-oz)*scale)
    c.rotate(Math.PI-player.heading)
    c.beginPath()
    c.moveTo(0,-19)
    c.lineTo(14,14)
    c.lineTo(0,9)
    c.lineTo(-14,14)
    c.closePath()
    c.fillStyle='#80fff1'
    c.stroke()
    c.fill()
    c.restore()
  }
  return draw
}

export function createUI(data,player,engine,sound,save) {
  const draw=streetMap(data,player,engine)
  const pool=batches(player.group.parent), actors=MISSIONS.map((m,i)=>person(i+1))
  let page='title', toastTimer, refresh=0
  const queue=[]
  function toast(message){
    clearTimeout(toastTimer)
    $('toast').textContent=message
    $('toast').hidden=false
    toastTimer=setTimeout(()=>$('toast').hidden=true,3000)
  }
  function events() {
    if(!engine.events.length) return
    for(const e of engine.events.splice(0)) {
      if(e.type==='dialogue'||e.type==='complete') queue.push(e)
      if(e.type==='timeout') toast(title(e.id)+' · Time’s up. Return to retry.')
      if(e.type==='retry') toast('Time starts now')
      if(e.type==='aim') toast('Turn the camera toward the subject')
      if(e.type==='item') toast(e.count+' / '+e.total)
      if(e.type==='step') toast(engine.objective(e.id)?.label||title(e.id))
    }
    save()
    if(!page && queue.length) close()
  }
  function button(text,action) {
    const b=document.createElement('button')
    b.textContent=text
    b.onclick=action
    $('content').append(b)
    return b
  }
  function close(){
    if(queue.length) {
      const e=queue.shift()
      open(e.type,e)
      return
    }
    page=null
    $('veil').hidden=true
    $('hud').hidden=false
    player.clear()
    refresh=0
    $('view').focus()
  }
  function open(name,e){
    page=name
    player.clear()
    $('hud').hidden=true
    $('veil').hidden=false
    $('title').hidden=true
    $('sheet').hidden=false
    $('sheet').dataset.page=name
    $('atlas').hidden=name!=='map'
    $('content').replaceChildren()
    $('kicker').textContent='เยาวราช  /  Yaowarat'
    $('close').textContent='Continue'
    if(name==='journal'){
      $('heading').textContent='Journal'
      for(const m of MISSIONS) {
        const done=engine.completed.includes(m.id), s=engine.objective(m.id)
        if(done){$('content').append('Completed · '+m.title+'\n');continue}
        const b=button((s?'Track':'Start')+' · '+m.title+(s?' — '+s.label:''),()=>{
          engine.start(m.id)
          close()
          events()
        })
        if(m.id===engine.tracked) b.setAttribute('aria-current','true')
      }
      if(engine.tracked) button('Abandon · '+title(engine.tracked),()=>{
        engine.abandon()
        events()
        open('journal')
      })
    } else if(name==='map') {
      $('heading').textContent='Chinatown'
      draw(true)
    } else if(name==='pause'){
      $('heading').textContent='Paused'
      $('content').textContent=controls+'\n\n'
      button(sound.muted?'Enable sound':'Mute sound',()=>{sound.toggle();open('pause')})
    } else if(name==='dialogue'){
      $('kicker').textContent=title(e.id)
      $('heading').textContent=e.speaker
      $('content').textContent=e.line
    } else {
      $('kicker').textContent='Mission complete  /  สำเร็จ'
      $('heading').textContent=title(e.id)
      $('content').textContent=engine.completed.length+' of '+MISSIONS.length+' stories complete'
    }
    ;($('content').querySelector('button')||$('close')).focus()
  }
  $('close').onclick=close
  $('begin').hidden=false
  $('progress').textContent='WASD to walk   ·   E to interact   ·   J for stories'
  $('begin').onclick=()=>{
    sound.start()
    if(!engine.tracked && engine.available.includes('dragon')) {
      engine.start('dragon')
      toast('Walk to the gold marker at Chinatown Gate. Press E to talk to Pim.')
    }
    close()
    events()
  }
  $('begin').focus()
  for(const b of document.querySelectorAll('[data-open]')) b.onclick=()=>open(b.dataset.open)
  window.addEventListener('keydown',e=>{
    if(e.repeat||page==='title'||e.altKey||e.ctrlKey||e.metaKey) return
    const code=e.code
    if(page==='dialogue'||page==='complete'){
      if(code==='KeyE'||code==='Escape') close()
      return
    }
    if(code==='KeyU'){sound.toggle();toast(sound.muted?'Sound off':'Sound on')}
    if(code==='Escape') page?close():open('pause')
    if(code==='KeyJ') page==='journal'?close():open('journal')
    if(code==='KeyM') page==='map'?close():open('map')
    if(!page && code==='KeyE'){engine.interact(player.position,player.heading);events()}
  })
  function update(dt) {
    events()
    refresh-=dt
    pool.reset()
    for(const g of engine.givers) {
      const dx=player.position.x-g.x,dz=player.position.z-g.z
      if(Math.hypot(dx,dz)>85) continue
      const actor=actors[MISSIONS.findIndex(m=>m.id===g.id)]
      actor.group.position.set(g.x-.55,0,g.z)
      actor.meet(g.speaker,dx+.55,dz)
      pool.person(actor,actors.length)
    }
    pool.flush()
    if(refresh>0||page) return
    refresh=.12
    draw()
    const id=engine.tracked, s=engine.objective()
    $('chapter').textContent=s?title(id)+(s.chapter?' / '+s.chapter:''):'เยาวราช'
    $('goal').textContent=s?s.label:'J · Open the journal'
    $('bearing').textContent=''
    $('timer').textContent=Object.entries(engine.active).filter(([,a])=>a.remaining&&!a.retry)
      .map(([key,a])=>(key===id?'':title(key)+' ')+clock(a.remaining)).join(' · ')
    const near=engine.interaction(player.position)
    if(near && near.id!==id) {
      $('bearing').textContent='E · '+(engine.active[near.id]?near.type:'Talk to '+near.speaker+' · Start')+' · '+title(near.id)
      return
    }
    if(!s) return
    const dx=s.x-player.position.x,dz=s.z-player.position.z,d=Math.hypot(dx,dz)
    const direction=compass[(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8]
    const facing=compass[(Math.round((Math.PI-player.heading)*4/Math.PI)%8+8)%8]
    if(d<=4 && s.look) {
      const aim=Math.atan2(s.look[0]-player.position.x,s.look[1]-player.position.z)-player.heading
      $('bearing').textContent=Math.cos(aim)>.88?'E · Photograph':Math.sin(aim)>0?'Q · Turn left':'R · Turn right'
    } else {
      $('bearing').textContent=d<=4 && s.type!=='goto'?
        'E · '+s.type+(s.count?' '+engine.active[id].count+'/'+s.count:''):
        Math.round(d)+' m  ·  '+direction+'  /  Facing '+facing
    }
  }
  return {update,events,toast,get paused(){return !!page}}
}
