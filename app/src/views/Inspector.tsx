import { ChevronDown, Crosshair, SlidersHorizontal, Sun } from 'lucide-react'
import { useState } from 'react'
import type { Lab, Snapshot } from '../session'
import './Inspector.css'

type Props = { s: Snapshot; lab: Lab }
const channels = [0, 1, 2] as const
const names = ['R', 'G', 'B'] as const
const decimal = (n: number) => n.toFixed(6).replace('.', ',')

function Address({ s, lab }: Props) {
  const { ref } = s.focus
  const [invalid, setInvalid] = useState(false)
  return (
    <>
      <div className="ip-address">
        {(['x', 'y'] as const).map((axis) => {
          const label = axis.toUpperCase()
          const max = (axis === 'x' ? s.mode.width : s.mode.height) - 1
          return (
            <label key={axis}>
              {label}
              <input
                key={ref[axis]}
                aria-label={label}
                type="number"
                min={0}
                max={max}
                required
                defaultValue={ref[axis]}
                onBlur={(event) => {
                  const el = event.currentTarget
                  setInvalid(!el.validity.valid)
                  if (!el.validity.valid) el.value = String(ref[axis])
                  else if (el.valueAsNumber !== ref[axis])
                    lab.select({ ref: { ...ref, [axis]: el.valueAsNumber } })
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') event.currentTarget.value = String(ref[axis])
                  if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur()
                }}
              />
            </label>
          )
        })}
      </div>
      {invalid && (
        <div role="alert">
          Введите целые X от 0 до {s.mode.width - 1} и Y от 0 до {s.mode.height - 1}.
        </div>
      )}
    </>
  )
}

function Formula({ s }: { s: Snapshot }) {
  const segment = s.trace.segments.at(-1)
  const { state, mode } = s
  const ch = s.focus.ref.channel
  return (
    <details>
      <summary>
        Как получен свет <ChevronDown size={15} />
      </summary>
      <div className="ip-proof">
        <p>
          Код {state.held[ch]} переводится в линейную цель a = {decimal(state.targetLinear[ch])} по sRGB.
          Уровень ячейки меняется постепенно.
        </p>
        <code>
          s = a + (s₀ − a) × k<br />k = exp(−Δt / τ)
        </code>
        {segment ? (
          <>
            <p>
              Прошло {decimal((Number(s.tick - segment.write.latch) * 1000) / Number(mode.clock))} мс с
              изменения цели на такте {String(segment.write.latch)}. В тот момент s₀ ={' '}
              {decimal(segment.before)}.
            </p>
            <code>
              k ≈ {decimal(segment.k)}
              <br />s ≈ {decimal(state.level[ch])}
            </code>
          </>
        ) : (
          <p>{s.trace.gaps[0] ?? 'Уровень остаётся начальным чёрным.'}</p>
        )}
        <p>Подсветка B умножает уровень. Для плашки результат снова кодируется в sRGB.</p>
        <code>
          {decimal(state.backlight)} × {decimal(state.level[ch])} ≈ {decimal(state.outputLinear[ch])}
        </code>
        <p>
          Учебная модель {s.profile}. τ = {(Number(s.tau) * 1000) / Number(mode.clock)} мс. Порядок полос
          условный. Напряжение на ячейке в вольтах и абсолютная яркость в кд/м² неизвестны.
        </p>
        <a
          href="https://www.w3.org/TR/css-color-4/#color-conversion-code"
          target="_blank"
          rel="noreferrer"
        >
          P05 · sRGB
        </a>
        {' · '}
        <a
          href="https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0248180"
          target="_blank"
          rel="noreferrer"
        >
          P12 · отклик ЖК
        </a>
      </div>
    </details>
  )
}

function Editor({ s, lab }: Props) {
  const { x, y } = s.focus.ref
  const [error, setError] = useState('')
  const [light, setLight] = useState<string>()
  return (
    <div className="ip-editor">
      <h3>
        <SlidersHorizontal size={15} /> Изменить вход
      </h3>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          const inputs = event.currentTarget.querySelectorAll('input')
          if (!Array.from(inputs).every((v) => v.validity.valid)) {
            setError('Введите целые коды от 0 до 255.')
            return
          }
          setError('')
          const rgb = [
            inputs[0]!.valueAsNumber,
            inputs[1]!.valueAsNumber,
            inputs[2]!.valueAsNumber,
          ] as const
          if ((event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'fill') {
            lab.input({ kind: 'SetSolid', rgb })
          } else lab.input({ kind: 'SetPixel', at: { x, y }, rgb })
        }}
      >
        <div className="ip-fields">
          {channels.map((i) => (
            <label key={i} className={'ip-' + names[i]}>
              {names[i]}
              <input
                aria-label={'Код ' + names[i]}
                type="number"
                min={0}
                max={255}
                required
                defaultValue={s.signal.latest[i]}
              />
            </label>
          ))}
        </div>
        <div className="ip-actions">
          <button type="submit" className="ip-primary">
            Записать пиксель
          </button>
          <button type="submit" value="fill" title="Заменяет весь кадр одним цветом">
            Заливка
          </button>
        </div>
      </form>
      <form
        className="ip-light"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          const text = (light ?? String(s.state.backlight)).trim().replace(',', '.')
          const value = Number(text)
          if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) || value > 1) {
            setError('Подсветка B принимает значения от 0 до 1.')
            return
          }
          setError('')
          lab.input({ kind: 'SetBacklight', value })
        }}
      >
        <label>
          <Sun size={15} />B
          <input
            aria-label="Подсветка"
            title="Подсветка от 0 до 1"
            inputMode="decimal"
            value={light ?? String(s.state.backlight)}
            onChange={(event) => setLight(event.currentTarget.value)}
          />
        </label>
        <button>Применить B</button>
      </form>
      {error && <div role="alert">{error}</div>}
      {s.forecast && <Forecast s={s} />}
      {s.previousForecasts.map((v) => (
        <div key={v.seq} className="ip-forecast">
          Ввод {String(v.applied)} ·{' '}
          {v.ready === null
            ? 'заменён до готовности'
            : v.latch === null
              ? 'готовность ' + v.ready + ', до панели не дошёл'
              : 'запись ' + v.latch}
        </div>
      ))}
    </div>
  )
}

function Forecast({ s }: { s: Snapshot }) {
  const f = s.forecast!
  const c = f.input.command
  return (
    <div className="ip-forecast" data-testid="forecast" role="status">
      <strong>
        {c.kind === 'SetBacklight'
          ? 'Подсветка B = ' + c.value
          : c.kind === 'SetPixel'
            ? 'Пиксель (' + c.at.x + ', ' + c.at.y + ')'
            : 'Заливка'}
      </strong>
      {' · '}
      {s.tick < f.applied ? 'ввод на такте' : 'ввод, такт'} {String(f.applied)}
      {c.kind !== 'SetBacklight' && (
        <>
          {f.ready !== null && <div>Готовность кадра · {String(f.ready)}</div>}
          <div>
            {f.latch === null
              ? 'Не попадёт на панель в этом прогоне.'
              : (s.tick < f.latch ? 'Прогноз записи' : 'Запись') +
                ' · ' +
                String(f.latch) +
                ' · ' +
                f.scan}
          </div>
        </>
      )}
    </div>
  )
}

export function Inspector({ s, lab }: Props) {
  const { state, signal } = s
  const { ref } = s.focus
  const ch = ref.channel
  return (
    <section className="inspector" aria-label="Инспектор пикселя">
      <header className="ip-title">
        <Crosshair size={16} />
        Инспектор пикселя
      </header>
      <div className="ip-body">
        {s.focus.scope === 'device' && (
          <p className="warning">{s.trace.gaps[0]} Ниже показан расчёт модели.</p>
        )}
        <Address key={s.run} s={s} lab={lab} />
        <div role="group" aria-label="Канал субпикселя" className="ip-channels">
          {channels.map((i) => (
            <button
              key={i}
              className={'ip-' + names[i]}
              aria-pressed={i === ch}
              aria-label={names[i]}
              data-testid={'channel-' + names[i]}
              onClick={() => {
                if (ch !== i) lab.select({ ref: { ...ref, channel: i } })
              }}
            >
              <i
                style={{
                  backgroundColor:
                    'rgb(' + channels.map((j) => (i === j ? state.preview[i] : 0)).join(',') + ')',
                }}
              />
              <b>{names[i]}</b> {state.preview[i]}
            </button>
          ))}
        </div>
        <div className="ip-output">
          <i style={{ backgroundColor: 'rgb(' + state.preview.join(',') + ')' }} />
          sRGB <strong data-testid="preview">{state.preview.join(', ')}</strong>
        </div>
        <dl>
          <dt>Вход · {s.active.frame}</dt>
          <dd data-testid="input-code">{signal.scanning[ch]} / 255</dd>
          <dt>Код на панели</dt>
          <dd>{state.held[ch]} / 255</dd>
          <dt>Цель {names[ch]}</dt>
          <dd data-testid="target">{decimal(state.targetLinear[ch])}</dd>
          <dt>Уровень ячейки</dt>
          <dd data-testid="level">{decimal(state.level[ch])}</dd>
          <dt>Подсветка B</dt>
          <dd data-testid="backlight" title={String(state.backlight)}>
            {decimal(state.backlight)}
          </dd>
          <dt>Свет · отн. ед.</dt>
          <dd data-testid="light">{decimal(state.outputLinear[ch])}</dd>
        </dl>
        <Formula s={s} />
      </div>
      <Editor key={s.run + '-' + ref.x + '-' + ref.y} s={s} lab={lab} />
    </section>
  )
}
