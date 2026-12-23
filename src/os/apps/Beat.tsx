"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { clsx } from "clsx";
import { Play, Square } from "lucide-react";
import { copyText } from "../actions";
import { PRESETS, STEPS, VOICES, decodeBeat, emptyBeat, encodeBeat, toggleStep, type Beat as Pattern, type Voice } from "../beat";
import { useOS } from "../state";
import { Key, LcdText } from "../ui";

const LABEL: Record<Voice, string> = { kick: "Kick", snare: "Snare", hat: "Hat", bass: "Bass", bell: "Bell" };
const COLOR: Record<Voice, string> = { kick: "#ff5500", snare: "#f0b429", hat: "#a7a296", bass: "#5d8a86", bell: "#c43d1b" };
const BASS = [33, 33, 36, 36, 31, 31, 29, 31];
const BELL = [76, 79, 81, 84, 88, 84, 81, 79];
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Every sound is made here from oscillators and noise; there are no samples to download. */
function strike(ctx: AudioContext, out: AudioNode, noise: AudioBuffer, voice: Voice, step: number, t: number) {
  const env = (peak: number, len: number) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g.connect(out);
    return g;
  };
  const tone = (type: OscillatorType, from: number, to: number, bend: number, len: number, dest: AudioNode) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + bend);
    o.connect(dest);
    o.start(t);
    o.stop(t + len);
  };
  const hiss = (filter: BiquadFilterType, freq: number, peak: number, len: number) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    src.connect(f).connect(env(peak, len));
    src.start(t, Math.random() * 0.4, len);
  };
  if (voice === "kick") tone("sine", 165, 42, 0.11, 0.42, env(0.95, 0.4));
  if (voice === "snare") {
    hiss("bandpass", 1900, 0.55, 0.17);
    tone("triangle", 230, 150, 0.06, 0.12, env(0.32, 0.11));
  }
  if (voice === "hat") hiss("highpass", 7800, step % 4 === 2 ? 0.26 : 0.17, step % 4 === 2 ? 0.11 : 0.045);
  if (voice === "bass") {
    const f = hz(BASS[Math.floor(step / 2)]);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 6;
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(140, t + 0.2);
    lp.connect(env(0.42, 0.26));
    tone("sawtooth", f * 2, f * 2, 0.01, 0.27, lp);
  }
  if (voice === "bell") {
    const f = hz(BELL[step % 8]);
    tone("sine", f, f, 0.01, 0.9, env(0.16, 0.85));
    tone("sine", f * 2.76, f * 2.76, 0.01, 0.3, env(0.05, 0.26));
  }
}

const fromHash = () => decodeBeat(location.hash.split("/")[1] ?? "");

export function Beat() {
  const { notify } = useOS();
  const [beat, setBeat] = useState<Pattern>(PRESETS[0].beat);
  const [preset, setPreset] = useState<string | null>(PRESETS[0].name);
  const [playing, setPlaying] = useState(false);
  const [head, setHead] = useState(-1);
  const live = useRef(beat);
  live.current = beat;
  const audio = useRef<{ ctx: AudioContext; out: AudioNode; noise: AudioBuffer } | null>(null);
  const paint = useRef<boolean | null>(null);

  const load = useCallback((b: Pattern, name: string | null) => {
    setBeat(b);
    setPreset(name);
  }, []);

  // A shared link carries the whole pattern.
  useEffect(() => {
    const read = () => {
      const shared = fromHash();
      if (shared) load(shared, null);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [load]);

  const engine = () => {
    if (!audio.current) {
      const ctx = new AudioContext();
      const comp = ctx.createDynamicsCompressor();
      const master = ctx.createGain();
      master.gain.value = 0.7;
      comp.connect(master).connect(ctx.destination);
      const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      audio.current = { ctx, out: comp, noise };
    }
    void audio.current.ctx.resume();
    return audio.current;
  };

  useEffect(() => () => void audio.current?.ctx.close(), []);

  // Notes are booked slightly ahead on the audio clock, so a busy page never makes the beat stumble.
  useEffect(() => {
    if (!playing) return;
    const { ctx, out, noise } = engine();
    let step = 0;
    let at = ctx.currentTime + 0.06;
    let raf = 0;
    const queue: { step: number; at: number }[] = [];
    const timer = setInterval(() => {
      while (at < ctx.currentTime + 0.14) {
        const s = step;
        live.current.rows.forEach((r, v) => r[s] && strike(ctx, out, noise, VOICES[v], s, at));
        queue.push({ step, at });
        at += 60 / live.current.tempo / 4;
        step = (step + 1) % STEPS;
      }
    }, 25);
    const draw = () => {
      while (queue.length && queue[0].at <= ctx.currentTime) setHead(queue.shift()!.step);
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(raf);
      setHead(-1);
    };
  }, [playing]);

  const set = (v: number, s: number, preview: boolean) => {
    setBeat((b) => toggleStep(b, v, s));
    setPreset(null);
    if (preview && !playing) {
      const { ctx, out, noise } = engine();
      strike(ctx, out, noise, VOICES[v], s, ctx.currentTime + 0.01);
    }
  };

  // Hold and sweep to fill or clear several steps in one go.
  const onSweep = (e: PointerEvent) => {
    if (paint.current === null) return;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-step]");
    if (!el) return;
    const [v, s] = el.dataset.step!.split(",").map(Number);
    if (live.current.rows[v][s] !== paint.current) set(v, s, false);
  };

  return (
    <div className="flex min-h-full flex-col gap-5 px-5 pb-6 pt-2 wide:px-8" onPointerMove={onSweep} onPointerUp={() => (paint.current = null)} onPointerLeave={() => (paint.current = null)}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <Key accent aria-pressed={playing} onClick={() => setPlaying((p) => !p)} className="flex h-[54px] w-[116px] items-center justify-center gap-2.5 text-[16px]">
          {playing ? <Square size={16} fill="currentColor" aria-hidden /> : <Play size={17} fill="currentColor" aria-hidden />}
          {playing ? "Stop" : "Play"}
        </Key>
        <label className="flex items-center gap-4 text-[15px]">
          <span className="w-[76px] text-[40px] leading-none text-lcd-ink [--lcd-glow:0%]">
            <span className="flex h-[54px] w-[92px] items-center justify-center rounded-md bg-lcd">
              <LcdText text={String(beat.tempo)} />
            </span>
          </span>
          <input
            type="range"
            min={60}
            max={180}
            value={beat.tempo}
            aria-label="Tempo in beats per minute"
            onChange={(e) => {
              setBeat((b) => ({ ...b, tempo: Number(e.target.value) }));
              setPreset(null);
            }}
            className="ml-4 w-[150px] accent-[var(--accent)]"
          />
          <span className="text-sub">BPM</span>
        </label>
      </div>

      <div className="flex flex-col gap-3 wide:gap-2" role="group" aria-label="Steps">
        {VOICES.map((voice, v) => (
          <div key={voice} className="flex flex-col gap-1.5 wide:flex-row wide:items-center wide:gap-0">
            <span className="w-[62px] shrink-0 text-[15px] font-semibold">{LABEL[voice]}</span>
            <div className="grid grow grid-cols-8 gap-1.5 wide:grid-cols-[repeat(16,1fr)]">
              {beat.rows[v].map((on, s) => (
                <button
                  key={s}
                  type="button"
                  data-step={`${v},${s}`}
                  aria-label={`${LABEL[voice]}, step ${s + 1}`}
                  aria-pressed={on}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.currentTarget.releasePointerCapture(e.pointerId);
                    paint.current = !on;
                    set(v, s, !on);
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== " " && e.key !== "Enter") return;
                    e.preventDefault();
                    set(v, s, !on);
                  }}
                  style={on ? { background: COLOR[voice] } : undefined}
                  className={clsx(
                    "relative h-[42px] touch-none rounded-sm transition-[transform,background-color] duration-150 wide:h-[46px]",
                    on ? "shadow-[inset_0_1px_0_rgba(255,255,255,0.35),inset_0_-2px_0_rgba(0,0,0,0.18),0_2px_3px_rgba(20,18,14,0.22)]" : s % 8 < 4 ? "bg-chip" : "bg-card",
                    head === s && (on ? "-translate-y-[3px] brightness-125" : "brightness-90"),
                  )}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label="Patterns" className="segmented flex-wrap">
          {PRESETS.map((p) => (
            <button key={p.name} type="button" aria-pressed={preset === p.name} onClick={() => load(p.beat, p.name)} className="!normal-case">
              {p.name}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => load({ ...emptyBeat(), tempo: beat.tempo }, null)} className="link text-[15px]">
          Clear
        </button>
        <button
          type="button"
          onClick={async () => {
            const url = `${location.origin}/#beat/${encodeBeat(beat)}`;
            history.replaceState(null, "", `#beat/${encodeBeat(beat)}`);
            notify((await copyText(url)) ? "Link copied. Your beat is inside it" : "The link is in the address bar");
          }}
          className="link text-[15px]"
        >
          Copy a link to this beat
        </button>
      </div>
    </div>
  );
}
