"use client";

import { useState, type MouseEvent } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { clsx } from "clsx";
import { sound } from "@/lib/sound";
import { APPS, LISTED, type AppId } from "./apps";
import { BangkokSky } from "./BangkokSky";
import { BootReveal, Reboot } from "./Boot";
import { Cursor } from "./Cursor";
import { DesktopIcons } from "./DesktopIcons";
import { FestivalLayer } from "./FestivalLayer";
import { useIsMobile } from "./hooks";
import { AppIcon } from "./icons";
import { Instrument } from "./Instrument";
import { Menu } from "./Menu";
import { MenuBar, desktopItems } from "./MenuBar";
import { MobileShell } from "./MobileShell";
import { Screensaver } from "./Screensaver";
import { SHORTCUTS, useShortcuts } from "./shortcuts";
import { Spotlight } from "./Spotlight";
import { OSProvider, topWindow, useOS, useOSStore } from "./state";
import { Modal } from "./ui";
import { VIEWS } from "./views";
import { Window } from "./Window";

function Dock() {
  const { state, open, dispatch } = useOS();
  const top = topWindow(state.windows);
  // Notes, folders and pictures join the dock while they are open, so a minimized one has somewhere to live.
  const documents = APPS.filter((a) => a.viewer && state.windows.some((w) => w.id === a.id));
  const item = (id: AppId, title: string) => {
    const win = state.windows.find((w) => w.id === id);
    return (
      <button
        key={id}
        type="button"
        aria-label={title}
        data-dock-key={id}
        onClick={() => {
          sound.playMechanicalClick();
          if (win && top?.id === id) dispatch({ type: "minimize", id });
          else open(id);
        }}
        className="dock-item group relative flex h-[62px] w-[52px] flex-col items-center justify-between"
      >
        <span className="flex h-[52px] items-center">
          <AppIcon id={id} size={id === "trash" || documents.some((d) => d.id === id) ? 44 : 52} unlocked={state.owner.status === "owner"} />
        </span>
        <span aria-hidden className={clsx("h-[3px] rounded-full transition-all duration-300", win ? (top?.id === id ? "w-3.5 bg-accent" : "w-[5px] bg-current opacity-50") : "w-0")} />
        <span className="pointer-events-none absolute -top-[42px] whitespace-nowrap rounded-sm bg-panel px-2.5 py-1 text-[13px] font-semibold text-ink opacity-0 shadow-window transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
          {title}
        </span>
      </button>
    );
  };
  return (
    <nav aria-label="Dock" className="absolute bottom-3.5 left-1/2 z-[90] flex -translate-x-1/2 gap-3.5 rounded-[22px] bg-bar px-4 pb-1.5 pt-3 text-label backdrop-blur-xl backdrop-saturate-150">
      {LISTED.map((a) => item(a.id, a.title))}
      {documents.length > 0 && <span aria-hidden className="mx-0.5 h-[52px] w-px bg-current opacity-20" />}
      {documents.map((a) => item(a.id, a.title))}
    </nav>
  );
}

function DesktopShell() {
  const os = useOS();
  const { state, dispatch } = os;
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const visible = state.windows.filter((w) => !w.minimized);
  const minimized = state.windows.filter((w) => w.minimized).map((w) => w.id);
  const front = topWindow(state.windows)?.id;

  // Right-click on bare desktop only; windows, the instrument and bars keep the browser menu.
  const onContextMenu = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("section, aside, nav, header, input, a, dialog, [role=menu]")) return;
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY });
  };

  return (
    <div className="wallpaper fixed inset-0 hidden overflow-hidden md:block" onContextMenu={onContextMenu}>
      <BangkokSky />
      <FestivalLayer />
      <MenuBar />
      <div className={clsx("transition-opacity duration-300", state.overview && "pointer-events-none opacity-0")}>
        <DesktopIcons />
        <aside aria-label="Bangkok now" className="absolute right-6 top-[54px] z-[5] hidden w-[304px] xl:block">
          <Instrument />
        </aside>
      </div>
      {state.overview && (
        <button type="button" aria-label="Close window overview" onClick={() => dispatch({ type: "overview", on: false })} className="absolute inset-0 z-[8] cursor-default bg-black/25" />
      )}
      <main>
        <AnimatePresence custom={minimized} initial={false}>
          {visible.map((w, index) => {
            const View = VIEWS[w.id];
            return (
              <Window key={w.id} win={w} focused={w.id === front} slot={state.overview ? { index, count: visible.length } : null}>
                <View />
              </Window>
            );
          })}
        </AnimatePresence>
      </main>
      <Dock />
      {menu && <Menu label="Desktop" x={menu.x} y={menu.y} items={desktopItems(os, menu.x, menu.y)} onClose={() => setMenu(null)} />}
    </div>
  );
}

function Shortcuts() {
  const { dispatch } = useOS();
  return (
    <Modal label="Keyboard shortcuts" onClose={() => dispatch({ type: "shortcuts", open: false })} className="w-[min(560px,calc(100vw-32px))]">
      <div className="rounded-lg bg-panel px-9 pb-8 pt-7 shadow-window">
        <h2 className="m-0 text-[24px] font-bold tracking-[-0.01em]">Keyboard shortcuts</h2>
        <dl className="m-0 mt-4 grid grid-cols-[auto_1fr] items-baseline gap-x-7 gap-y-2.5 text-[15px]">
          {SHORTCUTS.map((s) => (
            <div key={s.keys} className="contents">
              <dt className="font-semibold">{s.keys}</dt>
              <dd className="m-0 text-sub">{s.what}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 mt-5 text-[14px] text-sub">⌥ is Alt on Windows and Linux, and ⌘ is Ctrl.</p>
      </div>
    </Modal>
  );
}

function Toast() {
  const { state } = useOS();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[108px] z-[160] flex justify-center px-4">
      <AnimatePresence>
        {state.toast && (
          <motion.div
            key={state.toast.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-md bg-ink px-4 py-2.5 text-[15px] font-medium text-panel shadow-window"
          >
            {state.toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function OS() {
  const os = useOSStore();
  const { state } = os;
  const mobile = useIsMobile();
  useShortcuts(os);

  return (
    <OSProvider value={os}>
      <MotionConfig reducedMotion={state.motion === "reduced" ? "always" : "user"}>
        {mobile !== true && <DesktopShell />}
        {mobile !== false && <MobileShell />}
        <AnimatePresence>{state.spotlight && <Spotlight />}</AnimatePresence>
        {state.shortcuts && <Shortcuts />}
        <Toast />
        <Screensaver />
        <Cursor />
        {state.rebooting && <Reboot />}
        <BootReveal />
      </MotionConfig>
    </OSProvider>
  );
}
