export type AppId =
  | "about"
  | "projects"
  | "terminal"
  | "contact"
  | "beat"
  | "booth"
  | "snake"
  | "settings"
  | "launchpad"
  | "trash"
  | "notes"
  | "folder"
  | "preview";

export interface AppMeta {
  id: AppId;
  title: string;
  /** what the thing is called as a file: Terminal, the Trash and the "you can't delete me" jokes use it */
  file: string;
  /** preferred window size on desktop; placement is worked out from the screen (see frameFor in state.tsx) */
  size: { w: number; h: number };
  ownerOnly?: boolean;
  /** opened through a file or the desktop, never listed as an app */
  viewer?: boolean;
}

export const APPS: AppMeta[] = [
  { id: "about", title: "About", file: "about.app", size: { w: 960, h: 736 } },
  { id: "projects", title: "Projects", file: "projects.app", size: { w: 1120, h: 760 } },
  { id: "terminal", title: "Terminal", file: "terminal", size: { w: 780, h: 500 } },
  { id: "contact", title: "Contact", file: "contact.app", size: { w: 760, h: 500 } },
  { id: "beat", title: "Beat", file: "beat.app", size: { w: 800, h: 520 } },
  { id: "booth", title: "Booth", file: "booth.app", size: { w: 640, h: 620 } },
  { id: "snake", title: "Snake", file: "snake.app", size: { w: 560, h: 500 } },
  { id: "settings", title: "Settings", file: "settings.app", size: { w: 760, h: 560 } },
  { id: "launchpad", title: "Launchpad", file: "launchpad.app", size: { w: 900, h: 600 }, ownerOnly: true },
  { id: "trash", title: "Trash", file: "trash", size: { w: 540, h: 440 }, viewer: true },
  { id: "notes", title: "Notes", file: "notes", size: { w: 600, h: 540 }, viewer: true },
  { id: "folder", title: "Folder", file: "folder", size: { w: 640, h: 440 }, viewer: true },
  { id: "preview", title: "Preview", file: "preview", size: { w: 840, h: 600 }, viewer: true },
];

export const LISTED = APPS.filter((a) => !a.viewer);
export const appById = (id: AppId) => APPS.find((a) => a.id === id)!;
export const isAppId = (value: string): value is AppId => APPS.some((a) => a.id === value);
