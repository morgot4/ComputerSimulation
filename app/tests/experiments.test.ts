import { test, expect } from 'vitest'
import { Lab, chargeFraction } from '../src/session'
test('M03 · RC is a separate dimensionless experiment', () => {
  expect(chargeFraction(0)).toBe(0)
  expect(chargeFraction(1)).toBeCloseTo(0.6321205588285577, 12)
  expect(() => chargeFraction(-1)).toThrow()
})
test('M04 · gradients, triangle edge, sequence and override', () => {
  const lab = new Lab()
  lab.experiment('gradient', 5)
  expect(lab.snapshot().state.held).toEqual([128, 127, 191])
  lab.experiment('triangle', 5)
  const { ref } = lab.snapshot().focus
  for (const [x, r] of [
    [259, 18],
    [260, 255],
    [539, 255],
    [540, 18],
  ] as const) {
    lab.select({ ref: { ...ref, x, y: 240 } })
    expect(lab.snapshot().state.held[0]).toBe(r)
  }
  lab.experiment('sequence', 5, 60)
  expect(lab.snapshot().state.held).toEqual([30, 179, 187])
  lab.step('latch')
  expect(lab.snapshot().state.held).toEqual([235, 109, 66])
  lab.input({ kind: 'SetSolid', rgb: [7, 8, 9] })
  lab.step('latch')
  expect(lab.snapshot().state.held).toEqual([7, 8, 9])
})
test('M04 · same input, different synthetic τ', () => {
  const lab = new Lab()
  for (const ms of [2, 5, 12]) {
    lab.experiment('pixel', ms)
    lab.step('response')
    expect(lab.snapshot().state.level[0]).toBeCloseTo(1 - Math.exp(-5 / ms), 12)
  }
})
