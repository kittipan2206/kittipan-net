"use client";

import { ChevronLeft } from "lucide-react";
import { projectById } from "@/config/profile";
import { CaseStudy } from "@/os/CaseStudy";
import { PageShell, usePageLang } from "@/os/PageShell";

export function WorkPage({ slug }: { slug: string }) {
  const [lang, setLang] = usePageLang();
  const project = projectById(slug)!;
  return (
    <PageShell lang={lang} setLang={setLang} openIn={`/#projects/${slug}`}>
      <CaseStudy
        project={project}
        lang={lang}
        back={
          <a href="/#projects" className="-ml-1 inline-flex items-center gap-0.5 text-inherit no-underline hover:text-ink">
            <ChevronLeft size={17} aria-hidden /> {lang === "th" ? "ผลงานทั้งหมด" : "All work"}
          </a>
        }
      />
    </PageShell>
  );
}
