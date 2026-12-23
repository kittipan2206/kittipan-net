"use client";

import { useEffect } from "react";
import { LISTED } from "./apps";
import { playTimelapse } from "./Instrument";
import { stage, topWindow, type OSApi } from "./state";

/** Option + a key, matched by physical key so it works on Thai and English layouts alike. */
export const SHORTCUTS: { keys: string; what: string }[] = [
  { keys: "⌘ K", what: "Search apps, work, files and actions" },
  { keys: "⌥ O", what: "See every open window" },
  { keys: "⌥ 1–9", what: "Open an app from the dock" },
  { keys: "⌥ [", what: "Window to the left half" },
  { keys: "⌥ ]", what: "Window to the right half" },
  { keys: "⌥ ↩", what: "Fill the screen, or restore" },
  { keys: "⌥ M", what: "Minimize the window" },
  { keys: "⌥ W", what: "Close the window (Esc works too)" },
  { keys: "⌥ T", what: "Play a whole day over Bangkok" },
  { keys: "Space", what: "Peek at the selected file" },
  { keys: "⌥ /", what: "This list" },
];

export function snapWindow(os: OSApi, side: "left" | "right") {
  const top = topWindow(os.state.windows);
  if (!top) return;
  os.dispatch({ type: "frame", id: top.id, ...halfFrame(side), maximized: false });
}

export function halfFrame(side: "left" | "right") {
  const { y, h } = stage({ w: innerWidth, h: innerHeight });
  const w = Math.round(innerWidth / 2 - 18);
  return { x: side === "left" ? 12 : innerWidth - w - 12, y, w, h };
}

export function useShortcuts(os: OSApi) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { state, dispatch } = os;
      if ((e.metaKey || e.ctrlKey) && e.code === "KeyK") {
        e.preventDefault();
        dispatch({ type: "spotlight", open: !state.spotlight });
        return;
      }
      if (state.rebooting) return;
      const typing = /^(input|textarea)$/i.test(document.activeElement?.tagName ?? "");
      if (e.key === "Escape") {
        if (state.spotlight) dispatch({ type: "spotlight", open: false });
        else if (state.overview) dispatch({ type: "overview", on: false });
        else if (!typing) os.closeTop();
        return;
      }
      if (!e.altKey || e.metaKey || e.ctrlKey) return;
      const top = topWindow(state.windows);
      const digit = e.code.match(/^Digit([1-9])$/);
      if (digit) {
        const app = LISTED[Number(digit[1]) - 1];
        if (app) os.open(app.id);
      } else if (e.code === "KeyO") dispatch({ type: "overview", on: !state.overview });
      else if (e.code === "Slash") dispatch({ type: "shortcuts", open: !state.shortcuts });
      else if (e.code === "KeyT") playTimelapse();
      else if (!top) return;
      else if (e.code === "BracketLeft") snapWindow(os, "left");
      else if (e.code === "BracketRight") snapWindow(os, "right");
      else if (e.code === "Enter") dispatch({ type: "toggleMax", id: top.id });
      else if (e.code === "KeyM") dispatch({ type: "minimize", id: top.id });
      else if (e.code === "KeyW") os.close(top.id);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [os]);
}
