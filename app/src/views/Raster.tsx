import { useLayoutEffect, useRef } from 'react'
import { Crosshair } from 'lucide-react'
import type { Lab, Snapshot } from '../session'
import type { RGB } from '../domain/data'
export type Props = { s: Snapshot; lab: Lab }
export const color = (rgb: RGB) => 'rgb(' + rgb.join(',') + ')'
export function useRaster(s: Snapshot) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = canvas.current
    if (!c) return
    const ctx = c.getContext('2d', { alpha: false })!
    const { width: w, height: h } = s.mode
    const data = new Uint8Array(3 * w * h)
    s.copyScreen(data)
    const img = ctx.createImageData(w, h)
    for (let i = 0, j = 0; i < data.length; ) {
      img.data[j++] = data[i++]!
      img.data[j++] = data[i++]!
      img.data[j++] = data[i++]!
      img.data[j++] = 255
    }
    ctx.putImageData(img, 0, 0)
  }, [s.copyScreen])
  return canvas
}
export function Raster({ lab, s }: Props) {
  const {
    mode: m,
    focus: { ref, view },
  } = s
  const canvas = useRaster(s)
  const select = (x: number, y: number) => lab.select({ ref: { ...ref, x, y }, node: ref.panel })
  const left = ((ref.x + 0.5) * 100) / m.width + '%',
    top = ((ref.y + 0.5) * 100) / m.height + '%'
  if (view === 'grid') {
    const xs = new Set(s.region.map((v) => v.x)).size
    return (
      <div className="magnify">
        <div className="pixelgrid" style={{ gridTemplateColumns: 'repeat(' + xs + ',1fr)' }}>
          {s.region.map(({ x, y, rgb }) => (
            <button
              key={x + ',' + y}
              className={x === ref.x && y === ref.y ? 'chosen' : ''}
              style={{ background: color(rgb) }}
              onClick={() => select(x, y)}
              title={x + ', ' + y + ' · ' + rgb.join(', ')}
            >
              {x}
              <br />
              {y}
            </button>
          ))}
        </div>
        <p>Окно до 9 × 9 · записанные коды</p>
      </div>
    )
  }
  if (view === 'cell')
    return (
      <div className="magnify">
        <div className="glass">
          {(['R', 'G', 'B'] as const).map((name, i) => (
            <button
              key={name}
              onClick={() => lab.select({ ref: { ...ref, channel: i as 0 | 1 | 2 } })}
              className={ref.channel === i ? 'chosen' : ''}
            >
              <span
                style={{
                  backgroundColor: 'rgb(' + s.state.preview.map((n, j) => (i === j ? n : 0)) + ')',
                }}
              ></span>
              <strong>{name}</strong>
              {s.state.held[i]} → {s.state.outputLinear[i]!.toFixed(4)}
            </button>
          ))}
        </div>
        <p>Код → относительный свет · расположение фильтров условно</p>
        <button onClick={() => lab.select({ view: 'optics' })}>Исследовать TFT и оптику</button>
      </div>
    )
  return (
    <div className="mapArea">
      <small className="mapTitle">Записанные коды панели · RGB8</small>
      <div
        className="raster"
        style={{
          aspectRatio: m.width + '/' + m.height,
          width: 'min(100%, ' + (100 * m.width) / m.height + 'cqh)',
        }}
      >
        <canvas
          data-testid="map"
          ref={canvas}
          width={m.width}
          height={m.height}
          tabIndex={0}
          role="application"
          aria-label="Записанные коды панели"
          onKeyDown={(e) => {
            const { x, y } = ref
            if (e.key.startsWith('Arrow')) {
              e.preventDefault()
              select(
                Math.max(
                  0,
                  Math.min(
                    m.width - 1,
                    x + Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
                  ),
                ),
                Math.max(
                  0,
                  Math.min(m.height - 1, y + Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')),
                ),
              )
            }
            if (e.key === 'Enter') lab.select({ view: 'grid' })
          }}
          onPointerUp={(e) => {
            if (e.button !== 0) return
            const r = e.currentTarget.getBoundingClientRect()
            select(
              Math.floor(((e.clientX - r.left) * m.width) / r.width),
              Math.floor(((e.clientY - r.top) * m.height) / r.height),
            )
          }}
        />
        <div className="cross" style={{ left, top }}>
          <Crosshair size={24} />
        </div>
        <div
          className="address"
          style={{
            left,
            top,
            transform:
              'translate(' +
              (ref.x > m.width / 2 ? 'calc(-100% - 12px)' : '12px') +
              ',' +
              (ref.y > m.height / 2 ? 'calc(-100% - 12px)' : '12px') +
              ')',
          }}
        >
          {ref.x}, {ref.y}
        </div>
        {s.signal.signal.de && (
          <div className="scanline" style={{ top: ((s.signal.signal.y + 0.5) * 100) / m.height + '%' }} />
        )}
      </div>
    </div>
  )
}
