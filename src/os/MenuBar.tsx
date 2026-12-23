"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { VolumeX, Volume2 } from "lucide-react";
import { appById } from "./apps";
import { FESTIVAL_GREETING } from "./festival";
import { useNow } from "./hooks";
import { playTimelapse } from "./Instrument";
import { Menu, type MenuEntry } from "./Menu";
import { snapWindow } from "./shortcuts";
import { topWindow, unlockUrl, useOS, type OSApi, type ThemePref } from "./state";
import { bangkokDate } from "./sun";
import { Logo } from "./ui";
import { VERSION } from "./version";

const REPO = "https://github.com/kittipan2206/kittipan-net";
const visit = (url: string) => () => void window.open(url, "_blank", "noopener");
const icons = (detail: string) => () => window.dispatchEvent(new CustomEvent("kos:icons", { detail }));

export const LIGHTS: { value: ThemePref; label: string }[] = [
  { value: "auto", label: "Follow the sun" },
  { value: "dawn", label: "Dawn" },
  { value: "day", label: "Day" },
  { value: "dusk", label: "Dusk" },
  { value: "night", label: "Night" },
];

export function lightItems(os: OSApi): MenuEntry[] {
  return [
    ...LIGHTS.map((l) => ({ label: l.label, checked: os.state.themePref === l.value, run: () => os.setTheme(l.value) })),
    { label: "Play a whole day", checked: false, keys: "⌥T", run: playTimelapse },
  ];
}

/** Right-click on the bare desktop. */
export function desktopItems(os: OSApi, x: number, y: number): MenuEntry[] {
  const make = (kind: "note" | "folder") => () => window.dispatchEvent(new CustomEvent("kos:new", { detail: { kind, x, y } }));
  return [
    { label: "New note", run: make("note") },
    { label: "New folder", run: make("folder") },
    "-",
    ...lightItems(os),
    "-",
    { label: "Clean up icons", run: icons("cleanup") },
    { label: "Desktop settings", run: () => os.open("settings") },
  ];
}

function menus(os: OSApi): { title: string; items: MenuEntry[] }[] {
  const { state, dispatch } = os;
  const top = topWindow(state.windows);
  const readme = Object.values(state.fs).find((f) => f.id === "seed-readme" && f.parent === null);
  return [
    {
      title: "kittipan OS",
      items: [
        { label: `Version ${VERSION}`, run: visit(`${REPO}/blob/main/CHANGELOG.md`) },
        { label: "Settings", run: () => os.open("settings") },
        { label: "Résumé", run: visit("/resume/") },
        "-",
        { label: "Start screensaver", run: () => window.dispatchEvent(new Event("kos:screensaver")) },
        { label: "Restart", run: () => dispatch({ type: "reboot", on: true }) },
      ],
    },
    {
      title: "View",
      items: [
        ...lightItems(os),
        "-",
        { label: "Moving wallpaper", checked: state.live, run: () => os.setPrefs({ live: !state.live }) },
        { label: "Apps on the desktop", checked: state.desktopApps, run: () => os.setPrefs({ desktopApps: !state.desktopApps }) },
        "-",
        { label: "Clean up icons", run: icons("cleanup") },
        { label: "Sort icons by name", run: icons("sort") },
      ],
    },
    {
      title: "Window",
      items: [
        { label: "Show all windows", keys: "⌥O", disabled: !top, run: () => dispatch({ type: "overview", on: true }) },
        "-",
        { label: "Left half", keys: "⌥[", disabled: !top, run: () => snapWindow(os, "left") },
        { label: "Right half", keys: "⌥]", disabled: !top, run: () => snapWindow(os, "right") },
        { label: top?.maximized ? "Restore size" : "Fill the screen", keys: "⌥↩", disabled: !top, run: () => top && dispatch({ type: "toggleMax", id: top.id }) },
        { label: "Minimize", keys: "⌥M", disabled: !top, run: () => top && dispatch({ type: "minimize", id: top.id }) },
        { label: "Close", keys: "⌥W", disabled: !top, run: () => top && os.close(top.id) },
        ...(state.windows.length ? (["-"] as MenuEntry[]) : []),
        ...state.windows.map((w) => ({ label: appById(w.id).title, checked: w.id === top?.id, run: () => os.open(w.id) })),
      ],
    },
    {
      title: "Help",
      items: [
        { label: "Keyboard shortcuts", keys: "⌥/", run: () => dispatch({ type: "shortcuts", open: true }) },
        ...(readme ? [{ label: "Read me", run: () => os.openItem(readme.id, "note") }] : []),
        { label: "What's new", run: visit(`${REPO}/blob/main/CHANGELOG.md`) },
        { label: "Source code", run: visit(REPO) },
      ],
    },
  ];
}

export function MenuBar() {
  const os = useOS();
  const { state } = os;
  const now = useNow(30_000);
  const [open, setOpen] = useState<{ i: number; x: number } | null>(null);
  const top = topWindow(state.windows);
  const list = menus(os);
  const owner = state.owner.status === "owner";
  const show = (i: number) => {
    const el = document.querySelectorAll<HTMLElement>("[data-menu-title]")[i];
    setOpen({ i, x: el.getBoundingClientRect().left });
  };
  const title = (i: number, className: string, children: React.ReactNode) => (
    <button
      key={i}
      type="button"
      data-menu-title
      aria-haspopup="menu"
      aria-expanded={open?.i === i}
      onPointerDown={() => (open?.i === i ? setOpen(null) : show(i))}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") && (e.preventDefault(), show(i))}
      onPointerEnter={() => open && open.i !== i && show(i)}
      className={clsx("flex h-7 items-center gap-2 rounded-sm px-2.5", open?.i === i && "bg-[color-mix(in_srgb,currentColor_14%,transparent)]", className)}
    >
      {children}
    </button>
  );

  return (
    <header className="absolute inset-x-0 top-0 z-[100] flex h-9 items-center justify-between gap-4 px-2.5 text-[14px] text-label [text-shadow:var(--label-shadow)]">
      <div className="flex items-center">
        {title(0, "font-bold", <><Logo size={16} /> kittipan OS</>)}
        {top && <span className="px-2.5 font-bold">{appById(top.id).title}</span>}
        {[1, 2, 3].map((i) => title(i, "font-medium", list[i].title))}
        {state.festival && <span className="px-2.5 font-medium">{FESTIVAL_GREETING[state.festival][state.lang]}</span>}
      </div>
      <div className="flex items-center font-medium">
        <button type="button" onClick={() => os.dispatch({ type: "spotlight", open: true })} className="flex h-7 items-center gap-1.5 px-2.5">
          Search <kbd className="font-sans">⌘K</kbd>
        </button>
        <LangSwitch />
        <button type="button" aria-label={state.sound ? "Turn sound off" : "Turn sound on"} aria-pressed={state.sound} onClick={() => os.setSound(!state.sound)} className="flex size-7 items-center justify-center">
          {state.sound ? <Volume2 size={16} aria-hidden /> : <VolumeX size={16} aria-hidden />}
        </button>
        {owner ? (
          <button type="button" onClick={os.lock} title="Lock owner mode" className="flex h-7 items-center gap-1.5 px-2.5">
            <span className="size-2 rounded-full bg-led" aria-hidden /> Owner
          </button>
        ) : (
          <a href={unlockUrl} className="flex h-7 items-center px-2.5 text-inherit no-underline">
            Unlock
          </a>
        )}
        <span className="min-w-[104px] px-2.5 text-right font-bold" suppressHydrationWarning>
          {now ? bangkokDate(now) : ""}
        </span>
      </div>
      {open && <Menu label={list[open.i].title} items={list[open.i].items} x={open.x} y={36} onClose={() => setOpen(null)} onSide={(d) => show((open.i + d + list.length) % list.length)} />}
    </header>
  );
}

export function LangSwitch({ className }: { className?: string }) {
  const { state, setLang } = useOS();
  return (
    <div role="group" aria-label="Content language" className={clsx("flex items-center", className)}>
      {(["en", "th"] as const).map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span aria-hidden>/</span>}
          <button type="button" aria-pressed={state.lang === l} onClick={() => setLang(l)} className={clsx("h-7 px-1.5 uppercase", state.lang === l ? "font-bold" : "font-medium opacity-75")}>
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}
