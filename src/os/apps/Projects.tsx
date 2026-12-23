"use client";

import type { MouseEvent } from "react";
import { ChevronLeft } from "lucide-react";
import { archive, pick, profile, projectById, projects } from "@/config/profile";
import { sound } from "@/lib/sound";
import { CaseStudy, Shots } from "../CaseStudy";
import { useOS } from "../state";

export function Projects() {
  const { state, openProject } = useOS();
  const { lang } = state;
  const current = projectById(state.project);
  // Real addresses for new tabs and crawlers; a plain click stays inside the OS.
  const go = (id: string | null, e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    sound.playMechanicalClick();
    openProject(id);
  };

  if (current)
    return (
      <CaseStudy
        key={current.id}
        project={current}
        lang={lang}
        onOpen={go}
        back={
          <a href="/#projects" onClick={(e) => go(null, e)} className="-ml-1 inline-flex items-center gap-0.5 text-inherit no-underline hover:text-ink">
            <ChevronLeft size={17} aria-hidden /> {lang === "th" ? "ผลงานทั้งหมด" : "All work"}
          </a>
        }
      />
    );

  return (
    <div className="px-6 pb-9 pt-3 wide:px-10">
      <h1 className="m-0 text-[38px] font-bold tracking-[-0.02em] wide:text-[46px]">{lang === "th" ? "ผลงาน" : "Work"}</h1>
      <div className="mt-6 grid gap-x-7 gap-y-9 wide:grid-cols-[7fr_5fr]">
        {projects.map((p) => (
          <a key={p.id} href={`/work/${p.id}/`} onClick={(e) => go(p.id, e)} className="group block text-ink no-underline">
            <Shots project={p} className="h-[250px] rounded-lg transition-transform duration-500 [transition-timing-function:var(--ease)] group-hover:scale-[1.012] wide:h-[320px]" />
            <h2 className="m-0 mt-4 text-[22px] font-bold tracking-[-0.01em]">{p.name}</h2>
            <p className="m-0 mt-1 max-w-[46ch] text-[16px] leading-relaxed text-sub">{pick(p.line, lang)}</p>
          </a>
        ))}
      </div>
      <h2 className="m-0 mt-12 text-[22px] font-bold tracking-[-0.01em]">{lang === "th" ? "งานก่อนหน้า" : "Earlier"}</h2>
      <ul className="m-0 mt-2 list-none p-0">
        {[...archive].sort((a, b) => b.year.localeCompare(a.year)).map((a) => (
          <li key={a.name} className="border-b border-line last:border-0">
            <a href={a.url} target="_blank" rel="noopener noreferrer" className="flex flex-wrap items-baseline gap-x-4 py-3.5 text-ink no-underline hover:text-sub">
              <span className="text-[16px] font-semibold">{a.name}</span>
              <span className="grow text-[15px] text-sub">{pick(a.note, lang)}</span>
              <span className="text-[15px] text-sub">{a.year}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="m-0 mt-7 max-w-[60ch] text-[15px] leading-relaxed text-sub">
        {lang === "th" ? "งานลูกค้าและโปรเจกต์ส่วนตัวไม่ได้แสดงที่นี่ อยากคุยเรื่องไหนทักมาได้ที่ " : "Client work and private projects are not listed here. To hear about them, write to "}
        <a href={`mailto:${profile.email}`} className="link">
          {profile.email}
        </a>
      </p>
    </div>
  );
}
