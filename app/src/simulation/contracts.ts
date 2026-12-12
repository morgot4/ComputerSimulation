import type { Assembly, Point, RGB, Run, Mode } from '../domain/data'
import type { Id } from '../domain'

export type Change =
  | { kind: 'SetPixel'; at: Point; rgb: RGB }
  | { kind: 'SetSolid'; rgb: RGB }
  | { kind: 'SetBacklight'; value: number }
export type Input = Readonly<{ seq: bigint; tick: bigint; command: Change }>
export type Pattern = 'gradient' | 'triangle' | 'sequence'
export type Recipe = Readonly<{
  pattern?: Pattern
  solid: RGB
  pixels: readonly { at: Point; rgb: RGB }[]
}>
export type Spec = {
  schemaVersion: 1
  modelVersions: string
  colorProfile: 'synthetic-srgb-v1' | 'synthetic-srgb-2ms-v1' | 'synthetic-srgb-12ms-v1'
  runId: Run
  parent?: { run: Run; tick: bigint }
  assemblyProfile: Assembly
  modeId: string
  clockHz: bigint
  fps: number
  initialRecipe: Recipe
  initialB: number
  commands: readonly Input[]
  assets: readonly never[]
}
export type Frame = Readonly<{
  run: Run
  frame: Id<'frame'>
  index: number
  ready: bigint
  recipe: string
  encoding: Mode['encoding']
  width: number
  height: number
  strideBytes: number
  origin: 'synthetic' | 'derived' | 'unknown'
  source: string
}>
export interface Payload {
  readonly frame: Frame
  readonly length: number
  sample(p: Point): RGB
  copyTo(dest: Uint8Array, row: number): void
  sameContent(other: Payload): boolean
}
export type Scan = {
  run: Run
  scan: Id<'scan'>
  index: number
  start: bigint
  image: Payload
  mode: Mode
}
export type Span = {
  run: Run
  scan: Scan
  row: number
  begin: bigint
  end: bigint
  length: number
  mode: string
  cause: string
}
export type Received = { run: Run; span: Span; received: bigint; value: string }
export const kinds = [
  'InputApplied',
  'FrameReady',
  'ScanStarted',
  'LineSent',
  'LineReceived',
  'RowLatched',
] as const
export type Event = {
  tick: bigint
  phase: number
  seq: bigint
  id: string
  kind: (typeof kinds)[number]
  cause: string | null
}
export interface Source {
  readonly id: string
  readonly origin: Frame['origin']
  produce(frame: Frame, recipe: Recipe): Payload
  sample(recipe: Recipe, p: Point, frame: number): RGB
}
