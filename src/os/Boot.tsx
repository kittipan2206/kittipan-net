"use client";

import { useEffect, useState } from "react";
import { useOS } from "./state";
import { Logo } from "./ui";
import { VERSION, VERSION_LABEL } from "./version";

export function BootReveal() {
  return (
    <div className="boot-reveal" aria-hidden>
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} style={{ ["--i" as string]: i }} />
      ))}
    </div>
  );
}

const POST_LINES = [
  `KS-BIOS v${VERSION}  (c) kittipan.net`,
  "CPU: human, 1 core, caffeinated",
  "Memory test ........................ OK",
  "Detecting location ........... Bangkok 13.75N 100.50E",
  "Building skyline ................... OK",
  "Checking owner session ............. locked",
  "Syncing lighting with the sun ...... OK",
  `Starting kittipan OS ${VERSION_LABEL}`,
];

export function Reboot() {
  const { dispatch } = useOS();
  const [shown, setShown] = useState(0);
  const done = shown > POST_LINES.length + 6;

  useEffect(() => {
    const finish = () => dispatch({ type: "reboot", on: false });
    if (done) return finish();
    const timer = setTimeout(() => setShown((n) => n + 1), shown < POST_LINES.length ? 260 : 180);
    const skip = (e: KeyboardEvent) => e.key === "Escape" && finish();
    window.addEventListener("keydown", skip);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", skip);
    };
  }, [shown, done, dispatch]);

  return (
    <button
      type="button"
      aria-label="Skip boot sequence"
      onClick={() => dispatch({ type: "reboot", on: false })}
      className="fixed inset-0 z-[300] flex cursor-default flex-col bg-[#0b0c0a] p-8 text-left font-mono text-[14px] leading-7 text-[#d9d5cb] sm:p-12"
    >
      {POST_LINES.slice(0, shown).map((line) => (
        <span key={line}>{line}</span>
      ))}
      {shown > POST_LINES.length && (
        <span className="mt-10 flex items-center gap-4 self-center">
          <Logo size={56} />
          <span className="lcd-digits text-[40px] sm:text-[56px]">kittipan OS</span>
        </span>
      )}
      <span className="mt-auto self-center font-sans text-[#a5a195]">Press Esc or tap to skip</span>
    </button>
  );
}
