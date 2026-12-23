import type { Metadata } from "next";
import { projectById, projects } from "@/config/profile";
import { ld, workLd } from "@/config/structured";
import { WorkPage } from "./WorkPage";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map((p) => ({ slug: p.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = projectById((await params).slug)!;
  const title = `${p.name} by Kittipan Sankoh`;
  const images = [{ url: p.shots.wide, alt: p.name }];
  return {
    title,
    description: p.summary.en,
    alternates: { canonical: `/work/${p.id}/` },
    openGraph: { type: "article", url: `/work/${p.id}/`, siteName: "kittipan OS", title, description: p.summary.en, images },
    twitter: { card: "summary_large_image", title, description: p.summary.en, images },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(workLd(slug))} />
      <WorkPage slug={slug} />
    </>
  );
}
