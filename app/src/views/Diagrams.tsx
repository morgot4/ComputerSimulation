import { useState } from 'react'
import { Cable, Zap, Layers, CircuitBoard } from 'lucide-react'
import { chargeFraction, type Lab, type Snapshot } from '../session'
import './Diagrams.css'

type Props = { s: Snapshot; lab: Lab }
type Pin = 'de' | 'h' | 'v'
const labels = { de: 'DE', h: 'H', v: 'V' }
const fmt = (n: number, digits = 6) => n.toFixed(digits).replace('.', ',')

function Timing({ s, lab }: Props) {
  const [pin, setPin] = useState<Pin>('de')
  const { signal, wire } = s.signal
  const { h, v, sync } = s.mode
  const vertical = pin === 'v'
  const axis = vertical ? v : h
  const max = axis.reduce((a, b) => a + b)
  const start = pin === 'de' ? 0 : axis[0] + axis[1]
  const stop = pin === 'de' ? (signal.y < s.mode.height ? s.mode.width : 0) : start + axis[2]
  const positive = pin === 'de' || sync[vertical ? 2 : 0] === '+'
  const off = positive ? 30 : 6,
    on = positive ? 6 : 30
  const here = vertical ? signal.y : signal.x
  const lower =
    pin === 'de'
      ? 'Разрешение активных данных'
      : vertical
        ? 'Вертикальный синхроимпульс'
        : 'Строчный синхроимпульс'
  return (
    <section className="dg-timing">
      <div className="dg-row">
        {(['de', 'h', 'v'] as const).map((item) => (
          <button
            key={item}
            aria-label={labels[item]}
            aria-pressed={item === pin}
            onClick={() => {
              setPin(item)
              lab.select({
                node: s.mode.assembly === 'desk' ? 'desk.display.interface' : 'bench.display.rx',
              })
            }}
          >
            {labels[item]} <code>{Number(signal[item])}</code>
          </button>
        ))}
        <code>{wire ? 'RGB ' + wire.join(' · ') : 'Гашение'}</code>
      </div>
      <svg viewBox={'0 0 ' + max + ' 36'} preserveAspectRatio="none" role="img" aria-label={lower}>
        <rect x={start} y={0} width={stop - start} height={36} fill="#5de1c41a" />
        <path
          d={'M0 ' + off + ' H' + start + ' V' + on + ' H' + stop + ' V' + off + ' H' + max}
          fill="none"
          stroke="#5de1c4"
          vectorEffect="non-scaling-stroke"
          strokeWidth="2"
        />
        <path
          d={'M' + here + ' 0v36'}
          stroke="#ffc179"
          vectorEffect="non-scaling-stroke"
          strokeWidth="2"
        />
      </svg>
      <div>
        {lower} · {stop === start ? 'вертикальное гашение' : '[' + start + ', ' + stop + ')'} ·{' '}
        <b>
          {vertical ? 'строка' : 'такт'} {here}
        </b>{' '}
        из {max}
      </div>
      <small>
        Логические уровни входного растра. DE восстанавливается из потока, отдельной пары DE в HDMI
        нет.
      </small>
    </section>
  )
}

function Circuit({ s, lab }: Props) {
  const [power, setPower] = useState(false)
  const a = s.mode.assembly,
    desk = a === 'desk'
  const part = s.parts.parts.find((v) => v.id === s.focus.node)!
  const node = (key: string, name: string, note: string, group: string) => {
    const id = a + '.' + key
    const energy = group === 'dg-supply'
    return (
      <button
        aria-pressed={s.focus.node === id && (key !== 'display.pcb' || energy === power)}
        className={group}
        onClick={() => {
          setPower(energy)
          lab.select({ node: id })
        }}
      >
        <strong>{name}</strong>
        <small>{note}</small>
      </button>
    )
  }
  return (
    <>
      <div className="dg-row">
        <button data-testid="path-data" aria-pressed={!power} onClick={() => setPower(false)}>
          <Cable size={15} />
          Данные
        </button>
        <button data-testid="path-power" aria-pressed={power} onClick={() => setPower(true)}>
          <Zap size={15} />
          Питание
        </button>
        <small>{desk ? 'Dell U2724D · N03' : 'Adafruit 2232 · H06'}</small>
      </div>
      <div className={'dg-board ' + (power ? 'dg-energy' : 'dg-data')}>
        <svg viewBox="0 0 1000 132" preserveAspectRatio="none" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="2" className="dg-bus">
            <path d="M206 25h58m-9 -5l9 5 -9 5" />
            <path d="M470 25h58 M734 25h58" strokeDasharray={desk ? '5,5' : 'none'} />
            <path d="M519 20l9 5 -9 5 M783 20l9 5 -9 5" />
          </g>
          <g fill="none" stroke="currentColor" strokeWidth="2" className="dg-supply">
            <path d="M370 82V50m-6 7l6 -7 6 7 M470 107H792m-10 -5l10 5 -10 5" />
            <path d="M900 82V50m-6 7l6 -7 6 7" strokeDasharray="4,4" />
          </g>
        </svg>
        {node('link', desk ? 'HDMI' : 'X1 · HDMI', 'TMDS', 'dg-bus')}
        {desk
          ? node('display.interface', 'I/F', 'Вход', 'dg-bus')
          : node('display.rx', 'U1', 'TFP401', 'dg-bus')}
        {desk
          ? node('display.ffc', 'FFC', 'Протокол ?', 'dg-bus')
          : node('display.pcb', 'Плата', 'R6…R12', 'dg-bus')}
        {node('display.panel', desk ? 'Панель' : 'J1', 'LCD', 'dg-bus')}
        {desk
          ? node('display.power', 'SPS', 'Питание', 'dg-supply')
          : node('display.pcb', 'X2 · Micro-USB', 'U3 и U4', 'dg-supply')}
        <span className="dg-supply">{desk ? 'Питание' : 'U4 → LED'}</span>
        {node('display.light', 'Подсветка', 'B ' + fmt(s.state.backlight, 2), 'dg-supply')}
      </div>
      <div className="dg-detail">
        <strong>{part.name}</strong> · {part.role}
      </div>
      {power ? (
        <p>
          {desk
            ? 'SPS питает плату интерфейсов и подсветку.'
            : 'По VIN от X2 регулятор U3 питает логику, а U4 управляет цепью LED. Память EDID получает питание от X1.'}{' '}
          Пунктир от LED обозначает свет. Модель меняет общий множитель B. Токи и рабочие напряжения
          неизвестны.
        </p>
      ) : desk ? (
        <p>
          После I/F <strong>пунктир</strong> указывает на неизвестную обработку. Шлейф FFC
          подтверждён, в N03 встречаются и EDP, и LVDS.{' '}
          {s.focus.scope === 'model'
            ? 'Учебная гипотеза identity-row-v1 сохраняет код и порядок строк без добавочной задержки.'
            : 'Связь с фактической записью в панель не установлена.'}
        </p>
      ) : (
        <p>
          U1 восстанавливает RGB. QE0…7 → B, QE8…15 → G, QE16…23 → R. На плате R6…R11 ведут к J1,
          через R12 идут DE, ODCK, HSYNC и VSYNC. Аппаратные задержки не измерены.
        </p>
      )}
      <Timing s={s} lab={lab} />
      <div className="dg-links">
        {desk ? (
          <>
            <a
              target="_blank"
              rel="noreferrer"
              href="https://gzhls.at/blob/ldb/9/2/3/f/53f3859e6302724e4f6791df12263396b092.pdf#page=8"
            >
              N03 · соединения
            </a>
            <a
              target="_blank"
              rel="noreferrer"
              href="https://forums.freebsd.org/threads/xorg-config-for-10-monitor-conf-20-amdgpu-conf-setting-refresh-rate.100719/"
            >
              N05 · журнал HDMI
            </a>
          </>
        ) : (
          <>
            <a
              target="_blank"
              rel="noreferrer"
              href="https://github.com/adafruit/Adafruit-5-HDMI-Backpack-PCB/blob/master/Adafruit%205in%20HDMI%20Backpack.sch"
            >
              H06 · плата
            </a>
            <a
              target="_blank"
              rel="noreferrer"
              href="https://www.ti.com/lit/ds/symlink/tfp401a.pdf#page=4"
            >
              H04 · приёмник
            </a>
          </>
        )}
      </div>
    </>
  )
}

const layers = [
  [
    'Анализатор',
    'Преобразует изменение поляризации в изменение интенсивности проходящего света.',
    '#9eabc2',
  ],
  ['Цветовой фильтр', 'Выделяет спектральную полосу выбранного субпикселя.', '#7ac2a0'],
  [
    'Жидкие кристаллы',
    'Под действием электрического поля меняется ориентация молекул. В слое ЖК изменяется поляризация света.',
    '#a993e6',
  ],
  [
    'TFT и электроды',
    'Строка открывает ключ TFT. Электрический потенциал ячейки меняется при зарядке ёмкости.',
    '#deb073',
  ],
  ['Поляризатор', 'Задаёт поляризацию света на входе в ячейку.', '#8ea8d4'],
  ['Световод и плёнки', 'Распределяют свет по площади панели.', '#8bd7df'],
  [
    'Подсветка LED',
    'Создаёт свет для всей ячейки. При B = 0 уровень ячейки продолжает меняться, но выход равен нулю.',
    '#e0e9f4',
  ],
] as const

function Section({ s, lab }: Props) {
  const [layer, setLayer] = useState(2)
  const ch = s.focus.ref.channel
  const color = ['#ef6c76', '#56e598', '#76a6ff'][ch]!
  const selected = layers[layer]!
  return (
    <>
      <div className="dg-cut">
        <svg
          viewBox="0 0 230 245"
          role="img"
          aria-label="Сечение ЖК от подсветки внизу к наблюдателю вверху"
        >
          <text x="115" y="12" textAnchor="middle" fill="#aec1d6">
            К наблюдателю ↑
          </text>
          {layers
            .map(([name, , tint], i) => {
              const ink = i === 1 ? color : tint
              return (
                <g
                  key={name}
                  transform={'translate(17 ' + (24 + i * 31) + ')'}
                  onClick={() => {
                    setLayer(i)
                    lab.select({
                      node: s.mode.assembly + '.display.' + (i === 6 ? 'light' : 'panel'),
                    })
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <path
                    d="M0 17L52 0h144l-52 17Z"
                    fill={ink}
                    fillOpacity={layer === i ? 0.8 : 0.26}
                    stroke={ink}
                  />
                  <path d="M0 17H144L196 0v6L144 23H0Z" fill={ink} fillOpacity=".42" stroke={ink} />
                  {Array.from({ length: 10 }, (_, j) => (
                    <path
                      key={j}
                      stroke={ink}
                      d={'M' + (7 + j * 14) + ' 17l52 -17'}
                      opacity=".65"
                    />
                  ))}
                  <text x="202" y="13" fill={layer === i ? 'white' : ink}>
                    {i + 1}
                  </text>
                </g>
              )
            })
            .reverse()}
          <path
            d="M113 223V21m-5 7 5 -7 5 7"
            stroke="#edf9ff"
            strokeOpacity={s.state.backlight}
            strokeWidth="2"
            fill="none"
            strokeDasharray="5 3"
            pointerEvents="none"
          />
        </svg>
        <div>
          {layers.map(([name], i) => (
            <button
              key={name}
              aria-pressed={i === layer}
              onClick={() => {
                setLayer(i)
                lab.select({ node: s.mode.assembly + '.display.' + (i === 6 ? 'light' : 'panel') })
              }}
            >
              {i + 1} · {name}
            </button>
          ))}
        </div>
      </div>
      <div className="dg-detail">
        <strong>{selected[0]}</strong> · {selected[1]}
      </div>
      <p>
        Сечение типового ЖК. Пунктир показывает направление света без расчёта потерь по слоям.
        Порядок и толщина слоёв условны. Оптические оси и параметры реальной панели неизвестны.
      </p>
      <a target="_blank" rel="noreferrer" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6060049/">
        P03 · принципы работы ЖК
      </a>
    </>
  )
}

const curve = Array.from(
  { length: 101 },
  (_, i) => 278 + 2.2 * i + ',' + (123 - 92 * chargeFraction(i / 20)),
).join(' ')
function Charge() {
  const [time, setTime] = useState(1)
  const fraction = chargeFraction(time)
  const x = 278 + 44 * time,
    y = 123 - 92 * fraction
  return (
    <>
      <svg
        className="dg-rc"
        viewBox="0 0 530 165"
        role="img"
        aria-label="Открытый для записи TFT заряжает эквивалентную ёмкость. Справа экспоненциальная кривая нормированной зарядки."
      >
        <g fill="none" stroke="#7ee1cc" strokeWidth="2">
          <path d="M18 42H107V68M91 68H123" />
          <path d="M18 79H84M84 79H130M130 79H183V97M164 97H202M164 105H202M183 105V129H18" />
          <path d="M84 73v12m46 -12v12" />
          <circle cx="18" cy="42" r="3" />
          <circle cx="18" cy="79" r="3" />
          <circle cx="18" cy="129" r="3" />
        </g>
        <g fill="#c6d6e8" fontSize="13">
          <text x="18" y="33">
            Строка
          </text>
          <text x="18" y="70">
            Столбец
          </text>
          <text x="94" y="99">
            TFT
          </text>
          <text x="207" y="105">
            Cэфф
          </text>
          <text x="18" y="150">
            Общий электрод
          </text>
          <text x="278" y="18">
            Доля перехода
          </text>
          <text x="263" y="128">
            0
          </text>
          <text x="263" y="35">
            1
          </text>
          {[1, 2, 3, 4, 5].map((i) => (
            <text key={i} x={274 + i * 44} y="142">
              {i}
            </text>
          ))}
          <text x="371" y="160">
            t / RC
          </text>
        </g>
        <path d="M278 31H498M278 123H498M278 31V123" fill="none" stroke="#637994" />
        <polyline points={curve} stroke="#5de1c4" fill="none" strokeWidth="2.5" />
        <path
          d={'M278 ' + y + 'H' + x + 'V123'}
          stroke="#ffbb74"
          strokeDasharray="4 3"
          fill="none"
        />
        <circle cx={x} cy={y} r={4} fill="#ffbb74" />
      </svg>
      <label className="dg-row dg-slider">
        <span>{fmt(time, 2)} RC</span>
        <input
          type="range"
          min="0"
          max="5"
          step="0.05"
          aria-label="Время в единицах RC"
          value={time}
          onChange={(e) => setTime(e.target.valueAsNumber)}
        />
        <output data-testid="rc-fraction">{fmt(100 * fraction, 2)} %</output>
      </label>
      <div className="dg-detail">
        <code>1 − exp(−t / RC)</code> · доля пути от начального напряжения к заданному столбцом.
        После отключения TFT ёмкость удерживает заряд с возможными утечками.
      </div>
      <p>
        Отдельный учебный опыт при постоянных R и C. Ползунок меняет длительность проводимости ключа
        в единицах RC. Оптическая τ относится к другому процессу. Из кода RGB нельзя определить
        вольты, ёмкость и время зарядки этой панели.
      </p>
      <a target="_blank" rel="noreferrer" href="https://circuits.mit.edu/F25/psets/04/rc_tutorial">
        P11 · RC-цепь
      </a>
    </>
  )
}

function Optics({ s, lab }: Props) {
  const [rc, setRC] = useState(false)
  const ch = s.focus.ref.channel
  return (
    <>
      <div className="dg-row">
        <button aria-pressed={!rc} onClick={() => setRC(false)}>
          <Layers size={15} />
          Сечение ЖК
        </button>
        <button aria-pressed={rc} onClick={() => setRC(true)}>
          <CircuitBoard size={15} />
          TFT и RC
        </button>
        <small>Учебная схема</small>
      </div>
      <div className="dg-meter">
        <span>
          Модель · {'RGB'[ch]} = {s.state.held[ch]}
        </span>
        <code>
          {' '}
          B {fmt(s.state.backlight)} × {fmt(s.state.level[ch])} ≈ {fmt(s.state.outputLinear[ch])}
        </code>
        <span>отн. ед.</span>
      </div>
      {rc ? <Charge /> : <Section s={s} lab={lab} />}
      {' · '}
      <a
        target="_blank"
        rel="noreferrer"
        href="https://www.ti.com/lit/wp/ssay003/ssay003.pdf#page=5"
      >
        P01 · схема ячейки
      </a>
    </>
  )
}

export function Diagrams({ s, lab }: Props) {
  return (
    <section className="diagrams">
      {s.focus.view === 'optics' ? <Optics s={s} lab={lab} /> : <Circuit s={s} lab={lab} />}
    </section>
  )
}
