import {check} from '../../domain'
import {point,triplet,type Mode,type Point,type RGB} from '../../domain/data'
import type {Change,Frame,Payload,Recipe,Source} from '../../simulation/contracts'

export function edit(recipe:Recipe,c:Change):Recipe {
  if(c.kind==='SetBacklight')return recipe
  if(c.kind==='SetSolid')return {solid:c.rgb,pixels:[]}
  const rest=recipe.pixels.filter(p=>p.at.x!==c.at.x||p.at.y!==c.at.y)
  return {solid:recipe.solid,pixels:[...rest,{at:c.at,rgb:c.rgb}]}
}
export function lookup(recipe:Recipe,p:Point){
  return recipe.pixels.findLast(v=>v.at.x===p.x&&v.at.y===p.y)?.rgb??recipe.solid
}
class Raster implements Payload {
  #data: Uint8Array
  constructor(readonly frame:Frame,readonly mode:Mode,data:Uint8Array){this.#data=data}
  get length(){return this.#data.length}
  sameContent(other:Payload):boolean{return other instanceof Raster&&this.#data===other.#data}
  sample(p:Point){return triplet(this.#data,point(this.mode,p)*3)}
  copyTo(dest:Uint8Array,row:number){
    const i=point(this.mode,{x:0,y:row})*3
    check(dest.length===this.frame.strideBytes,'invalidStride')
    dest.set(this.#data.subarray(i,i+dest.length))
  }
}
function solid(bytes:Uint8Array,c:RGB){
  bytes.set(c)
  for(let n=3;n<bytes.length;n*=2)bytes.copyWithin(n,0,n)
}
export function generator(m:Mode):Source {
  let prev:Recipe|undefined,bytes:Uint8Array
  return {
    id:'recipe-v1',origin:'synthetic',sample:lookup,
    produce(frame,recipe){
      if(prev!==recipe){
        bytes=new Uint8Array(3*m.width*m.height)
        solid(bytes,recipe.solid)
        for(const {at,rgb} of recipe.pixels)bytes.set(rgb,point(m,at)*3)
        prev=recipe
      }
      return new Raster(frame,m,bytes)
    }
  }
}
