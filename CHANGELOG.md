# Changelog

Versions follow [SemVer](https://semver.org). `package.json` is the source of truth; the version shows in Settings, `version` and `neofetch`.
Add entries under **Unreleased** as you work, then run `npm run release -- <patch|minor|major>`.

## [Unreleased]

## [4.0.0] - 2026-12-23

### Added
- Bangkok skyline wallpaper drawn in code: MahaNakhon, Baiyoke, Wat Arun and the Rama VIII bridge, with clouds, trains, stars, the real moon phase, and rain when it rains.
- Drag the sun on the clock panel to see any hour, or play a whole day as a time-lapse.
- Case studies for each project, also as plain pages at `/work/<id>/` that search engines and link previews can read.
- Printable résumé at `/resume/`.
- Beat: a 16-step drum machine whose patterns are shared as a link.
- Booth: a dot-matrix photo booth. The camera picture never leaves the tab.
- Window overview, half-screen snapping, keyboard shortcuts and a shortcut list.
- Quick Look: select a file and press Space.
- Air quality (PM2.5) next to the weather.
- Spotlight finds work and files, and takes a time such as `18:30`.
- Terminal: `sun`, `timelapse`, `windows`, `resume`.
- The owner can edit the "Now" line from Launchpad (needs the `NOW_KV` binding, see `docs/cloudflare-access.md`).
- Sitemap, robots.txt and structured data.

### Changed
- New visual design: larger type, calmer windows, solid app icons, one clock panel instead of three widgets.
- About opens with real work instead of a list of skills.
- On phones the browser's Back button closes an app.
- Desktop icons start on the left with files first. Saved icon and window positions from 3.x are reset once.

### Fixed
- Minimized notes, folders and images had no way back from the dock.
- The service worker could fail to save a page for offline use.

### Removed
- Unused packages `canvas-confetti` and `tailwind-merge`.

## [3.2.0] - 2026-09-27

### Added
- Files on the desktop: notes (`.txt`), folders and images, stored only in the visitor's browser.
- Starter files you can delete right away: `readme.txt`, `todo.txt`, `kittipan-os-v2.jpg` and an `Old site` folder with a bit of lore.
- Notes app (autosave, rename, word count), Folder window (new note/folder, move to desktop, delete), Preview for images.
- Right-click desktop → New Note / New Folder (lands where you clicked, name ready to type). Right-click an icon → Open / Rename / Move to Trash. F2 renames.
- Drag files onto a folder to move them in.
- Real Trash: files go in and stay until you Put Back, Delete Now or Empty Trash (with confirmation). Folders take their contents with them. Apps still bounce back.
- Terminal: `ls files`, `cat`, `rm` (to Trash), `touch`.
- Settings → Reset desktop & files.


## [3.1.0] - 2026-09-27

### Added
- Arrange the desktop: drag icons anywhere; they snap to a grid with a springy landing and a dashed drop target, tilt with drag speed, and the layout is remembered.
- Marquee selection on empty desktop and ⌘/Shift-click to select several icons, then move them together.
- Single click selects, double-click (or Enter) opens — like a real desktop. The dock still opens on one click.
- Trash: drag icons onto it (it lights up and wiggles), they get swallowed with a crunch… and pop back out with a quip. Delete/Backspace works too. Double-click Trash to see every escape attempt.
- Right-click desktop: "Clean up icons" and "Sort icons by name".


## [3.0.1] - 2026-09-27

### Fixed
- Cursor was invisible on light themes: the white blend-mode dot sat inside an isolated layer, so it never inverted.
  The pointer is now a real OS cursor image (dark square, white outline): drawn by the system with zero lag and readable on any background.
- Clickable elements get their own cursor (framed square); text fields and resize edges keep the system cursor.
- Focus brackets only appear when locked onto something clickable, with a contrast halo per theme; disabled under forced colors.


## [3.0.0] - 2026-09-27 — "Tactile"

### Added
- Hard shadows follow the real sun: they fall one way at dawn, straight down at noon, the other way at dusk.
- LCD realism: unlit "8" segments behind digits, pixel-row texture, backlight glow that changes with the time of day.
- Windows power on and off like a CRT (bright line → full frame, and back).
- Thai calendar: Songkran water drops on the glass, Loy Krathong lanterns, New Year dot-matrix fireworks, plus a greeting in the menu bar. Preview with `festival <name>` in Terminal.
- Snake on the LCD dot grid (`play snake`, Spotlight, right-click menu, mobile grid). Keyboard, swipe or on-screen keys; high score saved.
- Installable app (PWA): manifest, icons, offline after first visit, app shortcuts; "Install" in Settings and Spotlight.
- Industrial cursor: exact square dot + focus-bracket reticle on a spring that wraps buttons; click bursts. Mouse only; setting to use the system cursor.
- Springy hover on keys (lift + settle, icon nudge) and smooth scrolling.


## [2.1.0] - 2026-09-27

### Added
- Resize windows from any edge or corner; drag a maximized window to restore it.
- Snap windows: drag to the left/right edge for half screen, to the top for full screen.
- Minimize and restore animate into and out of the dock.
- Window layout is remembered between visits.
- Desktop right-click menu (apps, lighting, live wallpaper, screensaver, reboot).
- Projects app with case studies and demo videos for public work.
- Screensaver: floating dot-matrix clock after idle time.
- Live wallpaper: stars at night, drifting clouds by day, real rain when it rains in Bangkok.
- Terminal: Tab completion, `version`, `changelog`, `screensaver`.
- Mobile: pull down on the home screen to open Spotlight.
- Settings: accent color, wallpaper style, live wallpaper, screensaver timer, version info.
- Version system: build-time version, commit and date; `npm run release`.

### Fixed
- Owner mode accepts `ACCESS_TEAM_DOMAIN` with or without `https://` / trailing slash.
- Launchpad shows the actual error instead of silently returning to the lock screen.

## [2.0.0] - 2026-09-27

### Added
- kittipan OS: adaptive browser OS with windows, dock, widgets and a mobile home screen.
- Industrial keycap design system and dot-matrix mark.
- Lighting that follows the real sun over Bangkok.
- About, Contact, Terminal, Settings, Launchpad apps; `⌘K` Spotlight; TH/EN content.
- Owner mode behind Cloudflare Access with a JWT-verified Pages Function.
