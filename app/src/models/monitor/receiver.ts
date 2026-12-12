import { check } from '../../domain'
import { sameRun, type Mode, type Run } from '../../domain/data'
import type { Span, Received, Scan } from '../../simulation/contracts'

export class Receiver {
  private cursor = 0
  constructor(
    private run: Run,
    private m: Mode,
  ) {}
  accept(span: Span, tick: bigint, current: Scan): Received {
    const { scan, row } = span,
      m = this.m
    sameRun(this.run, span.run)
    sameRun(this.run, scan.run)
    sameRun(this.run, scan.image.frame.run)
    sameRun(this.run, current.run)
    sameRun(this.run, current.image.frame.run)
    check(span.mode === m.id && scan.mode === m, 'unsupportedMode')
    check(
      row === this.cursor % m.height &&
        scan.index === Math.floor(this.cursor / m.height) &&
        scan === current,
      'outOfOrderRow',
    )
    check(
      span.length === m.width * 3 &&
        scan.image.frame.strideBytes === span.length &&
        scan.image.length === span.length * m.height,
      'invalidStride',
    )
    const id = scan.scan + '/y' + row
    check(
      scan.start === BigInt(scan.index) * m.period &&
        span.begin === scan.start + BigInt(row) * m.line &&
        tick === span.end &&
        tick === span.begin + BigInt(m.width) &&
        span.cause === id + '/send',
      'invalidInterval',
    )
    this.cursor++
    return { run: this.run, span, received: tick, value: id + '/receive' }
  }
}
