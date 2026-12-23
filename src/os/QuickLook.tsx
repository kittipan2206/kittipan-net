"use client";

import { clsx } from "clsx";
import { appById, type AppId } from "./apps";
import { childrenOf } from "./files";
import { AppIcon, FileIcon } from "./icons";
import { useOS } from "./state";
import { Key, Modal } from "./ui";

/** Space on a desktop icon: a glance without opening anything. Space or Esc puts it away. */
export function QuickLook({ id, onClose, onOpen }: { id: string; onClose: () => void; onOpen: () => void }) {
  const { state } = useOS();
  const file = state.fs[id];
  const name = file?.name ?? appById(id as AppId).title;
  const inside = file?.kind === "folder" ? childrenOf(state.fs, id) : [];
  return (
    <Modal label={`Quick look: ${name}`} onClose={onClose} className="w-[min(680px,calc(100vw-32px))]">
      <div
        onKeyDown={(e) => {
          if (e.key !== " ") return;
          e.preventDefault();
          onClose();
        }}
        className="flex max-h-[80vh] flex-col overflow-hidden rounded-lg bg-panel shadow-window"
      >
        <div className={clsx("min-h-0 grow overflow-y-auto", file?.kind === "image" && "flex items-center justify-center bg-lcd")}>
          {file?.kind === "image" && <img src={file.src} alt={name} className="max-h-[66vh] w-full object-contain" />}
          {file?.kind === "note" && <p className="m-0 whitespace-pre-wrap px-9 py-8 text-[16px] leading-relaxed">{file.content || "This note is empty."}</p>}
          {file?.kind === "folder" && (
            <ul className="m-0 flex list-none flex-wrap items-end gap-6 px-9 py-8">
              {inside.map((f) => (
                <li key={f.id} className="flex flex-col items-center gap-2 text-[14px]">
                  <FileIcon kind={f.kind} src={f.src} content={f.content} size={64} />
                  {f.name}
                </li>
              ))}
              {!inside.length && <li>This folder is empty.</li>}
            </ul>
          )}
          {!file && (
            <div className="flex flex-col items-center py-14">
              <AppIcon id={id as AppId} size={128} />
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-4 px-5 py-3.5">
          <span className="truncate text-[15px] font-semibold">{name}</span>
          <Key autoFocus onClick={onOpen} className="h-9 px-4 text-[14px]">
            Open
          </Key>
        </div>
      </div>
    </Modal>
  );
}
