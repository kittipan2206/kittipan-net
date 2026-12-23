"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";
import { clsx } from "clsx";
import { pick, type Lang } from "@/config/profile";
import { sound } from "@/lib/sound";
import { useNow, useNowText, useWeather } from "./hooks";
import { skyClock } from "./skyClock";
import { bangkokTime, sunAltitude, sunTimes, withMinutes } from "./sun";
import { useOS } from "./state";
import { LcdText } from "./ui";
import { describe, describeAir } from "./weather";

const DAY = 1440;
const label = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m) % 60).padStart(2, "0")}`;

/** Clock state shared with the wallpaper; re-renders at most once per displayed minute. */
export function useSky() {
  const now = useNow(1000);
  const snap = useSyncExternalStore(
    skyClock.subscribe,
    () => `${Math.floor(skyClock.minutes())}|${skyClock.live()}|${skyClock.scrubbing()}`,
    () => "0|true|false",
  );
  const [m, live, scrubbing] = snap.split("|");
  return { ready: now !== null, minutes: Number(m), live: live === "true", scrubbing: scrubbing === "true" };
}

/** Runs a whole day past the window in about twenty seconds, then hands back to the real clock. */
let lapse = 0;
export function playTimelapse() {
  cancelAnimationFrame(lapse);
  const from = skyClock.minutes();
  const t0 = performance.now();
  const step = (t: number) => {
    const f = (t - t0) / 20_000;
    if (f >= 1) return skyClock.scrub(null);
    skyClock.scrub(from + f * DAY);
    lapse = requestAnimationFrame(step);
  };
  lapse = requestAnimationFrame(step);
}
export const stopTimelapse = () => cancelAnimationFrame(lapse);

/** The day as a curve above and below the horizon. Drag the sun along it and the whole system's light follows. */
function SunDial({ height = 92 }: { height?: number }) {
  const { minutes, ready } = useSky();
  const svg = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);
  const W = 260;
  const horizon = height * 0.68;

  const { points, at } = useMemo(() => {
    const today = new Date();
    const alt = (m: number) => sunAltitude(withMinutes(today, m));
    const peak = Math.max(...Array.from({ length: 24 }, (_, i) => alt(i * 60)));
    const y = (m: number) => {
      const a = alt(m);
      return a >= 0 ? horizon - (a / peak) * (horizon - 9) : horizon - (a / 90) * (height - horizon - 4);
    };
    return {
      points: Array.from({ length: 97 }, (_, i) => ({ x: (i / 96) * W, y: y(i * 15) })),
      at: (m: number) => ({ x: (m / DAY) * W, y: y(m) }),
    };
  }, [height, horizon]);

  const path = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
  const dot = at(minutes);
  const up = dot.y < horizon;

  const follow = useCallback((e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    skyClock.scrub(Math.min(DAY - 1, Math.max(0, ((e.clientX - r.left) / r.width) * DAY)));
  }, []);

  const onKey = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -15, ArrowDown: -15, ArrowRight: 15, ArrowUp: 15, PageUp: 60, PageDown: -60 }[e.key];
    if (e.key === "Escape" || e.key === "Home") skyClock.scrub(null);
    else if (by) {
      stopTimelapse();
      skyClock.scrub(skyClock.minutes() + by);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${W} ${height}`}
      role="slider"
      tabIndex={0}
      data-cursor
      aria-label="Time of day. Drag the sun to change the light."
      aria-valuemin={0}
      aria-valuemax={DAY - 1}
      aria-valuenow={minutes}
      aria-valuetext={label(minutes)}
      onKeyDown={onKey}
      onPointerDown={(e) => {
        stopTimelapse();
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        sound.playMechanicalClick();
        follow(e);
      }}
      onPointerMove={(e) => dragging && follow(e)}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      className="block w-full cursor-grab touch-pan-y rounded-lg focus-visible:!outline-lcd-ink active:cursor-grabbing"
    >
      <defs>
        <clipPath id={`above-${height}`}>
          <rect width={W} height={horizon} />
        </clipPath>
        <clipPath id={`below-${height}`}>
          <rect y={horizon} width={W} height={height - horizon} />
        </clipPath>
      </defs>
      <path d={`${path}L${W} ${horizon}L0 ${horizon}Z`} clipPath={`url(#above-${height})`} fill="var(--lcd-ink)" opacity="0.07" />
      <path d={path} clipPath={`url(#above-${height})`} fill="none" stroke="var(--lcd-ink)" strokeWidth="1.5" opacity="0.7" />
      <path d={path} clipPath={`url(#below-${height})`} fill="none" stroke="var(--lcd-sub)" strokeWidth="1.5" strokeDasharray="1 5" strokeLinecap="round" />
      <line x2={W} y1={horizon} y2={horizon} stroke="#4a4b41" />
      {ready && (
        <circle cx={dot.x} cy={dot.y} r={dragging ? 10 : 8} fill={up ? "var(--lcd-ink)" : "var(--lcd)"} stroke="var(--lcd-ink)" strokeWidth="2" style={{ transition: "r 160ms" }} />
      )}
    </svg>
  );
}

const T: Record<string, Record<Lang, string>> = {
  rise: { en: "Sunrise", th: "ขึ้น" },
  set: { en: "Sunset", th: "ตก" },
  drag: { en: "Drag the sun", th: "ลากดวงอาทิตย์ดู" },
  back: { en: "Back to now", th: "กลับเวลาจริง" },
  now: { en: "Now", th: "ช่วงนี้" },
  loading: { en: "Reading the sky", th: "กำลังอ่านท้องฟ้า" },
};

function Footer({ lang }: { lang: Lang }) {
  const { live } = useSky();
  const { state, setTheme } = useOS();
  const now = useNow(60_000);
  const times = now ? sunTimes(now) : null;
  return (
    <div className="mt-1.5 flex items-center justify-between text-[13px] text-lcd-sub">
      <span>
        {T.rise[lang]} {times ? bangkokTime(times.sunrise) : "--:--"}
      </span>
      {live ? (
        <span className="hidden text-lcd-text xl:inline">{T.drag[lang]}</span>
      ) : (
        <button
          type="button"
          onClick={() => {
            stopTimelapse();
            skyClock.scrub(null);
            if (state.themePref !== "auto") setTheme("auto");
          }}
          className="rounded-md bg-lcd-ink px-2 py-0.5 font-semibold text-accent-ink"
        >
          {T.back[lang]}
        </button>
      )}
      <span>
        {T.set[lang]} {times ? bangkokTime(times.sunset) : "--:--"}
      </span>
    </div>
  );
}

/** The one live readout in the system: time, sun, weather, air and what Kittipan is up to. */
export function Instrument({ compact }: { compact?: boolean }) {
  const { state } = useOS();
  const { lang } = state;
  const { minutes, ready } = useSky();
  const weather = useWeather();
  const now = useNowText();
  const time = ready ? label(minutes) : "--:--";
  const sky = weather ? pick(describe(weather.code), lang) : T.loading[lang];

  useEffect(() => () => stopTimelapse(), []);

  if (compact)
    return (
      <section aria-label="Bangkok now" className="lcd px-5 pb-3.5 pt-4">
        <div className="flex items-center justify-between gap-3">
          <time className="text-[66px]" suppressHydrationWarning>
            <LcdText text={time} />
          </time>
          <div className="flex flex-col items-end gap-1 text-right text-sm">
            <span className="lcd-digits text-[26px]">{weather ? `${weather.temp}°` : "--°"}</span>
            <span>{sky}</span>
            {weather?.pm25 != null && <span className="text-[13px] text-lcd-sub">PM2.5 {weather.pm25}</span>}
          </div>
        </div>
        <div className="mt-2">
          <SunDial height={44} />
        </div>
        <Footer lang={lang} />
      </section>
    );

  return (
    <section aria-label="Bangkok now" className="lcd p-[22px] pb-5">
      <time className="block text-[82px]" suppressHydrationWarning>
        <LcdText text={time} />
      </time>
      <div className="mt-3">
        <SunDial />
      </div>
      <Footer lang={lang} />
      <div className="mt-[18px] flex items-center gap-3.5 border-t border-lcd-line pt-[18px]">
        <span className="lcd-digits text-[40px]">{weather ? `${weather.temp}°` : "--°"}</span>
        <span className="flex flex-col text-[15px] leading-snug">
          {sky}
          {weather?.pm25 != null && (
            <span className="text-[13px] text-lcd-sub">
              PM2.5 {weather.pm25}, {pick(describeAir(weather.pm25), lang)}
            </span>
          )}
        </span>
      </div>
      <div className={clsx("mt-[18px] border-t border-lcd-line pt-4 text-[15px] leading-normal")}>
        <span className="text-[13px] text-lcd-sub">
          {T.now[lang]}, {now.date(lang)}
        </span>
        <p className="m-0 mt-0.5">{pick(now.text, lang)}</p>
      </div>
    </section>
  );
}
