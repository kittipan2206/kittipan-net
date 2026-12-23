"use client";

import { useEffect, useState } from "react";
import { profile, type Lang, type Localized } from "@/config/profile";
import { loadWeather, type Weather } from "./weather";

/** Current time, ticking every `intervalMs`. Null until mounted to keep SSR output stable. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/** One shared request per page view, however many components ask. */
function shared<T>(load: () => Promise<T | null>) {
  let promise: Promise<T | null> | null = null;
  return function useShared() {
    const [value, setValue] = useState<T | null>(null);
    useEffect(() => {
      promise ??= load();
      let alive = true;
      promise.then((v) => alive && setValue(v));
      return () => {
        alive = false;
      };
    }, []);
    return value;
  };
}

export const useWeather = shared<Weather>(loadWeather);

export interface NowNote {
  text: Localized;
  updated: string;
}
const useRemoteNow = shared<NowNote>(() =>
  fetch("/api/now")
    .then((r) => (r.status === 200 ? (r.json() as Promise<NowNote>) : null))
    .catch(() => null),
);

/** "Now" comes from the owner's last edit; the copy in profile.ts is the fallback. */
export function useNowText() {
  const [edited, setEdited] = useState<NowNote | null>(null);
  const remote = useRemoteNow();
  useEffect(() => {
    const on = (e: Event) => setEdited((e as CustomEvent<NowNote>).detail);
    window.addEventListener("kos:now", on);
    return () => window.removeEventListener("kos:now", on);
  }, []);
  const note: NowNote = edited ?? remote ?? profile.now;
  return {
    text: note.text,
    date: (lang: Lang) => new Date(note.updated).toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" }),
  };
}

/** null until mounted, so the server can render both layouts and the client keeps only one. */
export function useIsMobile() {
  const [mobile, setMobile] = useState<boolean | null>(null);
  useEffect(() => {
    const q = window.matchMedia("(max-width: 767px)");
    const on = () => setMobile(q.matches);
    on();
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return mobile;
}
