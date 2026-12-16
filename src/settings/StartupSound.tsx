import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Volume2 } from "lucide-react";
import { SettingRow } from "./SettingRow";
import { useT } from "../i18n";

export function StartupSound() {
  const t = useT();
  const [on, setOn] = useState(() => localStorage.getItem("meruos-startup-sound") !== "false");

  const toggle = () => {
    const next = String(!on);
    setOn(!on);
    localStorage.setItem("meruos-startup-sound", next);
    invoke("save_setting", { key: "meruos-startup-sound", value: next }).catch(() => { });
  };

  return (
    <SettingRow icon={Volume2} label={t("general.startupSound")} desc={t("general.startupSound.desc")}>
      <label className="toggle-switch">
        <input type="checkbox" checked={on} onChange={toggle} />
        <span className="slider"></span>
      </label>
    </SettingRow>
  );
}
