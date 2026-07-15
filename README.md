# Orrery

A clockwork solar system in the browser. The planets are not on decorative
timers — every position is solved from real Keplerian elements, so the model
agrees with the sky on any date between 1800 and 2100.

Drag to orbit, click a planet, scrub through three centuries.

```bash
npm install
npm run dev
npm run verify:orbits   # checks the astronomy against known events
```

## The astronomy is testable, so test it

`npm run verify:orbits` is the load-bearing test in this repo. Orbital elements
are easy to get subtly wrong and impossible to eyeball — a transposed digit
still produces a plausible-looking spinning model. So the maths is checked
against events with known answers:

- **Great Conjunction, 21 Dec 2020** — Jupiter and Saturn passed ~0.1° apart as
  seen from Earth, their closest since 1623. The model puts them 0.049° apart at
  longitude 300.2°.
- **Mars opposition, 13 Oct 2020** — elongation from the Sun comes out 179.998°.
- **Orbital periods** for all eight planets, from the mean-longitude rates.
- **Earth's perihelion** lands on 4 January at 0.983 AU; aphelion at 1.017 AU.
- **Kepler solver invariant** — r never escapes [a(1−e), a(1+e)], sampled across
  two centuries.

One trap worth writing down: the Sun's longitude at J2000 is famously 280.46°,
but that is its **mean** longitude. The true longitude — what a geometric model
computes — is 280.382°, differing by the equation of centre (−0.084° at that
epoch). An early version of this test asserted 280.46 and "failed" against
correct code.

## Why it looks the way it does

**Distances are compressed logarithmically** (`src/lib/scale.js`). Neptune
orbits 78x further out than Mercury; drawn linearly, the inner planets vanish
into the hub. Each planet still gets a *single uniform* scale factor, so the
shape of its ellipse survives — Mercury's orbit is visibly off-centre, because
it really is. What's distorted is only the ratio between one orbit and the next.
Bodies are not to scale either. No orrery ever built has been.

**Arms stack with the inner planets on top** (`armHeight`). This is not
cosmetic: it is what stops the mechanism from intersecting itself. An outer
planet's arm is always lower than every post inboard of it, so it sweeps
underneath them. Reverse the order and the arms saw through the posts.

**Posts telescope.** The arm for each planet sits at a fixed height but the
planet rides its orbital inclination, so the run between them changes over the
orbit and the post is rescaled each frame.

**Gear teeth are trapezoidal, not involute.** At this size the flank curve is
well under a pixel; the tooth count is what reads. They're kept coarse on
purpose — fine teeth just alias into noise.

## Time lives outside React

`src/lib/clock.js` holds the simulation time in a plain mutable object. The
armature moves every frame, and routing that through component state would
re-render the tree at 60fps. The 3D reads the clock directly in `useFrame`; the
UI samples it on a 90ms interval, which is plenty to print a date.

Two consequences worth knowing:

- Dragging the scrubber **pauses the clock** for the duration of the drag.
  Without that, `advance()` overwrites the value being scrubbed on the next
  frame and the thumb fights the pointer.
- `clock.daysPerSecond` must start on a value `SPEEDS` offers, or no speed pill
  reads as selected on load.

## Stack

Vite, React 19, React Three Fiber, drei, Tailwind v4, zustand.

Nothing is fetched at runtime: lighting is built from lightformers rather than
an HDRI preset, and there are no models or textures. The whole thing is maths.
