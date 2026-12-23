"use client";

import { useEffect, useState, type ReactNode } from "react";
import { clsx } from "clsx";
import type { Lang } from "@/config/profile";
import { Logo } from "./ui";

/** Language for the plain pages: the choice made in the OS, else the browser's. HTML ships in English. */
export function usePageLang(): [Lang, (l: Lang) => void] {
  const [lang, set] = useState<Lang>("en");
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("kos_lang");
    } catch {}
    if ((saved ?? navigator.language.slice(0, 2).toLowerCase()) === "th") set("th");
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return [
    lang,
    (l) => {
      set(l);
      try {
        localStorage.setItem("kos_lang", l);
      } catch {}
    },
  ];
}

/** A page outside the desktop: a thin bar back into the OS, then the content. */
export function PageShell({ lang, setLang, openIn, children }: { lang: Lang; setLang: (l: Lang) => void; openIn: string; children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col bg-panel text-ink print:h-auto">
      <header className="flex h-[52px] shrink-0 items-center justify-between px-4 text-[15px] wide:px-6 print:hidden">
        <a href="/" className="flex items-center gap-2 font-bold text-ink no-underline">
          <Logo size={20} /> kittipan OS
        </a>
        <span className="flex items-center gap-5">
          <span role="group" aria-label="Language" className="flex">
            {(["en", "th"] as const).map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={clsx("h-11 px-2 uppercase", lang === l ? "font-bold" : "text-sub")}>
                {l}
              </button>
            ))}
          </span>
          <a href={openIn} className="link">
            Open the desktop
          </a>
        </span>
      </header>
      <main className="pane min-h-0 grow overflow-y-auto print:overflow-visible">{children}</main>
    </div>
  );
}
