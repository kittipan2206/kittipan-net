import type { Metadata } from "next";
import { Resume } from "./Resume";

const title = "Résumé of Kittipan Sankoh";
const description = "Software and mobile engineer in Bangkok: Flutter, Next.js, TypeScript.";

export const metadata: Metadata = { title, description, alternates: { canonical: "/resume/" }, openGraph: { title, description, url: "/resume/", images: ["/og.jpg"] } };

export default function Page() {
  return <Resume />;
}
