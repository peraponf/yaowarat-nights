import {random} from './atlas.js'

const steel=0x37383a, ivory=0xf7e8c2, gold=0xffbf38
const stock=[0xffbe46,0xd64226,0xf5e6ce,0x5eb998,0x4686a2]
const shutters=[0x287267,0x673832,0x506879,0x766951]

// Local X runs along the shopfront, positive depth points to the street.
export function furnish(put,s,t,w,h,levels,style,open,seed,awning) {
  const rand=random(seed), rot=s.rot, trim=style===4?gold:style===3?0x99b0bb:ivory
  const wood=shutters[Math.floor(rand()*4)]
  function part(x,y,d,W,H,D,c,roll=0,pitch=0) {
    const [a,b]=s.at(t+x,d)
    put(null,a,y,b,W,H,D,rot,c,roll,pitch)
  }
  function model(name,x,y,d,scale=1,yaw=0) {
    const [a,b]=s.at(t+x,d)
    put(name,a,y,b,scale,scale,scale,rot+yaw)
  }
  function plant(x,y,d) {
    part(x,y+.13,d,.29,.26,.28,0xa04830)
    part(x,y+.26,d,.33,.065,.32,0xcc744e)
    for(let i=-2;i<=2;i++) part(x+i*.06,y+.43+rand()*.12,d+rand()*.12,.11,.41,.12,
      i%2?0x749337:0x30613d,-i*.51)
  }
  const [cx,cz]=s.at(t,-.26)
  put('contact',cx,.031,cz,w*1.53,1,1.9,rot)
  const left=-w*.46
  part(left,h/2,.06,.22,h,.24,trim)
  part(left+.16,h*.48,.17,.063,h*.96,.074,0x776c62)
  part(left+.25,1.65,.15,.25,.37,.17,0x635d52)
  part(left+.25,1.71,.25,.14,.11,.04,0xb8b8ab)
  for(const side of [-1,1]) {
    part(side*w*.43,1.64,-.48,.15,3.28,.98,open?trim:steel)
    for(let i=0;i<4;i++) part(side*(w*.404-i*.046),1.6,-.12-i%2*.06,.044,3.2,.14,wood)
  }
  if(open) {
    const red=style===4
    for(let i=0;i<3;i++) {
      const y=.73+i*.68
      part(0,y,-1.08,w*.76,.06,.34,red?gold:ivory)
      for(let j=-4;j<=4;j++) {
        const H=.14+rand()*.29
        part(j*w*.079,y+H/2,-1.04,w*.058,H,.18,red?gold:stock[Math.floor(rand()*5)])
      }
    }
    part(.08*w,.48,-.38,w*.58,.95,.54,red?0xb30f12:wood)
    part(.08*w,.99,-.38,w*.61,.065,.58,red?gold:ivory)
    for(let i=-3;i<4;i++) part(.08*w+i*w*.075,1.08,-.37,w*.054,.13,.27,red?gold:stock[(i+3)%5])
    model(rand()<.5?'chair':'stool',-w*.29,.05,-.45,.85,.26)
  } else if(rand()<.52) {
    const x=w*.23
    for(let i=0;i<3;i++) model('crate',x,.02+i*.341,-.38,1,i*.12)
    if(rand()<.42) model('bin',-x,.02,-.41,.85)
  } else if(rand()<.17) {
    // Spirit house on a plinth inside the shutter recess.
    part(0,.54,-.39,.19,1.08,.19,ivory)
    part(0,1.1,-.39,.8,.09,.58,gold)
    part(0,1.34,-.4,.44,.43,.36,0xba1c13)
    part(0,1.32,-.21,.18,.32,.04,gold)
    for(const side of [-1,1]) part(side*.19,1.64,-.39,.52,.08,.59,0xe88b21,-side*.55)
    plant(.32*w,0,-.32)
  }
  if(awning===1) {
    for(let i=0;i<11;i++) {
      const x=(i-5)*w/11,c=i%2?ivory:wood
      part(x,3.13,.64,w/11,.055,1.4,c,0,.23)
      part(x,2.89,1.31,w/11,.19,.044,c)
    }
  }
  for(let k=1;k<Math.min(levels,5);k++) {
    const y=4+(k-1)*3.3, a=w*(style===3?.4:.29)
    part(0,y+.64,.06,a*2+.25,.13,.39,trim)
    part(0,y+2.59,.12,a*2+.32,.13,style===2?.98:.49,trim)
    for(const f of [-1,0,1]) part(a*f,y+1.62,-.09,.075,1.91,.22,style===3?steel:wood)
    if(style===0) {
      for(let i=0;i<10;i++) {
        const angle=(i+.5)*Math.PI/10
        part(Math.cos(angle)*a,y+2.5+.54*Math.sin(angle),.115,
          Math.hypot(a*Math.sin(angle),.54*Math.cos(angle))*.33,.137,.22,trim,
          Math.atan2(.54*Math.cos(angle),-a*Math.sin(angle)))
      }
      part(0,y+3.01,.16,.19,.32,.28,ivory)
    }
    if(style===0||style===1&&rand()<.56) for(const side of [-1,1]) {
      const x=side*(a+.066*w)
      part(x,y+1.61,.07,.118*w,1.86,.09,wood)
      for(let i=0;i<9;i++) part(x,y+.83+i*.19,.14,.109*w,.105,.09,wood,0,.48)
    }
    if(style===2) for(const f of [-1,0,1]) part(f*a,y+1.62,.38,.115,2.28,.81,trim)
    if(style===3) for(const f of [-.5,.5]) part(f*a,y+1.61,-.09,.048,1.89,.19,steel)
    const balcony=k===1&&style!==0||rand()<.19
    if(balcony||rand()<.22) {
      const d=balcony?.85:.31, width=balcony?w*.86:a*2
      const bottom=balcony?y:y+.69,H=balcony?.93:1.78
      if(balcony) part(0,y,d/2,width,.15,d+.08,trim)
      for(const f of [.17,1]) part(0,bottom+H*f,d,width,.046,.05,steel)
      for(let i=-5;i<=5;i++) part(i*width/10,bottom+H/2,d,.032,H,.036,steel)
      if(balcony&&rand()<.54) plant(.26*w,y+.08,.52)
    } else if(rand()<.32) model('ac',.28*w,y+.12,.34,.83)
  }
  part(0,h,.12,w,.19,.44,trim)
  if(style===0||style===1) {
    for(let i=0;i<3;i++) part(0,h+.14+i*.19,.02,w*(.94-.24*i),.2,.25,trim)
    part(0,h+.68,.04,.33*w,.08,.34,wood)
  }
}
