// @ts-check
/**
 * check-i18n.mjs – Prüfskript für die Übersetzungen.
 *
 * Meldet:
 *   1. Schlüssel, die nur in EINER Sprachdatei stehen (de.json ↔ en.json)
 *   2. fehlende Texte für Auswahlwerte (enum.<gruppe>.<wert>, aus src/models/enums.js)
 *   3. im Code verwendete Schlüssel, die in keiner Sprachdatei stehen
 *   4. (Warnung) mögliche fest eingebaute Texte in Views/Controllern
 *   5. leere Texte und Platzhalter ({name}), die nur in einer Sprache vorkommen
 * Exit-Code 1 bei Fehlern 1–3/5 → der Build bricht ab.
 *
 * Aufruf: node tools/check-i18n.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const langs = Object.fromEntries(['de', 'en'].map((l) => [l, JSON.parse(fs.readFileSync(path.join(SRC, `i18n/${l}.json`), 'utf8'))]));
const { ENUMS } = await import(pathToFileURL(path.join(SRC, 'models/enums.js')).href);

/** @type {string[]} */ const errors = [];
/** @type {string[]} */ const warnings = [];

// 1. Schlüssel-Abgleich
for (const [a, b] of [['de', 'en'], ['en', 'de']]) {
  for (const k of Object.keys(langs[a])) if (!(k in langs[b])) errors.push(`Fehlt in ${b}.json: ${k}`);
}
// 5. Leere Texte / Platzhalter
for (const k of Object.keys(langs.de)) {
  for (const l of ['de', 'en']) if (k in langs[l] && !String(langs[l][k]).trim()) errors.push(`Leerer Text in ${l}.json: ${k}`);
  if (!(k in langs.en)) continue;
  const ph = (/** @type {string} */ s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
  if (ph(langs.de[k]) !== ph(langs.en[k])) errors.push(`Platzhalter unterschiedlich: ${k} (de: ${ph(langs.de[k])} / en: ${ph(langs.en[k])})`);
}

// 2. Auswahlwerte
for (const [group, values] of Object.entries(ENUMS)) {
  for (const v of /** @type {string[]} */ (values)) {
    if (group === 'memoryType' && v) continue; // technische Bezeichnungen, nicht übersetzt
    const key = `enum.${group}.${v || 'empty'}`;
    for (const l of ['de', 'en']) if (!(key in langs[l])) errors.push(`Fehlt in ${l}.json: ${key}`);
  }
}

// Dynamisch zusammengesetzte Schlüssel (im Code per Vorlage gebildet)
const dynamic = [
  ...ENUMS.theme.flatMap((/** @type {string} */ t) => [`theme.${t}`, `theme.${t}.sub`]),
  ...['local', 'github', 'gdrive', 'webde'].flatMap((k) => [`set.target.${k}`, `info.set.target.${k}`]),
  ...['off', 'daily', 'weekly'].map((k) => `set.autoExport.${k}`),
  ...['apps', 'deviceApps', 'devices', 'subscriptions'].map((k) => `table.${k}`),
  ...['categories', 'apps', 'subscriptions', 'devices', 'deviceApps', 'reminders', 'planned'].map((k) => `list.${k}`),
  ...['own', 'sheetjs'].map((k) => `set.xlsx.${k}`),
  ...['de', 'en'].map((k) => `lang.${k}`),
  ...['indexeddb', 'localstorage', 'memory'].map((k) => `backend.${k}`),
  ...['default', 'granted', 'denied', 'unsupported'].map((k) => `rem.perm.${k}`),
  ...[0, 1, 2, 3, 4, 5, 6].map((d) => `weekday.${d}`),
  ...['name', 'art', 'platform', 'what', 'inMine', 'idea'].map((c) => `similar.col.${c}`),
  ...['extraStorages', 'simSlots', 'recoveryAccounts'].map((k) => `devices.dialog.${k}`),
  ...['charge', 'updates'].flatMap((k) => [`devices.backup.${k}`, `ics.backup.${k}`]),
  ...['5', '6', 'X'].map((d) => `ip.dust.${d}`),
  ...['4', '7', '8', '9', 'X'].map((d) => `ip.water.${d}`),
];
for (const key of dynamic) for (const l of ['de', 'en']) if (!(key in langs[l])) errors.push(`Fehlt in ${l}.json (dynamisch): ${key}`);

// 3. Im Code verwendete Schlüssel
const prefixes = new Set(Object.keys(langs.de).map((k) => k.split('.')[0]));
/** @param {string} dir @returns {string[]} */
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === 'generated' ? [] : walk(path.join(dir, e.name))) : e.name.endsWith('.js') ? [path.join(dir, e.name)] : []);
const files = walk(SRC);
/** @type {Set<string>} */ const used = new Set();
for (const f of files) {
  const code = fs.readFileSync(f, 'utf8');
  for (const m of code.matchAll(/['"`]((?:[a-z][A-Za-z0-9]*\.)+[A-Za-z0-9]+)['"`]/g)) {
    const key = m[1];
    if (!prefixes.has(key.split('.')[0]) || /\.(js|json|svg|html)$/.test(key)) continue;
    if (['github.owner', 'github.repo', 'github.path', 'github.branch'].includes(key) === false && /^(reminders|targets|local)\./.test(key)) continue;
    used.add(key);
    for (const l of ['de', 'en']) if (!(key in langs[l])) errors.push(`Im Code verwendet, fehlt in ${l}.json: ${key}  (${path.relative(ROOT, f)})`);
  }
  // 4. mögliche fest eingebaute Texte (nur Views/Controller, ohne Kommentare)
  if (/[\\/](views|controllers)[\\/]/.test(f)) {
    code.split('\n').forEach((line, i) => {
      const s = line.trim();
      if (s.startsWith('*') || s.startsWith('//') || s.startsWith('/*')) return;
      const m = /(['"`])([A-ZÄÖÜ][a-zäöüß]+ [a-zäöüß][^'"`]*|[^'"`]*[äöüÄÖÜß][^'"`]*)\1/.exec(s);
      if (m) warnings.push(`Möglicher fester Text: ${path.relative(ROOT, f)}:${i + 1}: ${m[0].slice(0, 70)}`);
    });
  }
}

const unused = Object.keys(langs.de).filter((k) => !used.has(k) && !k.startsWith('enum.') && !dynamic.includes(k));
if (warnings.length) console.log(`⚠ ${warnings.length} Warnung(en):\n  ${warnings.join('\n  ')}`);
console.log(`i18n: ${Object.keys(langs.de).length} Schlüssel (de) / ${Object.keys(langs.en).length} (en), ${used.size} im Code gefunden, ${unused.length} nicht direkt gefunden (evtl. dynamisch).`);
if (errors.length) {
  console.error(`✖ ${errors.length} Fehler:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log('✔ Alle Texte in beiden Sprachen vorhanden.');
