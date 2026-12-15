import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { PanelBottom } from "lucide-react";
import { SettingRow } from "./SettingRow";
import { useT } from "../i18n";

export function DockReserveSpace() {
  const t = useT();
  const [on, setOn] = useState(() => localStorage.getItem("meruos-dock-reserve-space") !== "false");

  const toggle = () => {
    const next = String(!on);
    setOn(!on);
    localStorage.setItem("meruos-dock-reserve-space", next);
    invoke("save_setting", { key: "meruos-dock-reserve-space", value: next }).catch(() => { });
  };

  return (
    <SettingRow icon={PanelBottom} label={t("dock.reserveSpace")} desc={t("dock.reserveSpace.desc")}>
      <label className="toggle-switch">
        <input type="checkbox" checked={on} onChange={toggle} />
        <span className="slider"></span>
      </label>
    </SettingRow>
  );
}
