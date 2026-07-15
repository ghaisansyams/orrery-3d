import { PLANETS, planetState, centuriesSinceJ2000, periodYears } from '../src/lib/orbits.js'

const get = (id) => PLANETS.find((p) => p.id === id)
const deg = (x, y) => (((Math.atan2(y, x) * 180) / Math.PI) % 360 + 360) % 360
const sep = (a, b) => Math.abs(((a - b + 540) % 360) - 180)
let fails = 0
const check = (name, got, want, tol, unit = '') => {
  const ok = Math.abs(got - want) <= tol
  if (!ok) fails++
  console.log(
    `${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(34)} got ${got.toFixed(3)}${unit}  want ${want}${unit} ±${tol}`,
  )
}

// --- 1. Orbital periods, from the mean-longitude rates -----------------------
const KNOWN_P = {
  mercury: 0.2408, venus: 0.6152, earth: 1.0000, mars: 1.8808,
  jupiter: 11.862, saturn: 29.457, uranus: 84.02, neptune: 164.79,
}
for (const [id, want] of Object.entries(KNOWN_P)) {
  check(`period ${id}`, periodYears(get(id)), want, want * 0.002, ' yr')
}

// --- 2. Sun's geocentric longitude at the J2000 epoch ------------------------
// Careful: the familiar 280.466° is the Sun's MEAN longitude. What we compute
// is the true longitude, which differs by the equation of centre — at J2000 the
// mean anomaly is 357.529°, giving C = 1.9148·sin M + 0.0200·sin 2M = -0.084°,
// so the true longitude is 280.382°.
{
  const E = planetState(get('earth'), 0)
  check('sun TRUE geocentric lon @ J2000', deg(-E.x, -E.y), 280.382, 0.02, '°')
}

// --- 3. Earth's distance range, and the date of perihelion -------------------
{
  let min = 9, max = 0, minDate = null
  for (let d = 0; d < 366; d++) {
    const date = new Date(Date.UTC(2024, 0, 1) + d * 86400000)
    const r = planetState(get('earth'), centuriesSinceJ2000(date)).r
    if (r < min) { min = r; minDate = date }
    if (r > max) max = r
  }
  check('earth perihelion distance', min, 0.9833, 0.0008, ' au')
  check('earth aphelion distance', max, 1.0167, 0.0008, ' au')
  // Earth reaches perihelion in the first days of January.
  const doy = Math.round((minDate - Date.UTC(2024, 0, 1)) / 86400000) + 1
  check('earth perihelion day-of-year', doy, 3.5, 2.5, ' (Jan)')
}

// --- 4. Great Conjunction: Jupiter & Saturn, 2020-12-21 ----------------------
// They passed ~0.1° apart as seen from Earth — the closest since 1623.
{
  const T = centuriesSinceJ2000(new Date(Date.UTC(2020, 11, 21, 18)))
  const E = planetState(get('earth'), T)
  const J = planetState(get('jupiter'), T)
  const S = planetState(get('saturn'), T)
  const lonJ = deg(J.x - E.x, J.y - E.y)
  const lonS = deg(S.x - E.x, S.y - E.y)
  check('Jupiter–Saturn separation', sep(lonJ, lonS), 0.1, 0.25, '°')
  check('conjunction longitude', lonJ, 300.3, 0.6, '°')
}

// --- 5. Mars opposition, 2020-10-13 -----------------------------------------
// At opposition Mars sits opposite the Sun in our sky.
{
  const T = centuriesSinceJ2000(new Date(Date.UTC(2020, 9, 13, 23, 26)))
  const E = planetState(get('earth'), T)
  const M = planetState(get('mars'), T)
  const lonM = deg(M.x - E.x, M.y - E.y)
  const lonSun = deg(-E.x, -E.y)
  check('Mars opposition elongation', sep(lonM, lonSun), 180, 0.5, '°')
}

// --- 6. Kepler solver sanity: energy of the ellipse -------------------------
// r should stay within [a(1-e), a(1+e)] for every planet across two centuries.
{
  let worst = 0
  for (const p of PLANETS) {
    for (let T = -1; T <= 1; T += 0.01) {
      const a = p.a[0] + p.a[1] * T
      const e = p.e[0] + p.e[1] * T
      const { r } = planetState(p, T)
      const lo = a * (1 - e) - 1e-9
      const hi = a * (1 + e) + 1e-9
      worst = Math.max(worst, lo - r, r - hi)
    }
  }
  check('r stays inside [peri, apo]', worst, 0, 1e-6, ' au')
}

console.log(fails ? `\n${fails} CHECK(S) FAILED` : '\nall checks passed')
