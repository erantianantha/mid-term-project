import { z } from "zod";
export const city = z.object({
  name: z.string(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  country: z.string().optional(),
  admin1: z.string().optional(),
});
export type City = z.infer<typeof city>;
export const label = (c: City) =>
  [...new Set([c.name, c.admin1, c.country].filter(Boolean))].join(", ");
export const id = (c: City) => c.latitude + "," + c.longitude;
const n = z.number(),
  series = z.array(n).length(7);
const current = z.object({
  time: n,
  temperature_2m: n,
  apparent_temperature: n,
  relative_humidity_2m: n,
  wind_speed_10m: n,
  wind_direction_10m: n,
  surface_pressure: n,
  weather_code: n,
  is_day: n,
  cloud_cover: n,
});
const daily = z.object({
  time: series,
  temperature_2m_max: series,
  temperature_2m_min: series,
  weather_code: series,
  precipitation_probability_max: series,
  sunrise: z.array(n.nullable()).length(7),
  sunset: z.array(n.nullable()).length(7),
});
const hourly = z.object({
  time: z.array(n),
  temperature_2m: z.array(n),
  precipitation_probability: z.array(n),
  wind_speed_10m: z.array(n),
});
const fields = (o: typeof hourly | typeof daily | typeof current) =>
  Object.keys(o.shape)
    .filter((k) => k !== "time")
    .join(",");
const schema = z.object({ timezone: z.string(), current, daily, hourly });
export function parse(data: unknown) {
  const { timezone, current: c, daily: d, hourly: h } = schema.parse(data);
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    day: "numeric",
    month: "short",
    weekday: "short",
  });
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const time = (t: number | null) => (t == null ? "—" : clock.format(t * 1000));
  const start = h.time.findLastIndex((t) => t <= c.time);
  if (start < 0 || Object.values(h).some((v) => v.length < start + 24))
    throw Error("Incomplete hourly data");
  const hours = h.time.slice(start, start + 24).map((t, j) => ({
    clock: time(t),
    stamp: t,
    temp: h.temperature_2m[start + j],
    rain: h.precipitation_probability[start + j],
    wind: h.wind_speed_10m[start + j],
  }));
  const week = d.time.map((t, i) => ({
    date: date.format(t * 1000),
    max: d.temperature_2m_max[i],
    min: d.temperature_2m_min[i],
    rain: d.precipitation_probability_max[i],
    code: d.weather_code[i],
    rise: time(d.sunrise[i]),
    set: time(d.sunset[i]),
  }));
  return { timezone, c, week, hours, updated: time(c.time) };
}
export type Report = ReturnType<typeof parse>;
async function get(url: string, signal: AbortSignal) {
  const res = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!res.ok) throw Error();
  return res.json();
}
export async function weather(p: City, signal: AbortSignal) {
  const params = new URLSearchParams({
    latitude: String(p.latitude),
    longitude: String(p.longitude),
    timezone: "auto",
    timeformat: "unixtime",
    current: fields(current),
    hourly: fields(hourly),
    daily: fields(daily),
    forecast_days: "7",
  });
  return parse(
    await get("https://api.open-meteo.com/v1/forecast?" + params, signal),
  );
}
export async function search(text: string, signal: AbortSignal) {
  const result = await get(
    "https://geocoding-api.open-meteo.com/v1/search?count=6&name=" +
      encodeURIComponent(text),
    signal,
  );
  return z.array(city).parse(result.results ?? []);
}
export function condition(code: number, day = true) {
  if (code >= 95) return "Thunderstorms";
  if ([85, 86].includes(code) || (code >= 71 && code <= 77)) return "Snow";
  if (code >= 61) return "Rain";
  if (code >= 51) return "Drizzle";
  if (code >= 45) return "Fog";
  if (code === 3) return "Overcast";
  if (code > 0) return "Partly cloudy";
  return day ? "Sunny" : "Clear night";
}
export function compass(degrees: number) {
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
    Math.round(degrees / 45) % 8
  ];
}
