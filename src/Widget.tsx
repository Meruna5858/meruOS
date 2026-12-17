import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { initTheme } from "./theme";
import { dateLocale, useT, weekdayNames } from "./i18n";
import { daysSinceWeekStart, useWeekStart } from "./weekStart";
import { useCaldav } from "./hooks/useCaldav";
import { useWeather } from "./hooks/useWeather";

// A desktop widget is a small window; its label ("widget-clock", "widget-weather") says which one it is.
const appWindow = getCurrentWebviewWindow();
const kind = appWindow.label.replace(/^widget-/, "");

// Default size of each card in CSS pixels (kept in step with widgets.rs). The card is drawn at this
// size and scaled to the window, so dragging a corner makes everything bigger or smaller together.
const BASE: Record<string, [number, number]> = {
  clock: [280, 160],
  weather: [240, 160],
  calendar: [300, 330],
  notes: [260, 240],
};

type Corner = "NorthWest" | "NorthEast" | "SouthWest" | "SouthEast";
const CORNERS: Corner[] = ["NorthWest", "NorthEast", "SouthWest", "SouthEast"];

function useScale(): number {
  const [bw, bh] = BASE[kind] ?? BASE.clock;
  const measure = () => Math.min(window.innerWidth / bw, window.innerHeight / bh) || 1;
  const [scale, setScale] = useState(measure);
  useEffect(() => {
    const onResize = () => setScale(measure());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return scale;
}

function ClockWidget() {
  const [now, setNow] = useState(() => new Date());
  const [hour24, setHour24] = useState(() => localStorage.getItem("meruos-time-format-24h") === "true");

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Follows the 24-hour switch in Settings.
  useEffect(() => {
    const id = setInterval(() => setHour24(localStorage.getItem("meruos-time-format-24h") === "true"), 5000);
    return () => clearInterval(id);
  }, []);

  const locale = dateLocale();
  const parts = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", hour12: !hour24 }).formatToParts(now);
  const clock = parts.filter((p) => p.type !== "dayPeriod").map((p) => p.value).join("").trim();
  const period = parts.find((p) => p.type === "dayPeriod")?.value ?? "";
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long" }).format(now);
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(now);

  return (
    <>
      <div className="widget-time">
        <span>{clock}</span>
        {period && <small>{period}</small>}
      </div>
      <div className="widget-line">{weekday}</div>
      <div className="widget-sub">{date}</div>
    </>
  );
}

function WeatherWidget() {
  const t = useT();
  const { temperature, weatherCondition, weatherIcon: Icon, cityName } = useWeather(true);

  const key = `weather.condition.${weatherCondition.toLowerCase().replace(/ /g, "")}`;
  const translated = weatherCondition ? t(key) : "";
  const condition = translated && translated !== key ? translated : weatherCondition;

  return (
    <>
      <div className="widget-weather-top">
        <Icon size={46} strokeWidth={1.6} />
        <div className="widget-time">
          <span>{temperature === null ? "–" : `${Math.round(temperature)}°`}</span>
        </div>
      </div>
      <div className="widget-line">{condition || t("widgets.weather.waiting")}</div>
      <div className="widget-sub">{cityName}</div>
    </>
  );
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function CalendarWidget() {
  const t = useT();
  const weekStart = useWeekStart();
  const caldav = useCaldav();
  const [now, setNow] = useState(() => new Date());
  const [offset, setOffset] = useState(0);

  // Rolls over at midnight.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const shown = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const cells = useMemo(() => {
    const lead = daysSinceWeekStart(shown, weekStart);
    const days = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
    const total = Math.ceil((lead + days) / 7) * 7;
    return Array.from({ length: total }, (_, i) => new Date(shown.getFullYear(), shown.getMonth(), 1 - lead + i));
  }, [shown.getFullYear(), shown.getMonth(), weekStart]);

  const hasEvent = (day: Date) => {
    const from = day.getTime();
    const to = from + 86400000;
    return caldav.events.some((e) => e.start < to && e.end > from);
  };

  const upcoming = caldav.connected
    ? caldav.events.filter((e) => e.end > now.getTime()).sort((a, b) => a.start - b.start).slice(0, 2)
    : [];
  const when = (e: { start: number; allDay: boolean }) => {
    const d = new Date(e.start);
    const day = sameDay(d, now)
      ? t("calendar.today")
      : d.toLocaleDateString(dateLocale(), { weekday: "short", day: "numeric" });
    return e.allDay ? day : `${day} ${d.toLocaleTimeString(dateLocale(), { hour: "numeric", minute: "2-digit" })}`;
  };

  return (
    <>
      <div className="widget-cal-head">
        <span className="widget-line">{shown.toLocaleDateString(dateLocale(), { month: "long", year: "numeric" })}</span>
        <span className="widget-cal-nav">
          {offset !== 0 && (
            <button className="widget-btn" onClick={() => setOffset(0)}>
              {t("calendar.today")}
            </button>
          )}
          <button className="widget-btn" onClick={() => setOffset(offset - 1)} aria-label={t("calendar.previous")}>
            &#8249;
          </button>
          <button className="widget-btn" onClick={() => setOffset(offset + 1)} aria-label={t("calendar.next")}>
            &#8250;
          </button>
        </span>
      </div>
      <div className="widget-cal-grid">
        {weekdayNames("narrow", weekStart).map((n, i) => (
          <span key={i} className="widget-cal-dow">
            {n}
          </span>
        ))}
        {cells.map((day) => {
          const outside = day.getMonth() !== shown.getMonth();
          const cls = ["widget-cal-day", outside && "outside", sameDay(day, now) && "today", hasEvent(day) && "has-event"]
            .filter(Boolean)
            .join(" ");
          return (
            <span key={day.getTime()} className={cls}>
              {day.getDate()}
            </span>
          );
        })}
      </div>
      {upcoming.length > 0 && (
        <div className="widget-cal-events">
          {upcoming.map((e) => (
            <div key={e.uid + e.start} className="widget-cal-event" style={{ ["--c" as string]: e.color ?? "var(--meruos-accent)" }}>
              <i />
              <span className="widget-cal-event-title">{e.title}</span>
              <span className="widget-sub">{when(e)}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

const NOTES_KEY = "meruos-widget-notes-text";

function NotesWidget() {
  const t = useT();
  const [text, setText] = useState(() => localStorage.getItem(NOTES_KEY) ?? "");
  const timer = useRef<number | undefined>(undefined);

  // The settings file is the source of truth; local storage only makes the first paint instant.
  useEffect(() => {
    invoke<Record<string, unknown>>("load_settings")
      .then((s) => {
        const saved = s?.[NOTES_KEY];
        if (typeof saved === "string") setText(saved);
      })
      .catch(() => {});
  }, []);

  const change = (value: string) => {
    setText(value);
    try {
      localStorage.setItem(NOTES_KEY, value);
    } catch {
      /* the settings file still gets it */
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      invoke("save_setting", { key: NOTES_KEY, value }).catch(() => {});
    }, 500);
  };

  return (
    <>
      <div className="widget-notes-head">{t("widgets.notes.title")}</div>
      <textarea
        className="widget-notes-text"
        value={text}
        placeholder={t("widgets.notes.placeholder")}
        spellCheck={false}
        onChange={(e) => change(e.target.value)}
      />
    </>
  );
}

export default function Widget() {
  useEffect(() => initTheme(), []);
  const scale = useScale();

  const resize = (corner: Corner) => (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    appWindow.startResizeDragging(corner).catch(() => {});
  };

  return (
    <>
      {/* The whole card drags the window: children ignore the mouse so the drag region gets it. */}
      <div
        className={`widget widget-${kind}`}
        data-tauri-drag-region
        style={{ ["--s" as string]: scale, width: `${100 / scale}vw`, height: `${100 / scale}vh` }}
      >
        {kind === "weather" ? <WeatherWidget /> : kind === "calendar" ? <CalendarWidget /> : kind === "notes" ? <NotesWidget /> : <ClockWidget />}
      </div>
      {CORNERS.map((corner) => (
        <span key={corner} className={`widget-grip grip-${corner}`} onPointerDown={resize(corner)} />
      ))}
    </>
  );
}
