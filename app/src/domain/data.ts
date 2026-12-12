import { check, type Id } from './index'

export type Run = Id<'run'>
export type Point = Readonly<{ x: number; y: number }>
export type RGB = readonly [number, number, number]
export type Scope = 'model' | 'device'
export type PixelRef = Point & { panel: string; channel: 0 | 1 | 2 }
export type Axis = readonly [number, number, number, number]
export type Assembly = 'bench' | 'desk'
export type Mode = Readonly<{
  id: string
  assembly: Assembly
  h: Axis
  v: Axis
  sync: '-/-' | '+/-'
  clock: bigint
  encoding: 'RGB8-full-sRGB'
  progressive: true
  width: number
  height: number
  line: bigint
  period: bigint
  horizon: bigint
}>
export const origin = { x: 17, y: 2 } as const
export const black: RGB = [0, 0, 0]
export function point(m: Mode, p: Point) {
  check(
    p &&
      Number.isInteger(p.x) &&
      Number.isInteger(p.y) &&
      p.x >= 0 &&
      p.y >= 0 &&
      p.x < m.width &&
      p.y < m.height,
    'invalidCoordinate',
    'point',
  )
  return p.y * m.width + p.x
}
export function pixel(m: Mode, p: PixelRef) {
  point(m, p)
  check(p.panel === m.assembly + '.display.panel' && [0, 1, 2].includes(p.channel), 'invalidPixel')
}
export function rgb(v: RGB) {
  check(
    Array.isArray(v) && v.length === 3 && [...v].every((c) => Number.isInteger(c) && c >= 0 && c <= 255),
    'invalidCode',
    'rgb',
  )
}
export function unit(v: number) {
  check(Number.isFinite(v) && v >= 0 && v <= 1, 'outOfRange', 'backlight')
}
export function sameRun(run: Run, other: Run) {
  check(run === other, 'foreignRun', 'run')
}
export function triplet(a: ArrayLike<number>, i = 0): RGB {
  return [a[i]!, a[i + 1]!, a[i + 2]!]
}
export function channels(fn: (i: number) => number): RGB {
  return [fn(0), fn(1), fn(2)]
}
export function fixed<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    for (const value of Object.values(o)) fixed(value)
    Object.freeze(o)
  }
  return o
}
