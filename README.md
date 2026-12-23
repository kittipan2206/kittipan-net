# kittipan OS

kittipan.net — a personal operating system in the browser. Guests explore the work, the desktop and a few toys; the owner unlocks private apps through Cloudflare Access.

- A Bangkok skyline drawn in code and lit by the real sun. Drag the sun to change the hour.
- Desktop: draggable windows + dock. Mobile: home screen + full-screen apps.
- `⌘K` Spotlight, a real Terminal (`help`), TH/EN content, sound off by default.
- Plain pages for search and sharing: `/work/<id>/` and `/resume/`.
- Static export on Cloudflare Pages + Pages Functions. Runs at 0 THB/month.

Spec and design decisions: [`PROMPT.md`](PROMPT.md). Owner-mode setup: [`docs/cloudflare-access.md`](docs/cloudflare-access.md).

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # sun, sky, beat links, terminal, desktop, server checks
npm run build    # static export → out/
npm run release -- minor   # bump version, date CHANGELOG, tag
```

Content lives in `src/config/profile.ts` (public only — this repo is public).

## Deploy (Cloudflare Pages)

- Build command: `npm run build`
- Output directory: `out`
- Functions: picked up automatically from `functions/`
