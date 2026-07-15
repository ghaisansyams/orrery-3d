import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const cache = new Map()

/**
 * A spur gear lying in the XZ plane, centred on the origin, `thickness` tall.
 * Teeth are trapezoidal rather than true involute — at this scale the flank
 * curve is well under a pixel, and the tooth count is what actually reads.
 */
export function gearGeometry(radius, teeth, thickness = 0.12, boreRatio = 0.32) {
  const key = `${radius.toFixed(3)}|${teeth}|${thickness}|${boreRatio}`
  if (cache.has(key)) return cache.get(key)

  const rTip = radius
  const rRoot = radius * 0.86
  const shape = new THREE.Shape()
  const step = (Math.PI * 2) / teeth

  for (let t = 0; t < teeth; t++) {
    const a0 = t * step
    // Root → flank up → tip → flank down, as fractions of one tooth pitch.
    const pts = [
      [a0, rRoot],
      [a0 + step * 0.28, rRoot],
      [a0 + step * 0.38, rTip],
      [a0 + step * 0.62, rTip],
      [a0 + step * 0.72, rRoot],
    ]
    for (const [ang, r] of pts) {
      const x = Math.cos(ang) * r
      const y = Math.sin(ang) * r
      if (t === 0 && ang === a0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
  }
  shape.closePath()

  const bore = new THREE.Path()
  bore.absarc(0, 0, radius * boreRatio, 0, Math.PI * 2, true)
  shape.holes.push(bore)

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 24,
  })
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, thickness / 2, 0)
  geo.center()

  const creased = toCreasedNormals(geo, THREE.MathUtils.degToRad(35))
  cache.set(key, creased)
  return creased
}
