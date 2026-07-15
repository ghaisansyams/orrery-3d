import { useEffect, useRef, useState } from 'react'
import { clock, setTime, SPEEDS, MIN_MS, MAX_MS } from '../lib/clock'
import { PLANETS, planetState, centuriesSinceJ2000, periodYears } from '../lib/orbits'
import { useStore } from '../store'

/** Samples the simulation clock a few times a second — enough to read a date. */
function useClockSample() {
  const [t, setT] = useState(clock.ms)
  useEffect(() => {
    const id = setInterval(() => setT(clock.ms), 90)
    return () => clearInterval(id)
  }, [])
  return t
}

const fmtDate = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

function Pill({ active, onClick, children, title }) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={`rounded-md border px-2.5 py-1.5 text-[11px] transition ${
        active
          ? 'border-amber-300/60 bg-amber-300/15 text-amber-100'
          : 'border-white/10 text-white/45 hover:border-white/25 hover:text-white/80'
      }`}
    >
      {children}
    </button>
  )
}

function PlanetCard({ id, ms }) {
  const p = PLANETS.find((x) => x.id === id)
  const s = planetState(p, centuriesSinceJ2000(new Date(ms)))
  const rows = [
    ['Distance from Sun', `${s.r.toFixed(3)} AU`],
    ['Ecliptic longitude', `${s.lon.toFixed(1)}°`],
    ['Orbital period', `${periodYears(p).toFixed(2)} yr`],
    ['Semi-major axis', `${p.a[0].toFixed(3)} AU`],
    ['Eccentricity', p.e[0].toFixed(4)],
    ['Inclination', `${Math.abs(p.i[0]).toFixed(2)}°`],
  ]
  return (
    // Right-hand side: the left column is already full of header copy.
    <div className="absolute right-6 top-6 w-[236px] rounded-xl border border-white/10 bg-black/45 p-3.5 backdrop-blur-xl sm:right-8 sm:top-8">
      <div className="mb-2.5 flex items-center gap-2">
        <i className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
        <h2 className="text-[13px] font-semibold text-white">{p.name}</h2>
      </div>
      <dl className="flex flex-col gap-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-3">
            <dt className="text-[11px] text-white/40">{k}</dt>
            <dd className="text-[11px] tabular-nums text-white/85">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default function UI() {
  const ms = useClockSample()
  const resumeAfterScrub = useRef(clock.playing)
  const { selected, showOrbits, showGears, toggleOrbits, toggleGears } = useStore()

  const year = new Date(ms).getUTCFullYear()

  return (
    <>
      <header className="pointer-events-none absolute left-0 top-0 p-6 sm:p-8">
        <h1 className="text-[13px] font-semibold uppercase tracking-[0.32em] text-amber-100/90">
          Orrery
        </h1>
        <p className="mt-2 max-w-[30ch] text-[13px] leading-relaxed text-white/45">
          A clockwork solar system running on real orbital elements. Drag to
          orbit, click a planet.
        </p>
        <p className="mt-4 max-w-[34ch] text-[11px] leading-relaxed text-white/25">
          Positions are real, computed from JPL Keplerian elements. Distances are
          compressed logarithmically and the bodies are not to scale — as on
          every orrery ever built.
        </p>
      </header>

      {selected && <PlanetCard id={selected} ms={ms} />}

      <div className="absolute bottom-5 left-1/2 flex w-[min(94vw,880px)] -translate-x-1/2 flex-col gap-3 rounded-2xl border border-white/10 bg-black/45 px-5 py-3.5 backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
          <div className="flex items-baseline gap-3">
            <span className="text-[17px] font-semibold tabular-nums tracking-tight text-white">
              {fmtDate.format(new Date(ms))}
            </span>
            <button
              onClick={() => setTime(Date.now())}
              className="text-[11px] text-white/40 underline-offset-4 transition hover:text-white/80 hover:underline"
            >
              today
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <Pill
              active={clock.playing}
              onClick={() => (clock.playing = !clock.playing)}
            >
              {clock.playing ? 'Pause' : 'Play'}
            </Pill>
            {SPEEDS.map((s) => (
              <Pill
                key={s.label}
                active={clock.daysPerSecond === s.dps}
                onClick={() => (clock.daysPerSecond = s.dps)}
              >
                {s.label}
              </Pill>
            ))}
            <span className="mx-1 h-5 w-px bg-white/10" />
            <Pill active={showOrbits} onClick={toggleOrbits}>
              Orbits
            </Pill>
            <Pill active={showGears} onClick={toggleGears}>
              Gears
            </Pill>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="w-9 shrink-0 text-[10px] tabular-nums text-white/30">1800</span>
          <input
            type="range"
            min={MIN_MS}
            max={MAX_MS}
            step={86400000}
            value={ms}
            onChange={(e) => setTime(Number(e.target.value))}
            // Hold the clock while dragging, or advance() overwrites the very
            // value being scrubbed and the thumb fights the pointer.
            onPointerDown={() => {
              resumeAfterScrub.current = clock.playing
              clock.playing = false
            }}
            onPointerUp={() => {
              clock.playing = resumeAfterScrub.current
            }}
            aria-label="Scrub through time"
            className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-white/15 accent-amber-300 outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
          />
          <span className="w-9 shrink-0 text-right text-[10px] tabular-nums text-white/30">
            2100
          </span>
          <span className="w-10 shrink-0 text-right text-[11px] font-medium tabular-nums text-amber-200/90">
            {year}
          </span>
        </div>
      </div>

    </>
  )
}
