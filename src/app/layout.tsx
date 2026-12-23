import type { Metadata, Viewport } from "next";
import { Doto, IBM_Plex_Mono, IBM_Plex_Sans_Thai } from "next/font/google";
import "./globals.css";

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});
const sans = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});
const dot = Doto({
  subsets: ["latin"],
  weight: ["800"],
  variable: "--font-dot",
  display: "swap",
});

const description =
  "Software and mobile engineer in Bangkok. A personal operating system for the web, lit by the real sun over the city.";

export const metadata: Metadata = {
  metadataBase: new URL("https://kittipan.net"),
  title: "Kittipan Sankoh, software and mobile engineer",
  description,
  authors: [{ name: "Kittipan Sankoh", url: "https://kittipan.net" }],
  openGraph: {
    type: "website",
    url: "https://kittipan.net",
    siteName: "kittipan OS",
    title: "Kittipan Sankoh, software and mobile engineer",
    description,
    images: [
      { url: "/og.jpg", width: 1200, height: 630, alt: "The kittipan OS desktop over the Bangkok skyline" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kittipan Sankoh, software and mobile engineer",
    description,
    images: ["/og.jpg"],
  },
  icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "kittipan OS", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#14171c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Runs before paint: picks the lighting phase so the first frame is already day or night.
// Approximates Bangkok sunrise/sunset (≈06:10/18:10); state.tsx refines it with real solar math.
const prePaint = `(function(){var d=document.documentElement;try{var p=localStorage.getItem('kos_theme');if(!p||p==='auto'){var f=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()).split(':');var t=+f[0]*60+ +f[1];p=t<355||t>1135?'night':t<415?'dawn':t<1065?'day':'dusk';}d.dataset.phase=p;var a=localStorage.getItem('kos_accent');if(a)d.dataset.accent=a;var w=localStorage.getItem('kos_wallpaper');if(w)d.dataset.wallpaper=w;if(localStorage.getItem('kos_motion')==='reduced')d.dataset.motion='reduced';}catch(e){d.dataset.phase='night';}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${mono.variable} ${sans.variable} ${dot.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: prePaint }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
