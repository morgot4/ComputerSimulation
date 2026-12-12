import { check } from '../../domain'
import { point, triplet, type Mode, type Point, type RGB } from '../../domain/data'
import type { Change, Frame, Payload, Recipe, Source } from '../../simulation/contracts'

export function edit(recipe: Recipe, c: Change): Recipe {
  if (c.kind === 'SetBacklight') return recipe
  if (c.kind === 'SetSolid') return { solid: c.rgb, pixels: [] }
  const rest = recipe.pixels.filter((p) => p.at.x !== c.at.x || p.at.y !== c.at.y)
  return { ...recipe, pixels: [...rest, { at: c.at, rgb: c.rgb }] }
}
export function pattern(m: Mode, recipe: Recipe, p: Point, k: number): RGB {
  const { x, y } = p,
    w = m.width,
    h = m.height
  switch (recipe.pattern) {
    case 'gradient': {
      const u = x / (w - 1),
        v = y / (h - 1)
      return [Math.round(255 * u), Math.round(255 * (1 - v)), Math.round(255 * (1 - u * v))]
    }
    case 'triangle': {
      const u = (x + 0.5) / w,
        v = (y + 0.5) / h
      return v <= 0.85 && v >= 0.15 && Math.abs(u - 0.5) <= 0.5 * (v - 0.15)
        ? [255, 128, 0]
        : [18, 34, 59]
    }
    case 'sequence':
      return k % 2 === 0 ? [30, 179, 187] : [235, 109, 66]
    default:
      return recipe.solid
  }
}
class Raster implements Payload {
  #data: Uint8Array
  constructor(
    readonly frame: Frame,
    readonly mode: Mode,
    data: Uint8Array,
  ) {
    this.#data = data
  }
  get length() {
    return this.#data.length
  }
  sameContent(other: Payload): boolean {
    return other instanceof Raster && this.#data === other.#data
  }
  sample(p: Point) {
    return triplet(this.#data, point(this.mode, p) * 3)
  }
  copyTo(dest: Uint8Array, row: number) {
    const i = point(this.mode, { x: 0, y: row }) * 3
    check(dest.length === this.frame.strideBytes, 'invalidStride')
    dest.set(this.#data.subarray(i, i + dest.length))
  }
}
function solid(bytes: Uint8Array, c: RGB) {
  bytes.set(c)
  for (let n = 3; n < bytes.length; n *= 2) bytes.copyWithin(n, 0, n)
}
export function generator(m: Mode): Source {
  let prev: Recipe | undefined, bytes: Uint8Array
  return {
    id: 'recipe-v1',
    origin: 'synthetic',
    sample: (recipe, p, k) =>
      recipe.pixels.findLast((v) => v.at.x === p.x && v.at.y === p.y)?.rgb ?? pattern(m, recipe, p, k),
    produce(frame, recipe) {
      if (prev !== recipe || recipe.pattern === 'sequence') {
        bytes = new Uint8Array(3 * m.width * m.height)
        if (recipe.pattern === 'gradient' || recipe.pattern === 'triangle') {
          let i = 0
          for (let y = 0; y < m.height; y++)
            for (let x = 0; x < m.width; x++) {
              const [r, g, b] = pattern(m, recipe, { x, y }, frame.index)
              bytes[i++] = r
              bytes[i++] = g
              bytes[i++] = b
            }
        } else solid(bytes, pattern(m, recipe, { x: 0, y: 0 }, frame.index))
        for (const { at, rgb } of recipe.pixels) bytes.set(rgb, point(m, at) * 3)
        prev = recipe
      }
      return new Raster(frame, m, bytes)
    },
  }
}
