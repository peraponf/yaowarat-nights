import {blue,stone,grey,dark,sides} from './build.js';

const white=0xfffaf1, glass=0x264355;
function elevation({box},width,rows) {
  const bays=Math.max(1,Math.round(width/3.8)), span=width/bays;
  for(let i=0;i<=bays;i++) {
    const edge=(i-bays/2)*span;
    box(edge,rows*1.84,0,.26,rows*3.68,.26,stone);
    for(let j=0;j<rows;j++) {
      const y=2.18+j*3.63;
      box(edge,y+1.31,.08,.43,.23,.31,white);
      if(i===bays) continue;
      const x=edge+span/2;
      box(x,y,.04,2,2.36,.22,white);
      box(x,y,.16,1.72,2.08,.05,dark);
      for(const t of sides) {
        box(x+t*.403,y,.2,.74,1.94,.045,(i+2*j)%7?glass:0xdab789,(i+2*j)%7===0);
        box(x+t*1.11,y,.16,.42,2.06,.12,0x495849);
        for(let k=-5;k<=5;k++) box(x+t*1.11,y+k*.17,.24,.36,.059,.066,0x78806b);
      }
      box(x,y,.235,.06,2,.05,stone);
      box(x,y+.5,.235,1.65,.055,.05,stone);
      box(x,y-1.17,.17,2.71,.15,.39,stone);
      box(x,y+1.18,.14,2.59,.2,.34,stone);
      box(x,y+1.36,.15,.38,.23,.34,white);
    }
  }
}

function facade(b,x,z,width,depth,height) {
  const {wall,at,box}=b, center=z-depth/2;
  wall(x,center,width,height,depth,white);
  for(const s of sides) {
    at(x,0,center+s*depth/2,s<0?Math.PI:0,()=>elevation(b,width,3));
    at(x+s*width/2,0,center,s*Math.PI/2,()=>elevation(b,depth,3));
  }
  for(const y of [4.12,7.66,11.31,11.82]) {
    box(x,y,center,width+.54,.21,depth+.54,stone);
    box(x,y-.16,center,width+.33,.09,depth+.33,grey);
  }
}

export function station(b,small=false) {
  const {at,wall,box,line,sign,oval,surface,solid}=b;
  // Local +z faces Charoen Krung. Exit 2 shares the long block of way 905030446.
  if(small) {
    facade(b,29.7,3.18,51,7.36,12);
    facade(b,-7.6,3.18,6.8,7.36,12);
  } else {
    facade(b,11.03,4.42,13.68,7.11,12);
    facade(b,2.25,-3,13.5,4.35,12);
  }
  const front=small?3.18:4.35;
  const rear=small?-4.2:-3;
  wall(0,rear+.35,8.4,5,.7,dark);
  for(const s of sides) {
    wall(s*3.83,(rear+front)/2,.76,5,front-rear,white);
    box(s*3.83,.42,front,.95,.84,.63,grey);
    box(s*3.83,4.25,front,1.13,.41,.72,stone);
    if(!small && s<0) at(-4.21,0,(rear+front)/2,-Math.PI/2,()=>elevation(b,front-rear,1));
    for(const y of [.82,3.97,4.88]) box(s*3.83,y,front,.99,.13,.88,white);
    solid(s*3.83,front,.95,.63);
  }
  if(small) at(0,0,rear-.02,Math.PI,()=>elevation(b,8.4,1));
  for(const y of [4.54,5.16]) box(0,y,(rear+front)/2,8.96,.16,front-rear+1.14,stone);
  box(0,4.83,(rear+front)/2,8.5,.76,front-rear+.8,white);
  for(const z of [-1,1.4,front-.2]) box(0,4.42,z,5,.07,.18,white,true);
  // Descend from the landing to a dark threshold above the world's flat ground.
  const landing=front-1.8, end=rear+.72;
  for(let i=0;i<10;i++) {
    const h=.07*(10-i);
    box(0,h/2,landing-(i+.5)*(landing-end)/10,6.9,h,(landing-end)/10,grey);
  }
  for(let i=0;i<4;i++) box(0,.0875*(4-i),landing+.225+i*.45,6.9,.175*(4-i),.45,stone);
  for(const x of [-3.18,0,3.18]) {
    line([[x,1,end],[x,1.69,landing],[x,1.06,front]],.055,grey);
    for(const z of [end,landing,front]) b.column(x,0,z,.047,z===landing?1.69:1,grey);
    solid(x,(end+front)/2,.1,front-end);
  }
  at(0,5,front,0,()=>{
    const h=small?1.65:2.26;
    const arc=u=>[4.18*(u*2-1),h*Math.sqrt(Math.max(0,1-(2*u-1)**2)),.1];
    surface(32,1,(u,t)=>[arc(u)[0],arc(u)[1]*t,.1],white);
    surface(32,1,(u,t)=>[arc(u)[0],arc(u)[1],.1-5*t],stone);
    line(Array.from({length:33},(_,i)=>arc(i/32)),.17,grey);
    box(0,.06,.14,9,.23,.63,stone);
    oval(0,h*.57,.21,.55,.55,.095,blue,true);
    sign('M',0,h*.57,.32,.78,.76,false,'#ffffff');
    box(0,-.55,.56,6.58,1,.21,0x063ead,true);
    sign('MRT   วัดมังกร   '+(small?'2':'1'),0,-.41,.68,6,.74,false,'#ffffff');
    sign('WAT MANGKON',0,-.86,.68,2.4,.31,false,'#ffffff');
    box(3.75,-1.88,.47,.72,1.46,.16,blue,true);
    sign('MRT',3.75,-1.88,.57,.66,.42,false,'#ffffff');
  });
}
