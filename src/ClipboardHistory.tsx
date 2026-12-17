import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { ClipboardCopy, Trash2 } from "lucide-react";
import { useT } from "./i18n";

type Entry = { id: number; text: string; copied_at: number };

export function ClipboardHistory() {
  const t = useT();
  const [items, setItems] = useState<Entry[]>([]);

  useEffect(() => {
    invoke<Entry[]>("get_clipboard_history").then(setItems).catch(() => {});
    let unlisten: (() => void) | undefined;
    listen<Entry[]>("clipboard-history-changed", (event) => setItems(event.payload))
      .then((stop) => { unlisten = stop; })
      .catch(() => {});
    return () => unlisten?.();
  }, []);

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); } catch {}
  };

  return (
    <section className="clipboard-history">
      <header className="clipboard-history-header">
        <div><strong>{t("clipboard.title")}</strong><span>{t("clipboard.desc")}</span></div>
        <button type="button" onClick={() => invoke("clear_clipboard_history").catch(() => {})} aria-label={t("clipboard.clear")} title={t("clipboard.clear")}>
          <Trash2 size={15} />
        </button>
      </header>
      {items.length === 0 ? (
        <div className="clipboard-history-empty"><ClipboardCopy size={20} /><span>{t("clipboard.empty")}</span></div>
      ) : (
        <div className="clipboard-history-list">
          {items.map((item) => (
            <button type="button" className="clipboard-history-item" key={`${item.id}-${item.text.slice(0, 16)}`} onClick={() => copy(item.text)} title={t("clipboard.copy")}>
              <span>{item.text}</span><ClipboardCopy size={14} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
