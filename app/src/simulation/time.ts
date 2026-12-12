import { check } from '../domain'
import type { Mode } from '../domain/data'
import type { Input } from './contracts'
export const ready = (m: Mode, fps: number, k: number) =>
  (BigInt(k) * m.clock + BigInt(fps - 1)) / BigInt(fps)
export function order(a: Input, b: Input) {
  return a.tick === b.tick ? (a.seq < b.seq ? -1 : a.seq > b.seq ? 1 : 0) : a.tick < b.tick ? -1 : 1
}
export function range(m: Mode, t: bigint) {
  check(typeof t === 'bigint' && t >= 0n && t <= m.horizon, 'outOfRange', 'tick')
}
export class Scheduler {
  tick = -1n
  input = 0
  frame = 0
  scan = 0
  row = 0
  nextFrame = 0n
  nextScan = 0n
  latch: bigint
  constructor(
    readonly mode: Mode,
    readonly fps: number,
    readonly log: Input[],
  ) {
    this.latch = BigInt(mode.width)
    log.sort(order)
  }
  next() {
    let t = this.nextFrame < this.nextScan ? this.nextFrame : this.nextScan
    if (this.latch < t) t = this.latch
    const input = this.log[this.input]
    return input && input.tick < t ? input.tick : t
  }
  advance(t: bigint, dispatch: (phase: 0 | 1 | 2 | 3, index: number, tick: bigint) => void) {
    const m = this.mode
    range(m, t)
    check(t >= this.tick, 'timeRegression')
    for (let at = this.next(); at <= t; at = this.next()) {
      while (this.log[this.input]?.tick === at) dispatch(0, this.input++, at)
      if (this.nextFrame === at) {
        dispatch(1, this.frame++, at)
        this.nextFrame = ready(m, this.fps, this.frame)
      }
      if (this.nextScan === at) {
        dispatch(2, this.scan++, at)
        this.nextScan = BigInt(this.scan) * m.period
      }
      if (this.latch === at) {
        dispatch(3, this.row, at)
        this.row = (this.row + 1) % m.height
        this.latch = this.row === 0 ? this.nextScan + BigInt(m.width) : at + m.line
      }
      this.tick = at
    }
    this.tick = t
  }
  insert(c: Input) {
    range(this.mode, c.tick)
    check(c.tick > this.tick, 'phaseClosed')
    check(this.log.length < 4096, 'commandLimit')
    check(!this.log.some((item) => item.seq === c.seq), 'invalidSequence')
    this.log.push(c)
    this.log.sort(order)
  }
}
