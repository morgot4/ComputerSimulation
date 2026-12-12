import { BookOpen, ChevronRight, X } from 'lucide-react'
import { useState } from 'react'
import type { Props } from './Raster'
import type { Pattern } from '../session'
export function Experiments({ s, lab }: Props) {
  const ms = Number((s.tau * 1000n) / s.mode.clock)
  return (
    <>
      <label className="pattern">
        Тестовое изображение
        <select
          aria-label="Изображение"
          value={s.pattern}
          onChange={(e) => lab.experiment(e.target.value as Pattern | 'pixel', ms)}
        >
          <option value="pixel">Один пиксель</option>
          <option value="gradient">Градиент</option>
          <option value="triangle">Треугольник</option>
          <option value="sequence">Чередование заливок</option>
        </select>
      </label>
      <label className="pattern">
        Отклик · учебная τ
        <select
          aria-label="Отклик"
          value={ms}
          onChange={(e) => lab.experiment(s.pattern, Number(e.target.value))}
        >
          {[2, 5, 12].map((v) => (
            <option key={v} value={v}>
              {v} мс
            </option>
          ))}
        </select>
      </label>
    </>
  )
}
const steps = [
  [
    'Входной кадр',
    'В источнике уже есть оранжевый пиксель (17, 2). В ячейке пока хранится чёрный. Выбран канал G.',
    'К слоту',
  ],
  ['Передача', 'Идёт передача кода 128. Строка ещё не завершена.', 'Зафиксировать строку'],
  ['Запись', 'Цель G равна 0,215861. В этот момент прежний уровень сохраняется.', 'Подождать 5 мс'],
  [
    'Отклик',
    'G достиг 0,136450. Задайте чёрный для этой точки. Команда вступит в силу на следующем такте.',
    'Задать чёрный',
  ],
  [
    'Изменение принято',
    'Следующая развёртка ещё раз выберет f0. Сравните номер кадра и номер развёртки.',
    'К повторной записи',
  ],
  ['Повтор', 'Запись строки обновилась. Смена цели пока не произошла.', 'К новой цели'],
  ['Спад', 'Теперь цель нулевая. Свет ещё заметен из-за предыстории ячейки.', 'Проследить путь'],
  [
    'Причины',
    'Сопоставьте последнюю запись, предыдущую цель и подсветку. Состояние опыта останется доступно.',
    'Завершить',
  ],
] as const
export function Lesson({ s, lab }: Props) {
  const [lesson, set] = useState<{ run: string; index: number; tick: bigint; commands: number }>()
  function remember(index: number) {
    const t = lab.snapshot()
    set({ run: t.run, index, tick: t.tick, commands: t.commands })
  }
  function begin() {
    lab.experiment('pixel', 5, s.mode.assembly === 'desk' ? 60 : 30)
    lab.select({ view: 'map' }, false)
    remember(0)
  }
  const active =
    lesson &&
    lesson.run === s.run &&
    lesson.tick === s.tick &&
    s.commands === lesson.commands &&
    s.focus.ref.x === 17 &&
    s.focus.ref.y === 2 &&
    s.focus.ref.channel === 1 &&
    s.focus.scope === 'model' &&
    !s.playing
  const i = active ? lesson.index : 0
  function next() {
    if (i === 0) lab.step('send')
    if (i === 1) lab.step('latch')
    if (i === 2) lab.step('response')
    if (i === 3) lab.input({ kind: 'SetPixel', at: { x: 17, y: 2 }, rgb: [0, 0, 0] })
    if (i === 4) lab.step('latch')
    if (i === 5) lab.step('latch')
    if (i === 6) lab.select({ view: 'trace', scope: 'model' })
    if (i === 7) set(undefined)
    else remember(i + 1)
  }
  const [title, text, label] = steps[i]!
  return (
    <>
      <button
        className="lessonButton"
        title="Пошаговый урок в новом прогоне"
        onClick={() => (active ? set(undefined) : begin())}
      >
        <BookOpen size={16} />
        {active ? 'Свободный режим' : 'Урок'}
      </button>
      {active && (
        <section className="lesson">
          <div className="row">
            <b>
              {i + 1} / 8 · {title}
            </b>
            <div className="grow" />
            <button aria-label="Закрыть урок" onClick={() => set(undefined)}>
              <X size={14} />
            </button>
          </div>
          <p>{text}</p>
          <button data-testid="next" onClick={next}>
            {label}
            <ChevronRight size={14} />
          </button>
        </section>
      )}
    </>
  )
}
