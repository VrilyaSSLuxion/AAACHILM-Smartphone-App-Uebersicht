// @ts-check
/**
 * make-logo.mjs – erzeugt das AAACHILM-App-Logo aus dem Argos-Tracker-Symbol.
 *
 * Zweck:
 *   Das Symbol (Münzrand, Blume des Lebens, Pentagramm, Transmutationskreis, Kreuz,
 *   Zeichen des Steins) bleibt 1:1 erhalten. Entfernt wird nur die Schrift
 *   „ARGOS-TRACKER“ und „AUGUR · RADAR · GOLD · OMEN · SIGNAL“. Eingesetzt wird:
 *     - goldener Außenring oben und unten: der Kurzname (Standard „AAACHILM“)
 *     - innerer Ring rundherum: die Wörter des Namens (AEGIS · ARCA · …)
 *
 * Abhängigkeiten: nur Node.js (fs, path). Liest den Namen aus src/config.js.
 * Eingabe:  src/assets/logos/argos-vorlage.svg  (Kopie aus dem Argos-Ordner; der Argos-Ordner wird nie verändert)
 * Ausgabe:  src/assets/logos/app-logo.svg
 *
 * Aufruf:   node tools/make-logo.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_CONFIG } from '../src/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src/assets/logos/argos-vorlage.svg');
const DST = path.join(ROOT, 'src/assets/logos/app-logo.svg');

const C = 48;                 // Mittelpunkt (viewBox 0 0 96 96)
const OUTER_R = 43.86;        // Radius der Buchstaben im goldenen Münzrand (gemessen im Argos-Logo)
const INNER_R = 35.95;        // Radius des inneren Schriftrings
const OUTER_STEP = 7.35;      // Winkelabstand der Buchstaben außen (Grad)
const DOT = '·';

/**
 * Ein Buchstabe als SVG-<text>, tangential auf dem Kreis ausgerichtet.
 * @param {string} ch Zeichen
 * @param {number} angleDeg Winkel auf dem Kreis (0° = rechts, -90° = oben)
 * @param {number} r Radius
 * @param {number} rot Drehung des Zeichens
 * @param {number} size Schriftgröße
 * @param {number} dy Grundlinien-Verschiebung
 * @param {string} fill Farbe
 * @returns {string}
 */
function glyph(ch, angleDeg, r, rot, size, dy, fill) {
  const a = (angleDeg * Math.PI) / 180;
  const x = (C + r * Math.cos(a)).toFixed(2);
  const y = (C + r * Math.sin(a)).toFixed(2);
  return `<text x="${x}" y="${y}" transform="rotate(${rot.toFixed(2)} ${x} ${y})" font-family="Arial" font-size="${size}" font-weight="800" fill="${fill}" text-anchor="middle" dy="${dy}">${ch}</text>`;
}

/**
 * Schrift im Außenring: oben im Uhrzeigersinn, unten gegen den Uhrzeigersinn (beide lesbar).
 * @param {string} word
 * @returns {string}
 */
function outerRing(word) {
  // relative Buchstabenbreiten (Arial fett), damit schmale Zeichen wie „I“ keine Lücke reißen
  /** @type {Record<string, number>} */
  const W = { I: 0.45, J: 0.8, L: 0.88, M: 1.15, W: 1.3, '-': 0.6 };
  const w = [...word].map((ch) => W[ch] ?? 1);
  // Mittelpunkte der Zeichen entlang des Bogens (in Einheiten von OUTER_STEP)
  /** @type {number[]} */
  const pos = [];
  let acc = 0;
  w.forEach((wi, i) => { if (i > 0) acc += (w[i - 1] + wi) / 2; pos.push(acc); });
  const half = (acc * OUTER_STEP) / 2;
  let s = '';
  for (let i = 0; i < word.length; i++) {
    const top = -90 - half + pos[i] * OUTER_STEP;
    s += glyph(word[i], top, OUTER_R, top + 90, 6.8, 2.35, '#16161b');
    const bottom = 90 + half - pos[i] * OUTER_STEP;
    s += glyph(word[i], bottom, OUTER_R, bottom - 90, 6.8, 2.35, '#16161b');
  }
  return s;
}

/**
 * Schrift im inneren Ring: alle Wörter rundherum, getrennt durch „·“.
 * Abstände wie im Argos-Logo (Buchstabe 1, vor Punkt 1,62, nach Punkt 1,24), auf 360° skaliert.
 * @param {string[]} words
 * @returns {string}
 */
function innerRing(words) {
  /** @type {{ch:string, gapAfter:number}[]} */
  const items = [];
  words.forEach((w) => {
    [...w].forEach((ch, i) => items.push({ ch, gapAfter: i === w.length - 1 ? 1.62 : 1 }));
    items.push({ ch: DOT, gapAfter: 1.24 });
  });
  const total = items.reduce((a, b) => a + b.gapAfter, 0);
  const unit = 360 / total;
  const size = Math.min(5.1, +(unit * 0.62).toFixed(2));
  let angle = -90 - (unit * (words[0].length - 1)) / 2; // erstes Wort mittig oben
  let s = '';
  for (const it of items) {
    s += glyph(it.ch, angle, INNER_R, angle + 90, size, +(size * 0.353).toFixed(2), '#d4a017');
    angle += it.gapAfter * unit;
  }
  return s;
}

const svg = fs.readFileSync(SRC, 'utf8')
  .replace(/<!--[\s\S]*?-->/, `<!-- ${APP_CONFIG.shortName} · App-Logo · Symbol aus Argos Tracker / ABEM Vault, Schrift ersetzt (tools/make-logo.mjs) -->`)
  .replace(/<text[^>]*>[^<]*<\/text>/g, '');
const words = APP_CONFIG.nameWords.map((w) => w.toUpperCase());
const out = svg.replace('</svg>', outerRing(APP_CONFIG.shortName.toUpperCase()) + innerRing(words) + '</svg>');
fs.writeFileSync(DST, out);
console.log('Logo geschrieben:', path.relative(ROOT, DST), `(${out.length} Bytes, ${words.length} Wörter im Innenring)`);
