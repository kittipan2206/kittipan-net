"use client";

import type { MouseEvent } from "react";
import { archive, pick, profile, projects } from "@/config/profile";
import { sound } from "@/lib/sound";
import { downloadVCard } from "../actions";
import { useOS } from "../state";
import { Key } from "../ui";

export function About() {
  const { state, notify, openProject } = useOS();
  const { lang } = state;
  const [first, ...rest] = projects;
  const newest = [...archive].sort((a, b) => b.year.localeCompare(a.year))[0];
  const go = (id: string | null) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    sound.playMechanicalClick();
    openProject(id);
  };
  const row = "flex min-h-[54px] items-baseline gap-4 border-b border-line py-3.5 text-ink no-underline last:border-0 hover:text-sub";

  return (
    <div className="flex min-h-full flex-col wide:grid wide:h-full wide:grid-cols-[44.5%_1fr]">
      <div className="flex flex-col px-6 pb-8 pt-5 md:pt-14 wide:px-10 wide:pb-9 wide:pt-[13cqh]">
        <h1 className="m-0 text-[clamp(44px,14cqw,68px)] font-bold leading-[0.98] tracking-[-0.03em] wide:text-[clamp(48px,7.1cqw,68px)]">
          {profile.name.split(" ").map((w) => (
            <span key={w} className="block">
              {w}
            </span>
          ))}
        </h1>
        <p className="m-0 mt-7 max-w-[34ch] text-[19px] leading-[1.55]">{pick(profile.statement, lang)}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-[22px] gap-y-3">
          <Key
            accent
            className="h-[50px] px-[22px] text-[16px]"
            onClick={() => {
              downloadVCard();
              sound.playSuccessChime();
              notify("Contact saved to your downloads");
            }}
          >
            Save contact
          </Key>
          <a href={`mailto:${profile.email}`} className="link text-[16px]">
            {profile.email}
          </a>
        </div>
        <p className="m-0 mt-auto max-w-[40ch] pt-9 text-[15px] leading-relaxed text-sub">
          {pick(profile.tools, lang)}{" "}
          <a href="/resume/" className="link whitespace-nowrap">
            {lang === "th" ? "ดูเรซูเม่" : "See the résumé"}
          </a>
        </p>
      </div>

      <div className="flex min-h-0 flex-col">
        <a href={`/work/${first.id}/`} onClick={go(first.id)} className="group flex min-h-0 grow flex-col text-ink no-underline">
          <span className="block h-[260px] min-h-0 overflow-hidden wide:h-auto wide:grow wide:rounded-tr-lg">
            <img
              src={first.shots.wide}
              alt={`${first.name}, home page`}
              className="block size-full origin-top-left object-cover object-left-top transition-transform duration-700 [transition-timing-function:var(--ease)] group-hover:scale-[1.03]"
            />
          </span>
          <span className="flex shrink-0 flex-col gap-1 px-6 pt-6 wide:px-8">
            <span className="text-[24px] font-bold leading-snug tracking-[-0.01em]">{first.name}</span>
            <span className="max-w-[46ch] text-[16px] leading-relaxed text-sub">{pick(first.line, lang)}</span>
          </span>
        </a>
        <div className="shrink-0 px-6 pb-6 pt-5 wide:px-8 wide:pb-5">
          {rest.map((p) => (
            <a key={p.id} href={`/work/${p.id}/`} onClick={go(p.id)} className={row}>
              <span className="shrink-0 text-[16px] font-bold">{p.name}</span>
              <span className="grow text-[15px] text-sub">{pick(p.line, lang)}</span>
              <span className="text-[15px] text-sub">{p.year}</span>
            </a>
          ))}
          <a href={newest.url} target="_blank" rel="noopener noreferrer" className={row}>
            <span className="shrink-0 text-[16px] font-bold">{newest.name}</span>
            <span className="grow text-[15px] text-sub">{pick(newest.note, lang)}</span>
            <span className="text-[15px] text-sub">{newest.year}</span>
          </a>
          <a href="/#projects" onClick={go(null)} className={row}>
            <span className="shrink-0 text-[16px] font-bold">{lang === "th" ? "ผลงานทั้งหมด" : "All work"}</span>
            <span className="grow text-[15px] text-sub">{lang === "th" ? `อีก ${archive.length - 1} งานในหน้า Projects` : `${archive.length - 1} more in Projects`}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
