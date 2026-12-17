import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { CalendarDays, Clock, CloudSun, StickyNote } from "lucide-react";
import { SettingRow } from "./SettingRow";
import { useT } from "../i18n";

function WidgetToggle({ settingKey, icon, label, desc }: { settingKey: string; icon: typeof Clock; label: string; desc: string }) {
  const [on, setOn] = useState(() => localStorage.getItem(settingKey) === "true");

  const toggle = async () => {
    const next = !on;
    setOn(next);
    localStorage.setItem(settingKey, String(next));
    try {
      await invoke("save_setting", { key: settingKey, value: String(next) });
      await invoke("sync_widgets");
    } catch {
      /* the next start tries again */
    }
  };

  return (
    <SettingRow icon={icon} label={label} desc={desc}>
      <label className="toggle-switch">
        <input type="checkbox" checked={on} onChange={toggle} />
        <span className="slider"></span>
      </label>
    </SettingRow>
  );
}

export function DesktopWidgets() {
  const t = useT();
  return (
    <>
      <WidgetToggle settingKey="meruos-widget-clock" icon={Clock} label={t("widgets.clock")} desc={t("widgets.clock.desc")} />
      <WidgetToggle settingKey="meruos-widget-weather" icon={CloudSun} label={t("widgets.weather")} desc={t("widgets.weather.desc")} />
      <WidgetToggle settingKey="meruos-widget-calendar" icon={CalendarDays} label={t("widgets.calendar")} desc={t("widgets.calendar.desc")} />
      <WidgetToggle settingKey="meruos-widget-notes" icon={StickyNote} label={t("widgets.notes")} desc={t("widgets.notes.desc")} />
    </>
  );
}
