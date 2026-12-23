// Colour of the Bangkok sky for any moment. Pure, so scripts/selfcheck.mts can test it.
import { moonPhase, sunAltitude, sunTimes } from "./sun.ts";

export type RGB = readonly [number, number, number];

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as unknown as RGB;
export const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as unknown as RGB;
export const css = ([r, g, b]: RGB, a = 1) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

// [sun altitude, zenith, middle, horizon, city silhouette]
type Stop = [number, string, string, string, string];
const MORNING: Stop[] = [
  [-16, "#05080f", "#0b1220", "#1b2436", "#070a11"],
  [-9, "#121b38", "#363a60", "#8b6470", "#12152a"],
  [-4, "#6485ad", "#c9a9b0", "#f5c29c", "#4c4d6b"],
  [3, "#8db2cb", "#e2cdbd", "#fbdcb4", "#6d7988"],
  [14, "#a3cadb", "#d3e0de", "#f0e7d4", "#6f8791"],
  [45, "#a9cfdf", "#d6e3e0", "#ece7da", "#718b96"],
];
const EVENING: Stop[] = [
  [-16, "#05080f", "#0b1220", "#1b2436", "#070a11"],
  [-9, "#10183a", "#33305c", "#8a4d60", "#0f1126"],
  [-3, "#243763", "#7b5474", "#ee8650", "#221f3e"],
  [3, "#3e6190", "#ae8089", "#f9a45c", "#3a3650"],
  [9, "#7ea8c4", "#dcc3ac", "#f8d49c", "#66707f"],
  [18, "#a3cadb", "#d3e0de", "#f0e7d4", "#6f8791"],
  [45, "#a9cfdf", "#d6e3e0", "#ece7da", "#718b96"],
];

export interface Sky {
  altitude: number;
  morning: boolean;
  top: RGB;
  mid: RGB;
  horizon: RGB;
  city: RGB;
  /** 0 at sunrise → 1 at sunset; runs past both ends while the sun is just below the horizon */
  progress: number;
  /** 0 → 1 across the night, for the moon's path */
  night: number;
  moon: number;
  /** share of windows with a light on */
  lit: number;
  stars: number;
}

export function skyAt(date: Date): Sky {
  const altitude = sunAltitude(date);
  const { sunrise, sunset, noon } = sunTimes(date);
  const t = date.getTime();
  const morning = t < noon.getTime();
  const stops = morning ? MORNING : EVENING;
  let i = 0;
  while (i < stops.length - 2 && altitude > stops[i + 1][0]) i++;
  const [a, b] = [stops[i], stops[i + 1]];
  const k = clamp((altitude - a[0]) / (b[0] - a[0]));
  const at = (n: 1 | 2 | 3 | 4) => mix(hex(a[n]), hex(b[n]), k);

  const dayLen = sunset.getTime() - sunrise.getTime();
  const nightLen = 86_400_000 - dayLen;
  const sinceSet = morning ? t - (sunset.getTime() - 86_400_000) : t - sunset.getTime();
  // The city goes to bed between 23:00 and 03:00 and gets up before the sun.
  const hour = ((t / 3_600_000 + 7) % 24 + 24) % 24;
  const asleep = hour >= 23 ? (hour - 23) / 4 : hour < 3 ? (hour + 1) / 4 : hour < 4.5 ? 1 : hour < 6 ? 1 - (hour - 4.5) / 1.5 : 0;
  return {
    altitude,
    morning,
    top: at(1),
    mid: at(2),
    horizon: at(3),
    city: at(4),
    progress: (t - sunrise.getTime()) / dayLen,
    night: clamp(sinceSet / nightLen),
    moon: moonPhase(date),
    lit: clamp((5 - altitude) / 12) * (0.62 - 0.4 * clamp(asleep)),
    stars: clamp((-altitude - 5) / 9),
  };
}
