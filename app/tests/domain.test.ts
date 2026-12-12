import { test, expect } from 'vitest'
import { key } from '../src/domain'
import { point, pixel, rgb, unit } from '../src/domain/data'
import { catalog, modes, validateMode, validateGraph } from '../src/catalog'
import { example, validate, encode, decode } from '../src/scenarios'
import { Scheduler } from '../src/simulation/time'
const { bench: m, desk: q } = modes
test('V02 · profiles, ids, codes and corners', () => {
  for (const mode of [m, q]) {
    expect(validateMode(mode.assembly, mode)).toEqual(mode)
    for (const x of [0, mode.width - 1])
      for (const y of [0, mode.height - 1]) {
        pixel(mode, { panel: mode.assembly + '.display.panel', x, y, channel: 2 })
      }
    for (const x of [NaN, -1, mode.width, 1.1])
      expect(() => point(mode, { x, y: 0 })).toThrow('invalidCoordinate')
  }
  expect(() => validateMode('bench', q)).toThrow('H04')
  expect(() => validateMode('bench', { ...m, h: [800, 40, 48, 39] })).toThrow('H04')
  expect(() => key('node', 'bad id')).toThrow()
  for (const c of [-1, NaN, Infinity, 256, 1.5]) {
    expect(() => rgb([0, c, 0])).toThrow()
    expect(() => unit(c)).toThrow()
  }
})
test('V02 · graph rejects loops, incompatible ports and orphan inputs', () => {
  const { parts, routes } = catalog('bench')
  expect(() =>
    validateGraph([{ ...parts[0]!, parent: parts[0]!.id }, ...parts.slice(1)], routes),
  ).toThrow('cycle')
  expect(() => validateGraph(parts, [{ ...routes[0]!, to: routes[1]!.to }])).toThrow('invalidPort')
  expect(() => validateGraph(parts, routes.slice(1))).toThrow('missingSource')
})
test('V03 · integer transport, schema and start group', () => {
  const s = example(q)
  const c = { ...s.commands[0]!, tick: 0n }
  const spec = { ...s, commands: [{ ...c, seq: 2n }, c, { ...c, seq: 1n, tick: 4884000000n }] }
  validate(decode(encode(spec)), q)
  expect(decode(encode(spec))).toEqual(spec)
  expect(() => decode(encode(spec).replace('"4884000000"', '"01"'))).toThrow()
  expect(() => validate({ ...s, modelVersions: 'x' }, q)).toThrow('unsupportedSchema')
  const scheduler = new Scheduler(q, 60, [...spec.commands])
  const calls: string[] = []
  const advance = () =>
    scheduler.advance(0n, (phase, i) =>
      calls.push(phase === 0 ? 'c' + scheduler.log[i]!.seq : String(phase)),
    )
  advance()
  advance()
  expect(calls).toEqual(['c0', 'c2', '1', '2'])
  expect(() => scheduler.insert(c)).toThrow('phaseClosed')
  scheduler.advance(1n, () => {})
  expect(advance).toThrow('timeRegression')
})
