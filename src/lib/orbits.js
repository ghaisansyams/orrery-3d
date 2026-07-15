// Keplerian elements for the major planets, J2000 epoch, with per-century rates.
// Source: JPL "Approximate Positions of the Major Planets" (valid ~1800–2050).
//
// Each entry: [value at J2000, change per Julian century]
//   a  semi-major axis (au)        e  eccentricity
//   i  inclination (deg)           L  mean longitude (deg)
//   wp longitude of perihelion (deg)  om longitude of ascending node (deg)
//
// Earth's row is really the Earth–Moon barycentre, which is what this table is
// defined for; the difference is far below anything visible here.

export const PLANETS = [
  {
    id: 'mercury',
    name: 'Mercury',
    color: '#9c8f84',
    radius: 0.16,
    a: [0.38709927, 0.00000037],
    e: [0.20563593, 0.00001906],
    i: [7.00497902, -0.00594749],
    L: [252.2503235, 149472.67411175],
    wp: [77.45779628, 0.16047689],
    om: [48.33076593, -0.12534081],
  },
  {
    id: 'venus',
    name: 'Venus',
    color: '#d9b98a',
    radius: 0.24,
    a: [0.72333566, 0.0000039],
    e: [0.00677672, -0.00004107],
    i: [3.39467605, -0.0007889],
    L: [181.9790995, 58517.81538729],
    wp: [131.60246718, 0.00268329],
    om: [76.67984255, -0.27769418],
  },
  {
    id: 'earth',
    name: 'Earth',
    color: '#4a7fb5',
    radius: 0.25,
    a: [1.00000261, 0.00000562],
    e: [0.01671123, -0.00004392],
    i: [-0.00001531, -0.01294668],
    L: [100.46457166, 35999.37244981],
    wp: [102.93768193, 0.32327364],
    om: [0.0, 0.0],
  },
  {
    id: 'mars',
    name: 'Mars',
    color: '#c1542a',
    radius: 0.19,
    a: [1.52371034, 0.00001847],
    e: [0.0933941, 0.00007882],
    i: [1.84969142, -0.00813131],
    L: [-4.55343205, 19140.30268499],
    wp: [-23.94362959, 0.44441088],
    om: [49.55953891, -0.29257343],
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    color: '#c8a380',
    radius: 0.62,
    banded: true,
    a: [5.202887, -0.00011607],
    e: [0.04838624, -0.00013253],
    i: [1.30439695, -0.00183714],
    L: [34.39644051, 3034.74612775],
    wp: [14.72847983, 0.21252668],
    om: [100.47390909, 0.20469106],
  },
  {
    id: 'saturn',
    name: 'Saturn',
    color: '#d8c07a',
    radius: 0.54,
    banded: true,
    ring: true,
    a: [9.53667594, -0.0012506],
    e: [0.05386179, -0.00050991],
    i: [2.48599187, 0.00193609],
    L: [49.95424423, 1222.49362201],
    wp: [92.59887831, -0.41897216],
    om: [113.66242448, -0.28867794],
  },
  {
    id: 'uranus',
    name: 'Uranus',
    color: '#93c8cf',
    radius: 0.4,
    a: [19.18916464, -0.00196176],
    e: [0.04725744, -0.00004397],
    i: [0.77263783, -0.00242939],
    L: [313.23810451, 428.48202785],
    wp: [170.9542763, 0.40805281],
    om: [74.01692503, 0.04240589],
  },
  {
    id: 'neptune',
    name: 'Neptune',
    color: '#4f6fc4',
    radius: 0.39,
    a: [30.06992276, 0.00026291],
    e: [0.00859048, 0.00005105],
    i: [1.77004347, 0.00035372],
    L: [-55.12002969, 218.45945325],
    wp: [44.96476227, -0.32241464],
    om: [131.78422574, -0.00508664],
  },
]

const RAD = Math.PI / 180
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0)

/** Julian centuries since the J2000 epoch. */
export function centuriesSinceJ2000(date) {
  return (date.getTime() - J2000_MS) / 86400000 / 36525
}

export const dateFromCenturies = (T) => new Date(J2000_MS + T * 36525 * 86400000)

const wrap360 = (d) => ((d % 360) + 360) % 360
const wrap180 = (d) => wrap360(d + 180) - 180

/**
 * Newton–Raphson on Kepler's equation, M = E - e·sin E.
 * Planet eccentricities top out around 0.21, so this converges in a handful of
 * passes from E0 = M; the iteration cap is only a guard.
 */
function eccentricAnomaly(M, e) {
  const Mr = M * RAD
  let E = Mr
  for (let n = 0; n < 12; n++) {
    const dE = (E - e * Math.sin(E) - Mr) / (1 - e * Math.cos(E))
    E -= dE
    if (Math.abs(dE) < 1e-10) break
  }
  return E
}

const at = (el, T) => el[0] + el[1] * T

/**
 * Heliocentric ecliptic position in AU at time T (Julian centuries from J2000).
 * Returns { x, y, z, r, lon } — lon is ecliptic longitude in degrees, and the
 * frame is right-handed with z toward ecliptic north.
 */
export function planetState(p, T) {
  const a = at(p.a, T)
  const e = at(p.e, T)
  const i = at(p.i, T) * RAD
  const L = at(p.L, T)
  const wp = at(p.wp, T)
  const om = at(p.om, T)

  const M = wrap180(L - wp)
  const E = eccentricAnomaly(M, e)

  // Position in the orbital plane, perihelion along +x.
  const xv = a * (Math.cos(E) - e)
  const yv = a * Math.sqrt(1 - e * e) * Math.sin(E)

  const w = (wp - om) * RAD
  const O = om * RAD
  const cw = Math.cos(w)
  const sw = Math.sin(w)
  const cO = Math.cos(O)
  const sO = Math.sin(O)
  const ci = Math.cos(i)
  const si = Math.sin(i)

  const x = (cw * cO - sw * sO * ci) * xv + (-sw * cO - cw * sO * ci) * yv
  const y = (cw * sO + sw * cO * ci) * xv + (-sw * sO + cw * cO * ci) * yv
  const z = sw * si * xv + cw * si * yv

  return {
    x,
    y,
    z,
    r: Math.hypot(x, y, z),
    lon: wrap360(Math.atan2(y, x) / RAD),
  }
}

/** Orbital period in Julian years, from the mean-longitude rate. */
export const periodYears = (p) => 36525 / (p.L[1] / 360) / 365.25

/**
 * Traces one full orbit as ecliptic points, for drawing the path ring.
 * Sweeps eccentric anomaly rather than time so points land evenly around the
 * ellipse instead of bunching up at aphelion.
 */
export function orbitPath(p, T, segments = 256) {
  const a = at(p.a, T)
  const e = at(p.e, T)
  const i = at(p.i, T) * RAD
  const wp = at(p.wp, T)
  const om = at(p.om, T)
  const w = (wp - om) * RAD
  const O = om * RAD
  const cw = Math.cos(w)
  const sw = Math.sin(w)
  const cO = Math.cos(O)
  const sO = Math.sin(O)
  const ci = Math.cos(i)
  const si = Math.sin(i)

  const pts = []
  for (let n = 0; n <= segments; n++) {
    const E = (n / segments) * Math.PI * 2
    const xv = a * (Math.cos(E) - e)
    const yv = a * Math.sqrt(1 - e * e) * Math.sin(E)
    pts.push({
      x: (cw * cO - sw * sO * ci) * xv + (-sw * cO - cw * sO * ci) * yv,
      y: (cw * sO + sw * cO * ci) * xv + (-sw * sO + cw * cO * ci) * yv,
      z: sw * si * xv + cw * si * yv,
    })
  }
  return pts
}
