import { check, key } from '../domain'
import { fixed, sameRun, type PixelRef, type Point, type Mode, type Run } from '../domain/data'
import { modes, validateMode } from '../catalog'
import { validate, decode, encode, validInput } from '../scenarios'
import { Scheduler } from '../simulation/time'
import {
  kinds,
  type Spec,
  type Source,
  type Recipe,
  type Frame,
  type Payload,
  type Scan,
  type Event,
  type Change,
} from '../simulation/contracts'
import { generator, edit } from '../models/source'
import { begin, line, signals, slot, validateFrame } from '../models/output'
import { transfer } from '../models/link'
import { Receiver } from '../models/monitor/receiver'
import { Panel } from '../models/monitor/panel'

export type Entry = { frame: Frame; recipe: Recipe; chosen: boolean; superseded: boolean }
export class Engine {
  readonly mode: Mode
  readonly spec: Spec
  readonly clock: Scheduler
  readonly run: Run
  readonly source: Source
  readonly frames: Entry[] = []
  readonly scans: number[] = []
  readonly panel: Panel
  private receiver: Receiver
  private recipe: Recipe
  private recipeId = 'initialRecipe'
  private pending!: Payload
  private window: Event[][] = []
  private prior?: Payload
  private version = 0
  active!: Scan
  backlight: number
  backlightValue = 'initialB'
  events = 0
  writes = 0
  constructor(
    spec: Spec,
    readonly adapter?: Source,
  ) {
    check(spec.assemblyProfile === 'bench' || spec.assemblyProfile === 'desk', 'unsupportedMode')
    const m = (this.mode = validateMode(spec.assemblyProfile, modes[spec.assemblyProfile]))
    validate(spec, m)
    this.spec = fixed(decode(encode(spec)))
    this.run = spec.runId
    this.source = adapter ?? generator(m)
    this.clock = new Scheduler(m, spec.fps, [...this.spec.commands])
    this.recipe = this.spec.initialRecipe
    this.backlight = this.spec.initialB
    const ms =
      spec.colorProfile === 'synthetic-srgb-v1'
        ? 5n
        : spec.colorProfile === 'synthetic-srgb-2ms-v1'
          ? 2n
          : 12n
    this.panel = new Panel(this.run, m, (m.clock * ms) / 1000n)
    this.receiver = new Receiver(this.run, m)
    this.advance(0n)
  }
  get tick() {
    return this.clock.tick
  }
  get latest() {
    return this.pending.frame
  }
  get screenVersion() {
    return this.version
  }
  get stats() {
    const payloads = new Set(
      [this.pending, this.active.image, this.prior].filter((v): v is Payload => !!v),
    )
    return {
      events: this.events,
      writes: this.writes,
      window: this.window.length,
      retained: this.window.reduce((n, w) => n + w.length, 0),
      buffers: payloads.size,
      panelBytes: this.panel.bytes,
      frameBytes: this.pending.length,
    }
  }
  get detail() {
    return this.window.flat().map((e) => ({ ...e }))
  }
  manifest(): Spec {
    return { ...this.spec, commands: [...this.clock.log] }
  }
  input(command: Change, tick = this.tick + 1n) {
    const seq = this.clock.log.reduce((n, c) => (c.seq >= n ? c.seq + 1n : n), 0n)
    const item = fixed({ command, tick, seq })
    validInput(this.mode, item)
    this.clock.insert(item)
    return item
  }
  private emit(tick: bigint, phase: number, id: string, cause: string | null, seq = 0n) {
    this.events++
    this.window.at(-1)!.push({ tick, phase, seq, id, kind: kinds[phase]!, cause })
  }
  private process = (phase: 0 | 1 | 2 | 3, index: number, t: bigint) => {
    const m = this.mode,
      run = this.run
    if (t % m.period === 0n && this.window.at(-1)?.[0]?.tick !== t) {
      this.window.push([])
      if (this.window.length > 2) this.window.shift()
    }
    switch (phase) {
      case 0: {
        const { command, seq } = this.clock.log[index]!,
          id = 'i' + seq
        if (command.kind === 'SetBacklight') {
          this.backlight = command.value
          this.backlightValue = id
        } else {
          this.recipe = fixed(edit(this.recipe, command))
          this.recipeId = id
        }
        this.emit(t, 0, id, null, seq)
        break
      }
      case 1: {
        const meta: Frame = fixed({
          run,
          index,
          frame: key('frame', 'f' + index),
          ready: t,
          recipe: this.recipeId,
          width: m.width,
          height: m.height,
          strideBytes: m.width * 3,
          encoding: m.encoding,
          source: this.source.id,
          origin: this.source.origin,
        })
        const image = this.source.produce(meta, this.recipe)
        validateFrame(run, m, image)
        check(image.frame === meta, 'unknownValue')
        const older = this.frames.at(-1)
        if (older && !older.chosen) older.superseded = true
        this.frames.push({ frame: meta, recipe: this.recipe, chosen: false, superseded: false })
        this.pending = image
        this.emit(t, 1, meta.frame, this.recipeId)
        break
      }
      case 2: {
        this.prior = this.active?.image
        this.active = begin(run, m, index, [this.pending])
        this.scans.push(this.latest.index)
        this.frames[this.latest.index]!.chosen = true
        this.emit(t, 2, this.active.scan, this.latest.frame)
        break
      }
      case 3: {
        const sent = transfer(run, m, line(this.active, index), t)
        const received = this.receiver.accept(sent, t, this.active)
        const latch = this.panel.latch(received)
        this.emit(t, 3, sent.cause, this.active.scan)
        this.emit(t, 4, received.value, sent.cause)
        this.emit(t, 5, latch, received.value)
        this.writes++
        if (!this.prior || !this.active.image.sameContent(this.prior)) this.version++
      }
    }
  }
  advance(t: bigint) {
    this.clock.advance(t, this.process)
  }
  observe(ref: PixelRef, run = this.run) {
    sameRun(this.run, run)
    return this.panel.observe(ref, this.tick, this.backlight, this.backlightValue)
  }
  read(p: Point) {
    const signal = signals(this.mode, this.tick)
    return {
      signal,
      slot: slot(this.mode, this.active.index, p),
      latest: this.pending.sample(p),
      scanning: this.active.image.sample(p),
      wire: signal.de ? this.active.image.sample(signal) : null,
    }
  }
}
