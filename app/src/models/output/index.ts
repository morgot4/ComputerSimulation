import { check, key } from '../../domain'
import { point, sameRun, type Run, type Point, type Mode } from '../../domain/data'
import type { Payload, Scan, Span } from '../../simulation/contracts'

export function latest(images: readonly Payload[], tick: bigint) {
  const found = images.findLast((p) => p.frame.ready <= tick)
  check(found, 'missingFrame')
  return found
}
export function validateFrame(run: Run, m: Mode, p: Payload) {
  sameRun(run, p.frame.run)
  const f = p.frame
  check(f.encoding === m.encoding && f.width === m.width && f.height === m.height, 'unsupportedFormat')
  check(f.strideBytes === m.width * 3 && p.length === f.height * f.strideBytes, 'invalidStride')
}
export function begin(run: Run, mode: Mode, index: number, images: readonly Payload[]): Scan {
  const start = BigInt(index) * mode.period
  const image = latest(images, start)
  validateFrame(run, mode, image)
  return { run, mode, start, scan: key('scan', 's' + index), index, image }
}
export function slot(m: Mode, n: number, p: Point) {
  point(m, p)
  const start = BigInt(n) * m.period + BigInt(p.y) * m.line
  return { start, send: start + BigInt(p.x), latch: start + BigInt(m.width) }
}
export function line(scan: Scan, row: number): Span {
  const { start, latch } = slot(scan.mode, scan.index, { x: 0, y: row })
  return {
    run: scan.run,
    scan,
    row,
    begin: start,
    end: latch,
    mode: scan.mode.id,
    length: scan.mode.width * 3,
    cause: scan.scan,
  }
}
export function signals(m: Mode, tick: bigint) {
  const x = Number(tick % m.line),
    y = Number((tick % m.period) / m.line)
  const pulse = (p: number, [active, front, sync]: Mode['h'], positive: boolean) =>
    (p >= active + front && p < active + front + sync) === positive
  return {
    x,
    y,
    de: x < m.width && y < m.height,
    h: pulse(x, m.h, m.sync[0] === '+'),
    v: pulse(y, m.v, m.sync[2] === '+'),
  }
}
