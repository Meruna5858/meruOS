import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent } from "react";
import { invoke } from "@tauri-apps/api/core";
import { emit, listen } from "@tauri-apps/api/event";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { initTheme } from "./theme";
import { dateLocale, useT, weekdayNames } from "./i18n";
import { daysSinceWeekStart, useWeekStart } from "./weekStart";
import { useCaldav } from "./hooks/useCaldav";
import { useSettingsSync } from "./hooks/useSettingsSync";
import { useWeather } from "./hooks/useWeather";
import { Music2, Pause, Play, SkipBack, SkipForward } from "lucide-react";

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
  music: [340, 160],
};

// Per-widget choices from Settings > Widgets (meruos-widget-opt-*). They follow changes live.
function useOpt(name: string, fallback: string): string {
  const key = `meruos-widget-opt-${name}`;
  const [value, setValue] = useState(() => localStorage.getItem(key) ?? fallback);
  useEffect(() => {
    invoke<Record<string, unknown>>("load_settings")
      .then((all) => {
        if (all?.[key] != null) setValue(String(all[key]));
      })
      .catch(() => {});
  }, []);
  useSettingsSync({ [key]: (v: unknown) => setValue(String(v)) });
  return value;
}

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

function AnalogFace({ now, seconds }: { now: Date; seconds: boolean }) {
  const s = now.getSeconds();
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  return (
    <svg className="widget-analog-face" viewBox="-50 -50 100 100" aria-hidden="true">
      <circle className="face-ring" r="47" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} className={i % 3 === 0 ? "tick major" : "tick"} x1="0" y1={i % 3 === 0 ? -38 : -41} x2="0" y2="-44" transform={`rotate(${i * 30})`} />
      ))}
      <line className="hand hour" x1="0" y1="4" x2="0" y2="-24" transform={`rotate(${h * 30})`} />
      <line className="hand minute" x1="0" y1="6" x2="0" y2="-36" transform={`rotate(${m * 6})`} />
      {seconds && <line className="hand second" x1="0" y1="10" x2="0" y2="-40" transform={`rotate(${s * 6})`} />}
      <circle className="hub" r="2.6" />
    </svg>
  );
}

function ClockWidget() {
  const [now, setNow] = useState(() => new Date());
  const [hour24, setHour24] = useState(() => localStorage.getItem("meruos-time-format-24h") === "true");
  const seconds = useOpt("clock-seconds", "false") === "true";
  const showDate = useOpt("clock-date", "true") !== "false";
  const analog = useOpt("clock-style", "digital") === "analog";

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
  const parts = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", ...(seconds ? { second: "2-digit" as const } : {}), hour12: !hour24 }).formatToParts(now);
  const clock = parts.filter((p) => p.type !== "dayPeriod").map((p) => p.value).join("").trim();
  const period = parts.find((p) => p.type === "dayPeriod")?.value ?? "";
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long" }).format(now);
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(now);

  if (analog) {
    return (
      <div className="widget-analog">
        <AnalogFace now={now} seconds={seconds} />
        <div className="widget-analog-text">
          <div className="widget-line">{weekday}</div>
          {showDate && <div className="widget-sub">{date}</div>}
          <div className="widget-analog-digital">
            {clock}
            {period && <small>{period}</small>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="widget-time">
        <span>{clock}</span>
        {period && <small>{period}</small>}
      </div>
      <div className="widget-line">{weekday}</div>
      {showDate && <div className="widget-sub">{date}</div>}
    </>
  );
}

function WeatherWidget() {
  const t = useT();
  const { temperature, weatherCondition, weatherIcon: Icon, cityName } = useWeather(true);

  const showCity = useOpt("weather-city", "true") !== "false";
  const showCondition = useOpt("weather-condition", "true") !== "false";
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
      {showCondition && <div className="widget-line">{condition || t("widgets.weather.waiting")}</div>}
      {showCity && <div className="widget-sub">{cityName}</div>}
    </>
  );
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// Opens the calendar window on a day. The day goes through local storage for a window that is still
// starting and through an event for one that is already open.
function openCalendar(day: Date) {
  const ms = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  try {
    localStorage.setItem("meruos-calendar-goto", String(ms));
  } catch {
    /* the event still works */
  }
  invoke("open_calendar_window").catch(() => {});
  setTimeout(() => emit("calendar-goto", ms).catch(() => {}), 600);
}

function CalendarWidget({ editing }: { editing: boolean }) {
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

  const showEvents = useOpt("calendar-events", "true") !== "false";
  const showDots = useOpt("calendar-dots", "true") !== "false";
  const hasEvent = (day: Date) => {
    if (!showDots) return false;
    const from = day.getTime();
    const to = from + 86400000;
    return caldav.events.some((e) => e.start < to && e.end > from);
  };

  const upcoming = caldav.connected && showEvents
    ? caldav.events.filter((e) => e.end > now.getTime()).sort((a, b) => a.start - b.start).slice(0, 2)
    : [];
  const when = (e: { start: number; allDay: boolean }) => {
    const d = new Date(e.start);
    const day = sameDay(d, now)
      ? t("calendar.today")
      : d.toLocaleDateString(dateLocale(), { weekday: "short", day: "numeric" });
    return e.allDay ? day : `${day} ${d.toLocaleTimeString(dateLocale(), { hour: "numeric", minute: "2-digit" })}`;
  };

  const stop = (fn: () => void) => (e: ReactMouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <div className="widget-cal-body" onClick={() => !editing && openCalendar(offset === 0 ? now : shown)}>
      <div className="widget-cal-head">
        <span className="widget-line">{shown.toLocaleDateString(dateLocale(), { month: "long", year: "numeric" })}</span>
        <span className="widget-cal-nav">
          {offset !== 0 && (
            <button className="widget-btn" onClick={stop(() => setOffset(0))}>
              {t("calendar.today")}
            </button>
          )}
          <button className="widget-btn" onClick={stop(() => setOffset(offset - 1))} aria-label={t("calendar.previous")}>
            &#8249;
          </button>
          <button className="widget-btn" onClick={stop(() => setOffset(offset + 1))} aria-label={t("calendar.next")}>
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
            <span key={day.getTime()} className={cls} onClick={stop(() => !editing && openCalendar(day))}>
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
    </div>
  );
}

const NOTES_KEY = "meruos-widget-notes-text";

function NotesWidget() {
  const t = useT();
  const [text, setText] = useState(() => localStorage.getItem(NOTES_KEY) ?? "");
  const timer = useRef<number | undefined>(undefined);
  const size = useOpt("notes-size", "medium");
  const color = useOpt("notes-color", "none");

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
    <div className={`widget-notes-body size-${size} tint-${color}`}>
      <div className="widget-notes-head">{t("widgets.notes.title")}</div>
      <textarea
        className="widget-notes-text"
        value={text}
        placeholder={t("widgets.notes.placeholder")}
        spellCheck={false}
        onChange={(e) => change(e.target.value)}
      />
    </div>
  );
}

interface WidgetMediaInfo {
  title: string;
  artist: string;
  is_playing: boolean;
  has_media: boolean;
  artwork?: string[] | null;
}

function MusicWidget() {
  const t = useT();
  const [media, setMedia] = useState<WidgetMediaInfo | null>(null);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      invoke<WidgetMediaInfo | null>("get_media_info")
        .then((next) => { if (active) setMedia(next); })
        .catch(() => {});
    };
    refresh();
    const timer = window.setInterval(refresh, 1500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const control = (command: string) => (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    invoke(command).catch(() => {});
  };
  const hasMedia = Boolean(media?.has_media);
  const artwork = hasMedia ? media?.artwork?.[0] : undefined;

  return (
    <div className="widget-music-body">
      <div className="widget-music-art">
        {artwork ? <img src={artwork} alt="" draggable={false} /> : <Music2 size={30} strokeWidth={1.5} />}
      </div>
      <div className="widget-music-main">
        <div className="widget-music-track">
          <div className="widget-line">{hasMedia ? media?.title : t("widgets.music.waiting")}</div>
          <div className="widget-sub">{hasMedia ? media?.artist : t("widgets.music.desc")}</div>
        </div>
        <div className="widget-music-controls">
          <button className="widget-btn" onClick={control("media_previous")} disabled={!hasMedia} aria-label={t("media.previous")}>
            <SkipBack size={17} />
          </button>
          <button className="widget-btn widget-music-play" onClick={control("media_play_pause")} disabled={!hasMedia} aria-label={media?.is_playing ? t("media.pause") : t("media.play")}>
            {media?.is_playing ? <Pause size={17} /> : <Play size={17} />}
          </button>
          <button className="widget-btn" onClick={control("media_next")} disabled={!hasMedia} aria-label={t("media.next")}>
            <SkipForward size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Widget() {
  useEffect(() => initTheme(), []);
  const scale = useScale();
  const font = useOpt("font", "system");
  // Moving and resizing only works while "Edit" is on in Settings > Widgets.
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const unlisten = listen<boolean>("widget-edit", (e) => setEditing(e.payload === true));
    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  const resize = (corner: Corner) => (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    appWindow.startResizeDragging(corner).catch(() => {});
  };

  return (
    <>
      {/* While editing, the whole card drags the window: children ignore the mouse so the drag region gets it. */}
      <div
        className={`widget widget-${kind} font-${font}${editing ? " editing" : ""}`}
        {...(editing ? { "data-tauri-drag-region": true } : {})}
        style={{ ["--s" as string]: scale, width: `${100 / scale}vw`, height: `${100 / scale}vh` }}
      >
        {kind === "weather" ? <WeatherWidget /> : kind === "calendar" ? <CalendarWidget editing={editing} /> : kind === "notes" ? <NotesWidget /> : kind === "music" ? <MusicWidget /> : <ClockWidget />}
      </div>
      {editing && CORNERS.map((corner) => (
        <span key={corner} className={`widget-grip grip-${corner}`} onPointerDown={resize(corner)} />
      ))}
    </>
  );
}
