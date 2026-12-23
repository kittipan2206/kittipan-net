// Public content only — this repo is public. Private data comes from /api/private/* at runtime.
export type Lang = "th" | "en";
export type Localized = Record<Lang, string>;

export interface SocialLink {
  id: string;
  label: string;
  handle: string;
  url: string;
}

export const profile = {
  name: "Kittipan Sankoh",
  role: {
    en: "Software & Mobile Engineer",
    th: "วิศวกรซอฟต์แวร์และแอปมือถือ",
  } as Localized,
  location: { en: "Bangkok, TH", th: "กรุงเทพฯ" } as Localized,
  timezone: "UTC+7",
  websiteUrl: "https://kittipan.net",
  email: "me@kittipan.net",
  github: "https://github.com/kittipan2206",
  statement: {
    en: "Software and mobile engineer in Bangkok. I build cross-platform apps and web systems, and wire up everything around me, from my smart home to the AI agents that help me work.",
    th: "วิศวกรซอฟต์แวร์และแอปมือถือในกรุงเทพฯ ผมสร้างแอปข้ามแพลตฟอร์มและระบบเว็บ แล้วก็ชอบต่อทุกอย่างรอบตัวให้เป็นระบบ ตั้งแต่บ้านอัจฉริยะไปจนถึง AI agent ที่ช่วยทำงาน",
  } as Localized,
  tools: {
    en: "Mostly Flutter, Next.js and TypeScript, running on Supabase and Cloudflare.",
    th: "ส่วนใหญ่ใช้ Flutter, Next.js และ TypeScript รันบน Supabase กับ Cloudflare",
  } as Localized,
  domains: [
    {
      badge: "Flutter · iOS · Android",
      title: {
        en: "Mobile Application Engineering",
        th: "พัฒนาแอปพลิเคชันมือถือ",
      } as Localized,
      description: {
        en: "Cross-platform apps for Android and iOS, built with Flutter and native device features.",
        th: "แอปข้ามแพลตฟอร์มสำหรับ Android และ iOS ด้วย Flutter เชื่อมกับฟีเจอร์ของเครื่องจริง",
      } as Localized,
    },
    {
      badge: "React · Next.js · TypeScript",
      title: {
        en: "Web & System Architecture",
        th: "สถาปัตยกรรมเว็บและระบบ",
      } as Localized,
      description: {
        en: "Web apps, public portals and secure APIs, served from the edge.",
        th: "เว็บแอป พอร์ทัลสาธารณะ และ API ที่ปลอดภัย ให้บริการจาก edge",
      } as Localized,
    },
  ],
  stack: [
    "Flutter & Dart",
    "React & Next.js",
    "TypeScript",
    "Node.js",
    "Supabase",
    "Cloudflare",
    "Home Assistant",
  ],
  now: {
    text: {
      en: "Building kittipan OS, a personal operating system for the web.",
      th: "กำลังสร้าง kittipan OS ระบบปฏิบัติการส่วนตัวบนเว็บ",
    } as Localized,
    updated: "2026-12-23",
  },
  links: [
    {
      id: "linkedin",
      label: "LinkedIn",
      handle: "in/kittipan-sankoh",
      url: "https://www.linkedin.com/in/kittipan-sankoh/",
    },
    {
      id: "github",
      label: "GitHub",
      handle: "kittipan2206",
      url: "https://github.com/kittipan2206",
    },
    {
      id: "facebook",
      label: "Facebook",
      handle: "yourkittipan",
      url: "https://facebook.com/yourkittipan",
    },
    {
      id: "email",
      label: "Email",
      handle: "me@kittipan.net",
      url: "mailto:me@kittipan.net",
    },
  ] as SocialLink[],
};

export interface Project {
  /** also the address: /work/<id>/ */
  id: string;
  name: string;
  year: string;
  /** one line for lists */
  line: Localized;
  kind: Localized;
  summary: Localized;
  points: Localized[];
  stack: string[];
  /** desktop and phone captures, plus an optional walkthrough */
  shots: { wide: string; phone: string; video?: string; poster?: string };
  /** colour the captures sit on */
  ground: string;
  links: { label: string; url: string }[];
}

// Public work only: private repos and client projects never go here (the repo is public).
export const projects: Project[] = [
  {
    id: "khuandon",
    name: "Khuan Don Agriculture Portal",
    year: "2026",
    line: {
      en: "Villagers file requests from their phone and track them by code, without a trip to the office.",
      th: "ชาวบ้านแจ้งเรื่องผ่านมือถือ ติดตามด้วยรหัส ไม่ต้องเดินทางไปสำนักงาน",
    },
    kind: { en: "Public services for a local government", th: "บริการประชาชนขององค์กรท้องถิ่น" },
    summary: {
      en: "Online farming services for Khuan Don, a subdistrict in Satun. People file a request from their phone, follow it by code and read farming news, all without a trip to the office.",
      th: "บริการด้านการเกษตรออนไลน์ของ อบต.ควนโดน จ.สตูล ชาวบ้านแจ้งเรื่องผ่านมือถือ ติดตามสถานะด้วยรหัส และอ่านข่าวงานเกษตรได้ โดยไม่ต้องเดินทางไปสำนักงาน",
    },
    points: [
      { en: "Every request gets a code to track it by, with updates sent by email", th: "ทุกเรื่องที่แจ้งมีรหัสให้ติดตาม พร้อมแจ้งความคืบหน้าทางอีเมล" },
      { en: "Staff write news and services themselves, sort them by dragging, and pin places on a map", th: "เจ้าหน้าที่เขียนข่าวและบริการเองได้ ลากเรียงลำดับ และปักหมุดบนแผนที่" },
      { en: "Designed in Thai and for phones first, because that is what people there have", th: "ออกแบบเป็นภาษาไทยและคิดจากมือถือก่อน เพราะคนในพื้นที่มีแค่มือถือ" },
    ],
    stack: ["Next.js", "Supabase", "Tiptap", "Leaflet", "Resend"],
    shots: { wide: "/projects/khuandon-wide.jpg", phone: "/projects/khuandon-phone.jpg", video: "/projects/khuandon.mp4", poster: "/projects/khuandon.jpg" },
    ground: "#d8d2c0",
    links: [{ label: "Open live site", url: "https://khuandon-web.vercel.app" }],
  },
  {
    id: "kittipan-os",
    name: "kittipan OS",
    year: "2026",
    line: { en: "The system you are using now.", th: "ระบบที่คุณกำลังใช้อยู่ตอนนี้" },
    kind: { en: "Personal site that works like a computer", th: "เว็บส่วนตัวที่ทำงานเหมือนคอมพิวเตอร์" },
    summary: {
      en: "A personal operating system for the web. Guests explore the desktop, and the owner unlocks a private side behind Cloudflare Access.",
      th: "ระบบปฏิบัติการส่วนตัวบนเว็บ คนทั่วไปเข้ามาเล่นบนเดสก์ท็อปได้ ส่วนเจ้าของปลดล็อกพื้นที่ส่วนตัวผ่าน Cloudflare Access",
    },
    points: [
      { en: "The light follows the real sun over Bangkok, worked out in the browser. Drag it to see another hour", th: "แสงทั้งระบบเปลี่ยนตามดวงอาทิตย์จริงเหนือกรุงเทพฯ คำนวณในเบราว์เซอร์ ลากดวงอาทิตย์เพื่อดูเวลาอื่นได้" },
      { en: "The skyline is drawn in code, with real weather, dust levels and moon phase", th: "เส้นขอบฟ้าวาดด้วยโค้ดทั้งหมด ใช้สภาพอากาศ ค่าฝุ่น และข้างขึ้นข้างแรมจริง" },
      { en: "Owner sign-in is checked twice, and private links never ship in the page", th: "การเข้าระบบของเจ้าของตรวจสองชั้น และลิงก์ส่วนตัวไม่เคยอยู่ในหน้าเว็บ" },
      { en: "A static site on Cloudflare that costs 0 baht a month to run", th: "เป็น static site บน Cloudflare ค่าใช้จ่าย 0 บาทต่อเดือน" },
    ],
    stack: ["Next.js", "TypeScript", "Tailwind", "Canvas", "Web Audio", "Cloudflare Pages"],
    shots: { wide: "/projects/kittipan-os-wide.jpg", phone: "/projects/kittipan-os-phone.jpg" },
    ground: "#2c4a63",
    links: [{ label: "Read the source", url: "https://github.com/kittipan2206/kittipan-net" }],
  },
];

export const archive: { name: string; note: Localized; url: string; year: string }[] = [
  {
    name: "rpi-wifi-fix",
    year: "2023",
    note: { en: "Simultaneous AP + client Wi-Fi on a Raspberry Pi", th: "ให้ Raspberry Pi เป็นทั้ง access point และต่อ Wi-Fi พร้อมกัน" },
    url: "https://github.com/kittipan2206/rpi-wifi-fix",
  },
  {
    name: "smart-bus-app",
    year: "2023",
    note: { en: "Flutter app for a smart bus system", th: "แอป Flutter สำหรับระบบรถบัสอัจฉริยะ" },
    url: "https://github.com/kittipan2206/smart-bus-app",
  },
  {
    name: "music_playlist_app",
    year: "2025",
    note: { en: "Flutter music playlist app for Android and iOS", th: "แอปเพลย์ลิสต์เพลงด้วย Flutter ทั้ง Android และ iOS" },
    url: "https://github.com/kittipan2206/music_playlist_app",
  },
  {
    name: "Maker Tutor",
    year: "2017",
    note: { en: "Arduino tutorials on YouTube", th: "ช่อง YouTube สอน Arduino" },
    url: "https://www.youtube.com/channel/UCaDCwZpf36YyALB5D_LvWlA",
  },
];

export const projectById = (id: string | null | undefined) => projects.find((p) => p.id === id);

export const pick = (value: Localized, lang: Lang) => value[lang];
