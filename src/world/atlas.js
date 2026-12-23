import * as T from 'three'

export function random(seed) {
  let n=seed|0
  return ()=>{
    n=(n+0x6d2b79f5)|0
    let t=Math.imul(n^(n>>>15),1|n)
    t^=t+Math.imul(t^(t>>>7),61|t)
    return ((t^(t>>>14))>>>0)/4294967296
  }
}

function canvas(width,height) {
  const c=document.createElement('canvas')
  c.width=width; c.height=height
  return c.getContext('2d')
}

function texture(ctx) {
  const map=new T.CanvasTexture(ctx.canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=16
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  return map
}

export async function boards(signs) {
  await Promise.all([['Thai','NotoSansThai-Bold.ttf'],['Han','SignCJK.otf']].map(async ([name,file])=>{
    const font=new FontFace(name,'url('+new URL('../../vendor/fonts/'+file,import.meta.url).href+')')
    document.fonts.add(await font.load())
  }))
  const g=canvas(4096,4096)
  const palette=[['#cb0012','#ffdc45'],['#ee1710','#fff4ac'],['#ffc51a','#780014'],
    ['#800419','#fff4d6'],['#008757','#d4ff9c'],['#ffefcf','#ec1126'],['#103fc5','#fffbed']]
  const vertical=[],horizontal=[]
  function panel(x,y,w,h,i) {
    const [base,ink]=y>=2560&&i<=3?['#a60c14','#ffe28e']:palette[[0,1,2,3,0,5,4,1,6,2][i%10]]
    g.setTransform(1,0,0,1,x,y)
    g.shadowBlur=0
    g.fillStyle=base; g.fillRect(0,0,w,h)
    g.strokeStyle=ink;g.lineWidth=6;g.strokeRect(10,10,w-20,h-20)
    g.lineWidth=2;g.strokeRect(20,20,w-40,h-40)
    g.fillStyle=ink;g.shadowColor=ink;g.shadowBlur=2
    g.textAlign='center'; g.textBaseline='middle'
    return {uv:[(x+2)/4096,1-(y+h-2)/4096,(x+w-2)/4096,1-(y+2)/4096],color:base}
  }
  signs.vertical.forEach((s,i)=>{
    vertical.push(panel(i%12*336,Math.floor(i/12)*1280,336,1280,i))
    const step=1190/s.length
    g.font=Math.min(265,step*0.94)+'px Han'
    Array.from(s).forEach((ch,j)=>g.fillText(ch,168,48+step*(j+0.5),286))
  })
  const english=['GOLD SHOP','GOLD SHOP','RESTAURANT','NOODLES','BIRD NEST','PHARMACY',
    'RICE SOUP','SEAFOOD','CHESTNUTS','SOY MILK','HOTEL','NOODLES','BAKERY','TEA HOUSE','DIM SUM']
  signs.horizontal.forEach((s,i)=>{
    horizontal.push(panel(i%4*1024,2560+Math.floor(i/4)*256,1024,256,i+2))
    g.font='110px Thai'; g.fillText(s,512,111,928)
    g.font='bold 52px sans-serif';g.fillText(english[i] || signs.english[i%signs.english.length],512,196,905)
  })
  return {map:texture(g),vertical,horizontal}
}
