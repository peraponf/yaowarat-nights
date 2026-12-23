import {gold,red,stone,grey,dark,amber,blue,sides} from './build.js';

function stairs({box},x,z,w,rise,run,n) {
  for(let i=0;i<n;i++) {
    const h=rise*(n-i)/n;
    box(x,h/2,z+(i+.5)*run/n,w,h,run/n,stone);
  }
}

function gable({surface,line,box,oval},y,w,d,h,tile=0xe6991c) {
  for(const s of sides) {
    const slope=(u,t)=>[s*w*.5*(1-t),y+h*t**1.3,s*d*(.5-u)];
    surface(1,8,slope,tile);
    for(let i=0;i<=d*2;i++) line([0,.33,.67,1].map(t=>slope(i/(d*2),t)),.036,gold);
    box(s*w*.5,y,0,.17,.21,d,gold,true);
    const z=s*d*.5;
    surface(2,8,(u,t)=>[s*w*(u-.5)*(1-t),y+h*t**1.3,z],blue);
    for(const t of sides) {
      line([[t*w*.54,y+.38,z],[t*w*.5,y,z],[t*w*.25,y+h*.41,z],[0,y+h,z]],.115,gold,true);
      for(let i=1;i<5;i++) {
        const a=i/6;
        oval(t*w*.31*(1-a),y+h*a*.74,z,.13,.28,.12,gold);
      }
    }
    // Chofa curves forward above the bargeboards.
    line([[0,y+h*.89,z],[0,y+h+.33,z+s*.24],[0,y+h*1.28,z+s*.39]],.102,gold);
    oval(0,y+h*.34,z,.27,h*.23,.16,gold,true);
  }
  box(0,y+h,0,.23,.2,d,gold);
}

function porch(b,w,d,y,h,tile) {
  const {box,column,oval}=b;
  for(const s of sides) {
    const x=s*w*.39;
    box(x,y+h/2,d*.31,.59,h,.59,stone);
    for(const dy of [.17,h-.32]) column(x,y+dy,d*.31,.49,.24,gold);
  }
  box(0,y+h*.44,-.06,w*.51,h*.88,.2,dark);
  box(0,y+h*.42,.09,w*.38,h*.84,.1,red);
  oval(0,y+h*.53,.16,.31,.54,.08,amber,true);
  for(const s of sides) box(s*w*.21,y+h*.42,.17,.16,h*.86,.14,gold);
  box(0,y+h*.85,.17,w*.46,.2,.16,gold);
  gable(b,y+h,w,d,h*.68,tile);
}

function balustrade({box,column},x,y,z,length) {
  box(x,y+.96,z,length,.16,.24,stone);
  const n=Math.ceil(length/.62);
  for(let i=0;i<=n;i++) {
    const a=x+length*(i/n-.5);
    column(a,y,z,.115,.91,stone);
    if(i%4===0) column(a,y+1,z,.16,.66,gold,.01);
  }
}

function facade(b,y,z,width,h,door=false) {
  const {box,column,uplight}=b;
  for(const dy of [.24,.57,h-.54,h-.19])
    box(0,y+dy,z,width,.18,.38,dy===.57?grey:stone);
  for(const s of sides) {
    for(let x=door?3.6:1.45;x<width/2;x+=2.9) {
      box(s*x,y+h/2,z+.12,.49,h,.39,stone);
      for(const dy of [.42,h-.42]) {
        box(s*x,y+dy,z+.13,.76,.48,.52,stone);
        box(s*x,y+dy+.21,z+.15,.82,.095,.55,gold);
      }
      uplight(s*x,y+.48,z+.34,2.5,h-.86);
    }
    if(door) {
      box(s*1.32,y+h*.45,z+.24,2.59,h*.86,.22,red);
      box(s*2.78,y+h*.45,z+.35,.28,h*.9,.29,gold,true);
      column(s*2.78,y+h*.88,z+.37,.21,.62,gold,.01);
      box(s*.09,y+h*.47,z+.38,.09,h*.84,.08,gold);
    }
  }
  if(door) box(0,y+h*.9,z+.36,6.1,.32,.31,gold,true);
}

function mondop(b) {
  const {at,wall,box,column,oval,line}=b;
  wall(0,0,28,4.7,28,0xc5c1bb);
  box(0,7,0,20,4.65,20,0xd2cfca);
  for(const [y,w] of [[4.55,28.7],[9.44,21.1],[10,13]]) {
    box(0,y,0,w,.4,w,stone);
    box(0,y-.25,0,w-.21,.1,w-.21,gold);
  }
  box(0,14.87,0,11,10.6,11,stone);
  for(let i=0;i<4;i++) at(0,0,0,i*Math.PI/2,()=>{
    if(i!==1) {
      facade(b,0,14,28,4.7,true);
      stairs(b,0,14,7,.85,2.38,5);
    }
    facade(b,4.7,10,20,4.67,true);
    at(0,4.7,10,0,()=>stairs(b,0,0,7.2,4.67,4,18));
    at(11.38,4.7,11.38,Math.PI/4,()=>porch(b,4.2,4.1,0,4.25,dark));
    for(const s of sides) {
      balustrade(b,s*8.95,4.73,13.94,9.9);
      balustrade(b,s*7.16,9.64,10.24,5.98);
      line([[s*3.7,10.35,10],[s*3.7,5.78,14]],.14,stone);
      for(let j=0;j<=8;j++) {
        const y=9.33-j*.57;
        column(s*3.7,y-.27,10+j*.5,.11,1.28,stone);
        if(j%4===0) column(s*3.7,y+1,10+j*.5,.16,.67,gold,.01);
      }
      box(s*4.55,14.84,5.57,.83,10.4,.84,gold);
      box(s*4.55,14.84,6,.54,9.6,.16,stone);
    }
    at(0,0,5.75,0,()=>porch(b,9.4,8.6,9.64,7.42));
  });

  // The mapped east wing extends 40 m from the centre, with paired returns.
  at(0,0,0,Math.PI/2,()=>{
    wall(0,18.5,21,4.68,9,grey);
    wall(0,28,13,3,10,stone);
    stairs(b,0,33,8,3,7.6,17);
    facade(b,0,23,21,4.68);
    at(0,3,0,0,()=>stairs(b,0,23,7,1.68,5,10));
    for(const s of sides) {
      at(s*10.5,0,18.5,s*Math.PI/2,()=>facade(b,0,0,9,4.68));
      at(s*6.5,0,28,s*Math.PI/2,()=>facade(b,0,0,10,3));
      at(s*6.5,0,28,s*Math.PI/2,()=>stairs(b,0,0,6,3,5,16));
      balustrade(b,s*7.5,4.7,22.9,5.9);
      at(s*8.4,0,20,0,()=>porch(b,4.4,4.3,4.7,3));
      for(let j=0;j<17;j++) {
        const height=3*(17-j)/17;
        box(s*4.1,height/2+.16,33+(j+.5)*7.6/17,.37,height+.32,7.6/17,stone);
        if(j%2===0) column(s*4.1,height,33+(j+.5)*7.6/17,.104,.92,stone);
      }
      b.solid(s*4.1,36.8,.37,7.6);
      line([[s*4.1,4,33],[s*4.1,1,40.6]],.15,gold);
    }
    box(0,7.12,14.4,4.2,5,.5,blue);
    oval(0,8.45,14.9,.46,.61,.48,gold,true);
    column(0,4.76,14.9,.83,3.24,gold,.48,true);
  });

  for(let i=0;i<5;i++) {
    const y=20.05+i*1.63, r=7.45-i*1.18;
    at(0,y,0,Math.PI/4,()=>{
      column(0,0,0,r*1.414,.34,gold,r*1.414,true,4);
      column(0,.34,0,r*1.414,1.32,0xdb8916,(r-1.65)*1.414,false,4);
    });
    for(const s of sides) for(const t of sides) {
      column(s*r,y,t*r,.19,1.52,gold,.014,true);
      line([[s*r,y+.37,t*r],[s*(r-1.65),y+1.64,t*(r-1.65)]],.09,gold,true);
    }
  }
  column(0,28.2,0,2.15,3.8,gold,.85);
  for(let i=0;i<11;i++) {
    const r=1.25-i*.096;
    column(0,31.2+i*.86,0,r,.88,gold,r*.68,true);
  }
  column(0,40.6,0,.22,4.4,gold,.012,true);
  oval(0,42.5,0,.26,.39,.26,gold);
}

function ubosot(b) {
  const {at,wall,box,column,line}=b;
  wall(0,0,11.8,8.45,21,stone);
  box(0,.59,0,12.2,1.18,21.6,0x813e25);
  for(const s of sides) {
    at(0,0,s*10.5,s===1?0:Math.PI,()=>{
      at(0,1,2,0,()=>porch(b,8.8,6.4,0,6.6));
      stairs(b,0,0,7.8,1,6,8);
      for(const t of sides) b.solid(t*3.43,3.98,.63,.63);
    });
    at(s*5.91,0,0,s*Math.PI/2,()=>{
      for(let x=-8;x<=8;x+=4) {
        box(x,4,0,1.85,3.52,.23,gold);
        box(x,4,.15,1.51,3.36,.18,red);
        for(const t of sides) line([[x+t,5.66,.18],[x+t*.56,6.42,.18],[x,7.11,.18]],.13,gold,true);
        box(x,4,.28,.09,3.38,.08,amber,true);
        b.uplight(x,1.2,.31,3.4,5.3);
      }
      for(const t of sides) column(t*2.9,0,.03,.26,8.44,stone);
    });
  }
  for(let i=0;i<3;i++) gable(b,8.3+i*1.67,14-i*2.26,24-i*3,4.6);
}

export function traimit(b) {
  b.at(2,0,-.65,0,()=>mondop(b));
  // OSM 1365347016 centred at (517,267), slightly skew to the mondop.
  b.at(64.61,0,-33.55,-.025,()=>ubosot(b));
}
