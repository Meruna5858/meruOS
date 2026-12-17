import { useEffect, useState } from "react";
import { emit } from "@tauri-apps/api/event";
import { Move } from "lucide-react";
import { SettingSection } from "./SettingSection";
import { SettingRow } from "./SettingRow";
import { DesktopWidgets } from "./DesktopWidgets";
import { WidgetOptions } from "./WidgetOptions";
import { useT } from "../i18n";

const EDIT_EVENT = "widget-edit";

export function WidgetsTab() {
  const t = useT();
  const [editing, setEditing] = useState(false);

  const announce = (on: boolean) => emit(EDIT_EVENT, on).catch(() => {});

  // Moving and resizing only works while this switch is on. It turns itself off when the tab or the
  // settings window is closed, so the widgets never stay in edit mode by accident.
  useEffect(() => {
    announce(editing);
  }, [editing]);

  useEffect(() => {
    const off = () => void announce(false);
    window.addEventListener("pagehide", off);
    return () => {
      window.removeEventListener("pagehide", off);
      off();
    };
  }, []);

  return (
    <>
    <SettingSection id="desktop-widgets" title={t("widgets.page.group")} defaultOpen>
      <p className="widgets-page-description">{t("widgets.page.desc")}</p>
      <DesktopWidgets
        // A widget that was just switched on opens a moment later, so it is told the mode again.
        onSynced={() => setTimeout(() => announce(editing), 700)}
      />
      <SettingRow icon={Move} label={t("widgets.edit")} desc={t("widgets.edit.desc")}>
        <label className="toggle-switch">
          <input type="checkbox" checked={editing} onChange={() => setEditing(!editing)} />
          <span className="slider"></span>
        </label>
      </SettingRow>
    </SettingSection>
    <WidgetOptions />
    </>
  );
}
