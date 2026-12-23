"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import { sound } from "@/lib/sound";

export type MenuEntry =
  | "-"
  | {
      label: string;
      run: () => void;
      /** shows a tick; makes the row a radio/checkbox item */
      checked?: boolean;
      keys?: string;
      disabled?: boolean;
    };

/** The one menu: menu bar, desktop and icon menus all use it. */
export function Menu({ label, x, y, items, onClose, onSide }: { label: string; x: number; y: number; items: MenuEntry[]; onClose: () => void; onSide?: (dir: 1 | -1) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const ticks = items.some((i) => i !== "-" && i.checked !== undefined);

  useEffect(() => {
    const el = ref.current!;
    // Keep it on screen once its real size is known.
    const r = el.getBoundingClientRect();
    el.style.left = `${Math.max(8, Math.min(x, innerWidth - r.width - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(y, innerHeight - r.height - 8))}px`;
    el.focus();
    const away = (e: PointerEvent) => !el.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-menu-title]") && onClose();
    window.addEventListener("pointerdown", away, true);
    return () => window.removeEventListener("pointerdown", away, true);
    // onClose only ever clears state, so a stale copy is fine; re-running would steal focus back.
  }, [x, y]);

  const onKeyDown = (e: KeyboardEvent) => {
    const rows = [...(ref.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])];
    const i = rows.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") rows[(i + 1) % rows.length]?.focus();
    else if (e.key === "ArrowUp") rows[(i <= 0 ? rows.length : i) - 1]?.focus();
    else if (e.key === "ArrowRight" && onSide) onSide(1);
    else if (e.key === "ArrowLeft" && onSide) onSide(-1);
    else if (e.key === "Escape" || e.key === "Tab") onClose();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return createPortal(
    <div
      ref={ref}
      role="menu"
      tabIndex={-1}
      aria-label={label}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
      style={{ left: x, top: y }}
      className="menu fixed z-[170] min-w-[216px] outline-none"
    >
      {items.map((item, i) =>
        item === "-" ? (
          <div key={i} role="separator" className="mx-2.5 my-1.5 h-px bg-line" />
        ) : (
          <button
            key={item.label}
            type="button"
            role={item.checked === undefined ? "menuitem" : "menuitemcheckbox"}
            aria-checked={item.checked}
            disabled={item.disabled}
            onPointerEnter={(e) => e.currentTarget.focus()}
            onClick={() => {
              sound.playMechanicalClick();
              onClose();
              item.run();
            }}
            className="menu-item disabled:pointer-events-none disabled:opacity-40"
          >
            {ticks && <span className="w-3.5">{item.checked && <Check size={14} strokeWidth={2.6} aria-hidden />}</span>}
            <span className="grow">{item.label}</span>
            {item.keys && <kbd className="pl-5 font-sans text-[13px] opacity-60">{item.keys}</kbd>}
          </button>
        ),
      )}
    </div>,
    document.body,
  );
}
