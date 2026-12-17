//! Desktop widgets: small borderless windows that sit on the desktop, under every other window.

use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;

use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindowBuilder, WindowEvent};

struct Kind {
    id: &'static str,
    /// Setting that turns the widget on ("true") or off.
    setting: &'static str,
    width: f64,
    height: f64,
}

const KINDS: [Kind; 5] = [
    Kind { id: "clock", setting: "meruos-widget-clock", width: 280.0, height: 160.0 },
    Kind { id: "weather", setting: "meruos-widget-weather", width: 240.0, height: 160.0 },
    Kind { id: "calendar", setting: "meruos-widget-calendar", width: 300.0, height: 330.0 },
    Kind { id: "notes", setting: "meruos-widget-notes", width: 260.0, height: 240.0 },
    Kind { id: "music", setting: "meruos-widget-music", width: 340.0, height: 160.0 },
];

/// Counts window moves, so only the last move of a drag gets saved.
static MOVE_TICK: AtomicU64 = AtomicU64::new(0);
/// Same for resizes.
static SIZE_TICK: AtomicU64 = AtomicU64::new(0);

/// How far a widget can shrink and grow, as a multiple of its default size.
const MIN_SCALE: f64 = 0.7;
const MAX_SCALE: f64 = 2.5;

fn label(id: &str) -> String {
    format!("widget-{id}")
}

fn wanted(app: &AppHandle, kind: &Kind) -> bool {
    crate::utils::get_setting_str(app, kind.setting).is_some_and(|v| v == "true")
}

/// The saved spot, if it is still on one of the connected monitors.
fn saved_position(app: &AppHandle, id: &str) -> Option<(i32, i32)> {
    let value = crate::utils::get_setting_str(app, &format!("meruos-widget-pos-{id}"))?;
    let (x, y) = value.split_once(',')?;
    let (x, y): (i32, i32) = (x.trim().parse().ok()?, y.trim().parse().ok()?);
    let monitors = app.available_monitors().ok()?;
    let visible = monitors.iter().any(|m| {
        let (p, s) = (m.position(), m.size());
        x + 40 >= p.x && x + 40 < p.x + s.width as i32 && y + 40 >= p.y && y + 40 < p.y + s.height as i32
    });
    visible.then_some((x, y))
}

/// Top right of the main monitor, one widget under the other; when a column is full the next
/// widget starts a new column to the left.
fn default_position(app: &AppHandle, index: usize, kind: &Kind) -> (i32, i32) {
    let Some(monitor) = app.primary_monitor().ok().flatten() else { return (80, 80) };
    let scale = monitor.scale_factor();
    let (p, s) = (monitor.position(), monitor.size());
    let gap = (20.0 * scale) as i32;
    let top = (90.0 * scale) as i32;
    let margin = (40.0 * scale) as i32;
    let (mut column_x, mut y) = (p.x + s.width as i32 - margin, top);
    let mut x = column_x;
    let mut column_width = 0;
    for (i, k) in KINDS.iter().enumerate().take(index + 1) {
        let w = (k.width * scale) as i32;
        let h = (k.height * scale) as i32;
        if y + h > s.height as i32 - gap && column_width > 0 {
            column_x -= column_width + gap;
            y = top;
            column_width = 0;
        }
        column_width = column_width.max(w);
        x = column_x - w;
        if i == index {
            return (x, p.y + y);
        }
        y += h + gap;
    }
    let _ = kind;
    (x, p.y + y)
}

/// The size the user dragged the widget to, in screen pixels.
fn saved_size(app: &AppHandle, id: &str) -> Option<(u32, u32)> {
    let value = crate::utils::get_setting_str(app, &format!("meruos-widget-size-{id}"))?;
    let (w, h) = value.split_once(',')?;
    let (w, h): (u32, u32) = (w.trim().parse().ok()?, h.trim().parse().ok()?);
    (w >= 100 && h >= 80 && w <= 4000 && h <= 3000).then_some((w, h))
}

fn remember_size(app: &AppHandle, id: &'static str, w: u32, h: u32) {
    let tick = SIZE_TICK.fetch_add(1, Ordering::SeqCst) + 1;
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(Duration::from_millis(700)).await;
        if SIZE_TICK.load(Ordering::SeqCst) != tick {
            return;
        }
        let _ = crate::commands::save_setting(
            app,
            format!("meruos-widget-size-{id}"),
            serde_json::Value::String(format!("{w},{h}")),
        );
    });
}

fn remember_position(app: &AppHandle, id: &'static str, x: i32, y: i32) {
    let tick = MOVE_TICK.fetch_add(1, Ordering::SeqCst) + 1;
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(Duration::from_millis(700)).await;
        if MOVE_TICK.load(Ordering::SeqCst) != tick {
            return;
        }
        let _ = crate::commands::save_setting(
            app,
            format!("meruos-widget-pos-{id}"),
            serde_json::Value::String(format!("{x},{y}")),
        );
    });
}

fn build(app: &AppHandle, index: usize, kind: &Kind) {
    let window = match WebviewWindowBuilder::new(app, label(kind.id), WebviewUrl::App("widget.html".into()))
        .title("meruOS widget")
        .inner_size(kind.width, kind.height)
        .min_inner_size(kind.width * MIN_SCALE, kind.height * MIN_SCALE)
        .max_inner_size(kind.width * MAX_SCALE, kind.height * MAX_SCALE)
        .decorations(false)
        .transparent(true)
        .resizable(true)
        .maximizable(false)
        .minimizable(false)
        .always_on_bottom(true)
        .skip_taskbar(true)
        .shadow(false)
        .focused(false)
        .visible(false)
        .build()
    {
        Ok(window) => window,
        Err(_) => return,
    };

    let (x, y) = saved_position(app, kind.id).unwrap_or_else(|| default_position(app, index, kind));
    if let Some((w, h)) = saved_size(app, kind.id) {
        let _ = window.set_size(PhysicalSize::new(w, h));
    }
    let _ = window.set_position(PhysicalPosition::new(x, y));
    let _ = window.show();

    let handle = app.clone();
    let id = kind.id;
    window.on_window_event(move |event| {
        match event {
            WindowEvent::Moved(position) => remember_position(&handle, id, position.x, position.y),
            WindowEvent::Resized(size) if size.width > 0 && size.height > 0 => {
                remember_size(&handle, id, size.width, size.height)
            }
            _ => {}
        }
    });
}

/// Opens the widgets that are switched on and closes the ones that are not.
pub fn sync(app: &AppHandle) {
    for (index, kind) in KINDS.iter().enumerate() {
        let existing = app.get_webview_window(&label(kind.id));
        match (wanted(app, kind), existing) {
            (true, None) => build(app, index, kind),
            (false, Some(window)) => {
                let _ = window.close();
            }
            _ => {}
        }
    }
}

#[tauri::command]
pub async fn sync_widgets(app: AppHandle) -> Result<(), String> {
    sync(&app);
    Ok(())
}
