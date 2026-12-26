import { useEffect, useState, useRef } from "react";
import {
  Cloud,
  CloudRain,
  CloudSun,
  CloudLightning,
  CloudFog,
  Sun,
  Moon,
  Snowflake,
  CloudMoon,
  Navigation,
  Search,
  Star,
  RefreshCw,
  Wind,
  Droplets,
  Gauge,
  Sunrise,
  Sunset,
  Globe2,
  MapPin,
} from "lucide-react";
import { z } from "zod";
import {
  weather,
  search,
  city,
  condition,
  id,
  label,
  compass,
  type City,
  type Report,
} from "./forecast";
import "./styles.css";

const sample = {
  name: "Mumbai",
  country: "India",
  latitude: 19.08,
  longitude: 72.88,
};
function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem("atlas:" + key) ?? "null");
  } catch {
    return null;
  }
}
function Icon({
  code,
  day = true,
  size = 22,
}: {
  code: number;
  day?: boolean;
  size?: number;
}) {
  const name = condition(code, day);
  const Symbol = {
    Thunderstorms: CloudLightning,
    Snow: Snowflake,
    Rain: CloudRain,
    Drizzle: CloudRain,
    Fog: CloudFog,
    Overcast: Cloud,
    "Partly cloudy": day ? CloudSun : CloudMoon,
    Sunny: Sun,
    "Clear night": Moon,
  }[name];
  return <Symbol size={size} aria-label={name} />;
}
function Dashboard({
  report: r,
  imperial,
}: {
  report: Report;
  imperial: boolean;
}) {
  const [metric, choose] = useState<"temp" | "rain" | "wind">("temp");
  const [index, focus] = useState(0);
  const [day, select] = useState(0);
  const temp = (n: number) => Math.round(imperial ? n * 1.8 + 32 : n) + "°";
  const wind = (n: number) =>
    Math.round(imperial ? n / 1.609344 : n) + (imperial ? " mph" : " km/h");
  const format = (n: number) =>
    metric === "temp" ? temp(n) : metric === "rain" ? n + "%" : wind(n);
  const values = r.hours.map((h) => h[metric]);
  const low = metric === "temp" ? Math.min(...values) - 1 : 0;
  const high = metric === "rain" ? 100 : Math.max(...values) + 1;
  const { c, week } = r;
  const active = week[day];
  const lowest = Math.min(...week.map((d) => d.min)),
    highest = Math.max(...week.map((d) => d.max));
  return (
    <div className="layout">
      <div className="left">
        <section className={"hero " + (c.is_day ? "day" : "night")}>
          <div className="scene" aria-hidden="true"></div>
          <small>
            {week[0].date} · {r.updated} local time
          </small>
          <div className="degrees">
            {temp(c.temperature_2m)}
            <Icon code={c.weather_code} day={!!c.is_day} size={52} />
          </div>
          <h2>{condition(c.weather_code, !!c.is_day)}</h2>
          <p>
            Feels like {temp(c.apparent_temperature)} · High {temp(week[0].max)}{" "}
            · Low {temp(week[0].min)}
          </p>
        </section>
        <section className="stats">
          <div>
            <Wind />
            Wind
            <b>
              {wind(c.wind_speed_10m)} {compass(c.wind_direction_10m)}
            </b>
          </div>
          <div>
            <Droplets />
            Humidity<b>{c.relative_humidity_2m}%</b>
          </div>
          <div>
            <Cloud />
            Cloud cover<b>{c.cloud_cover}%</b>
          </div>
          <div>
            <Gauge />
            Pressure<b>{Math.round(c.surface_pressure)} hPa</b>
          </div>
        </section>
        <section className="hourly">
          <div className="row">
            <h2>Next 24 hours</h2>
            <div className="tabs">
              {(["temp", "rain", "wind"] as const).map((k) => (
                <button
                  key={k}
                  aria-pressed={k === metric}
                  onClick={() => choose(k)}
                >
                  {{ temp: "Temp", wind: "Wind", rain: "Precip." }[k]}
                </button>
              ))}
            </div>
          </div>
          <p aria-live="polite">
            {r.hours[index].clock} · <b>{format(values[index])}</b>
          </p>
          <div className="chart">
            {r.hours.map((h, i) => (
              <button
                key={h.stamp}
                aria-label={h.clock + " " + format(values[i])}
                aria-pressed={index === i}
                onFocus={() => focus(i)}
                onClick={() => focus(i)}
                onMouseEnter={() => focus(i)}
              >
                <i
                  style={{
                    height:
                      Math.max(3, (100 * (values[i] - low)) / (high - low)) +
                      "%",
                  }}
                />
                {i % 4 === 0 && <span>{h.clock}</span>}
              </button>
            ))}
          </div>
        </section>
      </div>
      <section className="week">
        <h2>7-day outlook</h2>
        <p>Precipitation chance · Low / High</p>
        {week.map((d, i) => (
          <button
            key={d.date}
            aria-pressed={day === i}
            onClick={() => select(i)}
          >
            <b>{i === 0 ? "Today" : d.date.split(" ")[0]}</b>
            <Icon code={d.code} />
            <small>{d.rain}%</small>
            <span>{temp(d.min)}</span>
            <div className="track">
              <i
                style={{
                  left:
                    (100 * (d.min - lowest)) / (highest - lowest || 1) + "%",
                  width:
                    (100 * (d.max - d.min)) / (highest - lowest || 1) + "%",
                }}
              />
            </div>
            <b>{temp(d.max)}</b>
          </button>
        ))}
        <div className="sun" aria-live="polite">
          <b>
            {active.date} · {condition(active.code)}
          </b>
          <div className="row">
            <div>
              <Sunrise />
              Sunrise<strong>{active.rise}</strong>
            </div>
            <div>
              <Sunset />
              Sunset<strong>{active.set}</strong>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
export default function App() {
  const [places, save] = useState<City[]>(
    () => z.array(city).safeParse(read("places")).data ?? [],
  );
  const [location, change] = useState<City>(() => places[0] ?? sample);
  const [imperial, switchUnits] = useState(() => read("imperial") === true);
  const [query, edit] = useState("");
  const [options, list] = useState<City[]>([]);
  const [report, set] = useState<Report>();
  const [message, status] = useState("");
  const [loading, wait] = useState(true);
  const [error, fail] = useState(false);
  const [storageError, warn] = useState(false);
  const controller = useRef<AbortController>();
  function store(key: string, value: unknown) {
    try {
      localStorage.setItem("atlas:" + key, JSON.stringify(value));
    } catch {
      warn(true);
    }
  }
  function cancel() {
    controller.current?.abort();
    list([]);
    status("");
  }
  function open(c: City) {
    cancel();
    edit("");
    set(undefined);
    fail(false);
    wait(true);
    change({ ...c });
  }
  useEffect(() => {
    const task = new AbortController();
    weather(location, task.signal)
      .then((next) => {
        if (!task.signal.aborted) set(next);
      })
      .catch(() => {
        if (!task.signal.aborted) fail(true);
      })
      .finally(() => {
        if (!task.signal.aborted) wait(false);
      });
    return () => task.abort();
  }, [location]);
  async function lookup() {
    cancel();
    if (query.trim().length < 2) return status("Enter at least two letters.");
    const task = (controller.current = new AbortController());
    status("Searching…");
    try {
      const cities = await search(query.trim(), task.signal);
      if (task.signal.aborted) return;
      list(cities);
      status(cities.length ? "" : "No matching cities. Try another spelling.");
    } catch {
      if (!task.signal.aborted)
        status("City search unavailable. Please retry.");
    }
  }
  function locate() {
    cancel();
    const task = (controller.current = new AbortController());
    const denied = () => {
      if (!task.signal.aborted)
        status("Location unavailable. Allow access or search by city.");
    };
    if (!navigator.geolocation) return denied();
    status("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!task.signal.aborted)
          open({
            name: "Current location",
            latitude: +coords.latitude.toFixed(2),
            longitude: +coords.longitude.toFixed(2),
          });
      },
      denied,
      { timeout: 12000 },
    );
  }
  const saved = places.some((c) => id(c) === id(location));
  return (
    <>
      <header>
        <strong>
          <Globe2 />
          Atlas <span>Weather</span>
        </strong>
        <div className="search">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void lookup();
            }}
          >
            <input
              aria-label="City"
              type="search"
              placeholder="Search a city"
              value={query}
              onChange={(e) => {
                cancel();
                edit(e.target.value);
              }}
            />
            <button aria-label="Search">
              <Search size={19} />
            </button>
          </form>
          {options.length > 0 && (
            <div className="menu">
              {options.map((c, i) => (
                <button key={i} onClick={() => open(c)}>
                  {label(c)}
                </button>
              ))}
              <button onClick={cancel}>Close</button>
            </div>
          )}
        </div>
        <button className="locate" onClick={locate}>
          <Navigation size={16} />
          Use my location
        </button>
        <button
          className="unit"
          aria-label="Change units"
          onClick={() => {
            store("imperial", !imperial);
            switchUnits(!imperial);
          }}
        >
          {imperial ? "°F" : "°C"}
        </button>
      </header>
      <main>
        <div role="status">{message}</div>
        {storageError && <p>Storage unavailable. Changes last until reload.</p>}
        {places.length > 0 && (
          <nav aria-label="Saved cities">
            {places.map((c) => (
              <button key={id(c)} onClick={() => open(c)}>
                <MapPin size={14} />
                {label(c)}
              </button>
            ))}
          </nav>
        )}
        <div className="title">
          <h1>{label(location)}</h1>
          {location.name !== "Current location" && (
            <button
              aria-label={saved ? "Remove saved city" : "Save city"}
              aria-pressed={saved}
              onClick={() => {
                const next = saved
                  ? places.filter((c) => id(c) !== id(location))
                  : [location, ...places];
                save(next);
                store("places", next);
              }}
            >
              <Star fill={saved ? "#ffbc44" : "none"} />
            </button>
          )}
          <button
            aria-label="Refresh forecast"
            disabled={loading}
            onClick={() => open(location)}
          >
            <RefreshCw size={19} />
          </button>
        </div>
        {loading && (
          <section role="status">Loading the latest forecast…</section>
        )}
        {error && (
          <section role="alert">
            Forecast unavailable. Check your connection.
            <button onClick={() => open(location)}>Try again</button>
          </section>
        )}
        {report && <Dashboard report={report} imperial={imperial} />}
      </main>
      <footer>
        Local forecast times · Rounded device coordinates shared on request ·{" "}
        <a href="https://open-meteo.com/">Open-Meteo</a> / GeoNames
      </footer>
    </>
  );
}
