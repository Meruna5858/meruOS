import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Bell, BatteryLow, Bot, CalendarClock, Download, Info, X } from "lucide-react";
import { timeAgo, useT } from "./i18n";
import { clearNotifications, dismissNotification, markAllRead, useNotifications, type AppNotification } from "./notifications";

const ICONS: Record<AppNotification["kind"], typeof Bell> = {
  calendar: CalendarClock,
  battery: BatteryLow,
  update: Download,
  agent: Bot,
  info: Info,
};

export function NotificationCenter() {
  const t = useT();
  const { items } = useNotifications();

  // Opening the panel reads everything that is in it.
  useEffect(() => {
    markAllRead();
  }, [items.length]);

  return (
    <section className="notification-center">
      <header className="notification-center-header">
        <div>
          <strong>{t("notifications.title")}</strong>
          <span>{t("notifications.desc")}</span>
        </div>
        <button type="button" onClick={clearNotifications} disabled={items.length === 0} aria-label={t("notifications.clear")} title={t("notifications.clear")}>
          {t("notifications.clear")}
        </button>
      </header>
      {items.length === 0 ? (
        <div className="notification-center-empty">
          <Bell size={20} />
          <span>{t("notifications.empty")}</span>
        </div>
      ) : (
        <div className="notification-center-list">
          {items.map((item) => {
            const Icon = ICONS[item.kind] ?? Info;
            return (
              <div className={`notification-card tone-${item.tone}${item.read ? "" : " unread"}`} key={item.id}>
                <span className="notification-card-icon">
                  <Icon size={15} />
                </span>
                <span className="notification-card-text">
                  <strong>{item.title}</strong>
                  {item.body && <span>{item.body}</span>}
                </span>
                <span className="notification-card-time">{timeAgo(item.at, t)}</span>
                <button type="button" className="notification-card-close" onClick={() => dismissNotification(item.id)} aria-label={t("notifications.dismiss")} title={t("notifications.dismiss")}>
                  <X size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <button type="button" className="notification-center-windows" onClick={() => invoke("open_notification_center").catch(() => {})}>
        {t("notifications.openWindows")}
      </button>
    </section>
  );
}
