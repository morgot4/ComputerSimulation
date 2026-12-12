import { check } from '../../domain'
import { sameRun, type Run, type Mode } from '../../domain/data'
import type { Span } from '../../simulation/contracts'

export function transfer(run: Run, m: Mode, s: Span, tick: bigint) {
  sameRun(run, s.run)
  sameRun(run, s.scan.run)
  sameRun(run, s.scan.image.frame.run)
  check(s.mode === m.id && s.scan.mode === m, 'unsupportedMode')
  check(
    s.cause === s.scan.scan && s.end === tick && s.end - s.begin === BigInt(m.width),
    'invalidInterval',
  )
  check(s.length === 3 * m.width, 'invalidStride')
  return { ...s, cause: s.scan.scan + '/y' + s.row + '/send' }
}
