import {surface as photoSurface} from '../world/materials.js';
import {random} from '../world/atlas.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const gold = 0xffbf42, red = 0xcb2321, jade = 0x197668, blue = 0x164e81,
  stone = 0xfff1d7, grey = 0xa69c8f, dark = 0x281f27, amber = 0xffaa38;
export const sides = [-1, 1];
const fonts = new Map();

function lettering(text, vertical, color) {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return null;
  const thai = /[ก-๙]/.test(text);
  const family = thai ? 'NotoSansThai-Bold' : 'SignCJK';
  if (!fonts.has(family)) {
    const face = new FontFace(family, 'url(./vendor/fonts/' + family + (thai ? '.ttf)' : '.otf)'));
    fonts.set(family, face.load().then(f => document.fonts.add(f)));
  }
  const canvas = document.createElement('canvas');
  canvas.width = vertical ? 128 : 1024;
  canvas.height = vertical ? text.length * 128 : 160;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  fonts.get(family).then(() => {
    const ctx = canvas.getContext('2d');
    ctx.font = '104px "' + family + '"';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    if (vertical) [...text].forEach((c, i) => ctx.fillText(c, 64, 64 + i * 128));
    else ctx.fillText(text, 512, 80, 990);
    texture.needsUpdate = true;
  });
  return texture;
}

// The legacy world.lightLandmark pass lights untextured Standard materials.
function plaster() {
  const n=128, bytes=new Uint8Array(n*n*4),r=random(104);
  for(let i=0;i<bytes.length;i+=4) {
    bytes[i]=102+r()*52;
    bytes[i+1]=102+r()*52;
    bytes[i+2]=251;
    bytes[i+3]=255;
  }
  const normalMap=new T.DataTexture(bytes,n,n);
  normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;
  normalMap.needsUpdate=true;
  return new T.MeshStandardMaterial({vertexColors:true,normalMap,roughness:.91});
}

// Bake repeated parts and their collision boxes through the same local frame.
export function build(name, x, z, rotY, replaces, draw, {grid,maps,illuminate}={}) {
  const group = new T.Group(), solids = [], batches = new Map();
  group.name = name;
  const paint = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide,
    roughness: .68 });
  // Vertex tint doubles as a low, diffuse fill under the night sky.
  paint.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance = vColor.rgb * vec3(0.17, 0.135, 0.10);');
  };
  if(grid && illuminate) illuminate(paint,grid);
  const masonry=maps && grid ? photoSurface(grid,maps,'wall') : plaster();
  if(!maps && grid && illuminate) illuminate(masonry,grid);
  const glow = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const wash = new T.MeshBasicMaterial({ vertexColors:true, transparent:true,
    blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide });
  const signs = new Map();
  let frame = new T.Matrix4(), angle = 0;
  function at(x, y, z, yaw, fn) {
    const saved = frame, prev = angle;
    frame = frame.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z));
    angle += yaw;
    fn();
    frame = saved;
    angle = prev;
  }
  function add(g, color, lit = false, material = lit ? glow : paint) {
    g.applyMatrix4(frame);
    const c = new T.Color(color);
    const attr = g.getAttribute('position');
    const colors = new Float32Array(attr.count * 3);
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    for (let i = 0; i < attr.count; i++) {
      const falloff=(max.y-attr.getY(i))/Math.max(.8,max.y-min.y);
      const weather=material===masonry && !maps ?
        1-.42*falloff**4*(.72+.28*Math.sin(attr.getX(i)*5+attr.getZ(i)*3)) : 1;
      const intensity=lit ? .84+.3*falloff : (.72+.65*falloff)*weather;
      colors[i*3]=c.r*intensity;
      colors[i*3+1]=c.g*intensity;
      colors[i*3+2]=c.b*intensity;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    if (!material.map && !material.normalMap) g.deleteAttribute('uv');
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(g);
  }
  // Additive warm falloff on the facade without a dynamic light.
  function uplight(x,y,z,w,h) {
    const g = new T.PlaneGeometry(w,h,8,6);
    add(g.translate(x,y+h/2,z),0xffa444,false,wash);
    const colors = g.attributes.color;
    for(let i=0;i<colors.count;i++) {
      const v = Math.floor(i/9)/6, u = (i%9-4)/4;
      const intensity = .56*v*v*(1-u*u)**3;
      colors.setXYZ(i,intensity,intensity*.38,intensity*.085);
    }
  }
  function solid(x,z,w,d) {
    const p = new T.Vector3(x,0,z).applyMatrix4(frame);
    solids.push({ x:p.x, z:p.z, hw:w/2, hd:d/2, rotY:angle });
  }
  function box(x,y,z,w,h,d,c,lit) {
    // Include solid upper storeys and plinths that have no collision of their own.
    if(lit || h<1 || Math.max(w,d)<3 || Math.min(w,d)<.5) {
      add(new T.BoxGeometry(w,h,d).translate(x,y,z),c,lit);
      return;
    }
    const g=new T.BoxGeometry(w,h,d,maps?1:Math.ceil(w),maps?1:5,maps?1:Math.ceil(d)).translate(x,y,z);
    const {position:p,normal:n,uv}=g.attributes;
    const layer=c===red ? 1 : 0;
    for(let i=0;i<p.count;i++) {
      const u=n.getX(i) ? -p.getZ(i)*n.getX(i) : p.getX(i);
      const v=n.getY(i) ? p.getZ(i) : p.getY(i);
      uv.setXY(i,u/3,v/3);
    }
    g.setAttribute('layer',new T.Float32BufferAttribute(new Float32Array(p.count).fill(layer),1));
    add(g,c,false,masonry);
  }
  function wall(x,z,w,h,d,c) {
    box(x,h/2,z,w,h,d,c);
    solid(x,z,w,d);
  }
  function column(x,y,z,r,h,c,top=r,lit=false,n=12) {
    add(new T.CylinderGeometry(top,r,h,n).translate(x,y+h/2,z),c,lit);
  }
  function oval(x,y,z,w,h,d,c,lit) {
    add(new T.SphereGeometry(1,9,6).scale(w,h,d).translate(x,y,z),c,lit);
  }
  function line(points,r,c,lit) {
    const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const fine = r <= .06;
    add(new T.TubeGeometry(path,fine ? points.length-1 : points.length*2,r,fine ? 4 : 6,false),c,lit);
  }
  // Rows run from eave to ridge. Shared vertices keep the curved tile beds smooth.
  function surface(u,v,point,c) {
    const pos = [], indices = [];
    for (let j=0;j<=v;j++) for (let i=0;i<=u;i++) {
      const a = pos.length/3, b = a+u+1;
      pos.push(...point(i/u,j/v));
      if (i<u && j<v) indices.push(a,b,a+1,b,b+1,a+1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    add(g,c);
  }
  function sign(text,x,y,z,w,h,vertical=false,color='#ffe586') {
    const key = text+color;
    if (!signs.has(key)) {
      const map = lettering(text,vertical,color);
      signs.set(key,new T.MeshBasicMaterial({ map, transparent:true, depthWrite:false }));
    }
    add(new T.PlaneGeometry(w,h).translate(x,y,z),0xffffff,true,signs.get(key));
  }
  draw({at,solid,box,wall,column,oval,line,surface,sign,uplight});
  for (const [material,parts] of batches) {
    group.add(new T.Mesh(mergeGeometries(parts),material));
  }
  return {name,group,x,z,rotY,replaces,solids};
}
