"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { projectById, type Lang } from "@/config/profile";
import { sound } from "@/lib/sound";
import { appById, isAppId, type AppId } from "./apps";
import { isMobileViewport } from "./actions";
import { phaseAt, shadowOffset, sunProgress, type Phase } from "./sun";
import { skyClock } from "./skyClock";
import { festivalOn, type Festival } from "./festival";
import { registerPWA } from "./pwa";
import { seedFs, type Fs } from "./files";

export interface Win {
  id: AppId;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
  /** set when restored from the dock, so the window can grow out of its dock key */
  fromDock?: boolean;
}

export interface LaunchLink {
  code: string;
  name: string;
  sub?: string;
  url: string;
}

export type OwnerStatus =
  "unknown" | "checking" | "guest" | "owner" | "unconfigured" | "error";
export type ThemePref = Phase | "auto";
export type MotionPref = "system" | "reduced";
export type Accent = "orange" | "green" | "blue";
export type Wallpaper = "sky" | "plain";
export type Screensaver = "off" | "1m" | "5m";
export type CursorPref = "custom" | "system";
export type DocApp = "notes" | "folder" | "preview";

export interface Prefs {
  lang: Lang;
  sound: boolean;
  themePref: ThemePref;
  motion: MotionPref;
  accent: Accent;
  wallpaper: Wallpaper;
  live: boolean;
  screensaver: Screensaver;
  cursor: CursorPref;
  /** also keep every app on the desktop, not just in the dock */
  desktopApps: boolean;
}

export interface OSState extends Prefs {
  windows: Win[];
  zTop: number;
  mobileApp: AppId | null;
  /** case study open inside Projects */
  project: string | null;
  overview: boolean;
  shortcuts: boolean;
  phase: Phase;
  festival: Festival | null;
  /** set from Terminal `festival <name|off>` for this session; null = follow the calendar */
  festivalOverride: Festival | "off" | null;
  /** apps visitors tried to throw away this session (they always come back) */
  trashLog: { id: AppId; at: number }[];
  /** this visitor's files (localStorage) */
  fs: Fs;
  /** which file each document app is showing */
  docs: Partial<Record<DocApp, string>>;
  owner: {
    status: OwnerStatus;
    email?: string | null;
    links?: LaunchLink[];
    message?: string;
  };
  spotlight: boolean;
  rebooting: boolean;
  toast: { id: number; text: string } | null;
}

type Viewport = { w: number; h: number };

type Action =
  | { type: "open"; id: AppId; viewport?: Viewport }
  | { type: "close"; id: AppId }
  | { type: "focus"; id: AppId }
  | { type: "minimize"; id: AppId }
  | { type: "toggleMax"; id: AppId }
  | { type: "move"; id: AppId; x: number; y: number }
  | {
      type: "frame";
      id: AppId;
      x: number;
      y: number;
      w: number;
      h: number;
      maximized?: boolean;
    }
  | { type: "fitAll"; viewport: Viewport }
  | { type: "restoreWindows"; windows: Win[]; zTop: number }
  | { type: "closeMobile" }
  | { type: "prefs"; patch: Partial<Prefs> }
  | { type: "phase"; phase: Phase }
  | { type: "festival"; festival: Festival | null }
  | { type: "trashed"; ids: AppId[] }
  | { type: "fs"; apply: (fs: Fs) => Fs }
  | { type: "doc"; app: DocApp; id: string }
  | { type: "festivalOverride"; value: Festival | "off" | null }
  | { type: "owner"; owner: OSState["owner"] }
  | { type: "project"; id: string | null }
  | { type: "overview"; on: boolean }
  | { type: "shortcuts"; open: boolean }
  | { type: "spotlight"; open: boolean }
  | { type: "reboot"; on: boolean }
  | { type: "toast"; text: string | null };

export const DEFAULT_PREFS: Prefs = {
  lang: "en",
  sound: false,
  themePref: "auto",
  motion: "system",
  accent: "orange",
  wallpaper: "sky",
  live: true,
  screensaver: "1m",
  cursor: "custom",
  desktopApps: false,
};

const initialState: OSState = {
  ...DEFAULT_PREFS,
  windows: [
    {
      // Server guess for a 1440×900 screen; refitted to the real one on mount.
      x: 136,
      y: 56,
      w: 952,
      h: 728,
      id: "about",
      z: 1,
      minimized: false,
      maximized: false,
    },
  ],
  zTop: 1,
  mobileApp: null,
  project: null,
  overview: false,
  shortcuts: false,
  phase: "night",
  festival: null,
  festivalOverride: null,
  trashLog: [],
  fs: {},
  docs: {},
  owner: { status: "unknown" },
  spotlight: false,
  rebooting: false,
  toast: null,
};

export const MENU_H = 36;
export const DOCK_CLEARANCE = 112;
const FILES_W = 124;

/** The free area between the file column, the instrument, the menu bar and the dock. */
export function stage({ w, h }: Viewport) {
  const right = w >= 1280 ? 344 : 20;
  const left = w >= 1024 ? FILES_W : 20;
  const top = MENU_H + 18;
  return { x: left, y: top, w: w - left - right, h: h - top - DOCK_CLEARANCE };
}

/** A new window opens centred on the free area; each further one steps down and right so titles stay visible. */
function frameFor(id: AppId, viewport: Viewport | undefined, openCount: number) {
  const { size } = appById(id);
  if (!viewport) return { x: 136, y: 56, ...size };
  const area = stage(viewport);
  const w = Math.min(size.w, area.w);
  const h = Math.min(size.h, area.h);
  const step = (openCount % 5) * 26;
  const x = area.x + (area.w - w) / 2 + step;
  const y = area.y + Math.min((area.h - h) / 2, 40) + step;
  // Later windows give up a little height rather than slide under the dock.
  return { x: Math.round(Math.min(x, viewport.w - w - 12)), y: Math.round(y), w, h: Math.round(Math.min(h, area.y + area.h - y)) };
}

/** After a resize, pull windows back on screen without rearranging them. */
function fitFrame<T extends { x: number; y: number; w: number; h: number }>(frame: T, viewport: Viewport): T {
  const w = Math.min(frame.w, viewport.w - 24);
  const h = Math.min(frame.h, viewport.h - MENU_H - 40);
  return { ...frame, w, h, x: Math.max(8, Math.min(frame.x, viewport.w - w - 12)), y: Math.max(MENU_H + 8, Math.min(frame.y, viewport.h - h - 24)) };
}

/** The window in front, ignoring minimized ones. */
export const topWindow = (windows: Win[]) =>
  windows.filter((w) => !w.minimized).reduce<Win | undefined>((a, b) => (!a || b.z > a.z ? b : a), undefined);

const mapWin = (
  state: OSState,
  id: AppId,
  patch: (w: Win) => Partial<Win>,
) => ({
  ...state,
  windows: state.windows.map((w) => (w.id === id ? { ...w, ...patch(w) } : w)),
});

function reducer(state: OSState, action: Action): OSState {
  switch (action.type) {
    case "open": {
      const z = state.zTop + 1;
      const existing = state.windows.find((w) => w.id === action.id);
      const windows = existing
        ? state.windows.map((w) =>
            w.id === action.id
              ? { ...w, fromDock: w.minimized, minimized: false, z }
              : w,
          )
        : [
            ...state.windows,
            {
              ...frameFor(action.id, action.viewport, state.windows.filter((w) => !w.minimized).length),
              id: action.id,
              z,
              minimized: false,
              maximized: false,
            },
          ];
      return { ...state, windows, zTop: z, mobileApp: action.id, overview: false };
    }
    case "close":
      return {
        ...state,
        windows: state.windows.filter((w) => w.id !== action.id),
        mobileApp: state.mobileApp === action.id ? null : state.mobileApp,
      };
    case "focus": {
      const target = state.windows.find((w) => w.id === action.id);
      if (!target || target.z === state.zTop) return state;
      const z = state.zTop + 1;
      return { ...mapWin(state, action.id, () => ({ z })), zTop: z };
    }
    case "minimize":
      return mapWin(state, action.id, () => ({ minimized: true }));
    case "toggleMax":
      return mapWin(state, action.id, (w) => ({ maximized: !w.maximized }));
    case "move":
      return mapWin(state, action.id, () => ({ x: action.x, y: action.y }));
    case "frame": {
      const { id, x, y, w, h, maximized } = action;
      return mapWin(state, id, (win) => ({
        x,
        y,
        w,
        h,
        maximized: maximized ?? win.maximized,
      }));
    }
    case "fitAll":
      return {
        ...state,
        windows: state.windows.map((w) => fitFrame(w, action.viewport)),
      };
    case "restoreWindows":
      return { ...state, windows: action.windows, zTop: action.zTop };
    case "closeMobile":
      return { ...state, mobileApp: null };
    case "prefs":
      return { ...state, ...action.patch };
    case "phase":
      return state.phase === action.phase
        ? state
        : { ...state, phase: action.phase };
    case "festival":
      return state.festival === action.festival ? state : { ...state, festival: action.festival };
    case "fs":
      return { ...state, fs: action.apply(state.fs) };
    case "doc":
      return { ...state, docs: { ...state.docs, [action.app]: action.id } };
    case "trashed":
      return { ...state, trashLog: [...state.trashLog, ...action.ids.map((id) => ({ id, at: Date.now() }))] };
    case "festivalOverride":
      return { ...state, festivalOverride: action.value };
    case "owner":
      return { ...state, owner: action.owner };
    case "project":
      return { ...state, project: action.id };
    case "overview":
      return { ...state, overview: action.on && state.windows.some((w) => !w.minimized) };
    case "shortcuts":
      return { ...state, shortcuts: action.open };
    case "spotlight":
      return { ...state, spotlight: action.open };
    case "reboot":
      return { ...state, rebooting: action.on, spotlight: false };
    case "toast":
      return {
        ...state,
        toast: action.text ? { id: Date.now(), text: action.text } : null,
      };
  }
}

const STORE = {
  prefs: "kos_prefs",
  lang: "kos_lang",
  theme: "kos_theme",
  motion: "kos_motion",
  accent: "kos_accent",
  wallpaper: "kos_wallpaper",
  // v4 moved everything; old saved positions would hide the new first screen
  windows: "kos_windows4",
  fs: "kos_fs",
  ownerHint: "kos_owner_hint",
};

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
};

function readSavedWindows(): { windows: Win[]; zTop: number } | null {
  try {
    const saved = JSON.parse(read(STORE.windows) ?? "null") as {
      windows: Win[];
      zTop: number;
    } | null;
    if (!saved || !Array.isArray(saved.windows)) return null;
    const windows = saved.windows
      .filter(
        (w) =>
          isAppId(w.id) && [w.x, w.y, w.w, w.h, w.z].every(Number.isFinite),
      )
      .map((w) => ({ ...w, fromDock: false }));
    return {
      windows,
      zTop: Math.max(saved.zTop || 1, ...windows.map((w) => w.z)),
    };
  } catch {
    return null;
  }
}

/** On a phone each app is a page, so the Back button closes it. On desktop the address just follows the front window. */
const setHash = (hash: string) => {
  if (location.hash === `#${hash}`) return;
  if (isMobileViewport()) history.pushState(null, "", `#${hash}`);
  else history.replaceState(null, "", `#${hash}`);
};

export function useOSStore() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const restored = useRef(false);
  const fsLoaded = useRef(false);

  const notify = useCallback((text: string) => {
    dispatch({ type: "toast", text });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(
      () => dispatch({ type: "toast", text: null }),
      2600,
    );
  }, []);

  const viewport = () => ({ w: window.innerWidth, h: window.innerHeight });

  const open = useCallback((id: AppId) => {
    dispatch({ type: "open", id, viewport: viewport() });
    setHash(id);
  }, []);

  const openProject = useCallback((id: string | null) => {
    dispatch({ type: "project", id });
    dispatch({ type: "open", id: "projects", viewport: viewport() });
    setHash(id ? `projects/${id}` : "projects");
  }, []);

  const close = useCallback((id: AppId) => {
    dispatch({ type: "close", id });
    if (id === "projects") dispatch({ type: "project", id: null });
    if (location.hash.slice(1).split("/")[0] === id)
      history.replaceState(null, "", location.pathname);
  }, []);

  const closeTop = useCallback(() => {
    if (isMobileViewport()) {
      dispatch({ type: "closeMobile" });
      dispatch({ type: "project", id: null });
      history.replaceState(null, "", location.pathname);
      return;
    }
    const top = topWindow(state.windows);
    if (top) close(top.id);
  }, [state.windows, close]);

  const setPrefs = useCallback((patch: Partial<Prefs>) => {
    if (patch.sound !== undefined) sound.set(patch.sound);
    dispatch({ type: "prefs", patch });
    // Mirrors for the pre-paint script in layout.tsx (it runs before React and can't parse kos_prefs cheaply).
    if (patch.themePref) write(STORE.theme, patch.themePref);
    if (patch.motion) write(STORE.motion, patch.motion);
    if (patch.accent) write(STORE.accent, patch.accent);
    if (patch.wallpaper) write(STORE.wallpaper, patch.wallpaper);
    if (patch.lang) write(STORE.lang, patch.lang);
  }, []);

  const setLang = useCallback((lang: Lang) => setPrefs({ lang }), [setPrefs]);
  const setTheme = useCallback(
    (themePref: ThemePref) => setPrefs({ themePref }),
    [setPrefs],
  );
  const setMotion = useCallback(
    (motion: MotionPref) => setPrefs({ motion }),
    [setPrefs],
  );
  const setSound = useCallback(
    (on: boolean) => setPrefs({ sound: on }),
    [setPrefs],
  );

  const probeOwner = useCallback(async () => {
    dispatch({ type: "owner", owner: { status: "checking" } });
    try {
      const res = await fetch("/api/private/launchpad", {
        credentials: "same-origin",
        redirect: "manual",
        cache: "no-store",
      });
      if (res.status === 200) {
        const data = (await res.json()) as {
          email: string | null;
          links: LaunchLink[];
        };
        dispatch({
          type: "owner",
          owner: { status: "owner", email: data.email, links: data.links },
        });
        write(STORE.ownerHint, "1");
        return;
      }
      // Access redirects unauthenticated requests (opaque, status 0) and the function answers 401: both mean "not signed in".
      if (
        res.type === "opaqueredirect" ||
        res.status === 401 ||
        res.status === 404
      ) {
        write(STORE.ownerHint, null);
        dispatch({ type: "owner", owner: { status: "guest" } });
        return;
      }
      if (res.status === 503) {
        dispatch({ type: "owner", owner: { status: "unconfigured" } });
        return;
      }
      const body = (await res.json().catch(() => null)) as {
        error?: string;
        detail?: string;
      } | null;
      const message = [body?.error ?? `HTTP ${res.status}`, body?.detail]
        .filter(Boolean)
        .join(" — ");
      dispatch({ type: "owner", owner: { status: "error", message } });
    } catch (err) {
      dispatch({
        type: "owner",
        owner: {
          status: "error",
          message: err instanceof Error ? err.message : "network error",
        },
      });
    }
  }, []);

  const fsApply = useCallback((apply: (fs: Fs) => Fs) => dispatch({ type: "fs", apply }), []);

  const openItem = useCallback(
    (id: string, kind: "note" | "folder" | "image") => {
      const app: DocApp = kind === "note" ? "notes" : kind === "folder" ? "folder" : "preview";
      dispatch({ type: "doc", app, id });
      open(app);
    },
    [open],
  );

  const lock = useCallback(() => {
    write(STORE.ownerHint, null);
    location.href = "/cdn-cgi/access/logout";
  }, []);

  // Restore preferences, windows, deep link and owner session once on mount.
  useEffect(() => {
    let saved: Partial<Prefs> = {};
    try {
      saved = JSON.parse(read(STORE.prefs) ?? "{}");
    } catch {}
    const lang =
      read(STORE.lang) ??
      (navigator.language.toLowerCase().startsWith("th") ? "th" : "en");
    dispatch({
      type: "prefs",
      patch: {
        ...DEFAULT_PREFS,
        ...saved,
        lang: lang === "th" ? "th" : "en",
        sound: sound.isEnabled(),
        themePref: (read(STORE.theme) as ThemePref | null) ?? "auto",
        motion: (read(STORE.motion) as MotionPref | null) ?? "system",
        accent: (read(STORE.accent) as Accent | null) ?? "orange",
        wallpaper: (read(STORE.wallpaper) as Wallpaper | null) ?? "sky",
      },
    });

    const windows = readSavedWindows();
    if (windows) dispatch({ type: "restoreWindows", ...windows });
    else dispatch({ type: "frame", id: "about", ...frameFor("about", viewport(), 0) });
    dispatch({ type: "fitAll", viewport: viewport() });
    restored.current = true;

    // #contact opens an app, #projects/khuandon a case study, #beat/… a shared pattern (Beat reads that itself).
    const followHash = () => {
      const [app, rest] = location.hash.slice(1).split("/");
      if (!isAppId(app)) return dispatch({ type: "closeMobile" });
      if (app === "projects") dispatch({ type: "project", id: rest || null });
      dispatch({ type: "open", id: app, viewport: viewport() });
    };
    followHash();
    window.addEventListener("hashchange", followHash);
    let fs: Fs | null = null;
    try {
      fs = JSON.parse(read(STORE.fs) ?? "null");
    } catch {}
    dispatch({ type: "fs", apply: () => fs ?? seedFs() });
    fsLoaded.current = true;
    if (read(STORE.ownerHint)) probeOwner();
    registerPWA();
    return () => window.removeEventListener("hashchange", followHash);
  }, [probeOwner]);

  // Remember window layout (desktop) across visits.
  useEffect(() => {
    if (!restored.current) return;
    const timer = setTimeout(() => {
      const windows = state.windows.map(({ fromDock: _fromDock, ...w }) => w);
      write(STORE.windows, JSON.stringify({ windows, zTop: state.zTop }));
    }, 300);
    return () => clearTimeout(timer);
  }, [state.windows, state.zTop]);

  useEffect(() => {
    if (fsLoaded.current) write(STORE.fs, JSON.stringify(state.fs));
  }, [state.fs]);

  useEffect(() => {
    write(STORE.prefs, JSON.stringify({ live: state.live, screensaver: state.screensaver, cursor: state.cursor, desktopApps: state.desktopApps }));
  }, [state.live, state.screensaver, state.cursor, state.desktopApps]);

  useEffect(() => {
    const fit = () => dispatch({ type: "fitAll", viewport: viewport() });
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // One clock drives the light: real time, a phase locked in Settings, or wherever the sun is being dragged.
  useEffect(() => skyClock.lock(state.themePref), [state.themePref]);
  useEffect(() => {
    let phase = "";
    const light = () => {
      const now = skyClock.now();
      const next = phaseAt(now);
      if (next !== phase) dispatch({ type: "phase", phase: next });
      phase = next;
      const { x, y } = shadowOffset(sunProgress(now));
      document.documentElement.style.setProperty("--sx", `${x}px`);
      document.documentElement.style.setProperty("--sy", `${y}px`);
    };
    light();
    const timer = setInterval(skyClock.tick, 60_000);
    const stop = skyClock.subscribe(light);
    return () => {
      clearInterval(timer);
      stop();
    };
  }, []);

  useEffect(() => {
    const check = () => {
      const o = state.festivalOverride;
      dispatch({ type: "festival", festival: o === "off" ? null : (o ?? festivalOn(new Date())) });
    };
    check();
    const timer = setInterval(check, 60_000);
    return () => clearInterval(timer);
  }, [state.festivalOverride]);

  // The tab says what is in front.
  useEffect(() => {
    const id = isMobileViewport() ? state.mobileApp : topWindow(state.windows)?.id;
    const what = id === "projects" ? (projectById(state.project)?.name ?? "Projects") : id && id !== "about" ? appById(id).title : null;
    document.title = what ? `${what} | kittipan OS` : "Kittipan Sankoh, software and mobile engineer";
  }, [state.windows, state.mobileApp, state.project]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.phase = state.phase;
    root.dataset.accent = state.accent;
    root.dataset.wallpaper = state.wallpaper;
    root.lang = state.lang;
    if (state.motion === "reduced") root.dataset.motion = "reduced";
    else delete root.dataset.motion;
  }, [state.phase, state.accent, state.wallpaper, state.lang, state.motion]);

  return useMemo(
    () => ({
      fsApply,
      openItem,
      state,
      dispatch,
      notify,
      open,
      openProject,
      close,
      closeTop,
      setPrefs,
      setLang,
      setTheme,
      setMotion,
      setSound,
      probeOwner,
      lock,
    }),
    [
      state,
      fsApply,
      openItem,
      notify,
      open,
      openProject,
      close,
      closeTop,
      setPrefs,
      setLang,
      setTheme,
      setMotion,
      setSound,
      probeOwner,
      lock,
    ],
  );
}

export type OSApi = ReturnType<typeof useOSStore>;

const OSContext = createContext<OSApi | null>(null);

export function OSProvider({
  value,
  children,
}: {
  value: OSApi;
  children: ReactNode;
}) {
  return <OSContext.Provider value={value}>{children}</OSContext.Provider>;
}

export function useOS() {
  const ctx = useContext(OSContext);
  if (!ctx) throw new Error("useOS outside OSProvider");
  return ctx;
}

export const unlockUrl = "/unlock/";
