const { app, BrowserWindow, Menu, Tray, Notification, nativeImage, nativeTheme, shell, ipcMain, globalShortcut, screen } = require('electron');
const { execFile } = require('child_process');
const path = require('path');

let win = null;
let tray = null;

// Web links open in Google Chrome when it is installed, otherwise in the system's default browser.
function chromePath() {
  const fs = require('fs');
  const roots = [process.env['ProgramFiles'], process.env['ProgramFiles(x86)'], process.env['LOCALAPPDATA']].filter(Boolean);
  for (const r of roots) {
    const p = path.join(r, 'Google', 'Chrome', 'Application', 'chrome.exe');
    if (fs.existsSync(p)) return p;
  }
  return null;
}
function openLink(url) {
  if (/^https?:\/\//i.test(url) && process.platform === 'win32') {
    const chrome = chromePath();
    if (chrome) {
      execFile(chrome, [url], (err) => { if (err) shell.openExternal(url); });
      return;
    }
  }
  shell.openExternal(url);
}
let quitting = false;

// Needed on Windows so desktop notifications show the app's name.
app.setAppUserModelId('com.peekaboo.app');

// The app only loads its own local files, so it does not need Chromium's disk caches. When a second copy starts (for example
// `npm start` while the installed .exe is running) the first copy holds those cache folders open, and Windows answers
// "Unable to move the cache: Access is denied". Keeping the caches in memory avoids that error.
app.commandLine.appendSwitch('disable-http-cache');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.setPath('userData', require('path').join(app.getPath('appData'), 'Notes')); // keep existing notes after the rename

// Developer settings for the AI writing help live in a .env file (see .env.example).
// It is read from the app folder, then from next to the portable .exe, which wins.
// The user only ever types their own Groq API key; the model and address come from here.
function readEnv() {
  const fs = require('fs');
  const out = {};
  const dirs = [__dirname, process.env.PORTABLE_EXECUTABLE_DIR].filter(Boolean);
  for (const d of dirs) {
    let txt = '';
    try { txt = fs.readFileSync(path.join(d, '.env'), 'utf8'); } catch (e) { continue; }
    txt.split(/\r?\n/).forEach((line) => {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!m || m[1].charAt(0) === '#') return;
      out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    });
  }
  return out;
}
ipcMain.handle('ai-config', () => {
  const env = readEnv();
  return { model: env.GROQ_MODEL || '', base: env.GROQ_BASE_URL || '' };
});

// Ask panel: opens ChatGPT, Claude, Gemini or Perplexity in Chrome (falls back to the default browser) (only these four sites are allowed).
// Headless CLI: the question goes to the Claude Code CLI installed on this computer (claude -p) and the answer comes back
// into the app. The text goes in through stdin and only fixed arguments are used, so nothing typed can become a command.
const CLI_ASK = {
  claude: { cmd: 'claude', args: ['-p', '--output-format', 'text', '--no-session-persistence', '--tools', ''] },
  gemini: { cmd: 'gemini', args: ['-p', 'Answer the request below.'] },                                   // Gemini CLI headless: stdin is added to the prompt
  chatgpt: { cmd: 'codex', args: ['exec', '--skip-git-repo-check', '--sandbox', 'read-only', '-'] }         // Codex CLI: "-" reads the prompt from stdin, read-only
};
ipcMain.handle('ask-cli', (e, id, text) => new Promise((resolve) => {
  const def = CLI_ASK[id];
  if (!def || typeof text !== 'string' || !text.trim() || text.length > 60000) return resolve({ ok: false, code: 'bad' });
  const { spawn } = require('child_process');
  let done = false, out = '', err = '', child, timer;
  const finish = (r) => { if (done) return; done = true; clearTimeout(timer); resolve(r); };
  function run(useShell) {
    let me = null;
    try {
      const args = useShell ? def.args.map((a) => (a === '' ? '""' : /\s/.test(a) ? '"' + a + '"' : a)) : def.args;
      child = spawn(useShell ? def.cmd + '.cmd' : def.cmd, args, { cwd: require('os').tmpdir(), windowsHide: true, shell: useShell });
      me = child;
    } catch (x) { return useShell ? finish({ ok: false, code: 'missing' }) : run(true); }
    child.on('error', (x) => { if (me !== child) return; if (x && x.code === 'ENOENT') { if (!useShell) return run(true); finish({ ok: false, code: 'missing' }); } else finish({ ok: false, code: 'error', error: String(x && x.message || x) }); });
    child.stdout.on('data', (d) => { if (me === child) out += d; });
    child.stderr.on('data', (d) => { if (me === child) err += d; });
    child.on('close', (code) => {
      if (me !== child) return;
      const all = (out + '\n' + err).trim();
      if (useShell && code !== 0 && /not recognized|cannot find|is not an internal/i.test(err)) return finish({ ok: false, code: 'missing' });
      if (/not logged in|please run \/login|codex login|log ?in to|auth method|authenticate|GEMINI_API_KEY|unauthorized|\b401\b/i.test(all) && (code !== 0 || all.length < 300)) return finish({ ok: false, code: 'login' });
      if (code === 0 && out.trim()) return finish({ ok: true, text: out.trim() });
      finish({ ok: false, code: 'error', error: (err || out || 'The Claude CLI stopped without an answer.').trim().slice(0, 400) });
    });
    try { child.stdin.on('error', () => {}); child.stdin.end(text); } catch (x) {}
  }
  timer = setTimeout(() => { try { child && child.kill(); } catch (x) {} finish({ ok: false, code: 'timeout' }); }, 180000);
  run(false);
}));

// Claude and Gemini cannot be filled and sent from a link. So: copy the question, open the site, wait until that browser
// window is in front (its title names the site), then paste and press Enter. Only fixed values go into the script.
const ASK_SITES = { claude: { url: 'https://claude.ai/new', title: 'Claude' }, gemini: { url: 'https://gemini.google.com/app', title: 'Gemini' } };
ipcMain.handle('ask-send', (e, id, text) => new Promise((resolve) => {
  const site = ASK_SITES[id];
  if (!site || process.platform !== 'win32' || typeof text !== 'string' || !text || text.length > 50000) return resolve({ ok: false });
  try { require('electron').clipboard.writeText(text); } catch (err) { return resolve({ ok: false }); }
  openLink(site.url);
  const ps = [
    "Add-Type -AssemblyName System.Windows.Forms",
    "Add-Type -TypeDefinition 'using System;using System.Text;using System.Runtime.InteropServices;public class FW{[DllImport(\"user32.dll\")]public static extern IntPtr GetForegroundWindow();[DllImport(\"user32.dll\",CharSet=CharSet.Unicode)]public static extern int GetWindowText(IntPtr h,StringBuilder s,int n);}'",
    "$ok=$false",
    "for($i=0;$i -lt 40;$i++){Start-Sleep -Milliseconds 400;$sb=New-Object System.Text.StringBuilder 256;[void][FW]::GetWindowText([FW]::GetForegroundWindow(),$sb,256);if($sb.ToString() -match '" + site.title + "'){$ok=$true;break}}",
    "if($ok){Start-Sleep -Milliseconds 2500;[System.Windows.Forms.SendKeys]::SendWait('^v');Start-Sleep -Milliseconds 600;[System.Windows.Forms.SendKeys]::SendWait('{ENTER}');'SENT'}"
  ].join(';');
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { timeout: 40000, windowsHide: true }, (err, out) => resolve({ ok: /SENT/.test(String(out || '')) }));
}));

ipcMain.handle('open-external', async (e, url) => {
  try {
    const u = new URL(String(url));
    const ok = u.protocol === 'https:' && ['chatgpt.com', 'gemini.google.com', 'claude.ai', 'www.perplexity.ai', 'perplexity.ai'].includes(u.hostname);
    if (!ok) return false;
    openLink(u.href);
    return true;
  } catch (err) { return false; }
});

// The mic button: press Win+H for the user, which opens Windows voice typing in the focused note.
ipcMain.handle('voice-typing', () => new Promise((resolve) => {
  if (process.platform !== 'win32') { resolve(false); return; }
  const script = [
    "Add-Type -Namespace W -Name K -MemberDefinition '[DllImport(\"user32.dll\")] public static extern void keybd_event(byte b, byte s, uint f, UIntPtr e);'",
    '[W.K]::keybd_event(0x5B,0,0,[UIntPtr]::Zero)',
    '[W.K]::keybd_event(0x48,0,0,[UIntPtr]::Zero)',
    '[W.K]::keybd_event(0x48,0,2,[UIntPtr]::Zero)',
    '[W.K]::keybd_event(0x5B,0,2,[UIntPtr]::Zero)'
  ].join('; ');
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', script],
    { windowsHide: true, timeout: 15000 }, (err) => resolve(!err));
}));

// Reminders pop up as real Windows notifications (shown even while the window is hidden in the tray).
// Clicking one brings Peekaboo back. They are kept in a list so they are not collected before they are shown.
const liveNotes = new Set();
ipcMain.handle('notify', (e, title, body) => {
  // Always make a reminder noticeable: flash the taskbar button even if the toast is hidden (Focus assist) or unsupported.
  try { if (win && !win.isDestroyed() && !win.isFocused()) win.flashFrame(true); } catch (err) { }
  if (!Notification.isSupported()) return false;
  try {
    const n = new Notification({
      title: String(title || 'Peekaboo').slice(0, 120),
      body: String(body || '').slice(0, 400),
      icon: appIcon(),
      urgency: 'critical'
    });
    liveNotes.add(n);
    const drop = () => liveNotes.delete(n);
    n.on('click', () => { drop(); showWindow(); });
    n.on('failed', () => { try { if (win && !win.isDestroyed()) win.flashFrame(true); } catch (err) { } });
    n.on('close', drop);
    n.on('failed', drop);
    n.show();
    return true;
  } catch (err) { return false; }
});

function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

// .ico on Windows so the taskbar shows the Peekaboo icon, not Electron's.
function appIcon() {
  const file = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  return nativeImage.createFromPath(path.join(__dirname, file));
}

// ---- Zoom the whole app: Ctrl + / Ctrl - / Ctrl 0, Ctrl + mouse wheel, or the Settings buttons. Remembered.
const ZOOM_STEPS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
function zoomFile() { return path.join(app.getPath('userData'), 'zoom.json'); }
function loadZoom() {
  try { const z = JSON.parse(require('fs').readFileSync(zoomFile(), 'utf8')).zoom; if (ZOOM_STEPS.includes(z)) return z; } catch (e) {}
  return 1;
}
function setZoom(z) {
  if (!win) return 1;
  win.webContents.setZoomFactor(z);
  try { require('fs').writeFileSync(zoomFile(), JSON.stringify({ zoom: z })); } catch (e) {}
  return z;
}
function stepZoom(dir) {
  if (!win) return 1;
  if (dir === 0) return setZoom(1);
  const cur = win.webContents.getZoomFactor();
  let i = ZOOM_STEPS.findIndex((v) => v >= cur - 0.001);
  if (i === -1) i = ZOOM_STEPS.length - 1;
  if (dir > 0) i = Math.min(ZOOM_STEPS.length - 1, ZOOM_STEPS[i] > cur + 0.001 ? i : i + 1);
  else i = Math.max(0, ZOOM_STEPS[i] < cur - 0.001 ? i : i - 1);
  return setZoom(ZOOM_STEPS[i]);
}
ipcMain.handle('zoom', (e, dir) => stepZoom(dir));
ipcMain.handle('set-bg', (e, c) => {
  const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(String(c));
  if (!m || !win) return;
  const hex = '#' + [m[1], m[2], m[3]].map((n) => Math.min(255, +n).toString(16).padStart(2, '0')).join('');
  win.setBackgroundColor(hex);
});
ipcMain.handle('zoom-get', () => (win ? win.webContents.getZoomFactor() : 1));

// ---- Stickies: small frameless note windows that float above every other app (pin / unpin).
// Each sticky is a real Peekaboo note. The main window owns the notes; stickies talk to it through here.
const STICKY_W = 320, STICKY_H = 340;
const STICKY_KEY = 'CommandOrControl+Alt+N';
const stickies = new Map();        // note id -> sticky window
let rendererReady = false;         // the main window is loaded and signed in, so it can serve notes
let closingStickies = false;       // closing them only to hide them (sign out, quit): remember which were open
function stickyFile() { return path.join(app.getPath('userData'), 'stickies.json'); }
function loadStickyState() {
  try {
    const s = JSON.parse(require('fs').readFileSync(stickyFile(), 'utf8'));
    return { open: Array.isArray(s.open) ? s.open.filter((x) => typeof x === 'string') : [], items: s.items && typeof s.items === 'object' ? s.items : {} };
  } catch (e) { return { open: [], items: {} }; }
}
let stickyState = loadStickyState();
function saveStickyState() { try { require('fs').writeFileSync(stickyFile(), JSON.stringify(stickyState)); } catch (e) {} }
function validId(id) { return typeof id === 'string' && /^[a-z0-9]{1,40}$/i.test(id); }
function stickyIdOf(sender) {
  for (const [id, w] of stickies) if (!w.isDestroyed() && w.webContents === sender) return id;
  return null;
}
function toRenderer(msg) { if (win && !win.isDestroyed()) win.webContents.send('sticky:msg', msg); }

const stickyTitles = new Map();    // note id -> first line, for the tray menu
function stickyTitle(text) {
  const first = String(text || '').split('\n').map((l) => l.replace(/\*\*|~~|\+\+|==/g, '').replace(/\*([^*\s](?:[^*]*[^*\s])?)\*/g, '$1').replace(/^[#>\-*\s]+/, '').trim()).find(Boolean) || 'New sticky';
  return first.length > 40 ? first.slice(0, 40) + '...' : first;
}

const STICKY_COLLAPSED_H = 40;     // a rolled-up sticky shows just its title bar
function applyStickyCollapse(sw, id, on) {
  const it = stickyState.items[id] || (stickyState.items[id] = {});
  const b = sw.getBounds();
  if (on) {
    if (!it.collapsed && b.height >= 160) it.h = b.height;   // remember the full height to come back to
    it.collapsed = true;
    sw.setMinimumSize(220, STICKY_COLLAPSED_H);
    sw.setMaximumSize(10000, STICKY_COLLAPSED_H);
    sw.setBounds({ x: b.x, y: b.y, width: b.width, height: STICKY_COLLAPSED_H });
  } else {
    it.collapsed = false;
    sw.setMaximumSize(0, 0);
    sw.setMinimumSize(220, 160);
    sw.setBounds({ x: b.x, y: b.y, width: b.width, height: Math.max(160, Math.min(900, +it.h || STICKY_H)) });
  }
  saveStickyState();
  if (!sw.isDestroyed()) sw.webContents.send('sticky:state', { id, pinned: it.pinned !== false, collapsed: !!it.collapsed });
}
function stickyBounds(id) {
  const it = stickyState.items[id] || {};
  const w = Math.max(220, Math.min(900, +it.w || STICKY_W));
  const h = it.collapsed ? STICKY_COLLAPSED_H : Math.max(160, Math.min(900, +it.h || STICKY_H));
  if (isFinite(it.x) && isFinite(it.y)) {
    const on = screen.getAllDisplays().some((d) => { const a = d.workArea; return it.x + 60 > a.x && it.x < a.x + a.width - 60 && it.y >= a.y - 10 && it.y < a.y + a.height - 60; });
    if (on) return { x: Math.round(it.x), y: Math.round(it.y), width: w, height: h };
  }
  const a = screen.getPrimaryDisplay().workArea;
  const n = stickies.size;
  return { x: a.x + a.width - w - 24 - (n % 6) * 28, y: a.y + 40 + (n % 6) * 28, width: w, height: h };
}

function openSticky(id) {
  if (!validId(id)) return;
  const have = stickies.get(id);
  if (have && !have.isDestroyed()) { have.show(); have.focus(); return; }
  const it = stickyState.items[id] || (stickyState.items[id] = {});
  const pinned = it.pinned !== false;                     // pinned (on top of every app) unless the user unpinned it
  const sw = new BrowserWindow(Object.assign(stickyBounds(id), {
    frame: false,
    show: false,
    minWidth: 220,
    minHeight: 160,
    skipTaskbar: true,
    alwaysOnTop: pinned,
    backgroundColor: '#fff3af',
    title: 'Peekaboo sticky',
    icon: appIcon(),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload-sticky.js'), backgroundThrottling: false }
  }));
  if (pinned) sw.setAlwaysOnTop(true, 'screen-saver');
  // While pinned, the sticky is hidden from screen sharing, recordings and screenshots (Meet, Zoom, Teams...). You still see it.
  sw.setContentProtection(pinned);
  sw.setMenuBarVisibility(false);
  stickies.set(id, sw);
  updateTrayMenu();
  if (!stickyState.open.includes(id)) stickyState.open.push(id);
  saveStickyState();
  sw.loadFile(path.join(__dirname, 'sticky.html'));
  if (it.collapsed) { sw.setMinimumSize(220, STICKY_COLLAPSED_H); sw.setMaximumSize(10000, STICKY_COLLAPSED_H); }
  sw.once('ready-to-show', () => { sw.show(); sw.focus(); });
  let t = null;
  const remember = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (sw.isDestroyed()) return;
      const b = sw.getBounds();
      const cur = stickyState.items[id] || (stickyState.items[id] = {});
      Object.assign(cur, { x: b.x, y: b.y, w: b.width });
      if (!cur.collapsed) cur.h = b.height;                 // a rolled-up sticky keeps its full height for later
      saveStickyState();
    }, 400);
  };
  sw.on('moved', remember);
  sw.on('resized', remember);
  sw.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) openLink(url); return { action: 'deny' }; });
  sw.webContents.on('will-navigate', (e) => e.preventDefault());
  sw.on('closed', () => {
    clearTimeout(t);
    stickies.delete(id);
    if (!closingStickies && !quitting) {
      stickyState.open = stickyState.open.filter((x) => x !== id);
      saveStickyState();
    }
    toRenderer({ type: 'close', id });
    updateTrayMenu();
  });
}

function closeAllStickies() {
  closingStickies = true;
  for (const w of [...stickies.values()]) if (!w.isDestroyed()) w.close();
  closingStickies = false;
}

// The hotkey: make a new note in the main window, then float it as a sticky.
function newSticky() {
  if (!rendererReady) { showWindow(); return; }       // not signed in yet: bring up the app instead
  toRenderer({ type: 'new' });
}

ipcMain.on('sticky:ready', (e) => {
  if (!win || e.sender !== win.webContents) return;
  rendererReady = true;
  const ids = stickyState.open.filter(validId);
  ids.forEach(openSticky);                              // bring back the stickies that were open last time
  for (const id of stickies.keys()) toRenderer({ type: 'open', id });
});
ipcMain.on('sticky:locked', (e) => {
  if (!win || e.sender !== win.webContents) return;
  rendererReady = false;
  closeAllStickies();
});
ipcMain.on('sticky:open', (e, id) => {
  if (!win || e.sender !== win.webContents || !validId(id) || !rendererReady) return;
  openSticky(id);
});
ipcMain.on('sticky:created', (e, id) => {
  if (!win || e.sender !== win.webContents || !validId(id)) return;
  openSticky(id);
});
ipcMain.on('sticky:push', (e, list) => {
  if (!win || e.sender !== win.webContents || !Array.isArray(list)) return;
  list.slice(0, 50).forEach((n) => {
    if (!n || !validId(n.id)) return;
    const w = stickies.get(n.id);
    if (w && !w.isDestroyed()) w.webContents.send('sticky:note', n);
    if (typeof n.text === 'string') stickyTitles.set(n.id, stickyTitle(n.text));
  });
  updateTrayMenu();
});
ipcMain.on('sticky:hello', (e) => {
  const id = stickyIdOf(e.sender);
  if (!id) return;
  const it = stickyState.items[id] || {};
  e.sender.send('sticky:state', { id, pinned: it.pinned !== false, collapsed: !!it.collapsed });
  toRenderer({ type: 'open', id });
});
ipcMain.on('sticky:update', (e, o) => {
  const id = stickyIdOf(e.sender);
  if (!id || !o || typeof o.text !== 'string') return;
  toRenderer({ type: 'update', id, text: o.text.slice(0, 200000), color: typeof o.color === 'string' ? o.color : '' });
});
// A sticky has no network and no API key of its own: it asks the main window for the Tab suggestion and for reminders.
ipcMain.on('sticky:ai', (e, o) => {
  const id = stickyIdOf(e.sender);
  if (!id || !o || typeof o.text !== 'string' || o.text.length > 1500) return;
  toRenderer({ type: 'ai', id, req: +o.req || 0, text: o.text });
});
ipcMain.on('sticky:ai-result', (e, id, req, text) => {
  if (!win || e.sender !== win.webContents || !validId(id)) return;
  const w = stickies.get(id);
  if (w && !w.isDestroyed()) w.webContents.send('sticky:ai', { req: +req || 0, text: typeof text === 'string' ? text.slice(0, 3000) : '' });
});
ipcMain.on('sticky:remind', (e, o) => {
  const id = stickyIdOf(e.sender);
  if (!id || !o || typeof o.text !== 'string' || !isFinite(+o.at)) return;
  toRenderer({ type: 'remind', id, text: o.text.slice(0, 200), at: +o.at });
});
ipcMain.on('sticky:pin', (e, on) => {
  const id = stickyIdOf(e.sender);
  const w = id && stickies.get(id);
  if (!w || w.isDestroyed()) return;
  const pinned = !!on;
  (stickyState.items[id] || (stickyState.items[id] = {})).pinned = pinned;
  saveStickyState();
  if (pinned) w.setAlwaysOnTop(true, 'screen-saver'); else w.setAlwaysOnTop(false);
  w.setContentProtection(pinned);                         // pinned = hidden from screenshots and screen sharing
  e.sender.send('sticky:state', { id, pinned, collapsed: !!(stickyState.items[id] || {}).collapsed });
});
ipcMain.on('sticky:collapse', (e, on) => {
  const id = stickyIdOf(e.sender);
  const w = id && stickies.get(id);
  if (w && !w.isDestroyed()) applyStickyCollapse(w, id, !!on);
});
ipcMain.on('sticky:close', (e) => {
  const id = stickyIdOf(e.sender);
  const w = id && stickies.get(id);
  if (w && !w.isDestroyed()) w.close();
});

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 860,
    minHeight: 560,
    title: 'Peekaboo',
    icon: appIcon(),
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#151a17' : '#eef2ec',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js'),
      // Keep reminder timers running while the window is hidden in the tray.
      backgroundThrottling: false
    }
  });

  win.webContents.on('did-finish-load', () => win.webContents.setZoomFactor(loadZoom()));
  // Reloading the page (sign out) takes the notes away for a moment: hide the stickies until it is ready again.
  win.webContents.on('did-start-loading', () => { rendererReady = false; closeAllStickies(); });
  win.webContents.setVisualZoomLevelLimits(1, 1);
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || !(input.control || input.meta) || input.alt) return;
    if (input.key === '=' || input.key === '+') { event.preventDefault(); stepZoom(1); }
    else if (input.key === '-' || input.key === '_') { event.preventDefault(); stepZoom(-1); }
    else if (input.key === '0') { event.preventDefault(); stepZoom(0); }
  });
  win.webContents.on('zoom-changed', (e, dir) => stepZoom(dir === 'in' ? 1 : -1));

  win.setIcon(appIcon());
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'index.html'));

  // Closing the window keeps the app (and its reminders) running in the tray.
  win.on('close', (event) => {
    if (!quitting) {
      event.preventDefault();
      win.hide();
      tellAboutTray();
    }
  });

  // Open any external link in the default browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?:\/\/|mailto:)/i.test(url)) openLink(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (/^(https?:\/\/|mailto:)/i.test(url)) openLink(url);
    }
  });
}

// The first few times the window is closed, say that Peekaboo is still running in the tray (reminders need that).
function tellAboutTray() {
  const fs = require('fs');
  const file = path.join(app.getPath('userData'), 'tray-hint.json');
  let n = 0;
  try { n = JSON.parse(fs.readFileSync(file, 'utf8')).n || 0; } catch (e) {}
  if (n >= 3 || !tray) return;
  try { fs.writeFileSync(file, JSON.stringify({ n: n + 1 })); } catch (e) {}
  try {
    tray.displayBalloon({ iconType: 'info', title: 'Peekaboo is still running', content: 'Your reminders keep working. Click the tray icon to open it, or right-click and choose Quit to close it completely.' });
  } catch (e) {}
}

// Tray menu: open the app, make a new sticky, jump to an open sticky, quit.
function updateTrayMenu() {
  if (!tray) return;
  const open = [...stickies.entries()].filter(([, w]) => !w.isDestroyed());
  const items = [
    { label: 'Open Peekaboo', click: showWindow },
    { type: 'separator' },
    { label: 'New sticky', accelerator: STICKY_KEY, registerAccelerator: false, click: newSticky }
  ];
  if (open.length) {
    items.push({
      label: 'Open stickies (' + open.length + ')',
      submenu: open.slice(0, 12).map(([id, w]) => ({ label: stickyTitles.get(id) || 'Sticky', click: () => { w.show(); w.focus(); } }))
    });
  }
  items.push({ type: 'separator' }, { label: 'Quit Peekaboo', click: () => { quitting = true; app.quit(); } });
  tray.setContextMenu(Menu.buildFromTemplate(items));
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  tray.setToolTip('Peekaboo (reminders keep running here)');
  updateTrayMenu();
  tray.on('click', showWindow);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showWindow);

  app.whenReady().then(() => {
    createWindow();
    createTray();
    app.on('activate', showWindow);
    try { globalShortcut.register(STICKY_KEY, newSticky); } catch (e) {}
  });

  app.on('before-quit', () => { quitting = true; });
  app.on('will-quit', () => { try { globalShortcut.unregisterAll(); } catch (e) {} });
}
