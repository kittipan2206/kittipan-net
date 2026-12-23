// Draws Bangkok: three depths of buildings with real landmarks, windows that switch on at dusk, and the Skytrain.
import { css, mix, type RGB, type Sky } from "./sky";

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

interface Tower {
  x: number;
  w: number;
  h: number;
  crown: 0 | 1 | 2 | 3 | 4;
  seed: number;
}
type Layer = { towers: Tower[]; depth: number };
export interface City {
  w: number;
  h: number;
  layers: Layer[];
  unit: number;
}

export function buildCity(w: number, h: number): City {
  const unit = Math.min(1, Math.max(0.55, h / 900));
  const make = (seed: number, minH: number, maxH: number, minW: number, maxW: number, gap: number): Tower[] => {
    const r = rng(seed);
    const out: Tower[] = [];
    for (let x = -30; x < w + 30; ) {
      const tw = (minW + r() * (maxW - minW)) * unit;
      // A slow swell keeps the roofline from reading as noise.
      const swell = 0.62 + 0.38 * Math.sin(x / (170 * unit) + seed);
      out.push({ x: Math.round(x), w: Math.round(tw), h: Math.round((minH + r() * (maxH - minH) * swell) * h), crown: Math.floor(r() * 5) as Tower["crown"], seed: 1 + Math.floor(r() * 1e6) });
      x += tw + r() * gap * unit;
    }
    return out;
  };
  return {
    w,
    h,
    unit,
    layers: [
      { towers: make(17, 0.13, 0.27, 20, 46, 6), depth: 0.3 },
      { towers: make(41, 0.09, 0.2, 28, 62, 14), depth: 0.55 },
      { towers: make(83, 0.05, 0.11, 40, 96, 20), depth: 0.82 },
    ],
  };
}

type Ctx = CanvasRenderingContext2D;
const LIGHTS = ["#ffd89a", "#ffc46b", "#ffe9c4", "#ffb257", "#bfe0ff"];

function windows(c: Ctx, x: number, top: number, w: number, bottom: number, sky: Sky, seed: number, u: number, body: RGB, density = 1) {
  const r = rng(seed);
  const sx = 6 * u;
  const sy = 8 * u;
  const cols = Math.floor((w - 6 * u) / sx);
  const pad = (w - cols * sx) / 2;
  const day = css(mix(body, [255, 255, 255], 0.16), 0.55 * (1 - Math.min(1, sky.lit * 2.4)));
  for (let y = top + 8 * u; y < bottom - 4; y += sy)
    for (let i = 0; i < cols; i++) {
      const roll = r();
      const tone = r();
      if (roll < sky.lit * density) {
        c.globalAlpha = 0.5 + tone * 0.5;
        c.fillStyle = LIGHTS[Math.floor(tone * LIGHTS.length)];
      } else {
        c.globalAlpha = 1;
        c.fillStyle = day;
      }
      c.fillRect(x + pad + i * sx + 1.2 * u, y, 2.8 * u, 3.6 * u);
    }
  c.globalAlpha = 1;
}

function tower(c: Ctx, t: Tower, h: number, fill: string, u: number) {
  const top = h - t.h;
  c.fillStyle = fill;
  c.fillRect(t.x, top, t.w, t.h);
  const mid = t.x + t.w / 2;
  if (t.crown === 1) c.fillRect(t.x + t.w * 0.2, top - 9 * u, t.w * 0.6, 10 * u);
  if (t.crown === 2) {
    c.fillRect(t.x + t.w * 0.28, top - 7 * u, t.w * 0.44, 8 * u);
    c.fillRect(mid - u, top - 30 * u, 2 * u, 26 * u);
  }
  if (t.crown === 3) {
    c.beginPath();
    c.moveTo(t.x, top + 1);
    c.lineTo(t.x + t.w, top - 15 * u);
    c.lineTo(t.x + t.w, top + 1);
    c.fill();
  }
}

/** King Power MahaNakhon: a plain slab with a ribbon of missing pixels winding up it. */
function mahaNakhon(c: Ctx, cx: number, h: number, height: number, fill: string, sky: Sky, u: number, body: RGB) {
  const px = 7 * u;
  const cols = 9;
  const x = cx - (cols * px) / 2;
  const rows = Math.floor(height / px);
  const bite = (row: number): [number, number] => {
    const f = row / rows; // 0 at the roof
    const L = [0, 0, 1, 1, 2, 2, 1, 1, 0, 0, 0, 0];
    const R = [0, 0, 0, 0, 0, 1, 1, 2, 2, 2, 1, 0];
    if (f < 0.1 || f > 0.72) return [0, 0];
    const i = Math.floor(((f - 0.1) / 0.62) * L.length);
    return [L[(i + (row % 2)) % L.length], R[(i + (row % 3 ? 0 : 1)) % R.length]];
  };
  c.fillStyle = fill;
  for (let r = 0; r < rows + 1; r++) {
    const [l, rr] = bite(r);
    c.fillRect(x + l * px, h - height + r * px, (cols - l - rr) * px, px + 0.6);
  }
  const rand = rng(77);
  for (let r = 1; r < rows; r++) {
    const [l, rr] = bite(r);
    for (let i = l; i < cols - rr; i++) {
      if (rand() > sky.lit * 1.15 + 0.02) continue;
      c.globalAlpha = 0.45 + rand() * 0.55 * Math.min(1, sky.lit * 3);
      c.fillStyle = sky.lit > 0.03 ? LIGHTS[Math.floor(rand() * 3)] : css(mix(body, [255, 255, 255], 0.3));
      c.fillRect(x + i * px + 1.8 * u, h - height + r * px + 2 * u, px - 3.6 * u, px - 4 * u);
    }
  }
  c.globalAlpha = 1;
}

/** Baiyoke Tower II: stepped shoulders, round crown, tall mast. */
function baiyoke(c: Ctx, cx: number, h: number, height: number, fill: string, sky: Sky, u: number, body: RGB) {
  c.fillStyle = fill;
  const steps: [number, number, number][] = [
    [66, 0, 0.7],
    [54, 0.66, 0.84],
    [40, 0.82, 0.93],
    [28, 0.92, 1],
  ];
  for (const [w, a, b] of steps) c.fillRect(cx - (w * u) / 2, h - height * b, w * u, height * (b - a) + 1);
  c.beginPath();
  c.ellipse(cx, h - height, 14 * u, 7 * u, 0, Math.PI, 0);
  c.fill();
  c.fillRect(cx - 1.4 * u, h - height - 52 * u, 2.8 * u, 50 * u);
  windows(c, cx - 33 * u, h - height * 0.7, 66 * u, h, sky, 311, u, body, 0.9);
  windows(c, cx - 20 * u, h - height * 0.93, 40 * u, h - height * 0.72, sky, 313, u, body, 1.1);
  if (sky.lit > 0.05) {
    c.fillStyle = `rgba(255,90,60,${Math.min(1, sky.lit * 2)})`;
    c.fillRect(cx - 1.6 * u, h - height - 54 * u, 3.2 * u, 3.2 * u);
  }
}

/** Wat Arun: one great prang between two smaller ones, floodlit after dark. */
function watArun(c: Ctx, cx: number, h: number, height: number, sky: Sky, u: number, body: RGB) {
  const glow = Math.min(1, sky.lit * 1.8);
  const lit: RGB = [246, 190, 104];
  const prang = (x: number, tall: number, wide: number) => {
    const g = c.createLinearGradient(0, h - tall, 0, h);
    g.addColorStop(0, css(mix(body, lit, glow * 0.5)));
    g.addColorStop(1, css(mix(body, lit, glow * 0.92)));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x, h - tall - 14 * u);
    const prof: [number, number][] = [[0.02, 0.05], [0.07, 0.1], [0.2, 0.13], [0.36, 0.17], [0.4, 0.23], [0.52, 0.27], [0.56, 0.35], [0.7, 0.42], [0.74, 0.55], [0.86, 0.66], [0.89, 0.82], [1, 1]];
    for (const [f, w] of prof) c.lineTo(x + (wide * w) / 2, h - tall * (1 - f));
    for (const [f, w] of [...prof].reverse()) c.lineTo(x - (wide * w) / 2, h - tall * (1 - f));
    c.closePath();
    c.fill();
  };
  prang(cx - 62 * u, height * 0.46, 40 * u);
  prang(cx + 62 * u, height * 0.46, 40 * u);
  prang(cx, height, 104 * u);
}

/** Rama VIII Bridge: a single golden pylon and its fan of cables. */
function ramaVIII(c: Ctx, cx: number, h: number, height: number, sky: Sky, u: number, body: RGB) {
  const col = css(mix(body, [255, 190, 90], Math.min(0.75, sky.lit * 1.3)));
  const deck = h - 46 * u;
  c.strokeStyle = col;
  c.lineWidth = 0.9 * u;
  c.globalAlpha = 0.75;
  c.beginPath();
  for (let i = 1; i <= 15; i++) {
    c.moveTo(cx, h - height + i * 5 * u);
    c.lineTo(cx - i * 17 * u, deck);
    if (i < 9) {
      c.moveTo(cx, h - height + i * 5 * u);
      c.lineTo(cx + i * 13 * u, deck);
    }
  }
  c.stroke();
  c.globalAlpha = 1;
  c.lineWidth = 5 * u;
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(cx - 20 * u, h);
  c.lineTo(cx, h - height * 0.56);
  c.lineTo(cx + 20 * u, h);
  c.moveTo(cx, h - height * 0.56);
  c.lineTo(cx, h - height);
  c.stroke();
  c.fillStyle = col;
  c.fillRect(cx - 270 * u, deck, 390 * u, 4 * u);
}

export function drawCity(c: Ctx, city: City, sky: Sky, haze: number) {
  const { w, h, unit: u, layers } = city;
  // Dust in the air pulls every building toward the horizon colour, the far ones first.
  const tone = (depth: number) => mix(sky.horizon, sky.city, depth * (1 - haze * (1.15 - depth) * 0.75));
  const narrow = w < 700;
  layers.forEach((layer, i) => {
    const body = tone(layer.depth);
    const fill = css(body);
    if (i === 1) {
      baiyoke(c, w * (narrow ? 0.24 : 0.655), h, h * (narrow ? 0.2 : 0.3), fill, sky, u, body);
      ramaVIII(c, w * (narrow ? 0.5 : 0.29), h, h * (narrow ? 0.15 : 0.235), sky, u, tone(0.5));
    }
    for (const t of layer.towers) {
      tower(c, t, h, fill, u);
      windows(c, t.x, h - t.h, t.w, h, sky, t.seed, u, body, i === 0 ? 0.75 : 1);
    }
    if (i === 1) {
      const b = tone(0.68);
      mahaNakhon(c, w * (narrow ? 0.78 : 0.862), h, h * (narrow ? 0.24 : 0.365), css(b), sky, u, b);
      watArun(c, w * (narrow ? 0.52 : 0.165), h, h * (narrow ? 0.13 : 0.215), sky, u, tone(0.74));
    }
  });
}

/** The BTS viaduct, and a train every so often. `t` in seconds. */
export function drawTrain(c: Ctx, city: City, sky: Sky, t: number, moving: boolean) {
  const { w, h, unit: u } = city;
  const rail = h - 30 * u;
  const body = mix(sky.horizon, sky.city, 0.94);
  c.fillStyle = css(body);
  c.fillRect(0, rail, w, 5 * u);
  for (let x = 40 * u; x < w; x += 118 * u) {
    c.fillRect(x, rail, 9 * u, h - rail);
    c.fillRect(x - 5 * u, rail + 4 * u, 19 * u, 4 * u);
  }
  if (!moving) return;
  const car = 60 * u;
  const length = car * 4;
  const cycle = 46;
  const at = t % cycle;
  const eastbound = Math.floor(t / cycle) % 2 === 0;
  if (at > 17) return;
  const f = at / 17;
  const x0 = eastbound ? -length + f * (w + length * 2) : w + length - f * (w + length * 2);
  const night = Math.min(1, sky.lit * 2.5);
  for (let i = 0; i < 4; i++) {
    const x = x0 + i * car;
    c.fillStyle = css(mix([236, 238, 236], sky.city, 0.25 + night * 0.35));
    c.beginPath();
    c.roundRect(x, rail - 14 * u, car - 2 * u, 14 * u, 3 * u);
    c.fill();
    c.fillStyle = css(mix([196, 54, 44], sky.city, night * 0.3));
    c.fillRect(x, rail - 4.5 * u, car - 2 * u, 2.2 * u);
    c.fillStyle = night > 0.1 ? `rgba(255,232,180,${0.35 + night * 0.65})` : css(mix(sky.city, [20, 30, 40], 0.5));
    for (let k = 0; k < 5; k++) c.fillRect(x + (5 + k * 10.6) * u, rail - 11 * u, 7.5 * u, 4.6 * u);
  }
}
