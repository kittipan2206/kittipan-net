// PUT /api/private/now: the owner changes the "Now" line everyone sees.
import { json, requireOwner, type AccessEnv } from "../../../src/server/access.ts";
import { NOW_KEY, parseNow, type Now, type NowEnv } from "../../../src/server/now.ts";

export async function onRequestPut({ request, env }: { request: Request; env: AccessEnv & NowEnv }): Promise<Response> {
  // The Access cookie travels on its own, so refuse writes started from any other site.
  if (request.headers.get("origin") !== new URL(request.url).origin) return json(403, { error: "wrong origin" });
  const owner = await requireOwner(request, env);
  if (owner instanceof Response) return owner;
  if (!env.NOW_KV) return json(503, { error: "Add the NOW_KV binding in Cloudflare first (docs/cloudflare-access.md)" });
  const text = parseNow(await request.json().catch(() => null));
  if (!text) return json(400, { error: "Both languages are needed, up to 160 characters each" });
  const now: Now = { text, updated: new Date().toISOString().slice(0, 10) };
  await env.NOW_KV.put(NOW_KEY, JSON.stringify(now));
  return json(200, now);
}
