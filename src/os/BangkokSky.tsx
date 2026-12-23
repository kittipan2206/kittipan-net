"use client";

import { useEffect, useRef } from "react";
import { clamp, css, mix, skyAt, type RGB, type Sky } from "./sky";
import { skyClock } from "./skyClock";
import { buildCity, drawCity, drawTrain, type City } from "./skyline";
import { useOS } from "./state";
import { useWeather } from "./hooks";

const isRain = (code: number) => (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
const cover = (code: number) => (code === 0 ? 0.12 : code <= 2 ? 0.45 : 0.85);

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const STARS = (() => {
  const r = seeded(7);
  return Array.from({ length: 150 }, () => ({ x: r(), y: r() * 0.66, s: r() > 0.9 ? 1.7 : 0.6 + r() * 0.7, p: r() * 6.28, v: 0.5 + r() * 1.4 }));
})();
const CLOUDS = (() => {
  const r = seeded(29);
  return Array.from({ length: 9 }, (_, i) => ({ x: r(), y: 0.05 + r() * 0.42, w: 0.24 + r() * 0.3, v: 0.0009 + r() * 0.0016, sprite: i % 3, a: 0.45 + r() * 0.55, order: r() }));
})();
const DROPS = (() => {
  const r = seeded(23);
  return Array.from({ length: 150 }, () => ({ x: r(), y: r(), v: 0.9 + r() * 0.7, l: 10 + r() * 20, a: 0.12 + r() * 0.25 }));
})();

function cloudSprite(seed: number, tint: RGB) {
  const r = seeded(seed);
  const el = document.createElement("canvas");
  el.width = 420;
  el.height = 150;
  const c = el.getContext("2d")!;
  // Flat-bottomed heap of soft puffs; density follows a hump so it reads as one cloud.
  for (let i = 0; i < 26; i++) {
    const f = r();
    const hump = Math.sin(f * Math.PI);
    const rad = 14 + hump * 38 * (0.5 + r() * 0.5);
    const x = 40 + f * 340;
    const y = 108 - hump * 46 * r();
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, css(tint, 0.3));
    g.addColorStop(1, css(tint, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, rad, 0, 7);
    c.fill();
  }
  return el;
}

/** The desktop picture: Bangkok under its real sun, moon, weather and air, drawn live. */
export function BangkokSky() {
  const { state } = useOS();
  const weather = useWeather();
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = state.live && state.motion !== "reduced";
  const plain = state.wallpaper === "plain";

  useEffect(() => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c || plain) return;
    const still = !live || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const code = weather?.code ?? 1;
    const haze = clamp(((weather?.pm25 ?? 15) - 8) / 95);
    const raining = isRain(code);
    let w = 0;
    let h = 0;
    let city: City;
    const layer = document.createElement("canvas");
    const lc = layer.getContext("2d")!;
    let layerKey = "";
    let sprites: HTMLCanvasElement[] = [];
    let spriteKey = "";
    let raf = 0;
    let last = 0;
    let flash = 0;
    const born = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth > 1700 ? 1.25 : 2);
      w = el.clientWidth;
      h = el.clientHeight;
      if (!w || !h) return;
      for (const x of [el, layer]) {
        x.width = Math.round(w * dpr);
        x.height = Math.round(h * dpr);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      lc.setTransform(dpr, 0, 0, dpr, 0, 0);
      city = buildCity(w, h);
      layerKey = "";
      paint(performance.now());
    };

    const moon = (sky: Sky, x: number, y: number, r: number, alpha: number) => {
      const g = c.createRadialGradient(x, y, r, x, y, r * 5);
      g.addColorStop(0, `rgba(214,226,255,${0.2 * alpha * (0.3 + 0.7 * Math.sin(sky.moon * Math.PI))})`);
      g.addColorStop(1, "rgba(214,226,255,0)");
      c.fillStyle = g;
      c.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
      c.globalAlpha = alpha;
      c.fillStyle = css(mix(sky.top, [255, 255, 255], 0.09));
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      // Lit part: a half disc on the sunward side joined to an ellipse for the terminator.
      const waxing = sky.moon < 0.5;
      const k = Math.cos(sky.moon * 2 * Math.PI);
      c.fillStyle = "#f3efdf";
      c.beginPath();
      c.arc(x, y, r, waxing ? -Math.PI / 2 : Math.PI / 2, waxing ? Math.PI / 2 : (3 * Math.PI) / 2);
      c.ellipse(x, y, Math.abs(k) * r, r, 0, waxing ? Math.PI / 2 : -Math.PI / 2, waxing ? -Math.PI / 2 : Math.PI / 2, k > 0 === waxing ? waxing : !waxing);
      c.fill();
      c.globalAlpha = 1;
    };

    const paint = (now: number) => {
      if (!w || !h) return;
      const t = (now - born) / 1000;
      const sky = skyAt(skyClock.now());
      const low: RGB = mix(sky.horizon, [150, 140, 128], haze * 0.45 * clamp((sky.altitude + 6) / 12));

      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, css(mix(sky.top, low, haze * 0.25)));
      g.addColorStop(0.5, css(mix(sky.mid, low, haze * 0.4)));
      g.addColorStop(0.9, css(low));
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);

      const clear = 1 - cover(code) * 0.75;
      if (sky.stars > 0) {
        c.fillStyle = "#fff";
        for (const s of STARS) {
          c.globalAlpha = sky.stars * clear * (0.35 + 0.45 * (still ? 0.6 : Math.sin(t * s.v + s.p) * 0.5 + 0.5));
          c.fillRect(s.x * w, s.y * h, s.s, s.s);
        }
        c.globalAlpha = 1;
      }

      // Same arc for sun and moon: up over the city from the left, down on the right.
      const arc = (p: number) => ({ x: w * (0.06 + 0.88 * p), y: h * (0.86 - 0.72 * Math.sin(clamp(p, -0.12, 1.12) * Math.PI)) });
      if (sky.altitude < 2) {
        const m = arc(sky.night);
        moon(sky, m.x, m.y, 17, clamp((2 - sky.altitude) / 8) * (0.45 + clear * 0.55));
      }
      if (sky.altitude > -7) {
        const s = arc(sky.progress);
        const warm = clamp(1 - sky.altitude / 22);
        const glow = Math.max(w, h) * (0.16 + warm * 0.34);
        const core = mix([255, 252, 238], [255, 150, 70], warm);
        const r = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, glow);
        r.addColorStop(0, css(core, 0.55 * (0.4 + clear * 0.6)));
        r.addColorStop(0.25, css(core, 0.2 * (0.4 + clear * 0.6)));
        r.addColorStop(1, css(core, 0));
        c.fillStyle = r;
        c.fillRect(0, 0, w, h);
        c.globalAlpha = 0.25 + clear * 0.75;
        c.fillStyle = css(mix([255, 253, 244], [255, 118, 48], warm));
        c.beginPath();
        c.arc(s.x, s.y, 20 + warm * 14, 0, 7);
        c.fill();
        c.globalAlpha = 1;
      }

      const amount = cover(code);
      const key = String(Math.round(sky.altitude / 1.5)) + sky.morning;
      if (key !== spriteKey) {
        spriteKey = key;
        const day = clamp((sky.altitude + 7) / 14);
        const warm = clamp(1 - Math.abs(sky.altitude - 1) / 9);
        const tint = mix(mix(mix(sky.mid, [255, 255, 255], 0.1), [255, 255, 255], day), sky.horizon, warm * 0.55);
        sprites = [101, 211, 307].map((s) => cloudSprite(s, tint));
      }
      for (const cl of CLOUDS) {
        if (cl.order > amount + 0.12) continue;
        const cw = cl.w * Math.max(w, 700);
        const x = ((cl.x + (still ? 0 : t * cl.v)) % 1.45) * w - 0.22 * w - cw / 2;
        c.globalAlpha = cl.a * (0.35 + 0.6 * clamp((sky.altitude + 9) / 16));
        c.drawImage(sprites[cl.sprite], x, cl.y * h, cw, cw * 0.36);
      }
      c.globalAlpha = 1;

      // The city only changes when the light does, so keep it on its own bitmap.
      const lk = `${sky.altitude.toFixed(1)}${sky.lit.toFixed(2)}${w}x${h}${haze.toFixed(2)}`;
      if (lk !== layerKey) {
        layerKey = lk;
        lc.clearRect(0, 0, w, h);
        drawCity(lc, city, sky, haze);
      }
      c.drawImage(layer, 0, 0, w, h);
      drawTrain(c, city, sky, t + 34, !still);

      if (raining && !still) {
        c.strokeStyle = sky.altitude > 2 ? "#5c7480" : "#c9d8ea";
        c.lineWidth = 1;
        for (const d of DROPS) {
          const y = ((d.y + t * d.v) % 1.1) * h - 30;
          const x = d.x * w - (y / h) * 26;
          c.globalAlpha = d.a;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x - d.l * 0.09, y + d.l);
          c.stroke();
        }
        c.globalAlpha = 1;
        if (code >= 95) {
          if (Math.random() < 0.0016) flash = 1;
          if (flash > 0.02) {
            c.fillStyle = `rgba(225,235,255,${flash * 0.28})`;
            c.fillRect(0, 0, w, h);
            flash *= 0.86;
          }
        }
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      // 30 fps is plenty for clouds; while the sun is being dragged every frame counts.
      if (document.hidden || (now - last < 32 && !skyClock.scrubbing())) return;
      last = now;
      paint(now);
    };

    resize();
    window.addEventListener("resize", resize);
    const stop = skyClock.subscribe(() => still && paint(performance.now()));
    const timer = still ? setInterval(() => paint(performance.now()), 60_000) : undefined;
    if (!still) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      stop();
      window.removeEventListener("resize", resize);
    };
  }, [live, plain, weather]);

  if (plain) return null;
  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />;
}
