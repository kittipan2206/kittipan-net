// GET /api/private/launchpad: the owner's links. They live in the LAUNCHPAD_LINKS secret, never in this public repo.
import { json, requireOwner, type AccessEnv } from "../../../src/server/access.ts";

interface Env extends AccessEnv {
  LAUNCHPAD_LINKS?: string; // JSON: [{ "code": "HA", "name": "Home Assistant", "sub": "…", "url": "https://…" }]
}

export async function onRequestGet({ request, env }: { request: Request; env: Env }): Promise<Response> {
  const owner = await requireOwner(request, env);
  if (owner instanceof Response) return owner;
  try {
    return json(200, { email: owner.email ?? null, links: JSON.parse(env.LAUNCHPAD_LINKS ?? "[]") });
  } catch {
    return json(500, { error: "LAUNCHPAD_LINKS is not valid JSON" });
  }
}
