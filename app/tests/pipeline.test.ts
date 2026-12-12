import { test, expect } from 'vitest'
import { key } from '../src/domain'
import { origin, type PixelRef, type RGB } from '../src/domain/data'
import { modes } from '../src/catalog'
import { example } from '../src/scenarios'
import { Engine } from '../src/session/engine'
import { Receiver } from '../src/models/monitor/receiver'
import { decay, evolve, luminance, decode, encode } from '../src/models/monitor/panel'
import { line, signals, latest } from '../src/models/output'
import { transfer } from '../src/models/link'

export const ref: PixelRef = { ...origin, panel: 'bench.display.panel', channel: 1 }
const m = modes.bench
const run = (fps = 30) => new Engine(example(m, 'test', fps, false))
const black: RGB = [0, 0, 0],
  amber: RGB = [255, 128, 0]
test('V04 · fixed RGB frame and immutable edits', () => {
  const e = run(60),
    p = e.active.image
  expect(p.length).toBe(1152000)
  expect(p.sample(origin)).toEqual(amber)
  expect(p.sample({ x: 18, y: 2 })).toEqual(black)
  const dest = new Uint8Array(2400)
  p.copyTo(dest, 2)
  expect([...dest.slice(4851 - 4800, 54)]).toEqual(amber)
  dest.fill(0)
  e.input({ kind: 'SetSolid', rgb: black })
  e.advance(m.period)
  expect(p.sample(origin)).toEqual(amber)
  expect(e.active.image.sample(origin)).toEqual(black)
  for (const dt of [-1n, 0n, 1n])
    expect(latest([p, e.active.image], m.period + dt)).toBe(dt < 0 ? p : e.active.image)
})
test('V05 · boundaries, flags and rates', () => {
  for (const [fps, chosen] of [
    [30, [0, 0, 1, 1]],
    [60, [0, 1, 2, 3]],
    [120, [0, 2, 4, 6]],
  ] as const) {
    const e = run(fps)
    e.advance(3n * m.period)
    expect(e.scans).toEqual(chosen)
  }
  let n = 0
  for (let t = 0; t < 487200; t++) {
    const s = signals(m, BigInt(t)),
      x = t % 928,
      y = Math.floor(t / 928)
    if (s.h !== (x < 840 || x >= 888) || s.v !== (y < 493 || y >= 496) || s.de !== (x < 800 && y < 480))
      throw Error(String(t))
    n += Number(s.de)
  }
  expect(n).toBe(384000)
  const e = run(120)
  e.advance(243600n)
  expect(e.read(ref).signal).toMatchObject({ x: 464, y: 262 })
  expect(e.latest.frame).toBe('f1')
  e.advance(243936n)
  expect(e.observe({ ...ref, y: 262 }).frame).toBe('f0')
  e.advance(m.period - 1n)
  expect(e.writes).toBe(480)
  expect(e.observe({ ...ref, y: 479, x: 799 }).lastLatch).toBe(445312n)
  e.advance(m.period)
  expect(e.frames[1]!.superseded).toBe(true)
})
test('V06 · invalid blocks do not advance receiver', () => {
  const e = run(),
    s = e.active,
    r = new Receiver(e.run, m),
    other = key('run', 'branch')
  const good = transfer(e.run, m, line(s, 0), 800n)
  for (const bad of [
    { ...good, length: 1 },
    { ...good, mode: 'qhd' },
    { ...good, run: other },
    { ...good, scan: { ...s, run: other } },
    { ...good, row: 1 },
    { ...good, scan: { ...s, index: -1 } },
    { ...good, begin: 1n },
  ]) {
    expect(() => r.accept(bad, 800n, s)).toThrow()
  }
  r.accept(good, 800n, s)
  expect(() => r.accept(good, 800n, s)).toThrow('outOfOrderRow')
  const values: RGB[] = [
    [255, 0, 0],
    [0, 255, 0],
    [0, 0, 255],
    [1, 1, 1],
  ]
  values.forEach((rgb, x) => e.input({ kind: 'SetPixel', at: { x, y: 0 }, rgb }))
  e.advance(2n * m.period + 800n)
  values.forEach((rgb, x) => expect(e.observe({ ...ref, x, y: 0 }).held).toEqual(rgb))
})
test('V07 · sRGB, Y, response and invalid τ', () => {
  for (const [code, v] of [
    [0, 0],
    [10, 0.003035269835488375],
    [11, 0.003346535763899158],
    [128, 0.2158605001138992],
    [255, 1],
  ] as const)
    expect(decode(code / 255)).toBeCloseTo(v, 12)
  for (let i = 0; i < 256; i++) {
    expect(encode(decode(i / 255))).toBe(i)
    if (i) expect(decode(i / 255)).toBeGreaterThan(decode((i - 1) / 255))
  }
  expect(luminance([1, 1, 1])).toBeCloseTo(1, 12)
  expect(luminance([0, 1, 0])).toBeCloseTo(0.7151686787677559, 12)
  const k = decay(1n, 1n)
  expect(evolve(evolve(0, 1, k), 0, k)).toBeCloseTo(0.2325441579348296, 12)
  expect(() => decay(0n, 0n)).toThrow()
  expect(() => decay(-1n, 1n)).toThrow()
})
test('V07 · one-pixel-v1, late observation, repeat, change and decay', () => {
  const spec = example(m, 'one-pixel-v1', 30, true)
  const e = new Engine(spec)
  for (const tick of [
    0n,
    1872n,
    1873n,
    1874n,
    2655n,
    2656n,
    148816n,
    487200n,
    489856n,
    974400n,
    977056n,
    1123216n,
  ]) {
    e.advance(tick)
    const state = e.observe(ref),
      fresh = new Engine(spec)
    fresh.advance(tick)
    expect(fresh.observe(ref)).toEqual(state)
    if (tick === 1873n) expect(e.read(ref).wire).toEqual(amber)
    if (tick < 2656n) expect(state.lastEvent).toBeNull()
    if (tick === 2656n) {
      expect(state.level).toEqual(black)
      expect(state.held).toEqual(amber)
      expect(e.detail.slice(-3).map((v) => v.phase)).toEqual([3, 4, 5])
    }
    if (tick === 148816n) {
      expect(state.preview).toEqual([208, 103, 0])
      expect(state.level[1]).toBeCloseTo(0.1364498599610099, 12)
    }
    if (tick === 487200n) expect(state.scan).toBe('s0')
    if (tick === 489856n) {
      expect(state.anchorTick).toBe(2656n)
      expect(state.level[0]).toBeCloseTo(0.9643260066527476, 12)
    }
    if (tick === 974400n) expect([e.active.image.frame.frame, state.frame]).toEqual(['f1', 'f0'])
    if (tick === 977056n) {
      expect(state.held).toEqual(black)
      expect(state.level[0]).toBeCloseTo(0.9987273661986602, 12)
    }
    console.log(
      String(tick),
      state.frame,
      state.scan,
      state.held.join(','),
      state.level[1],
      state.preview.join(','),
    )
  }
})
test('V07 · one changed bit, common anchor, long repeat', () => {
  const e = run(60)
  e.input({ kind: 'SetPixel', at: { x: 18, y: 2 }, rgb: [1, 0, 0] })
  e.input({ kind: 'SetPixel', at: origin, rgb: [255, 129, 0] })
  e.advance(977056n)
  expect(e.observe(ref).anchorTick).toBe(489856n)
  expect(e.observe(ref).level[1]).toBeCloseTo(0.2191207182167584, 12)
  expect(e.observe(ref).level[0]).toBeCloseTo(0.9987273661986602, 12)
  expect(e.observe({ ...ref, x: 18 }).level[0]).toBeCloseTo(decode(1 / 255) * (1 - Math.exp(-10 / 3)), 12)
})
test('V07 · backlight stays independent, rounding boundary', () => {
  const e = run()
  e.input({ kind: 'SetBacklight', value: 0 }, 10000n)
  e.input({ kind: 'SetBacklight', value: 0.5371118178270282 }, 489859n)
  e.advance(148816n)
  expect(e.observe(ref).preview).toEqual(black)
  expect(e.observe(ref).level[1]).toBeCloseTo(0.1364498599610099, 12)
  for (const [t, allowed] of [
    [489859n, [190]],
    [489860n, [190, 191]],
    [489861n, [191]],
  ] as const) {
    e.advance(t)
    const s = e.observe(ref),
      v = 0.5371118178270282 * (1 - Math.exp(-Number(t - 2656n) / 146160))
    expect(s.outputLinear[0]).toBeCloseTo(v, 12)
    expect(allowed).toContain(s.preview[0])
    expect(s.preview[0]).toBeGreaterThanOrEqual(encode(v - 1e-12))
    expect(s.preview[0]).toBeLessThanOrEqual(encode(v + 1e-12))
  }
})
