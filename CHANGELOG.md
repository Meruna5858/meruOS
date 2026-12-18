# Changelog

Each release's notes on GitHub are taken from the section below that matches its version.

## [1.15.0]

### Added
- Notifications panel in the notch. The bell in the Control Center opens it, with a red dot while something is unread. It keeps the last 30 notifications: calendar reminders (10 minutes before and at the start), low battery, available updates, and AI agents that need you, finish or fail. Calendar reminders also pop out of the notch as a card. The panel can be turned off or reordered in Settings > Notch, and it still links to the Windows notification centre.

## [1.14.3]

### Changed
- The About page footer credits Meruna5858.

## [1.14.2]

### Added
- Mouse wheel over the volume and brightness sliders, the screen-edge volume and brightness bars and the music volume bar changes them. It is on by default now; Settings > Notch > Scroll on Sliders turns it off.

## [1.14.1]

### Fixed
- Clipboard history: the mouse wheel now scrolls the list instead of switching notch panels, and the white scrollbar is gone to match the other panels.

## [1.14.0]

### Added
- Clipboard history panel in the notch. It keeps up to 20 recent text entries in memory until meruOS closes, with controls to copy an entry again or clear the history.
- Search and Start panels are as wide as the dock and as tall as they are wide (square), and there is a desktop music widget.

## [1.13.1]

### Added
- Calendar widget: a month calendar on the desktop with today highlighted, your week start, and your next events when a calendar is connected.
- Notes widget: a sticky note on the desktop that saves itself as you type.
- Widgets can be resized by dragging any corner; everything scales together and the size is remembered.
- Clicking the calendar widget, or one of its days, opens the calendar on that day.
- Day notes in the calendar: a note field at the top of the day view, and a small marker on days that have a note in the month view.
- Analog clock style for the clock widget, and a font choice for all widgets (default, condensed, serif, monospace, soft, handwriting).
- Settings > Widgets can change what each widget shows: seconds and date on the clock, city and condition on the weather, events and day markers on the calendar, text size and colour on the notes.
- Settings > Widgets has an Edit switch. Widgets only move and resize while it is on, so they no longer react to the mouse on their own.

### Changed
- Desktop widgets now follow Settings > Appearance > Style (Solid, Frosted, Liquid, Material), light or dark mode and the accent colour.
- New widgets line up in extra columns instead of running off the screen.

## [1.13.0] - 2026-12-17

### What's New
- **Desktop widgets.** A clock card and a weather card that sit on your desktop, under every window. Drag them anywhere; they remember their place. Turn them on in Settings › Appearance. The weather card uses the city from Notch › Weather. (Win+D hides them along with your windows.)

## [1.12.4] - 2026-12-16

### What's New
- **New mascots.** A small ringed planet character, drawn for meruOS, now shows what an AI agent is doing (working, waiting for you, done, error). It replaces the inherited pixel cat.
- **Opening animation.** A gold orbit ring draws itself around the logo during the splash, with a short chime. The sound can be turned off in Settings › General › Startup sound.
- **Turkish and English download page.** The page picks your language and has an EN/TR switch.

## [1.12.3] - 2026-12-16

### What's New
- **Three wallpapers.** Violet, Gold and Light. Pick one in Settings › Appearance; a fresh install starts with Violet.
- **Updates from your own releases.** meruOS checks this repository's releases, downloads the installer, verifies its SHA256 checksum and reinstalls over the current copy. Automatic installation stays opt-in.

## [1.12.2] - 2026-12-16

### What's New
- **meruOS Start.** A Start panel of our own, opening above the Start button: search, pinned apps, an A–Z list, settings and power buttons. Settings › Dock › Start menu switches back to the Windows one.
- **meruOS Search.** A search panel in the dock with an app launcher, calculator, running windows and web search, plus an optional hotkey.
- **meruOS wallpaper**, applied once on a fresh install.

## [1.12.1] - 2026-12-15

### What's New
- First meruOS release: new name and logo, own download page and release pipeline, based on Nectar by kua8.
