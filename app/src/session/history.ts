import { key, check } from '../domain'
import type { Point, Run } from '../domain/data'
import type { Spec, Source, Change, Input } from '../simulation/contracts'
import { explain, forecast, type Query } from '../trace'
import { range } from '../simulation/time'
import { Engine } from './engine'

export class History {
  highWater = 0n
  engine: Engine
  private saved = new Map<string, { spec: Spec; high: bigint; tick: bigint; source?: Source }>()
  constructor(spec: Spec, source?: Source) {
    this.engine = new Engine(spec, source)
  }
  get runs() {
    return [...this.saved.keys(), this.engine.run]
  }
  get tick() {
    return this.engine.tick
  }
  seek(t: bigint) {
    const e = this.engine
    range(e.mode, t)
    if (t < this.tick) {
      const replay = new Engine(e.manifest(), e.source)
      replay.advance(t)
      this.engine = replay
    } else {
      const previous = e.tick
      try {
        e.advance(t)
      } catch (err) {
        // Recreate the last published boundary from deterministic inputs.
        const restored = new Engine(e.manifest(), e.adapter)
        restored.advance(previous)
        this.engine = restored
        throw err
      }
    }
    if (t > this.highWater) this.highWater = t
  }
  private remember() {
    const e = this.engine
    this.saved.set(e.run, { spec: e.manifest(), high: this.highWater, tick: e.tick, source: e.adapter })
  }
  start(s: Spec, source?: Source) {
    check(!this.runs.includes(s.runId), 'duplicateId')
    const next = new Engine(s, source)
    this.remember()
    this.engine = next
    this.highWater = 0n
  }
  fork(id: string) {
    const e = this.engine,
      t = e.tick
    const spec = {
      ...e.spec,
      runId: key('run', id),
      parent: { run: e.run, tick: t },
      commands: e.clock.log.filter((c) => c.tick <= t),
    }
    this.start(spec, e.adapter)
    this.seek(t)
  }
  open(id: string) {
    if (id === this.engine.run) return
    const s = this.saved.get(id)
    check(s, 'historyUnavailable')
    const next = new Engine(s.spec, s.source)
    next.advance(s.tick)
    this.remember()
    this.saved.delete(id)
    this.engine = next
    this.highWater = s.high
  }
  input(c: Change, t = this.tick + 1n) {
    check(this.tick === this.highWater, 'forkRequired')
    return this.engine.input(c, t)
  }
  forecast(c: Input, p: Point) {
    const e = this.engine
    return { ...forecast(e.mode, e.spec.fps, e.clock.log, c, p), version: e.clock.log.length }
  }
  previous() {
    const e = this.engine
    if (!e.tick) return 0n
    const detail = e.detail.findLast((v) => v.tick < e.tick)
    if (detail) return detail.tick
    const prev = new Engine(e.manifest(), e.source)
    prev.advance(e.tick - 1n)
    return prev.detail.at(-1)!.tick
  }
  event(run: Run, t: bigint, id: string) {
    const e = this.engine
    check(run === e.run, 'foreignRun')
    check(t <= this.highWater, 'historyUnavailable')
    const live = e.detail.find((x) => x.id === id && x.tick === t)
    if (live) return live
    const replay = new Engine(e.manifest(), e.source)
    replay.advance(t)
    const result = replay.detail.find((x) => x.tick === t && x.id === id)
    check(result, 'historyUnavailable')
    return result
  }
  explain(q: Query) {
    const e = this.engine
    return explain({ ...e, tick: e.tick, log: e.clock.log, tau: e.panel.tau }, q)
  }
}
