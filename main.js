'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell, clipboard, Menu } = require('electron');
const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const { execFile } = require('child_process'); const net = require('net');
const core = require('./src/core.js');
const SMOKE = process.env.FORGE_ENVCHECK_SMOKE === '1';
const ALLOWED_EXTERNAL = new Set(['https://github.com/ARJ-CODEX','https://arj-apps.pages.dev','https://arj-apps.pages.dev/','https://arj-donate.pages.dev','https://arj-donate.pages.dev/']);
let win = null;
function fromMainWindow(e) { return win && !win.isDestroyed() && e.sender === win.webContents; }
function atomicWrite(file, data, mode) { const tmp = file + '.tmp-' + crypto.randomBytes(6).toString('hex'); fs.mkdirSync(path.dirname(file), { recursive: true }); try { fs.writeFileSync(tmp, data, mode ? { mode } : undefined); fs.renameSync(tmp, file); } catch (err) { try { fs.unlinkSync(tmp); } catch (_) {} throw err; } if (mode) { try { fs.chmodSync(file, mode); } catch (_) {} } }
function safeBaseName(name) { const base = path.basename(String(name || 'output')); return base.replace(/[\\/:*?"<>|\0-\x1f]/g, '_').slice(0, 180) || 'output'; }
function createWindow() {
  win = new BrowserWindow({ width: 1120, height: 760, minWidth: 460, minHeight: 520, title: 'FORGE EnvCheck', backgroundColor: '#14100d', icon: path.join(__dirname, 'assets', 'icon-256.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  Menu.setApplicationMenu(null);
  win.webContents.setWindowOpenHandler(({ url }) => { if (ALLOWED_EXTERNAL.has(url)) shell.openExternal(url); return { action: 'deny' }; });
  const indexUrl = require('url').pathToFileURL(path.join(__dirname, 'src', 'index.html')).href;
  win.webContents.on('will-navigate', (e, url) => { if (url !== indexUrl && !url.startsWith(indexUrl + '#')) { e.preventDefault(); if (ALLOWED_EXTERNAL.has(url)) shell.openExternal(url); } });
  win.webContents.session.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.on('closed', () => { win = null; });
}
function execText(cmd, args, timeout) { return new Promise(resolve => { execFile(cmd, args, { timeout: timeout || 15000, maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => resolve({ err, stdout: String(stdout || ''), stderr: String(stderr || '') })); }); }
function registerIpc() {
  ipcMain.handle('app:open-external', (e, url) => { if (!fromMainWindow(e)) return { ok: false, error: 'Rejected.' }; if (ALLOWED_EXTERNAL.has(url)) { shell.openExternal(url); return { ok: true }; } return { ok: false, error: 'Link not allowed.' }; });
  ipcMain.handle('app:copy', (e, text) => { if (!fromMainWindow(e)) return { ok: false, error: 'Rejected.' }; const s = String(text == null ? '' : text); if (s.length > 200000) return { ok: false, error: 'Text is too large to copy (over 200,000 characters); save it to a file instead.' }; clipboard.writeText(s); return { ok: true }; });
  ipcMain.handle('app:save-text', async (e, payload) => { if (!fromMainWindow(e)) return { ok: false, error: 'Rejected.' }; const p = payload || {}; if (String(p.text || '').length > 20 * 1024 * 1024) return { ok: false, error: 'Content too large.' }; const r = await dialog.showSaveDialog(win, { defaultPath: safeBaseName(p.name || 'output.txt') }); if (r.canceled || !r.filePath) return { ok: false, canceled: true }; try { atomicWrite(r.filePath, String(p.text == null ? '' : p.text), 0o600); return { ok: true, path: r.filePath }; } catch (err) { return { ok: false, error: 'Save failed: ' + err.message }; } });
  ipcMain.handle('app:open-text', async (e, payload) => { if (!fromMainWindow(e)) return { ok: false, error: 'Rejected.' }; const p = payload || {}; const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: Array.isArray(p.filters) ? p.filters.slice(0, 5) : [{ name: 'Text', extensions: ['txt'] }] }); if (r.canceled || !r.filePaths.length) return { ok: false, canceled: true }; try { const st = fs.statSync(r.filePaths[0]); if (st.size > 10 * 1024 * 1024) return { ok: false, error: 'File is larger than 10 MB.' }; return { ok: true, path: r.filePaths[0], name: path.basename(r.filePaths[0]), text: fs.readFileSync(r.filePaths[0], 'utf8') }; } catch (err) { return { ok: false, error: 'Open failed: ' + err.message }; } });


  // Read-only environment probe: fixed tool list from core, execFile only
  // (no shell), short timeouts, secret-like env values never returned.
  ipcMain.handle('env:run', async (e) => {
    if (!fromMainWindow(e)) return { ok: false, error: 'Rejected.' };
    const os = require('os');
    const pathDirs = String(process.env.PATH || '').split(':').slice(0, 100);
    function which(cmd) {
      for (const dir of pathDirs) {
        if (!path.isAbsolute(dir)) continue;
        const full = path.join(dir, cmd);
        try { fs.accessSync(full, fs.constants.X_OK); if (fs.statSync(full).isFile()) return full; } catch (_) {}
      }
      return null;
    }
    const tools = await Promise.all(core.TOOLS.map(async (t) => {
      const found = which(t.cmd);
      if (!found) return { label: t.label, group: t.group, cmd: t.cmd, found: false, path: '', version: '', detail: '' };
      const r = await execText(found, t.args, 6000);
      const text = (r.stdout || '') + '\n' + (r.stderr || '');
      return { label: t.label, group: t.group, cmd: t.cmd, found: true, path: found,
        version: core.parseVersion(text), detail: (r.err && !core.parseVersion(text)) ? 'version check failed' : core.firstLine(text).slice(0, 160) };
    }));
    let diskFree = null, diskTotal = null;
    try { const st = fs.statfsSync(os.homedir()); diskFree = st.bavail * st.bsize; diskTotal = st.blocks * st.bsize; } catch (_) {}
    const cpus = os.cpus() || [];
    const system = [
      { label: 'OS', value: os.type() + ' ' + os.release() },
      { label: 'Architecture', value: os.arch() },
      { label: 'CPU', value: (cpus[0] ? cpus[0].model.trim() : 'unknown') + ' (' + cpus.length + ' cores)' },
      { label: 'Memory', value: core.fmtBytes(os.freemem()) + ' free of ' + core.fmtBytes(os.totalmem()) },
      { label: 'Home disk', value: diskFree == null ? 'unknown' : core.fmtBytes(diskFree) + ' free of ' + core.fmtBytes(diskTotal) },
      { label: 'Uptime', value: Math.floor(os.uptime() / 3600) + ' h ' + Math.floor((os.uptime() % 3600) / 60) + ' min' },
      { label: 'Hostname', value: os.hostname() },
      { label: 'User', value: os.userInfo().username },
    ];
    const pathInfo = core.analyzePath(pathDirs, (dir) => { try { return fs.statSync(dir).isDirectory(); } catch (_) { return false; } });
    const safeVars = ['SHELL', 'LANG', 'TERM', 'EDITOR', 'XDG_SESSION_TYPE', 'DESKTOP_SESSION'];
    const presenceVars = ['DISPLAY', 'WAYLAND_DISPLAY', 'SSH_AUTH_SOCK', 'VIRTUAL_ENV', 'CONDA_DEFAULT_ENV'];
    const session = safeVars.map((k) => ({ label: k, value: process.env[k] ? String(process.env[k]).slice(0, 120) : '(not set)' }))
      .concat(presenceVars.map((k) => ({ label: k, value: process.env[k] ? 'present (value hidden)' : '(not set)' })));
    return { ok: true, result: { checkedAt: new Date().toISOString(), tools, system, path: pathInfo, session,
      memFree: os.freemem(), diskFree } };
  });

}
const SMOKE_JS = "(async()=>{await new Promise(r=>setTimeout(r,400));\n document.querySelector('#runBtn').click();\n for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,500));\n  if(/tools found/.test(document.querySelector('#status').textContent))break;}\n const status=document.querySelector('#status').textContent;\n const tools=document.querySelectorAll('#toolList .card').length;\n return{ok:/tools found/.test(status)&&tools>=10&&document.querySelectorAll('#sysList .card').length>=5,banner:status};})()";
async function runSmoke() {
  const out = { ok: false, checks: [] };
  try {
    await new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error('load timeout')), 20000); win.webContents.once('did-finish-load', () => { clearTimeout(t); resolve(); }); });
    await new Promise(r => setTimeout(r, 800));
    out.app = await win.webContents.executeJavaScript(SMOKE_JS);
    const drawer = await win.webContents.executeJavaScript(`(() => { document.querySelector('#menuBtn').click(); const d = document.querySelector('#drawer'); const r = d.querySelector('.arj-menu-foot').getBoundingClientRect(); return { open: d.classList.contains('is-open'), footInView: r.bottom <= window.innerHeight + 1 && r.top >= 0, menuLinks: d.querySelectorAll('.arj-links a').length }; })()`);
    await new Promise(r => setTimeout(r, 350)); out.drawer = drawer;
    await win.webContents.executeJavaScript(`document.querySelector('#drawerClose').click()`);
    if (process.env.FORGE_ENVCHECK_SMOKE_SHOT) { const image = await win.webContents.capturePage(); fs.writeFileSync(process.env.FORGE_ENVCHECK_SMOKE_SHOT, image.toPNG()); }
    for (const [w, h] of [[1120, 760], [820, 620], [520, 700], [480, 560]]) {
      win.setSize(w, h); await new Promise(r => setTimeout(r, 320));
      const report = await win.webContents.executeJavaScript(`(() => { const de = document.documentElement; const footer = document.querySelector('.arj-footer'); const main = document.querySelector('main'); const fr = footer.getBoundingClientRect(); const mr = main.getBoundingClientRect(); let worst = 0; document.querySelectorAll('.card,.panel,.toolbar,.banner').forEach(el => { worst = Math.max(worst, el.scrollWidth - el.clientWidth); }); return { innerW: window.innerWidth, hOverflow: de.scrollWidth > de.clientWidth + 1, cardOverflow: worst, footerOverlapsMain: fr.top < mr.bottom - 1, links: document.querySelectorAll('.arj-links a').length, copyText: (document.querySelector('.arj-footer .arj-copy') || {}).textContent || '', hasGuide: !!document.querySelector('#view-guide'), bridge: typeof window.appApi, core: typeof window.EnvCheckCore }; })()`);
      out.checks.push({ size: w + 'x' + h, ...report });
    }
    out.ok = drawer.open && drawer.footInView && drawer.menuLinks === 3 && (out.app && out.app.ok === true) && out.checks.every(c => !c.hOverflow && c.cardOverflow <= 1 && !c.footerOverlapsMain && c.links === 6 && c.copyText.trim() === '\u00a9 A.R.J' && c.hasGuide && c.bridge === 'object' && c.core === 'object');
  } catch (err) { out.error = err.message; }
  console.log('FORGE_ENVCHECK_SMOKE ' + JSON.stringify(out)); app.exit(out.ok ? 0 : 1);
}
const gotLock = app.requestSingleInstanceLock();
if (!gotLock && !SMOKE) { app.quit(); } else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => { if (SMOKE) { const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'forge-envcheck-smoke-')); app.setPath('userData', dir); } registerIpc(); createWindow(); if (SMOKE) runSmoke(); app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); }); });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
