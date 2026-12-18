// REPL driver for the APATS desktop (Electron) app. Run under xvfb on headless Linux.
// Agents: wrap in tmux, send-keys commands, capture-pane output. See SKILL.md next to this file.
import { createRequire } from 'node:module';
import * as readline from 'node:readline';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as http from 'node:http';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
// playwright is preinstalled globally in the agent container; fall back to a local install.
let pw;
try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const electron = pw._electron;

const APP_DIR = path.resolve(import.meta.dirname, '../../..');
const SHOT_DIR = process.env.SCREENSHOT_DIR || '/tmp/shots';
// Throwaway user-data dir so runs never touch real data (%APPDATA%\APATS equivalent).
const DATA_DIR = process.env.APATS_DATA_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'apats-data-'));
fs.mkdirSync(SHOT_DIR, { recursive: true });

const electronBin = process.platform === 'darwin'
  ? path.join(APP_DIR, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')
  : path.join(APP_DIR, 'node_modules/electron/dist/electron');

let app = null;      // ElectronApplication or Browser
let page = null;
let server = null;   // static server for launch-web
const need = () => { if (!page) throw new Error('launch first'); };

const COMMANDS = {
  async launch() {
    if (app) return console.log('already launched');
    if (!fs.existsSync(electronBin)) {
      // Electron 45 has no postinstall: `npm ci` leaves dist/ empty and the binary downloads on first use.
      console.log('electron binary missing - downloading (node node_modules/electron/install.js)...');
      spawnSync(process.execPath, [path.join(APP_DIR, 'node_modules/electron/install.js')], { stdio: 'inherit' });
      if (!fs.existsSync(electronBin)) throw new Error('electron download failed; see output above');
    }
    app = await electron.launch({
      executablePath: electronBin,
      args: ['--no-sandbox', `--user-data-dir=${DATA_DIR}`, APP_DIR],
      timeout: 30_000,
    });
    app.process().stderr?.on('data', d => { if (process.env.APATS_VERBOSE) process.stderr.write(d); });
    page = await app.firstWindow();
    page.on('console', m => { if (m.type() === 'error') console.log('[console.error]', m.text()); });
    page.on('pageerror', e => console.log('[pageerror]', e.message));
    await page.waitForLoadState('domcontentloaded');
    await page.waitForSelector('#authGate', { timeout: 15_000 }).catch(() => {});
    await page.setViewportSize({ width: 1200, height: 850 }).catch(() => {});
    console.log('launched.', page.url(), 'data dir:', DATA_DIR);
  },

  // Serve a folder with index.html and open it in headless Chromium with phone emulation.
  // launch-web [dir]  - dir is relative to the repo root; default web/ (iPhone build, `node scripts/build-web.js`).
  // DEVICE env picks the Playwright device profile (default 'iPhone 15 Pro'; e.g. 'Pixel 7' for Android).
  async 'launch-web'(dir) {
    if (app) return console.log('already launched');
    const root = path.resolve(APP_DIR, dir || process.env.WEB_DIR || 'web');
    if (!fs.existsSync(path.join(root, 'index.html'))) throw new Error('no index.html in ' + root);
    const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
    server = http.createServer((req, res) => {
      let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      const full = path.normalize(path.join(root, rel));
      if (!full.startsWith(root) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'content-type': MIME[path.extname(full)] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${server.address().port}/index.html`;
    app = await pw.chromium.launch();
    const ctx = await app.newContext({ ...pw.devices[process.env.DEVICE || 'iPhone 15 Pro'], locale: 'tr-TR' });
    page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') console.log('[console.error]', m.text()); });
    page.on('pageerror', e => console.log('[pageerror]', e.message));
    await page.goto(url);
    await page.waitForSelector('#authGate', { timeout: 15_000 }).catch(() => {});
    console.log('launched.', url, 'serving', root);
  },

  async ss(name) {
    need();
    const f = path.join(SHOT_DIR, (name || `ss-${Date.now()}`) + '.png');
    await page.screenshot({ path: f });
    console.log('screenshot:', f);
  },

  // DOM click: works even when an overlay (auth gate, toast) covers the element.
  async click(sel) {
    need();
    const r = await page.evaluate(s => { const el = document.querySelector(s); if (!el) return 'NOT_FOUND'; el.click(); return 'OK'; }, sel);
    console.log('click', sel, '->', r);
  },

  async 'click-text'(text) {
    need();
    const r = await page.evaluate(t => {
      const vis = e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
      const els = [...document.querySelectorAll('button, a, [role="button"], [onclick], .tab, label')].filter(vis);
      const el = els.find(e => e.textContent?.trim() === t) ?? els.find(e => e.textContent?.includes(t));
      if (!el) return 'NOT_FOUND';
      el.click(); return 'OK: ' + el.tagName + (el.id ? '#' + el.id : '');
    }, text);
    console.log('click-text', JSON.stringify(text), '->', r);
  },

  // fill <css-sel> <value...>
  async fill(args) {
    need();
    const [sel, ...v] = args.split(' ');
    await page.fill(sel, v.join(' '));
    console.log('filled', sel);
  },

  // upload <css-sel> <file>  - set a file <input> (target photo #ph, PDF #tf, backup #apatsImportBackup)
  async upload(args) {
    need();
    const [sel, file] = args.split(' ');
    await page.setInputFiles(sel, path.resolve(file));
    console.log('uploaded', file, '->', sel);
  },

  // click-canvas <x> <y>  - click #cv at CANVAS pixel coords (the app maps clientX back to canvas px).
  // Analysis order: 3 blue calibration points first, then 3 red bullet holes, then `click #go`.
  async 'click-canvas'(args) {
    need();
    const [x, y] = args.split(' ').map(Number);
    const r = await page.evaluate(([x, y]) => {
      const cv = document.querySelector('#cv'); const b = cv.getBoundingClientRect();
      const cx = b.left + x * b.width / cv.width, cy = b.top + y * b.height / cv.height;
      cv.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: cx, clientY: cy }));
      return document.querySelector('#st')?.innerText;
    }, [x, y]);
    console.log('click-canvas', x, y, '-> step:', r);
  },

  async type(text) { need(); await page.keyboard.type(text, { delay: 20 }); },
  async press(key) { need(); await page.keyboard.press(key); },

  async wait(sel) {
    need();
    try { await page.waitForSelector(sel, { state: 'visible', timeout: 10_000 }); console.log('found:', sel); }
    catch { console.log('TIMEOUT:', sel); }
  },

  async sleep(ms) { await new Promise(r => setTimeout(r, Number(ms) || 1000)); },

  async eval(expr) {
    need();
    try { console.log(JSON.stringify(await page.evaluate(expr))); }
    catch (e) { console.log('ERROR:', e.message); }
  },

  async text(sel) {
    need();
    console.log(await page.evaluate(s => (s ? document.querySelector(s) : document.body)?.innerText ?? '(null)', sel || null));
  },

  // Gets past the auth gate on a fresh data dir: creates the first admin, or logs in if one exists.
  async login(args) {
    need();
    const [user = 'admin', pass = 'Deneme12345'] = (args || '').split(' ').filter(Boolean);
    // The gate opens on the login form even on a fresh store. Always go through "Yönetici hesabı oluştur":
    // on a fresh store it creates the admin; if one exists setupBtn just flips back to the login form.
    await page.evaluate(() => document.querySelector('#showCreateAdminBtn')?.click());
    await page.waitForSelector('#setupUser', { state: 'visible', timeout: 5_000 });
    await page.fill('#setupUser', user); await page.fill('#setupPass', pass); await page.fill('#setupPass2', pass);
    await page.click('#setupBtn'); // PBKDF2 210k iterations - takes a moment
    await page.waitForSelector('#loginUser', { state: 'visible', timeout: 15_000 });
    const firstRun = /oluşturuldu/.test(await page.innerText('#authTitle'));
    await page.fill('#loginUser', user); await page.fill('#loginPass', pass);
    await page.click('#loginBtn');
    await page.waitForSelector('#authGate', { state: 'hidden', timeout: 15_000 })
      .then(() => console.log(`logged in as ${user}${firstRun ? ' (created first admin)' : ''}`))
      .catch(async () => console.log('LOGIN FAILED:', await page.evaluate(() => document.querySelector('#authMsg')?.innerText)));
  },

  // Switch main tab: h=Ana Sayfa a=Analiz p=Personel k=Kayıtlar t=Talimname s=Ayarlar (nav button data-v).
  async go(v) {
    need();
    const r = await page.evaluate(v => { const b = document.querySelector(`nav button[data-v="${v}"]`); if (!b) return 'NOT_FOUND'; b.click(); return 'OK: ' + b.innerText.trim(); }, v);
    console.log('go', v, '->', r);
  },

  // Raw storage (the JSON file main.js writes via the APATSNativeStorage bridge).
  async storage() {
    const f = path.join(DATA_DIR, 'apats-data.json');
    if (!fs.existsSync(f)) return console.log('(no data file yet)', f);
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    for (const [k, v] of Object.entries(d)) console.log(k.padEnd(28), String(v).length, 'chars');
  },

  async windows() {
    if (!app?.windows) throw new Error('launch (electron) first');
    for (const w of app.windows()) console.log(' ', w.url());
  },

  async quit() { if (app) await app.close().catch(() => {}); server?.close(); app = null; page = null; server = null; },
  help() { console.log('commands:', Object.keys(COMMANDS).join(', ')); },
};

const stdin = fs.createReadStream(null, { fd: fs.openSync('/dev/stdin', 'r') });
const rl = readline.createInterface({ input: stdin, output: process.stdout, prompt: 'driver> ' });
let chain = Promise.resolve();
rl.on('line', line => {
  chain = chain.then(async () => {
    const t = line.trim();
    const i = t.indexOf(' ');
    const cmd = i < 0 ? t : t.slice(0, i), rest = i < 0 ? '' : t.slice(i + 1);
    if (!cmd) return rl.prompt();
    const fn = COMMANDS[cmd];
    if (!fn) console.log('unknown:', cmd, '- try: help');
    else { try { await fn(rest); } catch (e) { console.log('ERROR:', e.message.split('\n')[0]); } }
    if (cmd === 'quit') process.exit(0);
    console.log('ok');
    rl.prompt();
  });
});
rl.on('close', () => { chain.then(() => COMMANDS.quit()).then(() => process.exit(0)); });
console.log('APATS driver - "help" for commands, "launch" to start');
rl.prompt();
