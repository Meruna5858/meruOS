# meruOS Settings Reference

All settings are stored in `settings.json` in the app config directory (`%APPDATA%/com.meruos.app/`, derived from the Tauri app identifier). The file is a flat JSON object with `meruos-` prefixed keys. meruOS watches this file for external changes and applies them in real-time.

## Quick Start

Edit `settings.json` with any text editor while meruOS is running. Changes are applied immediately — no restart required.

```json
{
  "meruos-dock-enabled": "true",
  "meruos-dock-mode": "smart",
  "meruos-theme-mode": "dark",
  "meruos-scale": "1.0"
}
```

## Settings Keys

### Dock

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-dock-enabled` | `"true"` / `"false"` | `"true"` | Show or hide the meruOS Dock (taskbar replacement). |
| `meruos-notch-enabled` | `"true"` / `"false"` | `"true"` | Show or hide the notch. The dock and the hotkeys keep working. |
| `meruos-dock-mode` | `"fixed"` / `"smart"` / `"peek"` | `"smart"` | Dock visibility behavior. **fixed** = always visible as AppBar. **smart** = auto-hide when overlapped by another window or a fullscreen app. **peek** = hidden until cursor approaches bottom edge. Smart/peek still reveal on hover and are clickable even over a fullscreen app — only a thin pre-emptive strip right at the screen edge stays click-through, so other apps' own edge-hugging UI (e.g. a Snipping Tool selection) is never intercepted. |
| `meruos-dock-preview-enabled` | `"true"` / `"false"` | `"true"` | Show window thumbnail previews when hovering dock icons. |
| `meruos-dock-hide-delay` | number string (ms) | `"800"` | Smart and peek dock only. How long the dock stays up after the cursor leaves. Options from `800` up to `10800000` (3 h). |
| `meruos-dock-preview-delay` | number string (ms) | `"300"` | How long the cursor rests on a dock icon before its window preview opens. Options `0`, `100`, `200`, `300`, `500`, `800`. Only used while previews are on (`meruos-dock-preview-enabled`). |
| `meruos-dock-attention-enabled` | `"true"` / `"false"` | `"true"` | Show a dot on running apps that want attention: the ones that flash their taskbar button (chat apps on a new message, for example), until you switch to them. When an app puts an unread count in its window title, like `(3) Inbox` or `Telegram (5)`, the dot shows the number. Off in Legacy Mode. |
| `meruos-dock-search-enabled` | `"true"` / `"false"` | `"true"` | Show a search icon next to Start. What it opens is set by `meruos-dock-search-provider`. |
| `meruos-dock-search-provider` | `"meruos"` / `"windows"` / `"cmdpal"` / `"ptrun"` / `"raycast"` / `"shortcut"` | `"meruos"` | What the dock's search icon opens. **meruos** = meruOS's own search panel: running windows, installed apps, a calculator, meruOS actions and a web search, all from one box. **windows** = Windows Search (Win+S). **cmdpal** = PowerToys Command Palette and **ptrun** = PowerToys Run, opened the same way as their own hotkey, so they follow your PowerToys settings. **raycast** = presses Raycast's shortcut (`meruos-dock-search-shortcut`, or Alt+Space if empty), since Raycast for Windows can't be opened by another app yet. **shortcut** = presses `meruos-dock-search-shortcut` for any other launcher. If the chosen launcher isn't running, or the shortcut can't be read, Windows Search opens instead and the dock shows why above the search icon. Legacy Mode always uses Windows Search. |
| `meruos-search-hotkey` | string | `""` | Global shortcut that opens or closes the meruOS search panel (when `meruos-dock-search-provider` is `meruos`), written like `"Alt+Space"` or `"Win+Ctrl+K"` (same keys as `meruos-dock-search-shortcut`). Empty is off. If another program already uses the shortcut, meruOS logs it and the shortcut does nothing. Set in Settings › Dock › Search shortcut. |
| `meruos-dock-search-shortcut` | string | `""` | Shortcut pressed for `raycast` and `shortcut`, written like `"Alt+Space"` or `"Win+Ctrl+K"`: any of Win, Ctrl, Alt, Shift, then one key (a letter, digit, F1 to F24, Space, Enter, Tab, Esc, arrows, Home, End, PageUp, PageDown, Insert, Delete, Backspace, or one of `` ` - = , . / ; ' [ ] \ ``). |
| `meruos-dock-calendar-enabled` | `"true"` / `"false"` | `"true"` | Show a calendar icon next to the search icon that opens the Calendar window. The Calendar window is also in the dock's meruOS Options menu, the tray menu, and the notch calendar's open button. |
| `meruos-dock-tray-enabled` | `"true"` / `"false"` | `"true"` | Show a ^ button in the dock that opens the hidden tray icons popup. Hidden in Legacy Mode. |
| `meruos-dock-taskview-enabled` | `"true"` / `"false"` | `"false"` | Show a Task View button next to the calendar icon (Win+Tab). Hidden in Legacy Mode. |
| `meruos-dock-show-desktop-corner` | `"true"` / `"false"` | `"false"` | Show a thin bar at the right end of the dock that shows the desktop (Win+D) when clicked, and do the same for a click in the very bottom-right corner of the screen (a 6 px square on the dock's monitor, not while a fullscreen app is in front). |
| `meruos-dock-recycle-enabled` | `"true"` / `"false"` | `"false"` | Show the Recycle Bin in the dock. Hidden in Legacy Mode. |
| `meruos-dock-split-profiles` | `"true"` / `"false"` | `"false"` | Gives each Chrome, Edge or Brave profile its own dock icon, with the profile's badge. |
| `meruos-dock-reserve-space` | `"true"` / `"false"` | `"true"` | Fixed dock only. `true` keeps a strip free so maximized windows stop above the dock. `false` shows the dock over them. |
| `meruos-dock-console-windows` | `"true"` / `"false"` | `"false"` | Show Command Prompt, batch script and PowerShell console windows (hosted by conhost) as running apps in the dock. Windows Terminal windows always show. |
| `meruos-debug-battery` | `"level,charging"`, e.g. `"15,false"` | unset | Development builds only. Fakes a battery at that level, for testing the low battery label on a desktop PC. Ignored in releases. |
| `meruos-dock-indicator` | `"bar"` / `"fixed"` / `"dots"` | `"bar"` | The mark under a running app. `"bar"` gets longer when the app has several windows, `"fixed"` is always the same bar, `"dots"` shows one dot per window (up to 4). |
| `meruos-dock-menu-items` | JSON array of `"calendar"`, `"settings"`, `"taskmgr"`, `"restart"`, `"clearicons"`, `"quit"` | all six | Which entries show under meruOS Options when you right-click the dock. The submenu is left out when none are on. |
| `meruos-dock-drives` | JSON array, e.g. `["C","D"]` | `[]` | Drive letters to show as dock buttons that open the drive in Explorer. Hidden in Legacy Mode. |
| `meruos-dock-names` | JSON object of `{"<app id>": "<name>"}` | `{}` | Custom names for pinned dock apps, set with Rename in the app's right-click menu. Only changes the name shown in the tooltip; an empty or unchanged name removes the entry. |
| `meruos-dock-hidden-apps` | JSON array of `{"id","name"}` | `[]` | Running apps hidden from the dock with Hide from Dock in the right-click menu. Restore them in Settings > Dock. |
| `meruos-dock-icon-only` | `"true"` / `"false"` | `"false"` | Minimal icon-only style (no background/padding around icons). |
| `meruos-start-icon` | `"default"` / `"windows"` / `custom:<data URI>` | `"default"` | Start button icon in the dock: the meruOS logo, the Windows logo, or an uploaded image (`custom:` followed by its data URI). |
| `meruos-dock-adaptive` | `"true"` / `"false"` | `"false"` | Fixed dock only. Stretch the dock to full width like a traditional taskbar while a window is maximized, and contract back when it's restored. |
| `meruos-dock-float-gap` | `"0"` / `"8"` / `"16"` / `"28"` | `"0"` | Lifts the dock off the bottom edge by this many pixels so it floats like an island, with rounded corners all round. `"0"` keeps it attached. Ignored while the adaptive dock is stretched.|
| `meruos-dock-win-number-enabled` | `"true"` / `"false"` | `"true"` | When the taskbar is replaced, Win+1 through Win+9 activate the matching pinned dock app (focus/minimize if running, launch otherwise) instead of the native taskbar slots. |
| `meruos-dock-mixed-reorder` | `"true"` / `"false"` | `"false"` | `"false"` = pinned and running icons stay in two separate groups with a divider between them. `"true"` = a single group — any icon, pinned or not, can be dragged anywhere. |

### Notch

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-notch-edge-area`, `meruos-dock-edge-area` | `"full"` / `"narrow"` | `"full"` | Smart and peek only. `full` reacts to the cursor anywhere along the top edge (notch) or bottom edge (dock). `narrow` only reacts near the notch or dock itself (60 px either side), so the screen corners are ignored. |
| `meruos-notch-open` | `"hover"` / `"click"` | `"hover"` | Whether the notch opens when the pointer is over it or only on a click. Set in Settings > Notch > Open the notch. |
| `meruos-notch-offset` | number string (px) | `"0"` | Moves the notch left (negative) or right of the centre. Set in Settings > Notch > Position. |
| `meruos-notch-cycle-hotkey` | shortcut string | `""` | Global shortcut that opens the notch, then moves to the next panel on each press. |
| `meruos-notch-edge-delay` | number string (ms) | `"200"` | Smart and peek notch only. How long the cursor has to rest on the top edge before the notch peeks, so sweeping across a maximized window's tabs doesn't trigger it. `0` peeks instantly. Maximum `2000`. Set in Settings > Notch > Edge delay. |
| `meruos-notch-mode` | `"fixed"` / `"smart"` / `"peek"` | `"fixed"` | Notch (top bar) visibility behavior. **fixed** = always visible, never auto-hides (including over fullscreen apps — matches a real hardware notch, which doesn't disappear either). **smart** = hides when overlapped by another window/fullscreen app, reveals on hover. **peek** = hidden until cursor approaches the top edge, a media event, or a notification. Smart/peek reveal and are fully clickable on hover even over a fullscreen app (only a thin strip right at the screen edge stays click-through, so it never steals input meant for another app). Unlike the Dock, the notch never reserves desktop work-area space, so it never leaves a gap above maximized windows' content. |
| `meruos-notch-timer-progress` | `"true"` / `"false"` | `"true"` | Show an edge progress bar along the bottom of the notch while a timer or Pomodoro session is active. |
| `meruos-notch-scroll-direction` | `"down"` / `"up"` | `"down"` | Which way to scroll over the notch to reach the next panel. `"down"` goes to the next panel when you scroll down; `"up"` reverses it. |
| `meruos-notch-scroll-volume` | `"true"` / `"false"` | `"false"` | Scroll with mouse wheel over the volume, brightness and mixer sliders to adjust them. |
| `meruos-agent-api` | `"true"` / `"false"` | `"false"` | Let AI agents on this computer show their status next to the notch. When on, meruOS listens on `127.0.0.1` only, on a random port, and writes the port and a token to `agent.json` in the settings folder. Agents report with `meruos.exe agent <working|needs-input|done|error|clear> [--name NAME] [--project PROJECT]`. Takes effect after a restart. |
| `meruos-agent-sounds` | `"true"` / `"false"` | `"true"` | Play a sound when an AI agent needs input, finishes or fails. Each of the three sounds can be replaced with your own mp3, wav, ogg or m4a file (up to 3 MB) from Settings > Notch > AI agents; the files are kept in the `sounds` folder in the settings folder. |
| `meruos-agent-sound-needs_input`, `meruos-agent-sound-done`, `meruos-agent-sound-error` | `"true"` / `"false"` | `"true"`, `"false"`, `"true"` | Turn the sound for one state on or off (needs input, done, error). Only used while `meruos-agent-sounds` is on. The done sound is off by default. |
| `meruos-shelf-persist` | `"true"` / `"false"` | `"false"` | Keep the notch shelf's items after meruOS restarts. The shelf holds files (as links, not copies) and text dropped on the notch; at most 10, newest first. Off clears them when meruOS closes. Files that no longer exist are dropped on start. |
| `meruos-notch-remember-mode` | `"true"` / `"false"` | `"false"` | When the cursor leaves the notch and comes back, reopen the Control Center or Calendar panel you were on instead of resetting to the default (status or music). |
| `meruos-panel-control-center-enabled` | `"true"` / `"false"` | `"true"` | Include the Control Center when scrolling through the notch panels. |
| `meruos-panel-status-enabled` | `"true"` / `"false"` | `"true"` | Include the Status panel when switching panels. It is also skipped when no status widgets are set. |
| `meruos-panel-shelf-enabled` | `"true"` / `"false"` | `"true"` | Include the Shelf panel and accept files and text dropped on the notch. |
| `meruos-panel-order` | JSON string, e.g. `"[\"status\",\"music\"]"` | unset | Order of the notch panels when scrolling: `command-center`, `status`, `music`, `calendar`, `shelf`. Missing panels are added at the end. Unset keeps the default order, where Music moves in front of Status while something plays. Set in Settings > Notch > Panel Order. |
| `meruos-cc-layout` | JSON string | unset | Which Control Center items show, and their order: `{"tiles":[...],"buttons":[...],"sliders":[...]}`. Tiles: `network`, `dock-mode`, `bluetooth`, `notch-mode`. Buttons: `dnd`, `battery-saver`, `tray`, `notifications`, `settings`, `restart`. Sliders: `volume`, `brightness`. An item that is not listed is hidden. A missing list shows all its items in the default order. Set in Settings > Notch > Control Center layout, by dragging items in, out and around like the status widgets. |

### Monitors

The dock and the notch each choose their monitors separately. In Settings this is the **Show On** dropdown on the Dock and Notch tabs.

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-dock-monitor-mode` | `"primary"` / `"all"` / `"specific"` | `"primary"` | Where the dock appears. **primary** = your primary display only. **all** = every connected display gets its own dock. **specific** = the single display named in `meruos-dock-monitor-id`. |
| `meruos-dock-monitor-id` | string | `""` | Windows display name of the monitor to use when the dock mode is `"specific"` (for example `\\.\DISPLAY2`). Set automatically when you pick a monitor in Settings. |
| `meruos-notch-monitor-mode` | `"primary"` / `"all"` / `"specific"` | `"primary"` | Where the notch appears. Same values as the dock. |
| `meruos-notch-monitor-id` | string | `""` | Windows display name of the monitor to use when the notch mode is `"specific"`. Set automatically when you pick a monitor in Settings. |

If the chosen monitor is unplugged, meruOS falls back to the primary display.

With **All Monitors** and more than one display, the **Per-Monitor Behavior** toggle on the Dock and Notch tabs gives each monitor its own Fixed / Smart / Peek. Turning it off goes back to one behavior for all of them.

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-dock-mode-by-monitor` | JSON string | `"{}"` | Per-monitor dock behavior: a JSON object mapping each Windows display name (as in `meruos-dock-monitor-id`) to `"fixed"`, `"smart"` or `"peek"`. A monitor without an entry uses `meruos-dock-mode`. |
| `meruos-notch-mode-by-monitor` | JSON string | `"{}"` | Same as above for the notch, falling back to `meruos-notch-mode`. |

### Weather

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-weather-enabled` | `"true"` / `"false"` | `"true"` | Show weather widget in the notch status bar. |
| `meruos-weather-city` | string | `""` | Manually set city name for weather. Empty string = auto-detect via IP geolocation (HTTPS only). If detection fails and no city is set, no weather is shown. |
| `meruos-weather-lat` | number string | (auto) | Latitude coordinate for weather. Set automatically when a city is selected. |
| `meruos-weather-lon` | number string | (auto) | Longitude coordinate for weather. Set automatically when a city is selected. |
| `meruos-weather-cached-temp` | number string | (none) | Cached temperature value shown before next API fetch. |
| `meruos-weather-cached-condition` | string | (none) | Cached weather condition text (e.g. "Partly Cloudy"). |
| `meruos-weather-ip-location` | JSON `{"lat":0,"lon":0,"city":""}` | (none) | The last location found from the IP address, kept so the weather still loads when the lookup fails. Set automatically. |
| `meruos-temp-unit` | `"celsius"` / `"fahrenheit"` | `"celsius"` | Temperature display unit. |

### Modules

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-calendar-enabled` | `"true"` / `"false"` | `"true"` | Show the calendar in the notch's calendar panel. |
| `meruos-timer-enabled` | `"true"` / `"false"` | follows `meruos-calendar-enabled` | Show the countdown timer (presets and a custom time) in the notch's calendar panel. |
| `meruos-timer-sound-enabled` | `"true"` / `"false"` | `"true"` | Play a short chime when the countdown timer finishes. |
| `meruos-stopwatch-enabled` | `"true"` / `"false"` | follows `meruos-calendar-enabled` | Show the stopwatch (with laps) next to the timer. |
| `meruos-dual-clock-enabled` | `"true"` / `"false"` | `"false"` | Show a second clock for another time zone next to the time in the notch. Follows `meruos-time-format-24h`, and shows `+1` / `−1` when that zone is on a different day. |
| `meruos-dual-clock-zone` | IANA time zone string | `"UTC"` | Time zone of the second clock, for example `"Asia/Tokyo"`. Set by searching a city or time zone in Settings › Notch › Dual Clock. |
| `meruos-dual-clock-label` | string | `"UTC"` | Name shown beside the second clock, for example `"Tokyo"`. |
| `meruos-notch-date-enabled` | `"true"` / `"false"` | `"false"` | Show the date next to the time in the notch. Settings > Notch > Date. |
| `meruos-notch-date-format` | `"weekday"` / `"date"` | `"weekday"` | How the date is written. **weekday** = weekday and day, like `Thu Nov 19`. **date** = only the day and month, like `Nov 19`. Follows the language. |
| `meruos-notch-date-position` | `"left"` / `"right"` | `"left"` | Which side of the time the date sits on. |
| `meruos-calendar-view` | `"day"` / `"week"` / `"month"` / `"agenda"` | `"month"` | Which view the notch calendar shows once a calendar source is connected. Set by the Day / Week / Month / Agenda switcher in the notch. |
| `meruos-calendar-window-view` | `"day"` / `"week"` / `"month"` / `"agenda"` | `"month"` | Which view the Calendar window opens on. It remembers the last one you used. |
| `meruos-calendar-hidden` | JSON array of strings | `[]` | Calendars you switched off in the Calendar window. Set by the window. |
| `meruos-clock-tab` | `"timer"` / `"stopwatch"` | `"timer"` | Which tab the notch clock panel opens on. It remembers the last one you used. |
| `meruos-music-mode-enabled` | `"true"` / `"false"` | `"true"` | Enable interactive music media widget. |
| `meruos-music-compact-notch` | `"true"` / `"false"` | `"true"` | Show compact music display (visualizer + artwork) in collapsed notch. |

### Calendar Sync (links and CalDAV)

Read-only sync of your calendars into the notch calendar. Open Settings › Notch › Calendar Sync (shown while Calendar is on). There are two ways to connect, and you can use both at once. meruOS never writes to a server.

- **Calendar links** need no password: paste a Google, iCloud, Outlook, Proton, Nextcloud or any other `.ics` / `webcal://` link. Repeating events, exceptions and time zones are expanded locally.
- **CalDAV account** (Nextcloud, iCloud, or any CalDAV server) also reads private calendars, using an app password.

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-caldav-enabled` | `"true"` / `"false"` | `"false"` | Whether calendar sync is active. Set to `"true"` when you connect and `"false"` when you disconnect. |
| `meruos-caldav-url` | string | `""` | Server address, for example `cloud.example.com`. A bare host is expanded to `/remote.php/dav/`; you can also give a full CalDAV URL. iCloud uses `https://caldav.icloud.com` (filled in for you) with an app-specific password. |
| `meruos-caldav-username` | string | `""` | Account username. |
| `meruos-caldav-interval` | number string | `"15"` | Minutes between background syncs. Minimum `5`. |

`meruos-caldav-interval` applies to every source, links included. After meruOS restarts or crashes it syncs right away instead of waiting out the interval, and retries a few times if the network isn't back yet.

Secrets are **not** in `settings.json`. The CalDAV app password lives in Windows Credential Manager as `meruOS CalDAV`, and each calendar link (which acts like a password, since anyone holding it can read the calendar) lives there as `meruOS Calendar Link`. Everything else is local to the app config directory:

| File | Contents |
|------|----------|
| `calendar_links.json` | The names and provider of your calendar links (not the links themselves). |
| `calendar_cache.json` | Synced events, so the calendar works offline. Nothing is sent to any third-party service. |

Removing a link or disconnecting the account deletes its stored secret and cached events. If a CalDAV server rejects the login, automatic syncing of that account pauses until you reconnect, so a wrong password can't trigger a lockout. Events from 35 days back to 95 days ahead are synced.

### Music Appearance

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-media-layout` | `"classic"` / `"compact"` | `"classic"` | Expanded player style. **classic** = large album art. **compact** = small thumbnail + controls. |
| `meruos-media-ambience-enabled` | `"true"` / `"false"` | `"true"` | Colored ambient glow behind expanded album art. |
| `meruos-media-compact-glow-enabled` | `"true"` / `"false"` | `"true"` | Glow effect around the collapsed compact thumbnail. |
| `meruos-media-visualizer-enabled` | `"true"` / `"false"` | `"true"` | Audio visualizer bars in music mode. Also accepts `meruos-visualizer-enabled` (legacy alias). |
| `meruos-media-album-art-enabled` | `"true"` / `"false"` | `"true"` | Show album artwork in the notch music display. |
| `meruos-media-artwork-theme` | `"true"` / `"false"` | `"false"` | Tint the notch music panel with colors extracted from the album art. |

### Overlays

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-volume-overlay-enabled` | `"true"` / `"false"` | `"true"` | Show meruOS volume HUD when volume changes (replaces native Windows OSD). |
| `meruos-volume-edge-enabled` | `"true"` / `"false"` | `"true"` | Trigger volume HUD by hovering the left screen edge. |
| `meruos-brightness-overlay-enabled` | `"true"` / `"false"` | `"true"` | Show meruOS brightness HUD when brightness changes. |
| `meruos-brightness-edge-enabled` | `"true"` / `"false"` | `"true"` | Trigger brightness HUD by hovering the right screen edge. |
| `meruos-edge-delay` | number string (ms) | `"300"` | How long the cursor has to rest on the left or right screen edge before the volume or brightness HUD appears. `0` shows it instantly. Only the edge strip of the primary monitor counts, so being on another monitor never opens the HUD. |
| `meruos-volume-side` | `"left"` / `"right"` | `"left"` | Screen edge the volume slider appears on. The brightness slider is moved to the opposite edge when both would share one. |
| `meruos-brightness-side` | `"left"` / `"right"` | `"right"` | Screen edge the brightness slider appears on. |

### Appearance

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-theme-mode` | `"auto"` / `"dark"` / `"light"` / `"custom"` / `"adaptive"` | `"dark"` | Theme mode. **auto** = dark or light, following the Windows app mode. **dark** = dark translucent. **light** = light translucent. **custom** = user-picked color. **adaptive** = follows Windows system accent color. The Presets in Settings › Appearance set `custom` mode with a matching color, saturation, brightness and accent. |
| `meruos-theme-color` | hex string | `"#007aff"` | Custom theme color (used in `custom` and `adaptive` modes). |
| `meruos-theme-opacity` | float string | `"0.80"` | Background opacity (0.1 to 1.0). |
| `meruos-theme-saturation` | float string | `"0.50"` | Color saturation for custom/adaptive themes (0.0 to 1.0). |
| `meruos-theme-brightness` | float string | `"0.15"` | Background brightness for custom/adaptive themes (0.0 to 1.0). |
| `meruos-theme-style` | `"solid"` / `"frosted"` / `"liquid"` / `"material"` | `"solid"` | How the notch, dock and volume/brightness overlays are drawn. **solid** = plain fill. **frosted** = milky haze with fine grain. **liquid** = clear glass with bright rims and a sheen. **material** = Material You tonal palette built from the accent color (the Windows accent when the accent is `mono`). Picking a style in Settings also sets `meruos-theme-opacity` to the value it is tuned for (0.8, 0.6, 0.45, 0.96). The notch and dock windows are transparent, so the glass styles show a blurred copy of the wallpaper on their monitor behind them, lined up with the screen (a solid color desktop shows that color). When an app window is behind them, they switch to a see-through tint so that window shows through instead. The volume/brightness overlays always use the tint. The notch uses a denser fill (at least 82%) while the calendar, command center or shelf is open, so the text stays readable. Legacy Mode always uses Solid with monochrome highlights. |
| `meruos-glass-wallpaper` | `"true"` / `"false"` | `"false"` | Frosted and Liquid only. Show a blurred copy of the desktop wallpaper behind the notch and dock, and the window behind them when there is one. Off keeps the plain tint. Animated wallpapers (Wallpaper Engine) are not shown. |
| `meruos-sync-windows-accent` | `"true"` / `"false"` | `"false"` | Only with a custom accent (`meruos-theme-accent` = `custom`). Also sets the Windows system accent to `meruos-theme-accent-color`: the DWM `AccentColor`, `ColorizationColor` and `ColorizationAfterglow` values and the Explorer `AccentColorMenu`, `StartColorMenu` and `AccentPalette` values under `HKCU`. The first time it is turned on meruOS saves the previous values to `windows-accent-backup.json` in the settings folder, and turning it off writes them back and deletes the file. |
| `meruos-theme-accent` | `"mono"` / `"system"` / `"custom"` | `"mono"` | Color for toggles, active buttons, sliders, progress bars and today's date. **mono** = the text color (the classic look). **system** = Windows accent. **custom** = `meruos-theme-accent-color`. Ignored in Legacy Mode. |
| `meruos-theme-accent-color` | hex string | `"#0a84ff"` | Accent used when `meruos-theme-accent` is `custom`. |
| `meruos-corners-enabled` | `"true"` / `"false"` | `"false"` | Render rounded screen corner overlays on top edges. |

### Status Widgets

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-net-widget-mode` | `"speed"` / `"status"` | `"speed"` | What the `net` status widget shows. **speed** = live upload and download speed. **status** = an icon for Wi-Fi, Ethernet or offline, with a tooltip. Set in Settings > Notch > Network widget. |
| `meruos-notch-hotkey` | string | `""` | Global shortcut that hides the notch until pressed again, written like `"Ctrl+Alt+N"`: any of Win, Ctrl, Alt, Shift, then one key (same keys as `meruos-dock-search-shortcut`). Empty is off. If another program already uses the shortcut, meruOS logs it and the shortcut does nothing. Set in Settings > Notch > Shortcut by clicking the box and pressing the keys. The hidden state is not saved: the notch is back after a restart. |
| `meruos-status-widgets` | JSON string | `{"left":["weather"],"right":["battery"]}` | Widget layout in collapsed notch. Available: `"weather"`, `"battery"`, `"cpu"`, `"ram"`, `"disk"`, `"net"`, `"ping"`. The `"battery"` widget (and its low-battery/charging pulses) is automatically suppressed on desktops with no physical battery — detected via Windows' `PowerManager.BatteryStatus`, not the browser's Battery API (which fakes a permanent "100%, charging" reading on desktops). It's also silently dropped from a placed config on such machines, even if set manually or imported from a laptop's settings file. |
| `meruos-ping-host` | `"host:port"` | `"1.1.1.1:443"` | Target of the `"ping"` status widget. It measures how long a TCP connection takes every 5 seconds, only while the widget is placed. |

Example:
```json
{
  "meruos-status-widgets": "{\"left\":[\"cpu\",\"ram\"],\"right\":[\"battery\",\"net\"]}"
}
```

### System

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `meruos-scale` | float string | `"1.0"` | UI scale factor (0.8 to 1.3). Changing this re-registers AppBars to resize the reserved screen area. |
| `meruos-low-battery-threshold` | integer string | `"20"` | Battery percentage that triggers the low-battery alert pulse (5 to 50, step 5). |
| `meruos-auto-update` | `"true"` / `"false"` | `"false"` | Check for and download updates automatically on startup. |
| `meruos-update-channel` | `"stable"` / `"prerelease"` | `"stable"` | Which releases the updater offers. `"prerelease"` also offers releases published with the pre-release flag, the newest release wins. Never offers a version lower than the running one. Settings > About > Get pre-releases. |
| `meruos-show-update-indicator` | `"true"` / `"false"` | `"true"` | Show a green dot on the notch when an update is available. |
| `meruos-time-format-24h` | `"true"` / `"false"` | `"false"` | Use 24-hour clock format in the notch. When `"false"`, displays 12-hour format with AM/PM. |
| `meruos-week-start` | `"auto"` / `"sunday"` / `"monday"` | `"auto"` | First day of the week in the notch and Calendar window. `"auto"` follows the language's region. |
| `meruos-language` | `"system"` / language code, e.g. `"en"` | `"system"` | UI language: `en`, `tr`, `de`, `es`, `fr`, `pl`, `zh` and `ar` (Arabic mirrors the Settings and Calendar windows right to left). `"system"` follows the Windows display language and falls back to English when that language has no translation. Missing keys in a translation fall back to English. Translations live in `src/locales/<code>.json` and are registered in `src/i18n.ts` and `src-tauri/src/i18n.rs` (tray menu). Calendar dates and times follow this language too. |
| `meruos-tour-seen` | `"1"` | unset | Set once the first-run tour has been finished or skipped. Delete it to see the tour again, or use Settings > About > Replay Tour. |
| `meruos-legacy-mode` | `"true"` / `"false"` | `"false"` | Keep the classic notch and dock. Turns off features added after 1.4 (dock Task View, Recycle Bin and drive buttons, and later additions). Settings > General > Legacy Mode. |
| `meruos-game-mode` | `"true"` / `"false"` | `"false"` | While a full-screen app is in front, the notch and dock are hidden and the keyboard and mouse hooks are removed. |
| `meruos-ram-saver` | `"true"` / `"false"` | `"false"` | Hand unused pages back to Windows a few seconds after you stop interacting, and re-trim while the app stays idle. The app is a WebView2 host, so most of its footprint is cache that Chromium would otherwise keep resident forever; this is what brings it from ~125 MB down to ~20 MB of private working set. Applied live, no restart. Settings > General > Memory Saver. |
| `meruos-ram-ultra` | `"true"` / `"false"` | `"false"` | Adds `--disable-gpu` to the WebView2 arguments, which removes the GPU process and about 140 MB of commit at the cost of software rasterising the blur effects. **Requires a restart** (WebView2 reads its arguments once at startup). Settings > General > Maximum Memory Saving. |

### Internal (Do Not Edit Manually)

| Key | Type | Description |
|-----|------|-------------|
| `meruos-first-run` | sentinel | Set to `"done"` after first launch. Triggers splash screen if absent. |
| `meruos-app-version` | string | Last known app version. If it differs from current, splash screen is shown on update. |

## Event System

meruOS uses two Tauri events for settings synchronization:

### `settings-changed`
- **Emitted by:** `save_setting` command (frontend or backend)
- **Payload:** `{ "key": "meruos-...", "value": ... }`
- **Purpose:** Broadcasts changes made through the meruOS UI to all windows
- **Key format:** meruOS-prefixed keys as-is (e.g. `"meruos-dock-mode"`)

### `settings-external-changed`
- **Emitted by:** File watcher (detects external edits to `settings.json`)
- **Payload:** `{ "key": "meruos-...", "value": ... }` or `{ "key": "meruos-...", "value": null }` for removed keys
- **Purpose:** Broadcasts changes made by external editors (VS Code, notepad, scripts)
- **Key format:** meruOS-prefixed keys as-is
- **Behavior:** Also syncs values to `localStorage` for instant frontend reads

### Flow
```
External editor saves settings.json
    ↓
File watcher detects change (ReadDirectoryChangesW)
    ↓
Diffs against SETTINGS_CACHE
    ↓
Emits settings-external-changed for each changed/removed key
    ↓
useSettingsSync hook updates React state + localStorage
    ↓
UI re-renders with new values
```

## Example: Changing Dock Mode via Script

```powershell
# PowerShell: switch dock to smart mode
$json = Get-Content "$env:APPDATA\com.meruos.app\settings.json" | ConvertFrom-Json
$json.'meruos-dock-mode' = 'smart'
$json | ConvertTo-Json | Set-Content "$env:APPDATA\com.meruos.app\settings.json"
```

```python
# Python: disable dock
import json, os
path = os.path.join(os.environ['APPDATA'], 'com.meruos.app', 'settings.json')
with open(path) as f: settings = json.load(f)
settings['meruos-dock-enabled'] = 'false'
with open(path, 'w') as f: json.dump(settings, f)
```

## Notes

- All boolean values are strings (`"true"` / `"false"`) for consistency with `localStorage`.
- The `useSettingsSync` hook auto-converts `"true"` / `"false"` strings to booleans.
- `auto-hide` mode values in `meruos-dock-mode` and `meruos-notch-mode` are legacy aliases for `smart` — they are mapped automatically.
- Changing `meruos-scale` triggers AppBar re-registration to adjust reserved screen space.
- Theme changes (`meruos-theme-*`) are applied by reading all theme values from `localStorage` and calling `applyTheme()` — the theme system depends on all the theme keys being in sync.

## Desktop widgets

| Key | Values | Default | What it does |
| --- | --- | --- | --- |
| `meruos-widget-clock` | `true` / `false` | `false` | Shows the clock card on the desktop. |
| `meruos-widget-weather` | `true` / `false` | `false` | Shows the weather card on the desktop. |
| `meruos-widget-calendar` | `true` / `false` | `false` | Shows the month calendar card on the desktop. |
| `meruos-widget-notes` | `true` / `false` | `false` | Shows the sticky note card on the desktop. |
| `meruos-widget-notes-text` | string | empty | The text of the note. Saved while you type. |
| `meruos-widget-size-clock`, `meruos-widget-size-weather`, `meruos-widget-size-calendar`, `meruos-widget-size-notes` | `"w,h"` | default size | Size of each card in screen pixels (0.7x to 2.5x the default). Saved when you drag a corner. |
| `meruos-widget-opt-clock-seconds` / `-clock-date` | `true` / `false` | `false` / `true` | Seconds and date on the clock card. |
| `meruos-widget-opt-clock-style` | `digital` / `analog` | `digital` | Clock face of the clock card. |
| `meruos-widget-opt-font` | `system` / `condensed` / `serif` / `mono` / `soft` / `handwriting` | `system` | Font of every widget card. Uses fonts that come with Windows. |
| `meruos-widget-opt-weather-city` / `-weather-condition` | `true` / `false` | `true` | City and condition text on the weather card. |
| `meruos-widget-opt-calendar-events` / `-calendar-dots` | `true` / `false` | `true` | Upcoming events under the calendar, and dots on days with events. |
| `meruos-widget-opt-notes-size` | `small` / `medium` / `large` | `medium` | Text size of the notes card. |
| `meruos-widget-opt-notes-color` | `none` / `yellow` / `pink` / `green` / `blue` | `none` | Tint of the note area. |
| `meruos-widget-pos-clock`, `meruos-widget-pos-weather`, `meruos-widget-pos-calendar`, `meruos-widget-pos-notes` | `"x,y"` | top right | Where each card sits, in screen pixels. Saved when you drag a card. |

The cards follow Settings > Appearance > Style (Solid, Frosted, Liquid, Material), light or dark mode and the accent colour.

## Calendar notes

| Key | Values | Default | What it does |
| --- | --- | --- | --- |
| `meruos-calendar-notes` | JSON string | `{}` | Your notes per day, as `{"2026-12-17": "text"}`. Written from the day view of the calendar window. |
