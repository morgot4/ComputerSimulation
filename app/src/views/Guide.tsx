import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import {
  ArrowRight,
  Check,
  ChevronRight,
  Layers3,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  SunMoon,
  ZoomIn,
} from 'lucide-react'
import type { Lab, Snapshot } from '../session'
import { advanceGuide, beginGuide, mix, writtenRows, type LessonStep, type Topic } from '../session/guide'
import type { CameraMemory } from './Scene'
import { useRaster, color } from './Raster'
import './guide.css'

const Scene = lazy(() => import('./Scene'))
const topics = [
  { id: 'point', title: 'Цвет пикселя', caption: 'Смешайте свет' },
  { id: 'light', title: 'Подсветка', caption: 'Погасите экран' },
  { id: 'rows', title: 'Смена картинки', caption: 'Замедлите обновление' },
] as const
const stripes = ['Красную', 'Зелёную', 'Синюю']
const results = [
  [
    'Голубой',
    'Зелёный и синий свет вместе дают голубой. Для жёлтого нужен красный. Попробуйте погасить другую полоску.',
  ],
  [
    'Пурпурный',
    'Красный и синий свет вместе дают пурпурный. Для жёлтого нужен зелёный. Попробуйте погасить другую полоску.',
  ],
  [
    'Жёлтый',
    'Красный и зелёный свет вместе выглядят жёлтыми. Отдельной жёлтой полоски в этом пикселе нет.',
  ],
] as const

function FlatMonitor({ s, topic }: { s: Snapshot; topic: Topic }) {
  const ref = useRaster(s)
  return (
    <div className="flat-screen">
      <canvas
        ref={ref}
        width={s.mode.width}
        height={s.mode.height}
        data-revision={s.revision}
        style={{ opacity: topic === 'light' ? s.state.backlight : 1 }}
      />
      {topic === 'point' && <i />}
    </div>
  )
}

function Mixture({ s, name }: { s: Snapshot; name: string }) {
  const rgb = s.state.preview
  return (
    <div className="mixture">
      <div>
        <div className="stripes">
          {rgb.map((v, i) => (
            <i
              key={i}
              style={{ backgroundColor: 'rgb(' + rgb.map((_, j) => (i === j ? v : 0)).join(',') + ')' }}
            >
              {v === 0 && <span>выкл.</span>}
            </i>
          ))}
        </div>
        <span>Вблизи</span>
      </div>
      <ArrowRight size={25} aria-hidden />
      <div>
        <div
          className="mixed"
          data-testid="mixture"
          style={{ backgroundColor: color(rgb), color: color(rgb) }}
        />
        <span>
          Издалека · <b>{name.toLowerCase()}</b>
        </span>
      </div>
    </div>
  )
}

function Desk({ s, lab, topic }: { s: Snapshot; lab: Lab; topic: Topic }) {
  const memory = useRef<CameraMemory>({ mode: 'desk' })
  const fallback = <FlatMonitor s={s} topic={topic} />
  return (
    <>
      <div className="guide-scene" aria-hidden="true">
        <Suspense fallback={fallback}>
          <Scene lab={lab} s={s} memory={memory.current} display={topic} fallback={fallback} />
        </Suspense>
      </div>
      {topic === 'light' && (
        <div className="light-pair">
          <span>
            <i data-testid="stored" style={{ background: color(s.state.held) }} />
            Цвет в памяти
          </span>
          <ArrowRight size={17} aria-hidden />
          <span>
            <i data-testid="visible" style={{ background: color(s.state.preview) }} />
            Цвет на экране
          </span>
        </div>
      )}
      {topic === 'rows' && (
        <div className="scan-count">
          <progress aria-label="Записано строк" max={s.mode.height} value={writtenRows(s)} />
          <span>
            Обновлено строк — {writtenRows(s)} из {s.mode.height}
          </span>
        </div>
      )}
    </>
  )
}

type GuideProps = { lab: Lab; lesson: LessonStep; update: (next: LessonStep) => void }
export function Guide({ lab, lesson, update }: GuideProps) {
  const { topic, stage } = lesson
  const s = lab.snapshot()
  const zoom = topic === 'point' && stage > 0
  const off = s.state.preview.findIndex((value) => value === 0)
  const result = zoom ? results[off] : undefined
  const complete = stage === 2 && (topic !== 'point' || off === 2)
  const root = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const moveFocus = useRef(false)
  const index = topics.findIndex((t) => t.id === topic)
  function change(next: LessonStep, focus = true) {
    moveFocus.current = focus
    update(next)
  }
  useLayoutEffect(() => {
    const host = root.current!
    const rev = String(s.revision)
    if (
      !zoom &&
      host.querySelector('.scene canvas') &&
      host.querySelector('canvas')?.dataset.revision !== rev
    ) {
      delete host.dataset.applied
      host.dataset.pending = 'true'
    } else {
      host.dataset.applied = rev
      delete host.dataset.pending
    }
    if (moveFocus.current) {
      moveFocus.current = false
      heading.current?.focus({ preventScroll: true })
      if (host.getBoundingClientRect().top < 0) host.scrollIntoView()
    }
  }, [s, zoom])

  let title: string, description: string
  let action = ''
  let Icon = ArrowRight
  if (topic === 'point') {
    if (!zoom) {
      title = 'Откуда на экране берётся жёлтый?'
      description =
        'Картинка состоит из крошечных точек — пикселей. Мы обвели одну белую точку в центре. Попробуйте сделать её жёлтой.'
      action = 'Увеличить точку'
      Icon = ZoomIn
    } else {
      title = result
        ? complete
          ? 'Получился жёлтый!'
          : 'Получился ' + result[0].toLowerCase()
        : 'Как получить жёлтый?'
      description =
        result?.[1] ??
        'У этой точки три цветные полоски. Когда все три светят в полную силу, мы видим белый.'
    }
  } else if (topic === 'light') {
    const dark = !s.state.backlight
    title = dark
      ? 'Картинка осталась в памяти'
      : complete
        ? 'Свет вернул картинку'
        : 'Зачем экрану подсветка?'
    description = dark
      ? 'Экран потемнел, но цвет точки в памяти остался прежним. Включите свет и проверьте, появится ли та же картинка.'
      : complete
        ? 'Мы вернули свет, не меняя цвета точек. В таком жидкокристаллическом экране подсветка светит сзади, а каждая точка пропускает часть света.'
        : 'Выключите свет за экраном. Сравните, какой цвет хранит экран и какой мы видим в той же точке.'
    action = dark ? 'Вернуть подсветку' : 'Выключить подсветку'
    Icon = dark ? Sun : SunMoon
  } else {
    title = (['Весь экран меняется сразу?', 'Сверху уже новая картинка', 'Теперь все строки новые'] as const)[stage]
    description = ([
      'Заменим цветную картинку на оранжевую. Замедлим запись и остановимся на полпути, чтобы увидеть, с какой стороны начнётся смена.',
      'Верхняя половина стала оранжевой, а внизу всё ещё видна старая картинка. Посмотрите, что произойдёт дальше.',
      'В нашей модели экран записывает цвета строка за строкой, сверху вниз. Обычно это происходит так быстро, что мы видим цельную картинку.',
    ] as const)[stage]
    action = stage === 0 ? 'Замедлить смену картинки' : 'Обновить до конца'
  }
  if (complete) {
    action = ['Дальше — подсветка', 'Дальше — смена картинки', 'К первому опыту'][index]!
    Icon = ArrowRight
  }
  const go = () =>
    change(
      complete ? beginGuide(lab, topics[(index + 1) % topics.length]!.id) : advanceGuide(lab, lesson),
    )
  return (
    <div className="lab guide" ref={root} data-run={s.run} data-revision={s.revision}>
      <header>
        <div className="guide-bar">
          <Layers3 size={24} className="live" aria-hidden />
          <strong>Inside the Computer</strong>
          <div className="grow" />
          <button onClick={() => (location.hash = 'lab')}>
            <SlidersHorizontal size={16} />
            Инженерный режим
          </button>
        </div>
      </header>
      <div role="main" className="guide-body">
        <section className="guide-hero">
          <div className="guide-visual">
            {zoom ? (
              <Mixture s={s} name={result?.[0] ?? 'Белый'} />
            ) : (
              <Desk s={s} lab={lab} topic={topic} />
            )}
            <span className="guide-note">
              {zoom
                ? 'Пиксель под увеличением · схема'
                : topic === 'rows'
                  ? 'Запись цветов · замедлено'
                  : 'Учебная модель'}
            </span>
          </div>
          <div className="guide-copy">
            <div className="guide-kicker">
              {complete && <Check size={18} />}Опыт {index + 1} из 3<span /> {topics[index]!.title}
            </div>
            <div aria-live="polite" aria-atomic="true">
              <h1 tabIndex={-1} ref={heading}>
                {title}
              </h1>
              <p>{description}</p>
            </div>
            {s.error ? (
              <p role="alert">Опыт прервался. Начните его заново.</p>
            ) : (
              <>
                {zoom && !complete && (
                  <div role="group" aria-label="Какую полоску погасить?">
                    <strong>Какую полоску погасить?</strong>
                    <div className="stripe-actions">
                      {([0, 1, 2] as const).map((i) => (
                        <button
                          key={i}
                          aria-pressed={off === i}
                          onClick={() => change(mix(lab, i), i === 2)}
                        >
                          <i />
                          {stripes[i]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {action && (
                  <button className="guide-next" onClick={go}>
                    <Icon size={20} />
                    {action}
                  </button>
                )}
              </>
            )}
            {(stage > 0 || s.error) && (
              <button className="guide-retry" onClick={() => change(beginGuide(lab, topic))}>
                <RotateCcw size={15} />
                {complete ? 'Повторить опыт' : 'Начать заново'}
              </button>
            )}
          </div>
        </section>
        <nav aria-label="Все опыты" className="guide-topics">
          {topics.map(({ id, title, caption }) => (
            <button
              aria-current={id === topic ? 'step' : undefined}
              key={id}
              onClick={() => (id === topic ? heading.current?.focus() : change(beginGuide(lab, id)))}
            >
              <div className={'topic-art ' + id} aria-hidden>
                {id === 'light' ? (
                  <Sun size={29} />
                ) : (
                  <>
                    <i />
                    <i />
                    <i />
                  </>
                )}
              </div>
              <div>
                <strong>{title}</strong>
                <span>{caption}</span>
              </div>
              <ChevronRight size={18} aria-hidden />
            </button>
          ))}
        </nav>
      </div>
    </div>
  )
}
