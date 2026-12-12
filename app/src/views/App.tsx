import { Diagrams } from './Diagrams'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  Box,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CircuitBoard,
  Cpu,
  Database,
  GitFork,
  Grid2X2,
  Layers3,
  Lightbulb,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sun,
  Unplug,
  Waypoints,
  ZoomIn,
  X,
} from 'lucide-react'
import { Lab, type View } from '../session'
import { Experiments, Lesson } from './Experiments'
import { Chart } from './Chart'
import { Inspector } from './Inspector'
import { Raster, color, type Props } from './Raster'
import { Trace } from './Trace'
import './app.css'
const Scene = lazy(() => import('./Scene'))
const icons = {
  source: Database,
  output: Cpu,
  link: Unplug,
  display: Monitor,
  rx: CircuitBoard,
  interface: CircuitBoard,
  panel: Grid2X2,
  light: Sun,
}
const views: [View, string, typeof Box][] = [
  ['scene', '3D', Box],
  ['map', 'Панель', Monitor],
  ['grid', 'Сетка', Grid2X2],
  ['cell', 'Ячейка', ZoomIn],
  ['trace', 'Происхождение', Waypoints],
  ['circuit', 'Сигнал', CircuitBoard],
  ['optics', 'Оптика', Lightbulb],
]
function Equipment({ s, lab }: Props) {
  const a = s.mode.assembly
  const part = s.parts.parts.find((v) => v.id === s.focus.node)!
  return (
    <aside className="equipment">
      <div className="settings">
        <label>
          Сборка
          <select
            aria-label="Сборка"
            value={a}
            onChange={(e) =>
              e.target.value === 'desk' ? lab.start('desk', 60, true) : lab.start('bench', 30)
            }
          >
            <option value="bench">Adafruit 2232</option>
            <option value="desk">Dell U2724D</option>
          </select>
        </label>
        <div className="row">
          <label>
            Источник
            <select
              aria-label="Источник FPS"
              value={s.fps}
              onChange={(e) =>
                lab.experiment(s.pattern, Number((s.tau * 1000n) / s.mode.clock), Number(e.target.value))
              }
            >
              {[30, 60, 120].map((v) => (
                <option key={v} value={v}>
                  {v} FPS
                </option>
              ))}
            </select>
          </label>
          <label>
            Развёртка<b>{String(s.mode.clock / s.mode.period)} Гц</b>
          </label>
        </div>
        <Experiments s={s} lab={lab} />
        <div className="row">
          <small>Новый опыт при смене параметров</small>
        </div>
      </div>
      <div className="tree">
        <h2>
          <Layers3 size={15} />
          Компоненты
        </h2>
        {s.parts.parts.map((v) => {
          const local = v.id.split('.').at(-1)!
          const Icon = icons[local as keyof typeof icons] ?? Box
          return (
            <button
              key={v.id}
              className={v.id === s.focus.node ? 'active' : ''}
              style={{ paddingLeft: v.parent ? 24 : 9 }}
              onClick={() => lab.select({ node: v.id })}
            >
              <Icon size={15} />
              {v.name}
            </button>
          )
        })}
      </div>
      <div className="part">
        <b>{part.name}</b>
        <p>{part.role}</p>
        <small>
          {part.source} · {part.id}
        </small>
        {s.parts.routes
          .filter((r) => r.from.startsWith(part.id + ':') || r.to.startsWith(part.id + ':'))
          .map((r) => {
            const node = (r.from.startsWith(part.id + ':') ? r.to : r.from).split(':')[0]!
            return (
              <button key={r.from} onClick={() => lab.select({ node })}>
                <ChevronRight size={13} />
                {s.parts.parts.find((p) => p.id === node)?.name}
              </button>
            )
          })}
      </div>
      <div className="settings branch">
        <label>
          Прогон
          <select aria-label="Прогон" value={s.run} onChange={(e) => lab.open(e.target.value)}>
            {s.runs.map((id) => (
              <option key={id}>{id}</option>
            ))}
          </select>
        </label>
        <button onClick={() => lab.fork()}>
          <GitFork size={15} />
          Создать ветвь
        </button>
      </div>
    </aside>
  )
}
const errors: Record<string, string> = {
  invalidCoordinate: 'Адрес за пределами панели',
  invalidCode: 'Нужны целые коды от 0 до 255',
  forkRequired: 'Для правки в прошлом создайте ветвь',
  outOfRange: 'Значение вне диапазона',
  commandLimit: 'Достигнут предел 4096 команд',
}
function Transport({ s, lab }: Props) {
  const [value, setValue] = useState<string>()
  const max = s.mode.horizon
  return (
    <footer>
      <div className="transport">
        <button title="Повтор с начала" aria-label="Повтор с начала" onClick={() => lab.seek(0n)}>
          <RotateCcw size={16} />
        </button>
        <button
          aria-label="Назад по событиям"
          title="Назад по событиям"
          onClick={() => lab.step('previous')}
        >
          <SkipBack size={16} />
        </button>
        <button
          className="primary"
          aria-label={s.playing ? 'Пауза' : 'Пуск'}
          onClick={() => lab.play(!s.playing)}
        >
          {s.playing ? <Pause size={17} /> : <Play fill="currentColor" size={17} />}
        </button>
        <button
          aria-label="Следующее событие"
          title="Следующее событие"
          onClick={() => lab.step('event')}
        >
          <SkipForward size={16} />
        </button>
        <button onClick={() => lab.step('tick')}>+ такт</button>
        <button onClick={() => lab.step('row')}>+ строка</button>
        <button onClick={() => lab.step('scan')}>+ развёртка</button>
        <select aria-label="Скорость" value={s.speed} onChange={(e) => lab.rate(Number(e.target.value))}>
          {[0.001, 0.01, 0.1, 0.25, 0.5, 1, 2].map((n) => (
            <option key={n} value={n}>
              {n}×
            </option>
          ))}
        </select>
        <div className="grow" />
        <span className="time">{((Number(s.tick) * 1000) / Number(s.mode.clock)).toFixed(6)} мс</span>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            lab.seek(value && /^\d+$/.test(value) ? BigInt(value) : -1n)
            setValue(undefined)
          }}
        >
          <label>
            Такт{' '}
            <input
              aria-label="Такт"
              inputMode="numeric"
              value={value ?? String(s.tick)}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          <button aria-label="Перейти к такту">
            <ChevronRight size={15} />
          </button>
        </form>
      </div>
      <input
        className="slider"
        type="range"
        min="0"
        max={String(max)}
        value={String(s.tick)}
        aria-label="Шкала времени"
        onChange={(e) => lab.seek(BigInt(e.target.value))}
      />
      <div className="status row">
        <span>{s.tick === max ? 'Конец опыта' : s.playing ? 'Воспроизведение' : 'Пауза'}</span>
        <code data-testid="tick">{s.tick.toString()}</code>
        {s.behind > 0n && <span>Отставание {s.behind.toString()} такт.</span>}
        {s.error ? (
          <span role="alert">{errors[s.error] ?? s.error}</span>
        ) : s.tick < s.highWater ? (
          <small>Просмотр прошлого · для правки создайте ветвь</small>
        ) : null}
        <div className="grow" />
        <small>10 с</small>
      </div>
    </footer>
  )
}
function Help({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog ref={ref} onClose={close}>
      <div className="row">
        <b>Об опыте и источниках</b>
        <div className="grow" />
        <button onClick={close} aria-label="Закрыть">
          <X size={16} />
        </button>
      </div>
      <p>
        Поставьте опыт на паузу, выберите координаты и канал. Перейдите к передаче, записи и затем на 5 мс
        вперёд. Измените RGB или B и сделайте шаг. Поля такта и адреса принимают Enter. На карте работают
        стрелки.
      </p>
      <p>
        Частота кадров задаёт готовность источника. Гц определяют начало развёрток. На границе выбирается
        последний готовый кадр. Карта показывает записанные байты, плашка — расчёт света. Выделение и
        линия развёртки нанесены поверх карты.
      </p>
      <p>
        <a target="_blank" rel="noreferrer" href="https://www.adafruit.com/product/2232">
          H01 · Adafruit 2232
        </a>
        ,{' '}
        <a
          target="_blank"
          rel="noreferrer"
          href="https://github.com/adafruit/Adafruit-5-HDMI-Backpack-PCB"
        >
          H06 · плата
        </a>
        ,{' '}
        <a target="_blank" rel="noreferrer" href="https://www.ti.com/lit/ds/symlink/tfp401a.pdf">
          H04 · TFP401
        </a>
        . Учебный растр 29 232 000 Гц. Другая плата H03 с 32 МГц в опыте не используется.
      </p>
      <p>
        <a
          target="_blank"
          rel="noreferrer"
          href="https://dl.dell.com/content/manual17047281-dell-ultrasharp-27-monitor-u2724d-user-s-guide.pdf?language=en-us#page=16"
        >
          N01 · Dell U2724D
        </a>
        ,{' '}
        <a
          target="_blank"
          rel="noreferrer"
          href="https://gzhls.at/blob/ldb/9/2/3/f/53f3859e6302724e4f6791df12263396b092.pdf#page=8"
        >
          N03 · сборка
        </a>
        ,{' '}
        <a
          target="_blank"
          rel="noreferrer"
          href="https://forums.freebsd.org/threads/xorg-config-for-10-monitor-conf-20-amdgpu-conf-setting-refresh-rate.100719/"
        >
          N05 · интервалы по стороннему журналу
        </a>
        . HDMI QHD, 488 400 000 Гц, VRR выключен. Прямая доставка строки после I/F — учебная гипотеза
        identity-row-v1. Протокол FFC неизвестен.
      </p>
      <p>
        <a target="_blank" rel="noreferrer" href="https://www.w3.org/TR/css-color-4/">
          P05 · sRGB
        </a>
        ,{' '}
        <a
          target="_blank"
          rel="noreferrer"
          href="https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0248180"
        >
          P12 · ограничения экспоненты
        </a>
        . В synthetic-srgb-v1 τ = 5 мс задаётся в учебных целях. Калибровки и измерений панели нет. Память
        симулятора не доказывает наличие памяти кадра в дисплее.
      </p>
    </dialog>
  )
}
function Stage({ s, lab }: Props) {
  const { focus: f, mode: m, signal: r } = s
  const memory = useRef<import('./Scene').CameraMemory>({ mode: 'desk' })
  const { ref } = f
  return (
    <main>
      <div className="tabs">
        <button
          className="back"
          title="Назад"
          aria-label="Назад"
          disabled={!s.canBack}
          onClick={() => lab.back()}
        >
          <ChevronLeft size={17} />
        </button>
        {views
          .filter(([id]) => id !== 'scene' || m.assembly === 'desk')
          .map(([view, name, Icon]) => (
            <button
              key={view}
              data-testid={'view-' + view}
              aria-pressed={view === f.view}
              onClick={() => lab.select({ view })}
            >
              <Icon size={15} />
              {name}
            </button>
          ))}
      </div>
      <div className="crumb row">
        <span>{m.assembly === 'desk' ? 'U2724D' : '2232'}</span>
        <ChevronRight size={13} />
        <span>
          {ref.x}, {ref.y}
        </span>
        <ChevronRight size={13} />
        <b>{'RGB'[ref.channel]}</b>
        <div className="grow" />
        {(['model', 'device'] as const).map((scope) => (
          <button key={scope} aria-pressed={f.scope === scope} onClick={() => lab.select({ scope })}>
            {scope === 'model' ? 'Модель' : 'Устройство'}
          </button>
        ))}
      </div>
      <div className="work">
        {f.view === 'scene' ? (
          <Suspense fallback={<p>Загрузка сцены…</p>}>
            <Scene s={s} lab={lab} memory={memory.current} />
          </Suspense>
        ) : f.view === 'circuit' || f.view === 'optics' ? (
          <Diagrams s={s} lab={lab} />
        ) : f.view === 'trace' ? (
          <Trace s={s} lab={lab} />
        ) : (
          <Raster s={s} lab={lab} />
        )}
      </div>
      <div className="wire">
        <div>
          <small>Готовый кадр</small>
          <span>
            <i style={{ background: color(r.latest) }} />
            {s.latest.frame} · {r.latest.join(' ')}
          </span>
        </div>
        <div>
          <small>Видеовыход</small>
          <span>
            {s.active.frame} / {s.scan}
          </span>
        </div>
        <div>
          <small>
            {r.signal.de ? 'Передача' : 'Гашение'} · DE {Number(r.signal.de)}
          </small>
          <span>
            {r.signal.x}, {r.signal.y} · H{Number(r.signal.h)} V{Number(r.signal.v)}
          </span>
        </div>
        <div>
          <small>Запись строки</small>
          <span>{s.state.lastLatch === null ? 'Начальный 0' : s.state.frame + ' / ' + s.state.scan}</span>
        </div>
      </div>
      <Chart s={s} lab={lab} />
    </main>
  )
}
export function App({ lab }: { lab: Lab }) {
  const s = useSyncExternalStore(lab.subscribe, lab.snapshot)
  const [help, setHelp] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const host = root.current!,
      rev = String(s.revision)
    if (
      s.focus.view === 'scene' &&
      !host.querySelector('.magnify') &&
      host.querySelector('canvas')?.dataset.revision !== rev
    ) {
      delete host.dataset.applied
      host.dataset.pending = 'true'
    } else {
      host.dataset.applied = rev
      delete host.dataset.pending
    }
  }, [s])
  useEffect(() => {
    if (!s.playing) return
    let id = 0
    const reset = () => lab.resetWall()
    const frame = (now: number) => {
      if (!document.hidden) lab.update(now)
      id = requestAnimationFrame(frame)
    }
    document.addEventListener('visibilitychange', reset)
    id = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange', reset)
    }
  }, [lab, s.playing])
  return (
    <div ref={root} className="lab" data-run={s.run} data-revision={s.revision}>
      <header>
        <div className="mark">
          <Layers3 size={22} strokeWidth={2.2} />
        </div>
        <strong>Inside the Computer</strong>
        <span className="divider" /> <span className="name">Лаборатория дисплея</span>
        <div className="grow" />
        <small className="hypothesis">
          {s.mode.assembly === 'desk' ? 'Учебный тракт после входа HDMI' : 'Учебный режим 60 Гц'}
        </small>
        <span className="badge">
          {s.mode.width} × {s.mode.height} · RGB8
        </span>
        <button onClick={() => (location.hash = '')}>Простые опыты</button>
        <Lesson s={s} lab={lab} />
        <button onClick={() => setHelp(true)}>
          <CircleHelp size={16} />
          Справка
        </button>
      </header>
      <div className="panes">
        <Equipment lab={lab} s={s} />
        <Stage key={s.run} s={s} lab={lab} />
        <Inspector lab={lab} s={s} />
      </div>
      <Transport lab={lab} s={s} />
      {help && <Help close={() => setHelp(false)} />}
    </div>
  )
}
