// @ts-check
/**
 * make-screenshots.mjs – Vorschaubilder für README und GitHub (Ordner vorschau/).
 *
 * Startet Microsoft Edge (oder Chrome) unsichtbar, öffnet build/AAACHILM-dev.html (öffentliche
 * Startdaten), wartet bis die App gezeichnet ist und speichert je Reiter ein PNG.
 * Nur Node.js nötig (DevTools-Protokoll über WebSocket), keine Zusatzpakete.
 *
 * Aufruf: npm run build && node tools/make-screenshots.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'vorschau');
const PAGE = pathToFileURL(path.join(ROOT, 'build', 'AAACHILM-dev.html')).href;
const BROWSERS = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const exe = BROWSERS.find((p) => fs.existsSync(p));
if (!exe) throw new Error('Kein Edge/Chrome gefunden');

/** Bilder: Name, Reiter, Breite, Höhe, Handy?, optionale Vorbereitung (JS im Fenster) */
const SHOTS = [
  { name: 'apps', hash: 'apps', w: 1280, h: 1000 },
  { name: 'apps-geraet', hash: 'apps', w: 1280, h: 1000, js: "const s=document.querySelector('.devsel select'); s.value=s.options[1].value; s.dispatchEvent(new Event('change'));" },
  { name: 'geraete', hash: 'devices', w: 1280, h: 1300 },
  { name: 'abos', hash: 'subs', w: 1280, h: 1000 },
  { name: 'einstellungen', hash: 'settings', w: 1280, h: 1000 },
  { name: 'logo', hash: 'logo', w: 1280, h: 900 },
  { name: 'handy-apps', hash: 'apps', w: 412, h: 915, mobile: true },
  { name: 'handy-geraete', hash: 'devices', w: 412, h: 915, mobile: true },
  { name: 'englisch', hash: 'apps', w: 1280, h: 900, js: "document.querySelector('.langmenu button:nth-child(2)').click();" },
];

const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 500);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'aaachilm-shots-'));
const proc = spawn(exe, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });

/** @returns {Promise<string>} WebSocket-Adresse der ersten Seite */
async function target() {
  for (let i = 0; i < 50; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const p = l.find((/** @type {any} */ x) => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch { /* startet noch */ }
    await sleep(200);
  }
  throw new Error('Browser antwortet nicht');
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
/** @type {Map<number, (v:any)=>void>} */ const wait = new Map();
ws.addEventListener('message', (ev) => { const m = JSON.parse(String(ev.data)); if (m.id && wait.has(m.id)) { /** @type {any} */ (wait.get(m.id))(m); wait.delete(m.id); } });
/** @param {string} method @param {Record<string, any>} [params] @returns {Promise<any>} */
const cdp = (method, params = {}) => new Promise((res) => { const i = ++id; wait.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });

fs.mkdirSync(OUT, { recursive: true });
for (const s of SHOTS) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: s.w, height: s.h, deviceScaleFactor: 1, mobile: !!s.mobile });
  await cdp('Page.navigate', { url: 'about:blank' });
  await sleep(200);
  await cdp('Page.navigate', { url: `${PAGE}#${s.hash}` });
  await sleep(2200);
  await cdp('Runtime.evaluate', { expression: "document.querySelector('.toast')?.classList.remove('show')" });
  if (s.js) { await cdp('Runtime.evaluate', { expression: s.js }); await sleep(600); }
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, `${s.name}.png`), Buffer.from(r.result.data, 'base64'));
  console.log('Bild:', `vorschau/${s.name}.png`);
}
ws.close();
proc.kill();
