// One clock for the whole system's light. Real time, unless the visitor drags the sun or locks a phase in Settings.
// Lives outside React so the wallpaper can read it every frame without re-rendering anything.
import { bangkokMinutes, sunTimes, withMinutes, type Phase } from "./sun";

let scrub: number | null = null;
let locked: Phase | "auto" = "auto";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const MINUTE = 60_000;

export const skyClock = {
  now(): Date {
    const real = new Date();
    if (scrub !== null) return withMinutes(real, scrub);
    if (locked === "auto") return real;
    const { sunrise, sunset, noon } = sunTimes(real);
    if (locked === "dawn") return new Date(sunrise.getTime() + 14 * MINUTE);
    if (locked === "day") return new Date(noon.getTime() + 75 * MINUTE);
    if (locked === "dusk") return new Date(sunset.getTime() - 3 * MINUTE);
    return withMinutes(real, 21 * 60 + 30);
  },
  minutes: () => bangkokMinutes(skyClock.now()),
  live: () => scrub === null && locked === "auto",
  scrubbing: () => scrub !== null,
  scrub(minutes: number | null) {
    scrub = minutes === null ? null : ((minutes % 1440) + 1440) % 1440;
    emit();
  },
  lock(phase: Phase | "auto") {
    if (phase === locked && scrub === null) return;
    locked = phase;
    scrub = null;
    emit();
  },
  tick: emit,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};
