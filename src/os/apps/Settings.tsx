"use client";

import type { ReactNode } from "react";
import { sound } from "@/lib/sound";
import { seedFs } from "../files";
import { useNow } from "../hooks";
import { playTimelapse } from "../Instrument";
import { LIGHTS } from "../MenuBar";
import { INSTALL_MESSAGE, installApp } from "../pwa";
import { useOS, type Accent } from "../state";
import { bangkokTime, sunTimes } from "../sun";
import { Key } from "../ui";
import { BUILT_AT, COMMIT, VERSION } from "../version";

const SWATCH: Record<Accent, string> = { orange: "#ff5500", green: "#3fcf6e", blue: "#2f7bff" };

function Choice<T extends string>({ label, value, options, onChange, swatch }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; swatch?: Record<string, string> }) {
  return (
    <div role="group" aria-label={label} className="segmented flex-wrap self-start">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => {
            sound.playToggleClick(true);
            onChange(o.value);
          }}
          className="!normal-case"
        >
          {swatch && <span aria-hidden className="size-3 rounded-full" style={{ background: swatch[o.value] }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => {
        sound.playToggleClick(!on);
        onChange(!on);
      }}
      className="group relative h-8 w-[54px] shrink-0 rounded-full bg-chip shadow-[inset_0_0_0_1.5px_var(--sub)] transition-colors duration-200 aria-checked:bg-accent aria-checked:shadow-none"
    >
      <span aria-hidden className="absolute left-1 top-1 size-6 rounded-full bg-sub transition-transform duration-300 [transition-timing-function:var(--ease)] group-aria-checked:translate-x-[22px] group-aria-checked:bg-accent-ink" />
    </button>
  );
}

const Row = ({ title, hint, stack, children }: { title: string; hint: string; stack?: boolean; children: ReactNode }) => (
  <div className={stack ? "flex flex-col gap-3 py-3.5" : "flex items-center justify-between gap-6 py-3.5"}>
    <div>
      <div className="text-[16px] font-semibold">{title}</div>
      <div className="text-[15px] leading-snug text-sub">{hint}</div>
    </div>
    {children}
  </div>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid gap-x-8 border-t border-line py-4 first:border-0 first:pt-0 wide:grid-cols-[132px_1fr]">
    <h2 className="m-0 pt-3 text-[20px] font-bold tracking-[-0.01em]">{title}</h2>
    <div>{children}</div>
  </section>
);

export function Settings() {
  const { state, setPrefs, setSound, setLang, setTheme, setMotion, notify, fsApply } = useOS();
  const now = useNow(60_000);
  const times = now ? sunTimes(now) : null;

  return (
    <div className="px-6 pb-9 pt-1 wide:px-10">
      <Section title="Light">
        <Row title="Time of day" hint={times ? `The sun is up from ${bangkokTime(times.sunrise)} to ${bangkokTime(times.sunset)} in Bangkok today.` : "Follows the real sun over Bangkok."} stack>
          <Choice label="Time of day" value={state.themePref} options={LIGHTS} onChange={setTheme} />
          <button type="button" onClick={playTimelapse} className="link self-start text-[15px]">
            Play a whole day
          </button>
        </Row>
        <Row title="Accent" hint="The one bright colour: buttons, marks and clock digits." stack>
          <Choice
            label="Accent"
            value={state.accent}
            options={(["orange", "green", "blue"] as const).map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))}
            swatch={SWATCH}
            onChange={(accent) => setPrefs({ accent })}
          />
        </Row>
      </Section>

      <Section title="Desktop">
        <Row title="Bangkok wallpaper" hint="The skyline, drawn live. Off gives you a plain backdrop.">
          <Switch label="Bangkok wallpaper" on={state.wallpaper === "sky"} onChange={(on) => setPrefs({ wallpaper: on ? "sky" : "plain" })} />
        </Row>
        <Row title="Moving wallpaper" hint="Clouds, trains, twinkling stars, and rain when it rains.">
          <Switch label="Moving wallpaper" on={state.live} onChange={(live) => setPrefs({ live })} />
        </Row>
        <Row title="Apps on the desktop" hint="Show every app beside your files, as well as in the dock.">
          <Switch label="Apps on the desktop" on={state.desktopApps} onChange={(desktopApps) => setPrefs({ desktopApps })} />
        </Row>
        <Row title="Custom pointer" hint="Square pointer that frames whatever you can press.">
          <Switch label="Custom pointer" on={state.cursor === "custom"} onChange={(on) => setPrefs({ cursor: on ? "custom" : "system" })} />
        </Row>
        <Row title="Screensaver" hint="A drifting clock when nobody is here." stack>
          <Choice
            label="Screensaver"
            value={state.screensaver}
            options={[
              { value: "off", label: "Never" },
              { value: "1m", label: "After 1 minute" },
              { value: "5m", label: "After 5 minutes" },
            ]}
            onChange={(screensaver) => setPrefs({ screensaver })}
          />
        </Row>
      </Section>

      <Section title="General">
        <Row title="Language" hint="For what I write. Menus stay in English.">
          <Choice
            label="Language"
            value={state.lang}
            options={[
              { value: "en", label: "English" },
              { value: "th", label: "ไทย" },
            ]}
            onChange={setLang}
          />
        </Row>
        <Row title="Sound" hint="Key clicks and chimes.">
          <Switch label="Sound" on={state.sound} onChange={setSound} />
        </Row>
        <Row title="Less motion" hint="Turns off animation. Your system setting is always respected.">
          <Switch label="Less motion" on={state.motion === "reduced"} onChange={(on) => setMotion(on ? "reduced" : "system")} />
        </Row>
      </Section>

      <Section title="System">
        <p className="m-0 py-3 text-[15px] leading-relaxed text-sub">
          Version {VERSION}, build {COMMIT}
          {BUILT_AT && `, ${BUILT_AT}`}. Runs on Cloudflare for 0 baht a month.{" "}
          <a href="https://github.com/kittipan2206/kittipan-net/blob/main/CHANGELOG.md" target="_blank" rel="noopener noreferrer" className="link">
            What&apos;s new
          </a>
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Key className="h-11 px-4 text-[15px]" onClick={async () => notify(INSTALL_MESSAGE[await installApp()])}>
            Install as an app
          </Key>
          <Key
            className="h-11 px-4 text-[15px]"
            onClick={() => {
              if (!window.confirm("Reset the desktop? Your notes, folders and icon layout go back to the originals.")) return;
              fsApply(() => seedFs());
              window.dispatchEvent(new CustomEvent("kos:icons", { detail: "cleanup" }));
              notify("Desktop reset");
            }}
          >
            Reset files and desktop
          </Key>
        </div>
      </Section>
    </div>
  );
}
