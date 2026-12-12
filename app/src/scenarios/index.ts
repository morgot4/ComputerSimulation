import { key, check } from '../domain'
import { origin, point, rgb, unit, black, fixed, type Mode } from '../domain/data'
import type { Spec, Input } from '../simulation/contracts'
export function example(
  m: Mode,
  run: string = m.assembly,
  fps = m.assembly === 'desk' ? 60 : 30,
  saved = m.assembly === 'desk',
): Spec {
  const q = m.assembly === 'desk'
  return fixed({
    schemaVersion: 1,
    modelVersions: q ? 'identity-row-v1' : 'direct-row-v1',
    colorProfile: 'synthetic-srgb-v1',
    runId: key('run', run),
    assemblyProfile: m.assembly,
    modeId: m.id,
    clockHz: m.clock,
    fps,
    assets: [],
    initialB: 1,
    initialRecipe: { solid: black, pixels: [{ at: origin, rgb: [255, 128, 0] }] },
    commands: saved
      ? [{ tick: q ? 2450061n : 148817n, seq: 0n, command: { kind: 'SetPixel', at: origin, rgb: black } }]
      : [],
  })
}
export function validInput(m: Mode, input: Input) {
  const { tick, seq, command: c } = input
  check(typeof tick === 'bigint' && tick >= 0n && tick <= m.horizon, 'outOfRange', 'tick')
  check(typeof seq === 'bigint' && seq >= 0n, 'invalidSequence')
  if (c.kind === 'SetBacklight') unit(c.value)
  else {
    check(c.kind === 'SetPixel' || c.kind === 'SetSolid', 'invalidCommand')
    if (c.kind === 'SetPixel') point(m, c.at)
    rgb(c.rgb)
  }
}
export function validate(s: Spec, m: Mode) {
  const ref = example(m)
  check(
    s.schemaVersion === 1 &&
      ['synthetic-srgb-v1', 'synthetic-srgb-2ms-v1', 'synthetic-srgb-12ms-v1'].includes(s.colorProfile) &&
      s.modelVersions === ref.modelVersions &&
      Array.isArray(s.assets) &&
      !s.assets.length,
    'unsupportedSchema',
  )
  check(s.assemblyProfile === m.assembly && s.modeId === m.id && s.clockHz === m.clock, 'unsupportedMode')
  key('run', s.runId)
  if (s.parent) {
    key('run', s.parent.run)
    check(
      s.parent.run !== s.runId &&
        typeof s.parent.tick === 'bigint' &&
        s.parent.tick >= 0n &&
        s.parent.tick <= m.horizon,
      'invalidParent',
    )
  }
  check([30, 60, 120].includes(s.fps), 'unsupportedRate')
  unit(s.initialB)
  check(
    s.initialRecipe.pattern === undefined ||
      ['gradient', 'triangle', 'sequence'].includes(s.initialRecipe.pattern),
    'unsupportedSchema',
  )
  rgb(s.initialRecipe.solid)
  for (const p of s.initialRecipe.pixels) {
    point(m, p.at)
    rgb(p.rgb)
  }
  check(Array.isArray(s.commands) && s.commands.length <= 4096, 'commandLimit')
  const seen = new Set<bigint>()
  for (const c of s.commands) {
    validInput(m, c)
    check(!seen.has(c.seq), 'invalidSequence')
    seen.add(c.seq)
  }
}
export function encode(s: Spec) {
  return JSON.stringify(s, (_, v) => (typeof v === 'bigint' ? String(v) : v))
}
export function decode(text: string): Spec {
  return JSON.parse(text, (k, v) => {
    if (!['tick', 'seq', 'clockHz'].includes(k)) return v
    check(typeof v === 'string' && /^(0|[1-9]\d*)$/.test(v), 'invalidInteger', k)
    return BigInt(v)
  })
}
