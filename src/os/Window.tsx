"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, type TargetAndTransition, type Variants } from "framer-motion";
import { clsx } from "clsx";
import { sound } from "@/lib/sound";
import { appById, type AppId } from "./apps";
import { projectById } from "@/config/profile";
import { DOCK_CLEARANCE, MENU_H, useOS, type Win } from "./state";
import { halfFrame } from "./shortcuts";

const MIN_W = 360;
const MIN_H = 240;
const SNAP_EDGE = 6;
const EASE = [0.16, 1, 0.3, 1] as const;

type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
type Snap = "left" | "right" | "max" | null;

// Invisible grab zones on every edge and corner, like a real window manager.
const HANDLES: { edge: Edge; className: string }[] = [
  { edge: "n", className: "inset-x-2 -top-1 h-2 cursor-ns-resize" },
  { edge: "s", className: "inset-x-2 -bottom-1 h-2 cursor-ns-resize" },
  { edge: "e", className: "inset-y-2 -right-1 w-2 cursor-ew-resize" },
  { edge: "w", className: "inset-y-2 -left-1 w-2 cursor-ew-resize" },
  { edge: "nw", className: "-left-1 -top-1 size-3 cursor-nwse-resize" },
  { edge: "se", className: "-bottom-1 -right-1 size-3 cursor-nwse-resize" },
  { edge: "ne", className: "-right-1 -top-1 size-3 cursor-nesw-resize" },
  { edge: "sw", className: "-bottom-1 -left-1 size-3 cursor-nesw-resize" },
];

type Gesture = { kind: "move" } | { kind: "resize"; edge: Edge };

// Where a window flies to when minimized: its key in the dock.
function dockPose(win: Win): TargetAndTransition {
  const key = document.querySelector(`[data-dock-key="${win.id}"]`);
  if (!key) return { opacity: 0, scale: 0.97, y: 6 };
  const r = key.getBoundingClientRect();
  const w = win.maximized ? window.innerWidth - 24 : win.w;
  const h = win.maximized
    ? window.innerHeight - MENU_H - 12 - DOCK_CLEARANCE
    : win.h;
  const left = win.maximized ? 12 : win.x;
  const top = win.maximized ? MENU_H + 12 : win.y;
  return {
    x: r.left + r.width / 2 - (left + w / 2),
    y: r.top + r.height / 2 - (top + h / 2),
    scale: 0.06,
    opacity: 0,
    transition: { duration: 0.32, ease: [0.5, 0, 0.75, 0.4] as const },
  };
}

export interface Slot {
  index: number;
  count: number;
}

/** Overview: every window shrinks into its own cell of a grid that fills the screen above the dock. */
function overviewPose(win: Win, { index, count }: Slot): TargetAndTransition {
  const cols = count <= 3 ? count : Math.round(Math.sqrt(count * 1.4));
  const rows = Math.ceil(count / cols);
  const row = Math.floor(index / cols);
  const inRow = row === rows - 1 ? count - row * cols : cols;
  const cw = (innerWidth - 80) / cols;
  const ch = (innerHeight - MENU_H - DOCK_CLEARANCE - 20) / rows;
  const w = win.maximized ? innerWidth - 24 : win.w;
  const h = win.maximized ? innerHeight - MENU_H - 12 - DOCK_CLEARANCE : win.h;
  const cx = innerWidth / 2 + ((index % cols) - (inRow - 1) / 2) * cw;
  const cy = MENU_H + 20 + ch * (row + 0.5) - 10;
  return {
    x: cx - ((win.maximized ? 12 : win.x) + w / 2),
    y: cy - ((win.maximized ? MENU_H + 12 : win.y) + h / 2),
    scale: Math.min((cw - 36) / w, (ch - 64) / h, 0.9),
    opacity: 1,
    transition: { duration: 0.42, ease: EASE },
  };
}

export function Window({
  win,
  focused,
  slot,
  children,
}: {
  win: Win;
  focused: boolean;
  /** place in the overview grid, or null when overview is closed */
  slot: Slot | null;
  children: ReactNode;
}) {
  const { dispatch, close, state } = useOS();
  const app = appById(win.id);
  // Document windows (Notes, Folder, Preview) show the open file's name.
  const docId = state.docs[win.id as keyof typeof state.docs];
  const title = (docId && state.fs[docId]?.name) || app.title;
  const gesture = useRef<{
    g: Gesture;
    px: number;
    py: number;
    start: Win;
  } | null>(null);
  const [snap, setSnap] = useState<Snap>(null);

  const project = win.id === "projects" ? projectById(state.project) : undefined;
  const dark = win.id === "terminal";
  const variants: Variants = {
    hidden: () => (win.fromDock ? dockPose(win) : { opacity: 0, scale: 0.95, y: 16 }),
    shown: { opacity: 1, scale: 1, x: 0, y: 0, transition: { duration: 0.34, ease: EASE } },
    gone: (minimized: AppId[] | undefined) =>
      minimized?.includes(win.id) ? dockPose(win) : { opacity: 0, scale: 0.97, transition: { duration: 0.16, ease: "easeOut" } },
  };

  const begin = (g: Gesture) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    if (win.maximized && g.kind === "resize") return;
    e.stopPropagation();
    let start = win;
    // Dragging a maximized window restores it under the pointer, like every desktop OS.
    if (win.maximized) {
      start = {
        ...win,
        maximized: false,
        x: Math.round(e.clientX - win.w / 2),
        y: MENU_H + 4,
      };
      dispatch({
        type: "frame",
        id: win.id,
        x: start.x,
        y: start.y,
        w: win.w,
        h: win.h,
        maximized: false,
      });
    }
    gesture.current = { g, px: e.clientX, py: e.clientY, start };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const track = (e: PointerEvent<HTMLElement>) => {
    const cur = gesture.current;
    if (!cur) return;
    const dx = e.clientX - cur.px;
    const dy = e.clientY - cur.py;
    const s = cur.start;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (cur.g.kind === "move") {
      const x = Math.min(Math.max(s.x + dx, 80 - s.w), vw - 80);
      const y = Math.min(Math.max(s.y + dy, MENU_H + 4), vh - 60);
      dispatch({ type: "move", id: win.id, x, y });
      setSnap(
        e.clientX <= SNAP_EDGE
          ? "left"
          : e.clientX >= vw - SNAP_EDGE
            ? "right"
            : e.clientY <= MENU_H + 2
              ? "max"
              : null,
      );
      return;
    }

    const { edge } = cur.g;
    let { x, y, w, h } = s;
    if (edge.includes("e"))
      w = Math.min(Math.max(s.w + dx, MIN_W), vw - s.x - 8);
    if (edge.includes("s"))
      h = Math.min(Math.max(s.h + dy, MIN_H), vh - s.y - 8);
    if (edge.includes("w")) {
      w = Math.min(Math.max(s.w - dx, MIN_W), s.x + s.w - 8);
      x = s.x + s.w - w;
    }
    if (edge.includes("n")) {
      h = Math.min(Math.max(s.h - dy, MIN_H), s.y + s.h - MENU_H - 4);
      y = s.y + s.h - h;
    }
    dispatch({ type: "frame", id: win.id, x, y, w, h });
  };

  const end = () => {
    const cur = gesture.current;
    gesture.current = null;
    if (!cur || cur.g.kind !== "move" || !snap) return;
    sound.playToggleClick(true);
    if (snap === "max")
      dispatch({ type: "frame", id: win.id, x: cur.start.x, y: cur.start.y, w: cur.start.w, h: cur.start.h, maximized: true });
    else
      dispatch({
        type: "frame",
        id: win.id,
        ...halfFrame(snap),
        maximized: false,
      });
    setSnap(null);
  };

  const frame = win.maximized
    ? {
        left: 12,
        top: MENU_H + 12,
        width: "calc(100vw - 24px)",
        height: `calc(100vh - ${MENU_H + 12 + DOCK_CLEARANCE}px)`,
      }
    : { left: win.x, top: win.y, width: win.w, height: win.h };

  const preview =
    snap === "max"
      ? { left: 12, top: MENU_H + 12, right: 12, bottom: DOCK_CLEARANCE }
      : snap
        ? (() => {
            const f = halfFrame(snap);
            return { left: f.x, top: f.y, width: f.w, height: f.h };
          })()
        : null;

  return (
    <>
      <motion.section
        aria-label={title}
        variants={variants}
        initial="hidden"
        animate={slot ? overviewPose(win, slot) : "shown"}
        exit="gone"
        onPointerDownCapture={() => dispatch({ type: "focus", id: win.id })}
        style={{ ...frame, zIndex: 10 + win.z }}
        className={clsx("absolute flex flex-col rounded-lg shadow-window", dark ? "bg-[#10110e] text-[#efece4]" : "bg-panel text-ink")}
      >
        <div
          onPointerDown={begin({ kind: "move" })}
          onPointerMove={track}
          onPointerUp={end}
          onPointerCancel={end}
          onDoubleClick={() => dispatch({ type: "toggleMax", id: win.id })}
          className={clsx(
            "flex h-11 shrink-0 cursor-grab touch-none select-none items-center rounded-t-lg pl-3.5 pr-5 active:cursor-grabbing",
            // About runs its picture up to the top edge, so its title bar floats over the page.
            win.id === "about" && "absolute inset-x-0 top-0 z-10",
          )}
        >
          <div className="flex w-[88px] shrink-0">
            <Control label={`Close ${app.title}`} filled focused={focused} onClick={() => close(win.id)} />
            <Control label={`Minimize ${app.title}`} focused={focused} onClick={() => dispatch({ type: "minimize", id: win.id })} />
            <Control label={win.maximized ? `Restore ${app.title}` : `Maximize ${app.title}`} focused={focused} onClick={() => dispatch({ type: "toggleMax", id: win.id })} />
          </div>
          {win.id !== "about" && (
            <span className={clsx("min-w-0 grow truncate pr-[68px] text-center text-[14px]", project ? "font-mono text-[13px] text-sub" : "font-semibold", !focused && "opacity-60")}>
              {project ? `kittipan.net/work/${project.id}` : title}
            </span>
          )}
        </div>
        <div
          className={clsx(
            "pane scroll-quiet min-h-0 grow rounded-b-lg",
            win.id === "about" && "rounded-t-lg",
            dark ? "overflow-hidden" : "overflow-y-auto",
          )}
        >
          {children}
        </div>
        {slot && (
          <button
            type="button"
            aria-label={`Go to ${title}`}
            onClick={() => {
              sound.playMechanicalClick();
              dispatch({ type: "focus", id: win.id });
              dispatch({ type: "overview", on: false });
            }}
            className="absolute inset-0 z-20 cursor-pointer rounded-lg outline-offset-8 hover:outline hover:outline-[6px] hover:outline-accent"
          />
        )}
        {!win.maximized &&
          HANDLES.map(({ edge, className }) => (
            <div
              key={edge}
              aria-hidden
              onPointerDown={begin({ kind: "resize", edge })}
              onPointerMove={track}
              onPointerUp={end}
              onPointerCancel={end}
              className={clsx("absolute z-10 touch-none", className)}
            />
          ))}
      </motion.section>
      {preview &&
        createPortal(
          <div
            aria-hidden
            style={{ ...preview, zIndex: 9 + win.z }}
            className="pointer-events-none fixed rounded-lg bg-[color-mix(in_srgb,var(--accent)_28%,transparent)] outline outline-2 outline-accent transition-all duration-200"
          />,
          document.body,
        )}
    </>
  );
}

/** 12px mark inside a 28px hit area. */
function Control({ label, filled, focused, onClick }: { label: string; filled?: boolean; focused: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        sound.playMechanicalClick();
        onClick();
      }}
      className="group flex size-7 items-center justify-center"
    >
      <span
        className={clsx(
          "size-3 rounded-[3px] transition-colors",
          filled && focused ? "bg-accent group-hover:brightness-110" : "shadow-[inset_0_0_0_1.5px_currentColor] opacity-55 group-hover:bg-current group-hover:opacity-90",
        )}
        aria-hidden
      />
    </button>
  );
}
