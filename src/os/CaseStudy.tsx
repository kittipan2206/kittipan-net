"use client";

import { ArrowRight, Check, Link2 } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";
import { pick, profile, projects, type Lang, type Project } from "@/config/profile";
import { sound } from "@/lib/sound";
import { copyText } from "./actions";

/** The captures as they really look: a browser page running off the edge, with the phone in front. */
export function Shots({ project, className = "" }: { project: Project; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: project.ground }}>
      <img src={project.shots.wide} alt={`${project.name} on a desktop screen`} className="absolute left-[7%] top-[11%] h-[66%] w-auto max-w-none rounded-md shadow-[0_24px_60px_-18px_rgba(20,18,12,0.55)]" />
      <img
        src={project.shots.phone}
        alt={`${project.name} on a phone`}
        className="absolute bottom-0 right-[6%] h-[58%] w-auto rounded-t-[22px] border-[7px] border-b-0 border-[#171715] bg-[#171715] shadow-[0_24px_50px_-14px_rgba(20,18,12,0.6)]"
      />
    </div>
  );
}

/** One project, told once: used by the Projects window and by the page at /work/<id>/. */
export function CaseStudy({ project, lang, back, onOpen }: { project: Project; lang: Lang; back: ReactNode; onOpen?: (id: string, e: MouseEvent) => void }) {
  const [copied, setCopied] = useState(false);
  const next = projects[(projects.indexOf(project) + 1) % projects.length];
  const row = "grid grid-cols-[96px_1fr] gap-3";
  return (
    <article className="flex min-h-full flex-col wide:grid wide:grid-cols-[minmax(340px,5fr)_7fr]">
      <Shots project={project} className="aspect-[4/3] w-full shrink-0 wide:sticky wide:top-0 wide:order-2 wide:aspect-auto wide:h-[100cqh]" />
      <div className="flex flex-col px-6 pb-8 pt-6 wide:min-h-[100cqh] wide:px-10 wide:pt-7">
        <div className="text-[15px] font-medium text-sub">{back}</div>
        <h1 className="m-0 mt-4 text-balance text-[38px] font-bold leading-[1.06] tracking-[-0.02em] wide:text-[46px]">{project.name}</h1>
        <p className="m-0 mt-5 text-[17px] leading-relaxed">{pick(project.summary, lang)}</p>
        <ul className="m-0 mt-6 flex list-none flex-col gap-3 p-0 text-[16px] leading-relaxed text-sub">
          {project.points.map((pt) => (
            <li key={pt.en} className="flex gap-3">
              <span aria-hidden className="mt-[10px] size-[6px] shrink-0 bg-accent" />
              {pick(pt, lang)}
            </li>
          ))}
        </ul>
        <dl className="m-0 mt-7 flex flex-col gap-2.5 text-[15px] leading-relaxed">
          <div className={row}>
            <dt className="text-sub">{lang === "th" ? "ประเภท" : "What it is"}</dt>
            <dd className="m-0">{pick(project.kind, lang)}</dd>
          </div>
          <div className={row}>
            <dt className="text-sub">{lang === "th" ? "สร้างด้วย" : "Built with"}</dt>
            <dd className="m-0">{project.stack.join(", ")}</dd>
          </div>
          <div className={row}>
            <dt className="text-sub">{lang === "th" ? "ปี" : "Year"}</dt>
            <dd className="m-0">{project.year}</dd>
          </div>
        </dl>
        {project.shots.video && (
          <video src={project.shots.video} poster={project.shots.poster} controls muted loop playsInline preload="none" aria-label={`${project.name} walkthrough`} className="mt-7 aspect-video w-full rounded-md bg-lcd object-cover object-top" />
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-4 pt-9">
          {project.links.map((l) => (
            <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" onClick={() => sound.playMechanicalClick()} className="key key-accent flex h-[50px] items-center px-[22px] text-[16px]">
              {l.label}
            </a>
          ))}
          <button
            type="button"
            onClick={async () => {
              sound.playMechanicalClick();
              if (!(await copyText(`${profile.websiteUrl}/work/${project.id}/`))) return;
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
            className="link flex h-11 items-center gap-2 text-[16px]"
          >
            {copied ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
            <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
          </button>
        </div>
        {next !== project && (
          <a href={`/work/${next.id}/`} onClick={(e) => onOpen?.(next.id, e)} className="mt-7 flex items-center justify-between border-t border-line pt-5 text-[16px] font-semibold text-ink no-underline hover:text-sub">
            {lang === "th" ? "ถัดไป" : "Next"}: {next.name}
            <ArrowRight size={18} aria-hidden />
          </a>
        )}
      </div>
    </article>
  );
}
