import { check, key } from '../domain'
import { fixed, type Assembly, type Mode, type Axis } from '../domain/data'
function mode(assembly: Assembly, id: string, h: Axis, v: Axis, sync: Mode['sync'], clock: bigint): Mode {
  const sum = (a: Axis) => BigInt(a.reduce((n, k) => n + k))
  return fixed({
    assembly,
    id,
    h,
    v,
    sync,
    clock,
    width: h[0],
    height: v[0],
    line: sum(h),
    period: sum(h) * sum(v),
    horizon: 10n * clock,
    progressive: true,
    encoding: 'RGB8-full-sRGB',
  })
}
export const modes = fixed({
  bench: mode('bench', 'raster-800x480-60-v1', [800, 40, 48, 40], [480, 13, 3, 29], '-/-', 29232000n),
  desk: mode('desk', 'qhd-120-v1', [2560, 48, 32, 110], [1440, 26, 8, 6], '+/-', 488400000n),
})
export function validateMode(a: Assembly, m: Mode) {
  check(a === 'desk' || a === 'bench', 'unsupportedMode')
  if (a === 'bench')
    check(
      m.clock >= 25000000n && m.clock <= 165000000n && m.h[1] + m.h[2] + m.h[3] >= 128,
      'unsupportedMode',
      'H04',
    )
  const target = modes[a]
  for (const field of Object.keys(target) as (keyof Mode)[]) {
    const value = m[field],
      expected = target[field]
    check(
      Array.isArray(expected)
        ? Array.isArray(value) && value.length === 4 && expected.every((n, i) => n === value[i])
        : value === expected,
      'unsupportedMode',
      field,
    )
  }
  return target
}

type Port = { name: string; dir: 'in' | 'out'; format: string }
export type Part = {
  id: string
  name: string
  role: string
  source: string
  parent?: string
  ports: Port[]
}
type Route = { from: string; to: string }
export function validateGraph(nodes: Part[], routes: Route[]) {
  const byId = new Map(nodes.map((n) => [key('node', n.id) as string, n]))
  check(nodes.length === byId.size, 'duplicateId')
  const ports = new Map<string, Port>()
  for (const n of nodes) {
    check(n.source && n.role, 'missingSource', n.id)
    const seen = new Set<string>()
    let cur: Part | undefined = n
    while (cur?.parent) {
      check(!seen.has(cur.id), 'cycle', cur.id)
      seen.add(cur.id)
      cur = byId.get(cur.parent)
      check(cur, 'missingNode')
    }
    for (const p of n.ports) {
      const id = n.id + ':' + p.name
      check(!ports.has(id), 'duplicateId', id)
      ports.set(id, p)
    }
  }
  for (const { from, to } of routes) {
    const src = ports.get(from),
      dst = ports.get(to)
    check(
      src && dst && src.dir === 'out' && dst.dir === 'in' && src.format === dst.format,
      'invalidPort',
      to,
    )
    ports.delete(to)
  }
  for (const [id, p] of ports) check(p.dir !== 'in', 'missingSource', id)
}
export function catalog(a: Assembly) {
  const parts: Part[] = [],
    routes: Route[] = []
  function part(id: string, name: string, role: string, source: string, parent?: string) {
    const node: Part = {
      id: a + '.' + id,
      name,
      role,
      source,
      parent: parent && a + '.' + parent,
      ports: [],
    }
    parts.push(node)
    return node
  }
  const q = a === 'desk'
  const source = part('source', 'Источник', 'Создаёт версии RGB8 из рецепта.', 'Модель')
  const out = part(
    'output',
    'Видеовыход',
    'Выбирает последний готовый кадр в начале развёртки.',
    'Модель',
  )
  const link = part('link', 'Канал', 'Передаёт отсчёты активной строки без искажений.', 'Модель')
  part(
    'display',
    q ? 'Dell U2724D' : 'Adafruit 2232',
    'Принимает видеосигнал, управляет панелью и подсветкой.',
    q ? 'N01' : 'H01',
  )
  const add = (id: string, name: string, role: string, parent = 'display') =>
    part('display.' + id, name, role, q ? 'N03' : 'H06', parent)
  add('pcb', q ? 'Шасси' : 'Плата', 'Удерживает компоненты корпуса.')
  const rx = q
    ? add('interface', 'Плата I/F', 'Вход HDMI. Обработка и задержка неизвестны.')
    : add('rx', 'TFP401 · U1', 'Восстанавливает параллельные данные RGB.', 'display.pcb')
  const panel = add(
    'panel',
    'Модуль панели',
    'Удерживает цели строк. Отклик ЖК рассчитан по учебной модели.',
  )
  add('light', 'Подсветка', 'Источник света. В опыте B задаёт общий множитель.', 'display.panel')
  if (q) {
    add('power', 'Плата питания SPS', 'Питает электронику и подсветку.')
    add('stand', 'Стойка', 'Опора монитора.')
    add('cover', 'Крышка', 'Закрывает внутренние узлы.')
    add('usb', 'Боковая плата USB', 'Подключение периферии.')
    add('control', 'Управление', 'Управление меню монитора.')
    add('sensor', 'Датчик освещения', 'Автоматическая регулировка в опыте выключена.')
    add(
      'ffc',
      'Шлейф FFC',
      'Связь I/F с модулем. EDP и LVDS в N03 противоречат друг другу. Протокол неизвестен.',
    )
  } else add('edid', 'EDID', 'Сведения о режиме. Обмен DDC здесь не исполняется.', 'display.pcb')
  function route(src: Part, dst: Part, format: string) {
    src.ports.push({ name: 'out', dir: 'out', format })
    dst.ports.push({ name: 'in', dir: 'in', format })
    routes.push({ from: src.id + ':out', to: dst.id + ':in' })
  }
  route(source, out, 'RGB8-v1')
  route(out, link, 'raster-v1')
  route(link, rx, 'video-v1')
  route(rx, panel, q ? 'identity-row-v1' : 'rgb-row-v1')
  validateGraph(parts, routes)
  return fixed({ parts, routes })
}
