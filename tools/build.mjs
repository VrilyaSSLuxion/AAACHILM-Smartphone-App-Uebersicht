// @ts-check
/**
 * build.mjs – erzeugt aus dem modularen Quellcode EINE eigenständige HTML-Datei (alles inline).
 *
 * Warum: Die lokale Variante muss per Doppelklick (file://) laufen. Browser laden bei file://
 * keine ES-Module nach – deshalb werden alle Module hier zu einem Skript zusammengefügt.
 * Jedes Modul bekommt einen eigenen Gültigkeitsbereich (keine Namenskonflikte).
 *
 * Aufruf:
 *   node tools/build.mjs            → build/AAACHILM-dev.html (Testversion mit öffentlichen Startdaten, darf überschrieben werden)
 *   node tools/build.mjs --privat   → build/AAACHILM-dev-privat.html (Testversion mit eigenen Startdaten, nur lokal)
 *   node tools/build.mjs --release  → versionen/v<N>/AAACHILM-v<N>.html (+ -SheetJS-Variante, falls vendor/xlsx.full.min.js da ist)
 *                                     und docs/ + docs/v<N>/ (GitHub Pages: index.html, manifest, sw.js, Icons)
 *   Releases enthalten IMMER nur die öffentlichen Startdaten (src/data/public/). Eigene Daten → Import-Datei
 *   (node tools/make-private-import.mjs → PRIVAT-NICHT-HOCHLADEN/).
 *   Ein vorhandener Release-Ordner wird NIE überschrieben → Version in src/config.js erhöhen.
 *   Vorhandene docs-Dateien werden vorher nach docs/alt/ gesichert (nichts geht verloren).
 *
 * Schritte: 1. src/generated/embedded.js erzeugen (Sprachdateien, Startdaten, Logos)
 *           2. Module ab src/main.js einsammeln (Abhängigkeits-Reihenfolge)
 *           3. CSS + Skript in src/index.html einsetzen
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const rel = (/** @type {string} */ p) => path.relative(ROOT, p).replace(/\\/g, '/');
const read = (/** @type {string} */ p) => fs.readFileSync(p, 'utf8');
const RELEASE = process.argv.includes('--release');
// Startdaten: standardmäßig die ÖFFENTLICHEN (src/data/public/). Mit --privat die eigenen (src/data/seed-*.json,
// liegen nur lokal, nicht auf GitHub) – nur für Testversionen; private Daten kommen sonst per Import-Datei.
const PRIVAT = process.argv.includes('--privat') && fs.existsSync(path.join(SRC, 'data/seed-apps.json'));
if (RELEASE && PRIVAT) { console.error('ABBRUCH: Releases werden immer mit öffentlichen Startdaten gebaut (ohne --privat).'); process.exit(1); }
const SEED_DIR = PRIVAT ? 'data' : 'data/public';

const { APP_CONFIG } = await import(pathToFileURL(path.join(SRC, 'config.js')).href);

// ---------- 1. Eingebettete Daten ----------
const json = (/** @type {string} */ p) => JSON.parse(read(path.join(SRC, p)));
const embed = {
  i18n: { de: json('i18n/de.json'), en: json('i18n/en.json') },
  seedApps: json(`${SEED_DIR}/seed-apps.json`),
  seedDevices: json(`${SEED_DIR}/seed-devices.json`),
  catalog: json('data/device-catalog.json'),
  planned: json('data/planned.json'),
  names: json('data/names.json'),
  similar: json('data/similar.json'),
  logos: { app: read(path.join(SRC, 'assets/logos/app-logo.svg')), bg: read(path.join(SRC, 'assets/logos/background-logo.svg')) },
};
fs.mkdirSync(path.join(SRC, 'generated'), { recursive: true });
fs.writeFileSync(path.join(SRC, 'generated/embedded.js'),
  `// AUTOMATISCH ERZEUGT von tools/build.mjs – nicht von Hand ändern.\n// Enthält Sprachdateien, Startdaten und Logos, damit die App offline als eine Datei läuft.\nexport const EMBED = ${JSON.stringify(embed)};\n`);

// ---------- 2. Module bündeln ----------
/** @type {Map<string, {id:string, code:string, deps:string[]}>} */
const modules = new Map();
/** @type {string[]} */
const order = [];
const IMPORT_RE = /^import\s*\{([^}]*)\}\s*from\s*['"](.+?)['"];?[ \t]*$/gm;
const EXPORT_RE = /^export\s+(?:async\s+)?(?:function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/gm;

/** @param {string} file absoluter Pfad */
function modId(file) {
  return '__m_' + rel(file).replace(/^src\//, '').replace(/\.js$/, '').replace(/[^A-Za-z0-9]/g, '_');
}

/** @param {string} file */
function visit(file) {
  if (modules.has(file)) return;
  modules.set(file, { id: modId(file), code: '', deps: [] });
  let code = read(file).replace(/^\/\/ @ts-check\s*\n/, '');
  /** @type {string[]} */ const destructure = [];
  code = code.replace(IMPORT_RE, (_m, names, spec) => {
    const dep = path.resolve(path.dirname(file), spec);
    if (!fs.existsSync(dep)) throw new Error(`Import nicht gefunden: ${spec} in ${rel(file)}`);
    visit(dep);
    const list = names.split(',').map((/** @type {string} */ s) => s.trim()).filter(Boolean);
    if (list.some((/** @type {string} */ n) => / as /.test(n))) throw new Error(`„as“ in Imports wird nicht unterstützt: ${rel(file)}`);
    destructure.push(`const { ${list.join(', ')} } = ${modId(dep)};`);
    /** @type {any} */ (modules.get(file)).deps.push(dep);
    return '';
  });
  if (/^\s*import\s/m.test(code)) throw new Error(`Nicht unterstützte import-Form in ${rel(file)}`);
  /** @type {string[]} */ const exportsList = [];
  code = code.replace(EXPORT_RE, (m, name) => { exportsList.push(name); return m.replace(/^export\s+/, ''); });
  if (/^export\s/m.test(code)) throw new Error(`Nicht unterstützte export-Form in ${rel(file)}`);
  const m = /** @type {any} */ (modules.get(file));
  m.code = `// ===== ${rel(file)} =====\nconst ${m.id} = (() => {\n${destructure.join('\n')}\n${code}\nreturn { ${exportsList.join(', ')} };\n})();\n`;
  order.push(file);
}
visit(path.join(SRC, 'main.js'));
const appScript = `(function () {\n'use strict';\n${order.map((f) => /** @type {any} */ (modules.get(f)).code).join('\n')}\n})();`;

// ---------- 3. HTML zusammensetzen ----------
const css = ['themes.css', 'base.css', 'components.css'].map((f) => read(path.join(SRC, 'styles', f))).join('\n');
const iconData = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(embed.logos.app)}`;
const safe = (/** @type {string} */ s) => s.replace(/<\/(script|style)/gi, '<\\/$1');

/**
 * @param {{manifest: boolean, vendor?: string}} o
 * @returns {string}
 */
function html(o) {
  const parts = {
    '%%TITLE%%': `${APP_CONFIG.shortName} – ${embed.i18n.de['app.subtitle']}`,
    '%%ICON%%': iconData,
    '%%MANIFEST%%': o.manifest ? '<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-192.png">' : '',
    '%%STYLE%%': css,
    '%%SCRIPT%%': safe((o.vendor ? `${o.vendor}\n;\n` : '') + appScript),
  };
  let out = read(path.join(SRC, 'index.html')).replace(/<!--[\s\S]*?-->\n?/, '');
  for (const [k, v] of Object.entries(parts)) out = out.split(k).join(v);
  return out;
}

const vendorFile = path.join(ROOT, 'vendor/xlsx.full.min.js');
const vendor = fs.existsSync(vendorFile) ? read(vendorFile) : '';
const V = APP_CONFIG.appVersion;
const base = `${APP_CONFIG.fileSlug}-v${V}`;

if (!RELEASE) {
  fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true });
  const tag = PRIVAT ? '-dev-privat' : '-dev';
  fs.writeFileSync(path.join(ROOT, 'build', `${APP_CONFIG.fileSlug}${tag}.html`), html({ manifest: false }));
  if (vendor) fs.writeFileSync(path.join(ROOT, 'build', `${APP_CONFIG.fileSlug}${tag}-SheetJS.html`), html({ manifest: false, vendor }));
  console.log(`Testversion gebaut: build/${APP_CONFIG.fileSlug}${tag}.html (${order.length} Module, Startdaten: ${PRIVAT ? 'PRIVAT' : 'öffentlich'})${vendor ? ' + SheetJS-Variante' : ''}`);
} else {
  // Versionsverlauf auf GitHub: versionen/v1, v2, v3 … (der alte Ordner releases/ bleibt nur lokal)
  const dir = path.join(ROOT, 'versionen', `v${V}`);
  if (fs.existsSync(path.join(dir, `${base}.html`))) {
    console.error(`ABBRUCH: versionen/v${V}/${base}.html existiert schon. Nichts wird überschrieben – bitte appVersion in src/config.js erhöhen.`);
    process.exit(1);
  }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${base}.html`), html({ manifest: false }));
  if (vendor) fs.writeFileSync(path.join(dir, `${base}-SheetJS.html`), html({ manifest: false, vendor }));

  // docs/ = GitHub Pages (PWA). Alte Dateien vorher sichern.
  const docs = path.join(ROOT, 'docs');
  fs.mkdirSync(docs, { recursive: true });
  const pageFiles = {
    'index.html': html({ manifest: true }),
    'manifest.webmanifest': read(path.join(SRC, 'pwa/manifest.webmanifest')),
    'sw.js': read(path.join(SRC, 'pwa/sw.js')).split('%%VERSION%%').join(String(V)),
  };
  for (const [name, content] of Object.entries(pageFiles)) {
    const target = path.join(docs, name);
    if (fs.existsSync(target)) {
      const alt = path.join(docs, 'alt');
      fs.mkdirSync(alt, { recursive: true });
      fs.copyFileSync(target, path.join(alt, `${name.replace(/(\.\w+)$/, '')}_vor-v${V}_${Date.now()}${path.extname(name)}`));
    }
    fs.writeFileSync(target, content);
  }
  for (const icon of ['icon-192.png', 'icon-512.png']) fs.copyFileSync(path.join(SRC, 'assets/logos', icon), path.join(docs, icon));
  // Jede Version bleibt online erreichbar: …/aaachilm/v1/, …/v2/ usw. (neue Ordner, nie überschrieben)
  const vDir = path.join(docs, `v${V}`);
  if (!fs.existsSync(vDir)) {
    fs.mkdirSync(vDir, { recursive: true });
    fs.writeFileSync(path.join(vDir, 'index.html'), html({ manifest: false }));
    if (vendor) fs.writeFileSync(path.join(vDir, `${base}-SheetJS.html`), html({ manifest: false, vendor }));
  }
  console.log(`Release gebaut: versionen/v${V}/${base}.html${vendor ? ` + ${base}-SheetJS.html` : ' (SheetJS-Variante fehlt: vendor/xlsx.full.min.js nicht vorhanden)'} · docs/ und docs/v${V}/ für GitHub Pages`);
}
