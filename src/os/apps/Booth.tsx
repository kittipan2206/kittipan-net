"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { sound } from "@/lib/sound";
import { create, newId } from "../files";
import { useOS } from "../state";
import { Key } from "../ui";

const COLS = 96;
const ROWS = 72;
const CELL = 8;
const FILMS = [
  { name: "LCD", back: "#1b1c18", dot: "#ff6a1f", ghost: "rgba(255,106,31,0.07)", light: true },
  { name: "Ink", back: "#f6f1e4", dot: "#171715", ghost: "", light: false },
  { name: "Night", back: "#0b1220", dot: "#ffd89a", ghost: "", light: true },
  { name: "Leaf", back: "#b9c8a4", dot: "#26331d", ghost: "", light: false },
] as const;

/** Webcam as a dot matrix. Frames are read, drawn and forgotten in this tab; nothing is sent anywhere. */
export function Booth() {
  const { notify, fsApply } = useOS();
  const [status, setStatus] = useState<"off" | "asking" | "on" | "blocked">("off");
  const [film, setFilm] = useState(0);
  const [count, setCount] = useState(0);
  const [shot, setShot] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const start = async () => {
    setStatus("asking");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 }, audio: false });
      if (!video.current) return s.getTracks().forEach((t) => t.stop()); // closed while the browser was asking
      stream.current = s;
      video.current.srcObject = s;
      await video.current.play();
      setStatus("on");
    } catch {
      setStatus("blocked");
    }
  };

  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  const draw = useCallback((lum: (x: number, y: number) => number) => {
    const c = canvas.current?.getContext("2d");
    if (!c) return;
    const f = FILMS[film];
    c.fillStyle = f.back;
    c.fillRect(0, 0, COLS * CELL, ROWS * CELL);
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const l = lum(x, y);
        const size = Math.sqrt(f.light ? l : 1 - l) * (CELL - 0.6);
        if (size > 1.1) {
          c.fillStyle = f.dot;
          c.fillRect(x * CELL + (CELL - size) / 2, y * CELL + (CELL - size) / 2, size, size);
        } else if (f.ghost) {
          c.fillStyle = f.ghost;
          c.fillRect(x * CELL + 1.5, y * CELL + 1.5, CELL - 3, CELL - 3);
        }
      }
  }, [film]);

  // Before the camera is on, the screen shows a face so the film choice already means something.
  useEffect(() => {
    if (status === "on" || shot) return;
    draw((x, y) => {
      const face = Math.hypot((x - 48) / 21, (y - 34) / 26);
      const eye = Math.min(Math.hypot(x - 40, y - 30), Math.hypot(x - 56, y - 30));
      const smile = Math.abs(Math.hypot(x - 48, y - 36) - 11) < 1.6 && y > 40;
      if (eye < 2.6 || smile) return 0.04;
      if (face < 1) return 0.92 - face * 0.42 + (x - 48) * 0.006;
      return Math.max(0, 0.34 - Math.hypot((x - 48) / 90, (y - 78) / 46) * 0.3);
    });
  }, [draw, status, shot]);

  useEffect(() => {
    if (status !== "on" || shot) return;
    const small = document.createElement("canvas");
    small.width = COLS;
    small.height = ROWS;
    const sc = small.getContext("2d", { willReadFrequently: true })!;
    sc.translate(COLS, 0);
    sc.scale(-1, 1); // mirror, like every camera app
    let raf = 0;
    let last = 0;
    let lo = 0;
    let hi = 255;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const v = video.current;
      if (t - last < 40 || !v?.videoWidth) return;
      last = t;
      // Cover-crop to 4:3 whatever the camera gives us.
      const scale = Math.max(COLS / v.videoWidth, ROWS / v.videoHeight);
      sc.drawImage(v, (COLS - v.videoWidth * scale) / 2, (ROWS - v.videoHeight * scale) / 2, v.videoWidth * scale, v.videoHeight * scale);
      const px = sc.getImageData(0, 0, COLS, ROWS).data;
      const l = new Float32Array(COLS * ROWS);
      for (let i = 0; i < l.length; i++) l[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
      // Auto-contrast that eases between frames, so a dark room still reads and light changes don't flicker.
      const sorted = Float32Array.from(l).sort();
      lo += (sorted[Math.floor(l.length * 0.04)] - lo) * 0.1;
      hi += (sorted[Math.floor(l.length * 0.96)] - hi) * 0.1;
      const range = Math.max(24, hi - lo);
      draw((x, y) => Math.min(1, Math.max(0, (l[y * COLS + x] - lo) / range)));
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [status, shot, draw]);

  const snap = () => {
    setCount(3);
    [1, 2, 3].forEach((n) =>
      timers.current.push(
        setTimeout(() => {
          setCount(3 - n);
          if (n < 3) return sound.playMechanicalClick();
          sound.playToggleClick(true);
          setShot(canvas.current?.toDataURL("image/png") ?? null);
        }, n * 700),
      ),
    );
  };

  const keep = () => {
    const src = canvas.current?.toDataURL("image/jpeg", 0.75);
    if (!src) return;
    fsApply((fs) => create(fs, "image", null, "booth.jpg", { id: newId(), src })[0]);
    sound.playPop();
    notify("Your photo is on the desktop");
    setShot(null);
  };

  return (
    <div className="flex min-h-full flex-col gap-5 px-5 pb-6 pt-1 wide:px-8">
      <div className="lcd relative mx-auto flex min-h-0 w-full max-w-[640px] grow items-center justify-center overflow-hidden p-[9px]">
        <video ref={video} muted playsInline className="hidden" />
        <canvas ref={canvas} width={COLS * CELL} height={ROWS * CELL} role="img" aria-label="Dot-matrix picture" className="block max-h-[max(240px,calc(100cqh-150px))] max-w-full rounded-[13px]" />
        {count > 0 && <span className="lcd-digits absolute text-[150px]">{count}</span>}
        {shot && <span key={shot} aria-hidden className="booth-flash absolute inset-0 bg-white" />}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div role="group" aria-label="Film" className="segmented">
          {FILMS.map((f, i) => (
            <button key={f.name} type="button" aria-pressed={film === i} disabled={!!shot} onClick={() => setFilm(i)} className="disabled:opacity-50">
              <span aria-hidden className="size-3 rounded-[3px]" style={{ background: f.back, boxShadow: `inset 0 0 0 3px ${f.dot}` }} />
              {f.name}
            </button>
          ))}
        </div>
        {shot ? (
          <div className="flex items-center gap-5">
            <Key accent onClick={keep} className="h-[46px] px-5 text-[16px]">
              Put on desktop
            </Key>
            <a href={shot} download="kittipan-os-booth.png" className="link text-[15px]">
              Download
            </a>
            <button type="button" onClick={() => setShot(null)} className="link text-[15px]">
              Again
            </button>
          </div>
        ) : (
          <Key accent disabled={status === "asking" || count > 0} onClick={status === "on" ? snap : start} className="h-[46px] px-5 text-[16px]">
            {status === "on" ? "Take a photo" : status === "asking" ? "Waiting for permission" : "Turn on camera"}
          </Key>
        )}
      </div>
      <p className={clsx("m-0 text-[15px] leading-relaxed", status === "blocked" ? "text-ink" : "text-sub")}>
        {status === "blocked"
          ? "The camera is blocked or missing. Allow it from the icon in your browser's address bar, then try again."
          : "The picture is made in this tab and never leaves it."}
      </p>
    </div>
  );
}
