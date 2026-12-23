"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Download, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import { sound } from "@/lib/sound";
import { useOS } from "../state";
import { TRASH, childrenOf, create, emptyTrash, moveInto, newId, putBack, rename, setContent, toTrash, type Item, type Kind } from "../files";
import { appById } from "../apps";
import { bangkokTime } from "../sun";
import { FileIcon } from "../icons";
import { Key } from "../ui";

const BAR = "flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-2.5 text-[15px]";
const QUIET = "link disabled:pointer-events-none disabled:opacity-40";

const ago = (t?: number) => (t ? `${new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${bangkokTime(new Date(t))}` : "");

function Missing({ what }: { what: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center p-8 text-center">
      <p className="m-0 text-[16px] text-sub">This {what} is in the Trash, or gone for good.</p>
    </div>
  );
}

/* ─── Notes ─────────────────────────────────────────────── */
export function Notes() {
  const { state, fsApply, notify } = useOS();
  const id = state.docs.notes;
  const item = id ? state.fs[id] : undefined;
  const [draft, setDraft] = useState(item?.content ?? "");
  const [name, setName] = useState(item?.name ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Switching to another note replaces the editor contents.
  useEffect(() => {
    setDraft(item?.content ?? "");
    setName(item?.name ?? "");
  }, [id]);

  if (!id || !item || item.parent === TRASH) return <Missing what="note" />;

  const onChange = (value: string) => {
    setDraft(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => fsApply((fs) => setContent(fs, id, value)), 250);
  };
  const words = draft.trim() ? draft.trim().split(/\s+/).length : 0;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-6 pb-1">
        <input
          value={name}
          aria-label="File name"
          onChange={(e) => setName(e.target.value)}
          onBlur={() => fsApply((fs) => rename(fs, id, name))}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="min-w-0 grow border-0 bg-transparent p-0 text-[24px] font-bold tracking-[-0.01em] text-ink outline-none focus:shadow-[0_2px_0_var(--accent)]"
        />
        <button
          type="button"
          aria-label="Move note to Trash"
          className="flex size-10 shrink-0 items-center justify-center text-sub hover:text-ink"
          onClick={() => {
            fsApply((fs) => toTrash(fs, [id]));
            sound.playCrunch();
            notify(`${item.name} moved to Trash`);
          }}
        >
          <Trash2 size={18} aria-hidden />
        </button>
      </div>
      <textarea
        value={draft}
        aria-label="Note"
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        placeholder="Start typing"
        className="scroll-quiet min-h-0 grow resize-none border-0 bg-transparent px-6 py-3 text-[16px] leading-relaxed text-ink outline-none placeholder:text-sub"
      />
      <div className="flex justify-between px-6 py-3.5 text-[14px] text-sub">
        <span>
          {words} {words === 1 ? "word" : "words"}
        </span>
        <span>Saved in this browser, {ago(item.updatedAt)}</span>
      </div>
    </div>
  );
}

/* ─── Shared file grid (folder + trash) ─────────────────── */
function FileGrid({
  items,
  selected,
  setSelected,
  onOpen,
  onDelete,
  empty,
}: {
  items: Item[];
  selected: Set<string>;
  setSelected: (s: Set<string>) => void;
  onOpen: (item: Item) => void;
  onDelete?: (ids: string[]) => void;
  empty: string;
}) {
  if (items.length === 0) return <p className="m-0 px-6 py-8 text-[16px] leading-relaxed text-sub">{empty}</p>;
  const onKey = (item: Item) => (e: KeyboardEvent) => {
    if (e.key === "Enter") onOpen(item);
    if ((e.key === "Delete" || e.key === "Backspace") && onDelete) {
      e.preventDefault();
      onDelete(selected.size ? [...selected] : [item.id]);
    }
  };
  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-3 p-5">
      {items.map((item) => {
        const on = selected.has(item.id);
        return (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={on}
              onClick={(e) => {
                const next = e.metaKey || e.ctrlKey || e.shiftKey ? new Set(selected) : new Set<string>();
                next.has(item.id) ? next.delete(item.id) : next.add(item.id);
                setSelected(next);
              }}
              onDoubleClick={() => onOpen(item)}
              onKeyDown={onKey(item)}
              className="flex h-[112px] w-full flex-col items-center justify-end gap-2 rounded-md p-2 outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <FileIcon kind={item.kind} src={item.src} content={item.content} size={60} />
              <span className={clsx("max-w-full truncate rounded-sm px-1.5 text-[14px] font-medium", on ? "bg-accent text-accent-ink" : "text-ink")}>{item.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/* ─── Folder ────────────────────────────────────────────── */
export function Folder() {
  const { state, fsApply, openItem, notify } = useOS();
  const id = state.docs.folder;
  const folder = id ? state.fs[id] : undefined;
  const [selected, setSelected] = useState<Set<string>>(new Set());
  if (!id || !folder || folder.parent === TRASH) return <Missing what="folder" />;

  const items = childrenOf(state.fs, id);
  const trash = (ids: string[]) => {
    fsApply((fs) => toTrash(fs, ids));
    setSelected(new Set());
    sound.playCrunch();
    notify(ids.length === 1 ? `${state.fs[ids[0]]?.name} moved to Trash` : `${ids.length} items moved to Trash`);
  };
  const add = (kind: Kind) => {
    const newIdValue = newId();
    fsApply((fs) => create(fs, kind, id, undefined, { id: newIdValue })[0]);
    setSelected(new Set([newIdValue]));
  };

  return (
    <div className="flex h-full flex-col">
      <div className={BAR}>
        <button type="button" className={QUIET} onClick={() => add("note")}>
          New note
        </button>
        <button type="button" className={QUIET} onClick={() => add("folder")}>
          New folder
        </button>
        <button
          type="button"
          disabled={!selected.size}
          className={QUIET}
          onClick={() => {
            fsApply((fs) => moveInto(fs, [...selected], null));
            setSelected(new Set());
          }}
        >
          Move to desktop
        </button>
        <button type="button" disabled={!selected.size} className={QUIET} onClick={() => trash([...selected])}>
          Move to Trash
        </button>
        <span className="ml-auto text-sub">
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
      </div>
      <div className="scroll-quiet min-h-0 grow overflow-y-auto">
        <FileGrid
          items={items}
          selected={selected}
          setSelected={setSelected}
          onOpen={(item) => openItem(item.id, item.kind)}
          onDelete={trash}
          empty="Nothing in here yet. Drag files onto this folder on the desktop, or make a note."
        />
      </div>
    </div>
  );
}

/* ─── Preview (images) ──────────────────────────────────── */
export function Preview() {
  const { state, fsApply, notify } = useOS();
  const id = state.docs.preview;
  const item = id ? state.fs[id] : undefined;
  if (!id || !item || item.parent === TRASH || !item.src) return <Missing what="image" />;
  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 grow items-center justify-center px-5">
        <img src={item.src} alt={item.name} className="max-h-full max-w-full rounded-md object-contain" />
      </div>
      <div className="flex items-center justify-end gap-6 px-5 py-3.5 text-[15px]">
        <a href={item.src} download={item.name} className="link flex items-center gap-2">
          <Download size={16} aria-hidden /> Download
        </a>
        <button
          type="button"
          className={QUIET}
          onClick={() => {
            fsApply((fs) => toTrash(fs, [id]));
            sound.playCrunch();
            notify(`${item.name} moved to Trash`);
          }}
        >
          Move to Trash
        </button>
      </div>
    </div>
  );
}

/* ─── Trash ─────────────────────────────────────────────── */
export function Trash() {
  const { state, fsApply, notify } = useOS();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const items = childrenOf(state.fs, TRASH);
  const attempts = state.trashLog.length;

  const restore = (ids: string[]) => {
    fsApply((fs) => putBack(fs, ids));
    setSelected(new Set());
    sound.playPop();
    notify(ids.length === 1 ? `${state.fs[ids[0]]?.name} put back` : `${ids.length} items put back`);
  };
  const erase = (ids?: string[]) => {
    fsApply((fs) => emptyTrash(fs, ids));
    setSelected(new Set());
    setConfirming(false);
    sound.playCrunch();
    notify(ids ? `${ids.length} item${ids.length > 1 ? "s" : ""} deleted forever` : "Trash emptied");
  };

  return (
    <div className="flex h-full flex-col">
      <div className="scroll-quiet min-h-0 grow overflow-y-auto">
        <FileGrid
          items={items}
          selected={selected}
          setSelected={setSelected}
          onOpen={(item) => restore([item.id])}
          onDelete={(ids) => erase(ids)}
          empty="The Trash is empty. Deleted files wait here until you empty it."
        />
        {attempts > 0 && (
          <p className="m-0 px-6 pb-4 text-[15px] leading-relaxed text-sub">
            {attempts === 1 ? "One app has escaped" : `${attempts} apps have escaped`} so far. Last out: {appById(state.trashLog[attempts - 1].id).title}.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 pb-5 pt-3">
        {confirming ? (
          <>
            <span className="mr-auto text-[15px]">Permanently erase {items.length} item{items.length > 1 ? "s" : ""}? This can&apos;t be undone.</span>
            <Key className="h-10 px-4 text-[15px]" onClick={() => setConfirming(false)}>
              Cancel
            </Key>
            <Key accent className="h-10 px-4 text-[15px]" onClick={() => erase()}>
              Empty the Trash
            </Key>
          </>
        ) : (
          <>
            <Key disabled={!selected.size} className="h-10 px-4 text-[15px]" onClick={() => restore([...selected])}>
              Put back
            </Key>
            <Key disabled={!selected.size} className="h-10 px-4 text-[15px]" onClick={() => erase([...selected])}>
              Delete now
            </Key>
            <Key disabled={!items.length} className="h-10 px-4 text-[15px]" onClick={() => setConfirming(true)}>
              Empty the Trash
            </Key>
          </>
        )}
      </div>
    </div>
  );
}
