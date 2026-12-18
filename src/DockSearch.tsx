import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { motion } from "framer-motion";
import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { AppWindow, Calculator, CalendarDays, CornerDownLeft, ExternalLink, Globe, Settings as SettingsGlyph } from "lucide-react";
import { useT } from "./i18n";

// The dock's Search popup. It is drawn inside the dock window, like the "add app" popup, so it
// opens right above the Search button and uses the same theme, glass and classes (see Dock.css).

interface AppInfo {
  name: string;
  path: string;
  icon?: string | null;
  is_running?: boolean;
  hwnd?: number | null;
  executable?: string | null;
  all_hwnds?: [number, string][] | null;
  args?: string | null;
}

type Kind = "calc" | "running" | "app" | "action" | "url" | "web";

const RECENT_APPS_KEY = "meruos-search-recent-apps";
const RECENT_APPS_LIMIT = 8;

function readRecentApps(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(RECENT_APPS_KEY) || "[]");
    return Array.isArray(value) ? value.filter((path): path is string => typeof path === "string").slice(0, RECENT_APPS_LIMIT) : [];
  } catch {
    return [];
  }
}

interface Item {
  id: string;
  kind: Kind;
  section: string;
  title: string;
  subtitle?: string;
  app?: AppInfo;
  /** Short verb shown on the selected row and in the footer. */
  hint: string;
  run: () => Promise<void> | void;
}

// ---------------------------------------------------------------- text matching

// One base letter per character, so an index in the folded text is an index in the original.
// Folds case and accents, and treats Turkish dotted and dotless i like a plain i.
function baseChar(ch: string): string {
  if (ch === "ı" || ch === "İ") return "i";
  const first = Array.from(ch.normalize("NFD"))[0] ?? ch;
  return first.toLowerCase();
}

export const fold = (s: string) => Array.from(s, baseChar).join("");

function scoreOne(q: string, name: string): number {
  const n = fold(name);
  if (n === q) return 100;
  if (n.startsWith(q)) return 90 - Math.min(n.length - q.length, 30) / 10;
  const words = n.split(/[\s\-_.()]+/).filter(Boolean);
  if (words.some((w) => w.startsWith(q))) return 75;
  const at = n.indexOf(q);
  if (at >= 0) return 60 - Math.min(at, 20) / 10;
  // Initials: "vsc" finds Visual Studio Code.
  if (q.length >= 2 && words.map((w) => w[0]).join("").startsWith(q)) return 55;
  if (q.length >= 3) {
    let i = 0;
    for (const ch of n) {
      if (ch === q[i]) i++;
      if (i === q.length) return 30;
    }
  }
  return 0;
}

/** 0 when the name does not match. Several words must each match. */
export function score(query: string, name: string): number {
  const whole = scoreOne(query, name);
  if (whole > 0 || !query.includes(" ")) return whole;
  const parts = query.split(/\s+/).filter(Boolean);
  const scores = parts.map((p) => scoreOne(p, name));
  if (scores.some((s) => s === 0)) return 0;
  return scores.reduce((a, b) => a + b, 0) / scores.length - 5;
}

export function Highlight({ text, query }: { text: string; query: string }) {
  const at = query ? fold(text).indexOf(query) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}

// ---------------------------------------------------------------- calculator

type Token = { t: "num"; v: number } | { t: "id"; v: string } | { t: "op"; v: string };

const FUNCTIONS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  log: Math.log10,
  ln: Math.log,
  exp: Math.exp,
  abs: Math.abs,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
};
const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E };

function tokenize(input: string): Token[] | null {
  const s = input
    .toLowerCase()
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/\*\*/g, "^")
    .replace(/(\d)\s*x\s*(?=[\d(.])/g, "$1*")
    .replace(/,/g, ".");
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === " ") {
      i++;
    } else if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (!m) return null;
      out.push({ t: "num", v: parseFloat(m[1]) });
      i += m[1].length;
    } else if (/[a-z]/.test(c)) {
      const m = /^[a-z]+/.exec(s.slice(i));
      if (!m) return null;
      out.push({ t: "id", v: m[0] });
      i += m[0].length;
    } else if ("+-*/^%()".includes(c)) {
      out.push({ t: "op", v: c });
      i++;
    } else {
      return null;
    }
  }
  return out;
}

/** Evaluates a plain arithmetic expression. Returns null unless the whole text is a calculation. */
function calculate(input: string): number | null {
  const tokens = tokenize(input);
  if (!tokens || tokens.length < 2) return null;
  // "42" and "pi" alone are not calculations.
  if (!tokens.some((tk) => tk.t === "op" || (tk.t === "id" && tk.v in FUNCTIONS))) return null;

  let pos = 0;
  const isOp = (v: string) => {
    const tk = tokens[pos];
    return tk !== undefined && tk.t === "op" && tk.v === v;
  };

  const primary = (): number => {
    const tk = tokens[pos++];
    if (!tk) throw new Error("end");
    if (tk.t === "num") return tk.v;
    if (tk.t === "op" && tk.v === "(") {
      const v = expr();
      if (!isOp(")")) throw new Error("paren");
      pos++;
      return v;
    }
    if (tk.t === "id") {
      if (tk.v in CONSTANTS) return CONSTANTS[tk.v];
      const fn = FUNCTIONS[tk.v];
      if (fn && isOp("(")) {
        pos++;
        const v = expr();
        if (!isOp(")")) throw new Error("paren");
        pos++;
        return fn(v);
      }
    }
    throw new Error("token");
  };
  const power = (): number => {
    const base = primary();
    if (isOp("^")) {
      pos++;
      return Math.pow(base, unary());
    }
    return base;
  };
  const unary = (): number => {
    if (isOp("-")) {
      pos++;
      return -unary();
    }
    if (isOp("+")) {
      pos++;
      return unary();
    }
    return power();
  };
  const term = (): number => {
    let v = unary();
    while (isOp("*") || isOp("/") || isOp("%")) {
      const op = (tokens[pos++] as { v: string }).v;
      const r = unary();
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  };
  const expr = (): number => {
    let v = term();
    while (isOp("+") || isOp("-")) {
      const op = (tokens[pos++] as { v: string }).v;
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };

  try {
    const v = expr();
    if (pos !== tokens.length || !Number.isFinite(v)) return null;
    return v;
  } catch {
    return null;
  }
}

const plainNumber = (n: number) => Number(n.toPrecision(12)).toString();
const prettyNumber = (n: number) =>
  new Intl.NumberFormat(undefined, { maximumFractionDigits: 10 }).format(Number(n.toPrecision(12)));

// ---------------------------------------------------------------- misc helpers

const URL_RE = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i;

function looksLikeUrl(q: string): string | null {
  if (/\s/.test(q) || !URL_RE.test(q)) return null;
  return /^https?:\/\//i.test(q) ? q : `https://${q}`;
}

const ACTIONS = [
  { id: "settings", titleKey: "search.action.settings", english: "meruOS Settings", command: "open_settings_window", icon: SettingsGlyph },
  { id: "calendar", titleKey: "search.action.calendar", english: "Calendar", command: "open_calendar_window", icon: CalendarDays },
] as const;

function GlyphFor({ item }: { item: Item }) {
  if (item.kind === "calc") return <Calculator size={17} />;
  if (item.kind === "web") return <Globe size={17} />;
  if (item.kind === "url") return <ExternalLink size={17} />;
  if (item.kind === "action") {
    const action = ACTIONS.find((a) => `x:${a.id}` === item.id);
    if (action) {
      const Glyph = action.icon;
      return <Glyph size={17} />;
    }
  }
  return <AppWindow size={17} />;
}

// ---------------------------------------------------------------- popup

export default function SearchPopup({
  containerRef,
  onClose,
  scale,
  bottom,
  popupWidth,
  anchorX,
  viewportWidth,
  runningApps,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  scale: number;
  bottom: number;
  popupWidth: number;
  /** Where the Search button is, in window pixels. The popup opens above it. */
  anchorX: number | null;
  viewportWidth: number;
  runningApps: AppInfo[];
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const [apps, setApps] = useState<AppInfo[]>([]);
  const [recentPaths, setRecentPaths] = useState<string[]>(readRecentApps);
  const [loading, setLoading] = useState(true);
  const [icons, setIcons] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const q = fold(query.trim());

  // Same keyboard handoff as the "add app" popup: the dock window does not take focus by itself.
  useEffect(() => {
    invoke("set_window_keyboard_focus", { enabled: true })
      .catch(() => {})
      .finally(() => inputRef.current?.focus());
    return () => {
      invoke("set_window_keyboard_focus", { enabled: false }).catch(() => {});
    };
  }, []);

  useEffect(() => {
    invoke<AppInfo[]>("get_installed_apps")
      .then((list) => setApps([...list].sort((a, b) => a.name.localeCompare(b.name))))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const running = useMemo(() => runningApps.filter((a) => a.path !== "start"), [runningApps]);
  const rememberRecent = useCallback((app: AppInfo) => {
    if (!app.path) return;
    const next = [app.path, ...recentPaths.filter((path) => path !== app.path)].slice(0, RECENT_APPS_LIMIT);
    try {
      localStorage.setItem(RECENT_APPS_KEY, JSON.stringify(next));
    } catch {
      // Recent apps still work for this popup even if storage is unavailable.
    }
    setRecentPaths(next);
  }, [recentPaths]);
  const recentApps = useMemo(() => {
    const available = [...running, ...apps];
    return recentPaths
      .map((path) => available.find((app) => app.path === path))
      .filter((app): app is AppInfo => Boolean(app));
  }, [apps, recentPaths, running]);

  // ------------------------------------------------------------ results

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    const runningTitle = t("search.section.running");
    const recentTitle = t("search.section.recent");
    const appsTitle = t("search.section.apps");

    const switchTo = (app: AppInfo) => async () => {
      onClose();
      if (app.all_hwnds && app.all_hwnds.length > 1) {
        await invoke("focus_app_windows", { hwnds: app.all_hwnds.map(([hwnd]) => hwnd) });
      } else if (app.hwnd) {
        await invoke("focus_window", { hwnd: app.hwnd });
      } else {
        await invoke("open_app", { appName: app.path, args: app.args ?? null });
      }
      rememberRecent(app);
    };
    const launch = (app: AppInfo) => async () => {
      onClose();
      await invoke("open_app", { appName: app.path, args: app.args ?? null });
      rememberRecent(app);
    };
    const runningItem = (app: AppInfo): Item => ({
      id: `r:${app.path}:${app.hwnd ?? ""}`,
      kind: "running",
      section: runningTitle,
      title: app.name,
      subtitle:
        app.all_hwnds && app.all_hwnds.length > 1
          ? t("search.windows", { count: app.all_hwnds.length })
          : t("search.running"),
      app,
      hint: t("search.hint.switch"),
      run: switchTo(app),
    });
    const appItem = (app: AppInfo): Item => ({
      id: `a:${app.path}`,
      kind: "app",
      section: appsTitle,
      title: app.name,
      subtitle: t("search.app"),
      app,
      hint: t("search.hint.open"),
      run: launch(app),
    });
    const recentItem = (app: AppInfo): Item => ({
      id: `recent:${app.path}`,
      kind: "app",
      section: recentTitle,
      title: app.name,
      subtitle: t("search.app"),
      app,
      hint: t("search.hint.open"),
      run: launch(app),
    });

    // Nothing typed yet: what is open, recently used apps, then the remaining apps A to Z.
    if (!q) {
      const seen = new Set<string>();
      for (const app of running) {
        seen.add(fold(app.name));
        out.push(runningItem(app));
      }
      for (const app of recentApps) {
        const name = fold(app.name);
        if (seen.has(name)) continue;
        seen.add(name);
        out.push(recentItem(app));
      }
      for (const app of apps) {
        if (out.length >= 30) break;
        if (app.path === "start" || seen.has(fold(app.name))) continue;
        out.push(appItem(app));
      }
      return out;
    }

    const value = calculate(query);
    if (value !== null) {
      const text = plainNumber(value);
      out.push({
        id: "calc",
        kind: "calc",
        section: t("search.section.calc"),
        title: `= ${prettyNumber(value)}`,
        subtitle: query.trim(),
        hint: t("search.hint.copy"),
        run: async () => {
          try {
            await navigator.clipboard.writeText(text);
          } catch {
            return;
          }
          setCopied(true);
          setTimeout(onClose, 450);
        },
      });
    }

    const matches: { item: Item; score: number }[] = [];
    const runningNames = new Set<string>();
    for (const app of running) {
      const s = score(q, app.name);
      if (s > 0) {
        runningNames.add(fold(app.name));
        matches.push({ item: runningItem(app), score: s + 8 });
      }
    }
    for (const app of apps) {
      if (app.path === "start" || runningNames.has(fold(app.name))) continue;
      const s = score(q, app.name);
      if (s > 0) matches.push({ item: appItem(app), score: s });
    }
    matches.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));
    const best = matches.slice(0, 9).map((m) => m.item);
    out.push(...best.filter((i) => i.kind === "running"), ...best.filter((i) => i.kind === "app"));

    for (const action of ACTIONS) {
      const title = t(action.titleKey);
      if (score(q, title) > 0 || score(q, action.english) > 0) {
        out.push({
          id: `x:${action.id}`,
          kind: "action",
          section: "meruOS",
          title,
          subtitle: t("search.action"),
          hint: t("search.hint.open"),
          run: async () => {
            onClose();
            await invoke(action.command);
          },
        });
      }
    }

    const url = looksLikeUrl(query.trim());
    if (url) {
      out.push({
        id: "url",
        kind: "url",
        section: t("search.section.web"),
        title: t("search.openUrl", { url: query.trim() }),
        subtitle: url,
        hint: t("search.hint.open"),
        run: async () => {
          onClose();
          await openUrl(url);
        },
      });
    }

    out.push({
      id: "web",
      kind: "web",
      section: url ? "" : t("search.section.web"),
      title: t("search.web", { query: query.trim() }),
      subtitle: "Google",
      hint: t("search.hint.search"),
      run: async () => {
        onClose();
        await openUrl(`https://www.google.com/search?q=${encodeURIComponent(query.trim())}`);
      },
    });
    return out;
  }, [q, query, apps, running, recentApps, rememberRecent, t, onClose]);

  useEffect(() => {
    setSelected(0);
  }, [q]);

  useEffect(() => {
    setSelected((s) => Math.min(s, Math.max(0, items.length - 1)));
  }, [items.length]);

  // Keep the selected row in view while using the keyboard.
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${selected}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  // Icons for the rows near the top, fetched together so the list does not shift.
  useEffect(() => {
    let active = true;
    const todo = items
      .slice(0, 14)
      .filter((i) => i.app && !i.app.icon && icons[i.app.path] === undefined)
      .map((i) => i.app as AppInfo);
    if (todo.length === 0) return;
    Promise.all(
      todo.map(async (app) => {
        try {
          const icon = await invoke<string | null>("get_app_icon", {
            path: app.path,
            name: app.name,
            hwnd: app.hwnd ?? null,
          });
          return [app.path, icon ?? ""] as const;
        } catch {
          return [app.path, ""] as const;
        }
      })
    ).then((pairs) => {
      if (!active) return;
      setIcons((prev) => {
        const next = { ...prev };
        for (const [path, icon] of pairs) next[path] = icon;
        return next;
      });
    });
    return () => {
      active = false;
    };
  }, [items, icons]);

  // ------------------------------------------------------------ keyboard and focus

  const runItem = useCallback((item: Item | undefined) => {
    if (!item) return;
    Promise.resolve(item.run()).catch((err) => console.error("search action failed:", err));
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    const count = items.length;
    if (e.key === "Escape") {
      onClose();
    } else if (e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      if (count) setSelected((s) => (s + 1) % count);
    } else if (e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey)) {
      e.preventDefault();
      if (count) setSelected((s) => (s - 1 + count) % count);
    } else if (e.key === "Enter") {
      e.preventDefault();
      runItem(items[selected]);
    }
  };
  const keyHandler = useRef(onKeyDown);
  keyHandler.current = onKeyDown;

  useEffect(() => {
    const listener = (e: KeyboardEvent) => keyHandler.current(e);
    const handleMouseDown = (e: MouseEvent) => {
      const popup = containerRef.current;
      if (popup && !popup.contains(e.target as Node)) onClose();
    };
    window.addEventListener("keydown", listener);
    window.addEventListener("blur", onClose);
    document.addEventListener("mousedown", handleMouseDown, true);
    return () => {
      window.removeEventListener("keydown", listener);
      window.removeEventListener("blur", onClose);
      document.removeEventListener("mousedown", handleMouseDown, true);
    };
  }, [containerRef, onClose]);

  // ------------------------------------------------------------ render

  const POPUP_WIDTH = popupWidth;
  const room = viewportWidth / (scale || 1);
  const left =
    anchorX === null
      ? Math.max(8, (room - POPUP_WIDTH) / 2)
      : Math.min(Math.max(8, anchorX / (scale || 1) - POPUP_WIDTH / 2), Math.max(8, room - POPUP_WIDTH - 8));

  const current = items[selected];
  let lastSection: string | null = null;

  return (
    <div className="add-popup-anchor" style={{ zoom: scale, bottom, justifyContent: "flex-start" }}>
      <motion.div
        ref={containerRef}
        className="add-app-popup search-popup"
        style={{ transformOrigin: "bottom center", marginLeft: left, width: POPUP_WIDTH, height: `min(${Math.max(POPUP_WIDTH, 300)}px, calc(100vh - 24px))` }}
        initial={{ opacity: 0, scaleY: 0 }}
        animate={{ opacity: 1, scaleY: 1 }}
        exit={{ opacity: 0, scaleY: 0, transition: { duration: 0.16, ease: "easeIn" } }}
        transition={{
          opacity: { duration: 0.15 },
          scaleY: { type: "spring", stiffness: 300, damping: 28, mass: 0.9 },
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="popup-search-row">
          <svg
            className="popup-search-icon"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            className="popup-search-input"
            placeholder={t("search.placeholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            spellCheck={false}
            autoComplete="off"
          />
        </div>

        <div className="popup-apps-scroll" ref={listRef}>
          {loading && items.length === 0 ? (
            <div aria-hidden>
              {Array.from({ length: 6 }, (_, i) => (
                <div className="popup-app-row popup-skeleton-row" key={i}>
                  <div className="popup-app-icon popup-skeleton-box" />
                  <div className="popup-skeleton-line" />
                </div>
              ))}
            </div>
          ) : (
            items.map((item, idx) => {
              const header = item.section !== lastSection ? item.section : "";
              lastSection = item.section;
              const icon = item.app ? item.app.icon || icons[item.app.path] : undefined;
              const active = idx === selected;
              return (
                <div key={item.id}>
                  {header && <div className="popup-section-label">{header}</div>}
                  <div
                    data-idx={idx}
                    className={`popup-app-row${active ? " selected" : ""}${item.kind === "calc" ? " calc" : ""}`}
                    onClick={() => runItem(item)}
                    onMouseEnter={() => setSelected(idx)}
                  >
                    <div className={`popup-app-icon${icon ? "" : " glyph"}`}>
                      {icon ? (
                        <img src={icon} alt="" draggable={false} />
                      ) : (
                        <GlyphFor item={item} />
                      )}
                    </div>
                    <div className="popup-app-text">
                      <span className="popup-app-name">
                        {item.kind === "app" || item.kind === "running" || item.kind === "action" ? (
                          <Highlight text={item.title} query={q} />
                        ) : (
                          item.title
                        )}
                      </span>
                      {item.subtitle && <span className="popup-app-sub">{item.subtitle}</span>}
                    </div>
                    {active && (
                      <span className="popup-app-hint">
                        {item.kind === "calc" && copied ? t("search.copied") : item.hint}
                        <CornerDownLeft size={12} />
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="popup-hints">
          <span>↑ ↓ {t("search.footer.navigate")}</span>
          <span>
            ↵ {current ? current.hint : t("search.hint.open")} · Esc {t("search.footer.close")}
          </span>
        </div>
      </motion.div>
    </div>
  );
}
