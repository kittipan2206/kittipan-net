"use client";

import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { profile } from "@/config/profile";
import { sound } from "@/lib/sound";
import { copyText, downloadVCard } from "../actions";
import { useOS } from "../state";
import { Key } from "../ui";

export function Contact() {
  const { state, notify } = useOS();
  const { lang } = state;
  const qr = useRef<HTMLDivElement>(null);

  const saveQR = () => {
    const canvas = qr.current?.querySelector("canvas");
    if (!canvas) return;
    const a = document.createElement("a");
    a.download = "kittipan-net-qr.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
  };

  return (
    <div className="flex min-h-full flex-col gap-9 px-6 pb-8 pt-4 wide:grid wide:grid-cols-[1fr_232px] wide:px-10">
      <div className="flex flex-col">
        <h1 className="m-0 text-[38px] font-bold leading-[1.08] tracking-[-0.02em]">{lang === "th" ? "ทักมาได้เลย" : "Say hello"}</h1>
        <p className="m-0 mt-3 max-w-[42ch] text-[17px] leading-relaxed text-sub">
          {lang === "th" ? "อีเมลคือทางที่เร็วที่สุด เขียนมาเป็นไทยหรืออังกฤษก็ได้" : "Email is the quickest way to reach me, in Thai or English."}
        </p>
        <a href={`mailto:${profile.email}`} className="link mt-7 self-start text-[clamp(24px,7cqw,32px)] !font-bold tracking-[-0.01em]">
          {profile.email}
        </a>
        <div className="mt-7 flex flex-wrap gap-3">
          <Key
            accent
            className="h-[50px] px-[22px] text-[16px]"
            onClick={() => {
              downloadVCard();
              sound.playSuccessChime();
              notify("Contact saved to your downloads");
            }}
          >
            Save contact
          </Key>
          <Key className="h-[50px] px-5 text-[16px]" onClick={async () => notify((await copyText(profile.email)) ? "Email copied" : "Your browser blocked the clipboard")}>
            Copy email
          </Key>
        </div>
        <ul className="m-0 mt-auto flex list-none flex-wrap gap-x-7 gap-y-2 p-0 pt-9 text-[16px]">
          {profile.links
            .filter((l) => l.url.startsWith("http"))
            .map((l) => (
              <li key={l.id}>
                <a href={l.url} target="_blank" rel="me noopener noreferrer" className="link">
                  {l.label}
                </a>
              </li>
            ))}
        </ul>
      </div>
      <div className="flex flex-col items-start gap-4 wide:items-center wide:self-center">
        <div ref={qr} className="rounded-lg bg-white p-4 shadow-window">
          <QRCodeCanvas value={`${profile.websiteUrl}/#contact`} size={200} fgColor="#171715" bgColor="#ffffff" level="M" marginSize={0} />
        </div>
        <button type="button" onClick={saveQR} className="link text-[15px]">
          {lang === "th" ? "บันทึก QR เป็นรูป" : "Save this QR as an image"}
        </button>
      </div>
    </div>
  );
}
