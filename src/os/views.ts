import type { ComponentType } from "react";
import type { AppId } from "./apps";
import { About } from "./apps/About";
import { Beat } from "./apps/Beat";
import { Booth } from "./apps/Booth";
import { Contact } from "./apps/Contact";
import { Folder, Notes, Preview, Trash } from "./apps/Files";
import { Launchpad } from "./apps/Launchpad";
import { Projects } from "./apps/Projects";
import { Settings } from "./apps/Settings";
import { Snake } from "./apps/Snake";
import { Terminal } from "./apps/Terminal";

export const VIEWS: Record<AppId, ComponentType> = {
  about: About,
  projects: Projects,
  terminal: Terminal,
  contact: Contact,
  beat: Beat,
  booth: Booth,
  snake: Snake,
  settings: Settings,
  launchpad: Launchpad,
  trash: Trash,
  notes: Notes,
  folder: Folder,
  preview: Preview,
};
