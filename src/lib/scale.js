import { PLANETS } from './orbits'

// An orrery is never to scale, and this one says so plainly.
//
// Distances are compressed logarithmically: Neptune orbits 78x further out than
// Mercury, so a linear model either buries the inner planets in the hub or runs
// Neptune off the bench. Log spacing is what real orreries use — it keeps the
// gaps between neighbours legible everywhere.
//
// Each planet still gets a single uniform scale factor, so the *shape* of its
// ellipse — Mercury's noticeable off-centre swing — survives intact. What's
// distorted is only the ratio between one orbit and the next.

const A_MIN = PLANETS[0].a[0] // Mercury's semi-major axis
const R0 = 4.0 // display radius of Mercury's orbit
const K = 2.5 // display units per e-fold of distance

/** Display radius for a semi-major axis given in AU. */
export const orbitRadius = (a) => R0 + K * Math.log(a / A_MIN)

/** Uniform AU→scene factor for one planet, preserving its ellipse. */
export const scaleFor = (a) => orbitRadius(a) / a

export const SUN_RADIUS = 0.7
export const PLANET_PLANE = 3.2 // height the planets ride at
export const BASE_RADIUS = 15.9 // hugs Neptune's orbit rather than dwarfing it

/**
 * Arms stack by height with the inner planets on top. That ordering is what
 * keeps the mechanism from intersecting itself: an outer planet's arm is always
 * lower than every post inboard of it, so it sweeps underneath them.
 */
export const armHeight = (index) => 2.45 - index * 0.3

/**
 * Hub gear for each planet — bigger and lower as you go out, so the stack forms
 * the stepped cone a real concentric-tube train makes. Kept coarse on purpose:
 * fine teeth at this size just alias into noise.
 */
export const gearRadius = (index) => 0.55 + index * 0.24

export const gearTeeth = (index) => 9 + index * 2
