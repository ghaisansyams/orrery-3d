import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { PLANETS, planetState, orbitPath, centuriesSinceJ2000 } from '../lib/orbits'
import { gearGeometry } from '../lib/gearGeometry'
import {
  scaleFor,
  orbitRadius,
  armHeight,
  gearRadius,
  gearTeeth,
  SUN_RADIUS,
  PLANET_PLANE,
  BASE_RADIUS,
} from '../lib/scale'
import { clock, advance } from '../lib/clock'
import { useStore } from '../store'

const BRASS = { color: '#b98d4e', metalness: 0.95, roughness: 0.3 }
const GEAR_BRASS = { color: '#a87e42', metalness: 0.92, roughness: 0.38 }

/**
 * Ecliptic (x, y, z) in AU → scene coords, with y up.
 * The orbit maths works in a z-up ecliptic frame; the scene is y-up, so the
 * ecliptic z (inclination) becomes scene height.
 */
function toScene(s, k, out) {
  return out.set(s.x * k, PLANET_PLANE + s.z * k, -s.y * k)
}

function Sun() {
  const light = useRef()
  return (
    <group position={[0, PLANET_PLANE, 0]}>
      <mesh>
        <sphereGeometry args={[SUN_RADIUS, 48, 48]} />
        <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
      </mesh>
      <mesh scale={1.35}>
        <sphereGeometry args={[SUN_RADIUS, 32, 32]} />
        <meshBasicMaterial color="#ff9e3d" transparent opacity={0.14} side={THREE.BackSide} />
      </mesh>
      <pointLight ref={light} color="#ffd2a0" intensity={170} distance={54} decay={2} />
    </group>
  )
}

function Ring({ planet, k }) {
  const points = useMemo(() => {
    // Elements drift slowly; tracing the path at the epoch is plenty for a ring.
    const path = orbitPath(planet, 0, 240)
    return path.map((p) => new THREE.Vector3(p.x * k, PLANET_PLANE + p.z * k, -p.y * k))
  }, [planet, k])

  return <Line points={points} color={planet.color} lineWidth={1} transparent opacity={0.32} />
}

/** Engraved rings and degree ticks on the base plate. */
function BasePlate() {
  const ticks = useMemo(() => {
    const g = []
    for (let d = 0; d < 360; d += 5) {
      const major = d % 30 === 0
      const a = (d * Math.PI) / 180
      const r1 = BASE_RADIUS - (major ? 0.75 : 0.4)
      const r2 = BASE_RADIUS - 0.12
      g.push([
        new THREE.Vector3(Math.cos(a) * r1, 0.06, -Math.sin(a) * r1),
        new THREE.Vector3(Math.cos(a) * r2, 0.06, -Math.sin(a) * r2),
      ])
    }
    return g
  }, [])

  return (
    <group>
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <cylinderGeometry args={[BASE_RADIUS, BASE_RADIUS, 0.3, 128]} />
        <meshStandardMaterial color="#1d1a15" metalness={0.6} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <torusGeometry args={[BASE_RADIUS - 0.45, 0.09, 12, 160]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      {ticks.map((p, n) => (
        <Line key={n} points={p} color="#c9a55f" lineWidth={1} transparent opacity={0.5} />
      ))}
    </group>
  )
}

function Planet({ planet, groupRef }) {
  const selected = useStore((s) => s.selected)
  const select = useStore((s) => s.select)
  const isSel = selected === planet.id

  return (
    <group ref={groupRef}>
      <mesh
        castShadow
        onPointerDown={(e) => {
          e.stopPropagation()
          select(planet.id)
        }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = 'auto')}
      >
        <sphereGeometry args={[planet.radius, 32, 32]} />
        <meshStandardMaterial
          color={planet.color}
          roughness={0.72}
          metalness={0.05}
          emissive={planet.color}
          emissiveIntensity={isSel ? 0.5 : 0}
        />
      </mesh>

      {planet.ring && (
        <mesh rotation={[Math.PI / 2 - 0.47, 0, 0.2]}>
          <ringGeometry args={[planet.radius * 1.4, planet.radius * 2.2, 64]} />
          <meshStandardMaterial
            color="#c9b283"
            side={THREE.DoubleSide}
            transparent
            opacity={0.75}
            roughness={0.8}
          />
        </mesh>
      )}

      {isSel && (
        <mesh>
          <sphereGeometry args={[planet.radius * 1.6, 24, 24]} />
          <meshBasicMaterial color={planet.color} transparent opacity={0.16} side={THREE.BackSide} />
        </mesh>
      )}
    </group>
  )
}

export default function Orrery() {
  const showOrbits = useStore((s) => s.showOrbits)
  const showGears = useStore((s) => s.showGears)

  const rig = useMemo(
    () =>
      PLANETS.map((p, i) => ({
        planet: p,
        index: i,
        k: scaleFor(p.a[0]),
        R: orbitRadius(p.a[0]),
        h: armHeight(i),
      })),
    [],
  )

  const planetRefs = useRef([])
  const armRefs = useRef([])
  const postRefs = useRef([])
  const gearRefs = useRef([])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, dt) => {
    advance(Math.min(dt, 0.1))
    const T = centuriesSinceJ2000(new Date(clock.ms))

    for (let i = 0; i < rig.length; i++) {
      const { planet, k, h } = rig[i]
      const s = planetState(planet, T)
      toScene(s, k, tmp)

      const pl = planetRefs.current[i]
      if (pl) pl.position.copy(tmp)

      // Scene-plane angle and reach of the arm for this planet.
      const ang = Math.atan2(-tmp.z, tmp.x)
      const reach = Math.hypot(tmp.x, tmp.z)

      const arm = armRefs.current[i]
      if (arm) {
        arm.rotation.y = ang
        arm.scale.x = reach
      }

      const post = postRefs.current[i]
      if (post) {
        // Posts telescope: the arm height is fixed but the planet rides the
        // inclination, so the run between them changes over the orbit.
        const len = Math.max(0.05, tmp.y - h)
        post.position.set(tmp.x, h + len / 2, tmp.z)
        post.scale.y = len
      }

      const gear = gearRefs.current[i]
      if (gear) gear.rotation.y = ang
    }
  })

  return (
    <group>
      <BasePlate />
      <Sun />

      {/* Central column carrying the sun above the gear stack. */}
      <mesh position={[0, PLANET_PLANE / 2, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, PLANET_PLANE, 24]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>

      {rig.map(({ planet, index, k, h }) => (
        <group key={planet.id}>
          {showOrbits && <Ring planet={planet} k={k} />}

          {showGears && (
            <mesh
              ref={(el) => (gearRefs.current[index] = el)}
              geometry={gearGeometry(gearRadius(index), gearTeeth(index), 0.16)}
              position={[0, h, 0]}
              castShadow
            >
              <meshStandardMaterial {...GEAR_BRASS} />
            </mesh>
          )}

          {/* Unit-length arm along +x, scaled to the planet's reach each frame. */}
          <group ref={(el) => (armRefs.current[index] = el)} position={[0, h, 0]}>
            <mesh position={[0.5, 0, 0]} castShadow>
              <boxGeometry args={[1, 0.07, 0.13]} />
              <meshStandardMaterial {...BRASS} />
            </mesh>
          </group>

          <mesh ref={(el) => (postRefs.current[index] = el)} castShadow>
            <cylinderGeometry args={[0.035, 0.035, 1, 12]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>

          <Planet planet={planet} groupRef={(el) => (planetRefs.current[index] = el)} />
        </group>
      ))}
    </group>
  )
}
