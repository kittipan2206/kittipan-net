import { profile, projects } from "./profile";

const person = {
  "@type": "Person",
  "@id": `${profile.websiteUrl}/#person`,
  name: profile.name,
  jobTitle: profile.role.en,
  url: profile.websiteUrl,
  email: `mailto:${profile.email}`,
  address: { "@type": "PostalAddress", addressLocality: "Bangkok", addressCountry: "TH" },
  sameAs: profile.links.filter((l) => l.url.startsWith("http")).map((l) => l.url),
  knowsAbout: profile.stack,
};

export const personLd = { "@context": "https://schema.org", ...person };

export const workLd = (id: string) => {
  const p = projects.find((x) => x.id === id)!;
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: p.name,
    description: p.summary.en,
    dateCreated: p.year,
    url: `${profile.websiteUrl}/work/${p.id}/`,
    image: `${profile.websiteUrl}${p.shots.wide}`,
    author: person,
  };
};

/** Safe to inline: "<" can't close the script tag early. */
export const ld = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
