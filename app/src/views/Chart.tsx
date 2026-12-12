import { Activity } from 'lucide-react'
import type { Props } from './Raster'
export function Chart({ s, lab }: Props) {
  const {
    state,
    focus: { ref },
    trace,
    tick,
    tau,
  } = s
  const c = ref.channel,
    level = state.level[c],
    target = state.targetLinear[c]
  const last = trace.segments.at(-1)
  const start = last?.write.latch ?? state.lastLatch ?? 0n
  const base = last?.before ?? 0
  const span = Math.max(Number(tau) * 3, Number(tick - start))
  const progress = Number(tick - start) / span
  const path = Array.from({ length: 101 }, (_, i) => {
    const x = (i / 100) * progress
    const y = target + (base - target) * Math.exp((-x * span) / Number(tau))
    return (i ? 'L' : 'M') + x * 600 + ' ' + (85 - y * 77)
  }).join(' ')
  return (
    <section className="chart">
      <div className="row">
        <Activity size={17} />
        <b>Отклик · {'RGB'[c]}</b>
        <div className="grow" />
        <small className="legend">Цель {target.toFixed(3)}</small>
        <small className="live">Уровень {level.toFixed(3)}</small>
      </div>
      {s.focus.scope === 'device' ? (
        <p>Для графика отклика устройства нужны измерения переходов между оттенками.</p>
      ) : (
        <>
          <div className="plot">
            <div className="ys">
              <span>1,0</span>
              <span>0,5</span>
              <span>0,0</span>
            </div>
            <svg
              viewBox="0 0 600 92"
              preserveAspectRatio="none"
              role="img"
              aria-label="Уровень канала, от 0 до 1"
            >
              {[8, 46.5, 85].map((y) => (
                <path key={y} d={'M0 ' + y + 'h600'} stroke="#293540" />
              ))}
              {[0, 100, 200, 300, 400, 500, 600].map((x) => (
                <path key={x} d={'M' + x + ' 8v77'} stroke="#28333e" strokeDasharray="3 4" />
              ))}
              <path
                d={'M0 ' + (85 - target * 77) + 'h600'}
                stroke="#f8b86b"
                strokeDasharray="6 5"
                fill="none"
              />
              <path
                d={path}
                fill="none"
                stroke="#60e1c4"
                strokeWidth="2.3"
                vectorEffect="non-scaling-stroke"
              />
              <path d={'M' + progress * 600 + ' 5v81'} stroke="#5de1c4" />
            </svg>
            <i style={{ left: progress * 100 + '%', top: ((85 - level * 77) * 100) / 92 + '%' }} />
          </div>
          <div className="axis">
            <span>0</span>
            <span>{((span * 500) / Number(s.mode.clock)).toFixed(2)} мс</span>
            <span>
              {((span * 1000) / Number(s.mode.clock)).toFixed(2)} мс от {start.toString()}
            </span>
          </div>
        </>
      )}
      <div className="jump">
        {(
          [
            ['send', 'К передаче'],
            ['latch', 'К записи строки'],
            ['response', 'Через 5 мс после записи'],
          ] as const
        ).map(([k, label]) => (
          <button key={k} onClick={() => lab.step(k)} data-testid={k}>
            {label}
          </button>
        ))}
      </div>
    </section>
  )
}
