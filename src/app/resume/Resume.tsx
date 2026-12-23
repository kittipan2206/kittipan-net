"use client";

import type { ReactNode } from "react";
import { archive, pick, profile, projects } from "@/config/profile";
import { PageShell, usePageLang } from "@/os/PageShell";
import { Key } from "@/os/ui";

const bare = (url: string) => url.replace(/^(https?:\/\/(www\.)?|mailto:)/, "").replace(/\/$/, "");

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid gap-x-8 gap-y-3 border-t border-line py-6 wide:grid-cols-[136px_1fr] print:grid-cols-[110px_1fr] print:py-4">
    <h2 className="m-0 text-[18px] font-bold leading-snug print:text-[12pt]">{title}</h2>
    <div className="flex flex-col gap-5 print:gap-3">{children}</div>
  </section>
);

/** One printable page, from the same facts as the rest of the site. */
export function Resume() {
  const [lang, setLang] = usePageLang();
  const th = lang === "th";
  const links = [{ label: "Web", url: profile.websiteUrl }, ...profile.links.filter((l) => l.id !== "facebook")];
  return (
    <PageShell lang={lang} setLang={setLang} openIn="/">
      <article className="mx-auto max-w-[780px] px-6 pb-16 pt-8 text-[16px] leading-relaxed print:max-w-none print:p-0 print:text-[10.5pt] print:leading-normal">
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pb-8 print:pb-5">
          <div>
            <h1 className="m-0 text-[44px] font-bold leading-[1.05] tracking-[-0.025em] print:text-[26pt]">{profile.name}</h1>
            <p className="m-0 mt-2 text-[18px] text-sub print:text-[12pt]">
              {pick(profile.role, lang)}, {pick(profile.location, lang)}
            </p>
          </div>
          <Key accent className="h-[46px] px-5 text-[16px] print:hidden" onClick={() => window.print()}>
            {th ? "พิมพ์หรือบันทึก PDF" : "Print or save as PDF"}
          </Key>
        </header>
        <Section title={th ? "ติดต่อ" : "Contact"}>
          <ul className="m-0 grid list-none gap-x-6 gap-y-1 p-0 roomy:grid-cols-2 print:grid-cols-2">
            {links.map((l) => (
              <li key={l.url}>
                <a href={l.url} className="link !font-normal">
                  {bare(l.url)}
                </a>
              </li>
            ))}
          </ul>
        </Section>
        <Section title={th ? "เกี่ยวกับ" : "About"}>
          <p className="m-0">{pick(profile.statement, lang)}</p>
        </Section>
        <Section title={th ? "ความถนัด" : "What I do"}>
          {profile.domains.map((d) => (
            <div key={d.badge}>
              <h3 className="m-0 text-[16px] font-bold print:text-[10.5pt]">{pick(d.title, lang)}</h3>
              <p className="m-0 text-sub">{pick(d.description, lang)}</p>
            </div>
          ))}
          <p className="m-0">{profile.stack.join(", ")}</p>
        </Section>
        <Section title={th ? "ผลงาน" : "Work"}>
          {projects.map((p) => (
            <div key={p.id} className="break-inside-avoid">
              <h3 className="m-0 flex items-baseline justify-between gap-4 text-[16px] font-bold print:text-[10.5pt]">
                <a href={`${profile.websiteUrl}/work/${p.id}/`} className="link !font-bold">
                  {p.name}
                </a>
                <span className="font-normal text-sub">{p.year}</span>
              </h3>
              <p className="m-0 mt-1">{pick(p.summary, lang)}</p>
              <p className="m-0 mt-1 text-sub">{p.stack.join(", ")}</p>
            </div>
          ))}
        </Section>
        <Section title={th ? "งานก่อนหน้า" : "Earlier"}>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {[...archive].sort((a, b) => b.year.localeCompare(a.year)).map((a) => (
              <li key={a.name} className="flex justify-between gap-4">
                <span>
                  <a href={a.url} className="link">
                    {a.name}
                  </a>{" "}
                  <span className="text-sub">{pick(a.note, lang)}</span>
                </span>
                <span className="text-sub">{a.year}</span>
              </li>
            ))}
          </ul>
        </Section>
      </article>
    </PageShell>
  );
}
