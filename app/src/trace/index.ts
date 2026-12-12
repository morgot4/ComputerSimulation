import { decode as sourceTarget } from '../domain/color'
import { check } from '../domain'
import {
  pixel,
  sameRun,
  type Scope,
  type PixelRef,
  type Point,
  type Mode,
  type Run,
} from '../domain/data'
import { ready } from '../simulation/time'
import type { Frame, Recipe, Input, Source } from '../simulation/contracts'

export type Query = {
  scope: Scope
  run: Run
  tick: bigint
  ref: PixelRef
  quantity: 'held' | 'targetLinear' | 'level' | 'outputLinear' | 'preview'
}
export type RecordFrame = { frame: Frame; recipe: Recipe }
export type TraceInput = {
  mode: Mode
  run: Run
  tick: bigint
  scans: readonly number[]
  frames: readonly RecordFrame[]
  source: Source
  log: readonly Input[]
  backlight: number
  backlightValue: string
  tau: bigint
}
function matches(c: Input, p: Point) {
  const cmd = c.command
  return cmd.kind === 'SetSolid' || (cmd.kind === 'SetPixel' && cmd.at.x === p.x && cmd.at.y === p.y)
}
function cause(log: readonly Input[], p: Point, t: bigint) {
  const c = log.findLast((i) => i.tick <= t && matches(i, p))
  return c ? 'i' + c.seq : 'initialRecipe'
}
export function explain(data: TraceInput, q: Query) {
  sameRun(data.run, q.run)
  check(q.scope === 'model' || q.scope === 'device', 'invalidScope')
  check(q.tick === data.tick, 'historyUnavailable')
  const { mode: m, log, source, tau } = data,
    { ref: p, scope, quantity, tick } = q
  pixel(m, p)
  const root = [scope, q.run, tick, p.panel, p.x, p.y, p.channel, quantity].join(':')
  const offset = m.line * BigInt(p.y) + BigInt(m.width)
  const n = tick < offset ? -1 : Number((tick - offset) / m.period)
  function write(index: number) {
    const f = data.frames[data.scans[index]!]
    check(f, 'historyUnavailable')
    sameRun(q.run, f.frame.run)
    const at = BigInt(index) * m.period + offset
    const code = source.sample(f.recipe, p, f.frame.index)[p.channel]
    return {
      n: index,
      scan: 's' + index,
      frame: f.frame.frame,
      recipe: f.frame.recipe,
      source: source.id,
      origin: f.frame.origin,
      input: cause(log, p, f.frame.ready),
      ready: f.frame.ready,
      code,
      slot: at - BigInt(m.width - p.x),
      latch: at,
      event: 's' + index + '/y' + p.y + '/latch',
    }
  }
  const last = n < 0 ? null : write(n)
  const gaps: string[] = []
  if (scope === 'device')
    gaps.push(
      m.assembly === 'desk'
        ? 'После платы I/F обработка и запись в панель не установлены.'
        : 'Нет измерений записи и отклика этого экземпляра.',
    )
  if (source.origin === 'unknown') gaps.push('Влияние источника не установлено.')
  const segments: {
    write: ReturnType<typeof write>
    before: number
    target: number
    k: number
    weight: number
    end: bigint
  }[] = []
  const links: { from: string; to: string; weight?: number }[] = []
  const inputs: string[] = []
  const complete = !gaps.length
  if (complete) {
    const output = quantity === 'outputLinear' || quantity === 'preview'
    const held = quantity === 'held' || quantity === 'targetLinear'
    function connect(w: ReturnType<typeof write>, to: string, weight?: number) {
      const ids = [
        w.input,
        w.frame,
        w.scan,
        w.scan + '/y' + p.y + '/x' + p.x,
        w.scan + '/y' + p.y + '/send',
        w.scan + '/y' + p.y + '/receive',
        w.event,
      ]
      inputs.push(w.input)
      ids.forEach((id, i) =>
        links.push({ from: id, to: ids[i + 1] ?? to, weight: i === ids.length - 1 ? weight : undefined }),
      )
    }
    if (output) {
      inputs.push(data.backlightValue)
      links.push({ from: data.backlightValue, to: root })
    }
    if (held && last) connect(last, root)
    else {
      let code = 0
      if (!held)
        for (let i = 0; i <= n; i++) {
          const frame = data.frames[data.scans[i]!]
          check(frame, 'historyUnavailable')
          const next = source.sample(frame.recipe, p, frame.frame.index)[p.channel]
          if (next === code) continue
          const w = write(i),
            prev = segments.at(-1)
          if (prev) {
            prev.end = w.latch
            prev.k = Math.exp(-Number(prev.end - prev.write.latch) / Number(tau))
            prev.weight = 1 - prev.k
          }
          code = next
          const k = Math.exp(-Number(tick - w.latch) / Number(tau))
          segments.push({
            write: w,
            before: prev ? prev.before * prev.k + prev.target * prev.weight : 0,
            target: sourceTarget(code / 255),
            k,
            weight: 1 - k,
            end: tick,
          })
        }
      let to = root
      if (output) {
        links.push({ from: 'level', to: root, weight: data.backlight })
        to = 'level'
      }
      for (let i = segments.length - 1; i >= 0; i--) {
        const seg = segments[i]!
        connect(seg.write, to, seg.weight)
        const prior = 'before/' + seg.write.event
        links.push({ from: prior, to, weight: seg.k })
        to = prior
      }
      inputs.push('initialBlack')
      links.push({ from: 'initialBlack', to })
    }
  }
  return {
    root,
    scope,
    quantity,
    inputs,
    links,
    segments,
    last: complete ? last : null,
    gaps,
    evidence: complete ? 'modelExact' : 'unknown',
    coverage: complete ? 'complete' : 'missing',
  }
}
export function forecast(m: Mode, fps: number, log: readonly Input[], input: Input, p: Point) {
  const c = input.command
  if (c.kind === 'SetBacklight') return { applied: input.tick, ready: null, scan: null, latch: null }
  const at = c.kind === 'SetPixel' ? c.at : p
  const k = Number((input.tick * BigInt(fps) + m.clock - 1n) / m.clock)
  const t = ready(m, fps, k)
  const n = (t + m.period - 1n) / m.period
  const chosen = ready(m, fps, Number((n * m.period * BigInt(fps)) / m.clock))
  const valid = (tick: bigint) => tick <= m.horizon && cause(log, at, tick) === 'i' + input.seq
  const latch = n * m.period + BigInt(at.y) * m.line + BigInt(m.width)
  return {
    applied: input.tick,
    ready: valid(t) ? t : null,
    scan: valid(chosen) ? 's' + n : null,
    latch: valid(chosen) && latch <= m.horizon ? latch : null,
  }
}
