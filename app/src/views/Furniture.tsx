import { memo, useEffect, useMemo } from 'react'
import type {} from '@react-three/fiber'
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry,
  Float32BufferAttribute, PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type XYZ = [number, number, number]
const turn = Math.PI * 2
const caseX = 4.31
const surface = '#263140'
const edge = '#526171'
const graphite = '#161e2a'
const inset = '#080e16'
const mint = '#79e9d3'

// Each material gets a single mesh. Local y=0 is the desk surface.
function makeFurniture() {
  const matte: BufferGeometry[] = []
  const leds: BufferGeometry[] = []
  const shadows: BufferGeometry[] = []
  function add(shape: BufferGeometry, color: string, at: XYZ, lit = false) {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.translate(...at)
    const c = new Color(color)
    const tints = new Float32Array(g.getAttribute('position').count * 3)
    for (let i=0; i<tints.length; i+=3) c.toArray(tints,i)
    g.setAttribute('color',new Float32BufferAttribute(tints,3))
    ;(lit ? leds : matte).push(g)
  }
  function box(color: string, at: XYZ, size: XYZ, radius = 0, lit = false) {
    const g = radius ? new RoundedBoxGeometry(...size,1,radius) : new BoxGeometry(...size)
    add(g,color,at,lit)
  }
  function cable(points: XYZ[], radius: number) {
    const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)))
    add(new TubeGeometry(curve,48,radius,6),inset,[0,0,0])
  }
  function contact(x: number, y: number, z: number, width: number, depth: number) {
    const g=new PlaneGeometry(width,depth,12,12)
    const uv=g.getAttribute('uv')
    const colors=[]
    for(let i=0;i<uv.count;i++){
      const d=(uv.getX(i)*2-1)**2+(uv.getY(i)*2-1)**2
      colors.push(0,0,0,0.82*Math.max(0,1-d)**2)
    }
    g.setAttribute('color',new Float32BufferAttribute(colors,4))
    shadows.push(g.rotateX(-Math.PI/2).translate(x,y,z))
  }

  // Bevelled top, front trim, supporting frame and feet.
  box(surface,[0,-.17,.23],[11.65,.34,6.45],.09)
  box('#425263',[0,-.133,3.456],[11.44,.023,.013])
  box(graphite,[0,-.358,.23],[11.27,.09,6.09],.03)
  for(const x of [-5.15,5.15]){
    box(graphite,[x,-3.93,.15],[.39,7.1,.6],.075)
    box(surface,[x,-7.51,.15],[.54,.18,4.4],.08)
  }
  contact(0,.006,-.04,4.3,3.1)
  cable([[.45,1.12,-.36],[.48,.21,-.97],[1.22,.08,-1.23],
    [2.78,.056,-1.88],[3.42,.066,-2.61],[4.12,.29,-2.56],[4.22,1.17,-2.08]],.043)

  // Compact tower. The fan discs face the positive z direction.
  contact(caseX,.007,-.34,3.38,5.16)
  for(const dx of [-.61,.61])for(const z of [-1.6,.72]){
    box(inset,[caseX+dx,.076,z],[.34,.152,.39],.035)
  }
  box('#384452',[caseX,1.87,-.57],[1.91,3.46,3.48],.098)
  box(graphite,[caseX,1.87,1.176],[1.835,3.365,.116],.052)
  box(inset,[caseX,1.762,1.233],[1.655,2.994,.028],.014)
  for(const y of [1.035,2.485]){
    const disc=(r:number,z:number,color:string)=>
      add(new CylinderGeometry(r,r,.032,40).rotateX(Math.PI/2),color,[caseX,y,z])
    disc(.711,1.262,'#263848')
    disc(.645,1.282,'#0d1620')
    for(let k=0;k<9;k++){
      const a=turn*k/9
      add(new SphereGeometry(1,8,5).scale(.133,.287,.026).rotateZ(a+.44),
        '#2c4050',[caseX-.357*Math.sin(a),y+.357*Math.cos(a),1.304])
    }
    for(const [r,tint,width] of [[.692,'#2b817b',.017],[.637,mint,.024],[.596,'#439d93',.009]] as const){
      add(new TorusGeometry(r,width,5,48),tint,[caseX,y,1.323],true)
    }
    disc(.17,1.327,'#455563')
    disc(.125,1.348,graphite)
  }
  box(edge,[caseX,3.285,1.232],[1.59,.015,.022])
  for(const dx of [-.61,-.312]){
    box(inset,[caseX+dx,3.41,1.236],[.195,.078,.025])
    box('#668ba1',[caseX+dx,3.407,1.254],[.148,.019,.016])
  }
  add(new TorusGeometry(.059,.012,5,24),mint,[caseX+.622,3.414,1.249],true)
  for(let i=0;i<19;i++){
    box(graphite,[caseX,3.603,-1.83+i*.123],[1.342,.009,.058])
  }
  for(const side of [-1,1]){
    box('#24303d',[caseX+side*.956,1.87,-.574],[.024,3.18,3.18])
    for(let i=0;i<11;i++)box(inset,[caseX+side*.972,.528+i*.086,-.71],[.015,.043,2.36])
  }

  // Desk mat with a stitched edge, compact keyboard and mouse.
  box('#485666',[.318,.023,1.987],[5.997,.046,2.037],.02)
  box('#101924',[.318,.048,1.987],[5.954,.015,1.994])
  contact(-.34,.06,2.04,5.15,1.86)
  box('#445364',[-.34,.126,2.025],[3.78,.139,1.34],.059)
  box(graphite,[-.34,.19,2.025],[3.721,.082,1.266],.038)
  const rows=[
    [1,...Array<number>(16).fill(1)],
    [...Array<number>(13).fill(1),2,1,1],
    [1.5,...Array<number>(12).fill(1),1.5,1,1],
    [1.75,...Array<number>(11).fill(1),2.25,1,1],
    [2.25,...Array<number>(10).fill(1),2.75,1,1],
    [1.25,1.25,1.25,6.25,1.25,1.25,1.5,1,1,1]
  ]
  rows.forEach((row,r)=>{
    let start=-2.095
    row.forEach((units,index)=>{
      const accent=(r===0&&index===0)||(r===3&&units===2.25)
      const tint=accent?'#5ecaba':units>1||r===0?'#394657':'#667686'
      const width=units*.206
      box(tint,[start+width/2,.27,1.51+r*.205],[width-.022,.106,.176],.024)
      start+=width
    })
  })
  box(mint,[1.34,.178,2.692],[.15,.015,.016],0,true)
  const mx=2.478, mz=2.038
  contact(mx,.061,mz,1.33,1.85)
  add(new SphereGeometry(1,20,12).scale(.355,.159,.568),inset,[mx,.152,mz])
  add(new SphereGeometry(1,20,12,0,turn,0,Math.PI/2).scale(.348,.249,.563),
    '#627285',[mx,.157,mz])
  add(new SphereGeometry(1,10,6).scale(.046,.052,.11),graphite,[mx,.387,mz-.15])
  box(mint,[mx,.438,mz-.145],[.027,.007,.08],0,true)
  cable([[mx,.196,mz-.53],[mx+.12,.104,1.15],[2.65,.047,.55],[2.45,.032,-.51],[3.26,.031,-1.26],[3.59,.216,-2.12]],.023)

  // A small rosette of broad, tapered, curved leaves on the left.
  const px=-4.25,pz=-.14
  contact(px,.007,pz,2.22,1.87)
  add(new CylinderGeometry(.589,.424,.86,24),'#82909c',[px,.436,pz])
  add(new CylinderGeometry(.611,.611,.095,24),'#a2afb9',[px,.865,pz])
  add(new CylinderGeometry(.553,.553,.025,24),graphite,[px,.917,pz])
  for(let i=0;i<18;i++){
    const a=2.4*i
    const height=.63+.053*i+.09*Math.sin(i)
    const reach=.98-.041*i
    const leaf=new SphereGeometry(1,10,8)
    const coords=leaf.getAttribute('position')
    for(let j=0;j<coords.count;j++){
      const t=(coords.getY(j)+1)*.5
      coords.setXYZ(j,.178*coords.getX(j)*(1.2-t),height*(t+.14*Math.sin(Math.PI*t)),reach*t*t+.052*coords.getZ(j))
    }
    leaf.computeVertexNormals()
    add(leaf.rotateY(a),['#256255','#388271','#469886','#75b69b'][i%4]!,
      [px+.086*Math.sin(a),.92,pz+.086*Math.cos(a)])
  }
  return [mergeGeometries(matte),mergeGeometries(leds),mergeGeometries(shadows)] as const
}

export const Furniture=memo(function Furniture(){
  const parts=useMemo(makeFurniture,[])
  useEffect(()=>()=>{for(const g of parts) g.dispose()},[parts])
  return <group position={[0,-2.75,0]}>
    <mesh geometry={parts[0]}>
      <meshStandardMaterial vertexColors roughness={.71} metalness={.14}/>
    </mesh>
    <mesh geometry={parts[1]}>
      <meshBasicMaterial vertexColors toneMapped={false}/>
    </mesh>
    <mesh geometry={parts[2]}>
      <meshBasicMaterial vertexColors transparent depthWrite={false}/>
    </mesh>
  </group>
})
