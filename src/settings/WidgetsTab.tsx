import { SettingSection } from "./SettingSection";
import { DesktopWidgets } from "./DesktopWidgets";
import { useT } from "../i18n";

export function WidgetsTab() {
  const t = useT();

  return (
    <SettingSection id="desktop-widgets" title={t("widgets.page.group")} defaultOpen>
      <p className="widgets-page-description">{t("widgets.page.desc")}</p>
      <DesktopWidgets />
    </SettingSection>
  );
}
