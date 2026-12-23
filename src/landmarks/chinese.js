import {gold,red,jade,blue,stone,grey,dark,amber,sides} from './build.js';

function roof(b,x,y,z,w,d,h,tile) {
  const {at,line,surface,oval} = b;
  const ridge = w*.34;
  at(x,y,z,0,()=>{
    for (const s of sides) {
      const height = (u,t)=>h*(t**1.65 + Math.abs(u)**6*(.47-.24*t));
      const face = (u,t)=>[s*u*(w/2*(1-t)+ridge*t),height(u,t),s*d/2*(1-t)];
      const hip = (u,t)=>[s*(w/2*(1-t)+ridge*t),height(1,t)-h*.47*(1-t)*(1-u**4),-s*u*d/2*(1-t)];
      for (const patch of [face,hip]) {
        surface(24,8,(u,t)=>patch(2*u-1,t),tile);
        const edge = Array.from({length:17},(_,i)=>patch(i/8-1,0));
        line(edge,.115,jade);
        line(edge.map(([a,b,c])=>[a,b-.105,c]),.043,gold,true);
        const count = Math.ceil((patch===face?w:d)/.32);
        for(let i=0;i<=count;i++) {
          const u = 2*i/count-1;
          line([0,.25,.5,.75,1].map(t=>patch(u,t)), i===0||i===count ? .095:.036,
            i===0||i===count?gold:jade);
        }
      }
      line([[0,h,0],[s*ridge*.72,h,0],[s*ridge,h*1.23,0],[s*(ridge+.25),h*1.46,0]],.12,gold);
      oval(s*w/2,h*.47,s*d/2,.12,.16,.12,gold,true);
    }
  });
}

function lion({wall,box,oval,column},x,z) {
  wall(x,z,1.12,.66,1.28,grey);
  box(x,.68,z,1.23,.14,1.38,stone);
  oval(x,1.22,z-.14,.43,.56,.46,stone);
  oval(x,1.78,z+.12,.45,.44,.41,stone);
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    oval(x+.43*Math.cos(a),1.78+.43*Math.sin(a),z,.135,.14,.14,stone);
  }
  for(const s of sides) {
    column(x+s*.25,.76,z+.3,.14,.69,stone);
    oval(x+s*.25,.85,z+.46,.17,.12,.2,stone);
    oval(x+s*.17,1.87,z+.49,.05,.05,.045,dark);
  }
  oval(x,1.69,z+.51,.26,.15,.14,stone);
  oval(x,1.77,z+.63,.09,.06,.055,grey);
}

export function gate(b,street=false) {
  const {at,box,column,solid,oval,line,sign}=b;
  const posts=street?[-6.1,6.1]:[-6,-3.1,3.1,6];
  const beam=street?6.1:8.2;
  if(!street) {
    column(0,0,0,10.3,.09,grey,10.3,false,64);
    for(const r of [10,8.8,6.6,4.4,2.2]) {
      column(0,.1-r*.003,0,r,.025,stone,r,false,64);
    }
    for(const s of sides) at(0,0,0,s===1?0:Math.PI,()=>{
      for(const x of [-4.6,4.6]) lion(b,x,3.05);
      for(let i=-5;i<=5;i++) {
        const a=i*.175;
        at(9.45*Math.cos(a),0,9.45*Math.sin(a),-a,()=>{
          column(0,.1,0,.19,1.08,stone);
          oval(0,1.2,0,.19,.22,.19,stone);
          if(i<5) at(-.07,0,.82,-.0875,()=>{
            box(0,.55,0,.17,.76,1.66,stone);
            box(0,.98,0,.29,.13,1.66,stone);
            solid(0,0,.34,1.7);
          });
        });
      }
    });
  }
  for(const x of posts) {
    const h=street||Math.abs(x)<4?beam:5.75;
    solid(x,0,1.34,1.34);
    for(const [y,w,t] of [[0,1.34,.36],[.36,1.1,.82],[1.18,1.26,.19]])
      box(x,y+t/2,0,w,t,w,stone);
    column(x,1.36,0,.45,h-1,red,.38);
    for(const y of [1.38,1.61,h-.48,h-.23]) column(x,y,0,.47,.11,gold);
    for(const s of sides) {
      box(x,.21,s*.74,.48,.16,.24,dark);
      box(x,.306,s*.74,.41,.04,.2,amber,true);
      b.uplight(x,.36,s*.57,1.14,1);
      b.uplight(x,1.37,s*.49,.9,3.8);
    }
  }
  function bay(x,y,w,h,main) {
    box(x,y+.45,0,w,.9,1.2,blue);
    for(const dy of [0,.85,1.25]) box(x,y+dy,0,w+.22,.12,1.43,gold,true);
    const count=Math.ceil(w/1.35);
    for(let i=0;i<count;i++) {
      const a=x+w*((i+.5)/count-.5);
      for(let j=0;j<3;j++) box(a,y+.84+j*.19,0,.44+j*.31,.2,1.8+j*.52,[red,jade,blue][j]);
      for(const s of sides) oval(a,y+.44,s*.62,.26,.25,.07,gold);
    }
    roof(b,x,y+1.48,0,w+1,main?4.9:3.55,h,street?jade:0xcf6425);
  }
  bay(0,beam,street?13:7.6,street?1.65:2.35,true);
  for(const s of sides) {
    if(street) roof(b,s*5.1,beam+2,0,3.8,3.6,1.2,amber);
    else bay(s*4.85,5.75,3.85,1.5,false);
    at(0,0,0,s===1?0:Math.PI,()=>{
      box(0,beam+.31,1.02,5.7,1.43,.24,gold);
      box(0,beam+.31,1.16,5.5,1.23,.09,0x142750);
      sign(street?'วชิรธำรง ๗๒ พรรษา':'ซุ้มประตูเฉลิมพระเกียรติ',0,beam+.31,1.22,5.22,.99);
    });
  }
  if(!street) {
    oval(0,12.73,0,.86,.95,.27,gold,true);
    for(const s of sides) {
      line([[0,12,0],[s*1.25,12.62,0],[s*1.52,13.42,0],[s*.94,13,0]],.14,gold);
      line([[s*.78,12.84,0],[s*.46,13.81,0],[0,14.79,0]],.13,gold,true);
    }
    column(0,13.45,0,.36,1.62,gold,.015);
  }
}

function dragon({line,oval},s,y,z,width) {
  const points=[[1,.82],[.86,.32],[.65,.83],[.45,.13],[.32,.85],[.2,.83]]
    .map(([u,h])=>[width*u,h]);
  line(points.map(([x,h])=>[s*x,y+h,z]),.18,jade);
  for(const [x,h] of points) oval(s*x,y+h+.19,z,.1,.21,.095,gold);
  const x=width*.2;
  oval(s*x,y+.84,z,.31,.24,.23,gold);
  oval(s*(x-.08),y+.9,z+.22,.07,.07,.06,red,true);
  line([[s*x,y+.96,z],[s*(x+.25),y+1.25,z],[s*(x+.54),y+1.32,z]],.055,gold);
}

function granite({box,oval,line,sign},span,s) {
  const joint=0x635d59;
  for(let i=0;i<9;i++) {
    box(s*10.9,.55+i*.58,.018,span,.032,.035,joint);
    for(let x=4.2+i%2*.86;x<18;x+=1.72)
      box(s*x,.84+i*.58,.018,.032,.58,.035,joint);
  }
  for(const x of [6,10.8]) {
    box(s*x,2.96,.085,2.25,4.66,.13,stone);
    box(s*x,2.96,.16,2,4.4,.07,grey);
    for(const y of [1.42,4.5]) for(const t of sides)
      line([[s*x,y-.52,.22],[s*x+t*.59,y,.22],[s*x,y+.52,.22]],.055,stone);
    oval(s*x,3,.21,.97,.97,.16,stone);
    oval(s*x,3,.29,.82,.82,.13,dark);
    for(const t of [-1,0,1]) {
      box(s*x+t*.37,3,.43,.06,1.55,.05,jade);
      box(s*x,3+t*.37,.44,1.55,.06,.05,jade);
    }
  }
  for(const t of sides) {
    const a=s*15+t*.68;
    box(a,2.06,.27,1.33,4,.18,0x81201b);
    // Flat painted guardian, helmet, beard, layered armour and spear.
    oval(a,2.92,.38,.33,.43,.026,amber);
    oval(a,3.26,.39,.44,.25,.028,jade);
    oval(a,3.56,.4,.12,.19,.03,gold);
    oval(a,2.59,.41,.28,.35,.025,dark);
    for(const u of sides) {
      oval(a+u*.13,2.99,.42,.08,.045,.02,dark);
      oval(a+u*.33,2.2,.39,.22,.3,.025,gold);
      box(a+u*.24,.56,.39,.25,.73,.04,dark);
    }
    for(let i=0;i<5;i++) {
      box(a,2.26-i*.31,.4,.71+i*.08,.31,.05,t>0?blue:jade);
      box(a,2.14-i*.31,.44,.72+i*.08,.052,.03,gold);
    }
    box(a+t*.51,2,.46,.045,3,.04,gold);
    oval(a+t*.51,3.52,.46,.09,.22,.03,stone);
    const x=s*15+t*1.74;
    box(x,2.31,.38,.64,4.4,.16,red);
    sign(t>0?'國泰民安':'風調雨順',x,2.31,.48,.54,3.83,true);
  }
  box(s*15,4.23,.32,4.2,.31,.62,stone);
}

export function temple(b,small=false) {
  const {at,wall,box,column,oval,sign,solid}=b;
  const w=small?13:36, opening=small?3.6:7.6, front=small?-6:-5;
  const depth=small?12:15, h=small?4.1:6.2;
  const end=small?1.7:12;
  box(0,.025,(front+end)/2,small?13:35,.05,end-front,grey);
  for(let i=front;i<end;i+=1.5) box(0,.055,i,small?13:35,.01,.026,0x635758);
  for(let x=-w/2;x<=w/2;x+=2) box(x,.055,(front+end)/2,.026,.01,end-front,0x635758);
  at(0,0,front,0,()=>{
    wall(0,-depth+1,w,h,2,red);
    box(0,h*.43,-depth+2,opening,h*.8,.3,dark);
    for(let x=-opening*.45;x<opening*.5;x+=.47) box(x,h*.35,-depth+2.23,.09,h*.7,.12,gold);
    roof(b,0,h*.79,-depth+2,opening+2,4,1.4,jade);
    const span=(w-opening)/2;
    for(const s of sides) {
      wall(s*(w+opening)/4,-depth/2,span,h,depth,small?red:grey);
      at(s*w/2,0,-depth/2,s*Math.PI/2,()=>{
        for(const y of [.32,h-.42]) box(0,y,.05,depth,.52,.21,stone);
        for(let i=0;i<=4;i++) {
          const x=(i-2)*(depth-.42)/4;
          box(x,h/2,.07,.36,h,.26,small?0x892321:stone);
          box(x,.54,.12,.52,1.08,.32,grey);
          box(x,h-.56,.13,.55,.16,.34,gold);
          if(i===4) continue;
          const mid=x+(depth-.42)/8;
          for(const t of sides) {
            box(mid+t*1.04,h/2,.04,.085,h-2,.1,stone);
            box(mid,h/2+t*(h-2)/2,.04,2.16,.09,.1,stone);
          }
        }
      });
      for(const y of [.28,h-.36]) box(s*(w+opening)/4,y,.08,span,.45,.31,stone);
      for(let i=0;i<(small?2:4);i++) {
        const x=s*(opening/2+.38+i*(span-.75)/(small?1:3));
        column(x,0,.24,.28,h,red);
        solid(x,.24,.62,.62);
        column(x,0,.24,.36,.5,stone);
        column(x,h-.46,.24,.43,.46,gold);
        b.uplight(x,.5,.54,.68,h*.7);
      }
      const a=s*(opening/2+.55);
      box(a,h*.5,.56,1,h*.8,.15,red);
      sign(s>0?'國泰民安':'風調雨順',a,h*.5,.65,.85,h*.72,true);
      if(!small) {
        lion(b,s*5.6,1.56);
        granite(b,span,s);
        sign(s>0?'新年快樂':'恭喜發財',s*7.67,3.16,.12,.83,4,true,'#201616');
        roof(b,s*13,h,-depth/2,11,depth+2,1.8,0x806238);
      }
    }
    box(0,h-.18,0,w,.55,1.45,red);
    for(let x=-w/2+.5;x<w/2;x+=.78) box(x,h+.14,0,.42,.28,2.2,gold);
    const rise=small?1.55:2.5;
    roof(b,0,h+.32,-depth/2,small?14:22,depth+3,rise,small?0xb33919:0x896134);
    roof(b,0,h+.72,-1,small?7:12,6,rise,0xb06832);
    const ridge=h+.72+rise;
    column(0,ridge,-1,.21,.47,gold);
    oval(0,ridge+.65,-1,.27,.31,.27,red,true);
    for(const s of sides) dragon(b,s,ridge,-1,(small?7:12)*.34);
    box(0,h-.22,.91,3.3,.91,.23,dark);
    sign(small?'福':'龍蓮寺',0,h-.22,1.04,small?.82:2.7,.77);
    for(const s of sides) for(let i=0;i<(small?4:10);i++) {
      const x=s*(2+i*(small?1.25:1.65)),r=i<2?.34:.24;
      column(x,h-1,1.24,.034,1.38,gold);
      oval(x,h-.96,1.24,r,r*1.25,r,0xff2512,true);
      for(const t of sides) column(x,h-.99+t*r,1.24,r*.68,.08,gold,r*.68,true);
      column(x,h-1.72,1.24,.045,.48,amber,.045,true);
    }
    const size=small?.57:1, z=small?3.6:6.7;
    solid(0,z,4*size,1.64*size);
    for(const s of sides) for(const t of sides)
      column(s*1.65*size,0,z+t*.58*size,.13,.9*size,dark);
    box(0,.99*size,z,4*size,.64*size,1.64*size,dark);
    box(0,1.33*size,z,4.25*size,.1,1.84*size,0x483d38);
    for(let i=-8;i<=8;i++) {
      const y=size*(2+.21*Math.sin(i*5));
      column(i*.19*size,1.36*size,z,.025,y-1.36*size,red);
      oval(i*.19*size,y,z,.04,.065,.04,amber,true);
    }
    if(!small) {
      for(const s of sides) column(s*1.93,1.3,z,.09,2.2,dark);
      roof(b,0,3.42,z,5.4,2.42,.78,dark);
      column(0,4.16,z,.23,.68,dark,.02);
    }
  });
}
