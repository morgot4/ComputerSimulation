import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef, useState, Component, type ReactNode } from 'react'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Raycaster, Vector2, Vector3, PerspectiveCamera } from 'three'
import { Box, Layers, RotateCcw, Expand } from 'lucide-react'
import { MonitorModel, type ScreenMode } from './Monitor'
import { Furniture } from './Furniture'
import type { Props } from './Raster'
import './scene.css'

type CameraMode = 'desk' | 'monitor' | 'open'
export type CameraMemory = { mode: CameraMode; position?: [number, number, number] }
type SceneProps = Props & { memory: CameraMemory } & {
  mode: CameraMode
  display: ScreenMode
  reset: number
  onLost: (lost: boolean) => void
}
function World({ s, lab, mode, reset, onLost, memory, display }: SceneProps) {
  const { camera, gl, scene, size, invalidate } = useThree()
  const ref = useRef(s.focus.ref)
  ref.current = s.focus.ref
  const screen = gl.domElement
  const open = mode === 'open'
  useLayoutEffect(() => invalidate(), [s.revision, invalidate])
  useLayoutEffect(() => {
    const orbit = new OrbitControls(camera, screen)
    orbit.enabled = display === 'instrument'
    orbit.enablePan = false
    orbit.minDistance = 3
    orbit.maxDistance = 25
    orbit.minPolarAngle = 0.25
    orbit.maxPolarAngle = 2.6
    orbit.target.set(mode === 'desk' ? 0.18 : 0, mode === 'desk' ? -1 : -0.47, open ? -0.15 : 0)
    const cam = camera as PerspectiveCamera
    cam.fov = 34
    cam.updateProjectionMatrix()
    const aspect = size.width / size.height
    const location = mode === 'desk' ? [3.5, 2.4, 10.6] : open ? [9.6, 4.1, 7.4] : [0, 0.05, 9.3]
    camera.position
      .set(location[0]!, location[1]!, location[2]!)
      .multiplyScalar(Math.max(mode === 'desk' ? 1.04 : 1, (mode === 'desk' ? 1.65 : 1.28) / aspect))
    if (memory.mode === mode && memory.position) camera.position.fromArray(memory.position)
    orbit.update()
    const redraw = () => {
      memory.mode = mode
      memory.position = camera.position.toArray()
      invalidate()
    }
    redraw()
    orbit.addEventListener('change', redraw)
    invalidate()
    return () => {
      orbit.removeEventListener('change', redraw)
      orbit.dispose()
    }
  }, [mode, gl, camera, screen, size.width, size.height, invalidate, reset, memory, display])
  useEffect(() => {
    const down = new Vector2()
    const start = (e: PointerEvent) => down.set(e.clientX, e.clientY)
    function pick(e: PointerEvent) {
      if (
        display !== 'instrument' ||
        e.button !== 0 ||
        down.distanceTo(new Vector2(e.clientX, e.clientY)) > 3
      )
        return
      const r = screen.getBoundingClientRect()
      camera.updateMatrixWorld()
      const ray = new Raycaster()
      ray.setFromCamera(
        new Vector2((2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height),
        camera,
      )
      for (const hit of ray.intersectObjects(scene.children)) {
        let parent = hit.object
        while (parent.parent && !parent.userData.node) parent = parent.parent
        const node = parent.userData.node
        if (!node) continue
        if (hit.object.name === 'addressable' && hit.uv) {
          const x = Math.min(s.mode.width - 1, Math.floor(hit.uv.x * s.mode.width))
          const y = Math.min(s.mode.height - 1, Math.floor((1 - hit.uv.y) * s.mode.height))
          lab.select({ node, ref: { ...ref.current, x, y } })
        } else if (node === 'desk.display.panel' && hit.object.name !== 'addressable' && !open) continue
        else lab.select({ node })
        return
      }
    }
    function lost(e: Event) {
      e.preventDefault()
      const host = screen.closest<HTMLElement>('.lab')
      if (host) {
        delete host.dataset.applied
        host.dataset.pending = 'true'
      }
      delete screen.dataset.revision
      onLost(true)
    }
    function restored() {
      onLost(false)
      invalidate()
    }
    screen.addEventListener('pointerdown', start)
    screen.addEventListener('pointerup', pick)
    screen.addEventListener('webglcontextlost', lost)
    screen.addEventListener('webglcontextrestored', restored)
    return () => {
      screen.removeEventListener('pointerdown', start)
      screen.removeEventListener('pointerup', pick)
      screen.removeEventListener('webglcontextlost', lost)
      screen.removeEventListener('webglcontextrestored', restored)
    }
  }, [camera, gl, scene, screen, lab, open, s.mode, onLost, invalidate, display])
  useFrame(({ camera, gl, scene }) => {
    const mesh = scene.getObjectByName('addressable')
    if (!mesh) return
    camera.updateMatrixWorld()
    const v = new Vector3((5.9674 * 0.5) / s.mode.width, (-3.3566 * 0.5) / s.mode.height, 0)
    mesh.localToWorld(v).project(camera)
    if (gl.getContext().isContextLost()) return
    gl.render(scene, camera)
    screen.dataset.center = [(v.x + 1) / 2, (1 - v.y) / 2].join(',')
    const host = screen.closest<HTMLElement>('.lab')
    const revision = String(s.revision)
    screen.dataset.revision = revision
    if (host?.dataset.revision === revision) {
      host.dataset.applied = revision
      delete host.dataset.pending
    }
  }, 1)
  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[4, 7, 5]} intensity={2.2} color="#ffefdf" />
      <directionalLight position={[-5, 1.8, 2]} intensity={1.45} color="#95c7ff" />
      <directionalLight position={[2, 4, -3]} intensity={2.1} color="#8fdcfd" />
      {mode === 'desk' && <Furniture />}
      <MonitorModel s={s} open={open} display={display} />
    </>
  )
}
function NoScene({ lab }: Pick<Props, 'lab'>) {
  const el = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const host = el.current?.closest<HTMLElement>('.lab')
    if (host) {
      delete host.dataset.pending
      host.dataset.applied = host.dataset.revision
    }
  })
  return (
    <div className="magnify" ref={el}>
      <p>Для сцены нужен WebGL 2. Состояние опыта сохранено.</p>
      <button onClick={() => lab.select({ view: 'map' })}>Открыть карту 2D</button>
    </div>
  )
}
class SafeCanvas extends Component<{ fallback: ReactNode; children: ReactNode }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  render() {
    return this.state.error ? this.props.fallback : this.props.children
  }
}
export default function Scene({
  s,
  lab,
  memory,
  display = 'instrument',
  fallback = <NoScene lab={lab} />,
}: Props & { memory: CameraMemory; display?: ScreenMode; fallback?: ReactNode }) {
  const [mode, setMode] = useState<CameraMode>(memory.mode)
  const [reset, setReset] = useState(0)
  const [lost, onLost] = useState(false)
  const [capable] = useState(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  })
  if (!capable || (display !== 'instrument' && lost)) return fallback
  return (
    <div className="scene" data-testid="scene">
      <SafeCanvas fallback={fallback}>
        <Canvas flat frameloop="demand" dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }}>
          <World
            s={s}
            lab={lab}
            mode={mode}
            reset={reset}
            onLost={onLost}
            memory={memory}
            display={display}
          />
        </Canvas>
      </SafeCanvas>
      {lost && (
        <div role="alert" className="lost">
          Контекст WebGL потерян. Ожидается восстановление.
        </div>
      )}
      {display === 'instrument' && (
        <>
          <div className="tools">
            <button onClick={() => setMode('desk')} aria-pressed={mode === 'desk'}>
              <Box size={14} />
              Стол
            </button>
            <button onClick={() => setMode('monitor')} aria-pressed={mode === 'monitor'}>
              <Expand size={14} />
              Монитор
            </button>
            <button className="explode" onClick={() => setMode(mode === 'open' ? 'monitor' : 'open')}>
              <Layers size={14} />
              {mode === 'open' ? 'Собрать' : 'Разобрать'}
            </button>
            <button
              title="Сброс камеры"
              aria-label="Сброс камеры"
              onClick={() => {
                delete memory.position
                setReset((n) => n + 1)
              }}
            >
              <RotateCcw size={14} />
            </button>
          </div>
          <div className="note">
            {s.parts.parts.find((v) => v.id === s.focus.node)?.name} ·{' '}
            {mode === 'open' ? 'условное расположение · N03' : 'учебная геометрия · N01, N03'}
          </div>
          <div className="physical">596,74 × 335,66 мм · активная область</div>
        </>
      )}
    </div>
  )
}
