import { test, expect } from 'vitest'
import { origin, black, type PixelRef } from '../src/domain/data'
import { key } from '../src/domain'
import { modes, example, Lab } from '../src/session'
import { History } from '../src/session/history'
import { generator } from '../src/models/source'
const m = modes.bench,
  ref: PixelRef = { ...origin, panel: 'bench.display.panel', channel: 1 }
const cmd = { kind: 'SetPixel', at: origin, rgb: black } as const
const h0 = () => new History(example(m, 'parent', 30, true))
const query = (h: History) =>
  ({ scope: 'model', ref, quantity: 'outputLinear', run: h.engine.run, tick: h.tick }) as const
test('V08 · latest write, continuous segment, old event, no cross-run access', () => {
  const h = h0()
  h.seek(2656n)
  expect(h.explain(query(h)).segments[0]!.weight).toBe(0)
  h.seek(489856n)
  const trace = h.explain(query(h))
  expect(trace.last!.scan).toBe('s1')
  expect(trace.segments[0]!.write.slot).toBe(1873n)
  expect(trace.inputs).toEqual(['initialB', 'initialRecipe', 'initialBlack'])
  h.seek(1500000n)
  const before = h.engine.events
  expect(h.engine.stats.window).toBe(2)
  expect(h.event(h.engine.run, 2656n, 's0/y2/latch').phase).toBe(5)
  expect(() => h.event(h.engine.run, 2656n, 'bogus')).toThrow('historyUnavailable')
  expect(h.engine.events).toBe(before)
  const q = query(h)
  h.fork('other')
  expect(() => h.explain(q)).toThrow('foreignRun')
  expect(() => h.engine.observe(ref, q.run)).toThrow('foreignRun')
})
test('V08 · replay pending exactly once, inclusive fork, parent untouched', () => {
  for (const t of [148816n, 148817n]) {
    const h = h0()
    h.seek(977056n)
    h.seek(t)
    expect(() => h.input(cmd)).toThrow('forkRequired')
    h.fork('child')
    expect(h.engine.clock.log.length).toBe(Number(t === 148817n))
    h.seek(977056n)
    expect(h.engine.observe(ref).held[0]).toBe(t === 148816n ? 255 : 0)
    h.open('parent')
    expect(h.highWater).toBe(977056n)
    h.seek(977056n)
    expect(h.engine.events).toBe(2 + 3 + 1 + 3 * (480 * 2 + 3))
    expect(h.engine.observe(ref).held).toEqual(black)
  }
})
test('V08 · predictions handle supersession, overwrite and horizon', () => {
  const h = new History(example(m, 'test', 120, false))
  h.seek(148816n)
  const item = h.input(cmd)
  expect(h.forecast(item, ref)).toMatchObject({ ready: 243600n, latch: 489856n })
  h.input({ kind: 'SetSolid', rgb: [10, 0, 50] }, 243601n)
  expect(h.forecast(item, ref)).toMatchObject({ ready: 243600n, latch: null })
  h.seek(489856n)
  expect(h.engine.scans).toEqual([0, 2])
  expect(h.explain({ ...query(h), quantity: 'held' }).inputs).toEqual(['i1'])
  expect(h.forecast(h.input(cmd, m.horizon), ref).latch).toBeNull()
  expect(() => h.input(cmd, m.horizon + 1n)).toThrow('outOfRange')
})
test('V09 · one key, clock rate and pause/hidden, snapshots immutable', () => {
  for (const hz of [30, 60, 144]) {
    const lab = new Lab()
    const old = lab.snapshot()
    let count = 0
    const cb = () => count++
    const a = lab.subscribe(cb),
      b = lab.subscribe(cb)
    lab.play(true)
    expect(count).toBe(1)
    a()
    b()
    for (let i = 0; i <= hz; i++) lab.update((i * 1000) / hz)
    expect(lab.snapshot().tick).toBe(2923200n)
    lab.resetWall()
    lab.update(9000)
    lab.play(false)
    lab.update(10000)
    const s = lab.snapshot()
    expect(s.tick).toBe(2923200n)
    expect(old.state.held).toEqual(black)
    expect(Object.isFrozen(s.state.level)).toBe(true)
    lab.input({ kind: 'SetBacklight', value: NaN })
    expect(lab.snapshot().state).toEqual(s.state)
    expect(lab.snapshot().error).toBe('outOfRange')
    expect(lab.snapshot().commands).toBe(0)
  }
})
test('V12 · replaceable source, unknown influence, incompatible stride', () => {
  const alt = { ...generator(m), id: 'external', origin: 'derived' as const }
  const a = new Lab(),
    b = new Lab(example(m), alt),
    u = new Lab(example(m), { ...alt, origin: 'unknown' })
  for (const lab of [a, b, u]) lab.seek(148816n)
  expect(b.snapshot().state.level).toEqual(a.snapshot().state.level)
  expect(b.snapshot().trace.last!.source).toBe('external')
  expect(u.snapshot().trace.coverage).toBe('missing')
  expect(u.snapshot().trace.links).toHaveLength(0)
  for (const [patch, error] of [
    [{ strideBytes: 2 }, 'invalidStride'],
    [{ encoding: 'RGBA' }, 'unsupportedFormat'],
    [{ run: key('run', 'bad') }, 'foreignRun'],
  ] as const) {
    expect(
      () =>
        new Lab(example(m), {
          ...alt,
          produce: (f, r) => alt.produce({ ...f, ...patch } as typeof f, r),
        }),
    ).toThrow(error)
  }
})

test('prefix before 100, future command once, replacement within same tick', () => {
  const h = new History(example(m, 'parent', 60, false))
  const a = h.input(cmd, 100n)
  const b = h.input({ ...cmd, rgb: [3, 17, 29] }, 100n)
  expect(h.forecast(a, ref)).toMatchObject({ ready: null, latch: null })
  expect(h.forecast(b, ref)).toMatchObject({ ready: 487200n, latch: 489856n })
  h.seek(120n)
  h.seek(50n)
  h.fork('early')
  expect(h.engine.clock.log).toHaveLength(0)
  h.open('parent')
  h.seek(120n)
  expect(h.engine.detail.filter((e) => e.phase === 0).map((e) => e.id)).toEqual(['i0', 'i1'])
  h.seek(489856n)
  expect(h.engine.observe(ref).held).toEqual([3, 17, 29])
  expect(h.explain({ ...query(h), quantity: 'held' }).inputs).toEqual(['i1'])
})
