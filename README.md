# YouTubePanel

Search, queue, and listen to YouTube right inside Discord—without juggling browser tabs.

**YouTubePanel** docks a sleek, lightweight music player to the right edge of Discord via [BetterDiscord](https://betterdiscord.app/). Audio playback runs in a tiny local helper on your PC so Discord stays fast and smooth while you browse, search, queue playlists, or share tracks with your server's music bot.

![version](https://img.shields.io/badge/version-2.0.0-informational)

![YouTubePanel docked in Discord](screenshots/discord-panel.png)

![Searching YouTube inside Discord](screenshots/search.png)

## What's new in v2.0.0

- **Much faster search:** Searches YouTube directly instead of launching a separate command-line tool every time—search results arrive ~3× faster, with repeat searches loading almost instantly from cache.
- **Zero background polling & lower RAM:** Uses live server-pushed updates instead of constantly polling in the background, and automatically puts the audio player (`mpv`) to sleep when idle so it uses no memory when you aren't listening.
- **Redesigned `system24`-inspired UI:** Frosted high-contrast panel with clean `NOW` / `FIND` / `Q` tabs, a smooth hardware-accelerated progress bar, and a unified volume + music-bot footer.
- **Seamless companion to SpotifyPanel:** Matches [SpotifyPanel](https://github.com/Taschid/SpotifyPanel) visually and lets you switch between YouTube and Spotify with a single click or hotkey without the panels overlapping.

## What you can do

- **Play & control music in Discord:** View thumbnails, titles, artists, and live progress; play, pause, skip, seek, shuffle, repeat, and adjust volume without alt-tabbing.
- **Search YouTube or paste links:** Search right inside the panel and play immediately or add to your queue, or paste any public YouTube / YouTube Music video or playlist URL.
- **Manage your queue:** Jump to any track, remove items, clear the queue, or let the next song prefetch in the background for snappier transitions.
- **Send tracks to Discord music bots:** Left-click the bot button (`m!play`) to send the current YouTube link to your music channel, or right-click for a full command sheet (skip, pause, resume, repeat, queue, stop, or custom command). Includes presets for **Jockie**, **JMusicBot**, **MusicBot**, and custom prefixes.

## Install

### Option 1: Windows Installer (easiest)

Build or run `YouTubePanel-Setup-<version>.exe` and restart Discord. It automatically installs the plugin, bundles Node, `yt-dlp`, and `mpv`, chooses a free local port, starts the helper at Windows login, and includes a clean uninstaller that never modifies your system `PATH`.

### Option 2: Manual setup

You'll need Windows 10/11, [BetterDiscord](https://betterdiscord.app/), **Node.js 20+**, **`yt-dlp`** (`winget install yt-dlp.yt-dlp`), and **`mpv`** (`winget install shinchiro.mpv`).

```bat
copy YouTubePanel.plugin.js "%APPDATA%\BetterDiscord\plugins\"
cd tools\youtube-sidecar
start-youtube-panel.cmd
```

Enable **YouTubePanel** in BetterDiscord's plugin settings and press **`Alt+Q`** anytime to show or hide the panel.

> **Security note:** The local helper only listens on your own machine (`http://127.0.0.1:8910`) and requires a matching token (`X-Panel-Token`, default `youtube-panel`). If you change it in `config.json`, paste the same token into the panel's Settings tab.

## Troubleshooting

- **"Sidecar offline"** — Make sure `start-youtube-panel.cmd` (or the installed helper) is running, then check `http://127.0.0.1:8910/health`.
- **A video won't play** — YouTube changes stream formats occasionally; update `yt-dlp` with `yt-dlp -U`.
- **Panel doesn't show up** — Confirm `YouTubePanel.plugin.js` is in `%APPDATA%\BetterDiscord\plugins\`, toggle it off and on in BetterDiscord settings, or reload Discord (`Ctrl+R`).
- **Port 8910 is already in use** — Pick another port in `config.json` and update the sidecar URL inside panel Settings.

## Project structure

| Path | Description |
| --- | --- |
| `YouTubePanel.plugin.js` | Single-file BetterDiscord plugin UI and controls |
| `tools/youtube-sidecar/sidecar.js` | Local helper service (direct search, live SSE updates, stream cache, lazy `mpv` audio) |
| `tools/youtube-sidecar/lib.js` | Track cleanup and queue helpers |
| `tools/youtube-sidecar/start-youtube-panel.cmd` | Quick launcher with dependency checks |
| `installer/` | Windows installer scripts (Inno Setup) |
| `tests/` | Offline and live integration tests |
| `docs/` | Build notes and technical specifications |

## Local helper API (for developers)

All endpoints listen on `127.0.0.1` and expect `X-Panel-Token` (except `OPTIONS` preflight):

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Helper, `mpv` standby/active state, and `yt-dlp` status |
| `GET` | `/state` | Current track, position, duration, queue, repeat/shuffle |
| `GET` | `/events` | Real-time Server-Sent Events (SSE) stream of state updates |
| `GET` | `/search?q=` | Fast YouTube search (cached, with `yt-dlp` fallback) |
| `GET` | `/queue` | Current queue snapshot |
| `POST` | `/play` | Play `{ url }`, `{ query }`, or pre-resolved `{ url, track }` |
| `POST` | `/playlist` | Load a public playlist `{ url }` |
| `POST` | `/queue/add` | Queue `{ url }`, `{ query }`, or `{ url, track }` |
| `POST` | `/queue/remove` | Remove item at `{ index }` |
| `POST` | `/jump` | Jump to queue `{ index }` |
| `POST` | `/pause`, `/resume`, `/next`, `/previous` | Playback controls |
| `POST` | `/seek` | Seek to `{ seconds }` |
| `POST` | `/volume` | Set volume `{ percent }` |
| `POST` | `/shuffle`, `/repeat`, `/stop`, `/clear` | Queue & playback mode controls |

## Building the Windows installer

```powershell
cd installer
.\build.ps1 -Version 2.0.0
```

Builds `output\YouTubePanel-Setup-2.0.0.exe` (or use `installer\slim\build-slim.ps1` for the smaller online-runtime installer).

## Tests

```bat
node tests\run-all.js          :: offline test suite (no network needed)
node tests\run-all.js --live   :: offline + live helper & playback checks
```

## Good to know

- Supports public YouTube searches, public videos, and public playlists (private or age-restricted videos require cookies and are not supported out of the box).
- Packaged installer targets Windows 10/11.
- Not affiliated with YouTube, Google, Discord, or BetterDiscord. Please respect each platform's terms of service.
