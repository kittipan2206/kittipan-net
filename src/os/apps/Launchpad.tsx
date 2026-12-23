"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { useNowText, type NowNote } from "../hooks";
import { AppIcon } from "../icons";
import { unlockUrl, useOS } from "../state";
import { Key } from "../ui";

/** The owner's "what I'm doing now" line, saved to Cloudflare KV and shown on everyone's clock panel. */
function NowEditor() {
  const { notify } = useOS();
  const current = useNowText();
  const [draft, setDraft] = useState<NowNote["text"] | null>(null);
  const [busy, setBusy] = useState(false);
  const text = draft ?? current.text;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/private/now", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(text) });
      const body = (await res.json().catch(() => null)) as (NowNote & { error?: string }) | null;
      if (!res.ok || !body) return notify(body?.error ?? `Could not save (${res.status})`);
      window.dispatchEvent(new CustomEvent("kos:now", { detail: body }));
      setDraft(null);
      notify("Now is updated for everyone");
    } catch {
      notify("Could not reach the server");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="mt-9 max-w-[640px]">
      <h2 className="m-0 text-[20px] font-bold tracking-[-0.01em]">What I&apos;m doing now</h2>
      <p className="m-0 mt-1 text-[15px] text-sub">Shown to every visitor on the clock panel. Last changed {current.date("en")}.</p>
      {(["en", "th"] as const).map((l) => (
        <label key={l} className="mt-4 block">
          <span className="mb-1.5 block text-[15px] font-semibold">{l === "en" ? "English" : "ไทย"}</span>
          <input lang={l} required maxLength={160} value={text[l]} onChange={(e) => setDraft({ ...text, [l]: e.target.value })} className="field" />
        </label>
      ))}
      <Key type="submit" accent disabled={!draft || busy} className="mt-5 h-[46px] px-5 text-[16px]">
        {busy ? "Saving" : "Save"}
      </Key>
    </form>
  );
}

export function Launchpad() {
  const { state, probeOwner } = useOS();
  const { status, links, email, message } = state.owner;

  useEffect(() => {
    if (status === "unknown") probeOwner();
  }, [status, probeOwner]);

  if (status === "owner")
    return (
      <div className="px-6 pb-9 pt-2 wide:px-10">
        <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 wide:grid-cols-4">
          {(links ?? []).map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="key flex h-[124px] flex-col justify-between p-4">
                <span className="flex items-start justify-between">
                  <span className="font-dot text-[30px] font-extrabold leading-none">{l.code}</span>
                  <ArrowUpRight size={17} className="text-sub" aria-hidden />
                </span>
                <span>
                  <span className="block text-[16px] font-bold">{l.name}</span>
                  {l.sub && <span className="block truncate text-[14px] font-normal text-sub">{l.sub}</span>}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <NowEditor />
        <p className="m-0 mt-9 text-[14px] text-sub">Signed in{email ? ` as ${email}` : ""}. These links come from the server after a second identity check and are never part of the public page.</p>
      </div>
    );

  const checking = status === "checking" || status === "unknown";
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-8 pb-14 pt-6 text-center">
      <AppIcon id="launchpad" size={92} />
      <h1 className="m-0 mt-7 text-[28px] font-bold tracking-[-0.01em]">{checking ? "Checking who you are" : status === "error" ? "Signed in, but the check failed" : "This one is mine"}</h1>
      <p className="m-0 mt-2.5 max-w-[44ch] text-[16px] leading-relaxed text-sub">
        {status === "unconfigured"
          ? "Owner mode is not set up on this copy of the site."
          : "It holds the links to my own machines. They load only after Cloudflare confirms it's me, so there is nothing hidden in this page to find."}
      </p>
      {status === "error" && message && <code className="mt-4 max-w-[440px] break-words rounded-sm bg-card px-3 py-2 font-mono text-[13px]">{message}</code>}
      <div className="mt-7">
        {status === "error" ? (
          <Key onClick={probeOwner} className="h-[46px] px-5 text-[16px]">
            Try again
          </Key>
        ) : (
          !checking &&
          status !== "unconfigured" && (
            <a href={unlockUrl} className="key flex h-[46px] items-center px-5 text-[16px]">
              I&apos;m Kittipan
            </a>
          )
        )}
      </div>
    </div>
  );
}
