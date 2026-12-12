import { test, expect } from 'vitest'
import { Lab, example, modes } from '../src/session'
import { generator } from '../src/models/source'
test('response past scan boundary', () => {
  const lab = new Lab(example(modes.desk))
  lab.select({ ref: { ...lab.snapshot().focus.ref, y: 1439 } })
  lab.seek(4070000n)
  expect(lab.snapshot().state.lastLatch).toBe(3959810n)
  lab.step('response')
  expect(lab.snapshot().tick).toBe(6401810n)
})
test('late source fault', () => {
  const gen = generator(modes.bench)
  const lab = new Lab(example(modes.bench, 'a', 60, false), {
    ...gen,
    produce(meta, recipe) {
      return gen.produce(meta.index === 1 ? { ...meta, strideBytes: 0 } : meta, recipe)
    },
  })
  expect(lab.seek(487200n)).toBe(false)
  expect(lab.snapshot().error).toBe('invalidStride')
  expect(lab.snapshot().highWater).toBe(0n)
  expect(lab.snapshot().tick).toBe(0n)
})
test('late failure retry', () => {
  const gen = generator(modes.bench)
  const lab = new Lab(example(modes.bench, 'a', 60, false), {
    ...gen,
    produce(meta, recipe) {
      return gen.produce(meta.index === 1 ? { ...meta, strideBytes: 0 } : meta, recipe)
    },
  })
  expect(lab.seek(487200n)).toBe(false)
  expect(lab.seek(487200n)).toBe(false)
})
