import { channels } from '../domain/data'
import { Lab, modes, type Snapshot } from './index'

export type Topic = 'point' | 'light' | 'rows'
export type LessonStep = { topic: Topic; stage: 0 | 1 | 2; revision: number }

function step(lab: Lab, topic: Topic, stage: LessonStep['stage']): LessonStep {
  return { topic, stage, revision: lab.snapshot().revision }
}

// One guide action can advance several physical events. The view reads the published endpoint.
function setStripes(lab: Lab, off?: number) {
  const {
    focus: {
      ref: { x, y },
    },
    mode,
  } = lab.snapshot()
  const rgb = channels((i) => (i === off ? 0 : 255))
  if (!lab.input({ kind: 'SetPixel', at: { x, y }, rgb })) return
  const latch = lab.snapshot().forecast?.latch
  if (latch != null) lab.seek(latch + mode.clock / 10n)
}
export function beginGuide(lab: Lab, topic: Topic = 'point') {
  if (lab.experiment('gradient', 5, 60, modes.desk)) {
    if (topic === 'point') setStripes(lab)
    if (topic === 'light') {
      lab.seek(modes.desk.clock / 10n)
      lab.select({ view: 'optics' }, false)
    }
    if (topic === 'rows') lab.select({ view: 'map' }, false)
  }
  return step(lab, topic, 0)
}
export function mix(lab: Lab, off: 0 | 1 | 2) {
  const { tick, mode } = lab.snapshot()
  // Keep free exploration available beyond the 10-second run limit. History retains the previous run.
  if (tick + mode.clock / 5n >= mode.horizon) {
    beginGuide(lab)
    lab.select({ view: 'cell' }, false)
  }
  setStripes(lab, off)
  return step(lab, 'point', 2)
}

export function writtenRows(s: Snapshot) {
  const { mode, forecast, tick, focus } = s
  if (forecast?.latch == null) return 0
  const first = forecast.latch - BigInt(focus.ref.y) * mode.line
  if (tick < first) return 0
  return Math.min(mode.height, 1 + Number((tick - first) / mode.line))
}
export function advanceGuide(lab: Lab, { topic, stage }: LessonStep) {
  if (topic === 'point') {
    lab.select({ view: 'cell' }, false)
    return step(lab, 'point', 1)
  }
  if (topic === 'light') {
    if (lab.input({ kind: 'SetBacklight', value: stage === 0 ? 0 : 1 })) lab.step('tick')
  } else {
    if (stage === 0 && !lab.input({ kind: 'SetSolid', rgb: [255, 166, 43] })) return step(lab, topic, 0)
    const { forecast, mode, focus } = lab.snapshot()
    if (forecast?.latch != null) {
      const row = (stage === 0 ? mode.height / 2 : mode.height) - 1
      lab.seek(forecast.latch + BigInt(row - focus.ref.y) * mode.line)
    }
  }
  return step(lab, topic, stage === 0 ? 1 : 2)
}
