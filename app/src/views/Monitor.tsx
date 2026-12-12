import {useEffect,useMemo,useRef,type ReactNode} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {Snapshot} from '../session'
type Vec=[number,number,number]
type Block={size:Vec,at:Vec,color:string,r?:number,metal?:number}
const W=5.9674,H=3.3566
function Brick({size,at,color,r=0,metal=0.16}:Block){
  const [x,y,z]=size
  const geo=useMemo(()=>r?new RoundedBoxGeometry(x,y,z,2,r):new T.BoxGeometry(x,y,z),[x,y,z,r])
  useEffect(()=>()=>geo.dispose(),[geo])
  return <mesh position={at} geometry={geo}><meshStandardMaterial color={color} metalness={metal} roughness={.5}/></mesh>
}
function Screen({s}:{s:Snapshot}){
  const {width:w,height:h}=s.mode
  const texture=useMemo(()=>{
    const rgb=new Uint8Array(w*h*3)
    s.copyScreen(rgb)
    const tex=new T.DataTexture(rgb,w,h,T.RGBFormat)
    tex.flipY=true
    tex.colorSpace=T.SRGBColorSpace
    tex.generateMipmaps=false
    tex.minFilter=tex.magFilter=T.NearestFilter
    tex.needsUpdate=true
    return tex
  },[s.copyScreen,w,h])
  useEffect(()=>()=>texture.dispose(),[texture])
  const p=s.focus.ref
  const x=W*((p.x+.5)/w-.5),y=H*(.5-(p.y+.5)/h)
  return <>
    <mesh name="addressable" position-z={.012}>
      <planeGeometry args={[W,H]}/><meshBasicMaterial map={texture} toneMapped={false}/>
    </mesh>
    <group position={[x,y,.019]}>
      <mesh><ringGeometry args={[.067,.084,32]}/><meshBasicMaterial color="#5de1c4"/></mesh>
      {[0,1].map(i=><mesh key={i} rotation-z={i*Math.PI/2}><planeGeometry args={[.25,.009]}/><meshBasicMaterial color="#91f3d9"/></mesh>)}
    </group>
    <mesh position-y={H*(.5-(s.signal.signal.y+.5)/h)} position-z={.016} visible={s.signal.signal.de}>
      <planeGeometry args={[W,.008]}/><meshBasicMaterial color="#46d8be" transparent opacity={.6}/></mesh>
  </>
}
function Board({power=false}:{power?:boolean}){
  const w=power?1.45:1.75,h=1.44
  return <>
    <Brick size={[w,h,.035]} at={[0,0,0]} color={power?'#86623a':'#12594d'}/>
    {[-1,1].flatMap(a=>[-1,1].map(b=><mesh key={a+':'+b} position={[a*(w/2-.07),b*(h/2-.07),.022]}><ringGeometry args={[.025,.045,12]}/><meshStandardMaterial color="#d3ae6e"/></mesh>))}
    {Array.from({length:7},(_,i)=><Brick key={i} size={[.012,.65,.008]} at={[.15+i*.045,.18,.021]} color="#bd9b5b"/>)}
    {power?<>{[-.4,-.14,.12,.38].map(x=><mesh key={x} position={[x,.35,.13]} rotation-x={Math.PI/2}>
      <cylinderGeometry args={[.11,.11,.21,16]}/><meshStandardMaterial color="#4d5966"/></mesh>)}
      <Brick size={[.6,.47,.21]} at={[-.24,-.26,.12]} color="#d6b457"/>
      <Brick size={[.24,.5,.18]} at={[.38,-.24,.12]} color="#afb6b9"/></>:<>
      <Brick size={[.58,.53,.06]} at={[-.19,.13,.06]} color="#191f28"/>
      {[-.54,-.22,.1,.42].map(x=><Brick key={x} size={[.25,.29,.15]} at={[x,-.59,.08]} color="#b4c6cf"/>)}
      {[-.45,-.18,.09,.36].map(y=><Brick key={y} size={[.23,.115,.04]} at={[.55,y,.04]} color="#192126"/>)}
    </>}
  </>
}
export function MonitorModel({s,open}:{s:Snapshot,open:boolean}){
  const selected=s.focus.node
  const invalidate=useThree(x=>x.invalidate)
  const root=useRef<T.Group>(null)
  const amount=useRef(open?1:0)
  useFrame((state,dt)=>{
    const goal=open?1:0
    const a=amount.current=T.MathUtils.damp(amount.current,goal,9,Math.min(dt,.1))
    if(Math.abs(goal-a)<.002)amount.current=goal
    else invalidate()
    const matrices:number[]=[]
    for(const g of root.current!.children){
      const offset=g.userData.distance as Vec
      g.position.set(...offset).multiplyScalar(amount.current)
      g.updateMatrix()
      matrices.push(...g.matrix.elements)
    }
    const el=state.gl.domElement
    if(amount.current===goal){
      el.dataset.assembly=open?'open':'closed'
      el.dataset.positions=matrices.join(',')
    }else el.dataset.assembly='moving'
  })
  function part(id:string,distance:Vec,at:Vec,size:Vec,children:ReactNode){
    const node='desk.display'+(id?'.'+id:'')
    return <group key={node} userData={{node,distance}} name={node}>
      <group position={at}>{children}
        {selected===node&&open&&<mesh scale={1.04}><boxGeometry args={size}/><meshBasicMaterial color="#5de1c4" wireframe transparent opacity={.45} depthWrite={false}/></mesh>}
      </group>
    </group>
  }
  return <group ref={root}>
    {part('stand',[0,0,-2.85],[0,-1.45,-.5],[1.98,2.58,1.9],<>
      <Brick size={[2.1,.105,1.78]} at={[0,-1.24,.21]} r={.05} color="#a4b0ba" metal={.5}/>
      <Brick size={[1.97,.05,1.69]} at={[0,-1.27,.21]} r={.024} color="#333e48"/>
      <Brick size={[.54,2.38,.29]} at={[0,0,-.12]} r={.06} color="#a1afbb" metal={.5}/>
      <Brick size={[.26,.38,.015]} at={[0,-.66,.03]} r={.007} color="#273343"/>
      <Brick size={[1.08,.97,.4]} at={[0,1.3,0]} r={.07} color="#737e87"/>
    </>)}
    {part('cover',[0,0,-2.2],[0,0,-.36],[5.98,3.35,.17],<>
      <Brick at={[0,0,0]} size={[5.98,3.35,.17]} r={.08} color="#98a5af"/>
      <Brick at={[0,0,-.095]} size={[3.82,2,.07]} r={.035} color="#77818a"/>
      {Array.from({length:20},(_,i)=><Brick key={i} size={[.07,.2,.01]} at={[(i-9.5)*.16,.83,-.135]} color="#1e2732"/>)}
    </>)}
    {part('pcb',[0,0,-1.4],[0,0,-.26],[5.84,3.25,.05],<Brick at={[0,0,0]} size={[5.84,3.25,.05]} color="#97a6b0" r={.023} metal={.58}/>)}
    {part('power',[3.98,1.05,-.65],[-1.12,-.1,-.29],[1.46,1.46,.22],<Board power/>)}
    {part('interface',[2.05,-.68,-.65],[1.04,-.1,-.22],[1.76,1.46,.22],<Board/>)}
    {part('ffc',[1.42,.24,-.43],[.83,.91,-.165],[.56,1.12,.04],<>
      <Brick size={[.56,1.12,.028]} at={[0,0,0]} color="#e0b364"/>
      {[-.49,.49].map(y=><Brick key={y} size={[.58,.12,.045]} at={[0,y,0]} color="#456aa0"/>)}
    </>)}
    {part('usb',[1.95,.07,-.43],[2.65,-.84,-.19],[.48,1,.05],<>
      <Brick at={[0,0,0]} size={[.48,1,.05]} color="#1c7265"/>
      {[-.22,.22].map(y=><Brick key={y} size={[.34,.26,.12]} at={[.04,y,.08]} color="#b1bbc2"/>)}
    </>)}
    {part('light',[0,0,.4],[0,0,-.08],[W,H,.04],<mesh><boxGeometry args={[W,H,.04]}/><meshBasicMaterial color={new T.Color().setScalar(s.state.backlight*.82)}/></mesh>)}
    {part('panel',[0,0,1.29],[0,0,0],[W,H,.02],<>
      <Brick at={[0,0,0]} size={[W,H,.02]} color="#243540"/><Screen s={s}/>
    </>)}
    {part('',[0,0,2.1],[0,0,-.02],[6.1,3.52,.1],<>
      {[-1,1].map(side=><Brick key={side} size={[.066,3.45,.14]} at={[side*(W/2+.033),0,-.01]} r={.016} color="#343f4c"/>)}
      <Brick size={[6.095,.055,.14]} at={[0,H/2+.029,-.01]} color="#354354" r={.012}/>
      <Brick size={[6.095,.12,.14]} at={[0,-H/2-.06,-.01]} color="#303948" r={.015}/>
      <mesh position={[2.85,-1.732,.064]}><planeGeometry args={[.055,.019]}/><meshBasicMaterial color="#70f9ce"/></mesh>
    </>)}
    {part('control',[.15,-.45,.3],[2.37,-1.7,-.12],[.36,.1,.06],<Brick at={[0,0,0]} size={[.36,.1,.06]} color="#627e82"/>)}
    {part('sensor',[0,-.38,1.84],[0,-1.735,.055],[.14,.055,.025],<Brick at={[0,0,0]} size={[.14,.055,.025]} color="#131924"/>)}
  </group>
}
