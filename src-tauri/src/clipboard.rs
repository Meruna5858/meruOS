//! In-memory, text-only clipboard history for the notch.
use std::{sync::{Mutex, OnceLock}, time::{Duration, SystemTime, UNIX_EPOCH}};
use tauri::{AppHandle, Emitter};
use windows::Win32::{Foundation::HGLOBAL, System::{DataExchange::{CloseClipboard, GetClipboardData, GetClipboardSequenceNumber, OpenClipboard}, Memory::{GlobalLock, GlobalSize, GlobalUnlock}, Ole::CF_UNICODETEXT}};

const MAX_ITEMS: usize = 20;
const MAX_TEXT_UNITS: usize = 4000;
const ENABLED_KEY: &str = "meruos-panel-clipboard-enabled";

#[derive(Clone, serde::Serialize)]
pub struct ClipboardEntry { id: u64, text: String, copied_at: u64 }

static HISTORY: OnceLock<Mutex<Vec<ClipboardEntry>>> = OnceLock::new();
fn history() -> &'static Mutex<Vec<ClipboardEntry>> { HISTORY.get_or_init(|| Mutex::new(Vec::new())) }
fn snapshot() -> Vec<ClipboardEntry> { history().lock().map(|h| h.clone()).unwrap_or_default() }

fn record(text: String) -> Vec<ClipboardEntry> {
    let text = text.trim().to_string();
    if text.is_empty() { return snapshot(); }
    let now = SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs();
    if let Ok(mut items) = history().lock() {
        if items.first().is_some_and(|item| item.text == text) { return items.clone(); }
        items.retain(|item| item.text != text);
        items.insert(0, ClipboardEntry { id: now, text, copied_at: now });
        items.truncate(MAX_ITEMS);
        return items.clone();
    }
    Vec::new()
}

fn read_text() -> Option<String> {
    unsafe {
        OpenClipboard(None).ok()?;
        let result = (|| {
            let data = GetClipboardData(CF_UNICODETEXT.0 as u32).ok()?;
            let memory = HGLOBAL(data.0);
            let ptr = GlobalLock(memory) as *const u16;
            if ptr.is_null() { return None; }
            let units = (GlobalSize(memory) / 2).min(MAX_TEXT_UNITS);
            let slice = std::slice::from_raw_parts(ptr, units);
            let length = slice.iter().position(|unit| *unit == 0).unwrap_or(units);
            let text = String::from_utf16_lossy(&slice[..length]);
            let _ = GlobalUnlock(memory);
            Some(text)
        })();
        let _ = CloseClipboard();
        result
    }
}

pub fn start(app: AppHandle) {
    std::thread::spawn(move || {
        let mut sequence = unsafe { GetClipboardSequenceNumber() };
        loop {
            std::thread::sleep(Duration::from_millis(450));
            if crate::utils::get_setting_str(&app, ENABLED_KEY).as_deref() == Some("false") { continue; }
            let next = unsafe { GetClipboardSequenceNumber() };
            if next == sequence { continue; }
            sequence = next;
            if let Some(text) = read_text() {
                let items = record(text);
                let _ = app.emit("clipboard-history-changed", items);
            }
        }
    });
}

#[tauri::command]
pub fn get_clipboard_history() -> Vec<ClipboardEntry> { snapshot() }

#[tauri::command]
pub fn clear_clipboard_history(app: AppHandle) {
    if let Ok(mut items) = history().lock() { items.clear(); }
    let _ = app.emit("clipboard-history-changed", Vec::<ClipboardEntry>::new());
}
