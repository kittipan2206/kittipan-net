import { OS } from "@/os/OS";
import { ld, personLd } from "@/config/structured";

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(personLd)} />
      <OS />
    </>
  );
}
