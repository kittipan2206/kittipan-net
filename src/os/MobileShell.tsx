"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, Lock, LockOpen, Search } from "lucide-react";
import { clsx } from "clsx";
import { pick, projects } from "@/config/profile";
import { sound } from "@/lib/sound";
import { LISTED, appById } from "./apps";
import { BangkokSky } from "./BangkokSky";
import { FESTIVAL_GREETING } from "./festival";
import { FestivalLayer } from "./FestivalLayer";
import { AppIcon } from "./icons";
import { Instrument } from "./Instrument";
import { LangSwitch } from "./MenuBar";
import { unlockUrl, useOS } from "./state";
import { Logo } from "./ui";
import { VIEWS } from "./views";

export function MobileShell() {
  const { state, open, openProject, closeTop, dispatch, lock } = useOS();
  const pull = useRef<{ y: number; fired: boolean } | null>(null);
  const app = state.mobileApp ? appById(state.mobileApp) : null;
  const View = app ? VIEWS[app.id] : null;
  const owner = state.owner.status === "owner";
  const featured = projects[0];
  const search = () => {
    sound.playMechanicalClick();
    dispatch({ type: "spotlight", open: true });
  };

  return (
    <div className="wallpaper fixed inset-0 overflow-hidden md:hidden">
      <BangkokSky />
      <FestivalLayer />
      <div
        // Pull down from the top of the home screen to search, like iOS.
        onTouchStart={(e) => {
          pull.current = e.currentTarget.scrollTop <= 0 ? { y: e.touches[0].clientY, fired: false } : null;
        }}
        onTouchMove={(e) => {
          const p = pull.current;
          if (!p || p.fired || e.touches[0].clientY - p.y < 90) return;
          p.fired = true;
          search();
        }}
        onTouchEnd={() => (pull.current = null)}
        className="scroll-quiet relative flex h-full flex-col gap-3.5 overflow-y-auto overscroll-contain px-[18px] pb-[110px] pt-[env(safe-area-inset-top)]"
      >
        <header className="flex h-[50px] shrink-0 items-center justify-between text-label [text-shadow:var(--label-shadow)]">
          <span className="flex items-center gap-2 text-[16px] font-bold">
            <Logo size={20} />
            {state.festival ? FESTIVAL_GREETING[state.festival][state.lang] : "kittipan OS"}
          </span>
          <span className="flex items-center">
            <LangSwitch className="text-[15px] [&_button]:h-11 [&_button]:px-2" />
            {owner ? (
              <button type="button" onClick={lock} aria-label="Lock owner mode" className="-mr-3 flex size-11 items-center justify-center">
                <LockOpen size={18} aria-hidden />
              </button>
            ) : (
              <a href={unlockUrl} aria-label="Unlock owner mode" className="-mr-3 flex size-11 items-center justify-center text-inherit">
                <Lock size={18} aria-hidden />
              </a>
            )}
          </span>
        </header>

        <Instrument compact />

        <a
          href={`/work/${featured.id}/`}
          onClick={(e) => {
            e.preventDefault();
            sound.playMechanicalClick();
            openProject(featured.id);
          }}
          className="block shrink-0 overflow-hidden rounded-xl bg-panel text-ink no-underline shadow-window"
        >
          <img src={featured.shots.wide} alt="" className="block aspect-[354/156] w-full object-cover object-top" />
          <span className="flex flex-col gap-0.5 px-[18px] pb-4 pt-3.5">
            <span className="text-[18px] font-bold leading-snug">{featured.name}</span>
            <span className="text-[15px] leading-snug text-sub">{pick(featured.line, state.lang)}</span>
          </span>
        </a>

        <nav aria-label="Apps" className="grid grid-cols-4 gap-x-2 gap-y-[18px] pt-1.5">
          {LISTED.filter((a) => owner || !a.ownerOnly).map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                sound.playMechanicalClick();
                open(a.id);
              }}
              className="grid-item flex flex-col items-center gap-2 text-label"
            >
              <AppIcon id={a.id} size={62} unlocked={owner} />
              <span className="text-[13px] font-semibold [text-shadow:var(--label-shadow)]">{a.title}</span>
            </button>
          ))}
        </nav>
      </div>

      <button
        type="button"
        onClick={search}
        className="absolute inset-x-[18px] bottom-[max(env(safe-area-inset-bottom),20px)] flex h-[54px] items-center gap-3 rounded-xl bg-panel px-5 text-[16px] text-sub shadow-window"
      >
        <Search size={18} aria-hidden />
        {state.lang === "th" ? "ค้นหาแอป ผลงาน หรือคำสั่ง" : "Search apps, work and actions"}
      </button>

      <AnimatePresence>
        {app && View && (
          <motion.div
            key={app.id}
            role="dialog"
            aria-modal="true"
            aria-label={app.title}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className={clsx("absolute inset-0 z-[120] flex flex-col pt-[env(safe-area-inset-top)]", app.id === "terminal" ? "bg-[#10110e] text-[#efece4]" : "bg-panel text-ink")}
          >
            <header className="flex h-[52px] shrink-0 items-center justify-between px-2 text-[16px]">
              <button type="button" onClick={closeTop} className="flex h-11 w-20 items-center gap-0.5 font-medium">
                <ChevronLeft size={20} aria-hidden />
                Home
              </button>
              <span className="font-bold">{app.title}</span>
              <span className="w-20" />
            </header>
            <div className={clsx("pane scroll-quiet min-h-0 grow", app.id === "terminal" ? "overflow-hidden" : "overflow-y-auto")}>
              <View />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
