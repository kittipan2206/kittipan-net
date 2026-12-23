import type { Localized } from "@/config/profile";
import { BANGKOK } from "./sun";

export interface Weather {
  temp: number;
  code: number;
  /** fine dust, µg/m³; null when the air-quality service is down */
  pm25: number | null;
  fetchedAt: number;
}

const CACHE_KEY = "kos_weather2";
const TTL_MS = 15 * 60_000;
const URL = `https://api.open-meteo.com/v1/forecast?latitude=${BANGKOK.lat}&longitude=${BANGKOK.lon}&current=temperature_2m,weather_code&timezone=Asia%2FBangkok`;

const AIR = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${BANGKOK.lat}&longitude=${BANGKOK.lon}&current=pm2_5`;

export async function loadWeather(): Promise<Weather | null> {
  try {
    const cached = JSON.parse(
      sessionStorage.getItem(CACHE_KEY) ?? "null",
    ) as Weather | null;
    if (cached && Date.now() - cached.fetchedAt < TTL_MS) return cached;
  } catch {}
  try {
    const [res, air] = await Promise.all([
      fetch(URL),
      fetch(AIR)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]);
    if (!res.ok) return null;
    const data = await res.json();
    const pm = air?.current?.pm2_5;
    const weather: Weather = {
      temp: Math.round(data.current.temperature_2m),
      code: data.current.weather_code,
      pm25: typeof pm === "number" ? Math.round(pm) : null,
      fetchedAt: Date.now(),
    };
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify(weather));
    } catch {}
    return weather;
  } catch {
    return null;
  }
}

// WMO weather interpretation codes, grouped.
export function describe(code: number): Localized {
  if (code === 0) return { en: "Clear", th: "ฟ้าโปร่ง" };
  if (code <= 2) return { en: "Partly cloudy", th: "มีเมฆบางส่วน" };
  if (code === 3) return { en: "Overcast", th: "เมฆครึ้ม" };
  if (code <= 48) return { en: "Fog", th: "หมอก" };
  if (code <= 57) return { en: "Drizzle", th: "ฝนปรอย" };
  if (code <= 67) return { en: "Rain", th: "ฝนตก" };
  if (code <= 77) return { en: "Snow", th: "หิมะ" };
  if (code <= 82) return { en: "Rain showers", th: "ฝนตกเป็นช่วง" };
  if (code <= 86) return { en: "Snow showers", th: "หิมะตกเป็นช่วง" };
  return { en: "Thunderstorm", th: "พายุฝนฟ้าคะนอง" };
}

/** Thailand's own PM2.5 bands (Pollution Control Department, 24-hour standard 37.5 µg/m³). */
export function describeAir(pm25: number): Localized {
  if (pm25 <= 15) return { en: "very clean", th: "ดีมาก" };
  if (pm25 <= 25) return { en: "good", th: "ดี" };
  if (pm25 <= 37.5) return { en: "moderate", th: "ปานกลาง" };
  if (pm25 <= 75) return { en: "unhealthy for some", th: "เริ่มมีผลต่อสุขภาพ" };
  return { en: "unhealthy", th: "มีผลต่อสุขภาพ" };
}
