import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Snapshot } from '../session'
type Vec = [number, number, number]
type Block = { size: Vec; at: Vec; color: string; r?: number; metal?: number }
const W = 5.9674,
  H = 3.3566
function Brick({ size, at, color, r = 0, metal = 0.16 }: Block) {
  const [x, y, z] = size
  const geo = useMemo(
    () => (r ? new RoundedBoxGeometry(x, y, z, 2, r) : new T.BoxGeometry(x, y, z)),
    [x, y, z, r],
  )
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <mesh position={at} geometry={geo}>
      <meshStandardMaterial color={color} metalness={metal} roughness={0.5} />
    </mesh>
  )
}
export type ScreenMode = 'instrument' | 'point' | 'light' | 'rows'
function Screen({ s, display }: { s: Snapshot; display: ScreenMode }) {
  const { width: w, height: h } = s.mode
  const texture = useMemo(() => {
    const rgb = new Uint8Array(w * h * 3)
    s.copyScreen(rgb)
    const rgba = new Uint8Array(w * h * 4)
    for (let i = 0, j = 0; i < rgb.length; ) {
      rgba[j++] = rgb[i++]!
      rgba[j++] = rgb[i++]!
      rgba[j++] = rgb[i++]!
      rgba[j++] = 255
    }
    const tex = new T.DataTexture(rgba, w, h, T.RGBAFormat)
    tex.flipY = true
    tex.colorSpace = T.SRGBColorSpace
    tex.generateMipmaps = false
    tex.minFilter = tex.magFilter = T.NearestFilter
    tex.needsUpdate = true
    return tex
  }, [s.copyScreen, w, h])
  useEffect(() => () => texture.dispose(), [texture])
  const p = s.focus.ref
  const x = W * ((p.x + 0.5) / w - 0.5),
    y = H * (0.5 - (p.y + 0.5) / h)
  return (
    <>
      <mesh name="addressable" position-z={0.012}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial
          map={texture}
          color={display === 'light' && !s.state.backlight ? '#000000' : '#ffffff'}
          toneMapped={false}
        />
      </mesh>
      {display === 'point' && (
        <group position={[x, y, 0.023]}>
          <mesh>
            <ringGeometry args={[0.19, 0.28, 64]} />
            <meshBasicMaterial color="#13253d" />
          </mesh>
          <mesh position-z={0.003}>
            <ringGeometry args={[0.2, 0.26, 64]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position-z={0.003}>
            <circleGeometry args={[0.075, 24]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      )}
      <group visible={display === 'instrument'} position={[x, y, 0.019]}>
        <mesh>
          <ringGeometry args={[0.067, 0.084, 32]} />
          <meshBasicMaterial color="#5de1c4" />
        </mesh>
        {[0, 1].map((i) => (
          <mesh key={i} rotation-z={(i * Math.PI) / 2}>
            <planeGeometry args={[0.25, 0.009]} />
            <meshBasicMaterial color="#91f3d9" />
          </mesh>
        ))}
      </group>
      <mesh
        position-y={H * (0.5 - (s.signal.signal.y + 0.5) / h)}
        position-z={0.016}
        visible={display === 'instrument' && s.signal.signal.de}
      >
        <planeGeometry args={[W, 0.008]} />
        <meshBasicMaterial color="#46d8be" transparent opacity={0.6} />
      </mesh>
    </>
  )
}
function Board({ power = false }: { power?: boolean }) {
  const w = power ? 1.45 : 1.75,
    h = 1.44
  return (
    <>
      <Brick size={[w, h, 0.035]} at={[0, 0, 0]} color={power ? '#86623a' : '#12594d'} />
      {[-1, 1].flatMap((a) =>
        [-1, 1].map((b) => (
          <mesh key={a + ':' + b} position={[a * (w / 2 - 0.07), b * (h / 2 - 0.07), 0.022]}>
            <ringGeometry args={[0.025, 0.045, 12]} />
            <meshStandardMaterial color="#d3ae6e" />
          </mesh>
        )),
      )}
      {Array.from({ length: 7 }, (_, i) => (
        <Brick key={i} size={[0.012, 0.65, 0.008]} at={[0.15 + i * 0.045, 0.18, 0.021]} color="#bd9b5b" />
      ))}
      {power ? (
        <>
          {[-0.4, -0.14, 0.12, 0.38].map((x) => (
            <mesh key={x} position={[x, 0.35, 0.13]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.11, 0.11, 0.21, 16]} />
              <meshStandardMaterial color="#4d5966" />
            </mesh>
          ))}
          <Brick size={[0.6, 0.47, 0.21]} at={[-0.24, -0.26, 0.12]} color="#d6b457" />
          <Brick size={[0.24, 0.5, 0.18]} at={[0.38, -0.24, 0.12]} color="#afb6b9" />
        </>
      ) : (
        <>
          <Brick size={[0.58, 0.53, 0.06]} at={[-0.19, 0.13, 0.06]} color="#191f28" />
          {[-0.54, -0.22, 0.1, 0.42].map((x) => (
            <Brick key={x} size={[0.25, 0.29, 0.15]} at={[x, -0.59, 0.08]} color="#b4c6cf" />
          ))}
          {[-0.45, -0.18, 0.09, 0.36].map((y) => (
            <Brick key={y} size={[0.23, 0.115, 0.04]} at={[0.55, y, 0.04]} color="#192126" />
          ))}
        </>
      )}
    </>
  )
}
export function MonitorModel({ s, open, display }: { s: Snapshot; open: boolean; display: ScreenMode }) {
  const selected = s.focus.node
  const invalidate = useThree((x) => x.invalidate)
  const root = useRef<T.Group>(null)
  const amount = useRef(open ? 1 : 0)
  useFrame((state, dt) => {
    const goal = open ? 1 : 0
    const a = (amount.current = T.MathUtils.damp(amount.current, goal, 9, Math.min(dt, 0.1)))
    if (Math.abs(goal - a) < 0.002) amount.current = goal
    else invalidate()
    const matrices: number[] = []
    for (const g of root.current!.children) {
      const offset = g.userData.distance as Vec
      g.position.set(...offset).multiplyScalar(amount.current)
      g.updateMatrix()
      matrices.push(...g.matrix.elements)
    }
    const el = state.gl.domElement
    if (amount.current === goal) {
      el.dataset.assembly = open ? 'open' : 'closed'
      el.dataset.positions = matrices.join(',')
    } else el.dataset.assembly = 'moving'
  })
  function part(id: string, distance: Vec, at: Vec, size: Vec, children: ReactNode) {
    const node = 'desk.display' + (id ? '.' + id : '')
    return (
      <group key={node} userData={{ node, distance }} name={node}>
        <group position={at}>
          {children}
          {selected === node && open && (
            <mesh scale={1.04}>
              <boxGeometry args={size} />
              <meshBasicMaterial
                color="#5de1c4"
                wireframe
                transparent
                opacity={0.45}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      </group>
    )
  }
  return (
    <group ref={root}>
      {part(
        'stand',
        [0, 0, -2.85],
        [0, -1.45, -0.5],
        [1.98, 2.58, 1.9],
        <>
          <Brick size={[2.1, 0.105, 1.78]} at={[0, -1.24, 0.21]} r={0.05} color="#a4b0ba" metal={0.5} />
          <Brick size={[1.97, 0.05, 1.69]} at={[0, -1.27, 0.21]} r={0.024} color="#333e48" />
          <Brick size={[0.54, 2.38, 0.29]} at={[0, 0, -0.12]} r={0.06} color="#a1afbb" metal={0.5} />
          <Brick size={[0.26, 0.38, 0.015]} at={[0, -0.66, 0.03]} r={0.007} color="#273343" />
          <Brick size={[1.08, 0.97, 0.4]} at={[0, 1.3, 0]} r={0.07} color="#737e87" />
        </>,
      )}
      {part(
        'cover',
        [0, 0, -2.2],
        [0, 0, -0.36],
        [5.98, 3.35, 0.17],
        <>
          <Brick at={[0, 0, 0]} size={[5.98, 3.35, 0.17]} r={0.08} color="#98a5af" />
          <Brick at={[0, 0, -0.095]} size={[3.82, 2, 0.07]} r={0.035} color="#77818a" />
          {Array.from({ length: 20 }, (_, i) => (
            <Brick
              key={i}
              size={[0.07, 0.2, 0.01]}
              at={[(i - 9.5) * 0.16, 0.83, -0.135]}
              color="#1e2732"
            />
          ))}
        </>,
      )}
      {part(
        'pcb',
        [0, 0, -1.4],
        [0, 0, -0.26],
        [5.84, 3.25, 0.05],
        <Brick at={[0, 0, 0]} size={[5.84, 3.25, 0.05]} color="#97a6b0" r={0.023} metal={0.58} />,
      )}
      {part('power', [3.98, 1.05, -0.65], [-1.12, -0.1, -0.29], [1.46, 1.46, 0.22], <Board power />)}
      {part('interface', [2.05, -0.68, -0.65], [1.04, -0.1, -0.22], [1.76, 1.46, 0.22], <Board />)}
      {part(
        'ffc',
        [1.42, 0.24, -0.43],
        [0.83, 0.91, -0.165],
        [0.56, 1.12, 0.04],
        <>
          <Brick size={[0.56, 1.12, 0.028]} at={[0, 0, 0]} color="#e0b364" />
          {[-0.49, 0.49].map((y) => (
            <Brick key={y} size={[0.58, 0.12, 0.045]} at={[0, y, 0]} color="#456aa0" />
          ))}
        </>,
      )}
      {part(
        'usb',
        [1.95, 0.07, -0.43],
        [2.65, -0.84, -0.19],
        [0.48, 1, 0.05],
        <>
          <Brick at={[0, 0, 0]} size={[0.48, 1, 0.05]} color="#1c7265" />
          {[-0.22, 0.22].map((y) => (
            <Brick key={y} size={[0.34, 0.26, 0.12]} at={[0.04, y, 0.08]} color="#b1bbc2" />
          ))}
        </>,
      )}
      {part(
        'light',
        [0, 0, 0.4],
        [0, 0, -0.08],
        [W, H, 0.04],
        <mesh>
          <boxGeometry args={[W, H, 0.04]} />
          <meshBasicMaterial color={new T.Color().setScalar(s.state.backlight * 0.82)} />
        </mesh>,
      )}
      {part(
        'panel',
        [0, 0, 1.29],
        [0, 0, 0],
        [W, H, 0.02],
        <>
          <Brick at={[0, 0, 0]} size={[W, H, 0.02]} color="#243540" />
          <Screen s={s} display={display} />
        </>,
      )}
      {part(
        '',
        [0, 0, 2.1],
        [0, 0, -0.02],
        [6.1, 3.52, 0.1],
        <>
          {[-1, 1].map((side) => (
            <Brick
              key={side}
              size={[0.066, 3.45, 0.14]}
              at={[side * (W / 2 + 0.033), 0, -0.01]}
              r={0.016}
              color="#343f4c"
            />
          ))}
          <Brick size={[6.095, 0.055, 0.14]} at={[0, H / 2 + 0.029, -0.01]} color="#354354" r={0.012} />
          <Brick size={[6.095, 0.12, 0.14]} at={[0, -H / 2 - 0.06, -0.01]} color="#303948" r={0.015} />
          <mesh position={[2.85, -1.732, 0.064]}>
            <planeGeometry args={[0.055, 0.019]} />
            <meshBasicMaterial color="#70f9ce" />
          </mesh>
        </>,
      )}
      {part(
        'control',
        [0.15, -0.45, 0.3],
        [2.37, -1.7, -0.12],
        [0.36, 0.1, 0.06],
        <Brick at={[0, 0, 0]} size={[0.36, 0.1, 0.06]} color="#627e82" />,
      )}
      {part(
        'sensor',
        [0, -0.38, 1.84],
        [0, -1.735, 0.055],
        [0.14, 0.055, 0.025],
        <Brick at={[0, 0, 0]} size={[0.14, 0.055, 0.025]} color="#131924" />,
      )}
    </group>
  )
}
