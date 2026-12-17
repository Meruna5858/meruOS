import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { CalendarDays, Clock, CloudSun, MapPin, Palette, StickyNote, Type, Timer, ListChecks, CalendarCheck } from "lucide-react";
import { SettingSection } from "./SettingSection";
import { SettingRow } from "./SettingRow";
import { Dropdown } from "./Dropdown";
import { useT } from "../i18n";

// What each widget shows inside. The widgets read these keys (see Widget.tsx) and follow changes live.
const PREFIX = "meruos-widget-opt-";

function useOption(name: string, fallback: string): [string, (value: string) => void] {
  const key = PREFIX + name;
  const [value, setValue] = useState(() => localStorage.getItem(key) ?? fallback);
  const change = (next: string) => {
    setValue(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      /* the settings file still gets it */
    }
    invoke("save_setting", { key, value: next }).catch(() => {});
  };
  return [value, change];
}

function OptionToggle({ name, fallback, icon, label, desc }: { name: string; fallback: boolean; icon: typeof Clock; label: string; desc?: string }) {
  const [value, change] = useOption(name, String(fallback));
  return (
    <SettingRow icon={icon} label={label} desc={desc}>
      <label className="toggle-switch">
        <input type="checkbox" checked={value === "true"} onChange={() => change(String(value !== "true"))} />
        <span className="slider"></span>
      </label>
    </SettingRow>
  );
}

function OptionChoice({ name, fallback, icon, label, options }: { name: string; fallback: string; icon: typeof Clock; label: string; options: { value: string; label: string }[] }) {
  const [value, change] = useOption(name, fallback);
  return (
    <SettingRow icon={icon} label={label}>
      <Dropdown value={value} options={options} onChange={change} />
    </SettingRow>
  );
}

export function WidgetOptions() {
  const t = useT();
  return (
    <>
      <SettingSection id="widget-opts-all" title={t("widgets.opt.group.all")}>
        <OptionChoice
          name="font"
          fallback="system"
          icon={Type}
          label={t("widgets.opt.font")}
          options={[
            { value: "system", label: t("widgets.opt.font.system") },
            { value: "condensed", label: t("widgets.opt.font.condensed") },
            { value: "serif", label: t("widgets.opt.font.serif") },
            { value: "mono", label: t("widgets.opt.font.mono") },
            { value: "soft", label: t("widgets.opt.font.soft") },
            { value: "handwriting", label: t("widgets.opt.font.handwriting") },
          ]}
        />
      </SettingSection>

      <SettingSection id="widget-opts-clock" title={t("widgets.opt.group.clock")}>
        <OptionChoice
          name="clock-style"
          fallback="digital"
          icon={Clock}
          label={t("widgets.opt.clock.style")}
          options={[
            { value: "digital", label: t("widgets.opt.clock.digital") },
            { value: "analog", label: t("widgets.opt.clock.analog") },
          ]}
        />
        <OptionToggle name="clock-seconds" fallback={false} icon={Timer} label={t("widgets.opt.clock.seconds")} />
        <OptionToggle name="clock-date" fallback={true} icon={CalendarDays} label={t("widgets.opt.clock.date")} />
      </SettingSection>

      <SettingSection id="widget-opts-weather" title={t("widgets.opt.group.weather")}>
        <OptionToggle name="weather-city" fallback={true} icon={MapPin} label={t("widgets.opt.weather.city")} />
        <OptionToggle name="weather-condition" fallback={true} icon={CloudSun} label={t("widgets.opt.weather.condition")} />
      </SettingSection>

      <SettingSection id="widget-opts-calendar" title={t("widgets.opt.group.calendar")}>
        <OptionToggle name="calendar-events" fallback={true} icon={ListChecks} label={t("widgets.opt.calendar.events")} desc={t("widgets.opt.calendar.events.desc")} />
        <OptionToggle name="calendar-dots" fallback={true} icon={CalendarCheck} label={t("widgets.opt.calendar.dots")} />
      </SettingSection>

      <SettingSection id="widget-opts-notes" title={t("widgets.opt.group.notes")}>
        <OptionChoice
          name="notes-size"
          fallback="medium"
          icon={Type}
          label={t("widgets.opt.notes.size")}
          options={[
            { value: "small", label: t("widgets.opt.size.small") },
            { value: "medium", label: t("widgets.opt.size.medium") },
            { value: "large", label: t("widgets.opt.size.large") },
          ]}
        />
        <OptionChoice
          name="notes-color"
          fallback="none"
          icon={Palette}
          label={t("widgets.opt.notes.color")}
          options={[
            { value: "none", label: t("widgets.opt.color.none") },
            { value: "yellow", label: t("widgets.opt.color.yellow") },
            { value: "pink", label: t("widgets.opt.color.pink") },
            { value: "green", label: t("widgets.opt.color.green") },
            { value: "blue", label: t("widgets.opt.color.blue") },
          ]}
        />
      </SettingSection>
    </>
  );
}
