import { clsx } from "clsx";
import type { ReactNode } from "react";
import type { AppId } from "./apps";
import type { Kind } from "./files";

/* App keys: solid shapes on coloured caps, so each app is known by silhouette before its name is read. */
const dots = (cells: [number, number][], x0: number, y0: number, step: number, size: number, fill: string) =>
  cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x0 + x * step} y={y0 + y * step} width={size} height={size} fill={fill} />);

const GLYPH: Partial<Record<AppId, { cap: string; art: ReactNode }>> = {
  about: {
    cap: "#f6f1e4",
    art: (
      <>
        <circle cx="15" cy="10" r="5.4" fill="#ff5500" />
        <path d="M4.5 27c0-6 4.6-9.6 10.5-9.6S25.5 21 25.5 27z" fill="#171715" />
      </>
    ),
  },
  projects: {
    cap: "#2c4a63",
    art: (
      <>
        <rect x="3" y="4" width="17" height="13" rx="2" fill="#f0b429" />
        <rect x="9" y="11" width="18" height="14" rx="2" fill="#f6f1e4" />
        <rect x="12" y="20" width="8" height="2" fill="#2c4a63" />
      </>
    ),
  },
  terminal: {
    cap: "#1b1c18",
    art: dots([[0, 0], [1, 1], [2, 2], [1, 3], [0, 4], [4, 4], [5, 4], [6, 4]], 3, 7, 3.6, 2.9, "#ff6a1f"),
  },
  contact: {
    cap: "#ff5500",
    art: (
      <>
        <rect x="3" y="6.5" width="24" height="17.5" rx="2" fill="#171715" />
        <path d="M4.5 8.5 15 17l10.5-8.5" fill="none" stroke="#ff5500" strokeWidth="2.2" />
      </>
    ),
  },
  beat: {
    cap: "#f0b429",
    art: (
      <>
        {([[0, 0, 1], [1, 0, 0], [2, 0, 0], [3, 0, 1], [0, 1, 0], [1, 1, 1], [2, 1, 0], [3, 1, 0], [0, 2, 0], [1, 2, 0], [2, 2, 1], [3, 2, 0]] as const).map(([x, y, on]) => (
          <rect key={`${x}${y}`} x={2.5 + x * 6.5} y={5.5 + y * 6.5} width="5.5" height="5.5" rx="1.2" fill={on ? "#c43d1b" : "#171715"} />
        ))}
      </>
    ),
  },
  booth: {
    cap: "#5d8a86",
    art: (
      <>
        <rect x="2.5" y="7" width="25" height="17.5" rx="3" fill="#171715" />
        <rect x="9" y="4.5" width="9" height="4" rx="1" fill="#171715" />
        <circle cx="15" cy="15.8" r="6.3" fill="#f6f1e4" />
        <circle cx="15" cy="15.8" r="3.2" fill="#ff5500" />
      </>
    ),
  },
  snake: {
    cap: "#b9c8a4",
    art: (
      <>
        {dots([[0, 3], [1, 3], [2, 3], [2, 2], [2, 1], [3, 1], [4, 1], [4, 2], [4, 3]], 2.5, 4.5, 4.2, 3.6, "#26331d")}
        <rect x="23.5" y="8.7" width="3.6" height="3.6" fill="#c43d1b" />
      </>
    ),
  },
  settings: {
    cap: "#a7a296",
    art: (
      <>
        <circle cx="15" cy="15" r="11" fill="#f6f1e4" />
        <circle cx="15" cy="15" r="7.5" fill="#171715" />
        <rect x="14" y="8" width="2" height="6" fill="#ff5500" />
      </>
    ),
  },
};

const LOCKED = (
  <>
    <circle cx="15" cy="12" r="5" fill="#f6f1e4" />
    <path d="M12.3 14h5.4l1.8 11h-9z" fill="#f6f1e4" />
  </>
);
const UNLOCKED = (
  <>
    {([[3, 3, "#ff5500"], [16.5, 3, "#f0b429"], [3, 16.5, "#5fd384"], [16.5, 16.5, "#f6f1e4"]] as const).map(([x, y, f]) => (
      <rect key={`${x}${y}`} x={x} y={y} width="10.5" height="10.5" rx="2.5" fill={f} />
    ))}
  </>
);

export function AppIcon({ id, size = 52, unlocked, className }: { id: AppId; size?: number; unlocked?: boolean; className?: string }) {
  const doc: Partial<Record<AppId, Kind>> = { notes: "note", folder: "folder", preview: "image" };
  if (id === "trash") return <TrashIcon size={size} className={className} />;
  if (doc[id]) return <FileIcon kind={doc[id]} size={size} className={className} />;
  const g = id === "launchpad" ? { cap: "#3a3a36", art: unlocked ? UNLOCKED : LOCKED } : GLYPH[id];
  return (
    <span className={clsx("app-key", className)} style={{ width: size, height: size, borderRadius: size * 0.25, background: g?.cap }}>
      <svg aria-hidden="true" width={size * 0.58} height={size * 0.58} viewBox="0 0 30 30">
        {g?.art}
      </svg>
    </span>
  );
}

/* Files look like what they are: a sheet, a manila folder, a print. */
export function FileIcon({ kind, src, content, size = 52, className }: { kind: Kind; src?: string; content?: string; size?: number; className?: string }) {
  if (kind === "folder")
    return (
      <svg aria-hidden="true" width={size * 1.1} height={size * 0.92} viewBox="0 0 58 48" className={clsx("file-art", className)}>
        <path d="M2 8a4 4 0 0 1 4-4h14l6 6h26a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" fill="#d99a2b" />
        <path d="M2 18h54v24a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" fill="#f0b429" />
      </svg>
    );
  if (kind === "image")
    return src ? (
      <img src={src} alt="" draggable={false} className={clsx("file-art border-[3px] border-[#fffdf7] object-cover", className)} style={{ width: size * 1.18, height: size * 0.82 }} />
    ) : (
      <span className={clsx("file-art border-[3px] border-[#fffdf7] bg-[#5d8a86]", className)} style={{ width: size * 1.1, height: size * 0.8 }} />
    );
  // A note shows its own first lines: length of each line, and ticked boxes for to-dos.
  const lines = (content ?? "").split("\n").filter((l) => l.trim()).slice(content?.startsWith("TODO") ? 1 : 0, 6);
  const todo = lines.some((l) => /^\[.\]/.test(l));
  const rows = (lines.length ? lines : ["", "", ""]).slice(0, todo ? 4 : 5);
  return (
    <svg aria-hidden="true" width={size * 0.8} height={size} viewBox="0 0 42 52" className={clsx("file-art", className)}>
      <path d="M2 4a2 2 0 0 1 2-2h25l11 11v35a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" fill="#fffdf7" />
      <path d="M29 2v9a2 2 0 0 0 2 2h9z" fill="#ddd7c8" />
      {lines.length > 0 &&
        rows.map((l, i) => {
          const box = l.match(/^\[(.)\]/);
          const w = Math.min(24, Math.max(6, l.length * 0.6));
          return todo ? (
            <g key={i}>
              <rect x="9" y={17 + i * 7.5} width="5" height="5" fill={box?.[1] === "x" ? "#ff5500" : "#ccc6b7"} />
              <rect x="18" y={18.5 + i * 7.5} width={Math.min(15, w)} height="2" fill="#8b877b" />
            </g>
          ) : (
            <rect key={i} x="9" y={19 + i * 5.6} width={w} height="2" fill="#8b877b" />
          );
        })}
    </svg>
  );
}

export function TrashIcon({ size = 52, full, className }: { size?: number; full?: boolean; className?: string }) {
  return (
    <svg aria-hidden="true" width={size * 0.8} height={size * 0.96} viewBox="0 0 42 50" className={clsx("file-art overflow-visible", className)}>
      {full && (
        <>
          <path d="M9 9 13-1l9 3 6-5 6 7-2 6z" fill="#fffdf7" />
          <path d="m13-1 3 10M22 2l-1 7M28-3l-1 11" stroke="#ccc6b7" />
        </>
      )}
      <path d="M6 13h30l-3 33a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" fill="#c9c5ba" />
      <g className="trash-lid">
        <rect x="3" y="7" width="36" height="6" rx="2" fill="#a7a296" />
        <rect x="16" y="2" width="10" height="5" rx="2" fill="#a7a296" />
      </g>
      <path d="m15 20 1 22m5-22v22m6-22-1 22" stroke="#8b877b" strokeWidth="2" />
    </svg>
  );
}
