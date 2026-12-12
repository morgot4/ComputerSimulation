import { check } from '../../domain'
import {
  sameRun,
  pixel,
  point,
  triplet,
  channels,
  type Mode,
  type Run,
  type PixelRef,
  type RGB,
} from '../../domain/data'
import type { Received, Payload, Frame } from '../../simulation/contracts'

import { decode, encode } from '../../domain/color'
export { decode, encode }
const targets = Float64Array.from({ length: 256 }, (_, i) => decode(i / 255))
export const luminance = ([r, g, b]: RGB) =>
  0.2126390058715104 * r + 0.7151686787677559 * g + 0.0721923153607337 * b
export function decay(dt: bigint, tau: bigint) {
  check(dt >= 0n && tau > 0n && dt <= BigInt(Number.MAX_SAFE_INTEGER), 'invalidTime')
  return Math.exp(-Number(dt) / Number(tau))
}
export const evolve = (a: number, target: number, k: number) => (k === 1 ? a : target + (a - target) * k)
type Row = {
  anchor: bigint
  last: bigint | null
  frame: Frame | null
  n: number
  event: string | null
  codes: Uint8Array
  levels: Float64Array
}
export class Panel {
  private rows: Row[]
  private scratch: Uint8Array
  private previous?: Payload
  private repeat = false
  private cursor = 0
  constructor(
    private run: Run,
    private m: Mode,
    readonly tau = m.clock / 200n,
  ) {
    check(tau > 0n, 'invalidTime')
    this.rows = Array.from({ length: m.height }, () => ({
      anchor: 0n,
      last: null,
      frame: null,
      n: -1,
      event: null,
      codes: new Uint8Array(3),
      levels: new Float64Array(3),
    }))
    this.scratch = new Uint8Array(m.width * 3)
  }
  latch(r: Received) {
    const { span: s, received: t } = r,
      { scan, row: y } = s
    sameRun(this.run, r.run)
    sameRun(this.run, s.run)
    sameRun(this.run, scan.run)
    sameRun(this.run, scan.image.frame.run)
    check(
      scan.mode === this.m &&
        s.mode === this.m.id &&
        t === s.end &&
        r.value === scan.scan + '/y' + y + '/receive',
      'invalidRow',
    )
    check(
      y === this.cursor % this.m.height && scan.index === Math.floor(this.cursor / this.m.height),
      'outOfOrderRow',
    )
    const row = this.rows[y]!
    if (y === 0) this.repeat = !!this.previous && scan.image.sameContent(this.previous)
    if (!this.repeat) {
      scan.image.copyTo(this.scratch, y)
      this.update(row, t)
    }
    if (y === this.m.height - 1) this.previous = scan.image
    this.cursor++
    row.last = t
    row.n = scan.index
    row.frame = scan.image.frame
    row.event = scan.scan + '/y' + y + '/latch'
    return row.event
  }
  private update(row: Row, t: bigint) {
    const src = this.scratch
    // A uniform row stays compressed only while both its codes and its history are uniform.
    let size = src.length
    if (row.codes.length === 3) {
      size = 3
      for (let i = 3; i < src.length; i++)
        if (src[i] !== src[i - 3]) {
          size = src.length
          break
        }
    }
    let i = 0
    while (i < size && src[i] === row.codes[i]) i++
    if (i === size) return
    const k = decay(t - row.anchor, this.tau)
    const old = row.levels,
      codes = row.codes
    if (size !== old.length) {
      row.levels = new Float64Array(size)
      row.codes = new Uint8Array(size)
    }
    for (let j = 0; j < size; j++) {
      const index = size === old.length ? j : j % 3
      row.levels[j] = evolve(old[index]!, targets[codes[index]!]!, k)
    }
    row.codes.set(src.subarray(0, size))
    row.anchor = t
  }
  observe(ref: PixelRef, tick: bigint, backlight: number, backlightValue: string) {
    pixel(this.m, ref)
    const row = this.rows[ref.y]!
    check(tick >= (row.last ?? 0n), 'historyUnavailable')
    const i = row.codes.length === 3 ? 0 : 3 * ref.x
    const held = triplet(row.codes, i),
      k = decay(tick - row.anchor, this.tau)
    const targetLinear = channels((c) => targets[held[c]!]!)
    const level = channels((c) => evolve(row.levels[i + c]!, targetLinear[c]!, k))
    const outputLinear = channels((c) => level[c]! * backlight)
    return {
      ref,
      tick,
      run: this.run,
      lastLatch: row.last,
      lastEvent: row.event,
      n: row.n,
      frame: row.frame?.frame ?? null,
      scan: row.last === null ? null : 's' + row.n,
      backlightValue,
      backlight,
      anchorTick: row.anchor,
      held,
      targetLinear,
      level,
      outputLinear,
      preview: channels((c) => encode(outputLinear[c]!)),
    }
  }
  codes(x: number, y: number) {
    point(this.m, { x, y })
    const row = this.rows[y]!
    return triplet(row.codes, row.codes.length === 3 ? 0 : 3 * x)
  }
  copy(dest: Uint8Array) {
    const w = this.m.width * 3
    check(dest.length === w * this.m.height, 'invalidStride')
    this.rows.forEach(({ codes }, y) => {
      const start = y * w
      dest.set(codes, start)
      for (let n = codes.length; n < w; n *= 2)
        dest.copyWithin(start + n, start, start + Math.min(n, w - n))
    })
  }
  get bytes() {
    return (
      this.rows.reduce((n, r) => n + r.codes.byteLength + r.levels.byteLength, 0) +
      this.scratch.byteLength
    )
  }
}
export type PixelState = ReturnType<Panel['observe']>
