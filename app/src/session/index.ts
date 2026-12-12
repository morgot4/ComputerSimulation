import { check, Fault } from '../domain'
import { fixed, pixel, origin, type Assembly, type PixelRef, type Scope } from '../domain/data'
import { catalog, modes } from '../catalog'
import { example } from '../scenarios'
import { History } from './history'
import { slot } from '../models/output'
import type { Change, Input, Source, Spec, Pattern } from '../simulation/contracts'
export type { Change, Input, Spec, Pattern } from '../simulation/contracts'
export { example, modes }
export type View = 'map' | 'grid' | 'cell' | 'trace' | 'circuit' | 'optics' | 'scene'
export type Focus = { view: View; node: string; ref: PixelRef; scope: Scope }
export type Step = 'previous' | 'tick' | 'event' | 'row' | 'scan' | 'send' | 'latch' | 'response'
export type Snapshot = ReturnType<Lab['project']>
const focusFor = (a: Assembly): Focus => ({
  view: a === 'desk' ? 'scene' : 'map',
  node: a + '.display.panel',
  ref: { ...origin, channel: 1, panel: a + '.display.panel' },
  scope: 'model',
})

export class Lab {
  private history: History
  private focus: Focus
  private stack: { focus: Focus; tick?: bigint }[] = []
  private observers = new Set<() => void>()
  private revision = 0
  private error = ''
  private serial = 0
  private image?: { engine: object; version: number; copy: (dest: Uint8Array) => void }
  private current: Snapshot
  private anchor?: { time: number; tick: bigint }
  private playing = false
  private speed = 0.1
  private behind = 0n
  private selected?: bigint
  private parts: ReturnType<typeof catalog>
  constructor(spec = example(modes.bench, 'one-pixel-v1'), source?: Source) {
    this.history = new History(spec, source)
    this.focus = focusFor(spec.assemblyProfile)
    this.parts = catalog(spec.assemblyProfile)
    this.current = this.project()
  }
  subscribe = (cb: () => void) => {
    this.observers.add(cb)
    return () => {
      this.observers.delete(cb)
    }
  }
  snapshot = () => this.current
  project() {
    const h = this.history,
      e = h.engine,
      m = e.mode,
      { ref, scope } = this.focus
    const state = e.observe(ref),
      signal = e.read(ref)
    if (this.image?.engine !== e || this.image.version !== e.screenVersion) {
      const bytes = new Uint8Array(3 * m.width * m.height)
      e.panel.copy(bytes)
      this.image = { engine: e, version: e.screenVersion, copy: (dest) => dest.set(bytes) }
    }
    const log = e.clock.log
    const input = log.find((c) => c.seq === this.selected) ?? log.at(-1)
    const trace = h.explain({ scope, ref, quantity: 'outputLinear', tick: e.tick, run: e.run })
    const frames = e.frames
      .slice(-8)
      .reverse()
      .map((v) => ({ frame: v.frame, chosen: v.chosen, superseded: v.superseded }))
    const sample = (n: number) => slot(m, n, ref)
    const n = state.n < 0 ? 0 : state.n
    const bounds = sample(n)
    const region = []
    for (let y = Math.max(0, ref.y - 4); y <= Math.min(m.height - 1, ref.y + 4); y++)
      for (let x = Math.max(0, ref.x - 4); x <= Math.min(m.width - 1, ref.x + 4); x++)
        region.push({ x, y, rgb: e.panel.codes(x, y) })
    return fixed({
      revision: this.revision,
      run: e.run,
      tick: e.tick,
      mode: m,
      focus: this.focus,
      highWater: h.highWater,
      canBack: this.stack.length > 0,
      playing: this.playing,
      speed: this.speed,
      behind: this.behind,
      error: this.error,
      profile: e.spec.colorProfile,
      pattern: e.spec.initialRecipe.pattern ?? ('pixel' as const),
      fps: e.spec.fps,
      active: e.active.image.frame,
      scan: e.active.scan,
      latest: e.latest,
      source: e.source.id,
      signal,
      state,
      trace,
      parts: this.parts,
      frames,
      runs: h.runs,
      copyScreen: this.image.copy,
      region,
      tau: e.panel.tau,
      forecast: input ? { input, ...h.forecast(input, ref) } : null,
      previousForecasts: log
        .slice(-5)
        .filter((i) => i !== input && i.command.kind !== 'SetBacklight')
        .map((i) => ({ seq: String(i.seq), ...h.forecast(i, ref) })),
      commands: log.length,
      landmarks: { send: bounds.send, latch: bounds.latch, response: bounds.latch + m.clock / 200n },
    })
  }
  private act(fn: () => void) {
    this.error = ''
    try {
      fn()
    } catch (err) {
      if (!(err instanceof Fault)) throw err
      this.stop()
      this.error = err.code
    }
    this.revision++
    this.current = this.project()
    for (const cb of this.observers) cb()
    return !this.error
  }
  private stop() {
    this.playing = false
    this.anchor = undefined
    this.behind = 0n
  }
  private resetFocus() {
    const a = this.history.engine.mode.assembly
    this.stop()
    this.focus = focusFor(a)
    this.stack = []
    this.selected = undefined
    this.parts = catalog(a)
  }
  start(a: Assembly, fps: number, saved = false, source?: Source) {
    return this.act(() => {
      const name = (a === 'desk' ? 'one-pixel-qhd-v1' : 'one-pixel-v1') + '-' + ++this.serial
      this.history.start(example(modes[a], name, fps, saved), source)
      this.resetFocus()
    })
  }
  experiment(pattern: Pattern | 'pixel', ms: number, fps = this.current.fps) {
    const m = this.current.mode
    const base = example(m, 'experiment-' + ++this.serial, fps, false)
    const colorProfile =
      ms === 2 ? 'synthetic-srgb-2ms-v1' : ms === 12 ? 'synthetic-srgb-12ms-v1' : 'synthetic-srgb-v1'
    const initialRecipe =
      pattern === 'pixel' ? base.initialRecipe : { pattern, solid: base.initialRecipe.solid, pixels: [] }
    return this.act(() => {
      this.history.start({ ...base, colorProfile, initialRecipe })
      this.resetFocus()
      if (pattern !== 'pixel') {
        this.history.seek(m.period - 1n)
        this.focus.ref = { ...this.focus.ref, x: Math.floor(m.width / 2), y: Math.floor(m.height / 2) }
      }
    })
  }
  select(patch: Partial<Focus>, save = true) {
    return this.act(() => {
      const next = { ...this.focus, ...patch }
      pixel(this.history.engine.mode, next.ref)
      check(
        this.parts.parts.some((n) => n.id === next.node),
        'missingNode',
      )
      check(next.scope === 'model' || next.scope === 'device', 'invalidScope')
      if (save) this.stack.push({ focus: this.focus })
      this.focus = next
    })
  }
  back() {
    this.act(() => {
      const prev = this.stack.pop()
      if (!prev) return
      if (prev.tick !== undefined) {
        this.stop()
        this.history.seek(prev.tick)
      }
      this.focus = prev.focus
    })
  }
  input(c: Change) {
    return this.act(() => {
      this.selected = this.history.input(c).seq
    })
  }
  fork() {
    this.act(() => {
      this.history.fork('branch-' + ++this.serial)
      this.stop()
      this.selected = undefined
      this.stack = []
    })
  }
  open(run: string) {
    this.act(() => {
      this.history.open(run)
      this.resetFocus()
    })
  }
  seek(t: bigint, pin = false) {
    return this.act(() => {
      const prev = this.history.tick
      this.history.seek(t)
      if (pin) this.stack.push({ focus: this.focus, tick: prev })
      this.stop()
    })
  }
  step(kind: Step) {
    const e = this.history.engine,
      t = e.tick,
      m = e.mode
    let at: bigint
    switch (kind) {
      case 'tick':
        at = t + 1n
        break
      case 'event':
        at = e.clock.next()
        break
      case 'previous':
        at = this.history.previous()
        break
      case 'row':
        at = e.clock.latch
        break
      case 'scan':
        at = e.clock.nextScan
        break
      default: {
        const bounds = slot(m, 0, this.focus.ref)
        at =
          kind === 'send' ? bounds.send : kind === 'latch' ? bounds.latch : bounds.latch + m.clock / 200n
        if (at <= t) at += ((t - at) / m.period + 1n) * m.period
      }
    }
    this.seek(at > m.horizon ? m.horizon : at)
  }
  play(value: boolean) {
    this.act(() => {
      this.stop()
      this.playing = value && this.history.tick < this.history.engine.mode.horizon
    })
  }
  rate(value: number) {
    this.act(() => {
      check(value > 0 && value <= 4, 'outOfRange')
      this.speed = value
      this.anchor = undefined
    })
  }
  resetWall() {
    this.anchor = undefined
  }
  update(now: number) {
    if (!this.playing) return
    const h = this.history,
      m = h.engine.mode
    const a = (this.anchor ??= { time: now, tick: h.tick })
    const desired =
      a.tick + BigInt(Math.floor((Math.max(0, now - a.time) * this.speed * Number(m.clock)) / 1000))
    const target = desired > m.horizon ? m.horizon : desired
    if (target === h.tick) return
    this.act(() => {
      const budget = h.tick + m.period * 2n
      h.seek(target > budget ? budget : target)
      this.behind = target - h.tick
      if (h.tick === m.horizon) this.stop()
    })
  }
}

export function chargeFraction(tRC: number) {
  check(Number.isFinite(tRC) && tRC >= 0, 'outOfRange')
  return -Math.expm1(-tRC)
}
