// The authoritative simulation time lives outside React.
//
// The armature moves every frame; routing that through component state would
// re-render the whole tree at 60fps. The 3D reads this object directly in
// useFrame, and the UI samples it on a slow interval just to print the date.

export const clock = {
  // Must start on a value SPEEDS offers, or no speed reads as selected on load.
  ms: Date.now(),
  daysPerSecond: 7,
  playing: true,
}

export const MIN_MS = Date.UTC(1800, 0, 1)
export const MAX_MS = Date.UTC(2100, 0, 1)

export function setTime(ms) {
  clock.ms = Math.min(MAX_MS, Math.max(MIN_MS, ms))
}

export function advance(deltaSeconds) {
  if (!clock.playing) return
  setTime(clock.ms + deltaSeconds * clock.daysPerSecond * 86400000)
}

export const SPEEDS = [
  { label: '1 day/s', dps: 1 },
  { label: '1 week/s', dps: 7 },
  { label: '1 month/s', dps: 30.44 },
  { label: '1 year/s', dps: 365.25 },
  { label: '10 yr/s', dps: 3652.5 },
]
