'use strict';

// These are relative paths
const RELEASE_DIR = '%__RELEASE_UUID__%'; // set by build_www.sh
const PACKS_DIR = RELEASE_DIR + '/packs';

// Wrap the constructor of Worker so that every worker thread
// created by the module can use 'luantiLog' messages to dump
// output to the console.
//
// This is fine because emscripten's own 'message' listener
// ignores messages that don't have 'cmd'.
const NativeWorker = Worker;
globalThis.Worker = class extends NativeWorker {
    constructor(...args) {
        super(...args);
        this.addEventListener('message', (event) => {
            const msg = event.data;
            if (msg && msg.luantiLog !== undefined) {
                consolePrint(msg.luantiLog, false);
            }
        });
    }
};

const rtCSS = `
body {
  font-family: arial;
  margin: 0;
  padding: none;
  background-color: black;
  /* Make sure scrollbar never appears */
  overflow: hidden;
}

.emscripten {
  color: #aaaaaa;
  padding-right: 0;
  margin-left: auto;
  margin-right: auto;
  display: block;
}

div.emscripten {
  text-align: center;
  width: 100%;
}

/* the canvas *must not* have any border or padding, or mouse coords will be wrong */
canvas.emscripten {
  border: 0px none;
  background-color: black;
}

/* Always painted over the canvas, top right corner. */
#settings_panel {
  position: fixed;
  top: 8px;
  right: 8px;
  z-index: 20;
  font-size: 13px;
  text-align: left;
}

/* The console toggle and the gear, side by side */
#settings_bar {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
}

#settings_button, #console_button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 24px;
  padding: 0;
  border: 0;
  /* Suppress the native button chrome, which draws its own light border */
  appearance: none;
  -webkit-appearance: none;
  background-color: transparent;
  border-radius: 4px;
  /* The icons are drawn in currentColor */
  color: #313639;
  cursor: pointer;
}

/* Open, the console docks under the buttons, and it is black. So is the
   terminal of a server-only run. Flip them so they stay visible against
   either. */
#settings_button.over_console, #console_button.over_console {
  color: white;
}

/* The note under the gear for new players (see coachMarkShow()). Styled like
   the settings menu, with a shadow so it stands off the sky behind it. */
#coach_mark {
  position: relative;
  margin-top: 16px;
  margin-left: auto;
  width: 440px;
  max-width: calc(100vw - 16px);
  box-sizing: border-box;
  padding: 20px 24px;
  border: 1px solid #888888;
  background-color: white;
  color: black;
  font-size: 26px;
  line-height: 1.35;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
  animation: coach_mark_in 0.3s ease-out;
}

/* The arrow, pointing up at the gear: a square turned on its corner, with
   the bubble's own border on its two upper sides. Its center lines up with
   the gear's (28px wide, flush with the right edge). */
#coach_mark::before {
  content: '';
  position: absolute;
  top: -9px;
  right: 5px;
  width: 16px;
  height: 16px;
  background-color: white;
  border-top: 1px solid #888888;
  border-left: 1px solid #888888;
  transform: rotate(45deg);
}

/* Like the menu's own buttons: white on black */
#coach_mark_ok {
  display: block;
  margin-top: 16px;
  margin-left: auto;
  padding: 8px 28px;
  border: 1px solid #aaaaaa;
  background-color: black;
  color: white;
  font-size: 24px;
  font-weight: bold;
  cursor: pointer;
}

#coach_mark_ok:hover {
  background-color: #333333;
}

@keyframes coach_mark_in {
  from { opacity: 0; transform: translateY(-6px); }
  to { opacity: 1; transform: none; }
}

@media (prefers-reduced-motion: reduce) {
  #coach_mark { animation: none; }
}

/* The console is showing: the button looks held down */
#console_button[aria-pressed="true"] {
  background-color: rgba(255, 255, 255, 0.25);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.6);
}

#settings_menu {
  margin-top: 4px;
  margin-left: auto;
  /* Wide enough for the icon row, and a typical host and port on one line */
  width: 288px;
  box-sizing: border-box;
  padding: 8px;
  border: 1px solid #888888;
  background-color: white;
  color: black;
}

/* The tabs along the top of the menu, which pick what the menu shows */
#settings_tabs {
  display: flex;
  gap: 6px;
  padding-bottom: 8px;
  border-bottom: 1px solid #cccccc;
}

.settings_icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 34px;
  padding: 0;
  border: 1px solid #aaaaaa;
  border-radius: 4px;
  appearance: none;
  -webkit-appearance: none;
  background-color: #f2f2f2;
  /* The icons are drawn in currentColor */
  color: #313639;
  cursor: pointer;
}

.settings_icon:hover:not(:disabled) {
  background-color: #e0e0e0;
}

/* The tab showing, and the wifi button once the game is open */
.settings_icon[aria-selected="true"], .settings_icon[aria-pressed="true"] {
  border-color: #1f5fa8;
  background-color: #2b78d0;
  color: white;
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.35);
}

.settings_icon[aria-selected="true"]:hover:not(:disabled),
.settings_icon[aria-pressed="true"]:hover:not(:disabled) {
  background-color: #2469b8;
}

/* Already open: there is nothing more for it to do */
.settings_icon[aria-pressed="true"] {
  cursor: default;
}

.settings_icon:disabled {
  opacity: 0.4;
  cursor: default;
}

/* Kept apart from the others at the far end, so it is not hit by mistake */
#settings_tab_exit {
  margin-left: auto;
}

#settings_tab_exit[aria-selected="true"] {
  border-color: #a12a2a;
  background-color: #c23434;
}

#settings_tab_exit[aria-selected="true"]:hover:not(:disabled) {
  background-color: #a82c2c;
}

.settings_page {
  text-align: center;
}

/* What each tab shows, at the top of its page */
.settings_page_header {
  margin-top: 10px;
  margin-bottom: 6px;
  font-size: 15px;
  font-weight: bold;
}

#settings_open {
  width: 52px;
  height: 44px;
  margin: 8px auto 0;
}

#settings_reset_ask, #settings_reset_again {
  margin-top: 10px;
}

/* Where a world's .zip is dropped. A click picks one instead. */
#settings_upload_drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding: 16px 8px;
  border: 2px dashed #999999;
  border-radius: 6px;
  background-color: #fafafa;
  color: #555555;
  cursor: pointer;
}

#settings_upload_drop:hover, #settings_upload_drop.over {
  border-color: #2b78d0;
  background-color: #e8f1fb;
  color: #1f5fa8;
}

#settings_upload_drop.disabled {
  opacity: 0.5;
  border-color: #999999;
  background-color: #fafafa;
  color: #555555;
  cursor: default;
}

#settings_upload_status {
  margin-top: 8px;
  overflow-wrap: anywhere;
}

#settings_upload_status.error {
  color: #a12a2a;
}

#settings_upload_status.done {
  color: #1d7a33;
  font-weight: bold;
}

#settings_about_links {
  margin-top: 6px;
}

#settings_about_links a {
  color: #1f5fa8;
}

#settings_upload_restart {
  margin-top: 8px;
}

#settings_upload_restart button {
  margin-top: 6px;
  padding: 4px 12px;
  cursor: pointer;
}

.settings_small_warning {
  margin-top: 4px;
  font-size: 11px;
  color: #a12a2a;
}

#settings_upload_ask, #settings_upload_again {
  margin-top: 10px;
  overflow-wrap: anywhere;
}

/* What the browser says the site uses, over the table */
#settings_disk_estimate {
  margin-top: 6px;
  color: #555555;
}

#settings_disk_table {
  width: 100%;
  font: inherit;
  margin-top: 8px;
  border-collapse: collapse;
  text-align: left;
}

#settings_disk_table td {
  padding: 2px 0;
  vertical-align: top;
  /* A long game or world name wraps rather than widening the menu */
  overflow-wrap: anywhere;
}

#settings_disk_table td.size {
  padding-left: 8px;
  text-align: right;
  white-space: nowrap;
}

#settings_disk_table tr.heading td {
  padding-top: 6px;
  font-weight: bold;
}

#settings_disk_table tr.item td:first-child {
  padding-left: 10px;
}

#settings_disk_table tr.total td {
  padding-top: 4px;
  border-top: 1px solid #cccccc;
  font-weight: bold;
}

#settings_disk_table .pending {
  color: #777777;
}

/* DELETE ALL DATA */
#settings_reset_button {
  display: block;
  width: 100%;
  margin-top: 12px;
  padding: 8px 0;
  border: 1px solid #7f1c1c;
  border-radius: 4px;
  appearance: none;
  -webkit-appearance: none;
  background-color: #c23434;
  color: white;
  font-weight: bold;
  letter-spacing: 0.5px;
  cursor: pointer;
}

#settings_reset_button:hover:not(:disabled) {
  background-color: #a82c2c;
}

#settings_reset_button:disabled {
  opacity: 0.4;
  cursor: default;
}

.settings_warning {
  color: #a12a2a;
  font-weight: bold;
}

.settings_confirm_buttons {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 8px;
}

.settings_confirm_buttons button {
  min-width: 62px;
  padding: 4px 8px;
  cursor: pointer;
}

/* Opening... / Failed, while the game is being opened to the internet */
#settings_open_status {
  margin-top: 10px;
  text-align: center;
  color: #555555;
}

.settings_section_label {
  margin-top: 10px;
  font-weight: bold;
  text-align: center;
}

/* The worlds that the download button offers, one button each */
#settings_worlds {
  margin-top: 6px;
  /* A long list scrolls rather than running off the bottom of the page */
  max-height: 40vh;
  overflow-y: auto;
}

#settings_worlds button {
  display: block;
  width: 100%;
  margin-top: 4px;
  padding: 4px 6px;
  text-align: left;
  /* A long world name wraps rather than widening the menu */
  overflow-wrap: anywhere;
  cursor: pointer;
}

#settings_worlds button:disabled {
  cursor: default;
}

/* Screenshots, one row each: the name, then view, download and delete */
#settings_screenshots {
  margin-top: 4px;
  /* A long list scrolls rather than running off the bottom of the page */
  max-height: 30vh;
  overflow-y: auto;
  text-align: left;
}

.settings_shot {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 0;
  border-bottom: 1px solid #eeeeee;
}

.settings_shot_name {
  flex: 1;
  min-width: 0;
  font-size: 11px;
  overflow-wrap: anywhere;
}

.settings_shot_btn {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 24px;
  padding: 0;
  border: 1px solid #aaaaaa;
  border-radius: 3px;
  appearance: none;
  -webkit-appearance: none;
  background-color: #f2f2f2;
  color: #313639;
  cursor: pointer;
}

.settings_shot_btn:hover:not(:disabled) {
  background-color: #e0e0e0;
}

.settings_shot_btn.danger:hover:not(:disabled) {
  border-color: #a12a2a;
  background-color: #c23434;
  color: white;
}

.settings_shot_btn:disabled {
  opacity: 0.4;
  cursor: default;
}

/* "Delete? Yes No", in place of the buttons */
.settings_shot_confirm {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: bold;
  color: #a12a2a;
}

.settings_shot_confirm button {
  padding: 1px 6px;
  font-size: 12px;
  cursor: pointer;
}

/* A screenshot being looked at, over everything. A click anywhere closes it. */
#settings_shot_viewer {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background-color: rgba(0, 0, 0, 0.85);
  color: #e8e8e8;
  font-family: arial, sans-serif;
  cursor: zoom-out;
}

#settings_shot_viewer img {
  max-width: 95vw;
  max-height: 85vh;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.6);
}

.settings_worlds_note {
  padding: 4px 0;
  text-align: center;
  color: #555555;
}

#settings_open_info {
  margin-top: 10px;
  text-align: center;
}

#settings_open_label, #settings_open_tips_label {
  font-weight: bold;
}

#settings_open_tips_label {
  margin-top: 10px;
}

#settings_open_hint {
  margin-top: 4px;
}

/* Address and port, with the copy button to their right */
#settings_open_address {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 6px;
}

/* Two columns, labels and values, so the values line up */
#settings_open_where {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  column-gap: 6px;
  row-gap: 2px;
  min-width: 0;
  text-align: left;
  color: black;
  /* A single click takes the whole of it */
  user-select: all;
  -webkit-user-select: all;
  cursor: text;
}

/* The host and port themselves, which are what matter */
.settings_open_value {
  font-family: 'Lucida Console', Monaco, monospace;
  /* A long hostname wraps rather than clips */
  word-break: break-all;
}

#settings_open_copy {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  padding: 3px;
  font-size: 11px;
  line-height: 18px;
  cursor: pointer;
}

/* How to set up "Host Server", in Luanti's main menu, for it */
#settings_open_tips {
  /* As wide as its longest line, and centered, with the lines lined up on
     the left */
  display: table;
  margin: 4px auto 0;
  padding-left: 18px;
  font-size: 13px;
  color: #444444;
  text-align: left;
}

#settings_unblock {
  display: block;
  width: 100%;
  margin-top: 10px;
  padding: 6px 0;
  cursor: pointer;
}

#settings_unblock:disabled {
  cursor: default;
}

/* When shown, the console docks to the right of the canvas.
   Its width is set by dragging #console_splitter. */
#console_dock {
  position: fixed;
  top: 0;
  right: 0;
  height: 100%;
  z-index: 10;
  background-color: black;
}

#console_splitter {
  position: absolute;
  top: 0;
  left: 0;
  width: 6px;
  height: 100%;
  background-color: #555555;
  cursor: col-resize;
  touch-action: none;
}

#console_splitter:hover {
  background-color: #888888;
}

#console_output {
  position: absolute;
  top: 0;
  left: 6px;
  right: 0;
  width: auto;
  height: 100%;
  box-sizing: border-box;
  border: 0px none;
  resize: none;
}

/* The terminal covers the canvas from page load until the game draws its first
   frame, and for the whole of a server-only run, which never draws one. Below
   the console dock and the settings panel. Sized by fitTerminal(). */
#terminal_container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 5;
  box-sizing: border-box;
  padding: 4px;
  background-color: black;
}

.console {
  width: 100%;
  margin: 0 auto;
  margin-top: 0px;
  border-left: 0px;
  border-right: 0px;
  padding-left: 0px;
  padding-right: 0px;
  display: block;
  background-color: black;
  color: white;
  font-family: 'Lucida Console', Monaco, monospace;
  outline: none;
}
`;

const rtHTML = `
  <div id="header">

  <div class="emscripten">
    <div id="progressbar_div" style="display: none">
      <progress id="progressbar" value="0" max="100">0%</progress>
    </div>
  </div>

  </div>

  <div class="emscripten" id="canvas_container">
  </div>

  <div id="terminal_container">
  </div>

  <div id="console_dock" style="display: none">
    <div id="console_splitter" title="Drag to resize the console"></div>
    <textarea id="console_output" class="console" readonly></textarea>
  </div>

  <div id="settings_panel">
    <div id="settings_bar">
      <button id="console_button" onclick="consoleToggle()" title="Show console" aria-label="Console" aria-pressed="false" style="display: none">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2"/>
          <polyline points="6 9 10 12 6 15"/>
          <line x1="12" y1="15" x2="17" y2="15"/>
        </svg>
      </button>
      <button id="settings_button" title="Settings" aria-label="Settings" aria-expanded="false" aria-haspopup="true" onclick="settingsToggle()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" d="M22.86 10.28A11.0 11.0 0 0 1 22.86 13.72L19.29 13.75A7.5 7.5 0 0 1 18.39 15.92L20.90 18.47A11.0 11.0 0 0 1 18.47 20.90L15.92 18.39A7.5 7.5 0 0 1 13.75 19.29L13.72 22.86A11.0 11.0 0 0 1 10.28 22.86L10.25 19.29A7.5 7.5 0 0 1 8.08 18.39L5.53 20.90A11.0 11.0 0 0 1 3.10 18.47L5.61 15.92A7.5 7.5 0 0 1 4.71 13.75L1.14 13.72A11.0 11.0 0 0 1 1.14 10.28L4.71 10.25A7.5 7.5 0 0 1 5.61 8.08L3.10 5.53A11.0 11.0 0 0 1 5.53 3.10L8.08 5.61A7.5 7.5 0 0 1 10.25 4.71L10.28 1.14A11.0 11.0 0 0 1 13.72 1.14L13.75 4.71A7.5 7.5 0 0 1 15.92 5.61L18.47 3.10A11.0 11.0 0 0 1 20.90 5.53L18.39 8.08A7.5 7.5 0 0 1 19.29 10.25L22.86 10.28ZM15.40 12.00A3.4 3.4 0 0 0 8.60 12.00A3.4 3.4 0 0 0 15.40 12.00Z"/>
      </svg>
      </button>
    </div>
    <div id="coach_mark" role="note" aria-label="Where the settings are" style="display: none">
      <div id="coach_mark_text">New here? The <strong>settings</strong> menu lives up here.</div>
      <button id="coach_mark_ok" onclick="coachMarkDismiss()">Got it</button>
    </div>
    <div id="settings_menu" style="display: none">
      <div id="settings_tabs" role="tablist">
        <button id="settings_tab_open" class="settings_icon" role="tab" aria-selected="false" onclick="settingsSelectTab('open')" title="Multiplayer" aria-label="Multiplayer">
          <svg width="24" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="8" r="3"/>
            <path d="M6.5 20v-1a5.5 5.5 0 0 1 11 0v1"/>
            <circle cx="4.5" cy="10" r="2"/>
            <path d="M1 19v-.5a3.5 3.5 0 0 1 4.5-3.4"/>
            <circle cx="19.5" cy="10" r="2"/>
            <path d="M23 19v-.5a3.5 3.5 0 0 0-4.5-3.4"/>
          </svg>
        </button>
        <button id="settings_tab_download" class="settings_icon" role="tab" aria-selected="false" onclick="settingsSelectTab('download')" disabled title="Download a world" aria-label="Download a world">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3v12"/>
            <polyline points="7 10 12 15 17 10"/>
            <path d="M4 17v3h16v-3"/>
          </svg>
        </button>
        <button id="settings_tab_upload" class="settings_icon" role="tab" aria-selected="false" onclick="settingsSelectTab('upload')" disabled title="Upload a world" aria-label="Upload a world">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 15V3"/>
            <polyline points="7 8 12 3 17 8"/>
            <path d="M4 17v3h16v-3"/>
          </svg>
        </button>
        <button id="settings_tab_disk" class="settings_icon" role="tab" aria-selected="false" onclick="settingsSelectTab('disk')" title="Disk usage" aria-label="Disk usage">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="2" y="13" width="20" height="8" rx="2"/>
            <path d="M2 15 5.5 5.2A2 2 0 0 1 7.4 4h9.2a2 2 0 0 1 1.9 1.2L22 15"/>
            <line x1="6" y1="17" x2="6.01" y2="17"/>
            <line x1="10" y1="17" x2="10.01" y2="17"/>
          </svg>
        </button>
        <button id="settings_tab_about" class="settings_icon" role="tab" aria-selected="false" onclick="settingsSelectTab('about')" title="About" aria-label="About">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="16" x2="12" y2="11"/>
            <line x1="12" y1="7.5" x2="12.01" y2="7.5"/>
          </svg>
        </button>
        <button id="settings_tab_exit" class="settings_icon" role="tab" aria-selected="false" onclick="settingsSelectTab('exit')" title="Quit Luanti" aria-label="Quit Luanti">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 2v10"/>
            <path d="M18.36 6.64a9 9 0 1 1-12.73 0"/>
          </svg>
        </button>
      </div>
      <div id="settings_page_open" class="settings_page" role="tabpanel" style="display: none">
        <div class="settings_page_header">Multiplayer</div>
        <div class="settings_section_label">Allow Others to Join Your World</div>
        <button id="settings_open" class="settings_icon" onclick="openToInternet()" title="Open to Internet" aria-label="Open to Internet" aria-pressed="false">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2 8.8a15 15 0 0 1 20 0"/>
            <path d="M5 12.6a10 10 0 0 1 14 0"/>
            <path d="M8.5 16.3a5 5 0 0 1 7 0"/>
            <line x1="12" y1="20" x2="12.01" y2="20"/>
          </svg>
        </button>
        <div id="settings_open_status" style="display: none"></div>
        <div id="settings_open_info" style="display: none">
          <div id="settings_open_label">Open to Internet!</div>
          <div id="settings_open_hint">Your friends can join your game using:</div>
          <div id="settings_open_address">
            <span id="settings_open_where" onclick="selectOpenWhere()"></span>
            <button id="settings_open_copy" onclick="copyOpenWhere()" title="Copy" aria-label="Copy"></button>
          </div>
          <div id="settings_open_tips_label">In Luanti</div>
          <ul id="settings_open_tips">
            <li>Install a game</li>
            <li>Create a world</li>
            <li>Enable "Host Server"</li>
            <li>Un-check "Announce Server"</li>
            <li>"Name" is your username</li>
            <li>"Password" is your password</li>
            <li>"Server Port" should be 30000</li>
          </ul>
          <button id="settings_unblock" onclick="clearBlocked()" disabled title="Let blocked players ask to join again">Clear blocked IPs</button>
        </div>
      </div>
      <div id="settings_page_download" class="settings_page" role="tabpanel" style="display: none">
        <div class="settings_page_header">Download</div>
        <div class="settings_section_label">Download world as .zip file</div>
        <div id="settings_worlds"></div>
        <div class="settings_section_label">Screenshots</div>
        <div id="settings_screenshots"></div>
      </div>
      <div id="settings_page_about" class="settings_page" role="tabpanel" style="display: none">
        <div class="settings_page_header">About</div>
        <div>Emscripten port by paradust</div>
        <div id="settings_about_links">
          <a href="https://github.com/paradust7/luanti-wasm" target="_blank" rel="noopener noreferrer">Source</a>
          |
          <a href="https://discord.gg/sPdgUPcm4p" target="_blank" rel="noopener noreferrer">Discord</a>
        </div>
      </div>
      <div id="settings_page_exit" class="settings_page" role="tabpanel" style="display: none">
        <div class="settings_page_header">Quit Luanti</div>
        <div>Are you sure you want to quit Luanti?</div>
        <div class="settings_confirm_buttons">
          <button onclick="exitLuanti()">YES</button>
          <button onclick="settingsConfirmCancel()">NO</button>
        </div>
      </div>
      <div id="settings_page_upload" class="settings_page" role="tabpanel" style="display: none">
        <div class="settings_page_header">Upload</div>
        <div class="settings_section_label">Upload world from .zip</div>
        <div id="settings_upload_drop" role="button" tabindex="0" aria-label="Choose a .zip file to upload">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 15V3"/>
            <polyline points="7 8 12 3 17 8"/>
            <path d="M4 17v3h16v-3"/>
          </svg>
          <div>Drop a .zip file here,<br>or click to choose one</div>
        </div>
        <input id="settings_upload_input" type="file" accept=".zip,application/zip" style="display: none">
        <div id="settings_upload_status" style="display: none"></div>
        <div id="settings_upload_restart" style="display: none">
          <div>Luanti needs to be restarted</div>
          <button onclick="restartLuanti()">Restart now</button>
        </div>
        <div id="settings_upload_ask" style="display: none">
          <div id="settings_upload_ask_text" class="settings_warning"></div>
          <div class="settings_small_warning">WARNING: Replacing a world that is open in Luanti will cause corruption</div>
          <div class="settings_confirm_buttons">
            <button id="settings_upload_ask_yes" onclick="uploadWorldAnswer(true)">YES</button>
            <button id="settings_upload_ask_no" onclick="uploadWorldAnswer(false)">NO</button>
          </div>
        </div>
        <div id="settings_upload_again" style="display: none">
          <div class="settings_warning">Are you sure? This cannot be undone.</div>
          <div class="settings_confirm_buttons">
            <button onclick="uploadWorldAnswer(true)">YES</button>
            <button onclick="uploadWorldAnswer(false)">NO</button>
          </div>
        </div>
      </div>
      <div id="settings_page_disk" class="settings_page" role="tabpanel" style="display: none">
        <div class="settings_page_header">Disk Usage</div>
        <div id="settings_disk_estimate"></div>
        <table id="settings_disk_table"></table>
        <button id="settings_reset_button" onclick="factoryResetStart()" disabled>DELETE ALL DATA</button>
        <div id="settings_reset_ask" style="display: none">
          <div class="settings_warning">WARNING! This will reset all data in the browser, delete all worlds, and uninstall all games. Are you sure you want to do this?</div>
          <div class="settings_confirm_buttons">
            <button id="settings_reset_yes" onclick="factoryResetAsk()">YES</button>
            <button onclick="factoryResetCancel()">NO</button>
          </div>
        </div>
        <div id="settings_reset_again" style="display: none">
          <div class="settings_warning">This cannot be undone. Are you absolutely sure?</div>
          <div class="settings_confirm_buttons">
            <button onclick="factoryReset()">YES</button>
            <button onclick="factoryResetCancel()">NO</button>
          </div>
        </div>
      </div>
    </div>
  </div>
`;

// The canvas needs to be created before the wasm module is loaded.
// It is not attached to the document until activateBody()
const mtCanvas = document.createElement('canvas');
mtCanvas.className = "emscripten";
mtCanvas.id = "canvas";
mtCanvas.oncontextmenu = (event) => {
  event.preventDefault();
};
mtCanvas.tabIndex = "-1";
mtCanvas.width = 1024;
mtCanvas.height = 600;

var canvasContainer;
var terminalContainer;
var consoleDock;
var consoleOutput;
var progressBar;
var progressBarDiv;
var settingsPanel;
var settingsButton;
var settingsMenu;
var consoleButton;
var settingsTabButtons;
var settingsPages;
var settingsOpen;
var settingsOpenInfo;
var settingsOpenWhereEl;
var settingsOpenCopy;
var settingsUnblock;
var settingsWorlds;
var settingsOpenStatus;

function activateBody() {
    const extraCSS = document.createElement("style");
    extraCSS.innerText = rtCSS;
    document.head.appendChild(extraCSS);

    // Replace the entire body
    document.body.style = '';
    document.body.className = '';
    document.body.innerHTML = '';

    const mtContainer = document.createElement('div');
    mtContainer.innerHTML = rtHTML;
    document.body.appendChild(mtContainer);

    canvasContainer = document.getElementById('canvas_container');
    canvasContainer.appendChild(mtCanvas);
    // Shown from the start, over the canvas. See irrlicht_first_frame().
    terminalContainer = document.getElementById('terminal_container');

    setupResizeHandlers();
    setupEscapeHandlers();
    setupClipboardHandlers();

    consoleDock = document.getElementById('console_dock');
    consoleOutput = document.getElementById('console_output');
    setupConsoleSplitter();
    // Triggers the first and all future updates
    consoleUpdate();

    settingsPanel = document.getElementById('settings_panel');
    settingsButton = document.getElementById('settings_button');
    settingsMenu = document.getElementById('settings_menu');
    consoleButton = document.getElementById('console_button');
    settingsTabButtons = {};
    settingsPages = {};
    for (const tab of SETTINGS_TABS) {
        settingsTabButtons[tab] = document.getElementById(`settings_tab_${tab}`);
        settingsPages[tab] = document.getElementById(`settings_page_${tab}`);
    }
    settingsOpen = document.getElementById('settings_open');
    settingsOpenInfo = document.getElementById('settings_open_info');
    settingsOpenWhereEl = document.getElementById('settings_open_where');
    settingsOpenCopy = document.getElementById('settings_open_copy');
    settingsUnblock = document.getElementById('settings_unblock');
    settingsWorlds = document.getElementById('settings_worlds');
    settingsOpenStatus = document.getElementById('settings_open_status');
    setupSettingsMenu();

    progressBar = document.getElementById('progressbar');
    progressBarDiv = document.getElementById('progressbar_div');
    updateProgressBar(0, 0);
}

var PB_bytes_downloaded = 0;
var PB_bytes_needed = 0;
function updateProgressBar(doneBytes, neededBytes) {
    PB_bytes_downloaded += doneBytes;
    PB_bytes_needed += neededBytes;
    if (progressBar) {
        const display = (PB_bytes_downloaded == PB_bytes_needed) ? "none" : "block";
        if (progressBarDiv.style.display != display) {
            progressBarDiv.style.display = display;
            // The header just changed height, and the terminal sits below it.
            fitTerminal();
        }
        const pct = PB_bytes_needed ? Math.round(100 * PB_bytes_downloaded / PB_bytes_needed) : 0;
        progressBar.value = `${pct}`;
        progressBar.innerText = `${pct}%`;
    }
}

// Singleton
var mtLauncher = null;

// Set once main() has returned. The module's runtime is shut down after that,
// so nothing calls into it any more. See emloop_exited().
var mtExited = false;

class LaunchScheduler {
    constructor() {
        this.conditions = new Map();
        window.requestAnimationFrame(this.invokeCallbacks.bind(this));
    }

    isSet(name) {
        return this.conditions.get(name)[0];
    }

    addCondition(name, startCallback = null, deps = []) {
        this.conditions.set(name, [false, new Set(), startCallback]);
        for (const depname of deps) {
            this.addDep(name, depname);
        }
    }

    addDep(name, depname) {
        if (!this.isSet(depname)) {
            this.conditions.get(name)[1].add(depname);
        }
    }

    setCondition(name) {
        if (this.isSet(name)) {
            throw new Error('Scheduler condition set twice');
        }
        this.conditions.get(name)[0] = true;
        this.conditions.forEach(v => {
            v[1].delete(name);
        });
        window.requestAnimationFrame(this.invokeCallbacks.bind(this));
    }

    // Forget a condition that is never going to be satisfied. Anything waiting
    // on it stops waiting, and it can be added again to try once more.
    removeCondition(name) {
        this.conditions.delete(name);
        this.conditions.forEach(v => {
            v[1].delete(name);
        });
        window.requestAnimationFrame(this.invokeCallbacks.bind(this));
    }

    invokeCallbacks() {
        const callbacks = [];
        this.conditions.forEach(v => {
            if (!v[0] && v[1].size == 0 && v[2] !== null) {
                callbacks.push(v[2]);
                v[2] = null;
            }
        });
        callbacks.forEach(cb => cb());
    }
}
const mtScheduler = new LaunchScheduler();

function loadWasm() {
    // Start loading the wasm module
    // The module will call emloop_ready when it is loaded
    // and waiting for main() arguments.
    const mtModuleScript = document.createElement("script");
    mtModuleScript.type = "text/javascript";
    mtModuleScript.src = RELEASE_DIR + "/luanti.js";
    mtModuleScript.async = true;
    mtModuleScript.onerror = () => {
        const message = `Could not load ${mtModuleScript.src}`;
        consolePrint(message);
        if (mtLauncher.onerror) {
            mtLauncher.onerror(message);
        }
        startFailed(false);
    };
    document.head.appendChild(mtModuleScript);
}

function callMain() {
    mtLauncher.prepareMain();
    fixGeometry(true);
    const fullargs = [ './luanti', ...mtLauncher.args.toArray() ];
    const [argc, argv] = makeArgv(fullargs);
    emloop_invoke_main(argc, argv);
    mtScheduler.setCondition("main_called");
    // Dedicated server never draws a frame, so main() is when it is considered started.
    if (terminalMode) {
        startSucceeded();
    }
}

var emloop_init_fs;
var emloop_install_pack;
var emloop_set_conf;
var emloop_invoke_main;
var emloop_request_exit;
var emloop_terminal_input;
var emloop_list_worlds;
var emloop_zip_world;
var emloop_disk_usage;
var emloop_upload_world_check;
var emloop_upload_world_install;
var emloop_upload_world_discard;
var emloop_list_screenshots;
var emloop_read_screenshot;
var emloop_delete_screenshot;
var irrlicht_resize;
var irrlicht_set_clipboard;
var irrlicht_paste;
var emsocket_init;
var emsocket_set_proxy;
var emsocket_set_peers;
var emsocket_get_joincode;

// Called when the wasm module is ready
function emloop_ready() {
    emloop_init_fs = Module.cwrap("emloop_init_fs", null, ["number"]);
    emloop_install_pack = Module.cwrap("emloop_install_pack", null, ["number", "number", "number"]);
    emloop_set_conf = Module.cwrap("emloop_set_conf", null, ["number", "number"]);
    emloop_invoke_main = Module.cwrap("emloop_invoke_main", null, ["number", "number"]);
    emloop_request_exit = Module.cwrap("emloop_request_exit", null, []);
    emloop_terminal_input = Module.cwrap("emloop_terminal_input", null, ["number", "number"]);
    emloop_list_worlds = Module.cwrap("emloop_list_worlds", null, []);
    emloop_zip_world = Module.cwrap("emloop_zip_world", null, ["number", "string"]);
    emloop_disk_usage = Module.cwrap("emloop_disk_usage", null, ["number"]);
    emloop_upload_world_check = Module.cwrap("emloop_upload_world_check", null, ["number", "number", "number"]);
    emloop_upload_world_install = Module.cwrap("emloop_upload_world_install", null, ["number", "number"]);
    emloop_upload_world_discard = Module.cwrap("emloop_upload_world_discard", null, ["number"]);
    emloop_list_screenshots = Module.cwrap("emloop_list_screenshots", null, []);
    emloop_read_screenshot = Module.cwrap("emloop_read_screenshot", null, ["number", "string"]);
    emloop_delete_screenshot = Module.cwrap("emloop_delete_screenshot", null, ["number", "string"]);
    irrlicht_resize = Module.cwrap("irrlicht_resize", null, ["number", "number"]);
    irrlicht_set_clipboard = Module.cwrap("irrlicht_set_clipboard", null, ["number"]);
    irrlicht_paste = Module.cwrap("irrlicht_paste", null, []);
    emsocket_init = Module.cwrap("emsocket_init", null, []);
    emsocket_set_proxy = Module.cwrap("emsocket_set_proxy", null, ["number", "number"]);
    emsocket_set_peers = Module.cwrap("emsocket_set_peers", null, ["number"]);
    emsocket_get_joincode = Module.cwrap("emsocket_get_joincode", "number", ["number", "number"]);
    mtScheduler.setCondition("wasmReady");
}

// Ask the wasm module to mount /luanti. It answers with emloop_fs_ready().
// Storage modes, as emloop_init_fs() numbers them.
const STORAGE_MODES = { memory: 0, opfs: 1, volume: 2 };

function initFs() {
    const mode = STORAGE_MODES[mtLauncher.storageMode];
    if (mode == 2) {
        // The volume's device worker owns the OPFS file and serves block I/O
        // to every thread through shared memory. See volume_backend.cpp.
        const addr = Module._volume_req_addr();
        const w = new NativeWorker(RELEASE_DIR + '/volworker.js');
        // If the script cannot be loaded or run (a 404, a missing COEP header
        // on it, a CSP block), the worker never reports in and the module
        // would wait for it forever. Report the failure on its behalf.
        w.addEventListener('error', (event) => {
            event.preventDefault();
            volumeWorkerFailed(addr,
                `${RELEASE_DIR}/volworker.js failed to load or run` +
                (event.message ? ` (${event.message})` : '') +
                '. Check that it exists and is served with the same ' +
                'Cross-Origin-Embedder-Policy header as the page.');
        });
        // Asked once the volume turns out to be held by someone else: how
        // long to keep trying. See storageRetryMs().
        w.addEventListener('message', (event) => {
            if (event.data && event.data.cmd == 'busy') {
                w.postMessage({ cmd: 'retry', ms: storageRetryMs() });
            }
        });
        w.postMessage({ buffer: HEAPU8.buffer, addr: addr });
        mtLauncher.volumeWorker = w;
    }
    emloop_init_fs(mode);
}

// Fails the volume's device worker from the page: writes `message` into the
// request slot and marks the worker as failed, as volworker.js itself would.
// Does nothing once the worker has reported in, either way.
// Mirrors struct DevReq in volume_backend.cpp.
function volumeWorkerFailed(addr, message) {
    const READY = 8, ERROR_BYTES = 40, ERROR_LEN = 256;
    const i32 = new Int32Array(HEAPU8.buffer, addr, 10);
    if (Atomics.load(i32, READY) != 0) {
        return;
    }
    const bytes = new TextEncoder().encode(message).subarray(0, ERROR_LEN - 1);
    const dst = new Uint8Array(HEAPU8.buffer, addr + ERROR_BYTES, ERROR_LEN);
    dst.fill(0);
    dst.set(bytes);
    if (Atomics.compareExchange(i32, READY, 0, -1) == 0) {
        Atomics.notify(i32, READY);
    }
}

// Called by the wasm module once /luanti has a backend. `active` is 1 if that
// backend is persistent, meaning the tree survives a page reload.
function emloop_fs_ready(active) {
    mtLauncher.storageActive = (active != 0);
    worldsFsReady = true;
    syncExitState();
    consolePrint(mtLauncher.storageActive
        ? `Persistent storage (${mtLauncher.storageMode}) is enabled`
        : "Storage is in memory; worlds will be lost when this page closes");
    mtScheduler.setCondition("fsReady");
}

// Called by the wasm module instead of emloop_fs_ready() if the storage that
// was asked for could not be set up. Nothing more happens after this.
function emloop_fs_failed(message) {
    mtLauncher.failStorage(`Could not set up ${mtLauncher.storageMode} storage: ${message}`,
                           message.includes(VOLUME_BUSY_REASON));
}

// What volworker.js gives as the reason it could not open the volume when
// another window has it open. Must match the text there.
const VOLUME_BUSY_REASON = 'it is in use by another window or tab';

// Called by the wasm module when reading or writing the volume failed while
// running. The volume no longer matches what the module holds in memory, so
// the module is stopped on the spot: whatever it would write next could only
// make things worse, and reloading rolls the volume back to its last commit.
// The page's console is hidden by then, so this has to interrupt the player.
function emloop_storage_error(message) {
    // Every pthread, at once. The thread that hit the error is already parked
    // and nothing is committed any more; this stops the rest of the game too.
    if (typeof PThread !== 'undefined' && PThread.terminateAllThreads) {
        PThread.terminateAllThreads();
    }
    if (mtLauncher) {
        mtLauncher.closeVolume();
    }
    // Nothing is left running, so leaving the page needs no confirmation.
    mtExited = true;
    syncExitState();
    consolePrint(message);
    startFailed(false);
    if (factoryResetting) {
        // Shut down all the same, and everything is about to go anyway.
        setTimeout(factoryResetWipe, 0);
        return;
    }
    alert(message);
}

// Called by the wasm module while a pack is being unpacked.
function emloop_pack_progress(name, fraction) {
    if (mtLauncher && mtLauncher.onprogress) {
        mtLauncher.onprogress(`install:${name}`, fraction);
    }
}

// Called by the wasm module once a pack has finished unpacking.
function emloop_pack_installed(name) {
    if (mtLauncher && mtLauncher.onprogress) {
        mtLauncher.onprogress(`install:${name}`, 1.0);
    }
}

// Called when main() has returned.
//
// Once this returns, emscripten shuts the runtime down: every pthread is
// terminated, the emsocket I/O thread and the volume's committer among them.
// From then on nothing may call into the module. A call that waits on one of
// those threads would wait forever, and with it the page. See mtExited.
function emloop_exited(status) {
    // The last chance to commit the volume, while its threads are still there.
    if (mtLauncher) {
        mtLauncher.releaseStorageLock();
    }
    mtExited = true;
    syncExitState();
    showTerminal();
    if (factoryResetting) {
        // After this returns, once the module's threads have gone and let go
        // of what they had open.
        setTimeout(factoryResetWipe, 0);
    } else if (restartAfterExit) {
        // The volume was committed above. After this returns, so that the
        // runtime shuts down as usual first.
        setTimeout(() => window.location.reload(), 0);
    } else if (mtLauncher && mtLauncher.onexit) {
        mtLauncher.onexit(status);
    }
}

function makeArgv(args) {
    // Assuming 4-byte pointers
    const argv = _malloc((args.length + 1) * 4);
    let i;
    for (i = 0; i < args.length; i++) {
        HEAPU32[(argv >>> 2) + i] = stringToNewUTF8(args[i]);
    }
    HEAPU32[(argv >>> 2) + i] = 0; // argv[argc] == NULL
    return [i, argv];
}

var consoleText = [];
var consoleLengthMax = 1000;
var consoleTextLast = 0;
var consoleDirty = false;
function consoleUpdate() {
    if (consoleDirty) {
        if (consoleText.length > consoleLengthMax) {
            consoleText = consoleText.slice(-consoleLengthMax);
        }
        consoleOutput.value = consoleText.join('');
        consoleOutput.scrollTop = consoleOutput.scrollHeight; // focus on bottom
        consoleDirty = false;
    }
    window.requestAnimationFrame(consoleUpdate);
}

// The console docks on the right, sharing the screen with the canvas.
const CONSOLE_MIN_WIDTH = 150;   // Smallest useful console
const CONSOLE_MIN_CANVAS = 200;  // Never let the console swallow the whole canvas
var consoleWidth = 0;

function consoleShown() {
    return consoleDock && consoleDock.style.display != 'none';
}

// Sets the console width (in px), clamped to what the screen can give it.
function setConsoleWidth(width) {
    const maxWidth = Math.max(CONSOLE_MIN_WIDTH,
                              document.documentElement.clientWidth - CONSOLE_MIN_CANVAS);
    consoleWidth = Math.round(Math.min(Math.max(width, CONSOLE_MIN_WIDTH), maxWidth));
    consoleDock.style.width = `${consoleWidth}px`;
}

function consoleToggle() {
    const show = !consoleShown();
    consoleDock.style.display = show ? 'block' : 'none';
    // Default to about a third of the screen, then remember the dragged width.
    setConsoleWidth(consoleWidth || Math.round(document.documentElement.clientWidth / 3));
    syncConsoleState();
    fixGeometry(true);
}

///////////////////////////////////////////////////////////////
// Terminal
//
// The page opens on a full-window terminal, which shows everything printed
// while the module loads, unpacks its packs and starts up. The game's first
// frame (irrlicht_first_frame) uncovers the canvas. If that never comes,
// because something failed on the way, the terminal stays up and the reason
// is on it.
//
// Hosting with --server never opens a game window: SDL is not initialized,
// nothing is ever drawn, and the canvas would only sit there black. Such a run
// is its console and nothing else, so the terminal stays for the whole run.
//
// The terminal is a byte stream in both directions, and it is the module's
// stdin, stdout and stderr. What is typed goes to the module exactly as
// xterm.js produces it, escape sequences and all, and is neither echoed nor
// line-edited here: what appears on the screen is what the module writes back,
// the way a tty behaves. The log a server prints reaches the screen the same
// way, by being printed -- see the terminal section of mainloop.cpp -- so
// nothing has to be copied here from the page's own console.
//
// Module output arrives as bytes rather than as text. Decoding it here would
// mean splitting a character in half whenever one straddled two writes, so the
// bytes go to xterm.js as they are and it does the decoding.

// Set by launch() for a run with no game window.
var terminalMode = false;

// Whether the terminal is what the page is showing. True from the start, and
// false once the game has drawn its first frame (never, in terminal mode).
var terminalActive = true;

// The xterm.js Terminal, once its script has loaded and it has been opened.
var xTerminal = null;
var xTerminalFit = null;

// Whether what was written last ended its line. The page prints the odd line of
// its own (see consolePrint), and one of those would otherwise land in the
// middle of whatever the module has on the screen.
var terminalAtLineStart = true;

// What was written before xterm.js finished loading. A server says a good deal
// on the way up and none of it is worth losing, so it is held here and replayed
// by startTerminal().
var terminalBacklog = [];

function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Could not load ${src}`));
        document.head.appendChild(script);
    });
}

function loadXterm() {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = RELEASE_DIR + '/xterm/xterm.css';
    document.head.appendChild(css);
    return Promise.all([
        loadScript(RELEASE_DIR + '/xterm/xterm.js'),
        loadScript(RELEASE_DIR + '/xterm/addon-fit.js'),
    ]);
}

async function startTerminal() {
    await loadXterm();
    xTerminal = new Terminal({
        cursorBlink: true,
        // What a tty's line discipline does with ONLCR. Without it a printed
        // "\n" would step down a line without returning to the left margin,
        // and the log would come out as a staircase. A program that wants the
        // other behaviour turns ONLCR off; ncurses is the one to watch for.
        convertEol: true,
        // The same face the console dock uses.
        fontFamily: "'Lucida Console', Monaco, monospace",
        fontSize: 14,
        scrollback: 10000,
        theme: { background: '#000000', foreground: '#ffffff' },
    });
    xTerminalFit = new FitAddon.FitAddon();
    xTerminal.loadAddon(xTerminalFit);
    xTerminal.open(terminalContainer);

    // Raw, the way a tty delivers input.
    xTerminal.onData(sendTerminalInput);

    // Sized before anything is written, so that what is written wraps to the
    // width it is going to be read at.
    fitTerminal();

    // Everything written before the terminal was ready, so the whole run is on
    // the screen and not just the part of it that came after this loaded.
    for (const chunk of terminalBacklog) {
        xTerminal.write(chunk);
    }
    terminalBacklog = [];

    if (terminalActive) {
        xTerminal.focus();
    }
}

// Put `data` on the screen exactly as given: a string from the page, or a
// Uint8Array of what the module printed. xterm.js takes either.
function terminalWrite(data) {
    if (!data || !data.length) {
        return;
    }
    if (xTerminal) {
        xTerminal.write(data);
    } else {
        terminalBacklog.push(data);
    }
    const last = (typeof data === 'string')
        ? data.charCodeAt(data.length - 1)
        : data[data.length - 1];
    terminalAtLineStart = (last == 10) || (last == 13);
}

// Everything the module writes to stdout and stderr, byte for byte. Called from
// wasm, which is where the log of a server run comes from.
//
// The bytes are copied out of the heap rather than passed on as a view of it:
// the module's memory is shared, and xterm.js holds what it is given until it
// has drawn it.
function emloop_terminal_output(ptr, len) {
    terminalWrite(HEAPU8.slice(ptr, ptr + len));
}

// One line the page printed itself, rather than the module. It shares the
// screen with what the module has written, so it takes a line of its own rather
// than landing in the middle of a prompt.
//
// The terminal gets every line, even while the canvas covers it, so that it
// holds the whole log when the page goes back to it (see showTerminal()).
function terminalPrintLine(text) {
    terminalWrite((terminalAtLineStart ? '' : '\n') + text + '\n');
}

// Called by the wasm module (CIrrDeviceSDL::SwapWindow) once the game has
// drawn its first frame. Uncovers the canvas.
function irrlicht_first_frame() {
    if (terminalMode || !terminalActive) {
        return;
    }
    terminalActive = false;
    terminalContainer.style.display = 'none';
    startSucceeded();
    // The console dock is how the log is read from here on.
    consoleButton.style.display = '';
    syncConsoleState();
    fixGeometry(true);
    coachMarkShow();
}

// A note under the gear, for a player who has never been told it is there.
// Shown when the game first appears, until it is acknowledged: by its button,
// or by opening the menu it points to. After that, never again in this
// browser.
const COACH_MARK_DONE_KEY = 'luanti_coach_mark_done';

function coachMarkDone() {
    try {
        return localStorage.getItem(COACH_MARK_DONE_KEY) == '1';
    } catch (err) {
        return false;
    }
}

function coachMarkShow() {
    if (coachMarkDone()) {
        return;
    }
    document.getElementById('coach_mark').style.display = '';
}

function coachMarkDismiss() {
    const mark = document.getElementById('coach_mark');
    if (!mark || mark.style.display == 'none') {
        return;
    }
    mark.style.display = 'none';
    try {
        localStorage.setItem(COACH_MARK_DONE_KEY, '1');
    } catch (err) {
        // Without localStorage, it comes back on the next visit.
    }
}

// Puts the full-window terminal back over the canvas. Called once main() has
// returned, when the canvas holds nothing but the last frame.
function showTerminal() {
    if (terminalActive) {
        return;
    }
    terminalActive = true;
    if (document.pointerLockElement) {
        document.exitPointerLock();
    }
    // The terminal shows the same log as the dock, over the whole window.
    if (consoleShown()) {
        consoleDock.style.display = 'none';
    }
    consoleButton.style.display = 'none';
    settingsHide();
    syncConsoleState();
    terminalContainer.style.display = '';
    fitTerminal();
    if (xTerminal) {
        xTerminal.focus();
    }
}

// Hand what was typed to the module as raw bytes.
function sendTerminalInput(data) {
    if (!emloop_terminal_input || !data || mtExited) {
        return;
    }
    // Not stringToNewUTF8: a terminal can produce a NUL byte (Ctrl+Space), and
    // a C string would end there.
    const bytes = new TextEncoder().encode(data);
    const buf = _malloc(bytes.length);
    HEAPU8.set(bytes, buf);
    emloop_terminal_input(buf, bytes.length);
    _free(buf);
}

// The terminal fills what is left of the window below the header, which is the
// area the canvas would have had.
function fitTerminal() {
    if (!xTerminal || !terminalActive) {
        return;
    }
    const headerHeight = document.getElementById('header').offsetHeight;
    terminalContainer.style.top = `${headerHeight}px`;
    terminalContainer.style.height =
        `${document.documentElement.clientHeight - headerHeight}px`;
    xTerminalFit.fit();
}

// The console button and the gear sit side by side in the top right corner.
// The gear opens the settings menu, which has a row of tabs along the top:
// opening this game to other players, downloading a world, and quitting.

function syncConsoleState() {
    const shown = consoleShown();
    if (consoleButton) {
        consoleButton.setAttribute('aria-pressed', shown ? 'true' : 'false');
        consoleButton.title = shown ? 'Hide console' : 'Show console';
        consoleButton.classList.toggle('over_console', shown || terminalActive);
    }
    if (settingsButton) {
        settingsButton.classList.toggle('over_console', shown || terminalActive);
    }
}

const SETTINGS_TABS = ['open', 'download', 'upload', 'disk', 'about', 'exit'];

// The tabs that only ask a question, and so are never come back to when the
// menu is reopened.
const SETTINGS_CONFIRM_TABS = ['exit'];

// The tab the menu shows. It comes back to the same one when reopened, except
// that the quit question is never left waiting.
var settingsTab = 'open';

// What NO on a question goes back to.
var settingsTabBeforeConfirm = 'open';

// How far DELETE ALL DATA has got: 0 not pressed, 1 asked once, 2 asked twice.
// Back to 0 whenever the disk tab is left or the menu is closed.
var factoryResetStage = 0;

function exitAvailable() {
    return !!emloop_request_exit && !mtExited;
}

function tabAvailable(tab) {
    switch (tab) {
        case 'download': return worldsAvailable();
        case 'upload': return worldsAvailable();
        case 'exit': return exitAvailable();
        default: return true;
    }
}

// Shows the page of the tab picked, falling back on the first tab when that
// one can no longer be used (say, once the module has exited).
function syncTabs() {
    if (!settingsTabButtons) {
        return;
    }
    if (!tabAvailable(settingsTab)) {
        settingsTab = 'open';
    }
    for (const tab of SETTINGS_TABS) {
        const selected = (tab == settingsTab);
        settingsTabButtons[tab].disabled = !tabAvailable(tab);
        settingsTabButtons[tab].setAttribute('aria-selected', selected ? 'true' : 'false');
        settingsPages[tab].style.display = selected ? 'block' : 'none';
    }
    syncFactoryReset();
    syncUpload();
    renderWorlds();
    renderScreenshots();
}

function settingsSelectTab(tab) {
    if (!tabAvailable(tab)) {
        return;
    }
    if (SETTINGS_CONFIRM_TABS.includes(tab) &&
            !SETTINGS_CONFIRM_TABS.includes(settingsTab)) {
        settingsTabBeforeConfirm = settingsTab;
    }
    settingsTab = tab;
    if (tab == 'download') {
        listWorlds();
    }
    if (tab == 'disk') {
        diskUsageRefresh();
    }
    syncTabs();
}

// Called when the module loads and when it exits, which is when the download
// and quit tabs come and go.
function syncExitState() {
    syncDownloadState();
}

// NO, to any question.
function settingsConfirmCancel() {
    settingsSelectTab(settingsTabBeforeConfirm);
}

// Shut the run down the way Ctrl-C would. main() returns once the game notices,
// which arrives back here as emloop_exited().
function exitLuanti() {
    if (!exitAvailable()) {
        syncTabs();
        return;
    }
    settingsHide();
    emloop_request_exit();
}

// Factory reset (DELETE ALL DATA, on the disk tab) deletes everything this
// site keeps in OPFS: the volume (luanti.vol and its journal) in 'volume'
// mode, the /luanti tree in 'opfs' mode, and anything else there. It asks
// twice, shuts Luanti down, and once
// main() has returned and the module's threads are gone, empties OPFS from
// here. Nothing is left for the game to run on, so the page ends there.

// Set once the reset has been confirmed. From then on, exiting leads to the
// wipe instead of the usual "Luanti has exited".
var factoryResetting = false;

// Only the persistent modes have anything to reset. Not while storage is
// still being set up (the module could be opening the very files to be
// deleted), and still possible once Luanti has exited.
function factoryResetAvailable() {
    if (!mtLauncher || factoryResetting) {
        return false;
    }
    const mode = mtLauncher.storageMode;
    if (mode != 'opfs' && mode != 'volume') {
        return false;
    }
    return mtExited || (worldsFsReady && exitAvailable());
}

// Shows the questions as far as they have got.
function syncFactoryReset() {
    const button = document.getElementById('settings_reset_button');
    if (!button) {
        return;
    }
    if (settingsTab != 'disk' || !factoryResetAvailable()) {
        factoryResetStage = 0;
    }
    button.disabled = !factoryResetAvailable() || factoryResetStage > 0;
    document.getElementById('settings_reset_ask').style.display =
        factoryResetStage >= 1 ? 'block' : 'none';
    document.getElementById('settings_reset_yes').disabled = (factoryResetStage >= 2);
    document.getElementById('settings_reset_again').style.display =
        factoryResetStage >= 2 ? 'block' : 'none';
}

// DELETE ALL DATA: ask.
function factoryResetStart() {
    factoryResetStage = 1;
    syncFactoryReset();
}

// The first YES: ask again.
function factoryResetAsk() {
    if (factoryResetStage == 1) {
        factoryResetStage = 2;
    }
    syncFactoryReset();
}

// NO, to either question.
function factoryResetCancel() {
    factoryResetStage = 0;
    syncFactoryReset();
}

// The second YES.
function factoryReset() {
    if (!factoryResetAvailable() || factoryResetStage != 2) {
        syncFactoryReset();
        return;
    }
    factoryResetting = true;
    factoryResetStage = 0;
    settingsHide();
    syncTabs();
    if (mtExited) {
        factoryResetWipe();
        return;
    }
    consolePrint('Factory reset: shutting Luanti down...');
    // Continues in emloop_exited().
    emloop_request_exit();
}

// How long to keep retrying while a file is still held open. Ending a worker
// lets go of its handles, but not straight away.
const FACTORY_RESET_RETRY_MS = 10000;

async function factoryResetWipe() {
    // Nothing holding a file open may be left: the volume's device worker in
    // 'volume' mode, the window lock in 'opfs' mode.
    mtLauncher.closeVolume();
    mtLauncher.releaseStorageLock();
    document.getElementById('luanti_restart_panel')?.remove();
    settingsPanel.style.display = 'none';
    consolePrint('Factory reset: deleting all data...');
    try {
        await wipeOpfs();
    } catch (err) {
        consolePrint(`Factory reset failed: ${err.message}`);
        showExitPanel('Factory reset failed',
            `${err.message}. Close any other tabs running Luanti, then ` +
            'reload this page and try again.', false);
        return;
    }
    consolePrint('Factory reset: done. Luanti has been uninstalled.');
    showExitPanel('Luanti has been uninstalled', '', false);
}

// Deletes every entry at the top of OPFS, and everything under it.
async function wipeOpfs() {
    const root = await navigator.storage.getDirectory();
    const deadline = performance.now() + FACTORY_RESET_RETRY_MS;
    const names = [];
    for await (const name of root.keys()) {
        names.push(name);
    }
    for (const name of names) {
        for (;;) {
            try {
                await root.removeEntry(name, { recursive: true });
                break;
            } catch (err) {
                if (err.name == 'NotFoundError') {
                    break;
                }
                const held = (err.name == 'NoModificationAllowedError' ||
                              err.name == 'InvalidModificationError' ||
                              err.name == 'InvalidStateError');
                if (!held || performance.now() > deadline) {
                    throw new Error(`Could not delete ${name}: ${err.message}`);
                }
                await new Promise((resolve) => setTimeout(resolve, 250));
            }
        }
    }
}

// The upload tab takes a world as a .zip, dropped on it or picked with the
// file chooser, and unpacks it into the worlds folder. The module does the
// work (see the worlds section of mainloop.cpp): first it checks that the zip
// holds one world folder and nothing else, then, once the player has agreed
// to replace a world of the same name if there is one, it unpacks it.

// Where an upload has got to:
//   idle        nothing going on
//   reading     the file is being read into memory
//   checking    the module is looking inside the zip
//   ask1, ask2  a world of the same name exists: the first question, the second
//   installing  the module is unpacking the zip
//   done, error how it went, until the next upload or the menu is closed
var upload = { phase: 'idle', id: 0, name: '', message: '' };
var uploadNextId = 1;

// Set once a world has been uploaded. Luanti only looks for worlds when it
// starts, so the upload tab offers a restart from then on.
var restartNeeded = false;

// Set by "Restart now": once Luanti has exited, the page reloads.
var restartAfterExit = false;

// Shuts Luanti down the way the quit tab does, without asking, and reloads the
// page once it has exited (see emloop_exited()).
function restartLuanti() {
    if (mtExited) {
        window.location.reload();
        return;
    }
    if (!exitAvailable() || restartAfterExit) {
        return;
    }
    restartAfterExit = true;
    settingsHide();
    consolePrint('Restarting Luanti...');
    emloop_request_exit();
}

function uploadBusy() {
    return ['reading', 'checking', 'installing'].includes(upload.phase);
}

function uploadAsking() {
    return upload.phase == 'ask1' || upload.phase == 'ask2';
}

function setUpload(phase, message = '') {
    upload.phase = phase;
    upload.message = message;
    syncUpload();
}

function syncUpload() {
    const drop = document.getElementById('settings_upload_drop');
    if (!drop) {
        return;
    }
    // Nothing more comes back from a module that has gone, and a question
    // is not left waiting on a tab that is no longer showing.
    if (upload.phase != 'idle' && !worldsAvailable()) {
        upload = { phase: 'idle', id: 0, name: '', message: '' };
    }
    if (uploadAsking() && settingsTab != 'upload') {
        uploadWorldForget();
        return;
    }
    const blocked = uploadBusy() || uploadAsking();
    drop.classList.toggle('disabled', blocked);
    drop.setAttribute('aria-disabled', blocked ? 'true' : 'false');
    const status = document.getElementById('settings_upload_status');
    status.innerText = upload.message;
    status.style.display = upload.message ? 'block' : 'none';
    status.className = (upload.phase == 'error' || upload.phase == 'done') ? upload.phase : '';
    document.getElementById('settings_upload_ask_text').innerText =
        `World ${upload.name} already exists. Do you want to replace it?`;
    document.getElementById('settings_upload_ask').style.display =
        uploadAsking() ? 'block' : 'none';
    document.getElementById('settings_upload_restart').style.display =
        (restartNeeded && !uploadBusy() && !uploadAsking()) ? 'block' : 'none';
    document.getElementById('settings_upload_ask_yes').disabled = (upload.phase == 'ask2');
    document.getElementById('settings_upload_again').style.display =
        upload.phase == 'ask2' ? 'block' : 'none';
}

// Drops a checked zip the module is holding, and any upload result shown.
// An upload under way is left to finish.
function uploadWorldForget() {
    if (uploadBusy()) {
        return;
    }
    if (uploadAsking() && worldsAvailable()) {
        emloop_upload_world_discard(upload.id);
    }
    upload = { phase: 'idle', id: 0, name: '', message: '' };
    syncUpload();
}

function setupUploadDrop() {
    const drop = document.getElementById('settings_upload_drop');
    const input = document.getElementById('settings_upload_input');
    const blocked = () => drop.classList.contains('disabled');
    const choose = () => {
        if (!blocked()) {
            input.value = '';
            input.click();
        }
    };
    drop.addEventListener('click', choose);
    drop.addEventListener('keydown', (e) => {
        if (e.key == 'Enter' || e.key == ' ') {
            e.preventDefault();
            choose();
        }
    });
    input.addEventListener('change', () => {
        if (input.files.length) {
            uploadWorldFile(input.files[0]);
        }
    });
    let depth = 0;
    drop.addEventListener('dragenter', (e) => {
        e.preventDefault();
        depth++;
        drop.classList.toggle('over', !blocked());
    });
    drop.addEventListener('dragleave', () => {
        if (--depth <= 0) {
            depth = 0;
            drop.classList.remove('over');
        }
    });
    drop.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = blocked() ? 'none' : 'copy';
    });
    drop.addEventListener('drop', (e) => {
        e.preventDefault();
        depth = 0;
        drop.classList.remove('over');
        if (blocked()) {
            return;
        }
        const files = e.dataTransfer.files;
        if (files.length != 1) {
            setUpload('error', 'Drop one .zip file at a time.');
            return;
        }
        uploadWorldFile(files[0]);
    });
    // A file dropped anywhere else would have the browser open it in place
    // of the page, and the game would go with it.
    for (const type of ['dragover', 'drop']) {
        window.addEventListener(type, (e) => {
            if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) {
                e.preventDefault();
            }
        });
    }
}

function uploadWorldFile(file) {
    if (uploadBusy() || !worldsAvailable()) {
        return;
    }
    uploadWorldForget();
    if (!/\.zip$/i.test(file.name)) {
        setUpload('error', `${file.name} is not a .zip file.`);
        return;
    }
    const id = uploadNextId++;
    upload = { phase: 'reading', id, name: '', message: '' };
    setUpload('reading', `Reading ${file.name}...`);
    file.arrayBuffer().then((buf) => {
        if (upload.id != id || !worldsAvailable()) {
            return;
        }
        // Handed over to the module, which frees it.
        const ptr = _malloc(Math.max(1, buf.byteLength));
        if (!ptr) {
            setUpload('error', `${file.name} is too large to upload.`);
            return;
        }
        HEAPU8.set(new Uint8Array(buf), ptr);
        setUpload('checking', `Checking ${file.name}...`);
        emloop_upload_world_check(id, ptr, buf.byteLength);
    }, (err) => {
        if (upload.id == id) {
            setUpload('error', `Could not read ${file.name}: ${err.message}`);
        }
    });
}

// Called by the wasm module once it has looked inside the zip: the world's
// name and whether one of that name exists, or why the zip will not do.
function emloop_upload_world_checked(id, name, exists, error) {
    if (upload.id != id || upload.phase != 'checking') {
        if (!error && worldsAvailable()) {
            emloop_upload_world_discard(id);
        }
        return;
    }
    if (error) {
        setUpload('error', `Could not upload: ${error}.`);
        return;
    }
    upload.name = name;
    if (exists) {
        setUpload('ask1');
    } else {
        uploadWorldInstall(false);
    }
}

// YES or NO, to either question.
function uploadWorldAnswer(yes) {
    if (!uploadAsking()) {
        return;
    }
    if (!yes) {
        uploadWorldForget();
    } else if (upload.phase == 'ask1') {
        setUpload('ask2');
    } else {
        uploadWorldInstall(true);
    }
}

function uploadWorldInstall(replace) {
    if (!worldsAvailable()) {
        syncUpload();
        return;
    }
    setUpload('installing', `Installing world ${upload.name}...`);
    emloop_upload_world_install(upload.id, replace ? 1 : 0);
}

// Called by the wasm module once the world is in place, or with why not.
function emloop_upload_world_done(id, error) {
    if (upload.id != id) {
        return;
    }
    if (error) {
        consolePrint(`Could not upload world ${upload.name}: ${error}`);
        setUpload('error', `Could not upload world ${upload.name}: ${error}.`);
    } else {
        consolePrint(`Uploaded world ${upload.name}`);
        restartNeeded = true;
        setUpload('done', `World ${upload.name} uploaded.`);
    }
}

// The disk tab shows how much space the site takes. Three answers come in,
// each in its own time, and each figure shows "Calculating..." until the
// answers it depends on are in:
//
// - What the browser says the site uses, out of its quota
//   (navigator.storage.estimate()). This counts more than OPFS, and browsers
//   round it, so it is shown on its own, over the table.
//
// - What OPFS actually holds, by walking it from the top and adding up file
//   sizes. A file with a sync access handle open on it cannot be read from
//   here (the volume's files, always, while the module has them open), so
//   those are left to the module.
//
// - From the module, while it runs: what each game and world takes, the whole
//   of /luanti, and in 'volume' mode the size of the volume's files.
//
// The table lists each game and world, then whatever else of Luanti's own
// storage is left over (settings, the cache, mods, and in 'volume' mode the
// database's own overhead), then "Unknown" for everything in OPFS outside
// Luanti's storage: in 'volume' mode anything but the volume's files (an old
// /luanti among them), in 'opfs' mode anything outside /luanti (an old
// luanti.vol among them), and in 'memory' mode, all of it.

// The volume's files, at the top of OPFS. See volworker.js.
const VOLUME_FILES = ['luanti.vol', 'luanti.vol-journal'];

// The folder at the top of OPFS that 'opfs' mode keeps /luanti in.
const OPFS_LUANTI_DIR = 'luanti';

// Marks an answer not in yet.
const PENDING = undefined;

// The answers for the disk tab, the last time it was asked. `id` tells a
// stale answer from the module apart from the latest one.
var diskUsage = null;
var diskUsageNextId = 1;

function diskUsageRefresh() {
    const id = diskUsageNextId++;
    const usage = { id, estimate: PENDING, walk: PENDING, module: PENDING };
    diskUsage = usage;

    const settle = (key, value) => {
        if (diskUsage === usage) {
            usage[key] = value;
            renderDiskUsage();
        }
    };
    if (navigator.storage && navigator.storage.estimate) {
        navigator.storage.estimate().then(
            (e) => settle('estimate', e),
            () => settle('estimate', null));
    } else {
        usage.estimate = null;
    }
    walkOpfs().then(
        (walk) => settle('walk', walk),
        (err) => {
            consolePrint(`Disk usage: could not walk OPFS: ${err.message}`);
            settle('walk', null);
        });
    // Only what is on disk counts, so not the games and worlds of a run that
    // keeps them in memory.
    const persistent = mtLauncher && mtLauncher.storageMode != 'memory';
    if (persistent && worldsAvailable() && emloop_disk_usage) {
        emloop_disk_usage(id);
    } else {
        usage.module = null;
    }
    renderDiskUsage();
}

// Called by the wasm module with the answer to emloop_disk_usage().
function emloop_disk_usage_done(id, json) {
    if (!diskUsage || diskUsage.id != id) {
        return;
    }
    try {
        diskUsage.module = JSON.parse(json);
    } catch (err) {
        consolePrint(`Disk usage: bad answer from the module: ${err.message}`);
        diskUsage.module = null;
    }
    renderDiskUsage();
}

// Adds up OPFS in three parts: the volume's files, the 'opfs' mode folder,
// and everything else. Each part is { bytes, unread }, where `unread` counts
// the files whose size could not be had (held open, most likely).
async function walkOpfs() {
    const parts = {
        volume: { bytes: 0, unread: 0 },
        luanti: { bytes: 0, unread: 0 },
        other: { bytes: 0, unread: 0 },
    };
    const add = async (handle, part) => {
        if (handle.kind == 'file') {
            try {
                part.bytes += (await handle.getFile()).size;
            } catch (err) {
                part.unread++;
            }
            return;
        }
        for await (const child of handle.values()) {
            await add(child, part);
        }
    };
    const root = await navigator.storage.getDirectory();
    for await (const handle of root.values()) {
        let part = parts.other;
        if (handle.kind == 'file' && VOLUME_FILES.includes(handle.name)) {
            part = parts.volume;
        } else if (handle.kind == 'directory' && handle.name == OPFS_LUANTI_DIR) {
            part = parts.luanti;
        }
        await add(handle, part);
    }
    return parts;
}

function formatBytes(n) {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0;
    while (n >= 1000 && i < units.length - 1) {
        n /= 1000;
        i++;
    }
    const shown = (i == 0) ? n : (n < 10 ? n.toFixed(1) : Math.round(n));
    return `${shown} ${units[i]}`;
}

// A size for the table: a number of bytes; { bytes, atLeast } when some files
// could not be counted; PENDING; or null when there is no way to know.
function sizeText(size) {
    if (size === PENDING) {
        return 'Calculating...';
    }
    if (size === null) {
        return 'Unavailable';
    }
    if (typeof size == 'object') {
        return (size.atLeast ? 'at least ' : '') + formatBytes(size.bytes);
    }
    return formatBytes(size);
}

function bytesOf(size) {
    return (typeof size == 'object') ? size.bytes : size;
}

// Adds sizes, any of which may be PENDING or null.
function addSizes(...sizes) {
    if (sizes.some((s) => s === PENDING)) {
        return PENDING;
    }
    if (sizes.some((s) => s === null)) {
        return null;
    }
    const atLeast = sizes.some((s) => typeof s == 'object' && s.atLeast);
    const bytes = sizes.reduce((sum, s) => sum + bytesOf(s), 0);
    return atLeast ? { bytes, atLeast } : bytes;
}

// A walked part of OPFS as a size.
function partSize(part) {
    return part.unread ? { bytes: part.bytes, atLeast: true } : part.bytes;
}

function renderDiskUsage() {
    const table = document.getElementById('settings_disk_table');
    const estimateEl = document.getElementById('settings_disk_estimate');
    if (!table || !diskUsage) {
        return;
    }
    const { estimate, walk, module } = diskUsage;
    const mode = mtLauncher ? mtLauncher.storageMode : 'memory';

    if (estimate === PENDING) {
        estimateEl.innerText = 'Browser reports: Calculating...';
    } else if (estimate === null || estimate.usage === undefined) {
        estimateEl.innerText = 'Browser reports: Unavailable';
    } else {
        estimateEl.innerText = `Browser reports ${formatBytes(estimate.usage)} used` +
            (estimate.quota ? ` of ${formatBytes(estimate.quota)} quota` : '');
    }

    // Luanti's own storage, and what OPFS holds outside it. The module's
    // figure is used where there is one, since the walk cannot read a file
    // that is held open.
    let storage;
    let unknown;
    if (walk === PENDING) {
        storage = unknown = PENDING;
    } else if (walk === null) {
        storage = unknown = null;
    }
    if (mode == 'volume') {
        if (module && module.volume >= 0) {
            storage = module.volume;
        } else if (walk) {
            storage = walk.volume.unread
                ? (module === PENDING ? PENDING : null)
                : walk.volume.bytes;
        }
        if (walk) {
            unknown = addSizes(partSize(walk.luanti), partSize(walk.other));
        }
    } else if (mode == 'opfs') {
        if (module) {
            storage = module.total;
        } else if (walk) {
            storage = (walk.luanti.unread && module === PENDING)
                ? PENDING : partSize(walk.luanti);
        }
        if (walk) {
            unknown = addSizes(partSize(walk.volume), partSize(walk.other));
        }
    } else {
        storage = 0;
        if (walk) {
            unknown = addSizes(partSize(walk.volume), partSize(walk.luanti),
                               partSize(walk.other));
        }
    }

    table.replaceChildren();
    const row = (cls, label, size) => {
        const tr = table.insertRow();
        if (cls) {
            tr.className = cls;
        }
        const name = tr.insertCell();
        name.innerText = label;
        const cell = tr.insertCell();
        cell.className = 'size';
        if (size !== '') {
            cell.innerText = sizeText(size);
            if (size === PENDING) {
                cell.classList.add('pending');
            }
        }
    };

    if (mode != 'memory') {
        if (module === PENDING) {
            row('', 'Games and worlds', PENDING);
        } else if (module) {
            let listed = 0;
            for (const [title, entries] of [['Games', module.games], ['Worlds', module.worlds]]) {
                row('heading', title, '');
                if (entries.length == 0) {
                    row('item', 'None', '');
                }
                for (const [name, bytes] of entries) {
                    row('item', name, bytes);
                    listed += bytes;
                }
            }
            // Never below nothing: in 'volume' mode the volume's files can
            // lag behind what was just written, until the next commit.
            const rest = (storage === PENDING || storage === null)
                ? storage : Math.max(0, bytesOf(storage) - listed);
            row('', 'Other Luanti files', rest);
        } else {
            row('', 'Luanti files', storage);
        }
    }
    row('', 'Unknown', unknown);
    row('total', 'Total', addSizes(storage, unknown));
}

// The download tab lists the worlds folder, as the module sees it; clicking one of them zips it up and downloads it. The listing and
// the zip are both made by the module (see the worlds section of
// mainloop.cpp), so this works the same whatever the storage mode. Nothing
// touches the disk: the zip comes back in pieces, and becomes a Blob.

// Set once /luanti is mounted. The module cannot look at it before then.
var worldsFsReady = false;

// The world names last listed, or null while waiting for them.
var worldsListed = null;

// Zips being made, by the id given to emloop_zip_world(): { name, chunks }.
var worldZips = new Map();
var worldZipNextId = 1;

function worldsAvailable() {
    return worldsFsReady && !!emloop_list_worlds && !mtExited;
}

// Called from syncExitState(), so it also runs when the module goes away. Any
// zip still being made then is never going to finish.
function syncDownloadState() {
    if (!worldsAvailable()) {
        worldZips.clear();
        screenshotOps.clear();
        screenshotConfirm = null;
    }
    syncTabs();
}

// Fetched afresh every time the tab is shown, so a world made since the last
// time shows up.
function listWorlds() {
    if (!worldsAvailable()) {
        return;
    }
    worldsListed = null;
    emloop_list_worlds();
    // The download tab lists the screenshots too.
    listScreenshots();
}

// Called by the wasm module with the world names, one per line.
function emloop_worlds_listed(text) {
    worldsListed = text.split('\n').filter((name) => name != '');
    renderWorlds();
}

function renderWorlds() {
    if (!settingsWorlds) {
        return;
    }
    settingsWorlds.replaceChildren();
    if (settingsTab != 'download') {
        return;
    }
    const note = (text) => {
        const el = document.createElement('div');
        el.className = 'settings_worlds_note';
        el.innerText = text;
        settingsWorlds.appendChild(el);
    };
    if (worldsListed === null) {
        note('Looking for worlds...');
        return;
    }
    if (worldsListed.length == 0) {
        note('No worlds yet');
        return;
    }
    const zipping = new Set([...worldZips.values()].map((z) => z.name));
    for (const name of worldsListed) {
        const button = document.createElement('button');
        const busy = zipping.has(name);
        button.innerText = busy ? `${name} (zipping...)` : name;
        button.title = `Download ${name}.zip`;
        button.disabled = busy;
        button.onclick = () => { downloadWorld(name); };
        settingsWorlds.appendChild(button);
    }
}

function downloadWorld(name) {
    if (!worldsAvailable()) {
        return;
    }
    for (const z of worldZips.values()) {
        if (z.name == name) {
            return;
        }
    }
    const id = worldZipNextId++;
    worldZips.set(id, { name: name, chunks: [] });
    renderWorlds();
    emloop_zip_world(id, name);
}

// Called by the wasm module with the next piece of a zip. The bytes are only
// there for the length of the call.
function emloop_world_zip_chunk(id, ptr, len) {
    const z = worldZips.get(id);
    if (z) {
        // slice() copies, into memory of its own that a Blob can take.
        z.chunks.push(HEAPU8.slice(ptr, ptr + len));
    }
}

// Called by the wasm module when a zip is complete, or with why it is not.
function emloop_world_zip_done(id, error) {
    const z = worldZips.get(id);
    if (!z) {
        return;
    }
    worldZips.delete(id);
    if (error) {
        consolePrint(`Could not download world ${z.name}: ${error}`);
        alert(`Could not download world ${z.name}: ${error}`);
    } else {
        saveBlob(new Blob(z.chunks, { type: 'application/zip' }), `${z.name}.zip`);
    }
    renderWorlds();
}

// Under the worlds, the download tab lists the screenshots folder, each with
// buttons to look at it, download it and delete it. Deleting asks first, in
// place of the buttons. The module reads and deletes the files (see the worlds
// section of mainloop.cpp).

// The screenshot names last listed, newest first, or null while waiting.
var screenshotsListed = null;

// Reads and deletes under way, by the id given to the module: { name, action },
// action being 'view', 'download' or 'delete'.
var screenshotOps = new Map();
var screenshotNextId = 1;

// The screenshot whose delete button was pressed, waiting for Yes or No.
var screenshotConfirm = null;

function listScreenshots() {
    if (!worldsAvailable()) {
        return;
    }
    screenshotsListed = null;
    screenshotConfirm = null;
    emloop_list_screenshots();
}

// Called by the wasm module with the screenshot names, one per line.
function emloop_screenshots_listed(text) {
    // Named for when they were taken, so the newest sorts last.
    screenshotsListed = text.split('\n').filter((name) => name != '').reverse();
    renderScreenshots();
}

function screenshotBusy(name) {
    return [...screenshotOps.values()].some((op) => op.name == name);
}

const SHOT_ICONS = {
    view: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    download: '<path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M4 17v3h16v-3"/>',
    delete: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
};

function renderScreenshots() {
    const list = document.getElementById('settings_screenshots');
    if (!list) {
        return;
    }
    list.replaceChildren();
    if (settingsTab != 'download') {
        return;
    }
    const note = (text) => {
        const el = document.createElement('div');
        el.className = 'settings_worlds_note';
        el.innerText = text;
        list.appendChild(el);
    };
    if (screenshotsListed === null) {
        note('Looking for screenshots...');
        return;
    }
    if (screenshotsListed.length == 0) {
        note('No screenshots yet');
        return;
    }
    const button = (parent, kind, title, onclick, disabled) => {
        const b = document.createElement('button');
        b.className = 'settings_shot_btn' + (kind == 'delete' ? ' danger' : '');
        b.title = title;
        b.setAttribute('aria-label', title);
        b.disabled = disabled;
        b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" ' +
            'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
            `stroke-linejoin="round" aria-hidden="true">${SHOT_ICONS[kind]}</svg>`;
        b.onclick = onclick;
        parent.appendChild(b);
    };
    for (const name of screenshotsListed) {
        const row = document.createElement('div');
        row.className = 'settings_shot';
        const label = document.createElement('span');
        label.className = 'settings_shot_name';
        label.innerText = name;
        row.appendChild(label);
        if (screenshotConfirm == name) {
            const confirm = document.createElement('span');
            confirm.className = 'settings_shot_confirm';
            confirm.appendChild(document.createTextNode('Delete?'));
            for (const [text, yes] of [['Yes', true], ['No', false]]) {
                const b = document.createElement('button');
                b.innerText = text;
                b.onclick = () => { deleteScreenshotAnswer(name, yes); };
                confirm.appendChild(b);
            }
            row.appendChild(confirm);
        } else {
            const busy = screenshotBusy(name);
            button(row, 'view', `View ${name}`, () => { readScreenshot(name, 'view'); }, busy);
            button(row, 'download', `Download ${name}`, () => { readScreenshot(name, 'download'); }, busy);
            button(row, 'delete', `Delete ${name}`, () => { deleteScreenshotAsk(name); }, busy);
        }
        list.appendChild(row);
    }
}

function readScreenshot(name, action) {
    if (!worldsAvailable() || screenshotBusy(name)) {
        return;
    }
    const id = screenshotNextId++;
    screenshotOps.set(id, { name, action });
    renderScreenshots();
    emloop_read_screenshot(id, name);
}

function screenshotType(name) {
    const lower = name.toLowerCase();
    if (lower.endsWith('.png')) {
        return 'image/png';
    }
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
        return 'image/jpeg';
    }
    return 'application/octet-stream';
}

// Called by the wasm module with a screenshot's bytes, which are only there
// for the length of the call, or with why they could not be had.
function emloop_screenshot_read(id, ptr, len, error) {
    const op = screenshotOps.get(id);
    if (!op) {
        return;
    }
    screenshotOps.delete(id);
    if (error) {
        consolePrint(`Could not read screenshot ${op.name}: ${error}`);
        alert(`Could not read screenshot ${op.name}: ${error}`);
    } else {
        // slice() copies, into memory of its own that a Blob can take.
        const blob = new Blob([HEAPU8.slice(ptr, ptr + len)], { type: screenshotType(op.name) });
        if (op.action == 'view') {
            showScreenshot(op.name, blob);
        } else {
            saveBlob(blob, op.name);
        }
    }
    renderScreenshots();
}

function deleteScreenshotAsk(name) {
    screenshotConfirm = name;
    renderScreenshots();
}

function deleteScreenshotAnswer(name, yes) {
    screenshotConfirm = null;
    if (yes && worldsAvailable() && !screenshotBusy(name)) {
        const id = screenshotNextId++;
        screenshotOps.set(id, { name, action: 'delete' });
        emloop_delete_screenshot(id, name);
    }
    renderScreenshots();
}

// Called by the wasm module once a screenshot is deleted, or with why not.
function emloop_screenshot_deleted(id, error) {
    const op = screenshotOps.get(id);
    if (!op) {
        return;
    }
    screenshotOps.delete(id);
    if (error) {
        consolePrint(`Could not delete screenshot ${op.name}: ${error}`);
        alert(`Could not delete screenshot ${op.name}: ${error}`);
    } else if (screenshotsListed) {
        screenshotsListed = screenshotsListed.filter((name) => name != op.name);
    }
    renderScreenshots();
}

// Shows a screenshot over the whole page until it is clicked, or Escape is
// pressed. It is put inside the settings panel, so that the click that closes
// it does not close the menu as well.
function showScreenshot(name, blob) {
    closeScreenshot();
    const url = URL.createObjectURL(blob);
    const viewer = document.createElement('div');
    viewer.id = 'settings_shot_viewer';
    viewer.setAttribute('role', 'dialog');
    viewer.setAttribute('aria-label', name);
    viewer.title = 'Click to close';
    const img = document.createElement('img');
    img.src = url;
    img.alt = name;
    const caption = document.createElement('div');
    caption.innerText = name;
    viewer.append(img, caption);
    viewer.addEventListener('click', closeScreenshot);
    viewer.dataset.url = url;
    settingsPanel.appendChild(viewer);
    window.addEventListener('keydown', screenshotViewerKey, true);
}

function closeScreenshot() {
    const viewer = document.getElementById('settings_shot_viewer');
    if (!viewer) {
        return;
    }
    URL.revokeObjectURL(viewer.dataset.url);
    viewer.remove();
    window.removeEventListener('keydown', screenshotViewerKey, true);
}

// Escape closes the viewer, and goes no further: the game would take it as
// its own Escape.
function screenshotViewerKey(e) {
    if (e.key == 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeScreenshot();
    }
}

// Hands `blob` to the browser to save as `filename`.
function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    // The download has taken its own reference by now. Some browsers start it
    // a moment after the click, so the URL is not let go of straight away.
    setTimeout(() => { URL.revokeObjectURL(url); }, 10000);
}

function setupSettingsMenu() {
    syncConsoleState();
    syncExitState();

    // The terminal already shows everything the console dock would, on the
    // screen the dock would have taken a slice of. irrlicht_first_frame()
    // brings the toggle back.
    consoleButton.style.display = terminalActive ? 'none' : '';

    setupUploadDrop();

    // The menu stays open while the player interacts with Luanti, so that the
    // instructions on the multiplayer tab stay visible while being followed.
    // It closes when the gear is pressed again, or Luanti takes control of
    // the mouse.
    document.addEventListener('pointerlockchange', () => {
        if (document.pointerLockElement && settingsShown()) {
            settingsHide();
        }
    });
}

function settingsShown() {
    return settingsMenu && settingsMenu.style.display != 'none';
}

function settingsToggle() {
    coachMarkDismiss();
    if (settingsShown()) {
        settingsHide();
    } else {
        settingsShow();
    }
}

function settingsShow() {
    settingsMenu.style.display = 'block';
    settingsButton.setAttribute('aria-expanded', 'true');
    if (SETTINGS_CONFIRM_TABS.includes(settingsTab)) {
        settingsTab = settingsTabBeforeConfirm;
    }
    if (settingsTab == 'download') {
        listWorlds();
    }
    if (settingsTab == 'disk') {
        diskUsageRefresh();
    }
    syncConsoleState();
    syncExitState();
    refreshOpenState();
}

function settingsHide() {
    settingsMenu.style.display = 'none';
    // DELETE ALL DATA is never left half asked.
    factoryResetStage = 0;
    syncFactoryReset();
    // Nor is replacing a world; and how the last upload went has been seen.
    uploadWorldForget();
    settingsButton.setAttribute('aria-expanded', 'false');
}

// A join code is 16 hex characters. This leaves room to spare.
const JOINCODE_BUF_SIZE = 64;

// Set once emsocket_init() has started the I/O thread. Asking for the join
// code before that would block the browser thread on a reply that never
// comes.
var emsocketStarted = false;

// The join code the proxy issued this instance, along with its address on
// the proxy's network. Empty until the proxy answers. It changes if the
// proxy hands out a new address (after a restart, say), so it is read afresh
// every time the menu opens.
function readJoinCode() {
    if (!emsocketStarted || !emsocket_get_joincode || mtExited) {
        return '';
    }
    const buf = _malloc(JOINCODE_BUF_SIZE);
    try {
        if (emsocket_get_joincode(buf, JOINCODE_BUF_SIZE) != 0) {
            return '';
        }
        return UTF8ToString(buf);
    } finally {
        _free(buf);
    }
}

// What readJoinCode() last returned. It is never shown: it is what asks the
// proxy to open this game to the internet.
var settingsJoinCode = '';

// Where other players connect once this game has been opened to the
// internet, as "<host> <port>", which is also what the copy button copies. Empty until then. The port belongs to the
// assignment the join code came with, so it goes when the join code changes.
var settingsOpenWhere = '';

// True while the proxy is being asked to open the game.
var settingsOpening = false;

function refreshOpenState() {
    const joinCode = readJoinCode();
    if (joinCode != settingsJoinCode) {
        settingsJoinCode = joinCode;
        settingsOpenWhere = '';
        // A new join code comes with a new assignment, and so a new port, if
        // any, with no requests, accepts or blocks carried over.
        joinWatchStop();
    }
    if (!settingsOpening) {
        setOpenStatus('');
    }
    setOpenCopyLabel('Copy');
    syncOpenState();
}

// The multiplayer button opens the game to the internet. Once it is open, the
// button stays pressed, and where other players connect shows under it.
function syncOpenState() {
    const open = (settingsOpenWhere != '');
    settingsOpen.setAttribute('aria-pressed', open ? 'true' : 'false');
    settingsOpenInfo.style.display = open ? 'block' : 'none';
    const [host, port] = settingsOpenWhere.split(' ');
    settingsOpenWhereEl.replaceChildren();
    if (open) {
        for (const [label, value] of [['Address:', host], ['Port:', port]]) {
            const labelEl = document.createElement('span');
            labelEl.textContent = label;
            const valueEl = document.createElement('span');
            valueEl.className = 'settings_open_value';
            valueEl.textContent = value;
            settingsOpenWhereEl.append(labelEl, valueEl);
        }
    }
    settingsOpen.disabled = !open && (settingsJoinCode == '' || settingsOpening);
    settingsUnblock.disabled = !(joinWatch && joinWatch.blocked > 0);
}

// Puts the whole of an element's text in the document selection, so it can be
// copied by hand when the clipboard API is unavailable.
function selectText(element) {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
}

// Copies text shown in `element` to the clipboard, and reports how that went
// through setLabel: 'Copied', or 'Ctrl-C' when the clipboard was refused and
// the text is left selected to be copied by hand.
function copyShownText(element, text, setLabel) {
    // Select it as well, so it can still be copied by hand if the clipboard
    // is refused (navigator.clipboard needs a secure context).
    selectText(element);
    const copied = () => { setLabel('Copied'); };
    const failed = () => { setLabel('Ctrl-C'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(copied, failed);
        return;
    }
    try {
        document.execCommand('copy') ? copied() : failed();
    } catch (err) {
        failed();
    }
}

// How opening the game to the internet is going, under the icons: 'Opening...',
// 'Failed', or '' for nothing to say.
var openStatusTimer = 0;
function setOpenStatus(text) {
    clearTimeout(openStatusTimer);
    settingsOpenStatus.innerText = text;
    settingsOpenStatus.style.display = text ? 'block' : 'none';
    if (text == 'Failed') {
        openStatusTimer = setTimeout(() => { setOpenStatus(''); }, 1500);
    }
}

const COPY_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect x="8" y="2" width="8" height="4" rx="1"/>
  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
</svg>`;

const COPIED_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <polyline points="20 6 9 17 4 12"/>
</svg>`;

// The copy button shows a clipboard, a tick once copied, or "Ctrl-C" when the
// text was only selected, to be copied by hand.
var openCopyLabelTimer = 0;
function setOpenCopyLabel(text) {
    clearTimeout(openCopyLabelTimer);
    if (text == 'Copy') {
        settingsOpenCopy.innerHTML = COPY_ICON;
    } else if (text == 'Copied') {
        settingsOpenCopy.innerHTML = COPIED_ICON;
    } else {
        settingsOpenCopy.innerText = text;
    }
    settingsOpenCopy.title = text;
    if (text != 'Copy') {
        openCopyLabelTimer = setTimeout(() => { setOpenCopyLabel('Copy'); }, 1500);
    }
}

function selectOpenWhere() {
    if (settingsOpenWhere) {
        selectText(settingsOpenWhereEl);
    }
}

function copyOpenWhere() {
    if (settingsOpenWhere) {
        copyShownText(settingsOpenWhereEl, settingsOpenWhere, setOpenCopyLabel);
    }
}

// Asks the proxy to open this game to the internet, so that Luanti
// players anywhere can join it. Once it answers, the button gives way to
// where they connect.
function openToInternet() {
    const joinCode = settingsJoinCode;
    if (!joinCode || settingsOpening || settingsOpenWhere || !mtLauncher) {
        return;
    }
    settingsOpening = true;
    setOpenStatus('Opening...');
    syncOpenState();
    const done = (where, err) => {
        settingsOpening = false;
        if (err) {
            consolePrint(`Could not open the game to the internet: ${err.message}`);
            setOpenStatus('Failed');
        } else {
            setOpenStatus('');
            // The address may have changed while the proxy was answering, and
            // the port would have gone with the old one.
            if (joinCode == settingsJoinCode) {
                settingsOpenWhere = where;
                // From here on, nobody gets in without the host's say.
                joinWatchStart(joinCode);
            }
        }
        syncOpenState();
    };
    requestOpen(mtLauncher.proxyUrl, joinCode).then(
        (where) => { done(where, null); },
        (err) => { done(null, err); });
}

// How long to wait for the proxy to answer OPEN.
const OPEN_TIMEOUT_MS = 10000;

// Asks the proxy to open the game the join code belongs to on a UDP port
// anyone can reach. Resolves with "<host> <port>", the two fields Luanti's
// connect screen asks for. Asking again for the same join code gives the same port.
function requestOpen(proxyUrl, joinCode) {
    return new Promise((resolve, reject) => {
        const ws = new WebSocket(proxyUrl);
        let settled = false;
        const timer = setTimeout(() => {
            settle(null, new Error("The proxy did not answer."));
        }, OPEN_TIMEOUT_MS);
        const settle = (where, err) => {
            if (settled) {
                return;
            }
            settled = true;
            clearTimeout(timer);
            ws.onopen = ws.onerror = ws.onclose = ws.onmessage = null;
            ws.close();
            if (err) {
                reject(err);
            } else {
                resolve(where);
            }
        };
        ws.onopen = () => { ws.send('OPEN ' + joinCode); };
        ws.onerror = () => { settle(null, new Error("Could not reach the proxy.")); };
        ws.onclose = () => { settle(null, new Error("The proxy closed before answering.")); };
        ws.onmessage = (e) => {
            const parts = (typeof e.data === 'string') ? e.data.split(' ') : [];
            if (parts.length == 4 && parts[0] === 'OPEN' && parts[1] === 'OK') {
                const host = parts[2];
                const port = Number(parts[3]);
                if (host && Number.isInteger(port) && port > 0 && port < 65536) {
                    settle(`${host} ${port}`, null);
                    return;
                }
            }
            settle(null, new Error("The proxy refused."));
        };
    });
}

// Once the game is open to the internet, nobody gets in until the host says
// so. The proxy holds back anyone new and raises a join request instead, with
// the name they gave and a rough idea of where they are. The page polls for
// those over one long-lived WebSocket and asks the host about each in turn.

// How often to ask the proxy for join requests.
const JOIN_POLL_MS = 1000;

// How long a poll may go unanswered before the connection is given up on.
const JOIN_ANSWER_TIMEOUT_MS = 10000;

// Reconnect backoff. It starts at the minimum, doubles with every failure,
// and goes back to the minimum once the proxy answers a poll.
const JOIN_RECONNECT_MIN_MS = 1000;
const JOIN_RECONNECT_MAX_MS = 30000;

// How long the buttons of a join request stay disabled after it appears, so
// that a click or keypress meant for the game, or for the request before it,
// cannot answer it by accident.
const JOIN_ARM_MS = 1000;

// What the proxy lets through in a join request. It already checks these;
// anything else is dropped rather than shown.
const JOIN_NAME_RE = /^[A-Za-z0-9_-]{1,20}$/;
const JOIN_MASKED_RE = /^[0-9a-f.:*]{1,32}$/;

// The JoinWatcher for the game that is open now, or null.
var joinWatch = null;

function joinWatchStart(joinCode) {
    if (joinWatch && joinWatch.joinCode == joinCode) {
        return;
    }
    joinWatchStop();
    joinWatch = new JoinWatcher(mtLauncher.proxyUrl, joinCode);
}

function joinWatchStop() {
    if (joinWatch) {
        joinWatch.stop();
        joinWatch = null;
    }
    closeJoinPopup();
}

function clearBlocked() {
    if (joinWatch) {
        joinWatch.unblock();
    }
}

class JoinWatcher {
    constructor(proxyUrl, joinCode) {
        this.proxyUrl = proxyUrl;
        this.joinCode = joinCode;
        this.ws = null;
        this.stopped = false;
        this.pollTimer = 0;
        this.answerTimer = 0;
        // At most one reconnect is ever waiting.
        this.reconnectTimer = 0;
        this.backoff = JOIN_RECONNECT_MIN_MS;
        // How many places the host has blocked, per the proxy.
        this.blocked = 0;
        // Waiting requests, oldest first, as {id, name, masked}.
        this.requests = [];
        // Requests answered here that a poll may still report, because it
        // was answered before the proxy heard the answer.
        this.decided = new Set();
        this.connect();
    }

    connect() {
        if (this.stopped || this.ws) {
            return;
        }
        let ws;
        try {
            ws = new WebSocket(this.proxyUrl);
        } catch (err) {
            this.scheduleReconnect();
            return;
        }
        this.ws = ws;
        ws.onopen = () => { this.poll(); };
        ws.onmessage = (e) => { this.onMessage(e); };
        ws.onerror = ws.onclose = () => { this.lost(ws); };
    }

    // The connection failed or went quiet. Drops it and tries again later.
    lost(ws) {
        if (ws !== this.ws) {
            return;
        }
        ws.onopen = ws.onerror = ws.onclose = ws.onmessage = null;
        ws.close();
        this.ws = null;
        clearTimeout(this.pollTimer);
        this.pollTimer = 0;
        clearTimeout(this.answerTimer);
        this.answerTimer = 0;
        // An answer sent just before the connection went may never have
        // arrived. If so, the request comes back and is asked about again.
        this.decided.clear();
        this.scheduleReconnect();
    }

    scheduleReconnect() {
        if (this.stopped || this.reconnectTimer) {
            return;
        }
        const delay = this.backoff;
        this.backoff = Math.min(this.backoff * 2, JOIN_RECONNECT_MAX_MS);
        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = 0;
            this.connect();
        }, delay);
    }

    send(command) {
        if (!this.ws || this.ws.readyState != WebSocket.OPEN) {
            return false;
        }
        this.ws.send(command);
        return true;
    }

    poll() {
        this.pollTimer = 0;
        if (this.stopped) {
            return;
        }
        if (mtExited) {
            // The game is gone, so there is nothing left to join.
            joinWatchStop();
            return;
        }
        if (!this.send('JOINREQS ' + this.joinCode)) {
            return;
        }
        const ws = this.ws;
        this.answerTimer = setTimeout(() => { this.lost(ws); }, JOIN_ANSWER_TIMEOUT_MS);
    }

    onMessage(e) {
        const parts = (typeof e.data === 'string') ? e.data.split(' ') : [];
        // Replies to JOINDECIDE and JOINUNBLOCK need nothing done. The next
        // poll shows their effect.
        if (parts[0] !== 'JOINREQS') {
            return;
        }
        clearTimeout(this.answerTimer);
        this.answerTimer = 0;
        if (parts[1] === 'FAILED') {
            this.closed();
            return;
        }
        const blocked = Number(parts[2]);
        if (parts[1] !== 'OK' || !Number.isInteger(blocked) || blocked < 0
                || (parts.length - 3) % 3 != 0) {
            this.lost(this.ws);
            return;
        }
        this.backoff = JOIN_RECONNECT_MIN_MS;
        const requests = [];
        for (let i = 3; i < parts.length; i += 3) {
            const [id, name, masked] = parts.slice(i, i + 3);
            if (/^[0-9]{1,20}$/.test(id) && JOIN_NAME_RE.test(name)
                    && JOIN_MASKED_RE.test(masked)) {
                requests.push({ id, name, masked });
            }
        }
        this.requests = requests;
        // Forget answers once the proxy has stopped reporting them.
        for (const id of this.decided) {
            if (!requests.some((r) => r.id === id)) {
                this.decided.delete(id);
            }
        }
        if (this.blocked != blocked) {
            this.blocked = blocked;
            syncOpenState();
        }
        this.showNext();
        this.pollTimer = setTimeout(() => { this.poll(); }, JOIN_POLL_MS);
    }

    // The proxy no longer has this game open: the assignment expired or the
    // proxy restarted. The port it gave out is gone with it.
    closed() {
        consolePrint('The game is no longer open to the internet.');
        const joinCode = this.joinCode;
        joinWatchStop();
        if (joinCode == settingsJoinCode) {
            settingsOpenWhere = '';
            syncOpenState();
        }
    }

    // Puts the oldest unanswered request in front of the host, unless it is
    // already there.
    showNext() {
        const waiting = this.requests.filter((r) => !this.decided.has(r.id));
        if (joinPopup && waiting.some((r) => r.id === joinPopup.request.id)) {
            return;
        }
        closeJoinPopup();
        if (waiting.length > 0) {
            openJoinPopup(this, waiting[0]);
        }
    }

    // Sends the host's answer. Returns false if it could not be sent, in
    // which case the request stays up to be answered again.
    decide(id, decision) {
        if (!this.send(`JOINDECIDE ${this.joinCode} ${id} ${decision}`)) {
            return false;
        }
        this.decided.add(id);
        if (decision === 'BLOCK') {
            this.blocked++;
            syncOpenState();
        }
        this.showNext();
        return true;
    }

    unblock() {
        if (this.send('JOINUNBLOCK ' + this.joinCode)) {
            this.blocked = 0;
            syncOpenState();
        }
    }

    stop() {
        this.stopped = true;
        clearTimeout(this.pollTimer);
        clearTimeout(this.answerTimer);
        clearTimeout(this.reconnectTimer);
        if (this.ws) {
            const ws = this.ws;
            ws.onopen = ws.onerror = ws.onclose = ws.onmessage = null;
            ws.close();
            this.ws = null;
        }
    }
}

const joinCSS = `
/* Lives in #settings_panel, after the menu, so it sits in the top right
   corner under the gear, or under the menu while that is open. */
#luanti_join_panel {
  margin-top: 4px;
  margin-left: auto;
  /* The same width as the menu, so the two line up */
  width: 240px;
  box-sizing: border-box;
  padding: 10px;
  border: 2px solid #a33a3a;
  background-color: white;
  color: black;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4);
  font-family: arial, sans-serif;
  font-size: 13px;
}

#luanti_join_panel p {
  margin: 0 0 8px 0;
  line-height: 1.35;
  /* A long name never pushes the panel wider */
  overflow-wrap: anywhere;
}

#luanti_join_who {
  font-weight: bold;
}

#luanti_join_buttons {
  display: flex;
  gap: 6px;
  margin-top: 10px;
}

#luanti_join_buttons button {
  flex: 1;
  padding: 6px 0;
  font-size: 13px;
  border: 0;
  border-radius: 3px;
  cursor: pointer;
}

#luanti_join_buttons button:disabled {
  opacity: 0.5;
  cursor: default;
}

#luanti_join_accept {
  background-color: #3d7ab5;
  color: #ffffff;
}

#luanti_join_ignore {
  background-color: #d8d8d8;
  color: black;
}

#luanti_join_block {
  background-color: #a33a3a;
  color: #ffffff;
}
`;

// The request on screen, as {panel, request, armTimer}, or null.
var joinPopup = null;

// Asks the host about one join request. Everything from the proxy goes in
// as text, never as markup.
//
// It must not get in the way of someone playing. It sits quietly in the
// corner, leaves the pointer lock alone (the buttons can only be clicked once
// the host frees the mouse themselves), and never takes keyboard focus, so
// every keypress keeps going to the game.
function openJoinPopup(watcher, request) {
    if (!document.getElementById('luanti_join_style')) {
        const style = document.createElement('style');
        style.id = 'luanti_join_style';
        style.innerText = joinCSS;
        document.head.appendChild(style);
    }
    const panel = document.createElement('div');
    panel.id = 'luanti_join_panel';
    // Announced, but not a dialog, since it never takes focus.
    panel.setAttribute('role', 'alert');

    const who = document.createElement('p');
    who.id = 'luanti_join_who';
    who.textContent =
        `User '${request.name}' from ${request.masked} wants access to your server.`;
    const warning = document.createElement('p');
    warning.textContent = 'Only accept connections from people you know. ' +
        'Uninvited guests can grief your world.';

    const buttons = document.createElement('div');
    buttons.id = 'luanti_join_buttons';
    const choices = [
        ['luanti_join_accept', 'Accept', 'ACCEPT'],
        ['luanti_join_ignore', 'Ignore', 'IGNORE'],
        ['luanti_join_block', 'Block', 'BLOCK'],
    ];
    const buttonEls = choices.map(([id, label, decision]) => {
        const button = document.createElement('button');
        button.id = id;
        button.type = 'button';
        button.textContent = label;
        // Disabled until armed. Never focused: out of the tab order, and a
        // click does not move focus either (that is mousedown's default),
        // so neither Enter nor Space can ever answer it, and the game keeps
        // the keyboard after a click.
        button.disabled = true;
        button.tabIndex = -1;
        button.addEventListener('mousedown', (e) => { e.preventDefault(); });
        button.addEventListener('click', () => {
            watcher.decide(request.id, decision);
        });
        buttons.appendChild(button);
        return button;
    });

    panel.append(who, warning, buttons);
    settingsPanel.appendChild(panel);
    const armTimer = setTimeout(() => {
        for (const button of buttonEls) {
            button.disabled = false;
        }
    }, JOIN_ARM_MS);
    joinPopup = { panel, request, armTimer };
}

function closeJoinPopup() {
    if (joinPopup) {
        clearTimeout(joinPopup.armTimer);
        joinPopup.panel.remove();
        joinPopup = null;
    }
}

// Resizing the canvas on every pointermove is expensive, so coalesce into frames.
var geometryPending = false;
function scheduleGeometry() {
    if (geometryPending) {
        return;
    }
    geometryPending = true;
    window.requestAnimationFrame(() => {
        geometryPending = false;
        fixGeometry(true);
    });
}

function setupConsoleSplitter() {
    const splitter = document.getElementById('console_splitter');
    var dragging = false;

    splitter.addEventListener('pointerdown', (e) => {
        dragging = true;
        splitter.setPointerCapture(e.pointerId);
        e.preventDefault(); // Don't start a text selection
    });

    splitter.addEventListener('pointermove', (e) => {
        if (!dragging) {
            return;
        }
        setConsoleWidth(document.documentElement.clientWidth - e.clientX);
        scheduleGeometry();
    });

    const stopDrag = (e) => {
        if (!dragging) {
            return;
        }
        dragging = false;
        splitter.releasePointerCapture(e.pointerId);
        fixGeometry(true);
    };
    splitter.addEventListener('pointerup', stopDrag);
    splitter.addEventListener('pointercancel', stopDrag);
}

// All console printing goes through this function.
// Use 'echo' to avoid double-printing to javascript console.
function consolePrint(text, echo = true) {
    if (echo) {
        console.log(text);
    }
    consoleText.push(text + "\n");
    consoleDirty = true;
    terminalPrintLine(text);
}

var Module = {
    preRun: [],
    postRun: [],
    print: consolePrint,
    canvas: mtCanvas,
    setStatus: function(text) {
        if (text) Module.print('[wasm module status] ' + text);
    },
    totalDependencies: 0,
    monitorRunDependencies: function(left) {
        this.totalDependencies = Math.max(this.totalDependencies, left);
        if (!mtLauncher || !mtLauncher.onprogress) return;
        mtLauncher.onprogress('wasm_module', (this.totalDependencies-left) / this.totalDependencies);
    }
};

Module['printErr'] = Module['print'];

// Custom worker script to direct stdout/stderr to the main thread.
Module['mainScriptUrlOrBlob'] = RELEASE_DIR + '/worker.js';

Module['onFullScreen'] = () => { fixGeometry(); };
window.onerror = function(event) {
    consolePrint('Exception thrown, see JavaScript console');
};

// Before the module is ready there is nothing to tell. callMain() sizes the
// canvas again before main() is called.
function resizeCanvas(width, height) {
    if (irrlicht_resize && !mtExited) {
        irrlicht_resize(width, height);
    }
}

function now() {
    return (new Date()).getTime();
}

// Only allow fixGeometry to be called every 250ms
// Firefox calls this way too often, causing flicker.
var fixGeometryPause = 0;
function fixGeometry(override) {
    if (!override && now() < fixGeometryPause) {
        return;
    }
    fitTerminal();
    // A server-only run has no canvas to size: the terminal has the screen.
    if (terminalMode) {
        return;
    }

    var canvas = mtCanvas;
    var screenX;
    var screenY;

    // Prevent other elements from getting focus. While the terminal covers the
    // canvas, it is the terminal that should have it. The canvas is sized all
    // the same, so that the first frame is drawn at the right size.
    if (!terminalActive) {
        canvas.focus();
    }

    // The console takes its width off the left-hand canvas area.
    if (consoleShown()) {
        setConsoleWidth(consoleWidth); // Re-clamp, in case the window shrank
    }
    var dockWidth = consoleShown() ? consoleWidth : 0;

    var isFullScreen = document.fullscreenElement ? true : false;
    if (isFullScreen) {
        screenX = screen.width - dockWidth;
        screenY = screen.height;
    } else {
        var headerHeight = document.getElementById('header').offsetHeight;
        screenX = document.documentElement.clientWidth - dockWidth;
        screenY = document.documentElement.clientHeight - headerHeight;
    }

    // Size of the viewport (after scaling)
    var realX = screenX;
    var realY = screenY;

    // Keep the canvas in the area left of the console, instead of centered
    // on the full width (which would put it under the console).
    canvasContainer.style.width = `${realX}px`;
    canvasContainer.style.marginLeft = '0';

    // Native canvas resolution
    var dpr = window.devicePixelRatio || 1;
    var resX = Math.floor(dpr * realX);
    var resY = Math.floor(dpr * realY);
    var styleWidth = realX + "px";
    var styleHeight = realY + "px";
    canvas.style.setProperty("width", styleWidth, "important");
    canvas.style.setProperty("height", styleHeight, "important");
    resizeCanvas(resX, resY);
}

function setupResizeHandlers() {
    window.addEventListener('resize', () => { fixGeometry(); });

    // Needed to prevent special keys from triggering browser actions, like
    // F5 causing page reload.
    document.addEventListener('keydown', (e) => {
        // Allow F11 to go full screen
        if (e.code == "F11") {
            // Prevent F11 from propagating, since that is also Luanti's full screen key.
            // If Launti tries to switch to full screen, it messes up the canvas.
            e.stopPropagation();

            // On Firefox, F11 is animated. The window smoothly grows to
            // full screen over several seconds. During this transition, the 'resize'
            // event is triggered hundreds of times. To prevent flickering, have
            // fixGeometry ignore repeated calls, and instead resize every 500ms
            // for 2.5 seconds. By then it should be finished.
            fixGeometryPause = now() + 2000;
            for (var delay = 100; delay <= 2600; delay += 500) {
                setTimeout(() => { fixGeometry(true); }, delay);
            }
            return;
        }
        ignoreBrowserKeys(e);
    });

    document.addEventListener('keyup', (e) => {
        if (e.code == "F11") {
            e.stopPropagation();
        }
    });
}

const BROWSER_IGNORE_KEYS = new Set([
    "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F12",
    "Tab", "Backspace", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
]);

// Prevent the browser from acting on these keys.
function ignoreBrowserKeys(e) {
    if (BROWSER_IGNORE_KEYS.has(e.code)) {
        e.preventDefault();
    }
}

// While the pointer is locked, the browser keeps ESC for itself: it releases
// the lock and never delivers the keydown to the page. Luanti therefore misses
// the keypress that is supposed to open the in-game menu, and the player has to
// press ESC a second time (which does work, because by then the pointer is no
// longer locked).
//
// Fix that by treating an unlock that the game did not ask for as the ESC press
// that was swallowed. The synthetic event goes to the same window listener SDL
// installs, so it travels the normal input path.
const ESC_DEDUPE_MS = 250;

// Timestamps used to keep the real and the synthetic ESC from both getting
// through on browsers that do deliver the keydown. Otherwise the menu would
// open and immediately close again.
var pointerlockExitTime = 0; // last exitPointerLock() by the wasm module
var realEscapeTime = 0;      // last ESC keydown delivered by the browser
var fakeEscapeTime = 0;      // last ESC keydown synthesized here

function setupEscapeHandlers() {
    // Remember unlocks the game asked for (emscripten_exit_pointerlock calls
    // this), so they can be told apart from the user pressing ESC.
    const exitPointerLock = document.exitPointerLock.bind(document);
    document.exitPointerLock = () => {
        if (document.pointerLockElement) {
            pointerlockExitTime = now();
        }
        exitPointerLock();
    };

    // Capture phase, and registered before the wasm module installs its own
    // handlers, so this runs first and can swallow the event if needed.
    window.addEventListener('keydown', (e) => {
        if (e.code != 'Escape' || !e.isTrusted) return;
        realEscapeTime = now();
        if (realEscapeTime - fakeEscapeTime < ESC_DEDUPE_MS) {
            // Luanti already got a synthetic ESC for this unlock.
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    }, true);

    document.addEventListener('pointerlockchange', () => {
        if (document.pointerLockElement) return;
        if (now() - pointerlockExitTime < ESC_DEDUPE_MS) return; // game asked for it
        if (now() - realEscapeTime < ESC_DEDUPE_MS) return; // keydown got through
        sendEscapeKey();
    });

    // Force confirmation if the game is still running. Not while the page is
    // still loading: there is nothing to lose yet, and a page stuck on an
    // error should reload without asking.
    window.addEventListener('beforeunload', (e) => {
        if (mtScheduler.isSet("main_called") && !mtExited) {
            e.preventDefault();
        }
    });
}

function sendEscapeKey() {
    fakeEscapeTime = now();
    const init = {
        key: 'Escape',
        code: 'Escape',
        keyCode: 27,
        which: 27,
        bubbles: true,
        cancelable: true,
    };
    window.dispatchEvent(new KeyboardEvent('keydown', init));
    setTimeout(() => {
        window.dispatchEvent(new KeyboardEvent('keyup', init));
    }, 30);
}

// Emscripten's SDL does not implement clipboard support. So we capture browser
// pastes here and push them into the module ourselves.
//
// The sequence must be handled carefully to prevent Ctrl+V from pasting the
// old state of the clipboard:
//
// - User presses Ctrl+V
// - Capture 'keydown' for Ctrl+V and prevent it from going to SDL. Let the
//   browser's default handler process it.
// - If we're allowed to paste, the browser will generate a 'paste' event
//   with the clipboard contents.
// - Transfer contents to module.
// - Generate synthetic Ctrl+V to trigger Luanti's paste.
//

// How long to wait for the 'paste' event before giving up.
const PASTE_EVENT_TIMEOUT_MS = 150;

var pasteTimer = null;       // waiting for the 'paste' event of a Ctrl+V
var pasteKeyHeld = false;    // the V of a swallowed Ctrl+V is still down
var ignorePasteUntil = 0;    // a 'paste' that lost the race above is stale

// Cmd+V is caught as well. SDL reports it as GUI+V, which Luanti does not
// treat as a paste, so on macOS this is the only thing that makes it work.
function isPasteKey(e) {
    return e.code === 'KeyV' && (e.ctrlKey || e.metaKey) && !e.altKey;
}

// Don't intercept pastes into one of the page's regular fields.
function isEditableTarget(target) {
    if (!target || !target.tagName) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
           target.isContentEditable;
}

// Send `text` to Luanti and generate a synthetic paste event.
function doPaste(text) {
    if (pasteTimer !== null) {
        clearTimeout(pasteTimer);
        pasteTimer = null;
    }
    if (text) {
        const ptr = stringToNewUTF8(text);
        irrlicht_set_clipboard(ptr);
        _free(ptr);
    }
    irrlicht_paste();
}

function setupClipboardHandlers() {
    // There is no Irrlicht device to paste into while the terminal is up (on a
    // server-only run, that is the whole run), and the terminal does its own
    // copy and paste. Checked per event, since the terminal goes away once the
    // game draws.

    // Capture phase, and registered before the wasm module installs its own
    // handlers, so this runs first and can keep the keypress from SDL.
    window.addEventListener('keydown', (e) => {
        if (!e.isTrusted || !isPasteKey(e)) return;
        if (terminalActive) return;
        if (!irrlicht_paste) return; // module isn't up yet
        if (isEditableTarget(e.target)) return;

        // Note there is no preventDefault() here: the default action is what
        // makes the browser deliver the 'paste' event.
        e.stopImmediatePropagation();
        pasteKeyHeld = true;
        if (pasteTimer === null) {
            pasteTimer = setTimeout(() => {
                pasteTimer = null;
                ignorePasteUntil = now() + PASTE_EVENT_TIMEOUT_MS;
                doPaste(null);
            }, PASTE_EVENT_TIMEOUT_MS);
        }
    }, true);

    // The release of a key SDL never saw pressed. Luanti has already had the
    // matching pair from irrlicht_paste().
    window.addEventListener('keyup', (e) => {
        if (!e.isTrusted || !pasteKeyHeld || e.code !== 'KeyV') return;
        pasteKeyHeld = false;
        e.stopImmediatePropagation();
    }, true);

    // Fires for Ctrl+V, and for a paste from the browser's own context menu.
    document.addEventListener('paste', (e) => {
        if (terminalActive) return;
        if (!irrlicht_paste) return;
        if (isEditableTarget(e.target)) return;
        e.preventDefault();
        // The fallback above already pasted for this keypress.
        if (now() < ignorePasteUntil) return;
        doPaste(e.clipboardData ? e.clipboardData.getData('text/plain') : null);
    });
}

// The panel shown while Luanti is starting, in the middle of the terminal, so
// that a first-time visitor knows the scrolling log is the game loading. It
// goes once the game draws its first frame. If the start fails it turns into
// a failure panel with a button to reload, and comes back for that even if
// the player had closed it.
//
// Where the start has got to:
//   starting  still loading
//   done      the game is up, or Luanti has exited (the restart panel's turn)
//   failed    the start failed and the panel says so
var startState = 'starting';

const startHTML = `
  <button id="luanti_start_close" type="button" title="Close"
          aria-label="Close">&times;</button>
  <div id="luanti_start_spinner" aria-hidden="true"></div>
  <div id="luanti_start_failmark" aria-hidden="true">!</div>
  <h2 id="luanti_start_title">Starting Luanti...</h2>
  <button id="luanti_start_retry" type="button">Retry</button>
`;

// Adds the style the start and restart panels share, once.
function addPanelStyle() {
    if (!document.getElementById('luanti_restart_style')) {
        const style = document.createElement('style');
        style.id = 'luanti_restart_style';
        style.innerText = restartCSS;
        document.head.appendChild(style);
    }
}

// Puts the panel up, unless it is up already. Called by the launcher once the
// page is set up, and again by startFailed().
function showStartPanel() {
    if (document.getElementById('luanti_start_panel')) {
        return;
    }
    addPanelStyle();
    const panel = document.createElement('div');
    panel.id = 'luanti_start_panel';
    panel.setAttribute('role', 'status');
    panel.setAttribute('aria-labelledby', 'luanti_start_title');
    panel.innerHTML = startHTML;
    document.body.appendChild(panel);
    document.getElementById('luanti_start_close')
        .addEventListener('click', () => panel.remove());
    document.getElementById('luanti_start_retry')
        .addEventListener('click', () => window.location.reload());
}

// The start went through: the game is on screen (or, in server mode, running).
function startSucceeded() {
    if (startState != 'starting') {
        return;
    }
    startState = 'done';
    document.getElementById('luanti_start_panel')?.remove();
}

// The start failed. `busy` if it was because another window has the saved
// games open. Puts the panel back if it had been closed.
function startFailed(busy) {
    if (startState != 'starting') {
        return;
    }
    startState = 'failed';
    showStartPanel();
    const panel = document.getElementById('luanti_start_panel');
    panel.classList.add('luanti_failed');
    panel.setAttribute('role', 'alertdialog');
    document.getElementById('luanti_start_title').innerText = busy
        ? 'Luanti is open in another browser window'
        : 'Failed to start Luanti';
    document.getElementById('luanti_start_retry').focus();
}

// The panel shown once Luanti has exited, offering to start it again. It
// floats in the middle of the terminal without dimming it, so the end of the
// log (often the reason it exited) stays readable around it.
// The start panel (see showStartPanel()) shares the restart panel's look.
const restartCSS = `
#luanti_restart_panel, #luanti_start_panel {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  /* Above the terminal, the console dock and the settings panel */
  z-index: 1000;
  box-sizing: border-box;
  width: 360px;
  max-width: calc(100% - 32px);
  padding: 28px 28px 28px 28px;
  border: 1px solid #5a6064;
  border-radius: 8px;
  background-color: #2b2f31;
  color: #e8e8e8;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.6);
  font-family: arial, sans-serif;
  text-align: center;
}

#luanti_restart_panel h2, #luanti_start_panel h2 {
  margin: 0;
  font-size: 20px;
  font-weight: bold;
}

#luanti_restart_message {
  margin: 16px 0 0 0;
  line-height: 1.4;
}

#luanti_restart_button, #luanti_start_retry {
  margin-top: 20px;
  min-width: 200px;
  padding: 14px 24px;
  font-size: 18px;
  font-weight: bold;
  border: 0;
  border-radius: 6px;
  background-color: #3d7ab5;
  color: #ffffff;
  cursor: pointer;
}

#luanti_restart_button:hover, #luanti_start_retry:hover {
  background-color: #4a8bc8;
}

#luanti_restart_close, #luanti_start_close {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  appearance: none;
  -webkit-appearance: none;
  background-color: transparent;
  color: #b0b0b0;
  font-size: 22px;
  line-height: 30px;
  cursor: pointer;
}

#luanti_restart_close:hover, #luanti_start_close:hover {
  background-color: #4a4f52;
  color: #ffffff;
}

/* While starting, a spinner over the title. On failure, a red mark in its
   place, and the retry button. */
#luanti_start_spinner {
  width: 32px;
  height: 32px;
  margin: 0 auto 16px auto;
  box-sizing: border-box;
  border: 4px solid #4a4f52;
  border-top-color: #3d7ab5;
  border-radius: 50%;
  animation: luanti_spin 0.9s linear infinite;
}

@keyframes luanti_spin {
  to { transform: rotate(360deg); }
}

#luanti_start_failmark {
  display: none;
  width: 40px;
  height: 40px;
  margin: 0 auto 14px auto;
  border-radius: 50%;
  background-color: #d03a3a;
  color: #ffffff;
  font-size: 28px;
  font-weight: bold;
  line-height: 40px;
}

#luanti_start_retry {
  display: none;
}

#luanti_start_panel.luanti_failed {
  border-color: #d03a3a;
}

#luanti_start_panel.luanti_failed #luanti_start_spinner {
  display: none;
}

#luanti_start_panel.luanti_failed #luanti_start_failmark,
#luanti_start_panel.luanti_failed #luanti_start_retry {
  display: block;
}

#luanti_start_panel.luanti_failed #luanti_start_retry {
  margin-left: auto;
  margin-right: auto;
}
`;

const restartHTML = `
  <button id="luanti_restart_close" type="button" title="Close"
          aria-label="Close">&times;</button>
  <h2 id="luanti_restart_title"></h2>
  <p id="luanti_restart_message"></p>
  <button id="luanti_restart_button" type="button">Restart Luanti</button>
`;

// Puts up the restart panel. Restarting reloads the page; the close button
// just takes the panel away, leaving the terminal as it was.
function showRestartPanel() {
    showExitPanel('Luanti has exited', '', true);
}

// The panel shown once Luanti is over: a title, and a message if there is
// one. With `restart`, the buttons to restart and to close it as well;
// without, it stays up, as the page has nothing left to offer.
function showExitPanel(title, message, restart) {
    if (document.getElementById('luanti_restart_panel')) {
        return;
    }
    // Luanti is over, so the start is too, whichever way it went.
    startState = 'done';
    document.getElementById('luanti_start_panel')?.remove();
    addPanelStyle();
    const panel = document.createElement('div');
    panel.id = 'luanti_restart_panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'luanti_restart_title');
    panel.innerHTML = restartHTML;
    document.body.appendChild(panel);
    document.getElementById('luanti_restart_title').innerText = title;
    const messageEl = document.getElementById('luanti_restart_message');
    messageEl.innerText = message;
    messageEl.style.display = message ? '' : 'none';
    if (!restart) {
        document.getElementById('luanti_restart_close').remove();
        document.getElementById('luanti_restart_button').remove();
        return;
    }

    document.getElementById('luanti_restart_close')
        .addEventListener('click', () => panel.remove());
    const restartButton = document.getElementById('luanti_restart_button');
    restartButton.addEventListener('click', () => window.location.reload());
    restartButton.focus();
}

class LuantiArgs {
    constructor() {
        this.go = false;
        this.server = false;
        this.name = '';
        this.password = '';
        this.gameid = '';
        this.address = '';
        this.port = '';
        this.world = '';
        this.packs = [];
        this.extra = [];
    }

    toArray() {
        const args = [];
        if (this.go) args.push('--go');
        if (this.server) args.push('--server');
        if (this.name) args.push('--name', this.name);
        if (this.password) args.push('--password', this.password);
        if (this.gameid) args.push('--gameid', this.gameid);
        if (this.address) args.push('--address', this.address);
        if (this.port) args.push('--port', this.port.toString());
        if (this.world) args.push('--world', this.world);
        args.push(...this.extra);
        return args;
    }

    static fromQueryString(qs) {
        const r = new LuantiArgs();
        const params = new URLSearchParams(qs);
        if (params.has('go')) r.go = true;
        if (params.has('server')) r.server = true;
        if (params.has('name')) r.name = params.get('name');
        if (params.has('password')) r.password = params.get('password');
        if (params.has('gameid')) r.gameid = params.get('gameid');
        if (params.has('address')) r.address = params.get('address');
        if (params.has('port')) r.port = parseInt(params.get('port'));
        if (params.has('world')) r.world = params.get('world');
        if (r.gameid && r.gameid != 'base') {
            r.packs.push(r.gameid);
        }
        if (params.has('packs')) {
            params.get('packs').split(',').forEach(p => {
                if (!r.packs.includes(p)) {
                    r.packs.push(p);
                }
            });
        }
        if (params.has('extra')) {
            r.extra = params.get('extra').split(',');
        }
        return r;
    }
}

// Persistent storage
//
// With persistent storage the whole /luanti tree survives a reload: worlds,
// minetest.conf, the cache and anything installed from ContentDB. The wasm
// module does file operations, so the page never touches OPFS itself, apart
// from the lock of the 'opfs' mode (StorageLock).
//
// Packs are downloaded and unpacked on every run, over whatever an earlier run
// left there. They are served immutable, so the download is usually cached.

// The file the lock that keeps two windows apart is taken on, in 'opfs' mode.
// Nothing reads or writes it; it exists only to be locked. See StorageLock.
const LOCK_FILE = 'luanti/.lockfile';

// Handing persistent storage over from one page to the next. A page lets go of
// it (the volume's files, or the lock in 'opfs' mode) by ending the worker
// that holds it, and the browser closes the handles some time after that: on
// a reload, often after the new page has already tried to open them. So a page
// that lets go writes down when it started to, and a page that finds the
// storage held keeps trying for STORAGE_HANDOVER_MS if that was less than
// STORAGE_HANDOVER_MS ago. If not, a window still running Luanti has it, and
// there is no point waiting.
const STORAGE_RELEASED_KEY = 'luanti_storage_released';
const STORAGE_HANDOVER_MS = 5000;

// Called by a page that holds persistent storage as it starts to let go.
function noteStorageReleased() {
    try {
        localStorage.setItem(STORAGE_RELEASED_KEY, String(Date.now()));
    } catch (err) {
        // Without localStorage, a reload may find the storage still held.
    }
}

// How long to keep trying to open persistent storage that is held, once it is
// found to be.
function storageRetryMs() {
    let released = 0;
    try {
        released = Number(localStorage.getItem(STORAGE_RELEASED_KEY)) || 0;
    } catch (err) {
        return 0;
    }
    const age = Date.now() - released;
    return (released > 0 && age >= 0 && age < STORAGE_HANDOVER_MS) ? STORAGE_HANDOVER_MS : 0;
}

// A minetest.conf key and value as the module's parser reads them: one line
// each, and nothing that would look like the start of another entry.
function confPair(key, value) {
    key = key.toString().trim();
    value = value.toString();
    if (key === '' || key.includes('=') || key[0] === '#' ||
            /[\r\n]/.test(key) || /[\r\n]/.test(value)) {
        throw new Error(`Invalid minetest.conf entry: ${key}`);
    }
    return [key, value];
}

// The pack name is inserted into a URL for download. Make sure it is safe.
function validPackName(name) {
    return /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,63}$/.test(name);
}

// In 'opfs' mode, only one browser window at a time can run Luanti from
// persistent storage, or else corruption may occur. So this lock is held for
// as long as the window is using it. ('volume' mode needs none: the volume's
// device worker holds exclusive handles on the volume's files. 'memory' mode
// shares nothing.)
class StorageLock {
    #worker = null;
    #held = false;

    // Returns true on success, false if another window is holding the lock.
    // Throws if the lock worker could not be loaded.
    async acquire() {
        if (this.#held) {
            return true;
        }
        const reply = await this.#ask({ cmd: 'lock', path: LOCK_FILE });
        if (reply.ok) {
            this.#held = true;
            return true;
        }
        if (reply.error == 'NoModificationAllowedError' ||
            reply.error == 'InvalidStateError') {
            return false;
        }
        consolePrint(`Could not lock persistent storage: ${reply.error}`);
        return true;
    }

    release() {
        if (this.#held) {
            noteStorageReleased();
        }
        if (this.#worker) {
            // Ending the worker releases the handle, and still works while the
            // page is being torn down.
            this.#worker.terminate();
            this.#worker = null;
        }
        this.#held = false;
    }

    // Sends one command to the worker and waits for the answer to that command.
    #ask(msg) {
        if (!this.#worker) {
            // The plain constructor: the wrapper at the top of this file is
            // there for the module's own workers.
            this.#worker = new NativeWorker(RELEASE_DIR + '/lockworker.js');
        }
        const worker = this.#worker;
        return new Promise((resolve, reject) => {
            const done = (fn, arg) => {
                worker.removeEventListener('message', onMessage);
                worker.removeEventListener('error', onError);
                fn(arg);
            };
            const onMessage = (event) => {
                if (event.data && event.data.cmd == msg.cmd) {
                    done(resolve, event.data);
                }
            };
            const onError = () => {
                // A worker that could not be loaded is no use for the next
                // question either.
                worker.terminate();
                if (this.#worker === worker) {
                    this.#worker = null;
                }
                done(reject, new Error(`${RELEASE_DIR}/lockworker.js failed to load`));
            };
            worker.addEventListener('message', onMessage);
            worker.addEventListener('error', onError);
            worker.postMessage(msg);
        });
    }
}

class LuantiLauncher {
    // Set once the storage probe has started, after which the storage mode
    // can no longer be changed.
    #storageProbeStarted = false;

    // In 'opfs' mode, held for as long as this window is the one running the
    // game. Unused in the other modes.
    #lock = new StorageLock();

    // Takes over the page: the body is replaced with the full-window terminal,
    // with the canvas under it, and the wasm module starts loading.
    constructor() {
        if (mtLauncher !== null) {
            throw new Error("There can be only one launcher");
        }
        mtLauncher = this;
        this.args = null;
        this.onprogress = null; // function(name, percent done)
        this.onerror = null; // function(message)
        this.onexit = null; // function(status) when main() returns
        this.addedPacks = new Set();
        this.proxyUrl = "wss://luanti.dustlabs.io:7777/";
        this.proxyWtUrl = "https://luanti.dustlabs.io:7770/";
        // See setPeers().
        this.proxyPeers = [];
        this.conf = new Map();
        this.confOverrides = new Map();
        // 'memory' | 'opfs' | 'volume'. See setStorage().
        this.storageMode = 'volume';
        this.storageFailed = false;
        // Set once the wasm module has mounted persistent storage at /luanti.
        this.storageActive = false;

        // The lock would go away on its own when the page is destroyed, but doing it
        // here makes it happen sooner.
        window.addEventListener('pagehide', (event) => {
            if (!event.persisted && this.#holdsVolume()) {
                // Before the commit, which can take a while: the page is
                // letting go from here on. See STORAGE_HANDOVER_MS.
                noteStorageReleased();
            }
            this.#syncVolume();
            if (!event.persisted) {
                // The device worker would otherwise keep the volume's files
                // open until this document is destroyed, and a reloaded page
                // could not open them. Terminating still lets go of them
                // asynchronously, which the next page allows for by retrying.
                this.closeVolume();
                this.#lock.release();
            }
        });
        // A hidden tab may be discarded without ever seeing pagehide, so the
        // volume's pending writes are committed as soon as it is hidden.
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState == 'hidden') {
                this.#syncVolume();
            }
        });

        activateBody();
        showStartPanel();
        startTerminal().catch((err) => {
            consolePrint(`Could not start the terminal: ${err.message}`);
        });

        // The probe runs from the scheduler, on the next animation frame, so
        // that setStorage() can still be called right after the constructor.
        mtScheduler.addCondition("storageProbed", () => {
            this.#storageProbeStarted = true;
            this.#probeStorage();
        });

        mtScheduler.addCondition("wasmReady", loadWasm);
        mtScheduler.addCondition("fsReady", initFs, ['wasmReady', 'storageProbed']);
        mtScheduler.addCondition("launch_called");
        mtScheduler.addCondition("ready", () => mtScheduler.setCondition("ready"), ['fsReady']);
        mtScheduler.addCondition("main_called", callMain, ['ready', 'launch_called']);
        this.addPack('base');
        this.addPack('certs');
    }

    // Chooses where /luanti lives. Must be called straight after the
    // constructor, before the page returns to the event loop:
    //   'volume'  persistent, every file inside one OPFS file (the default)
    //   'opfs'    persistent, one OPFS file for every file
    //   'memory'  nothing is kept after the page closes
    // If persistent storage turns out to be unusable, the launcher stops and
    // says so through onerror, rather than carrying on without it.
    setStorage(mode) {
        if (!(mode in STORAGE_MODES)) {
            throw new Error(`Invalid storage mode: ${mode}`);
        }
        if (this.#storageProbeStarted) {
            throw new Error("setStorage() must be called right after the launcher is created");
        }
        this.storageMode = mode;
    }

    // Stops everything with an error the player gets to see. Called before
    // the probe has run, it keeps the storage from ever being set up. `busy`
    // if the storage is in use by another window.
    failStorage(message, busy = false) {
        if (this.storageFailed) {
            return;
        }
        this.storageFailed = true;
        consolePrint(message);
        if (this.onerror) {
            this.onerror(message);
        }
        startFailed(busy);
    }

    // Everything that has to happen before the module is asked to mount
    // /luanti. Only 'opfs' mode has anything to do: take the window lock.
    async #probeStorage() {
        if (this.storageFailed) {
            return;
        }
        if (this.storageMode == 'opfs') {
            // A reloaded page may get here before the old page's lock worker
            // has let go of the lock. See STORAGE_HANDOVER_MS.
            let deadline = null;
            let delay = 25;
            for (;;) {
                let locked;
                try {
                    locked = await this.#lock.acquire();
                } catch (err) {
                    this.failStorage(`Could not lock persistent storage: ${err.message}`);
                    return;
                }
                if (locked) {
                    break;
                }
                if (deadline === null) {
                    deadline = performance.now() + storageRetryMs();
                }
                if (performance.now() >= deadline) {
                    this.failStorage("Persistent storage is in use by another window. " +
                                     "Close it and reload this page.", true);
                    return;
                }
                await new Promise((resolve) => setTimeout(resolve,
                    Math.min(delay, Math.max(0, deadline - performance.now()))));
                delay = Math.min(delay * 2, 500);
            }
        }
        mtScheduler.setCondition("storageProbed");
    }

    // Commits the volume's pending writes, if there is a volume. Not after
    // exit: emloop_exited() made the last commit, and the module's threads are
    // gone, one of them possibly still holding the volume's lock.
    #syncVolume() {
        if (this.storageMode == 'volume' && this.storageActive && !mtExited &&
            typeof Module._volume_sync === 'function') {
            Module._volume_sync();
        }
    }

    // True once launch() has been called. No packs can be added after that:
    // the module is running Luanti, or is about to be.
    isLaunched() {
        return mtScheduler.isSet("launch_called");
    }

    // Ask the browser not to evict the saved worlds. Chrome decides silently
    // from site engagement; Firefox prompts, so call this from a click handler.
    async requestPersistence() {
        if (!navigator.storage || !navigator.storage.persist) {
            return false;
        }
        try {
            return await navigator.storage.persist();
        } catch (err) {
            return false;
        }
    }

    // url is the proxy's WebSocket URL (wss://). wtUrl is its WebTransport
    // URL (https://), which is preferred when the browser supports it and the
    // proxy answers over it, with the WebSocket as the fallback. Leave wtUrl
    // out to use only the WebSocket.
    setProxy(url, wtUrl) {
        this.proxyUrl = url;
        this.proxyWtUrl = wtUrl || "";
    }

    // The proxies a game can be opened to the internet on, as an array of
    // {ws, wt, ips}: each one's WebSocket URL, WebTransport URL, and IP
    // addresses. Joining a game open on one of them connects to it directly,
    // whichever proxy was given to setProxy(), so that the host sees where
    // the player really is.
    setPeers(peers) {
        this.proxyPeers = peers;
    }

    // Set a key/value pair in minetest.conf
    // Overrides previous values of the same key.
    //
    // These are applied as defaults: with persistent storage a key the player
    // has since changed in-game keeps its saved value.
    setConf(key, value) {
        const [k, v] = confPair(key, value);
        this.conf.set(k, v);
    }

    // Set a key/value pair in minetest.conf, replacing what is saved there.
    //
    // For the settings the launcher is the authority on rather than the
    // player, such as which game the main menu should open with.
    overrideConf(key, value) {
        const [k, v] = confPair(key, value);
        this.confOverrides.set(k, v);
    }

    #renderConf(conf) {
        let lines = [];
        for (const [k, v] of conf.entries()) {
            lines.push(`${k} = ${v}\n`);
        }
        return lines.join('');
    }

    // Sets language in minetest.conf. Unless `override` is set, this is only a
    // default: a language minetest.conf already has, such as one the player
    // picked in-game, is left alone.
    setLang(lang, override = false) {
        if (!SUPPORTED_LANGUAGES_MAP.has(lang)) {
            alert(`Invalid code in setLang: ${lang}`);
        }
        if (override) {
            this.overrideConf("language", lang);
        } else {
            this.setConf("language", lang);
        }
    }

    addPacks(packs) {
        for (const pack of packs) {
            this.addPack(pack);
        }
    }

    // Download `name` and unpack it into /luanti, over whatever is there.
    // main() is not called until every added pack has been unpacked.
    async addPack(name) {
        if (mtScheduler.isSet("launch_called")) {
            throw new Error("Cannot add packs after launch");
        }
        if (this.addedPacks.has(name))
            return;
        if (!validPackName(name)) {
            throw new Error(`Invalid pack name: ${name}`);
        }
        this.addedPacks.add(name);

        const fetchedCond = "fetched:" + name;
        const installedCond = "installed:" + name;
        const packUrl = PACKS_DIR + '/' + name + '.pack';

        let chunks = [];
        let received = 0;
        // This is done here instead of at the bottom, because it needs to
        // be delayed until after the 'fsReady' condition.
        // TODO: Add the ability to `await` a condition instead.
        const installPack = () => {
            const data = _malloc(received);
            let offset = 0;
            for (const arr of chunks) {
                HEAPU8.set(arr, data + offset);
                offset += arr.byteLength;
            }
            chunks = [];
            if (this.onprogress) {
                this.onprogress(`download:${name}`, 1.0);
                this.onprogress(`install:${name}`, 0.0);
            }
            const namePtr = stringToNewUTF8(name);
            // Takes ownership of `data`. Unpacking happens on the worker that
            // runs main(), and reports back through emloop_pack_installed().
            emloop_install_pack(namePtr, data, received);
            _free(namePtr);
            mtScheduler.setCondition(installedCond);
        };
        mtScheduler.addCondition(fetchedCond, null);
        mtScheduler.addCondition(installedCond, installPack, ["fsReady", fetchedCond]);
        mtScheduler.addDep("main_called", installedCond);

        let resp;
        try {
            resp = await fetch(packUrl);
            if (!resp.ok) {
                // Whatever the server sent instead is not a pack.
                throw new Error(`${packUrl}: HTTP ${resp.status}`);
            }
        } catch (err) {
            // Leave nothing waiting on a pack that is not coming, so that the
            // rest of the page keeps working and adding it again retries.
            this.addedPacks.delete(name);
            mtScheduler.removeCondition(fetchedCond);
            mtScheduler.removeCondition(installedCond);
            if (this.onerror) {
                this.onerror(`${err}`);
            } else {
                alert(`Error while loading ${packUrl}. Please refresh page`);
            }
            // Only counts while starting: a pack added later failing leaves
            // the game running.
            startFailed(false);
            throw new Error(`${err}`);
        }
        // This could be null if the header is missing
        var contentLength = resp.headers.get('Content-Length');
        if (contentLength) {
            contentLength = parseInt(contentLength);
            updateProgressBar(0, contentLength);
        }
        let reader = resp.body.getReader();
        while (true) {
            const {done, value} = await reader.read();
            if (done) {
                break;
            }
            chunks.push(value);
            received += value.byteLength;
            if (contentLength) {
                updateProgressBar(value.byteLength, 0);
                if (this.onprogress) {
                    this.onprogress(`download:${name}`, received / contentLength);
                }
            }
        }
        mtScheduler.setCondition(fetchedCond);
    }

    // Start luanti.exe <args>. May be called straight after the constructor:
    // main() is called once the module is ready and every pack is installed.
    launch(args) {
        if (!(args instanceof LuantiArgs)) {
            throw new Error("launch called without LuantiArgs");
        }
        if (this.isLaunched()) {
            throw new Error("launch called twice");
        }
        this.args = args;
        // A server has no game window, so the terminal stays up for the
        // whole run, and the canvas is never shown.
        terminalMode = this.args.server;
        if (terminalMode) {
            canvasContainer.style.display = 'none';
        }
        // Start asynchronously loading the packs.
        if (this.args.gameid) {
            this.addPack(this.args.gameid);
        }
        this.addPacks(this.args.packs);
        mtScheduler.setCondition("launch_called");
    }

    // Called when Luanti exits, while the module's threads are still there.
    releaseStorageLock() {
        if (this.storageMode == 'volume') {
            this.#syncVolume();
            // Nothing uses the volume once Luanti has exited (mtExited keeps
            // every call out of the module), so the device worker can let go
            // of its files now, and a reload from the exit panel finds them
            // free. After this returns, once the runtime has shut down and no
            // thread can be waiting on the worker.
            setTimeout(() => this.closeVolume(), 0);
            return;
        }
        this.#lock.release();
    }

    // Whether this page has the volume's files open.
    #holdsVolume() {
        return this.storageMode == 'volume' && this.storageActive && !!this.volumeWorker;
    }

    // Ends the volume's device worker, which lets go of the volume's files.
    // Nothing may use the volume after this.
    closeVolume() {
        if (!this.volumeWorker) {
            return;
        }
        if (this.#holdsVolume()) {
            noteStorageReleased();
        }
        this.volumeWorker.terminate();
        this.volumeWorker = null;
    }

    // Internal. Called by callMain(), once the module is ready and every pack
    // is installed, just before main() is. Work posted to the module runs in
    // order, so the settings are merged into minetest.conf after the packs
    // have been unpacked.
    prepareMain() {
        if (this.storageActive) {
            // Without this the saved worlds are only kept on a best-effort
            // basis and the browser may evict them. Some browsers may show a
            // prompt here.
            this.requestPersistence();
        }
        if (this.conf.size > 0 || this.confOverrides.size > 0) {
            const defaults = this.#renderConf(this.conf);
            const overrides = this.#renderConf(this.confOverrides);
            console.log("minetest.conf defaults: ", defaults);
            console.log("minetest.conf overrides: ", overrides);
            const defaultsBuf = stringToNewUTF8(defaults);
            const overridesBuf = stringToNewUTF8(overrides);
            emloop_set_conf(defaultsBuf, overridesBuf);
            _free(defaultsBuf);
            _free(overridesBuf);
        }
        // Setup emsocket
        // TODO: emsocket should export the helpers for this
        emsocket_init();
        emsocketStarted = true;
        const proxyBuf = stringToNewUTF8(this.proxyUrl);
        const proxyWtBuf = stringToNewUTF8(this.proxyWtUrl);
        emsocket_set_proxy(proxyBuf, proxyWtBuf);
        _free(proxyBuf);
        _free(proxyWtBuf);
        const peersBuf = stringToNewUTF8(JSON.stringify(this.proxyPeers));
        emsocket_set_peers(peersBuf);
        _free(peersBuf);
    }
}

// Pulled from builtin/mainmenu/settings/dlg_settings.lua
const SUPPORTED_LANGUAGES = [
	['be', "Беларуская [be]"],
	['bg', "Български [bg]"],
	['ca', "Català [ca]"],
	['cs', "Česky [cs]"],
	['cy', "Cymraeg [cy]"],
	['da', "Dansk [da]"],
	['de', "Deutsch [de]"],
	['el', "Ελληνικά [el]"],
	['en', "English [en]"],
	['eo', "Esperanto [eo]"],
	['es', "Español [es]"],
	['et', "Eesti [et]"],
	['eu', "Euskara [eu]"],
	['fi', "Suomi [fi]"],
	['fil', "Wikang Filipino [fil]"],
	['fr', "Français [fr]"],
	['gd', "Gàidhlig [gd]"],
	['gl', "Galego [gl]"],
	['hu', "Magyar [hu]"],
	['id', "Bahasa Indonesia [id]"],
	['it', "Italiano [it]"],
	['ja', "日本語 [ja]"],
	['jbo', "Lojban [jbo]"],
	['kk', "Қазақша [kk]"],
	['ko', "한국어 [ko]"],
	['ky', "Kırgızca / Кыргызча [ky]"],
	['lt', "Lietuvių [lt]"],
	['lv', "Latviešu [lv]"],
	['mn', "Монгол [mn]"],
	['mr', "मराठी [mr]"],
	['ms', "Bahasa Melayu [ms]"],
	['nb', "Norsk Bokmål [nb]"],
	['nl', "Nederlands [nl]"],
	['nn', "Norsk Nynorsk [nn]"],
	['oc', "Occitan [oc]"],
	['pl', "Polski [pl]"],
	['pt', "Português [pt]"],
	['pt_BR', "Português do Brasil [pt_BR]"],
	['ro', "Română [ro]"],
	['ru', "Русский [ru]"],
	['sk', "Slovenčina [sk]"],
	['sl', "Slovenščina [sl]"],
	['sr_Cyrl', "Српски [sr_Cyrl]"],
	['sr_Latn', "Srpski (Latinica) [sr_Latn]"],
	['sv', "Svenska [sv]"],
	['sw', "Kiswahili [sw]"],
	['tr', "Türkçe [tr]"],
	['tt', "Tatarça [tt]"],
	['uk', "Українська [uk]"],
	['vi', "Tiếng Việt [vi]"],
	['zh_CN', "中文 (简体) [zh_CN]"],
	['zh_TW', "正體中文 (繁體) [zh_TW]"],
];

const SUPPORTED_LANGUAGES_MAP = new Map(SUPPORTED_LANGUAGES);

// The default for this visit, worked out once: the pages ask for it more than
// once now, and a bad ?lang= parameter is only worth complaining about once.
let defaultLanguage = null;

function getDefaultLanguage() {
    if (defaultLanguage === null) {
        defaultLanguage = findDefaultLanguage();
    }
    return defaultLanguage;
}

function findDefaultLanguage() {
    const url_params = new URLSearchParams(window.location.search);
    if (url_params.has("lang")) {
        const lang = url_params.get("lang");
        if (SUPPORTED_LANGUAGES_MAP.has(lang)) {
            return lang;
        }
        alert(`Invalid lang parameter: ${lang}`);
        return 'en';
    }

    const fuzzy = [];
    for (let candidate of navigator.languages) {
        candidate = candidate.replaceAll('-', '_');

        if (SUPPORTED_LANGUAGES_MAP.has(candidate)) {
            return candidate;
        }

        // Try stripping off the country code
        const parts = candidate.split('_');
        if (parts.length > 2) {
            const rcandidate = parts.slice(0, 2).join('_');
            if (SUPPORTED_LANGUAGES_MAP.has(rcandidate)) {
                return rcandidate;
            }
        }

        // Try just matching the language code
        if (parts.length > 1) {
            if (SUPPORTED_LANGUAGES_MAP.has(parts[0])) {
                return parts[0];
            }
        }

        // Try fuzzy match (ignore country code of both)
        for (let entry of SUPPORTED_LANGUAGES) {
            if (entry[0].split('_')[0] == parts[0]) {
                fuzzy.push(entry[0]);
            }
        }
    }

    if (fuzzy.length > 0) {
        return fuzzy[0];
    }

    return 'en';
}
