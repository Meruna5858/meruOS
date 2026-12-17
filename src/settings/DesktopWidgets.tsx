import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { CalendarDays, Clock, CloudSun, Music2, StickyNote } from "lucide-react";
import { SettingRow } from "./SettingRow";
import { useT } from "../i18n";

function WidgetToggle({ settingKey, icon, label, desc, onSynced }: { settingKey: string; icon: typeof Clock; label: string; desc: string; onSynced?: () => void }) {
  const [on, setOn] = useState(() => localStorage.getItem(settingKey) === "true");

  const toggle = async () => {
    const next = !on;
    setOn(next);
    localStorage.setItem(settingKey, String(next));
    try {
      await invoke("save_setting", { key: settingKey, value: String(next) });
      await invoke("sync_widgets");
      onSynced?.();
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

export function DesktopWidgets({ onSynced }: { onSynced?: () => void } = {}) {
  const t = useT();
  return (
    <>
      <WidgetToggle onSynced={onSynced} settingKey="meruos-widget-clock" icon={Clock} label={t("widgets.clock")} desc={t("widgets.clock.desc")} />
      <WidgetToggle onSynced={onSynced} settingKey="meruos-widget-weather" icon={CloudSun} label={t("widgets.weather")} desc={t("widgets.weather.desc")} />
      <WidgetToggle onSynced={onSynced} settingKey="meruos-widget-calendar" icon={CalendarDays} label={t("widgets.calendar")} desc={t("widgets.calendar.desc")} />
      <WidgetToggle onSynced={onSynced} settingKey="meruos-widget-notes" icon={StickyNote} label={t("widgets.notes")} desc={t("widgets.notes.desc")} />
      <WidgetToggle onSynced={onSynced} settingKey="meruos-widget-music" icon={Music2} label={t("widgets.music")} desc={t("widgets.music.desc")} />
    </>
  );
}
