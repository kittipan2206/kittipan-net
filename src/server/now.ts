// The "Now" line: one small JSON value in Workers KV.
export interface Now {
  text: { en: string; th: string };
  updated: string;
}

export interface NowEnv {
  /** KV namespace binding; without it the site shows the text in src/config/profile.ts */
  NOW_KV?: { get(key: string): Promise<string | null>; put(key: string, value: string): Promise<void> };
}

export const NOW_KEY = "now";
const MAX = 160;

/** Accepts exactly { en, th }: short, single-line, not empty. Anything else is null. */
export function parseNow(body: unknown): Now["text"] | null {
  if (typeof body !== "object" || body === null) return null;
  const { en, th } = body as Record<string, unknown>;
  if (typeof en !== "string" || typeof th !== "string") return null;
  const clean = (s: string) => s.replace(/\s+/g, " ").trim();
  const text = { en: clean(en), th: clean(th) };
  return [text.en, text.th].every((s) => s.length > 0 && s.length <= MAX) ? text : null;
}
