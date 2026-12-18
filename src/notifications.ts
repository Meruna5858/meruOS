import { useEffect, useSyncExternalStore } from "react";
import type { CalEvent } from "./hooks/useCaldav";

// meruOS notifications: a small history kept in local storage (shared by every notch window) and a
// way for the notch to show a card when a new one arrives.

export type NotificationKind = "calendar" | "battery" | "update" | "agent" | "info";
export type NotificationTone = "normal" | "warn" | "good";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  tone: NotificationTone;
  title: string;
  body?: string;
  at: number;
  read: boolean;
}

export interface NotifyInput {
  id: string;
  kind: NotificationKind;
  tone?: NotificationTone;
  title: string;
  body?: string;
  /** History only: the notch already shows its own pulse for this one. */
  silent?: boolean;
}

const ITEMS_KEY = "meruos-notifications";
const SEEN_KEY = "meruos-notifications-seen";
const MAX_ITEMS = 30;
const MAX_SEEN = 200;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* history is a convenience; losing it is fine */
  }
}

let items: AppNotification[] = read<AppNotification[]>(ITEMS_KEY, []);
const listeners = new Set<() => void>();
const toastListeners = new Set<(n: AppNotification) => void>();

function commit(next: AppNotification[]) {
  items = next;
  write(ITEMS_KEY, items);
  listeners.forEach((l) => l());
}

// Another notch window changed the history.
window.addEventListener("storage", (e) => {
  if (e.key === ITEMS_KEY) {
    items = read<AppNotification[]>(ITEMS_KEY, []);
    listeners.forEach((l) => l());
  }
});

/** Adds a notification. The same id is only ever added once, even after the history is cleared. */
export function notify(input: NotifyInput): AppNotification | null {
  const seen = read<string[]>(SEEN_KEY, []);
  if (seen.includes(input.id) || items.some((n) => n.id === input.id)) return null;
  write(SEEN_KEY, [...seen, input.id].slice(-MAX_SEEN));

  const entry: AppNotification = {
    id: input.id,
    kind: input.kind,
    tone: input.tone ?? "normal",
    title: input.title,
    body: input.body,
    at: Date.now(),
    read: false,
  };
  commit([entry, ...items].slice(0, MAX_ITEMS));
  if (!input.silent) toastListeners.forEach((l) => l(entry));
  return entry;
}

/** Called for each new notification that should pop up in the notch. */
export function onNotify(listener: (n: AppNotification) => void): () => void {
  toastListeners.add(listener);
  return () => {
    toastListeners.delete(listener);
  };
}

export function markAllRead() {
  if (items.some((n) => !n.read)) commit(items.map((n) => (n.read ? n : { ...n, read: true })));
}

export function dismissNotification(id: string) {
  commit(items.filter((n) => n.id !== id));
}

export function clearNotifications() {
  commit([]);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useNotifications() {
  const list = useSyncExternalStore(subscribe, () => items);
  return { items: list, unread: list.filter((n) => !n.read).length };
}

/** Notifies 10 minutes before a timed event starts, and again when it starts. */
export function useCalendarReminders(
  events: CalEvent[],
  enabled: boolean,
  translate: (key: string, params?: Record<string, string | number>) => string,
) {
  useEffect(() => {
    if (!enabled) return;
    const check = () => {
      const now = Date.now();
      for (const e of events) {
        if (e.allDay) continue;
        const minutes = Math.ceil((e.start - now) / 60000);
        if (minutes < -1 || minutes > 10) continue;
        notify({
          id: `calendar-${e.uid}-${e.start}`,
          kind: "calendar",
          title: e.title,
          body: minutes <= 0 ? translate("notifications.calendar.now") : translate("notifications.calendar.soon", { count: minutes }),
        });
      }
    };
    check();
    const timer = setInterval(check, 30000);
    return () => clearInterval(timer);
  }, [events, enabled]);
}
