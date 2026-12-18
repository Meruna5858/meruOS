import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { motion } from "framer-motion";
import { invoke } from "@tauri-apps/api/core";
import { AppWindow, Lock, Moon, Power, RotateCw, Settings as SettingsGlyph } from "lucide-react";
import { useT } from "./i18n";
import { fold, score, Highlight } from "./DockSearch";

interface AppInfo {
  name: string;
  path: string;
  icon: string | null;
  is_running: boolean;
  is_pinned?: boolean;
  hwnd?: number;
  all_hwnds?: [number, string][];
  args?: string;
}

// Icons are asked for only when a row scrolls into view, and remembered for the next opening.
const iconCache = new Map<string, string>();

function AppIcon({ app, className }: { app: AppInfo; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(app.icon ?? iconCache.get(app.path) ?? null);

  useEffect(() => {
    if (src !== null) return;
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      invoke<string | null>("get_app_icon", { path: app.path, name: app.name, hwnd: null })
        .then((icon) => {
          iconCache.set(app.path, icon ?? "");
          if (alive) setSrc(icon ?? "");
        })
        .catch(() => {
          if (alive) setSrc("");
        });
    });
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [app.path, app.name, src]);

  return (
    <div ref={ref} className={`${className}${src ? "" : " glyph"}`}>
      {src ? <img src={src} alt="" draggable={false} /> : <AppWindow size={17} />}
    </div>
  );
}

type PowerAction = "lock" | "sleep" | "restart" | "shutdown";

function letterOf(name: string): string {
  const c = fold(name.trim()).charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : "#";
}

export default function StartPopup({
  containerRef,
  onClose,
  scale,
  bottom,
  popupWidth,
  anchorX,
  viewportWidth,
  pinnedApps,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  scale: number;
  bottom: number;
  popupWidth: number;
  /** Where the Start button is, in window pixels. The popup opens above it. */
  anchorX: number | null;
  viewportWidth: number;
  pinnedApps: AppInfo[];
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(-1);
  const [apps, setApps] = useState<AppInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState<PowerAction | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const q = fold(query.trim());

  // Same keyboard handoff as the other dock popups: the dock window does not take focus by itself.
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
      .then((list) => setApps([...list].sort((a, b) => fold(a.name).localeCompare(fold(b.name)))))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const pinned = useMemo(() => pinnedApps.filter((a) => a.path !== "start").slice(0, 12), [pinnedApps]);

  // The A–Z list, or the matches while typing.
  const list = useMemo(() => {
    if (!q) return apps;
    return apps
      .map((app) => ({ app, s: score(q, app.name) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || a.app.name.localeCompare(b.app.name))
      .map((x) => x.app);
  }, [apps, q]);

  const launch = useCallback(
    async (app: AppInfo) => {
      onClose();
      try {
        await invoke("open_app", { appName: app.path, args: app.args ?? null });
      } catch (err) {
        console.error("start: launch failed", err);
      }
    },
    [onClose]
  );

  useEffect(() => {
    setSelected(q ? 0 : -1);
  }, [q]);

  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${selected}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  // ------------------------------------------------------------ power

  const confirmTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(confirmTimer.current), []);

  const power = (action: PowerAction) => {
    // Restart and shut down lose unsaved work, so they need a second click.
    if ((action === "restart" || action === "shutdown") && confirm !== action) {
      setConfirm(action);
      clearTimeout(confirmTimer.current);
      confirmTimer.current = setTimeout(() => setConfirm(null), 3000);
      return;
    }
    onClose();
    invoke("power_action", { action }).catch((err) => console.error("start: power action failed", err));
  };

  const openSettings = () => {
    onClose();
    invoke("open_settings_window").catch(() => {});
  };

  // ------------------------------------------------------------ keyboard and focus

  const onKeyDown = (e: KeyboardEvent) => {
    const count = list.length;
    if (e.key === "Escape") {
      onClose();
    } else if (e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      if (count) setSelected((s) => (s + 1) % count);
    } else if (e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey)) {
      e.preventDefault();
      if (count) setSelected((s) => (s <= 0 ? count - 1 : s - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const app = list[selected];
      if (app) launch(app);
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
      ? 8
      : Math.min(Math.max(8, anchorX / (scale || 1) - POPUP_WIDTH / 2), Math.max(8, room - POPUP_WIDTH - 8));

  let lastLetter = "";
  const powerButtons: { action: PowerAction; icon: typeof Lock; label: string }[] = [
    { action: "lock", icon: Lock, label: t("start.lock") },
    { action: "sleep", icon: Moon, label: t("start.sleep") },
    { action: "restart", icon: RotateCw, label: t("start.restart") },
    { action: "shutdown", icon: Power, label: t("start.shutdown") },
  ];
  const confirming = powerButtons.find((b) => b.action === confirm);

  return (
    <div className="add-popup-anchor" style={{ zoom: scale, bottom, justifyContent: "flex-start" }}>
      <motion.div
        ref={containerRef}
        className="add-app-popup start-popup"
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
            placeholder={t("start.search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            spellCheck={false}
            autoComplete="off"
          />
        </div>

        <div className="popup-apps-scroll" ref={listRef}>
          {!q && pinned.length > 0 && (
            <>
              <div className="popup-section-label">{t("start.pinned")}</div>
              <div className="start-grid">
                {pinned.map((app) => (
                  <div className="start-tile" key={app.path} title={app.name} onClick={() => launch(app)}>
                    <AppIcon app={app} className="start-tile-icon" />
                    <span className="start-tile-name">{app.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="popup-section-label">{q ? t("start.results") : t("start.allApps")}</div>
          {loading ? (
            <div aria-hidden>
              {Array.from({ length: 5 }, (_, i) => (
                <div className="popup-app-row popup-skeleton-row" key={i}>
                  <div className="popup-app-icon popup-skeleton-box" />
                  <div className="popup-skeleton-line" />
                </div>
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="start-empty">{t("start.noResults")}</div>
          ) : (
            list.map((app, idx) => {
              const letter = q ? "" : letterOf(app.name);
              const header = letter && letter !== lastLetter ? letter : "";
              if (letter) lastLetter = letter;
              return (
                <div key={`${app.path}:${idx}`}>
                  {header && <div className="start-letter">{header}</div>}
                  <div
                    data-idx={idx}
                    className={`popup-app-row${idx === selected ? " selected" : ""}`}
                    onClick={() => launch(app)}
                    onMouseEnter={() => setSelected(idx)}
                  >
                    <AppIcon app={app} className="popup-app-icon" />
                    <div className="popup-app-text">
                      <span className="popup-app-name">
                        <Highlight text={app.name} query={q} />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="start-footer">
          <button className="start-foot-btn start-foot-settings" onClick={openSettings} title={t("start.settings")}>
            <SettingsGlyph size={15} />
            <span>{t("start.settings")}</span>
          </button>
          <div className="start-power">
            {confirming && <span className="start-confirm">{t("start.confirm", { action: confirming.label })}</span>}
            {powerButtons.map(({ action, icon: Icon, label }) => (
              <button
                key={action}
                className={`start-foot-btn start-power-btn${confirm === action ? " confirm" : ""}`}
                onClick={() => power(action)}
                title={label}
                aria-label={label}
              >
                <Icon size={15} />
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
