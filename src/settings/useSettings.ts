import { useState, useEffect, useCallback } from "react";
import { parseCcLayout, parsePanelOrder, type CcLayout, type PanelId } from "../panelOrder";
import { invoke } from "@tauri-apps/api/core";
import { listen, emit } from "@tauri-apps/api/event";
import { getVersion } from "@tauri-apps/api/app";
import type { UpdateCheckResult } from "../updater";
import { useSettingsSync } from "../hooks/useSettingsSync";
import { hexToHsl, DEFAULT_ACCENT_COLOR, STYLE_OPACITY, type ThemePreset } from "../theme";
import { DEFAULT_DUAL_CLOCK_ZONE } from "../dualClock";
import { parseNotchDateFormat, parseNotchDatePosition, type NotchDateFormat, type NotchDatePosition } from "../notchDate";
import type { WidgetConfig, MonitorInfo, MonitorMode } from "./types";

function saveSetting(key: string, value: string) {
  localStorage.setItem(key, value);
  invoke("save_setting", { key, value }).catch(console.error);
}

function readBool(val: string | null): boolean {
  return val === "true";
}

export const DOCK_MENU_IDS = ["calendar", "settings", "taskmgr", "restart", "clearicons", "quit"];

function parseMenuItems(val: unknown): string[] {
  try {
    const parsed = typeof val === "string" ? JSON.parse(val) : val;
    return Array.isArray(parsed) ? parsed.filter((id): id is string => DOCK_MENU_IDS.includes(id)) : DOCK_MENU_IDS;
  } catch {
    return DOCK_MENU_IDS;
  }
}

export interface HiddenDockApp { id: string; name: string }

function parseHiddenApps(val: unknown): HiddenDockApp[] {
  try {
    const parsed = typeof val === "string" ? JSON.parse(val) : val;
    return Array.isArray(parsed)
      ? parsed.filter((h): h is HiddenDockApp => !!h && typeof h.id === "string" && typeof h.name === "string")
      : [];
  } catch {
    return [];
  }
}

function parseDrives(val: string | null): string[] {
  try {
    const parsed = JSON.parse(val ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((d): d is string => typeof d === "string") : [];
  } catch {
    return [];
  }
}

export function useSettings() {
  const [autostart, setAutostart] = useState(false);
  const [weatherEnabled, setWeatherEnabled] = useState(true);
  const [calendarEnabled, setCalendarEnabled] = useState(true);
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [timerSoundEnabled, setTimerSoundEnabled] = useState(true);
  const [notchTimerProgress, setNotchTimerProgress] = useState(
    () => localStorage.getItem("meruos-notch-timer-progress") !== "false"
  );
  const [stopwatchEnabled, setStopwatchEnabled] = useState(true);
  const [dualClockEnabled, setDualClockEnabled] = useState(
    () => localStorage.getItem("meruos-dual-clock-enabled") === "true"
  );
  const [dateEnabled, setDateEnabled] = useState(
    () => localStorage.getItem("meruos-notch-date-enabled") === "true"
  );
  const [dateFormat, setDateFormat] = useState<NotchDateFormat>(
    () => parseNotchDateFormat(localStorage.getItem("meruos-notch-date-format"))
  );
  const [datePosition, setDatePosition] = useState<NotchDatePosition>(
    () => parseNotchDatePosition(localStorage.getItem("meruos-notch-date-position"))
  );
  const [dualClockZone, setDualClockZone] = useState(
    () => localStorage.getItem("meruos-dual-clock-zone") || DEFAULT_DUAL_CLOCK_ZONE
  );
  const [dualClockLabel, setDualClockLabel] = useState(
    () => localStorage.getItem("meruos-dual-clock-label") || DEFAULT_DUAL_CLOCK_ZONE
  );
  const [musicModeEnabled, setMusicModeEnabled] = useState(true);
  const [musicCompactNotch, setMusicCompactNotch] = useState(true);
  const [agentApi, setAgentApi] = useState(() => localStorage.getItem("meruos-agent-api") === "true");
  const [notchScrollVolume, setNotchScrollVolume] = useState(
    () => localStorage.getItem("meruos-notch-scroll-volume") !== "false"
  );
  const [rememberMode, setRememberMode] = useState(
    () => localStorage.getItem("meruos-notch-remember-mode") === "true"
  );
  const [shelfPersist, setShelfPersist] = useState(
    () => localStorage.getItem("meruos-shelf-persist") === "true"
  );
  const [volumeOverlayEnabled, setVolumeOverlayEnabled] = useState(true);
  const [volumeEdgeEnabled, setVolumeEdgeEnabled] = useState(
    () => localStorage.getItem("meruos-volume-edge-enabled") !== "false"
  );
  const [brightnessOverlayEnabled, setBrightnessOverlayEnabled] = useState(
    () => localStorage.getItem("meruos-brightness-overlay-enabled") !== "false"
  );
  const [brightnessEdgeEnabled, setBrightnessEdgeEnabled] = useState(
    () => localStorage.getItem("meruos-brightness-edge-enabled") !== "false"
  );
  const [mediaAmbienceEnabled, setMediaAmbienceEnabled] = useState(true);
  const [mediaCompactGlowEnabled, setMediaCompactGlowEnabled] = useState(true);
  const [mediaArtworkThemeEnabled, setMediaArtworkThemeEnabled] = useState(
    () => localStorage.getItem("meruos-media-artwork-theme") === "true"
  );
  const [mediaLayout, setMediaLayout] = useState<"classic" | "compact">(
    () => (localStorage.getItem("meruos-media-layout") as "classic" | "compact") || "classic"
  );
  const [cornersEnabled, setCornersEnabled] = useState(
    () => localStorage.getItem("meruos-corners-enabled") === "true"
  );
  const [showUpdateIndicator, setShowUpdateIndicator] = useState(
    () => localStorage.getItem("meruos-show-update-indicator") !== "false"
  );
  const [timeFormat24h, setTimeFormat24h] = useState(
    () => localStorage.getItem("meruos-time-format-24h") === "true"
  );
  const [legacyMode, setLegacyMode] = useState(
    () => localStorage.getItem("meruos-legacy-mode") === "true"
  );
  const [ramSaver, setRamSaver] = useState(
    () => localStorage.getItem("meruos-ram-saver") === "true"
  );
  const [ramUltra, setRamUltra] = useState(
    () => localStorage.getItem("meruos-ram-ultra") === "true"
  );
  const [tempUnitFahrenheit, setTempUnitFahrenheit] = useState(false);
  const [cityName, setCityName] = useState("");
  const [cityQuery, setCityQuery] = useState("");
  const [citySearchResults, setCitySearchResults] = useState<
    Array<{ name: string; country: string; latitude: number; longitude: number }>
  >([]);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [statusWidgets, setStatusWidgets] = useState<WidgetConfig>({
    left: ["weather"],
    right: ["battery"],
  });
  const [dockEnabled, setDockEnabled] = useState(true);
  const [dockPreviewEnabled, setDockPreviewEnabled] = useState(true);
  const [dockAttentionEnabled, setDockAttentionEnabled] = useState(true);
  const [dockConsoleWindows, setDockConsoleWindows] = useState(() => localStorage.getItem("meruos-dock-console-windows") === "true");
  const [dockSearchEnabled, setDockSearchEnabled] = useState(true);
  const [dockStartProvider, setDockStartProvider] = useState(
    () => localStorage.getItem("meruos-dock-start-provider") || "meruos"
  );
  const [dockSearchProvider, setDockSearchProvider] = useState(
    () => localStorage.getItem("meruos-dock-search-provider") || "meruos"
  );
  const [dockSearchShortcut, setDockSearchShortcut] = useState(
    () => localStorage.getItem("meruos-dock-search-shortcut") || ""
  );
  const [dockCalendarEnabled, setDockCalendarEnabled] = useState(true);
  const [dockTray, setDockTray] = useState(
    () => localStorage.getItem("meruos-dock-tray-enabled") !== "false"
  );
  const [dockShowDesktop, setDockShowDesktop] = useState(
    () => localStorage.getItem("meruos-dock-show-desktop-corner") === "true"
  );
  const [panelControlCenter, setPanelControlCenter] = useState(
    () => localStorage.getItem("meruos-panel-control-center-enabled") !== "false"
  );
  const [panelOrder, setPanelOrder] = useState<PanelId[] | null>(
    () => parsePanelOrder(localStorage.getItem("meruos-panel-order"))
  );
  const [ccLayout, setCcLayout] = useState<CcLayout>(
    () => parseCcLayout(localStorage.getItem("meruos-cc-layout"))
  );
  const [panelStatus, setPanelStatus] = useState(
    () => localStorage.getItem("meruos-panel-status-enabled") !== "false"
  );
  const [panelShelf, setPanelShelf] = useState(
    () => localStorage.getItem("meruos-panel-shelf-enabled") !== "false"
  );
  const [panelClipboard, setPanelClipboard] = useState(
    () => localStorage.getItem("meruos-panel-clipboard-enabled") !== "false"
  );
  const [panelNotifications, setPanelNotifications] = useState(
    () => localStorage.getItem("meruos-panel-notifications-enabled") !== "false"
  );
  const [dockTaskView, setDockTaskView] = useState(
    () => localStorage.getItem("meruos-dock-taskview-enabled") === "true"
  );
  const [dockRecycle, setDockRecycle] = useState(
    () => localStorage.getItem("meruos-dock-recycle-enabled") === "true"
  );
  const [dockMenuItems, setDockMenuItems] = useState<string[]>(() => parseMenuItems(localStorage.getItem("meruos-dock-menu-items")));
  const [dockIndicator, setDockIndicator] = useState(() => localStorage.getItem("meruos-dock-indicator") ?? "bar");
  const [panelScrollDirection, setPanelScrollDirection] = useState(() => localStorage.getItem("meruos-notch-scroll-direction") ?? "down");
  const [weekStart, setWeekStart] = useState(() => localStorage.getItem("meruos-week-start") ?? "auto");
  const [dockDrives, setDockDrives] = useState<string[]>(() => parseDrives(localStorage.getItem("meruos-dock-drives")));
  const [hiddenDockApps, setHiddenDockApps] = useState<HiddenDockApp[]>(() => parseHiddenApps(localStorage.getItem("meruos-dock-hidden-apps")));
  const [dockIconOnly, setDockIconOnly] = useState(
    () => localStorage.getItem("meruos-dock-icon-only") === "true"
  );
  const [startIcon, setStartIcon] = useState(
    () => localStorage.getItem("meruos-start-icon") || "default"
  );
  const [notchEnabled, setNotchEnabled] = useState(
    () => localStorage.getItem("meruos-notch-enabled") !== "false"
  );
  const [dockAdaptive, setDockAdaptive] = useState(
    () => localStorage.getItem("meruos-dock-adaptive") === "true"
  );
  const [dockFloatGap, setDockFloatGap] = useState(
    () => localStorage.getItem("meruos-dock-float-gap") ?? "0"
  );
  const [dockWinNumberEnabled, setDockWinNumberEnabled] = useState(
    () => localStorage.getItem("meruos-dock-win-number-enabled") !== "false"
  );
  const [dockMixedReorder, setDockMixedReorder] = useState(
    () => localStorage.getItem("meruos-dock-mixed-reorder") === "true"
  );
  const [dockMode, setDockMode] = useState(() => {
    const raw = localStorage.getItem("meruos-dock-mode") || "smart";
    return raw === "auto-hide" ? "smart" : raw;
  });
  const [notchMode, setNotchMode] = useState("fixed");
  const [dockMonitorMode, setDockMonitorMode] = useState<MonitorMode>(
    () => (localStorage.getItem("meruos-dock-monitor-mode") as MonitorMode) || "primary"
  );
  const [dockMonitorId, setDockMonitorId] = useState(
    () => localStorage.getItem("meruos-dock-monitor-id") || ""
  );
  const [notchMonitorMode, setNotchMonitorMode] = useState<MonitorMode>(
    () => (localStorage.getItem("meruos-notch-monitor-mode") as MonitorMode) || "primary"
  );
  const [notchMonitorId, setNotchMonitorId] = useState(
    () => localStorage.getItem("meruos-notch-monitor-id") || ""
  );
  const [dockModeByMonitor, setDockModeByMonitor] = useState<Record<string, string>>({});
  const [notchModeByMonitor, setNotchModeByMonitor] = useState<Record<string, string>>({});
  const [monitors, setMonitors] = useState<MonitorInfo[]>([]);
  const [lowBatteryThreshold, setLowBatteryThreshold] = useState(20);
  const [hasBattery, setHasBattery] = useState(() => localStorage.getItem("meruos-has-battery") !== "false");
  const [updateStatus, setUpdateStatus] = useState<
    "idle" | "checking" | "available" | "uptodate" | "error" | "downloading" | "installing"
  >("idle");
  const [updateVersion, setUpdateVersion] = useState("");
  const [appVersion, setAppVersion] = useState("");
  const [autoUpdate, setAutoUpdate] = useState(
    () => localStorage.getItem("meruos-auto-update") === "true"
  );
  const [prereleaseChannel, setPrereleaseChannel] = useState(
    () => localStorage.getItem("meruos-update-channel") === "prerelease"
  );
  const [scale, setScale] = useState(
    () => parseFloat(localStorage.getItem("meruos-scale") || "1.0")
  );
  const [themeMode, setThemeMode] = useState(
    () => localStorage.getItem("meruos-theme-mode") || "dark"
  );
  const [themeColor, setThemeColor] = useState(
    () => localStorage.getItem("meruos-theme-color") || "#007aff"
  );
  const [themeOpacity, setThemeOpacity] = useState(() => {
    const val = localStorage.getItem("meruos-theme-opacity");
    return val !== null ? parseFloat(val) : 0.8;
  });
  const [themeSaturation, setThemeSaturation] = useState(() => {
    const val = localStorage.getItem("meruos-theme-saturation");
    return val !== null ? parseFloat(val) : 0.5;
  });
  const [themeBrightness, setThemeBrightness] = useState(() => {
    const val = localStorage.getItem("meruos-theme-brightness");
    return val !== null ? parseFloat(val) : 0.15;
  });
  const [themeStyle, setThemeStyle] = useState(() => localStorage.getItem("meruos-theme-style") || "solid");
  const [themeAccent, setThemeAccent] = useState(() => localStorage.getItem("meruos-theme-accent") || "mono");
  const [themeAccentColor, setThemeAccentColor] = useState(
    () => localStorage.getItem("meruos-theme-accent-color") || DEFAULT_ACCENT_COLOR
  );
  const [exportStatus, setExportStatus] = useState<"idle" | "exporting" | "success" | "error">("idle");
  const [importStatus, setImportStatus] = useState<"idle" | "importing" | "success" | "error">("idle");
  const [resetStatus, setResetStatus] = useState<"idle" | "confirm" | "resetting">("idle");
  const [uninstallStatus, setUninstallStatus] = useState<"idle" | "confirm" | "uninstalling" | "error">("idle");
  const [uninstallError, setUninstallError] = useState("");

  // ── Load all settings from backend + localStorage ──
  const loadAllSettings = useCallback(async () => {
    try {
      const settings: Record<string, string> = await invoke("load_settings");
      const getVal = (key: string) => {
        const val = settings[key];
        if (val !== undefined && val !== null) return String(val);
        return localStorage.getItem(key);
      };

      const apply = <T>(val: string | null, setter: (v: T) => void, transform: (v: string) => T) => {
        if (val !== null) setter(transform(val));
      };

      apply(getVal("meruos-weather-enabled"), setWeatherEnabled, readBool);
      apply(getVal("meruos-calendar-enabled"), setCalendarEnabled, readBool);
      apply(getVal("meruos-timer-enabled") ?? getVal("meruos-calendar-enabled"), setTimerEnabled, readBool);
      apply(getVal("meruos-timer-sound-enabled"), setTimerSoundEnabled, readBool);
      apply(getVal("meruos-notch-timer-progress"), setNotchTimerProgress, readBool);
      apply(getVal("meruos-stopwatch-enabled") ?? getVal("meruos-calendar-enabled"), setStopwatchEnabled, readBool);
      apply(getVal("meruos-dual-clock-enabled"), setDualClockEnabled, readBool);
      apply(getVal("meruos-dual-clock-zone"), setDualClockZone, (v) => v);
      apply(getVal("meruos-dual-clock-label"), setDualClockLabel, (v) => v);
      apply(getVal("meruos-notch-date-enabled"), setDateEnabled, readBool);
      apply(getVal("meruos-notch-date-format"), setDateFormat, parseNotchDateFormat);
      apply(getVal("meruos-notch-date-position"), setDatePosition, parseNotchDatePosition);
      apply(getVal("meruos-music-mode-enabled"), setMusicModeEnabled, readBool);
      apply(getVal("meruos-music-compact-notch"), setMusicCompactNotch, readBool);
      apply(getVal("meruos-notch-scroll-volume"), setNotchScrollVolume, (v) => v !== "false");
      apply(getVal("meruos-agent-api"), setAgentApi, (v) => v === "true");
      apply(getVal("meruos-shelf-persist"), setShelfPersist, (v) => v === "true");
      apply(getVal("meruos-notch-remember-mode"), setRememberMode, (v) => v === "true");
      apply(getVal("meruos-volume-overlay-enabled"), setVolumeOverlayEnabled, readBool);
      apply(getVal("meruos-brightness-overlay-enabled"), setBrightnessOverlayEnabled, readBool);
      apply(getVal("meruos-media-ambience-enabled"), setMediaAmbienceEnabled, readBool);
      apply(getVal("meruos-media-compact-glow-enabled"), setMediaCompactGlowEnabled, readBool);
      apply(getVal("meruos-media-artwork-theme"), setMediaArtworkThemeEnabled, (v) => v === "true");
      apply(getVal("meruos-corners-enabled"), setCornersEnabled, readBool);
      apply(getVal("meruos-time-format-24h"), setTimeFormat24h, readBool);
      apply(getVal("meruos-legacy-mode"), setLegacyMode, readBool);
      apply(getVal("meruos-show-update-indicator"), setShowUpdateIndicator, readBool);
      apply(getVal("meruos-ram-saver"), setRamSaver, (v) => v === "true");
      apply(getVal("meruos-ram-ultra"), setRamUltra, readBool);
      apply(getVal("meruos-auto-update"), setAutoUpdate, readBool);
      apply(getVal("meruos-update-channel"), setPrereleaseChannel, (v) => v === "prerelease");
      apply(getVal("meruos-volume-edge-enabled"), setVolumeEdgeEnabled, readBool);
      apply(getVal("meruos-brightness-edge-enabled"), setBrightnessEdgeEnabled, readBool);
      apply(getVal("meruos-dock-enabled"), setDockEnabled, readBool);
      apply(getVal("meruos-dock-preview-enabled"), setDockPreviewEnabled, readBool);
      apply(getVal("meruos-dock-attention-enabled"), setDockAttentionEnabled, (v) => v !== "false");
      apply(getVal("meruos-dock-console-windows"), setDockConsoleWindows, readBool);
      apply(getVal("meruos-dock-search-enabled"), setDockSearchEnabled, readBool);
      apply(getVal("meruos-dock-search-provider"), setDockSearchProvider, (v) => v);
      apply(getVal("meruos-dock-start-provider"), setDockStartProvider, (v) => v);
      apply(getVal("meruos-dock-search-shortcut"), setDockSearchShortcut, (v) => v);
      apply(getVal("meruos-dock-calendar-enabled"), setDockCalendarEnabled, readBool);
      apply(getVal("meruos-dock-tray-enabled"), setDockTray, (v) => v !== "false");
      apply(getVal("meruos-dock-taskview-enabled"), setDockTaskView, readBool);
      apply(getVal("meruos-dock-show-desktop-corner"), setDockShowDesktop, readBool);
      apply(getVal("meruos-panel-control-center-enabled"), setPanelControlCenter, (v) => v !== "false");
      apply(getVal("meruos-panel-shelf-enabled"), setPanelShelf, (v) => v !== "false");
      apply(getVal("meruos-panel-status-enabled"), setPanelStatus, (v) => v !== "false");
      apply(getVal("meruos-panel-clipboard-enabled"), setPanelClipboard, (v) => v !== "false");
      apply(getVal("meruos-panel-notifications-enabled"), setPanelNotifications, (v) => v !== "false");
      apply(getVal("meruos-panel-order"), setPanelOrder, (v) => parsePanelOrder(v));
      apply(getVal("meruos-cc-layout"), setCcLayout, (v) => parseCcLayout(v));
      apply(getVal("meruos-dock-recycle-enabled"), setDockRecycle, readBool);
      apply(getVal("meruos-week-start"), setWeekStart, (v) => v ?? "auto");
      apply(getVal("meruos-notch-scroll-direction"), setPanelScrollDirection, (v) => v);
      apply(getVal("meruos-dock-indicator"), setDockIndicator, (v) => v);
      apply(getVal("meruos-dock-menu-items"), setDockMenuItems, parseMenuItems);
      apply(getVal("meruos-dock-drives"), setDockDrives, parseDrives);
      apply(getVal("meruos-dock-hidden-apps"), setHiddenDockApps, parseHiddenApps);
      apply(getVal("meruos-dock-icon-only"), setDockIconOnly, readBool);
      apply(getVal("meruos-start-icon"), setStartIcon, (v) => v);
      apply(getVal("meruos-dock-adaptive"), setDockAdaptive, readBool);
      apply(getVal("meruos-notch-enabled"), setNotchEnabled, (v) => String(v) !== "false");
      apply(getVal("meruos-dock-float-gap"), setDockFloatGap, (v) => String(v ?? "0"));
      apply(getVal("meruos-dock-win-number-enabled"), setDockWinNumberEnabled, readBool);
      apply(getVal("meruos-dock-mixed-reorder"), setDockMixedReorder, readBool);

      apply(getVal("meruos-temp-unit"), setTempUnitFahrenheit, (v) => v === "fahrenheit");
      apply(getVal("meruos-scale"), setScale, parseFloat);
      apply(getVal("meruos-low-battery-threshold"), setLowBatteryThreshold, parseInt);

      apply(getVal("meruos-notch-mode"), setNotchMode, (v) => (v === "auto-hide" ? "smart" : v));
      apply(getVal("meruos-dock-mode"), setDockMode, (v) => (v === "auto-hide" ? "smart" : v));

      apply(getVal("meruos-dock-monitor-mode"), setDockMonitorMode, (v) => v as MonitorMode);
      apply(getVal("meruos-dock-monitor-id"), setDockMonitorId, (v) => v);
      apply(getVal("meruos-notch-monitor-mode"), setNotchMonitorMode, (v) => v as MonitorMode);
      apply(getVal("meruos-notch-monitor-id"), setNotchMonitorId, (v) => v);

      const dockByMonVal = getVal("meruos-dock-mode-by-monitor");
      if (dockByMonVal) {
        try { setDockModeByMonitor(JSON.parse(dockByMonVal)); } catch {}
      }
      const notchByMonVal = getVal("meruos-notch-mode-by-monitor");
      if (notchByMonVal) {
        try { setNotchModeByMonitor(JSON.parse(notchByMonVal)); } catch {}
      }

      const savedCity = getVal("meruos-weather-city");
      if (savedCity) {
        setCityName(savedCity);
        setCityQuery(savedCity);
      }

      apply(getVal("meruos-theme-mode"), setThemeMode, (v) => v);
      apply(getVal("meruos-theme-color"), setThemeColor, (v) => v);
      apply(getVal("meruos-theme-opacity"), setThemeOpacity, parseFloat);
      apply(getVal("meruos-theme-saturation"), setThemeSaturation, parseFloat);
      apply(getVal("meruos-theme-brightness"), setThemeBrightness, parseFloat);
      apply(getVal("meruos-theme-style"), setThemeStyle, (v) => v);
      apply(getVal("meruos-theme-accent"), setThemeAccent, (v) => v);
      apply(getVal("meruos-theme-accent-color"), setThemeAccentColor, (v) => v);

      const widgetsVal = getVal("meruos-status-widgets");
      if (widgetsVal) {
        try {
          const parsed = JSON.parse(widgetsVal);
          if (parsed && Array.isArray(parsed.left) && Array.isArray(parsed.right)) {
            setStatusWidgets({ ...parsed, left: parsed.left.slice(0, 2), right: parsed.right.slice(0, 2) });
          }
        } catch {}
      }
    } catch (e) {
      console.error("Failed to load settings:", e);
    }
  }, []);

  // ── Initialize on mount ──
  useEffect(() => {
    loadAllSettings();

    invoke<boolean>("get_autostart")
      .then(setAutostart)
      .catch(() => {});

    getVersion()
      .then((ver) => setAppVersion(ver))
      .catch(() => setAppVersion(""));

    invoke<boolean>("has_battery").then((present) => {
      setHasBattery(present);
      localStorage.setItem("meruos-has-battery", String(present));
    }).catch(() => {});

    checkForUpdates(false);
  }, []);

  useEffect(() => {
    const refreshMonitors = () => {
      invoke<MonitorInfo[]>("get_monitors").then(setMonitors).catch(() => {});
    };
    refreshMonitors();
    const unlisten = listen("monitors-changed", refreshMonitors);
    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  // ── Sync settings from other windows ──
  useSettingsSync({
    "meruos-dock-mode": setDockMode,
    "meruos-notch-mode": setNotchMode,
    "meruos-dock-monitor-mode": (v) => setDockMonitorMode(v as MonitorMode),
    "meruos-dock-monitor-id": setDockMonitorId,
    "meruos-notch-monitor-mode": (v) => setNotchMonitorMode(v as MonitorMode),
    "meruos-notch-monitor-id": setNotchMonitorId,
    "meruos-dock-mode-by-monitor": (v) => { try { setDockModeByMonitor(JSON.parse(v)); } catch {} },
    "meruos-notch-mode-by-monitor": (v) => { try { setNotchModeByMonitor(JSON.parse(v)); } catch {} },
    "meruos-dock-enabled": setDockEnabled,
    "meruos-dock-tray-enabled": (v) => setDockTray(v !== false && v !== "false"),
    "meruos-dock-taskview-enabled": setDockTaskView,
    "meruos-dock-show-desktop-corner": setDockShowDesktop,
    "meruos-panel-control-center-enabled": (v) => setPanelControlCenter(v !== false && v !== "false"),
    "meruos-panel-shelf-enabled": (v) => setPanelShelf(v !== false && v !== "false"),
    "meruos-panel-status-enabled": (v) => setPanelStatus(v !== false && v !== "false"),
    "meruos-panel-clipboard-enabled": (v) => setPanelClipboard(v !== false && v !== "false"),
    "meruos-panel-notifications-enabled": (v) => setPanelNotifications(v !== false && v !== "false"),
    "meruos-panel-order": (v) => setPanelOrder(parsePanelOrder(v === null ? null : String(v))),
    "meruos-cc-layout": (v) => setCcLayout(parseCcLayout(v === null ? null : String(v))),
    "meruos-dock-recycle-enabled": setDockRecycle,
    "meruos-week-start": (v) => setWeekStart(String(v)),
    "meruos-notch-scroll-direction": (v) => setPanelScrollDirection(String(v)),
    "meruos-dock-indicator": (v) => setDockIndicator(String(v)),
    "meruos-dock-menu-items": (v) => setDockMenuItems(parseMenuItems(v)),
    "meruos-dock-drives": (v) => setDockDrives(parseDrives(v)),
    "meruos-dock-hidden-apps": (v) => setHiddenDockApps(parseHiddenApps(v)),
    "meruos-dock-icon-only": setDockIconOnly,
    "meruos-start-icon": setStartIcon,
    "meruos-dock-adaptive": setDockAdaptive,
    "meruos-notch-enabled": (v) => setNotchEnabled(String(v) !== "false"),
    "meruos-dock-float-gap": (v) => setDockFloatGap(String(v)),
    "meruos-dock-win-number-enabled": setDockWinNumberEnabled,
    "meruos-dock-preview-enabled": setDockPreviewEnabled,
    "meruos-dock-attention-enabled": (v) => setDockAttentionEnabled(v !== false && v !== "false"),
    "meruos-dock-console-windows": setDockConsoleWindows,
    "meruos-dock-search-enabled": setDockSearchEnabled,
    "meruos-dock-search-provider": (v) => setDockSearchProvider(String(v)),
    "meruos-dock-start-provider": (v) => setDockStartProvider(String(v)),
    "meruos-dock-search-shortcut": (v) => setDockSearchShortcut(String(v)),
    "meruos-dock-calendar-enabled": setDockCalendarEnabled,
    "meruos-dock-mixed-reorder": setDockMixedReorder,
    "meruos-weather-enabled": setWeatherEnabled,
    "meruos-calendar-enabled": setCalendarEnabled,
    "meruos-timer-enabled": setTimerEnabled,
    "meruos-timer-sound-enabled": setTimerSoundEnabled,
    "meruos-notch-timer-progress": setNotchTimerProgress,
    "meruos-stopwatch-enabled": setStopwatchEnabled,
    "meruos-dual-clock-enabled": setDualClockEnabled,
    "meruos-dual-clock-zone": (v) => setDualClockZone(String(v)),
    "meruos-dual-clock-label": (v) => setDualClockLabel(String(v)),
    "meruos-notch-date-enabled": (v) => setDateEnabled(v === true || v === "true"),
    "meruos-notch-date-format": (v) => setDateFormat(parseNotchDateFormat(v)),
    "meruos-notch-date-position": (v) => setDatePosition(parseNotchDatePosition(v)),
    "meruos-music-mode-enabled": setMusicModeEnabled,
    "meruos-music-compact-notch": setMusicCompactNotch,
    "meruos-notch-scroll-volume": setNotchScrollVolume,
    "meruos-agent-api": setAgentApi,
    "meruos-shelf-persist": setShelfPersist,
    "meruos-notch-remember-mode": setRememberMode,
    "meruos-media-ambience-enabled": setMediaAmbienceEnabled,
    "meruos-media-compact-glow-enabled": setMediaCompactGlowEnabled,
    "meruos-media-artwork-theme": setMediaArtworkThemeEnabled,
    "meruos-media-layout": setMediaLayout,
    "meruos-corners-enabled": setCornersEnabled,
    "meruos-show-update-indicator": setShowUpdateIndicator,
    "meruos-time-format-24h": setTimeFormat24h,
    "meruos-legacy-mode": setLegacyMode,
    "meruos-ram-saver": (v) => setRamSaver(v === true || v === "true"),
    "meruos-ram-ultra": (v) => setRamUltra(v === true || v === "true"),
    "meruos-low-battery-threshold": setLowBatteryThreshold,
    "meruos-scale": setScale,
    "meruos-temp-unit": (v) => setTempUnitFahrenheit(v === "fahrenheit"),
    "meruos-auto-update": setAutoUpdate,
    "meruos-update-channel": (v) => setPrereleaseChannel(v === "prerelease"),
    "meruos-volume-overlay-enabled": setVolumeOverlayEnabled,
    "meruos-volume-edge-enabled": setVolumeEdgeEnabled,
    "meruos-brightness-overlay-enabled": setBrightnessOverlayEnabled,
    "meruos-brightness-edge-enabled": setBrightnessEdgeEnabled,
    "meruos-theme-mode": setThemeMode,
    "meruos-theme-color": setThemeColor,
    "meruos-theme-opacity": setThemeOpacity,
    "meruos-theme-saturation": setThemeSaturation,
    "meruos-theme-brightness": setThemeBrightness,
    "meruos-theme-style": (v) => setThemeStyle(String(v)),
    "meruos-theme-accent": (v) => setThemeAccent(String(v)),
    "meruos-theme-accent-color": (v) => setThemeAccentColor(String(v)),
    "meruos-weather-city": (v) => {
      setCityName(v || "");
      setCityQuery(v || "");
    },
  });

  // ── Listen for system accent changes (adaptive theme) ──
  useEffect(() => {
    const unlisten = listen<string>("system-accent-changed", (event) => {
      const mode = localStorage.getItem("meruos-theme-mode") || "dark";
      if (mode === "adaptive") {
        try {
          const hsl = hexToHsl(event.payload);
          setThemeSaturation(hsl.s / 100);
          setThemeBrightness(hsl.l / 100);
        } catch (e) {
          console.error("Failed to parse system accent color change HSL:", e);
        }
      }
    });
    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  // ── City search debounce ──
  useEffect(() => {
    if (cityQuery.trim().length < 2 || cityQuery === cityName) {
      setCitySearchResults([]);
      setShowCityDropdown(false);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=5&language=en&format=json`
        );
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          setCitySearchResults(
            data.results.map((r: any) => ({
              name: r.name,
              country: r.country || "",
              latitude: r.latitude,
              longitude: r.longitude,
            }))
          );
          setShowCityDropdown(true);
        } else {
          setCitySearchResults([]);
        }
      } catch {
        setCitySearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [cityQuery, cityName]);

  // ── Update checker ──
  const checkForUpdates = async (manual = true) => {
    setUpdateStatus("checking");
    try {
      const result = await invoke<UpdateCheckResult>("check_for_updates", { force: manual });
      if (result.available) {
        setUpdateStatus("available");
        setUpdateVersion(result.version ?? "");
      } else {
        setUpdateStatus("uptodate");
      }
    } catch (e) {
      console.error("Updater error:", e);
      setUpdateStatus("error");
    }
  };

  const installUpdate = async () => {
    try {
      setUpdateStatus("downloading");
      await invoke("install_update");
      setUpdateStatus("idle");
    } catch (e) {
      console.error(e);
      setUpdateStatus("error");
    }
  };

  // Reflect install progress triggered from any window (including auto-update).
  useEffect(() => {
    const unlisten = listen<{ status: string; progress?: number }>("auto-update-status", (event) => {
      switch (event.payload.status) {
        case "downloading":
          setUpdateStatus("downloading");
          break;
        case "installing":
          setUpdateStatus("installing");
          break;
        case "done":
          setUpdateStatus((prev) => (prev === "downloading" || prev === "installing" ? "idle" : prev));
          break;
      }
    });
    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  // ── Autostart ──
  const toggleAutostart = async () => {
    try {
      const next = !(await invoke<boolean>("get_autostart"));
      await invoke("set_autostart", { enabled: next });
      setAutostart(next);
    } catch (err) {}
  };

  // ── Simple boolean toggles ──
  const toggleWeather = () => {
    const next = !weatherEnabled;
    setWeatherEnabled(next);
    saveSetting("meruos-weather-enabled", String(next));
  };

  const toggleCalendar = () => {
    const next = !calendarEnabled;
    setCalendarEnabled(next);
    saveSetting("meruos-calendar-enabled", String(next));
  };

  const toggleTimerEnabled = () => {
    const next = !timerEnabled;
    setTimerEnabled(next);
    saveSetting("meruos-timer-enabled", String(next));
  };

  const toggleTimerSound = () => {
    const next = !timerSoundEnabled;
    setTimerSoundEnabled(next);
    saveSetting("meruos-timer-sound-enabled", String(next));
  };

  const toggleNotchTimerProgress = () => {
    const next = !notchTimerProgress;
    setNotchTimerProgress(next);
    saveSetting("meruos-notch-timer-progress", String(next));
  };

  const toggleStopwatchEnabled = () => {
    const next = !stopwatchEnabled;
    setStopwatchEnabled(next);
    saveSetting("meruos-stopwatch-enabled", String(next));
  };

  const toggleDualClock = () => {
    const next = !dualClockEnabled;
    setDualClockEnabled(next);
    saveSetting("meruos-dual-clock-enabled", String(next));
  };

  const toggleDate = () => {
    const next = !dateEnabled;
    setDateEnabled(next);
    saveSetting("meruos-notch-date-enabled", String(next));
  };

  const selectDateFormat = (format: NotchDateFormat) => {
    setDateFormat(format);
    saveSetting("meruos-notch-date-format", format);
  };

  const selectDatePosition = (position: NotchDatePosition) => {
    setDatePosition(position);
    saveSetting("meruos-notch-date-position", position);
  };

  const selectDualClockZone = ({ label, zone }: { label: string; zone: string }) => {
    setDualClockZone(zone);
    setDualClockLabel(label);
    saveSetting("meruos-dual-clock-zone", zone);
    saveSetting("meruos-dual-clock-label", label);
  };

  const toggleMusicMode = () => {
    const next = !musicModeEnabled;
    setMusicModeEnabled(next);
    saveSetting("meruos-music-mode-enabled", String(next));
  };

  const toggleMusicCompactNotch = () => {
    const next = !musicCompactNotch;
    setMusicCompactNotch(next);
    saveSetting("meruos-music-compact-notch", String(next));
  };

  const toggleAgentApi = () => {
    const next = !agentApi;
    setAgentApi(next);
    saveSetting("meruos-agent-api", String(next));
  };

  const toggleNotchScrollVolume = () => {
    const next = !notchScrollVolume;
    setNotchScrollVolume(next);
    saveSetting("meruos-notch-scroll-volume", String(next));
  };

  const toggleRememberMode = () => {
    const next = !rememberMode;
    setRememberMode(next);
    saveSetting("meruos-notch-remember-mode", String(next));
  };

  const toggleShelfPersist = () => {
    const next = !shelfPersist;
    setShelfPersist(next);
    saveSetting("meruos-shelf-persist", String(next));
  };

  const toggleMediaLayout = (layout: "classic" | "compact") => {
    setMediaLayout(layout);
    saveSetting("meruos-media-layout", layout);
  };

  const toggleVolumeOverlay = () => {
    const next = !volumeOverlayEnabled;
    setVolumeOverlayEnabled(next);
    saveSetting("meruos-volume-overlay-enabled", String(next));
  };

  const toggleVolumeEdge = () => {
    const next = !volumeEdgeEnabled;
    setVolumeEdgeEnabled(next);
    saveSetting("meruos-volume-edge-enabled", String(next));
  };

  const toggleBrightnessOverlay = () => {
    const next = !brightnessOverlayEnabled;
    setBrightnessOverlayEnabled(next);
    saveSetting("meruos-brightness-overlay-enabled", String(next));
  };

  const toggleBrightnessEdge = () => {
    const next = !brightnessEdgeEnabled;
    setBrightnessEdgeEnabled(next);
    saveSetting("meruos-brightness-edge-enabled", String(next));
  };

  const toggleAmbience = () => {
    const next = !mediaAmbienceEnabled;
    setMediaAmbienceEnabled(next);
    saveSetting("meruos-media-ambience-enabled", String(next));
  };

  const toggleCompactGlow = () => {
    const next = !mediaCompactGlowEnabled;
    setMediaCompactGlowEnabled(next);
    saveSetting("meruos-media-compact-glow-enabled", String(next));
  };

  const toggleArtworkTheme = () => {
    const next = !mediaArtworkThemeEnabled;
    setMediaArtworkThemeEnabled(next);
    saveSetting("meruos-media-artwork-theme", String(next));
  };

  const toggleCorners = () => {
    const next = !cornersEnabled;
    setCornersEnabled(next);
    saveSetting("meruos-corners-enabled", String(next));
  };

  const toggleUpdateIndicator = () => {
    const next = !showUpdateIndicator;
    setShowUpdateIndicator(next);
    saveSetting("meruos-show-update-indicator", String(next));
  };

  const toggleTimeFormat24h = () => {
    const next = !timeFormat24h;
    setTimeFormat24h(next);
    saveSetting("meruos-time-format-24h", String(next));
  };

  const toggleLegacyMode = () => {
    const next = !legacyMode;
    setLegacyMode(next);
    saveSetting("meruos-legacy-mode", String(next));
  };

  const toggleRamSaver = () => {
    const next = !ramSaver;
    setRamSaver(next);
    saveSetting("meruos-ram-saver", String(next));
  };

  const toggleRamUltra = () => {
    const next = !ramUltra;
    setRamUltra(next);
    saveSetting("meruos-ram-ultra", String(next));
  };

  const toggleTempUnit = () => {
    const next = !tempUnitFahrenheit;
    setTempUnitFahrenheit(next);
    saveSetting("meruos-temp-unit", next ? "fahrenheit" : "celsius");
  };

  const toggleDock = () => {
    const next = !dockEnabled;
    setDockEnabled(next);
    saveSetting("meruos-dock-enabled", String(next));
  };

  const toggleDockPreview = () => {
    const next = !dockPreviewEnabled;
    setDockPreviewEnabled(next);
    saveSetting("meruos-dock-preview-enabled", String(next));
  };

  const toggleDockConsoleWindows = () => {
    const next = !dockConsoleWindows;
    setDockConsoleWindows(next);
    saveSetting("meruos-dock-console-windows", String(next));
  };

  const toggleDockAttention = () => {
    const next = !dockAttentionEnabled;
    setDockAttentionEnabled(next);
    saveSetting("meruos-dock-attention-enabled", String(next));
  };

  const handleDockStartProviderChange = (provider: string) => {
    setDockStartProvider(provider);
    saveSetting("meruos-dock-start-provider", provider);
  };

  const handleDockSearchProviderChange = (provider: string) => {
    setDockSearchProvider(provider);
    saveSetting("meruos-dock-search-provider", provider);
  };

  const handleDockSearchShortcutChange = (shortcut: string) => {
    setDockSearchShortcut(shortcut);
    saveSetting("meruos-dock-search-shortcut", shortcut);
  };

  const toggleDockSearch = () => {
    const next = !dockSearchEnabled;
    setDockSearchEnabled(next);
    saveSetting("meruos-dock-search-enabled", String(next));
  };

  const toggleDockTray = () => {
    const next = !dockTray;
    setDockTray(next);
    saveSetting("meruos-dock-tray-enabled", String(next));
  };

  const toggleDockShowDesktop = () => {
    const next = !dockShowDesktop;
    setDockShowDesktop(next);
    saveSetting("meruos-dock-show-desktop-corner", String(next));
  };

  const togglePanelControlCenter = () => {
    const next = !panelControlCenter;
    setPanelControlCenter(next);
    saveSetting("meruos-panel-control-center-enabled", String(next));
  };

  const reorderPanels = (order: PanelId[]) => {
    setPanelOrder(order);
    saveSetting("meruos-panel-order", JSON.stringify(order));
  };

  const changeCcLayout = (next: CcLayout) => {
    setCcLayout(next);
    saveSetting("meruos-cc-layout", JSON.stringify(next));
  };

  const resetCcLayout = () => {
    setCcLayout({});
    localStorage.removeItem("meruos-cc-layout");
    invoke("save_setting", { key: "meruos-cc-layout", value: null }).catch(() => {});
  };

  const resetPanelOrder = () => {
    setPanelOrder(null);
    localStorage.removeItem("meruos-panel-order");
    invoke("save_setting", { key: "meruos-panel-order", value: null }).catch(() => {});
  };

  const togglePanelStatus = () => {
    const next = !panelStatus;
    setPanelStatus(next);
    saveSetting("meruos-panel-status-enabled", String(next));
  };

  const togglePanelShelf = () => {
    const next = !panelShelf;
    setPanelShelf(next);
    saveSetting("meruos-panel-shelf-enabled", String(next));
  };

  const togglePanelClipboard = () => {
    const next = !panelClipboard;
    setPanelClipboard(next);
    saveSetting("meruos-panel-clipboard-enabled", String(next));
  };

  const togglePanelNotifications = () => {
    const next = !panelNotifications;
    setPanelNotifications(next);
    saveSetting("meruos-panel-notifications-enabled", String(next));
  };

  const toggleDockTaskView = () => {
    const next = !dockTaskView;
    setDockTaskView(next);
    saveSetting("meruos-dock-taskview-enabled", String(next));
  };

  const toggleDockRecycle = () => {
    const next = !dockRecycle;
    setDockRecycle(next);
    saveSetting("meruos-dock-recycle-enabled", String(next));
  };

  const toggleDockDrive = (letter: string) => {
    const next = dockDrives.includes(letter) ? dockDrives.filter((d) => d !== letter) : [...dockDrives, letter].sort();
    setDockDrives(next);
    saveSetting("meruos-dock-drives", JSON.stringify(next));
  };

  const toggleDockMenuItem = (id: string) => {
    const next = dockMenuItems.includes(id) ? dockMenuItems.filter((x) => x !== id) : DOCK_MENU_IDS.filter((x) => x === id || dockMenuItems.includes(x));
    setDockMenuItems(next);
    saveSetting("meruos-dock-menu-items", JSON.stringify(next));
  };

  const changeDockIndicator = (value: string) => {
    setDockIndicator(value);
    saveSetting("meruos-dock-indicator", value);
  };

  const changePanelScrollDirection = (value: string) => {
    setPanelScrollDirection(value);
    saveSetting("meruos-notch-scroll-direction", value);
  };

  const changeWeekStart = (value: string) => {
    setWeekStart(value);
    saveSetting("meruos-week-start", value);
  };

  const restoreHiddenDockApp = (id: string) => {
    const next = hiddenDockApps.filter((h) => h.id !== id);
    setHiddenDockApps(next);
    saveSetting("meruos-dock-hidden-apps", JSON.stringify(next));
  };

  const toggleDockCalendar = () => {
    const next = !dockCalendarEnabled;
    setDockCalendarEnabled(next);
    saveSetting("meruos-dock-calendar-enabled", String(next));
  };

  const toggleDockMixedReorder = () => {
    const next = !dockMixedReorder;
    setDockMixedReorder(next);
    saveSetting("meruos-dock-mixed-reorder", String(next));
  };

  const toggleDockIconOnly = () => {
    const next = !dockIconOnly;
    setDockIconOnly(next);
    saveSetting("meruos-dock-icon-only", String(next));
  };

  const handleStartIconChange = (icon: string) => {
    setStartIcon(icon);
    saveSetting("meruos-start-icon", icon);
  };

  const changeDockFloatGap = (value: string) => {
    setDockFloatGap(value);
    saveSetting("meruos-dock-float-gap", value);
  };

  const toggleNotchEnabled = () => {
    const next = !notchEnabled;
    setNotchEnabled(next);
    saveSetting("meruos-notch-enabled", String(next));
  };

  const toggleDockAdaptive = () => {
    const next = !dockAdaptive;
    setDockAdaptive(next);
    saveSetting("meruos-dock-adaptive", String(next));
  };

  const toggleDockWinNumber = () => {
    const next = !dockWinNumberEnabled;
    setDockWinNumberEnabled(next);
    saveSetting("meruos-dock-win-number-enabled", String(next));
  };

  const toggleAutoUpdate = () => {
    const next = !autoUpdate;
    setAutoUpdate(next);
    saveSetting("meruos-auto-update", String(next));
  };

  const togglePrereleaseChannel = async () => {
    const next = !prereleaseChannel;
    const value = next ? "prerelease" : "stable";
    setPrereleaseChannel(next);
    localStorage.setItem("meruos-update-channel", value);
    await invoke("save_setting", { key: "meruos-update-channel", value }).catch(console.error);
    checkForUpdates();
  };

  // ── Value setters ──
  const setDockModeValue = (newMode: string) => {
    setDockMode(newMode);
    saveSetting("meruos-dock-mode", newMode);
  };

  const setNotchModeValue = (newMode: string) => {
    setNotchMode(newMode);
    saveSetting("meruos-notch-mode", newMode);
  };

  const setDockMonitorModeValue = (mode: MonitorMode) => {
    setDockMonitorMode(mode);
    saveSetting("meruos-dock-monitor-mode", mode);
  };

  const setDockMonitorIdValue = (id: string) => {
    setDockMonitorId(id);
    saveSetting("meruos-dock-monitor-id", id);
  };

  const setNotchMonitorModeValue = (mode: MonitorMode) => {
    setNotchMonitorMode(mode);
    saveSetting("meruos-notch-monitor-mode", mode);
  };

  const setNotchMonitorIdValue = (id: string) => {
    setNotchMonitorId(id);
    saveSetting("meruos-notch-monitor-id", id);
  };

  const setDockModeForMonitor = (monitorId: string, mode: string | null) => {
    setDockModeByMonitor((prev) => {
      const next = { ...prev };
      if (mode === null) delete next[monitorId]; else next[monitorId] = mode;
      saveSetting("meruos-dock-mode-by-monitor", JSON.stringify(next));
      return next;
    });
  };

  const replaceDockModesByMonitor = (next: Record<string, string>) => {
    setDockModeByMonitor(next);
    saveSetting("meruos-dock-mode-by-monitor", JSON.stringify(next));
  };

  const replaceNotchModesByMonitor = (next: Record<string, string>) => {
    setNotchModeByMonitor(next);
    saveSetting("meruos-notch-mode-by-monitor", JSON.stringify(next));
  };

  const setNotchModeForMonitor = (monitorId: string, mode: string | null) => {
    setNotchModeByMonitor((prev) => {
      const next = { ...prev };
      if (mode === null) delete next[monitorId]; else next[monitorId] = mode;
      saveSetting("meruos-notch-mode-by-monitor", JSON.stringify(next));
      return next;
    });
  };

  const handleThresholdChange = (val: number) => {
    setLowBatteryThreshold(val);
    saveSetting("meruos-low-battery-threshold", val.toString());
  };

  const handleScaleChange = (val: number) => {
    setScale(val);
    saveSetting("meruos-scale", val.toString());
  };

  const handleWidgetsChange = (config: WidgetConfig) => {
    setStatusWidgets(config);
    saveSetting("meruos-status-widgets", JSON.stringify(config));
  };

  // ── Theme handlers ──
  const handleThemeModeChange = async (mode: string) => {
    setThemeMode(mode);
    saveSetting("meruos-theme-mode", mode);

    if (mode === "adaptive") {
      try {
        const accentHex = await invoke<string>("get_system_accent_color");
        const hsl = hexToHsl(accentHex);
        setThemeSaturation(hsl.s / 100);
        saveSetting("meruos-theme-saturation", String(hsl.s / 100));
        setThemeBrightness(hsl.l / 100);
        saveSetting("meruos-theme-brightness", String(hsl.l / 100));
      } catch (e) {
        console.error("Failed to parse adaptive accent HSL:", e);
      }
    }
  };

  const handleThemeColorChange = (color: string) => {
    setThemeColor(color);
    saveSetting("meruos-theme-color", color);

    try {
      const hsl = hexToHsl(color);
      setThemeSaturation(hsl.s / 100);
      saveSetting("meruos-theme-saturation", String(hsl.s / 100));
      setThemeBrightness(hsl.l / 100);
      saveSetting("meruos-theme-brightness", String(hsl.l / 100));
    } catch (e) {
      console.error("Failed to parse custom color HSL:", e);
    }
  };

  const handleOpacityChange = (value: number) => {
    setThemeOpacity(value);
    saveSetting("meruos-theme-opacity", String(value));
  };

  const handleSaturationChange = (value: number) => {
    setThemeSaturation(value);
    saveSetting("meruos-theme-saturation", String(value));
  };

  const handleBrightnessChange = (value: number) => {
    setThemeBrightness(value);
    saveSetting("meruos-theme-brightness", String(value));
  };

  const handleThemeStyleChange = (style: string) => {
    setThemeStyle(style);
    saveSetting("meruos-theme-style", style);
    // Each style is tuned for an opacity; the slider can still change it afterwards.
    const opacity = STYLE_OPACITY[style];
    if (opacity !== undefined) {
      setThemeOpacity(opacity);
      saveSetting("meruos-theme-opacity", String(opacity));
    }
  };

  const handleAccentChange = (accent: string) => {
    setThemeAccent(accent);
    saveSetting("meruos-theme-accent", accent);
  };

  const handleAccentColorChange = (color: string) => {
    setThemeAccentColor(color);
    saveSetting("meruos-theme-accent-color", color);
  };

  const applyThemePreset = (preset: ThemePreset) => {
    setThemeMode("custom");
    setThemeColor(preset.color);
    setThemeSaturation(preset.saturation);
    setThemeBrightness(preset.brightness);
    setThemeAccent("custom");
    setThemeAccentColor(preset.accent);
    saveSetting("meruos-theme-mode", "custom");
    saveSetting("meruos-theme-color", preset.color);
    saveSetting("meruos-theme-saturation", String(preset.saturation));
    saveSetting("meruos-theme-brightness", String(preset.brightness));
    saveSetting("meruos-theme-accent", "custom");
    saveSetting("meruos-theme-accent-color", preset.accent);
  };

  // ── City search ──
  const selectCity = async (city: {
    name: string;
    country: string;
    latitude: number;
    longitude: number;
  }) => {
    setCityName(city.name);
    setCityQuery(city.name);
    setShowCityDropdown(false);
    setCitySearchResults([]);
    localStorage.setItem("meruos-weather-city", city.name);
    localStorage.setItem("meruos-weather-lat", city.latitude.toString());
    localStorage.setItem("meruos-weather-lon", city.longitude.toString());
    await invoke("save_setting", { key: "meruos-weather-lat", value: city.latitude.toString() }).catch(() => {});
    await invoke("save_setting", { key: "meruos-weather-lon", value: city.longitude.toString() }).catch(() => {});
    await invoke("save_setting", { key: "meruos-weather-city", value: city.name }).catch(() => {});
    emit("weather-refresh", { lat: city.latitude, lon: city.longitude, city: city.name });
  };

  const handleCityClear = async () => {
    setCityName("");
    setCityQuery("");
    setShowCityDropdown(false);
    setCitySearchResults([]);
    localStorage.removeItem("meruos-weather-city");
    localStorage.removeItem("meruos-weather-lat");
    localStorage.removeItem("meruos-weather-lon");
    await invoke("save_setting", { key: "meruos-weather-lat", value: null }).catch(() => {});
    await invoke("save_setting", { key: "meruos-weather-lon", value: null }).catch(() => {});
    await invoke("save_setting", { key: "meruos-weather-city", value: null }).catch(() => {});
    emit("weather-refresh", true);
  };

  // ── Export / Import ──
  const handleExportSettings = async () => {
    setExportStatus("exporting");
    try {
      const saved = await invoke<boolean>("export_settings_dialog");
      if (saved) {
        setExportStatus("success");
        setTimeout(() => setExportStatus("idle"), 2000);
      } else {
        setExportStatus("idle");
      }
    } catch (e) {
      console.error("Export failed:", e);
      setExportStatus("error");
      setTimeout(() => setExportStatus("idle"), 3000);
    }
  };

  const handleImportSettings = async () => {
    setImportStatus("importing");
    try {
      const imported = await invoke<boolean>("import_settings_dialog");
      if (imported) {
        await loadAllSettings();
        setImportStatus("success");
        setTimeout(() => setImportStatus("idle"), 2000);
      } else {
        setImportStatus("idle");
      }
    } catch (e) {
      console.error("Import failed:", e);
      setImportStatus("error");
      setTimeout(() => setImportStatus("idle"), 3000);
    }
  };

  const handleResetSettings = async () => {
    if (resetStatus === "idle") {
      setResetStatus("confirm");
      setTimeout(() => setResetStatus((s) => (s === "confirm" ? "idle" : s)), 4000);
      return;
    }
    if (resetStatus !== "confirm") return;

    setResetStatus("resetting");
    try {
      await invoke("reset_settings");
      localStorage.clear();
      await invoke("restart_meruos");
    } catch (e) {
      console.error("Reset failed:", e);
      setResetStatus("idle");
    }
  };

  const handleUninstallMeruos = async () => {
    if (uninstallStatus === "idle" || uninstallStatus === "error") {
      setUninstallStatus("confirm");
      setTimeout(() => setUninstallStatus((s) => (s === "confirm" ? "idle" : s)), 4000);
      return;
    }
    if (uninstallStatus !== "confirm") return;

    setUninstallStatus("uninstalling");
    try {
      await invoke("uninstall_meruos");
    } catch (e) {
      console.error("Uninstall failed:", e);
      setUninstallError(typeof e === "string" ? e : String((e as Error)?.message ?? e));
      setUninstallStatus("error");
      setTimeout(() => setUninstallStatus((s) => (s === "error" ? "idle" : s)), 12000);
    }
  };

  return {
    // System
    autostart,
    toggleAutostart,
    autoUpdate,
    toggleAutoUpdate,
    prereleaseChannel,
    togglePrereleaseChannel,
    lowBatteryThreshold,
    handleThresholdChange,
    timeFormat24h,
    toggleTimeFormat24h,
    legacyMode,
    toggleLegacyMode,
    showUpdateIndicator,
    toggleUpdateIndicator,
    ramSaver,
    toggleRamSaver,
    ramUltra,
    toggleRamUltra,
    scale,
    handleScaleChange,
    cornersEnabled,
    toggleCorners,

    // Theme
    themeMode,
    handleThemeModeChange,
    themeColor,
    handleThemeColorChange,
    themeOpacity,
    handleOpacityChange,
    themeSaturation,
    handleSaturationChange,
    themeBrightness,
    handleBrightnessChange,
    themeStyle,
    handleThemeStyleChange,
    themeAccent,
    handleAccentChange,
    themeAccentColor,
    handleAccentColorChange,
    applyThemePreset,

    // Notch
    notchMode,
    setNotchModeValue,
    calendarEnabled,
    toggleCalendar,
    timerEnabled,
    toggleTimerEnabled,
    timerSoundEnabled,
    toggleTimerSound,
    notchTimerProgress,
    toggleNotchTimerProgress,
    stopwatchEnabled,
    toggleStopwatchEnabled,
    dualClockEnabled,
    toggleDualClock,
    dualClockZone,
    dualClockLabel,
    selectDualClockZone,
    dateEnabled,
    toggleDate,
    dateFormat,
    selectDateFormat,
    datePosition,
    selectDatePosition,
    musicModeEnabled,
    toggleMusicMode,
    musicCompactNotch,
    toggleMusicCompactNotch,
    agentApi,
    toggleAgentApi,
    notchScrollVolume,
    toggleNotchScrollVolume,
    shelfPersist,
    toggleShelfPersist,
    rememberMode,
    toggleRememberMode,
    mediaLayout,
    toggleMediaLayout,
    mediaAmbienceEnabled,
    toggleAmbience,
    mediaCompactGlowEnabled,
    toggleCompactGlow,
    mediaArtworkThemeEnabled,
    toggleArtworkTheme,

    // Weather
    weatherEnabled,
    toggleWeather,
    tempUnitFahrenheit,
    toggleTempUnit,
    cityName,
    cityQuery,
    setCityQuery,
    citySearchResults,
    showCityDropdown,
    setShowCityDropdown,
    selectCity,
    handleCityClear,

    // Widgets
    statusWidgets,
    handleWidgetsChange,
    hasBattery,

    // Dock
    dockEnabled,
    toggleDock,
    dockMode,
    setDockModeValue,
    dockPreviewEnabled,
    toggleDockPreview,
    dockAttentionEnabled,
    toggleDockAttention,
    dockConsoleWindows,
    toggleDockConsoleWindows,
    dockSearchEnabled,
    toggleDockSearch,
    dockSearchProvider,
    handleDockSearchProviderChange,
    dockStartProvider,
    handleDockStartProviderChange,
    dockSearchShortcut,
    handleDockSearchShortcutChange,
    dockCalendarEnabled,
    toggleDockCalendar,
    dockTray,
    toggleDockTray,
    dockTaskView,
    toggleDockTaskView,
    dockShowDesktop,
    toggleDockShowDesktop,
    panelControlCenter,
    togglePanelControlCenter,
    panelShelf,
    togglePanelShelf,
    panelClipboard,
    togglePanelClipboard,
    panelNotifications,
    togglePanelNotifications,
    panelStatus,
    togglePanelStatus,
    panelOrder,
    reorderPanels,
    resetPanelOrder,
    ccLayout,
    changeCcLayout,
    resetCcLayout,
    dockRecycle,
    toggleDockRecycle,
    dockDrives,
    toggleDockDrive,
    weekStart,
    changeWeekStart,
    panelScrollDirection,
    changePanelScrollDirection,
    dockIndicator,
    changeDockIndicator,
    dockMenuItems,
    toggleDockMenuItem,
    hiddenDockApps,
    restoreHiddenDockApp,
    dockIconOnly,
    toggleDockIconOnly,
    startIcon,
    handleStartIconChange,
    dockAdaptive,
    toggleDockAdaptive,
    notchEnabled,
    toggleNotchEnabled,
    dockFloatGap,
    changeDockFloatGap,
    dockWinNumberEnabled,
    toggleDockWinNumber,
    dockMixedReorder,
    toggleDockMixedReorder,

    monitors,
    dockMonitorMode,
    setDockMonitorModeValue,
    dockMonitorId,
    setDockMonitorIdValue,
    notchMonitorMode,
    setNotchMonitorModeValue,
    notchMonitorId,
    setNotchMonitorIdValue,
    dockModeByMonitor,
    setDockModeForMonitor,
    replaceDockModesByMonitor,
    notchModeByMonitor,
    setNotchModeForMonitor,
    replaceNotchModesByMonitor,

    // Overlays
    volumeOverlayEnabled,
    toggleVolumeOverlay,
    volumeEdgeEnabled,
    toggleVolumeEdge,
    brightnessOverlayEnabled,
    toggleBrightnessOverlay,
    brightnessEdgeEnabled,
    toggleBrightnessEdge,

    // Updates
    updateStatus,
    updateVersion,
    appVersion,
    checkForUpdates,
    installUpdate,

    exportStatus,
    importStatus,
    handleExportSettings,
    handleImportSettings,
    resetStatus,
    handleResetSettings,
    uninstallStatus,
    uninstallError,
    handleUninstallMeruos,

    // Utilities
    restartMeruos: () => invoke("restart_meruos"),
    quitMeruos: () => invoke("quit_meruos"),
  };
}
