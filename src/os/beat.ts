// The Beat app's pattern: five voices, sixteen steps, packed into a short link. Pure and tested.
export const VOICES = ["kick", "snare", "hat", "bass", "bell"] as const;
export type Voice = (typeof VOICES)[number];
export const STEPS = 16;

export interface Beat {
  tempo: number; // 60–180
  rows: boolean[][]; // VOICES × STEPS
}

const row = (s: string) => [...s.replace(/ /g, "")].map((c) => c === "x");
const beat = (tempo: number, ...rows: string[]): Beat => ({ tempo, rows: rows.map(row) });

export const PRESETS: { name: string; beat: Beat }[] = [
  { name: "Sukhumvit", beat: beat(112, "x... x... x... x...", ".... x... .... x..x", "..x. ..x. ..x. ..xx", "x..x ..x. x..x ....", "...x ..x. .... x...") },
  { name: "Night bus", beat: beat(84, "x... ..x. x... ....", ".... x... .... x...", "x.x. x.x. x.x. x.xx", "x... ..x. .x.. ....", ".... .... ..x. x.x.") },
  { name: "Rainy season", beat: beat(72, "x... .... ..x. ....", ".... x... .... x...", "x... x... x... x...", "x... .... x... ..x.", "x..x ..x. .x.. x...") },
  { name: "Skytrain", beat: beat(138, "x..x ..x. x..x ..x.", ".... x... .... x...", "xxxx xxxx xxxx xxxx", "x.x. .x.x x.x. .x.x", ".... ..x. .... ....") },
];

export const emptyBeat = (): Beat => ({ tempo: 100, rows: VOICES.map(() => Array<boolean>(STEPS).fill(false)) });

/** tempo in base 36 (2 chars), then one 4-digit hex word per voice */
export const encodeBeat = (b: Beat): string =>
  b.tempo.toString(36).padStart(2, "0") +
  b.rows.map((r) => r.reduce((n, on, i) => n | (on ? 1 << (15 - i) : 0), 0).toString(16).padStart(4, "0")).join("");

export function decodeBeat(code: string): Beat | null {
  if (!/^[0-9a-z]{2}[0-9a-f]{20}$/.test(code)) return null;
  const tempo = parseInt(code.slice(0, 2), 36);
  if (tempo < 60 || tempo > 180) return null;
  const rows = VOICES.map((_, v) => {
    const word = parseInt(code.slice(2 + v * 4, 6 + v * 4), 16);
    return Array.from({ length: STEPS }, (_, i) => Boolean(word & (1 << (15 - i))));
  });
  return { tempo, rows };
}

export const toggleStep = (b: Beat, v: number, s: number): Beat => ({
  ...b,
  rows: b.rows.map((r, i) => (i === v ? r.map((on, j) => (j === s ? !on : on)) : r)),
});
