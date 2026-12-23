"use client";

import { forwardRef, useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { clsx } from "clsx";
import { sound } from "@/lib/sound";

type KeyProps = ButtonHTMLAttributes<HTMLButtonElement> & { accent?: boolean };

/** Keycap button — the one button primitive of kittipan OS. */
export const Key = forwardRef<HTMLButtonElement, KeyProps>(function Key(
  { accent, className, onClick, type, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? "button"}
      className={clsx("key", accent && "key-accent", className)}
      onClick={(e) => {
        sound.playMechanicalClick();
        onClick?.(e);
      }}
      {...rest}
    />
  );
});

// 5×7 dot-matrix "k" — the kittipan OS mark.
const K_GLYPH = ["10000", "10010", "10100", "11000", "10100", "10010", "10001"];

export function Logo({
  size = 28,
  dot = "#171715",
  plate = "var(--accent)",
}: {
  size?: number;
  dot?: string;
  plate?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="6" fill={plate} />
      {K_GLYPH.flatMap((row, y) =>
        [...row].map((bit, x) =>
          bit === "1" ? (
            <circle
              key={`${x}-${y}`}
              cx={8 + x * 3}
              cy={5 + y * 3}
              r="1.15"
              fill={dot}
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

/** LCD text with the unlit "8" segments glowing faintly behind it. */
export function LcdText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={clsx("lcd-stack", className)}>
      <span className="lcd-digits lcd-ghost" aria-hidden>
        {text.replace(/[0-9]/g, "8")}
      </span>
      <span className="lcd-digits">{text}</span>
    </span>
  );
}

/** Native <dialog>: focus trap, Esc and backdrop come with the platform. */
export function Modal({ label, onClose, className, children }: { label: string; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={clsx("modal", className)}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      {children}
    </dialog>
  );
}
