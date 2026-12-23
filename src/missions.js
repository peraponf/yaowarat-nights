const gate = [396, 349], gold = [46,-16], pier = [-492,219], shrine = [34,-154]
const temple = [9,-295], mrt = [127,-138], corner = [144,47], lane = [-326,-102]
const step = (type, [x,z], label, speaker, line, extra) => ({type,x,z,label,speaker,line,...extra})
const talk = (p,label,s,l) => step('talk',p,label,s,l)
const give = (p,label,s,l,timeLimit) => step('deliver',p,label,s,l,{timeLimit})
const go = (p,label,timeLimit) => step('goto',p,label,null,null,{timeLimit})
const take = (p,label,...more) => step('collect',p,label,null,null,{count:1+more.length,more})
const photo = (p,label,look) => step('photo',p,label,null,null,{look})
const story = (id,title,chapters) => ({id,title,steps:chapters.flatMap(([chapter,...steps]) =>
  steps.map(s => ({...s,chapter})))})
const small = (id,title,...steps) => ({id,title,steps})

export const MISSIONS = [
  story('phoenix','The Lost Phoenix',[
    ['A page from 1962',
      talk(gold,'Meet Nok on Plaeng Nam by the gold shop','Nok','Our family made gold combs. In 1962 Ah Ma pawned her phoenix pin to keep the shop.'),
      take([39,-5],'Find the ledger page in Nok’s folio'),
      talk(gold,'Read the margin with Nok','Nok','“Received by Lek, last ferry.” That’s my grandmother’s writing. Try the pier?')],
    ['The last ferry',
      go([-510,196],'Follow Ratchawong Road to the pier'),
      talk(pier,'Ask Uncle Lek at Ratchawong Pier','Lek','I bought it back for her. Then she moved. I wrapped it in silk and left it with my sister.'),
      talk([-459,-209],'Find Lek’s sister Dao in Sampeng','Dao','My eyes are tired. Help me match the old parcel tags? Start with the blue thread.')],
    ['Three knots',
      take([-421,-179],'Find the blue thread in Sampeng'),
      take([-370,-139],'Match the paper wing in Sampeng'),
      take(lane,'Read the third tag under the red knot'),
      talk([-271,-55],'Show Dao’s son Kit the tag','Kit','That knot is mine! I took the parcel to Auntie Lin by Leng Buai Ia.')],
    ['Homecoming',
      talk(shrine,'Speak softly with Lin outside Leng Buai Ia','Lin','The little bird is safe. Somchai keeps our family things near Wat Mangkon.'),
      talk(temple,'Meet caretaker Somchai outside Wat Mangkon','Somchai','Two feathers bent at the tip, just like the drawing. Here, take her home.'),
      give(gold,'Return the phoenix to Nok','Nok','Khob khun. Thank you. Ah Ma still ties up her hair before opening the shop.')]
  ]),
  story('dragon',"New Year’s Dragon",[
    ['Paper moons',
      talk(gate,'Meet Pim at Chinatown Gate','Pim','Sawatdee! Welcome to the troupe. The wind took our lanterns all the way up the road.'),
      take([384,285],'Gather two lanterns on Yaowarat',[378,274]),
      give([356,244],'Bring the lanterns to Joy','Joy','One for each side of the dragon’s smile. Now where’s our drum?')],
    ['A borrowed beat',
      talk([298,158],'Ask Chai on Yaowarat','Chai','I lent the drum to my little brother. Follow the beat to Phadung Dao.'),
      take([131,59],'Pick up the drum near So Seng Heng Goldsmith'),
      give(corner,'Return the drum to Chai’s brother Lek Noi','Lek Noi','Hear that? Like rain on a tin roof. I’ll bring it to the gate.')],
    ['Many feet',
      talk([91,25],'Find dancer Aom near Kuay Jab Nai Ek','Aom','I can lead. Can you find the twins? They took the train.'),
      talk(mrt,'Meet Dee at MRT Wat Mangkon exit 1','Dee','My brother’s practising his turns by exit two. I’ll save him a place.'),
      talk([78,-196],'Call on Don near exit 2','Don','I used to hide under the tail. Tonight I get to carry it!')],
    ['Light the eyes',
      go([245,119],'Regroup on Yaowarat'),
      talk(gate,'Give Pim the signal at the gate','Pim','Ready? One beat to wake, two to rise. Walk beside us!'),
      go([356,244],'Follow the dragon up Yaowarat'),
      go([298,158],'Lead the procession to the bend'),
      talk([206,93],'Join Joy for the last bow','Joy','Look at all those little feet keeping time. Happy New Year!')]
  ]),
  small('noodles','Hot Noodles',
    talk(corner,'Meet Bee near Lek & Rut Seafood','Bee','My dad’s on the late shift. Can you get my noodles to him while they’re hot?'),
    give([39,-5],'Bring Bee’s noodles to Plaeng Nam','Sun','Still steaming! She tucked in extra lime, just like I like it.',65)),
  small('dash','Sampeng Dash',
    talk([-459,-209],'Meet Fon in Sampeng','Fon','Fancy a run? Mind the shoppers. I’ll time you from here.'),
    go(lane,'Run to the Sampeng crossing',65),go([-194,13],'Follow Soi Wanit 1 to the finish',60)),
  small('mali','Little Mali',
    talk([127,-138],'Speak to Nan at the MRT','Nan','My daughter and I got separated. We agreed to meet by the second exit.'),
    talk([78,-196],'Find Mali by exit 2','Mali','I waited here with the station staff. Is that Mum waving?'),
    talk([73,-193],'Check in with Nan','Nan','There you are! You remembered our meeting spot. I’m so proud of you.')),
  small('market','Night Market List',
    talk([-2,50],'Meet Kit near Tang Jai Yoo','Kit','Dinner for six has turned into dinner for twelve. Help with the soup?'),
    take([39,-5],'Collect three limes at Plaeng Nam',[47,1],[55,6]),take([91,25],'Pick up basil on Yaowarat'),
    take([131,59],'Collect ginger on Phadung Dao'),give([-2,50],'Bring the ingredients to Kit','Kit','Pull up a stool. Thirteen bowls it is.')),
  small('incense','Three Sticks of Incense',
    talk(shrine,'Meet Lin outside Leng Buai Ia','Lin','I’m visiting Wat Mangkon for my father. Will you carry the incense?'),
    take([27,-141],'Pick up Lin’s three incense sticks',[35,-133],[43,-129]),
    give(temple,'Offer the unlit incense to Lin outside Wat Mangkon','Lin','Let’s follow the caretaker’s guidance here. A quiet moment is enough.')),
  {...small('neon','Neon Hunter',
    photo(gate,'Frame Chinatown Gate',[409,368]),photo([471,342],'Frame Wat Traimit from the road',[459,311]),
    photo([131,59],'Frame the lights near So Seng Heng Goldsmith',[139,67]),photo([-10,-28],'Frame the signs near Hua Seng Hong',[-7,-36])),
    giver:talk([404,314],'Meet the photographer','May','Start with the gate. Face it and press E to take a photo.')}
]

const find = id => MISSIONS.find(m => m.id === id)
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z)
export function createMissionEngine(saved, now = Date.now) {
  const state = saved?.version === 1 ? saved : {}
  const completed = MISSIONS.filter(m => Array.isArray(state.completed) && state.completed.includes(m.id)).map(m=>m.id)
  const active = {}, events = []
  let tracked = null
  function enter(id,index,old={}) {
    const s = find(id).steps[index]
    const count = Number.isInteger(old.count) && old.count >= 0 && old.count < s.count ? old.count : 0
    const remaining = old.remaining > 0 && Number.isFinite(old.remaining) && old.remaining <= s.timeLimit
      ? old.remaining : s.timeLimit
    active[id] = {index,count,remaining,retry:!!s.timeLimit && old.retry === true}
  }
  for (const {id,steps} of MISSIONS) {
    const a = state.active?.[id]
    if (!completed.includes(id) && Number.isInteger(a?.index) && steps[a.index]) enter(id,a.index,a)
  }
  tracked = Object.hasOwn(active,state.tracked) && typeof state.tracked === 'string' ? state.tracked : Object.keys(active)[0] ?? null
  function objective(id=tracked) {
    if (!Object.hasOwn(active,id)) return null
    const a = active[id], steps = find(id).steps
    if (a.retry) return go([steps[a.index-1].x,steps[a.index-1].z],'Return to the start to retry')
    const s=steps[a.index]
    if (!a.count) return s
    const [x,z]=s.more[a.count-1]
    return {...s,x,z}
  }
  function finish(id) {
    const a = active[id], s = objective(id)
    if (a.retry) {
      enter(id,a.index)
      events.push({type:'retry',id})
      return
    }
    if (s.line) events.push({type:'dialogue',id,speaker:s.speaker,line:s.line})
    if (s.count && ++a.count < s.count) {
      events.push({type:'item',id,count:a.count,total:s.count})
      return
    }
    if (find(id).steps[a.index+1]) {
      enter(id,a.index+1)
      events.push({type:'step',id})
    } else {
      completed.push(id)
      delete active[id]
      if (tracked === id) tracked = Object.keys(active)[0] ?? null
      events.push({type:'complete',id})
    }
  }
  return {
    active,completed,events,objective,
    get tracked(){return tracked},
    get available(){return MISSIONS.map(m=>m.id).filter(id=>!active[id] && !completed.includes(id))},
    get givers(){
      return MISSIONS.filter(m=>!active[m.id] && !completed.includes(m.id))
        .map(m=>({id:m.id,...(m.giver||m.steps[0])}))
    },
    interaction(pos){
      for (const id of [tracked,...Object.keys(active).filter(k=>k!==tracked)]) {
        const s=objective(id)
        if (s && s.type!=='goto' && distance(pos,s)<=4) return {id,...s}
      }
      return this.givers.find(g=>distance(pos,g)<=4)
    },
    start(id){
      if (!find(id) || completed.includes(id)) return false
      if (!active[id]) enter(id,0)
      tracked = id
      events.push({type:'track',id})
      return true
    },
    abandon(id=tracked){
      if (!Object.hasOwn(active,id)) return false
      delete active[id]
      if (tracked === id) tracked = Object.keys(active)[0] ?? null
      events.push({type:'abandon',id})
      return true
    },
    update(pos,dt){
      for (const [id,a] of Object.entries(active)) {
        const s = objective(id)
        if (s.timeLimit && (a.remaining -= dt) <= 0) {
          enter(id,a.index,{retry:true})
          events.push({type:'timeout',id})
        } else if (s.type === 'goto' && distance(pos,s) <= 4) finish(id)
      }
    },
    interact(pos,heading){
      const s=this.interaction(pos)
      if (!s) return false
      const {id}=s
      if (!active[id]) {
        this.start(id)
        if (find(id).giver) {
          events.push({type:'dialogue',id,speaker:s.speaker,line:s.line})
          return true
        }
      }
      if (s.look && !(Math.cos(heading-Math.atan2(s.look[0]-pos.x,s.look[1]-pos.z)) > .88)) {
        events.push({type:'aim',id})
        return false
      }
      finish(id)
      return true
    },
    serialise(){
      return {version:1,savedAt:typeof now === 'function'?now():now,tracked,completed:[...completed],
        active:Object.fromEntries(Object.entries(active).map(([id,a])=>[id,{...a}]))}
    }
  }
}
