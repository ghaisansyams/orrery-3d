import { create } from 'zustand'

/** User settings only — simulation time lives in lib/clock.js, off the React tree. */
export const useStore = create((set) => ({
  selected: null,
  showOrbits: true,
  showGears: true,

  select: (id) => set((s) => ({ selected: s.selected === id ? null : id })),
  toggleOrbits: () => set((s) => ({ showOrbits: !s.showOrbits })),
  toggleGears: () => set((s) => ({ showGears: !s.showGears })),
}))
