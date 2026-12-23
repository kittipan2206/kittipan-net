// Solar math adapted from the NOAA/suncalc approach; accurate to ~1 min, enough to drive lighting.
export type Phase = "dawn" | "day" | "dusk" | "night";

export const BANGKOK = { lat: 13.7563, lon: 100.5018 };

const RAD = Math.PI / 180;
const DAY_MS = 86_400_000;
const J1970 = 2440588;
const J2000 = 2451545;
const J0 = 0.0009;
const OBLIQUITY = RAD * 23.4397;
const MIN = 60_000;

const toDays = (date: Date) => date.valueOf() / DAY_MS - 0.5 + J1970 - J2000;
const fromJulian = (j: number) => new Date((j + 0.5 - J1970) * DAY_MS);
const solarMeanAnomaly = (d: number) => RAD * (357.5291 + 0.98560028 * d);
const eclipticLongitude = (m: number) =>
  m +
  RAD *
    (1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m) + 0.0003 * Math.sin(3 * m)) +
  RAD * 102.9372 +
  Math.PI;
const solarTransitJ = (ds: number, m: number, l: number) =>
  J2000 + ds + 0.0053 * Math.sin(m) - 0.0069 * Math.sin(2 * l);

export function sunTimes(date: Date, lat = BANGKOK.lat, lon = BANGKOK.lon) {
  const lw = RAD * -lon;
  const phi = RAD * lat;
  const n = Math.round(toDays(date) - J0 - lw / (2 * Math.PI));
  const ds = J0 + lw / (2 * Math.PI) + n;
  const m = solarMeanAnomaly(ds);
  const l = eclipticLongitude(m);
  const dec = Math.asin(Math.sin(OBLIQUITY) * Math.sin(l));
  const jNoon = solarTransitJ(ds, m, l);
  const h0 = RAD * -0.833;
  const w = Math.acos(
    (Math.sin(h0) - Math.sin(phi) * Math.sin(dec)) /
      (Math.cos(phi) * Math.cos(dec)),
  );
  const jSet = solarTransitJ(J0 + (w + lw) / (2 * Math.PI) + n, m, l);
  const jRise = jNoon - (jSet - jNoon);
  return {
    sunrise: fromJulian(jRise),
    sunset: fromJulian(jSet),
    noon: fromJulian(jNoon),
  };
}

/** Surfaces follow the light you'd actually see: dawn once the sky is pale, dusk from golden hour until dark. */
export function phaseAt(now: Date): Phase {
  const { sunrise, sunset } = sunTimes(now);
  const t = now.getTime();
  if (t >= sunrise.getTime() - 15 * MIN && t <= sunrise.getTime() + 45 * MIN) return "dawn";
  if (t >= sunset.getTime() - 20 * MIN && t <= sunset.getTime() + 45 * MIN) return "dusk";
  return t > sunrise.getTime() && t < sunset.getTime() ? "day" : "night";
}

/** Sun height above the Bangkok horizon in degrees (negative = below). */
export function sunAltitude(date: Date, lat = BANGKOK.lat, lon = BANGKOK.lon): number {
  const { noon } = sunTimes(date, lat, lon);
  const m = solarMeanAnomaly(toDays(date));
  const dec = Math.asin(Math.sin(OBLIQUITY) * Math.sin(eclipticLongitude(m)));
  const hour = ((date.getTime() - noon.getTime()) / DAY_MS) * 2 * Math.PI;
  const phi = RAD * lat;
  return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(hour)) / RAD;
}

/** Bangkok is UTC+7 with no daylight saving, so minutes of the day are plain arithmetic. */
export const bangkokMinutes = (date: Date) => (((date.getTime() / MIN + 420) % 1440) + 1440) % 1440;
export const withMinutes = (date: Date, minutes: number) => new Date(date.getTime() + (minutes - bangkokMinutes(date)) * MIN);

/** 0 = new moon, 0.5 = full, 1 = new again. */
export function moonPhase(date: Date): number {
  const age = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / DAY_MS / 29.530588853;
  return age - Math.floor(age);
}

/** 0 at sunrise → 1 at sunset; null when the sun is down. */
export function sunProgress(now: Date): number | null {
  const { sunrise, sunset } = sunTimes(now);
  const p =
    (now.getTime() - sunrise.getTime()) /
    (sunset.getTime() - sunrise.getTime());
  return p < 0 || p > 1 ? null : p;
}

export function bangkokTime(date: Date, withSeconds = false) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
    hour12: false,
  }).format(date);
}

export function bangkokDate(date: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", weekday: "short", day: "numeric", month: "short" })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.weekday} ${parts.day} ${parts.month}`;
}

/** Hard-shadow offset (px) for a sun position: long and to the west at dawn, short at noon, east at dusk. */
export function shadowOffset(progress: number | null): { x: number; y: number } {
  if (progress === null) return { x: 0, y: 3 };
  const tilt = 0.5 - progress; // +0.5 at sunrise … -0.5 at sunset
  return { x: Math.round(tilt * 10), y: 3 + Math.round(Math.abs(tilt) * 2) };
}
