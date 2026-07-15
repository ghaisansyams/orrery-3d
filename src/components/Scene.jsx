import { Canvas, useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import {
  OrbitControls,
  Environment,
  Lightformer,
  ContactShadows,
  PerspectiveCamera,
  Stars,
} from '@react-three/drei'
import * as THREE from 'three'
import Orrery from './Orrery'
import { BASE_RADIUS } from '../lib/scale'

/**
 * The instrument is ~34 units across, so a narrow viewport has to pull much
 * further back than a wide one. Fitting to the horizontal FOV keeps the whole
 * base on screen at any aspect instead of cropping it on phones.
 */
function FitCamera() {
  const { camera, size } = useThree()

  useLayoutEffect(() => {
    const aspect = size.width / size.height
    const vFov = (camera.fov * Math.PI) / 180
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect)
    const needed = (BASE_RADIUS * 1.12) / Math.tan(hFov / 2)
    const dist = Math.max(needed, 26)

    camera.position.set(0, dist * 0.62, dist * 0.78)
    camera.lookAt(0, 1.6, 0)
    camera.near = 0.5
    camera.far = dist * 4
    camera.updateProjectionMatrix()
  }, [camera, size])

  return null
}

/** Studio light built from lightformers — nothing fetched from a CDN. */
function Studio() {
  return (
    <Environment resolution={256}>
      <Lightformer intensity={1.1} position={[0, 14, 6]} scale={[24, 8, 1]} color="#fff2dc" />
      <Lightformer
        intensity={0.7}
        rotation-y={Math.PI / 2}
        position={[-18, 5, 0]}
        scale={[20, 10, 1]}
        color="#8fb4ff"
      />
      <Lightformer
        intensity={0.8}
        rotation-y={-Math.PI / 2}
        position={[18, 5, 0]}
        scale={[20, 10, 1]}
        color="#ffcf9a"
      />
    </Environment>
  )
}

export default function Scene() {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
    >
      <PerspectiveCamera makeDefault fov={34} />
      <FitCamera />
      <color attach="background" args={['#07070a']} />

      <Studio />
      <ambientLight intensity={0.18} />
      <directionalLight
        position={[12, 22, 10]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
      >
        <orthographicCamera attach="shadow-camera" args={[-24, 24, 24, -24, 0.1, 70]} />
      </directionalLight>

      <Stars radius={120} depth={60} count={2600} factor={3.6} saturation={0} fade speed={0.4} />

      <Orrery />
      <ContactShadows position={[0, -0.31, 0]} opacity={0.62} scale={46} blur={2.4} far={8} />

      <OrbitControls
        makeDefault
        target={[0, 1.6, 0]}
        enablePan={false}
        minDistance={8}
        maxDistance={70}
        minPolarAngle={0.08}
        maxPolarAngle={Math.PI / 2 - 0.04}
        enableDamping
        dampingFactor={0.06}
      />
    </Canvas>
  )
}
