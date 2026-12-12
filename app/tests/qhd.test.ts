import { test, expect } from 'vitest'
import { modes, example } from '../src/session'
import { History } from '../src/session/history'
import { signals } from '../src/models/output'
import { key } from '../src/domain'
const m = modes.desk,
  ref = { panel: 'desk.display.panel', x: 17, y: 2, channel: 1 } as const
test('M00 · QHD complete table and positive H negative V', () => {
  const h = new History(example(m, 'one-pixel-qhd-v1')),
    e = h.engine
  expect(e.latest.strideBytes).toBe(7680)
  expect(e.active.image.length).toBe(11059200)
  expect(e.read(ref).slot).toMatchObject({ send: 5517n, latch: 8060n })
  for (const [t, hSync] of [
    [2607n, false],
    [2608n, true],
    [2639n, true],
    [2640n, false],
  ] as const)
    expect(signals(m, t).h).toBe(hSync)
  expect(signals(m, 1466n * m.line).v).toBe(false)
  expect(signals(m, 4294967296n)).toMatchObject({ x: 796, y: 406 })
  h.seek(5517n)
  expect(e.read(ref).wire).toEqual([255, 128, 0])
  h.seek(8060n)
  expect(e.observe(ref).level[1]).toBe(0)
  const base = { ref, run: e.run, tick: e.tick, quantity: 'held' } as const
  const keys = new Set()
  for (const scope of ['model', 'device', 'device', 'model'] as const) {
    const t = h.explain({ ...base, scope })
    keys.add(t.root)
    expect([t.evidence, t.coverage]).toEqual(
      scope === 'device' ? ['unknown', 'missing'] : ['modelExact', 'complete'],
    )
    if (scope === 'device') expect(t.gaps[0]).toContain('I/F')
  }
  expect(keys.size).toBe(2)
  expect(() => h.explain({ ...base, run: key('run', 'bad'), scope: 'device' })).toThrow('foreignRun')
  h.seek(2450060n)
  expect(e.observe(ref).preview).toEqual([208, 103, 0])
  expect(e.observe(ref).level[1]).toBeCloseTo(0.1364498599610099, 12)
  h.seek(3959810n)
  expect(e.writes).toBe(1440)
  expect(e.observe({ ...ref, x: 2559, y: 1439 }).lastLatch).toBe(e.tick)
  h.seek(3960000n)
  expect(e.read(ref).signal.de).toBe(false)
  h.seek(4070000n)
  expect(e.observe(ref).scan).toBe('s0')
  h.seek(4078060n)
  expect(e.observe(ref).level[0]).toBeCloseTo(0.8111243971624382, 12)
  h.seek(8140000n)
  expect([e.active.image.frame.frame, e.observe(ref).frame]).toEqual(['f1', 'f0'])
  h.seek(8148060n)
  expect(e.observe(ref).level[0]).toBeCloseTo(0.9643260066527476, 12)
  expect(e.observe(ref).held).toEqual([0, 0, 0])
  h.input({ kind: 'SetBacklight', value: 0 })
  h.seek(8148061n)
  expect(e.observe(ref).preview).toEqual([0, 0, 0])
  expect(e.observe(ref).level[0]).toBeGreaterThan(0)
})
