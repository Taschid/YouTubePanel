/**
 * @name YouTubePanel
 * @description Search, queue, and listen to YouTube right inside Discord with fast search, smooth controls, and one-click music bot commands.
 * @version 2.0.0
 * @author Taschid
 * @authorId 0
 */

const PLUGIN = "YouTubePanel";
const { React } = BdApi;
const h = React.createElement;
const { useState, useEffect, useRef, useReducer } = React;

const DEFAULT_SETTINGS = {
  sidecarUrl: "http://127.0.0.1:8910",
  sidecarToken: "youtube-panel",
  musicChannelId: "",
  musicBotId: "jockie",
  musicBotPrefix: "",
  musicBotCommands: {},
  width: 420,
  height: 330,
  fullHeight: true,
  visible: true,
  hotkey: ["Alt", "q"],
  topOffset: 12,
  volume: 70,
};

const MUSIC_BOT_ACTIONS = [
  { id: "play", label: "Play current track", icon: "play" },
  { id: "pause", label: "Pause", icon: "pause" },
  { id: "resume", label: "Resume", icon: "play" },
  { id: "skip", label: "Skip", icon: "next" },
  { id: "previous", label: "Previous", icon: "prev" },
  { id: "repeat", label: "Repeat / loop", icon: "repeat" },
  { id: "shuffle", label: "Shuffle", icon: "shuffle" },
  { id: "queue", label: "Queue", icon: "queue" },
  { id: "nowPlaying", label: "Now playing", icon: "list" },
  { id: "stop", label: "Stop / leave", icon: "close" },
];

// Same verified Discord bot profiles as SpotifyPanel, but the default play
// command uses the exact YouTube URL, which music bots resolve more reliably
// than a free-text search.
const MUSIC_BOTS = [
  {
    id: "jockie",
    label: "Jockie Music",
    prefix: "m!",
    note: "m! prefix. Play uses the YouTube URL; {query} is available for text search.",
    commands: {
      play: "{prefix}play {url}",
      pause: "{prefix}pause",
      resume: "{prefix}resume",
      skip: "{prefix}skip",
      previous: "{prefix}previous",
      repeat: "{prefix}repeat queue",
      shuffle: "{prefix}shuffle",
      queue: "{prefix}queue",
      nowPlaying: "{prefix}np",
      stop: "{prefix}stop",
    },
  },
  {
    id: "jmusicbot",
    label: "JMusicBot",
    prefix: "!",
    note: "Self-hosted. No previous command.",
    commands: {
      play: "{prefix}play {url}",
      pause: "{prefix}pause",
      resume: "{prefix}play",
      skip: "{prefix}skip",
      repeat: "{prefix}repeat on",
      shuffle: "{prefix}shuffle",
      queue: "{prefix}queue",
      nowPlaying: "{prefix}nowplaying",
      stop: "{prefix}stop",
    },
  },
  {
    id: "musicbot",
    label: "MusicBot (just-some-bots)",
    prefix: "!",
    note: "Self-hosted. No previous command.",
    commands: {
      play: "{prefix}play {url}",
      pause: "{prefix}pause",
      resume: "{prefix}resume",
      skip: "{prefix}skip",
      repeat: "{prefix}repeat all",
      shuffle: "{prefix}shuffle",
      queue: "{prefix}queue",
      nowPlaying: "{prefix}np",
      stop: "{prefix}disconnect",
    },
  },
  {
    id: "custom",
    label: "Custom bot",
    prefix: "!",
    note: "Edit the prefix and templates to match your bot's help output.",
    commands: {
      play: "{prefix}play {url}",
      pause: "{prefix}pause",
      resume: "{prefix}resume",
      skip: "{prefix}skip",
      previous: "{prefix}previous",
      repeat: "{prefix}repeat",
      shuffle: "{prefix}shuffle",
      queue: "{prefix}queue",
      nowPlaying: "{prefix}np",
      stop: "{prefix}stop",
    },
  },
];

const ICONS = {
  play: "M8 5v14l11-7z",
  pause: "M6 19h4V5H6v14zm8-14v14h4V5h-4z",
  prev: "M6 6h2v12H6zm3.5 6 8.5 6V6l-8.5 6z",
  next: "M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z",
  shuffle: "M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z",
  repeat: "M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z",
  search: "M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z",
  list: "M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z",
  queue: "M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18a3 3 0 1 0 3 3V8h3V6h-5z",
  close: "M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z",
  dotsVertical: "M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  send: "M2.01 21 23 12 2.01 3 2 10l15 2-15 2z",
  back: "M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12l4.58-4.59z",
  plus: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
  trash: "M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z",
  youtube: "M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.5 15.5v-7l6.5 3.5-6.5 3.5z",
  volume: "M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z",
  external: "M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z",
};

function icon(name, size) {
  const px = size || 16;
  return h("svg", {
    viewBox: "0 0 24 24",
    width: px,
    height: px,
    fill: "currentColor",
    "aria-hidden": "true",
  }, h("path", { d: ICONS[name] || ICONS.play }));
}

function fmtTime(ms) {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
}

const CSS = `
#youtubepanel-root { position: fixed; inset: 0; pointer-events: none; z-index: 10000; }
#youtubepanel-panel {
  position: fixed;
  top: 36px;
  right: var(--gap, 12px);
  z-index: 10001;
  display: flex;
  flex-direction: column;
  width: 390px;
  background: rgba(20, 21, 25, 0.94);
  backdrop-filter: blur(16px) saturate(115%);
  color: #e8e9ec;
  border: var(--border-thickness, 2px) solid rgba(255, 255, 255, 0.28);
  border-radius: 0;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
  box-sizing: border-box;
  pointer-events: auto;
  transition: border-color var(--border-hover-transition, 0.2s ease);
  font-family: var(--font, "DM Mono", ui-monospace, Consolas, monospace);
  letter-spacing: -0.03em;
  font-size: 13px;
  -webkit-app-region: no-drag;
  overflow: visible;
}
#youtubepanel-panel::after {
  content: 'youtube';
  display: block;
  color: #c8ccd4;
  font-weight: var(--label-font-weight, 500);
  position: absolute;
  top: -11px;
  left: 10px;
  background-color: #141519;
  padding: 0 5px;
  z-index: 20;
  font-size: 13px;
  line-height: 1.3;
  transition: color var(--border-hover-transition, 0.2s ease);
}
#youtubepanel-panel:hover { border-color: var(--accent-2, #ffffff); }
#youtubepanel-panel:hover::after { color: var(--accent-2, #ffffff); }
#youtubepanel-panel.yp-hidden { display: none; }
.yp-edge { position: absolute; left: -12px; top: 0; bottom: 0; width: 14px; z-index: 4; background: transparent; }
.yp-resize { position: absolute; left: 0; right: 0; bottom: -5px; height: 10px; cursor: ns-resize; z-index: 5; }

.yp-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 12px 12px 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}
.yp-navtabs { display: flex; align-items: center; gap: 4px; }
.yp-navtab {
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-4, #8b909a);
  font: inherit;
  font-size: 10.5px;
  text-transform: uppercase;
  padding: 3px 7px;
  cursor: pointer;
}
.yp-navtab:hover { color: #ffffff; border-color: rgba(255, 255, 255, 0.18); }
.yp-navtab.yp-on { background: var(--accent-2, #ffffff); color: #111111; border-color: var(--accent-2, #ffffff); font-weight: 700; }
.yp-nav-right { display: flex; align-items: center; gap: 6px; min-width: 0; }
.yp-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.03);
  color: var(--text-3, #b5bac1);
  font: inherit;
  font-size: 10px;
  text-transform: uppercase;
  padding: 2px 7px;
  cursor: pointer;
  white-space: nowrap;
}
.yp-status-pill:hover { border-color: var(--accent-2, #ffffff); color: #ffffff; }
.yp-dot { width: 6px; height: 6px; border-radius: 50%; background: #666; flex: 0 0 auto; }
.yp-dot.yp-live { background: #ff3b5c; box-shadow: 0 0 8px rgba(255, 59, 92, 0.75); }
.yp-dot.yp-standby { background: #1ed760; }
.yp-dot.yp-warn { background: #f0b232; }

.yp-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border: 1px solid transparent; border-radius: 0;
  background: transparent; color: var(--text-4, #9ea4ae); cursor: pointer; padding: 0;
}
.yp-btn:hover { color: #ffffff; border-color: rgba(255, 255, 255, 0.2); background: rgba(255, 255, 255, 0.06); }
.yp-btn.yp-active { color: #ff3b5c; }

.yp-body { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 14px 16px 10px; gap: 10px; overflow: hidden; }
.yp-now { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; overflow-y: auto; }
.yp-cover { flex: 0 0 auto; aspect-ratio: 1 / 1; object-fit: cover; border-radius: 0; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.22); box-sizing: border-box; }
.yp-cover-empty { display: flex; align-items: center; justify-content: center; color: #5c6370; }
.yp-title { font-size: 15px; font-weight: 700; color: #ffffff; text-align: center; text-transform: uppercase; line-height: 1.25; width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.yp-artist { font-size: 11.5px; color: var(--text-4, #9ea4ae); text-align: center; width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.yp-progress-row { width: 100%; display: flex; flex-direction: column; gap: 5px; }
.yp-progress { height: 14px; display: flex; align-items: center; cursor: pointer; }
.yp-bar { position: relative; width: 100%; height: 4px; background: rgba(255, 255, 255, 0.16); overflow: hidden; }
.yp-fill { position: absolute; inset: 0; background: var(--accent-2, #ffffff); transform-origin: left center; will-change: transform; }
.yp-progress:hover .yp-fill { background: #ff3b5c; }
.yp-times { display: flex; justify-content: space-between; font-size: 10px; color: var(--text-4, #8b909a); font-variant-numeric: tabular-nums; }

.yp-controls { display: grid; grid-template-columns: repeat(5, 1fr); align-items: center; justify-items: center; width: 100%; padding-top: 2px; }
.yp-controls .yp-btn { width: 34px; height: 34px; }
.yp-main { width: 48px !important; height: 48px !important; border: 1px solid var(--accent-2, #ffffff) !important; background: var(--accent-2, #ffffff) !important; color: #111111 !important; }
.yp-main:hover { background: #e2e4e8 !important; color: #111111 !important; }

.yp-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.03);
}
.yp-vol-label { font-size: 10px; color: var(--text-4, #8b909a); min-width: 44px; font-variant-numeric: tabular-nums; }
.yp-vol-range {
  -webkit-appearance: none;
  appearance: none;
  flex: 1;
  min-width: 0;
  height: 14px;
  background-color: transparent;
  background-image: linear-gradient(#ffffff, #ffffff), linear-gradient(rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0.18));
  background-repeat: no-repeat;
  background-position: 0 50%, 0 50%;
  background-size: 70% 3px, 100% 3px;
  cursor: pointer;
}
.yp-vol-range::-webkit-slider-runnable-track { height: 3px; background: transparent; }
.yp-vol-range::-webkit-slider-thumb { -webkit-appearance: none; width: 8px; height: 12px; margin-top: -4.5px; background: #ffffff; border: 0; }
.yp-bot-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid rgba(30, 215, 96, 0.55);
  background: rgba(30, 215, 96, 0.08);
  color: #1ed760;
  font: inherit;
  font-size: 10px;
  padding: 3px 7px;
  cursor: pointer;
  white-space: nowrap;
}
.yp-bot-chip:hover { background: rgba(30, 215, 96, 0.18); border-color: #1ed760; }

.yp-mini {
  display: flex; align-items: center; gap: 8px;
  padding: 7px 10px; border-top: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04); cursor: pointer;
}
.yp-mini:hover { background: rgba(255, 255, 255, 0.08); }
.yp-mini img, .yp-mini-art { width: 30px; height: 30px; object-fit: cover; border-radius: 0; background: #222; border: 1px solid rgba(255, 255, 255, 0.14); flex: 0 0 auto; }
.yp-mini-main { min-width: 0; flex: 1; }
.yp-mini-title { font-size: 11px; font-weight: 700; color: #ffffff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.yp-mini-sub { font-size: 10px; color: var(--text-4, #8b909a); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.yp-scroll { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 2px; }
.yp-search-row { display: flex; gap: 6px; padding: 2px 0; }
.yp-input, .yp-select {
  flex: 1; min-width: 0; width: 100%; box-sizing: border-box;
  background: rgba(0, 0, 0, 0.35); border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 0; color: #ffffff; font: inherit; font-size: 11.5px; padding: 6px 8px; outline: none;
}
.yp-input:focus, .yp-select:focus { border-color: var(--accent-2, #ffffff); }
.yp-row { display: flex; align-items: center; gap: 9px; padding: 6px 6px; border: 1px solid transparent; border-radius: 0; cursor: pointer; }
.yp-row:hover { background: rgba(255, 255, 255, 0.07); border-color: rgba(255, 255, 255, 0.14); }
.yp-row.yp-current { background: rgba(255, 59, 92, 0.12); border-color: rgba(255, 59, 92, 0.35); }
.yp-row img, .yp-row-art { width: 32px; height: 32px; object-fit: cover; border-radius: 0; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12); flex: 0 0 auto; }
.yp-row-main { min-width: 0; flex: 1; }
.yp-row-title { font-size: 11.5px; color: #ffffff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.yp-row-sub { font-size: 10px; color: var(--text-4, #8b909a); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 1px; }
.yp-row-btn { width: 24px; height: 24px; border: 0; background: transparent; color: #8b909a; cursor: pointer; flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; }
.yp-row-btn:hover { color: #ffffff; }
.yp-empty { padding: 24px 10px; text-align: center; color: var(--text-4, #8b909a); font-size: 11.5px; line-height: 1.5; }
.yp-error { color: #f0b232; font-size: 10.5px; line-height: 1.35; word-break: break-word; }
.yp-notice { color: #1ed760; font-size: 10.5px; line-height: 1.35; word-break: break-word; }
.yp-label { font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-4, #8b909a); }
.yp-hint { font-size: 10.5px; line-height: 1.45; color: var(--text-4, #8b909a); word-break: break-word; }
.yp-ok { color: #1ed760; }
.yp-bad { color: #f0b232; }
.yp-primary {
  align-self: flex-start; border: 1px solid var(--accent-2, #ffffff); border-radius: 0; background: var(--accent-2, #ffffff);
  color: #111111; font: inherit; font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 6px 14px; cursor: pointer;
}
.yp-primary:hover { background: #e2e4e8; }
.yp-primary:disabled { opacity: 0.5; cursor: default; }
.yp-textbtn { border: 1px solid rgba(255, 255, 255, 0.16); background: transparent; color: var(--text-2, #e8e9ec); font: inherit; font-size: 10.5px; padding: 4px 8px; cursor: pointer; }
.yp-textbtn:hover { border-color: var(--accent-2, #ffffff); color: #ffffff; }
.yp-row2 { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.yp-sep { height: 1px; background: rgba(255, 255, 255, 0.1); margin: 6px 0; }
.yp-menu {
  position: absolute; top: 42px; right: 10px; z-index: 30; width: 220px; box-sizing: border-box;
  padding: 6px; background: rgba(16, 17, 21, 0.96); border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 0; box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65);
}
.yp-menu-item {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  width: 100%; box-sizing: border-box; padding: 7px 8px; border: 0; border-radius: 0;
  background: transparent; color: #e6e6e6; font: inherit; font-size: 11.5px; text-align: left; cursor: pointer;
}
.yp-menu-item:hover { background: rgba(255, 255, 255, 0.09); color: #ffffff; }
.yp-menu-sep { height: 1px; background: rgba(255, 255, 255, 0.1); margin: 5px 2px; }
.yp-botmenu-backdrop { position: absolute; inset: 0; z-index: 29; background: rgba(0, 0, 0, 0.5); }
.yp-botmenu {
  position: absolute; left: 10px; right: 10px; bottom: 52px; z-index: 30;
  max-height: calc(100% - 96px); overflow-y: auto; box-sizing: border-box;
  padding: 8px; background: rgba(16, 17, 21, 0.97); border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 0; box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65);
}
.yp-botmenu-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 2px 4px 8px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); margin-bottom: 4px; }
.yp-botmenu-title { font-size: 12px; font-weight: 700; color: #ffffff; }
.yp-botmenu-sub { font-size: 10px; color: #8a8a8a; margin-top: 1px; }
.yp-botmenu-notice { padding: 0 6px 6px; font-size: 10.5px; line-height: 1.35; word-break: break-word; }
.yp-botmenu-item {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  width: 100%; box-sizing: border-box; padding: 6px 8px; border: 0; border-radius: 0;
  background: transparent; color: #e6e6e6; font: inherit; font-size: 11.5px; text-align: left; cursor: pointer;
}
.yp-botmenu-item:hover { background: rgba(255, 255, 255, 0.08); color: #ffffff; }
.yp-botmenu-item > span:first-child { min-width: 0; }
.yp-botmenu-cmd { max-width: 58%; overflow-wrap: anywhere; font-size: 10px; color: #8f8f8f; text-align: right; }
.yp-botmenu-custom { display: flex; flex-direction: column; gap: 6px; padding: 6px 4px 2px; }
.yp-botmenu-custom-row { display: flex; align-items: center; gap: 8px; }
.yp-settings { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding: 2px 0 12px; }
.yp-template-list { display: flex; flex-direction: column; gap: 6px; padding: 2px 0; }
.yp-template-row { display: flex; flex-direction: column; gap: 3px; }
`;

// ------------------------------------------------------------------ helpers
async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  return false;
}

function openExternal(url) {
  try {
    if (typeof require === "function") {
      const { shell } = require("electron");
      if (shell && shell.openExternal) { shell.openExternal(url); return true; }
    }
  } catch {}
  try {
    const a = document.createElement("a");
    a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
    document.body.appendChild(a); a.click(); a.remove();
    return true;
  } catch {}
  return false;
}

// ------------------------------------------------------------------- plugin
class YouTubePanel {
  constructor(meta) {
    this.meta = meta;
    this.bd = typeof BdApi === "function" ? new BdApi(PLUGIN) : BdApi;
    this.settings = { ...DEFAULT_SETTINGS, ...(this.bd.Data.load("settings") || {}) };
    // v0.1.1: move the previous Alt+Y default to Alt+Q. A custom binding is
    // left alone unless it is exactly the old default.
    const hk = Array.isArray(this.settings.hotkey) ? this.settings.hotkey : [];
    if (hk.length === 2 && String(hk[0]).toLowerCase() === "alt" && String(hk[1]).toLowerCase() === "y") {
      this.settings.hotkey = ["Alt", "q"];
      this.save();
    }
    this._bump = null;
    this._reactRoot = null;
    this._rootEl = null;
    this._hotKeys = new Set();
    this._hotFired = false;
    this._sendChain = null;
  }

  log(...args) {
    try { (this.bd?.Logger || BdApi.Logger).info("[youtube]", ...args); } catch {}
  }

  save() {
    try { this.bd.Data.save("settings", this.settings); } catch {}
  }

  // ------------------------------------------------------------- sidecar API
  async api(path, options = {}) {
    const base = String(this.settings.sidecarUrl || DEFAULT_SETTINGS.sidecarUrl).replace(/\/+$/, "");
    const headers = { "X-Panel-Token": String(this.settings.sidecarToken || DEFAULT_SETTINGS.sidecarToken) };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    let res;
    try {
      res = await fetch(base + path, {
        method: options.method || "GET",
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
    } catch (e) {
      throw new Error("sidecar offline at " + base + " - start tools/youtube-sidecar/start-youtube-panel.cmd");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = String(data.error || ("sidecar HTTP " + res.status));
      this.log("sidecar " + path + " failed (" + res.status + "): " + message);
      if (/448|untrusted mount point/i.test(message)) {
        throw new Error(
          "Windows error 448: an entry on your Windows PATH is an untrusted junction or mount point, so yt-dlp cannot scan it for ffmpeg. " +
          "Restart the YouTubePanel sidecar first: run start-sidecar.ps1 in the YouTubePanel install folder (usually %LOCALAPPDATA%\\YouTubePanel or %PUBLIC%\\YouTubePanel), or sign out and back in. " +
          "If it still fails, remove the flagged PATH entry. Details are in sidecar.log in the install folder. " +
          "Your persistent PATH is never modified by YouTubePanel."
        );
      }
      throw new Error(message);
    }
    return data;
  }

  health() { return this.api("/health"); }
  state() { return this.api("/state"); }
  search(q) { return this.api("/search?q=" + encodeURIComponent(q)); }
  play(input) { return this.api("/play", { method: "POST", body: input }); }
  playPlaylist(url) { return this.api("/playlist", { method: "POST", body: { url } }); }
  addQueue(input) { return this.api("/queue/add", { method: "POST", body: input }); }
  removeQueue(index) { return this.api("/queue/remove", { method: "POST", body: { index } }); }
  jump(index) { return this.api("/jump", { method: "POST", body: { index } }); }
  pause() { return this.api("/pause", { method: "POST" }); }
  resume() { return this.api("/resume", { method: "POST" }); }
  next() { return this.api("/next", { method: "POST" }); }
  previous() { return this.api("/previous", { method: "POST" }); }
  seek(seconds) { return this.api("/seek", { method: "POST", body: { seconds } }); }
  setVolume(percent) { return this.api("/volume", { method: "POST", body: { percent } }); }
  shuffle() { return this.api("/shuffle", { method: "POST" }); }
  repeat(state) { return this.api("/repeat", { method: "POST", body: state ? { state } : {} }); }
  stop() { return this.api("/stop", { method: "POST" }); }
  clearQueue() { return this.api("/clear", { method: "POST" }); }

  subscribe(onState, onError) {
    let closed = false;
    let controller = null;
    let retryTimer = 0;
    let retryMs = 1000;

    const connect = async () => {
      if (closed) return;
      const base = String(this.settings.sidecarUrl || DEFAULT_SETTINGS.sidecarUrl).replace(/\/+$/, "");
      const token = String(this.settings.sidecarToken || DEFAULT_SETTINGS.sidecarToken);
      controller = typeof AbortController === "function" ? new AbortController() : null;
      try {
        const res = await fetch(base + "/events", {
          method: "GET",
          headers: {
            "X-Panel-Token": token,
            "Accept": "text/event-stream",
          },
          cache: "no-store",
          signal: controller ? controller.signal : undefined,
        });
        if (!res.ok || !res.body) {
          throw new Error("sidecar SSE HTTP " + res.status);
        }
        retryMs = 1000;
        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        while (!closed) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() || "";
          for (const frame of frames) {
            if (!frame) continue;
            const lines = frame.split(/\r?\n/);
            let dataText = "";
            for (const line of lines) {
              if (line.startsWith("data:")) {
                dataText += (dataText ? "\n" : "") + line.slice(5).trimStart();
              }
            }
            if (!dataText) continue;
            try {
              const parsed = JSON.parse(dataText);
              if (!closed) onState(parsed);
            } catch {}
          }
        }
      } catch (e) {
        if (closed) return;
        const msg = e?.name === "AbortError" ? "" : (e?.message || ("sidecar offline at " + base));
        if (msg && onError) onError(msg);
      }
      if (!closed) {
        retryTimer = setTimeout(connect, retryMs);
        retryMs = Math.min(8000, retryMs * 2);
      }
    };

    connect();
    return () => {
      closed = true;
      clearTimeout(retryTimer);
      try { controller?.abort(); } catch {}
    };
  }

  // --------------------------------------------------------- discord bridge
  musicBotProfile() {
    const preset = MUSIC_BOTS.find((b) => b.id === this.settings.musicBotId) || MUSIC_BOTS[0];
    const overrides = this.settings.musicBotCommands;
    const commands = { ...preset.commands };
    if (overrides && typeof overrides === "object" && !Array.isArray(overrides)) {
      for (const action of MUSIC_BOT_ACTIONS) {
        if (Object.prototype.hasOwnProperty.call(overrides, action.id)) {
          commands[action.id] = overrides[action.id] == null ? "" : String(overrides[action.id]);
        }
      }
    }
    return {
      id: preset.id,
      label: preset.label,
      note: preset.note,
      prefix: String(this.settings.musicBotPrefix || preset.prefix),
      commands,
    };
  }

  musicBotActionList() {
    const profile = this.musicBotProfile();
    return MUSIC_BOT_ACTIONS
      .filter((a) => String(profile.commands[a.id] || "").trim())
      .map((a) => ({ ...a, template: String(profile.commands[a.id]).trim() }));
  }

  musicBotVars(track) {
    const title = track?.title || track?.name || "";
    const artist = track?.artist || (Array.isArray(track?.artists) ? track.artists.map((a) => a && a.name).filter(Boolean).join(", ") : "");
    return {
      prefix: this.musicBotProfile().prefix,
      query: [title, artist].filter(Boolean).join(" ").trim(),
      title,
      artist,
      artists: artist,
      album: track?.album || "",
      url: track?.url || track?.webpage_url || "",
      uri: track?.uri || "",
    };
  }

  formatMusicCommand(action, track) {
    const profile = this.musicBotProfile();
    const template = profile.commands[action];
    if (!template || !String(template).trim()) return "";
    const vars = this.musicBotVars(track);
    return String(template)
      .replace(/\{(\w+)\}/g, (m, key) => (Object.prototype.hasOwnProperty.call(vars, key) ? vars[key] : m))
      .replace(/\s+/g, " ")
      .trim();
  }

  messageModule() {
    try {
      const wp = BdApi.Webpack;
      if (!wp) return null;
      const byKeys = wp.getByKeys && wp.getByKeys("sendMessage", "receiveMessage");
      if (byKeys && typeof byKeys.sendMessage === "function") return byKeys;
      const byProps = wp.getByProps && wp.getByProps("sendMessage");
      if (byProps && typeof byProps.sendMessage === "function") return byProps;
      const found = wp.getModule && wp.getModule((m) => m && typeof m.sendMessage === "function", { searchExports: true });
      return found && typeof found.sendMessage === "function" ? found : null;
    } catch {
      return null;
    }
  }

  enqueueMusicSend(channelId, content) {
    const job = () => this.deliverMusicMessage(channelId, content);
    const run = (this._sendChain || Promise.resolve()).then(job, job);
    this._sendChain = run.catch(() => {});
    return run;
  }

  async deliverMusicMessage(channelId, content) {
    const actions = this.messageModule();
    if (!actions) return { ok: false, error: "could not reach discord's message module", content };
    try {
      const out = actions.sendMessage(channelId, { content }, undefined, {});
      if (out && typeof out.then === "function") {
        const res = await out.catch((e) => ({ error: e }));
        if (res && res.error) return { ok: false, error: res.error.message || "send failed", content };
      }
      this.log("sent bot command: " + content + " to " + channelId);
      return { ok: true, content };
    } catch (e) {
      return { ok: false, error: e?.message || "send failed", content };
    }
  }

  sendMusicCommand(action, track) {
    const channelId = String(this.settings.musicChannelId || "").trim();
    if (!channelId) return Promise.resolve({ ok: false, error: "set a music channel id in the panel settings" });
    if (action === "play" && !track?.title && !track?.url) return Promise.resolve({ ok: false, error: "nothing playing" });
    const content = this.formatMusicCommand(action, track);
    if (!content) return Promise.resolve({ ok: false, error: "this bot has no " + action + " command configured" });
    return this.enqueueMusicSend(channelId, content);
  }

  sendRawMusicCommand(text) {
    const channelId = String(this.settings.musicChannelId || "").trim();
    if (!channelId) return Promise.resolve({ ok: false, error: "set a music channel id in the panel settings" });
    const content = String(text || "").trim();
    if (!content) return Promise.resolve({ ok: false, error: "command is empty" });
    return this.enqueueMusicSend(channelId, content);
  }

  currentChannelId() {
    try {
      const wp = BdApi.Webpack;
      if (!wp) return "";
      const store = (wp.getByProps && wp.getByProps("getChannelId", "getLastSelectedChannelId"))
        || (wp.getByProps && wp.getByProps("getChannelId"));
      const id = store && store.getChannelId && store.getChannelId();
      return id ? String(id) : "";
    } catch {
      return "";
    }
  }

  // -------------------------------------------------------------- lifecycle
  registerPanel() {
    try {
      const api = { hide: () => this.hidePanel(), show: () => this.showPanel() };
      window.__jcodePanels = window.__jcodePanels || {};
      window.__jcodePanels.youtube = api;
      window.__panelRegistry = window.__panelRegistry || {};
      window.__panelRegistry.youtube = api;
    } catch {}
  }

  unregisterPanel() {
    try { if (window.__jcodePanels) delete window.__jcodePanels.youtube; } catch {}
    try { if (window.__panelRegistry) delete window.__panelRegistry.youtube; } catch {}
  }

  showPanel() {
    if (this.settings.visible) return;
    this.settings.visible = true;
    this.hideOtherPanels();
    this.save();
    try { document.querySelectorAll("#youtubepanel-panel").forEach((el) => el.classList.remove("yp-hidden")); } catch {}
    this._bump?.();
  }

  hidePanel() {
    if (!this.settings.visible) return;
    this.settings.visible = false;
    this.save();
    try { document.querySelectorAll("#youtubepanel-panel").forEach((el) => el.classList.add("yp-hidden")); } catch {}
    this._bump?.();
  }

  hideOtherPanels() {
    for (const reg of [window.__jcodePanels, window.__panelRegistry]) {
      if (!reg) continue;
      for (const key of Object.keys(reg)) {
        if (key === "youtube") continue;
        try { reg[key]?.hide?.(); } catch {}
      }
    }
  }

  togglePanel() {
    if (this.settings.visible) this.hidePanel();
    else this.showPanel();
  }

  switchToSpotify() {
    const sp = window.__jcodePanels?.spotify || window.__panelRegistry?.spotify;
    if (sp && typeof sp.show === "function") {
      this.hidePanel();
      sp.show();
      return true;
    }
    return false;
  }

  startHotkey() {
    this.stopHotkey();
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    this._hotAbort = controller;
    const options = controller ? { capture: true, signal: controller.signal } : true;
    const keydown = (e) => {
      if (!e.key || e.repeat) return;
      this._hotKeys.add(String(e.key).toLowerCase());
      this._checkHotkey();
    };
    const keyup = (e) => {
      if (e.key) this._hotKeys.delete(String(e.key).toLowerCase());
    };
    const clear = () => this._hotKeys.clear();
    document.addEventListener("keydown", keydown, options);
    document.addEventListener("keyup", keyup, options);
    window.addEventListener("blur", clear);
    this._hotCleanup = () => {
      document.removeEventListener("keydown", keydown, options);
      document.removeEventListener("keyup", keyup, options);
      window.removeEventListener("blur", clear);
    };
  }

  stopHotkey() {
    try { this._hotCleanup?.(); } catch {}
    this._hotCleanup = null;
    try { this._hotAbort?.abort(); } catch {}
    this._hotAbort = null;
    this._hotKeys.clear();
    this._hotFired = false;
  }

  _checkHotkey() {
    const combo = (this.settings.hotkey || []).map((k) => String(k).toLowerCase());
    if (!combo.length || this._hotKeys.size !== combo.length) return;
    if (!combo.every((k) => this._hotKeys.has(k))) return;
    this._hotFired = true;
    this.togglePanel();
  }

  mount() {
    try { document.querySelectorAll("#youtubepanel-root").forEach((el) => el.remove()); } catch {}
    const RD = BdApi.ReactDOM || (() => {
      try { return BdApi.Webpack.getByKeys?.("createRoot") || null; } catch { return null; }
    })();
    this._rootEl = document.createElement("div");
    this._rootEl.id = "youtubepanel-root";
    document.body.appendChild(this._rootEl);
    const element = h(Boundary, { plugin: this }, h(App, { plugin: this }));
    if (RD?.createRoot) {
      this._reactRoot = RD.createRoot(this._rootEl);
      this._reactRoot.render(element);
    } else if (RD?.render) {
      RD.render(element, this._rootEl);
    } else {
      this.log("ReactDOM unavailable; panel not mounted");
    }
  }

  unmount() {
    try { this._reactRoot?.unmount(); } catch {}
    this._reactRoot = null;
    try { this._rootEl?.remove(); } catch {}
    this._rootEl = null;
  }

  start() {
    this.registerPanel();
    BdApi.DOM.addStyle("YouTubePanel-css", CSS);
    this.startHotkey();
    if (this.settings.visible) this.hideOtherPanels();
    this.mount();
    this.log("started; visible=" + this.settings.visible);
  }

  stop() {
    this.unregisterPanel();
    try { BdApi.DOM.removeStyle("YouTubePanel-css"); } catch {}
    this.stopHotkey();
    this.unmount();
    this.log("stopped");
  }

  getSettingsPanel() {
    return this.bd.UI.buildSettingsPanel({
      settings: [
        {
          type: "textbox",
          id: "sidecarUrl",
          name: "Sidecar URL",
          note: "Run tools/youtube-sidecar/start-youtube-panel.cmd. Default http://127.0.0.1:8910",
          value: this.settings.sidecarUrl,
        },
        {
          type: "textbox",
          id: "sidecarToken",
          name: "Sidecar token",
          note: "Must match config.json. Default youtube-panel.",
          value: this.settings.sidecarToken,
        },
        {
          type: "textbox",
          id: "musicChannelId",
          name: "Music channel ID",
          value: this.settings.musicChannelId,
          note: "Channel the Send button posts to. Developer Mode > Copy Channel ID.",
        },
        {
          type: "dropdown",
          id: "musicBotId",
          name: "Discord music bot",
          value: MUSIC_BOTS.some((b) => b.id === this.settings.musicBotId) ? this.settings.musicBotId : MUSIC_BOTS[0].id,
          options: MUSIC_BOTS.map((b) => ({ label: b.label, value: b.id })),
        },
        {
          type: "textbox",
          id: "musicBotPrefix",
          name: "Bot command prefix",
          note: "Blank uses the preset. Include a trailing space for @Bot ",
          value: this.settings.musicBotPrefix,
        },
        {
          type: "textbox",
          id: "musicBotCommands",
          name: "Command overrides (JSON)",
          note: 'e.g. {"play":"{prefix}play {url}"}. Actions: play, pause, resume, skip, previous, repeat, shuffle, queue, nowPlaying, stop.',
          value: JSON.stringify(this.settings.musicBotCommands || {}),
        },
        {
          type: "number",
          id: "height",
          name: "Panel height (px)",
          value: this.settings.height,
        },
        {
          type: "textbox",
          id: "hotkey",
          name: "Hotkey",
          note: "Comma separated, e.g. Alt,q",
          value: (this.settings.hotkey || []).join(","),
        },
      ],
      onChange: (category, id, value) => {
        if (id === "hotkey") this.settings.hotkey = String(value).split(",").map((s) => s.trim()).filter(Boolean);
        else if (id === "height") this.settings.height = Math.max(180, Math.min(560, Number(value) || 330));
        else if (id === "musicBotCommands") {
          const raw = String(value || "").trim();
          if (!raw) this.settings.musicBotCommands = {};
          else {
            try {
              const parsed = JSON.parse(raw);
              if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) this.settings.musicBotCommands = parsed;
            } catch {}
          }
        } else if (id === "musicBotId") {
          this.settings.musicBotId = String(value || "jockie");
          this.settings.musicBotPrefix = "";
          this.settings.musicBotCommands = {};
        } else this.settings[id] = value;
        this.save();
        this._bump?.();
      },
    });
  }
}

// -------------------------------------------------------------------- React
class Boundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { try { this.props.plugin?.log("render error: " + (error?.message || error)); } catch {} }
  render() {
    if (this.state.error) {
      return h("div", { className: "yp-error", style: { padding: "16px" } },
        "YouTubePanel render error: " + (this.state.error.message || String(this.state.error)));
    }
    return this.props.children;
  }
}

function App({ plugin }) {
  const [, force] = useReducer((x) => x + 1, 0);
  const [state, setState] = useState(null);
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(null);
  const [view, setView] = useState("now");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [volume, setVolume] = useState(Number(plugin.settings.volume) || 70);
  const [channelDraft, setChannelDraft] = useState(String(plugin.settings.musicChannelId || ""));
  const [sidecarDraft, setSidecarDraft] = useState(String(plugin.settings.sidecarUrl || ""));
  const [tokenDraft, setTokenDraft] = useState(String(plugin.settings.sidecarToken || ""));
  const [showTemplates, setShowTemplates] = useState(false);
  const [botMenuOpen, setBotMenuOpen] = useState(false);
  const [botNotice, setBotNotice] = useState(null);
  const [customCommand, setCustomCommand] = useState("");
  const [showCustomCommand, setShowCustomCommand] = useState(false);
  const fetchedAt = useRef(0);
  const volTimer = useRef(0);
  const noticeTimer = useRef(0);
  const pollInFlight = useRef(false);
  const volumeInit = useRef(false);
  const progressFillRef = useRef(null);
  const elapsedRef = useRef(null);
  const playbackRef = useRef({ basePos: 0, duration: 0, fetchedAt: 0, isPlaying: false });
  const isVisible = !!plugin.settings.visible;
  const isPlaying = !!state?.isPlaying;
  const sidecarUrl = String(plugin.settings.sidecarUrl || DEFAULT_SETTINGS.sidecarUrl);
  const sidecarToken = String(plugin.settings.sidecarToken || DEFAULT_SETTINGS.sidecarToken);

  useEffect(() => {
    plugin._bump = force;
    return () => { if (plugin._bump === force) plugin._bump = null; };
  }, []);

  useEffect(() => () => {
    clearTimeout(volTimer.current);
    clearTimeout(noticeTimer.current);
  }, []);

  const applyState = (raw) => {
    if (!raw || typeof raw !== "object") return false;
    const next = raw.state && typeof raw.state === "object" ? raw.state : raw;
    if (!("isPlaying" in next) && !("track" in next) && !("queue" in next)) return false;
    fetchedAt.current = Date.now();
    const dur = Number(next.duration || next.track?.duration || 0);
    const pos = Number(next.position || 0);
    playbackRef.current = {
      basePos: pos,
      duration: dur,
      fetchedAt: fetchedAt.current,
      isPlaying: !!next.isPlaying,
    };
    setState(next);
    setHealth({
      mpv: next.mpv,
      mpvAvailable: next.mpvAvailable,
      mpvState: next.mpvState,
      ytdlp: next.ytdlp,
      mpvError: next.mpvError,
    });
    setError(next.mpvError && !next.mpv ? next.mpvError : null);
    return true;
  };

  const refresh = async () => {
    if (pollInFlight.current) return;
    pollInFlight.current = true;
    try {
      const next = await plugin.state();
      applyState(next);
    } catch (e) {
      setError(e?.message || "sidecar offline");
    } finally {
      pollInFlight.current = false;
    }
  };

  useEffect(() => {
    if (!isVisible) return;
    return plugin.subscribe(
      (next) => { applyState(next); },
      (errMsg) => { setError(errMsg || "sidecar offline"); }
    );
  }, [isVisible, sidecarUrl, sidecarToken]);

  useEffect(() => {
    const syncBar = () => {
      const p = playbackRef.current;
      const elapsed = p.isPlaying ? Math.max(0, Date.now() - p.fetchedAt) / 1000 : 0;
      const pos = Math.min(p.duration || Number.MAX_SAFE_INTEGER, p.basePos + elapsed);
      const ratio = p.duration > 0 ? Math.max(0, Math.min(1, pos / p.duration)) : 0;
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = "scaleX(" + ratio + ")";
      }
      if (elapsedRef.current) {
        const sec = Math.max(0, Math.floor(pos));
        if (elapsedRef.current.dataset.sec !== String(sec)) {
          elapsedRef.current.dataset.sec = String(sec);
          elapsedRef.current.textContent = fmtTime(sec * 1000);
        }
      }
    };
    syncBar();
    if (!isVisible || !isPlaying || view !== "now") return;
    let rafId = 0;
    const step = () => {
      syncBar();
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isVisible, isPlaying, view, state]);

  useEffect(() => {
    if (!botMenuOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") { setBotMenuOpen(false); setShowCustomCommand(false); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [botMenuOpen]);

  useEffect(() => {
    if (!volumeInit.current && state && typeof state.volume === "number") {
      volumeInit.current = true;
      const saved = Number(plugin.settings.volume);
      if (Number.isFinite(saved) && saved !== state.volume) {
        plugin.setVolume(saved).catch(() => {});
        setVolume(saved);
      } else {
        setVolume(state.volume);
      }
    }
  }, [state]);

  const track = state?.track || null;
  const duration = Number(state?.duration || track?.duration || 0);
  const basePos = Number(state?.position || 0);
  const position = Math.min(
    duration || Number.MAX_SAFE_INTEGER,
    basePos + (state?.isPlaying ? Math.max(0, Date.now() - fetchedAt.current) / 1000 : 0)
  );
  const ratio = duration ? Math.max(0, Math.min(1, position / duration)) : 0;
  const cover = track?.thumbnail || "";
  // Match SpotifyPanel's full-bleed artwork sizing: width-bound in full-height
  // mode, height-bound when the panel is manually resized.
  const panelHeight = Number(plugin.settings.height) || 330;
  const viewportH = (typeof window !== "undefined" && window.innerHeight) ? window.innerHeight : panelHeight + 24;
  const viewportW = (typeof window !== "undefined" && window.innerWidth) ? window.innerWidth : 1280;
  const panelWidth = Math.min(Number(plugin.settings.width) || 420, viewportW - 24);
  const panelBoxH = plugin.settings.fullHeight ? viewportH - 24 : panelHeight;
  const availableH = panelBoxH - 392;
  const artSize = Math.max(96, Math.min(Math.round(panelWidth - 48), availableH));
  const queue = state?.queue || { items: [], index: -1, upcoming: [] };

  const flashNotice = (text, ms = 4000) => {
    setNotice(text);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), ms);
  };

  const run = async (fn) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fn();
      if (!applyState(res)) await refresh();
    } catch (e) {
      setError(e?.message || "command failed");
    } finally {
      setBusy(false);
    }
  };

  const togglePlay = () => {
    if (!state) return;
    if (state.isPlaying) run(() => plugin.pause());
    else run(() => plugin.resume());
  };

  const changeVolume = (value) => {
    const next = Math.max(0, Math.min(100, Math.round(value)));
    setVolume(next);
    plugin.settings.volume = next;
    clearTimeout(volTimer.current);
    volTimer.current = setTimeout(() => {
      plugin.save();
      plugin.setVolume(next).catch(() => {});
    }, 160);
  };

  const seek = (e) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    run(() => plugin.seek(duration * ratio));
  };

  const doSearch = async () => {
    const q = query.trim();
    if (!q) { setResults(null); return; }
    setSearching(true);
    setError(null);
    try {
      const data = await plugin.search(q);
      setResults(Array.isArray(data.items) ? data.items : []);
    } catch (e) {
      setResults([]);
      setError(e?.message || "search failed");
    } finally {
      setSearching(false);
    }
  };

  const playTrack = async (t) => {
    if (!t?.url) return;
    await run(() => plugin.play({ url: t.url, track: t }));
    setView("now");
  };

  const addQueue = async (t) => {
    if (!t?.url) return;
    await run(() => plugin.addQueue({ url: t.url, track: t }));
    flashNotice("added to queue");
  };

  const playUrl = async () => {
    const url = urlDraft.trim();
    if (!url) { flashNotice("paste a YouTube or playlist URL"); return; }
    await run(() => plugin.play({ url }));
    setView("now");
  };

  const queuePlaylist = async () => {
    const url = urlDraft.trim();
    if (!url) { flashNotice("paste a playlist URL"); return; }
    await run(() => plugin.playPlaylist(url));
    setView("now");
  };

  const jumpTo = async (index) => {
    await run(() => plugin.jump(index));
    setView("now");
  };

  const clearQueue = async () => {
    await run(() => plugin.clearQueue());
    flashNotice("queue cleared");
  };

  // ----------------------------------------------------------- bot commands
  const botProfile = plugin.musicBotProfile();
  const botActions = plugin.musicBotActionList();
  const configuredBotId = String(plugin.settings.musicBotId || "jockie");
  const activeBotId = MUSIC_BOTS.some((b) => b.id === configuredBotId) ? configuredBotId : MUSIC_BOTS[0].id;
  const botOverrides = (plugin.settings.musicBotCommands && typeof plugin.settings.musicBotCommands === "object" && !Array.isArray(plugin.settings.musicBotCommands))
    ? plugin.settings.musicBotCommands
    : {};
  const previewTrack = track || { title: "<title>", artist: "<artist>", url: "https://youtu.be/<id>" };
  const playPreview = plugin.formatMusicCommand("play", previewTrack) || "(no play command configured)";

  const chooseBot = (id) => {
    plugin.settings.musicBotId = id;
    plugin.settings.musicBotPrefix = "";
    plugin.settings.musicBotCommands = {};
    plugin.save();
    plugin._bump?.();
  };

  const changeBotPrefix = (value) => {
    plugin.settings.musicBotPrefix = value;
    plugin.save();
    plugin._bump?.();
  };

  const changeBotTemplate = (action, value) => {
    const current = plugin.settings.musicBotCommands;
    const base = current && typeof current === "object" && !Array.isArray(current) ? current : {};
    plugin.settings.musicBotCommands = { ...base, [action]: value };
    plugin.save();
    plugin._bump?.();
  };

  const resetBotTemplates = () => {
    plugin.settings.musicBotCommands = {};
    plugin.save();
    plugin._bump?.();
  };

  const sendBotCommand = async (action) => {
    const res = await plugin.sendMusicCommand(action, track);
    const text = res.ok ? "sent " + res.content : (res.error || "send failed");
    setBotNotice({ ok: !!res.ok, text });
    flashNotice(text, res.ok ? 3000 : 5000);
  };

  const sendBotRaw = async () => {
    const res = await plugin.sendRawMusicCommand(customCommand);
    if (!res.ok) {
      setBotNotice({ ok: false, text: res.error || "send failed" });
      flashNotice(res.error || "send failed", 5000);
      return;
    }
    flashNotice("sent " + res.content, 3000);
    setCustomCommand("");
    setShowCustomCommand(false);
    setBotMenuOpen(false);
  };

  const saveSidecar = () => {
    plugin.settings.sidecarUrl = sidecarDraft.trim() || DEFAULT_SETTINGS.sidecarUrl;
    plugin.settings.sidecarToken = tokenDraft.trim() || DEFAULT_SETTINGS.sidecarToken;
    plugin.save();
    setError(null);
    flashNotice("sidecar settings saved");
    plugin.health().then((h) => { setHealth(h); flashNotice("sidecar connected"); })
      .catch((e) => setError(e?.message || "sidecar offline"));
  };

  const testSidecar = () => {
    plugin.settings.sidecarUrl = sidecarDraft.trim() || DEFAULT_SETTINGS.sidecarUrl;
    plugin.settings.sidecarToken = tokenDraft.trim() || DEFAULT_SETTINGS.sidecarToken;
    plugin.save();
    plugin.health().then((h) => { setHealth(h); setError(null); flashNotice("sidecar connected"); })
      .catch((e) => setError(e?.message || "sidecar offline"));
  };

  const saveChannel = () => {
    plugin.settings.musicChannelId = channelDraft.trim();
    plugin.save();
    flashNotice("music channel saved", 3000);
  };

  const startCommand = 'start "" "%APPDATA%\\BetterDiscord\\plugins\\tools\\youtube-sidecar\\start-youtube-panel.cmd"';

  // ---------------------------------------------------------------- views
  const footerBar = h("div", { className: "yp-footer" },
    h("span", { className: "yp-vol-label" }, "VOL " + volume + "%"),
    h("input", {
      className: "yp-vol-range",
      type: "range",
      min: 0,
      max: 100,
      step: 1,
      value: volume,
      style: { backgroundSize: volume + "% 3px, 100% 3px" },
      onChange: (e) => changeVolume(Number(e.target.value)),
    }),
    h("button", {
      className: "yp-bot-chip",
      title: "Send " + botProfile.prefix + "play (right-click for bot menu)",
      onClick: async () => {
        if (!track) { flashNotice("nothing playing", 2500); return; }
        await sendBotCommand("play");
      },
      onContextMenu: (e) => {
        e.preventDefault(); e.stopPropagation();
        setMenuOpen(false); setShowCustomCommand(false); setBotNotice(null); setBotMenuOpen(true);
      },
    }, botProfile.prefix + "play")
  );

  const miniBar = h("div", {
    className: "yp-mini",
    title: "Back to player",
    onClick: () => setView("now"),
  },
    cover ? h("img", { src: cover, alt: "" }) : h("div", { className: "yp-mini-art" }),
    h("div", { className: "yp-mini-main" },
      h("div", { className: "yp-mini-title" }, track ? track.title : "nothing playing"),
      h("div", { className: "yp-mini-sub" }, track ? (track.artist || "YouTube") : "sidecar ready")),
    h("button", {
      className: "yp-btn",
      title: state?.isPlaying ? "Pause" : "Play",
      onClick: (e) => { e.stopPropagation(); togglePlay(); },
    }, icon(state?.isPlaying ? "pause" : "play", 15))
  );

  const nowNode = h("div", { className: "yp-body" },
    h("div", { className: "yp-now" },
      cover
        ? h("img", { className: "yp-cover", src: cover, alt: "", style: { width: artSize + "px", height: artSize + "px" } })
        : h("div", { className: "yp-cover yp-cover-empty", style: { width: artSize + "px", height: artSize + "px" } }, icon("youtube", 44)),
      h("div", { className: "yp-title", title: track?.title || "" }, track ? track.title : "nothing playing"),
      h("div", { className: "yp-artist" }, track ? (track.artist || "YouTube") : "search or paste a url"),
      h("div", { className: "yp-progress-row" },
        h("div", { className: "yp-progress", onClick: seek },
          h("div", { className: "yp-bar" },
            h("div", { className: "yp-fill", ref: progressFillRef, style: { transform: "scaleX(" + ratio + ")" } }))),
        h("div", { className: "yp-times" },
          h("span", { ref: elapsedRef }, fmtTime(position * 1000)),
          h("span", null, fmtTime(duration * 1000)))),
      h("div", { className: "yp-controls" },
        h("button", {
          className: "yp-btn" + (state?.shuffle ? " yp-active" : ""),
          title: "Shuffle",
          onClick: () => run(() => plugin.shuffle()),
        }, icon("shuffle", 17)),
        h("button", { className: "yp-btn", title: "Previous", onClick: () => run(() => plugin.previous()) }, icon("prev", 20)),
        h("button", {
          className: "yp-btn yp-main",
          title: state?.isPlaying ? "Pause" : "Play",
          onClick: togglePlay,
        }, icon(state?.isPlaying ? "pause" : "play", 22)),
        h("button", { className: "yp-btn", title: "Next", onClick: () => run(() => plugin.next()) }, icon("next", 20)),
        h("button", {
          className: "yp-btn" + (state?.repeat && state.repeat !== "off" ? " yp-active" : ""),
          title: state?.repeat === "one" ? "Repeat one" : "Repeat",
          onClick: () => run(() => plugin.repeat()),
        }, icon("repeat", 17)))
    ),
    notice ? h("div", { className: "yp-notice" }, notice) : null,
    error ? h("div", { className: "yp-error" }, error) : null
  );

  const row = (t, key, onPlay, onQueue, index, current) => h("div", {
    className: "yp-row" + (current ? " yp-current" : ""),
    key,
    onClick: onPlay,
    title: t.title,
  },
    t.thumbnail ? h("img", { src: t.thumbnail, alt: "" }) : h("div", { className: "yp-row-art" }),
    h("div", { className: "yp-row-main" },
      h("div", { className: "yp-row-title" }, t.title),
      h("div", { className: "yp-row-sub" }, (t.artist || "YouTube") + (t.duration ? " · " + fmtTime(t.duration * 1000) : ""))),
    onQueue ? h("button", {
      className: "yp-row-btn",
      title: "Add to queue",
      onClick: (e) => { e.stopPropagation(); onQueue(t); },
    }, icon("plus", 16)) : null,
    index != null ? h("button", {
      className: "yp-row-btn",
      title: "Remove",
      onClick: (e) => { e.stopPropagation(); run(() => plugin.removeQueue(index)); },
    }, icon("trash", 15)) : null
  );

  const searchNode = h("div", { className: "yp-body" },
    h("div", { className: "yp-search-row" },
      h("input", {
        className: "yp-input",
        placeholder: "Search YouTube",
        value: query,
        onChange: (e) => setQuery(e.target.value),
        onKeyDown: (e) => { if (e.key === "Enter") doSearch(); },
      }),
      h("button", { className: "yp-primary", disabled: searching, onClick: doSearch }, searching ? "..." : "Go")),
    h("div", { className: "yp-search-row" },
      h("input", {
        className: "yp-input",
        placeholder: "Paste YouTube / playlist URL",
        value: urlDraft,
        onChange: (e) => setUrlDraft(e.target.value),
        onKeyDown: (e) => { if (e.key === "Enter") playUrl(); },
      }),
      h("button", { className: "yp-textbtn", onClick: playUrl }, "Play URL"),
      h("button", { className: "yp-textbtn", onClick: queuePlaylist }, "Queue playlist")),
    h("div", { className: "yp-scroll" },
      results === null
        ? h("div", { className: "yp-empty" }, "Search YouTube or paste a URL above.")
        : results.length
          ? results.map((t) => row(t, t.id || t.url, () => playTrack(t), addQueue))
          : h("div", { className: "yp-empty" }, "No matches")),
    notice ? h("div", { className: "yp-notice" }, notice) : null,
    error ? h("div", { className: "yp-error" }, error) : null
  );

  const queueNode = h("div", { className: "yp-body" },
    h("div", { className: "yp-row2" },
      h("div", { className: "yp-label" }, "Queue · " + queue.items.length),
      h("button", { className: "yp-textbtn", onClick: clearQueue }, "Clear")),
    h("div", { className: "yp-scroll" },
      queue.items.length
        ? queue.items.map((t, i) => row(
            t,
            (t.id || "q") + i,
            () => jumpTo(i),
            null,
            i,
            i === queue.index
          ))
        : h("div", { className: "yp-empty" }, "Queue is empty.")),
    notice ? h("div", { className: "yp-notice" }, notice) : null,
    error ? h("div", { className: "yp-error" }, error) : null
  );

  const settingsNode = h("div", { className: "yp-body" },
    h("div", { className: "yp-settings" },
      h("div", { className: "yp-label" }, "YouTube sidecar"),
      h("div", { className: "yp-row2" },
        h("span", { className: "yp-hint " + ((health?.mpv || health?.mpvState === "standby" || health?.mpvAvailable) ? "yp-ok" : "yp-bad") },
          health
            ? (health.mpv
              ? "mpv running"
              : (health.mpvState === "standby" || health.mpvAvailable)
                ? "mpv standby (lazy)"
                : "mpv missing")
            : "checking..."),
        h("span", { className: "yp-hint" }, "yt-dlp: " + (health?.ytdlp || "?") )),
      h("div", { className: "yp-hint" },
        "Run tools/youtube-sidecar/start-youtube-panel.cmd. Requires Node, yt-dlp and mpv."),
      h("div", { className: "yp-hint" }, "winget install yt-dlp.yt-dlp  ·  winget install shinchiro.mpv"),
      h("button", {
        className: "yp-textbtn",
        onClick: async () => {
          const ok = await copyText(startCommand);
          flashNotice(ok ? "start command copied" : "could not copy", 3000);
        },
      }, "Copy start command"),
      h("div", { className: "yp-label" }, "Sidecar URL"),
      h("input", { className: "yp-input", value: sidecarDraft, onChange: (e) => setSidecarDraft(e.target.value) }),
      h("div", { className: "yp-label" }, "Token"),
      h("input", { className: "yp-input", value: tokenDraft, onChange: (e) => setTokenDraft(e.target.value) }),
      h("div", { className: "yp-row2" },
        h("button", { className: "yp-primary", onClick: saveSidecar }, "Save & connect"),
        h("button", { className: "yp-textbtn", onClick: testSidecar }, "Test")),
      health?.mpvError ? h("div", { className: "yp-hint yp-bad" }, health.mpvError) : null,

      h("div", { className: "yp-sep" }),
      h("div", { className: "yp-label" }, "Discord music bot"),
      h("select", {
        className: "yp-select",
        value: activeBotId,
        onChange: (e) => chooseBot(e.target.value),
      }, MUSIC_BOTS.map((b) => h("option", { key: b.id, value: b.id }, b.label))),
      h("div", { className: "yp-hint" }, botProfile.note),
      h("div", { className: "yp-label" }, "Command prefix"),
      h("input", {
        className: "yp-input",
        placeholder: (MUSIC_BOTS.find((b) => b.id === activeBotId) || MUSIC_BOTS[0]).prefix,
        value: plugin.settings.musicBotPrefix || "",
        onChange: (e) => changeBotPrefix(e.target.value),
      }),
      h("div", { className: "yp-hint yp-ok" }, "Sends: " + playPreview),
      h("button", {
        className: "yp-textbtn",
        onClick: () => setShowTemplates(!showTemplates),
      }, showTemplates ? "Hide command templates" : "Edit command templates"),
      showTemplates
        ? h("div", { className: "yp-template-list" },
            h("div", { className: "yp-hint" },
              "Tokens: {prefix}, {query}, {title}, {artist}, {album}, {url}, {uri}"),
            MUSIC_BOT_ACTIONS.map((action) => {
              const overridden = Object.prototype.hasOwnProperty.call(botOverrides, action.id);
              const value = overridden
                ? String(botOverrides[action.id] == null ? "" : botOverrides[action.id])
                : (botProfile.commands[action.id] || "");
              return h("div", { className: "yp-template-row", key: action.id },
                h("div", { className: "yp-label" }, action.label),
                h("input", {
                  className: "yp-input",
                  value,
                  placeholder: "empty to hide this action",
                  onChange: (e) => changeBotTemplate(action.id, e.target.value),
                }));
            }),
            h("button", { className: "yp-textbtn", onClick: resetBotTemplates }, "Reset to preset"))
        : null,

      h("div", { className: "yp-sep" }),
      h("div", { className: "yp-label" }, "Discord channel"),
      h("input", {
        className: "yp-input",
        placeholder: "right-click the channel > Copy Channel ID",
        value: channelDraft,
        onChange: (e) => setChannelDraft(e.target.value),
      }),
      h("div", { className: "yp-row2" },
        h("button", {
          className: "yp-textbtn",
          onClick: () => { const id = plugin.currentChannelId(); if (id) setChannelDraft(id); },
        }, "Use current channel"),
        h("button", { className: "yp-textbtn", onClick: saveChannel }, "Save")),
      h("div", { className: "yp-hint" },
        "Commands are sent as you. The bot must be in this channel and accept prefix commands. Slash-only bots cannot be controlled this way."),
      notice ? h("div", { className: "yp-notice" }, notice) : null,
      error ? h("div", { className: "yp-error" }, error) : null
    )
  );

  const botMenuNode = botMenuOpen
    ? [
        h("div", {
          key: "backdrop",
          className: "yp-botmenu-backdrop",
          onClick: () => { setBotMenuOpen(false); setShowCustomCommand(false); },
        }),
        h("div", { key: "menu", className: "yp-botmenu" },
          h("div", { className: "yp-botmenu-head" },
            h("div", null,
              h("div", { className: "yp-botmenu-title" }, botProfile.label),
              h("div", { className: "yp-botmenu-sub" }, botProfile.prefix + " commands · sent as you")),
            h("button", {
              className: "yp-btn", title: "Close",
              onClick: () => { setBotMenuOpen(false); setShowCustomCommand(false); },
            }, icon("close", 16))),
          botNotice
            ? h("div", { className: "yp-botmenu-notice " + (botNotice.ok ? "yp-ok" : "yp-bad") }, botNotice.text)
            : null,
          botActions.map((action) => h("button", {
            key: action.id,
            className: "yp-botmenu-item",
            onClick: () => sendBotCommand(action.id),
          },
            h("span", null, action.label),
            h("span", { className: "yp-botmenu-cmd" },
              plugin.formatMusicCommand(action.id, track) || action.template))),
          showCustomCommand
            ? h("div", { className: "yp-botmenu-custom" },
                h("input", {
                  className: "yp-input",
                  placeholder: botProfile.prefix + "volume 20",
                  value: customCommand,
                  onChange: (e) => setCustomCommand(e.target.value),
                  onKeyDown: (e) => { if (e.key === "Enter") sendBotRaw(); },
                }),
                h("div", { className: "yp-botmenu-custom-row" },
                  h("button", { className: "yp-primary", onClick: sendBotRaw }, "Send"),
                  h("button", {
                    className: "yp-textbtn",
                    onClick: () => { setShowCustomCommand(false); setCustomCommand(""); },
                  }, "Cancel")))
            : h("button", {
                className: "yp-botmenu-item",
                onClick: () => setShowCustomCommand(true),
              },
                h("span", null, "Custom command..."),
                icon("send", 16)))
      ]
    : null;

  const topOff = Math.max(36, Number(plugin.settings.topOffset) || 36);
  const statusLabel = error
    ? "offline"
    : health?.mpv
      ? (state?.isPlaying ? "playing" : "mpv")
      : (health?.mpvState === "standby" || health?.mpvAvailable)
        ? "standby"
        : "checking";
  const dotClass = error
    ? "yp-warn"
    : (state?.isPlaying ? "yp-live" : ((health?.mpv || health?.mpvState === "standby" || health?.mpvAvailable) ? "yp-standby" : ""));

  return h("div", {
    id: "youtubepanel-panel",
    className: (plugin.settings.visible ? "" : "yp-hidden"),
    style: {
      width: (Number(plugin.settings.width) || 390) + "px",
      ...(plugin.settings.fullHeight
        ? { bottom: "12px" }
        : { height: (Number(plugin.settings.height) || 460) + "px" }),
      top: topOff + "px",
    },
  },
    h("div", { className: "yp-edge", onMouseDown: (e) => { e.preventDefault(); e.stopPropagation(); } }),
    h("div", { className: "yp-resize", onMouseDown: (e) => startResize(e, plugin) }),
    h("div", { className: "yp-nav" },
      h("div", { className: "yp-navtabs" },
        h("button", { className: "yp-navtab" + (view === "now" ? " yp-on" : ""), onClick: () => setView("now") }, "now"),
        h("button", { className: "yp-navtab" + (view === "search" ? " yp-on" : ""), onClick: () => setView("search") }, "find"),
        h("button", { className: "yp-navtab" + (view === "queue" ? " yp-on" : ""), onClick: () => setView("queue") }, "q")),
      h("div", { className: "yp-nav-right" },
        h("button", {
          className: "yp-status-pill",
          title: "Sidecar status / settings",
          onClick: () => setView(view === "settings" ? "now" : "settings"),
        },
          h("span", { className: "yp-dot " + dotClass }),
          h("span", null, statusLabel)),
        h("button", {
          className: "yp-btn" + (menuOpen ? " yp-active" : ""),
          title: "More",
          onClick: () => setMenuOpen(!menuOpen),
        }, icon("dotsVertical", 16)))),
    menuOpen
      ? h("div", { className: "yp-menu" },
          h("button", { className: "yp-menu-item", onClick: () => { setMenuOpen(false); setView("settings"); } },
            h("span", null, "Panel settings"), icon("dotsVertical", 14)),
          h("button", {
            className: "yp-menu-item",
            onClick: () => {
              setMenuOpen(false);
              if (!plugin.switchToSpotify()) flashNotice("SpotifyPanel not loaded", 2500);
            },
          }, h("span", null, "Switch to Spotify"), icon("external", 14)),
          h("div", { className: "yp-menu-sep" }),
          h("button", { className: "yp-menu-item", onClick: () => { setMenuOpen(false); run(() => plugin.stop()); } },
            h("span", null, "Stop playback"), icon("close", 14)),
          h("button", { className: "yp-menu-item", onClick: () => { setMenuOpen(false); clearQueue(); } },
            h("span", null, "Clear queue"), icon("trash", 14)))
      : null,
    view === "search"
      ? searchNode
      : view === "queue"
        ? queueNode
        : view === "settings"
          ? settingsNode
          : nowNode,
    view === "now" ? footerBar : miniBar,
    botMenuNode
  );
}

function startResize(e, plugin) {
  e.preventDefault();
  plugin.settings.fullHeight = false;
  const startY = e.clientY;
  const startH = Number(plugin.settings.height) || 330;
  const move = (ev) => {
    plugin.settings.height = Math.max(180, Math.min(560, startH + (ev.clientY - startY)));
    plugin._bump?.();
  };
  const up = () => {
    window.removeEventListener("mousemove", move);
    window.removeEventListener("mouseup", up);
    plugin.save();
  };
  window.addEventListener("mousemove", move);
  window.addEventListener("mouseup", up);
}

module.exports = YouTubePanel;
