import type { Props } from './Raster'
import { ArrowRight, Clock3 } from 'lucide-react'
export function Trace({ s, lab }: Props) {
  const {
    trace: t,
    focus: { ref },
    state,
    signal,
    active,
    scan,
  } = s
  const w = t.last
  return (
    <div className="trace content">
      <div className="row">
        <b>Происхождение · {'RGB'[ref.channel]}</b>
        <span className="badge">
          {t.evidence} / {t.coverage}
        </span>
      </div>
      <p>
        На выходе {active.frame} / {scan}. Входной слот <code>{signal.slot.send.toString()}</code>, строка
        [{signal.slot.start.toString()}, {signal.slot.latch.toString()}).
      </p>
      {t.gaps.map((g) => (
        <p className="warning" key={g}>
          {g}
        </p>
      ))}
      {t.coverage === 'complete' && (
        <>
          {w ? (
            <>
              <div className="chain">
                {[
                  [w.input, 'Рецепт'],
                  [w.frame, 'Кадр'],
                  [w.scan, 'Развёртка'],
                  [String(w.slot), 'Слот'],
                  ['y' + ref.y, 'Приём'],
                  [String(w.latch), 'Запись'],
                ].map(([value, label], i) => (
                  <div key={i}>
                    <small>{label}</small>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
              <p>
                Последняя запись {w.event} · код {w.code}. Источник {w.source}, версия {w.recipe}.
                Смещение RGB8 в кадре {(ref.y * s.mode.width + ref.x) * 3} байт.
              </p>
              <div className="row">
                <button onClick={() => lab.select({ node: s.mode.assembly + '.source' })}>
                  К источнику <ArrowRight size={14} />
                </button>
                <button onClick={() => lab.seek(w.latch, true)}>
                  <Clock3 size={14} />
                  Ко времени записи
                </button>
              </div>
            </>
          ) : (
            <p>Строка ещё не записана. Начальное условие — чёрный.</p>
          )}
          <h3>История света</h3>
          <p>
            Подсветка {state.backlightValue} · B = {state.backlight}. При B = 0 уровень ячейки продолжает
            меняться.
          </p>
          {[...t.segments].reverse().map((v) => (
            <button key={v.write.event} className="event" onClick={() => lab.seek(v.write.latch, true)}>
              <span>
                {v.write.scan} / {v.write.frame} · {v.write.latch.toString()}
              </span>
              <span>
                Прежний уровень {v.before.toFixed(6)} × {v.k.toPrecision(5)} + цель {v.target.toFixed(6)}{' '}
                × {v.weight.toPrecision(5)}
              </span>
            </button>
          ))}
          <small>
            Начальный чёрный · 0. Вес цели в момент записи равен нулю. Малые веса могут округляться.
          </small>
        </>
      )}
      <h3>Готовность кадров</h3>
      {s.frames.map(({ frame, chosen, superseded }) => (
        <div key={frame.frame} className="row frame">
          <code>
            {frame.frame} · {frame.ready.toString()}
          </code>
          {superseded ? 'Вытеснен до вывода · нет записей' : chosen ? 'Выбран' : 'Ожидает'}
        </div>
      ))}
    </div>
  )
}
