<div align="center">

<img src="docs/meruos-mark.svg" width="112" alt="meruOS logo" />

<h1>meruOS</h1>

<p><strong>A notch and a dock for Windows.<br />Physics-animated, reactive, and built to replace your taskbar.</strong></p>

> **meruOS is a customized fork of [Nectar](https://github.com/kua8/Nectar) by kua8**, licensed under the GNU GPL v3 (see [LICENSE](LICENSE)). Nectar itself began as a fork of [Bloom](https://github.com/SehajveerSingh2005/bloom) by Sehajveer Singh. Documentation links marked "upstream" point at the original Nectar project; everything else points at this repository.

[![Platform](https://img.shields.io/badge/platform-Windows-0078D4?logo=windows&logoColor=white)](https://www.microsoft.com/windows)
[![License](https://img.shields.io/badge/license-GPLv3-blue)](LICENSE)

[**Download**](../../releases/latest) &nbsp;·&nbsp; [Features](#features) &nbsp;·&nbsp; [Install](#install) &nbsp;·&nbsp; [Settings](SETTINGS.md) &nbsp;·&nbsp; [Report a bug](../../issues/new/choose)

<br />

<img src="docs/screenshots/desktop-150.webp" width="860" alt="meruOS's notch and dock on a Windows desktop" />

<br /><br />

</div>

<br />

> **Windows warnings:** meruOS is not code-signed, because signing certificates are expensive. Windows SmartScreen or your antivirus may warn about the installer or the exe, especially for new builds. The source code is open: you can read it and compile it yourself (see [Build from source](#build-from-source)), and each release lists a SHA256 checksum you can compare against (see "Verify your download" below). If your antivirus flags a file, please [open an issue](../../issues/new/choose).

## Features

| What you get | How |
| --- | --- |
| **A notch that does things** | Music, a Control Center you arrange yourself, status, a calendar and a file shelf in one spring-animated island. |
| **Search that is yours** | The dock's search button opens meruOS's own panel: open windows, installed apps, a calculator, quick actions and a web search in one box, with an optional global shortcut. Windows Search and other launchers are still a setting away. |
| **A dock that replaces your taskbar** | Mirrors your real taskbar, same pinned apps and order, with real icons and names, and a dot on apps that want your attention. |
| **Native where it counts** | The tray opens the real Windows flyout, and Quit ends an app like Task Manager's End task. |
| **Out of your way** | Fixed, Smart or Peek modes, and both stay hidden over fullscreen games, with a game mode that also removes the input hooks. |
| **Made for your setup** | Every monitor, one monitor, or a specific one. Solid, glass or Material You styles with your own accent color. English, Turkish, German, Spanish, French, Polish, Arabic and Simplified Chinese. Every option lives in a plain `settings.json`. |
| **Light on the system** | Audio capture, cursor tracking and thumbnail work pause themselves when nothing needs them. |

<div align="center">
<table>
  <tr>
    <td align="center"><img src="docs/screenshots/island.webp" width="420" alt="The meruOS notch" /></td>
    <td align="center"><img src="docs/screenshots/dock.webp" width="420" alt="The meruOS dock" /></td>
  </tr>
  <tr>
    <td align="center"><sub>The notch</sub></td>
    <td align="center"><sub>The dock</sub></td>
  </tr>
</table>
</div>

## Documentation

The original Nectar documentation (upstream) covers most features and settings: **[nectar.kua8.lol/docs](https://nectar.kua8.lol/docs)**. The settings list for this build is also in [SETTINGS.md](SETTINGS.md).

## Install

1. Download the installer from the [latest release](../../releases/latest).
2. Choose **Just me** or **All users**. An all-users install asks for administrator permission once.
3. meruOS starts with a short splash, then the notch and dock appear together.

Automatic updates are switched off in this build, so install new versions by downloading them from the [releases page](../../releases). **Uninstall** from Windows Settings › Apps or from **Settings › About**, either puts your taskbar back.

<details>
<summary>Verify your download</summary>

<br />

Only download meruOS from the [releases page](../../releases) of this repository. Each release has a `SHA256SUMS.txt`. Compare the output of this command with the matching line:

```powershell
Get-FileHash .\meruOS-Setup-<version>.exe -Algorithm SHA256
```

</details>

### Linux

meruOS also runs on X11 desktops such as Cinnamon (Linux Mint), MATE, Xfce and GNOME on Xorg. Install the `.deb` with `sudo apt install ./meruos_<version>_amd64.deb`. See [docs/linux.md](docs/linux.md) for what's supported, the tools it uses and how to build it.

## Usage

**Notch panels.** Scroll or swipe on the notch to change panel. Settings > Notch can open it on a click instead of on hover, move it left or right, and set a shortcut that opens it and switches panels.

| Panel | What it does |
| --- | --- |
| **Music** | Album art, track info, playback controls, a visualizer, and a switch between several playing apps. |
| **Control Center** | Wi-Fi (with sign-in for networks that need a login page), Bluetooth, Do Not Disturb, volume and brightness, and a volume slider and mute button for each app. Drag tiles, buttons and sliders into your own layout. |
| **Status** | Battery (hidden on desktops without one) and weather, in a layout you choose. |
| **Calendar** | Day, week, month and agenda views, your own events and a to-do list, a countdown timer with presets and a stopwatch. |
| **Shelf** | Drop files or text on the notch and drag them out later. |

**AI agents.** Turn on Settings > Notch > AI agents and the notch shows what an agent is doing, with a mascot and Allow or Deny buttons. Claude Code works out of the box. To connect your own tool, see the [agent guide](docs/agents.md).

**Visibility modes.** The notch and the dock each have their own.

| Mode | Behavior |
| --- | --- |
| **Fixed** | Always visible. The dock reserves screen space like a normal taskbar. |
| **Smart** | Hides when another window overlaps it and reveals on hover. |
| **Peek** | Hidden until the cursor reaches the screen edge, or a media event arrives. |

In Smart and Peek both stay hidden, and click-through, while a fullscreen app is in front.

**Multiple monitors.** Under **Show On**, pick **Primary Monitor** (the default), **All Monitors** or a **Specific Monitor** for the dock and the notch separately. Each extra monitor gets its own windows, so **All Monitors** uses more memory than a single display.

## Troubleshooting

<details>
<summary><b>The dock shows over my game</b></summary>

<br />

meruOS hides the dock and notch over a fullscreen window that covers the whole monitor, in Smart and Peek. Fixed mode stays visible by design. If something still appears, open an issue with the game and its display mode (fullscreen, borderless or windowed).

</details>

<details>
<summary><b>The Windows taskbar did not come back</b></summary>

<br />

Start meruOS again, it restores the taskbar on launch even after a crash. Uninstalling from Windows Settings › Apps or from **Settings › About** brings it back too.

</details>

<details>
<summary><b>meruOS uses a lot of memory</b></summary>

<br />

Every window runs in its own WebView2 process, so each monitor adds a notch and a dock. Set **Show On** to one monitor to cut it down.

</details>

<details>
<summary><b>Brightness does not change on my external monitor</b></summary>

<br />

External monitors are controlled over DDC/CI. Turn DDC/CI on in the monitor's own menu, and connect it directly if you use a dock or adapter, since some do not pass it on.

</details>

<details>
<summary><b>Something else is broken</b></summary>

<br />

Open **Settings › Diagnostics › Copy Diagnostics** and paste the result into a [bug report](../../issues/new/choose). It includes your versions, monitors and recent log.

</details>

## Build from source

You need [Rust](https://rustup.rs/) and [Bun](https://bun.sh/). On Linux also install the WebKitGTK build packages listed in [docs/linux.md](docs/linux.md#build-from-source).

```bash
git clone https://github.com/Meruna5858/meruOS.git
cd meruOS
bun install
bun run tauri dev
```

`bun run tauri build` makes a release build. Before a pull request, read [CONTRIBUTING.md](CONTRIBUTING.md).

## Roadmap

These are ideas under consideration, not promises. Requests come from [issues](../../issues) and [Discussions](../../discussions).

**Next**
- [ ] Code signing for the installer and exe
- [ ] Connect a paired Bluetooth device from the notch
- [ ] Background tray programs (antivirus, VPN) in the notch
- [ ] Lower memory use on several monitors, with Settings loaded on demand
- [ ] A quick-ask box in the notch that runs a command you set up yourself

**Done recently**
- [x] Notch options (open on click, position, panel shortcut), separate dock icons per browser profile, a game mode and a mute button per app
- [x] A fixed dock that can float over windows, window previews that fit the screen and a Wi-Fi sign-in button
- [x] Your own calendar events and a to-do list in the Calendar window
- [x] Simplified Chinese, and fixes for stale app paths and the hidden icons button on non-English Windows
- [x] Floating dock, a notch on/off toggle and a ping widget
- [x] Date in the notch
- [x] Better multi-monitor behavior: fullscreen and maximized windows on another monitor, per-monitor modes
- [x] Polish translation and more translated settings
- [x] Stable and pre-release update channels
- [x] Multiple media sessions, Task Manager in the dock menu, show desktop corner

See the [open issues](../../issues) for requests and known bugs.

## Built with

[![Tauri](https://img.shields.io/badge/Tauri-24C8D8?style=for-the-badge&logo=tauri&logoColor=white)](https://tauri.app/)
[![Rust](https://img.shields.io/badge/Rust-000000?style=for-the-badge&logo=rust&logoColor=white)](https://www.rust-lang.org/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

## License

meruOS is open source under the [GPLv3](LICENSE).

## Credits

meruOS is a customized fork of [Nectar](https://github.com/kua8/Nectar) by kua8, and all of the original code and design it grew from is theirs. Nectar itself began as a fork of [Bloom](https://github.com/SehajveerSingh2005/bloom) by Sehajveer Singh. Thanks to everyone on the Nectar [contributors page](https://github.com/kua8/Nectar/graphs/contributors).
