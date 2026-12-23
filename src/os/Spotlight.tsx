"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { clsx } from "clsx";
import { archive, profile, projects } from "@/config/profile";
import { sound } from "@/lib/sound";
import { copyText, downloadVCard } from "./actions";
import { LISTED } from "./apps";
import { TRASH } from "./files";
import { AppIcon, FileIcon } from "./icons";
import { playTimelapse, stopTimelapse } from "./Instrument";
import { LIGHTS } from "./MenuBar";
import { INSTALL_MESSAGE, installApp } from "./pwa";
import { skyClock } from "./skyClock";
import { unlockUrl, useOS } from "./state";

interface Item {
  id: string;
  group: "Apps" | "Work" | "Files" | "Actions";
  title: string;
  hint?: string;
  /** extra words to match, never shown */
  also?: string;
  icon?: ReactNode;
  run: () => void;
}

// Subsequence match: "cnt" finds "Contact". Lower is better; null is no match.
function score(query: string, text: string): number | null {
  const q = query.toLowerCase().trim();
  const t = text.toLowerCase();
  if (!q) return 0;
  const direct = t.indexOf(q);
  if (direct >= 0) return direct === 0 || t[direct - 1] === " " ? direct : direct + 20;
  let ti = 0;
  for (const ch of q) {
    ti = t.indexOf(ch, ti) + 1;
    if (!ti) return null;
  }
  return 100 + ti;
}

export function Spotlight() {
  const os = useOS();
  const { state } = os;
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const owner = state.owner.status === "owner";

  const items = useMemo<Item[]>(() => {
    const visit = (url: string) => () => void window.open(url, "_blank", "noopener");
    return [
      ...LISTED.map((a) => ({ id: a.id, group: "Apps" as const, title: a.title, hint: a.ownerOnly && !owner ? "Owner only" : undefined, also: a.file, icon: <AppIcon id={a.id} size={30} unlocked={owner} />, run: () => os.open(a.id) })),
      ...projects.map((p) => ({ id: `work-${p.id}`, group: "Work" as const, title: p.name, hint: p.year, also: `${p.stack.join(" ")} ${p.summary.en}`, run: () => os.openProject(p.id) })),
      ...archive.map((a) => ({ id: `old-${a.name}`, group: "Work" as const, title: a.name, hint: a.year, also: a.note.en, run: visit(a.url) })),
      ...Object.values(state.fs)
        .filter((f) => f.parent !== TRASH)
        .map((f) => ({ id: f.id, group: "Files" as const, title: f.name, also: f.content?.slice(0, 400), icon: <FileIcon kind={f.kind} src={f.src} content={f.content} size={28} />, run: () => os.openItem(f.id, f.kind) })),
      { id: "vcard", group: "Actions", title: "Save my contact card", also: "vcf vcard phone", run: () => (downloadVCard(), os.notify("Contact saved to your downloads")) },
      { id: "email", group: "Actions", title: "Copy my email", hint: profile.email, run: async () => os.notify((await copyText(profile.email)) ? "Email copied" : "Your browser blocked the clipboard") },
      { id: "resume", group: "Actions", title: "Open the résumé", also: "resume cv pdf print", run: visit("/resume/") },
      { id: "day", group: "Actions", title: "Play a whole day over Bangkok", hint: "⌥T", also: "timelapse sun night", run: playTimelapse },
      ...(state.windows.some((w) => !w.minimized) ? [{ id: "overview", group: "Actions" as const, title: "Show all windows", hint: "⌥O", also: "overview mission control", run: () => os.dispatch({ type: "overview", on: true }) }] : []),
      { id: "keys", group: "Actions", title: "Keyboard shortcuts", hint: "⌥/", run: () => os.dispatch({ type: "shortcuts", open: true }) },
      { id: "lang", group: "Actions", title: state.lang === "th" ? "Read in English" : "อ่านเป็นภาษาไทย", also: "language thai english", run: () => os.setLang(state.lang === "th" ? "en" : "th") },
      { id: "sound", group: "Actions", title: state.sound ? "Turn sound off" : "Turn sound on", run: () => os.setSound(!state.sound) },
      ...LIGHTS.map((l) => ({ id: `light-${l.value}`, group: "Actions" as const, title: `Light: ${l.label.toLowerCase()}`, also: "theme dark mode", run: () => os.setTheme(l.value) })),
      { id: "install", group: "Actions", title: "Install as an app", run: async () => os.notify(INSTALL_MESSAGE[await installApp()]) },
      { id: "reboot", group: "Actions", title: "Restart", also: "reboot boot", run: () => os.dispatch({ type: "reboot", on: true }) },
      owner ? { id: "lock", group: "Actions", title: "Lock owner mode", run: os.lock } : { id: "unlock", group: "Actions", title: "Unlock owner mode", run: () => (location.href = unlockUrl) },
    ];
  }, [os, state.lang, state.sound, state.fs, state.windows, owner]);

  const results = useMemo(() => {
    const time = query.match(/^\s*([01]?\d|2[0-3])[:.]([0-5]\d)\s*$/);
    if (time)
      return [
        {
          id: "clock",
          group: "Actions" as const,
          title: `Move the sun to ${time[1].padStart(2, "0")}:${time[2]}`,
          run: () => {
            stopTimelapse();
            skyClock.scrub(Number(time[1]) * 60 + Number(time[2]));
          },
        },
      ];
    // With nothing typed, show the front door only: apps and work.
    if (!query.trim()) return items.filter((i) => i.group === "Apps" || i.id.startsWith("work-"));
    const found = items.flatMap((item) => {
      const s = score(query, `${item.title} ${item.hint ?? ""}`);
      const extra = item.also?.toLowerCase().includes(query.toLowerCase().trim()) ? 60 : null;
      return s === null && extra === null ? [] : [{ item, s: Math.min(s ?? 999, extra ?? 999) }];
    });
    return found
      .sort((a, b) => a.s - b.s)
      .slice(0, 9)
      .map((f) => f.item);
  }, [items, query]) as Item[];

  useEffect(() => setIndex(0), [query]);
  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    document.getElementById(`spot-${results[index]?.id}`)?.scrollIntoView?.({ block: "nearest" });
  }, [index, results]);

  const close = () => os.dispatch({ type: "spotlight", open: false });
  const run = (item: Item) => {
    sound.playMechanicalClick();
    close();
    item.run();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") setIndex((i) => (i + 1) % Math.max(1, results.length));
    else if (e.key === "ArrowUp") setIndex((i) => (i - 1 + results.length) % Math.max(1, results.length));
    else if (e.key === "Enter" && results[index]) run(results[index]);
    else return;
    e.preventDefault();
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-start justify-center bg-black/25 px-4 pt-[max(env(safe-area-inset-top),16px)] md:pt-[14vh]" onPointerDown={close}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        initial={{ opacity: 0, y: -14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.12 } }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        onPointerDown={(e) => e.stopPropagation()}
        className="flex max-h-[calc(100dvh-32px)] w-full max-w-[620px] flex-col overflow-hidden rounded-xl bg-panel text-ink shadow-window md:max-h-[64vh]"
      >
        <label className="flex shrink-0 items-center gap-3.5 px-6 py-5">
          <Search size={22} className="shrink-0 text-sub" aria-hidden />
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search, or type a time like 18:30"
            aria-label="Search apps, work, files and actions"
            role="combobox"
            aria-expanded="true"
            aria-controls="spotlight-results"
            aria-activedescendant={results[index] ? `spot-${results[index].id}` : undefined}
            className="min-w-0 grow border-0 bg-transparent text-[20px] !outline-none placeholder:text-sub"
          />
        </label>
        <div id="spotlight-results" role="listbox" aria-label="Results" className="scroll-quiet min-h-0 overflow-y-auto px-2.5 pb-2.5">
          {results.length === 0 && <p className="m-0 px-3.5 pb-5 text-[16px] text-sub">Nothing by that name. The Terminal might know.</p>}
          {results.map((r, i) => (
            <button
              key={r.id}
              type="button"
              id={`spot-${r.id}`}
              role="option"
              aria-selected={i === index}
              tabIndex={-1}
              onPointerMove={() => setIndex(i)}
              onClick={() => run(r)}
              className={clsx("flex min-h-[46px] w-full items-center gap-3.5 rounded-md px-3.5 text-left text-[16px]", i === index && "bg-accent text-accent-ink")}
            >
              <span className="flex w-[30px] shrink-0 justify-center">
                {r.icon ?? <span aria-hidden className={clsx("size-2", i === index ? "bg-accent-ink" : "bg-sub", r.group === "Work" ? "rounded-none" : "rounded-full")} />}
              </span>
              <span className="grow truncate font-medium">{r.title}</span>
              <span className={clsx("shrink-0 text-[14px]", i !== index && "text-sub")}>{r.hint ?? (query ? r.group : "")}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
