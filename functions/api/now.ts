// GET /api/now: public. 204 when nothing has been saved, so the page keeps its built-in text.
import { NOW_KEY, type NowEnv } from "../../src/server/now.ts";

export async function onRequestGet({ env }: { env: NowEnv }): Promise<Response> {
  const saved = await env.NOW_KV?.get(NOW_KEY).catch(() => null);
  if (!saved) return new Response(null, { status: 204 });
  return new Response(saved, { headers: { "content-type": "application/json", "cache-control": "public, max-age=60" } });
}
