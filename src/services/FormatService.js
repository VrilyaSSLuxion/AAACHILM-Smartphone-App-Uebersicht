// @ts-check
/**
 * FormatService.js – Zahlen, Datum, Speichergrößen, Geld, Watt, Rufnummern hübsch anzeigen.
 *
 * Alle Ausgaben richten sich nach der aktuellen Sprache (I18nService.locale()).
 * Reine Rechen-Hilfen (ohne Sprache) sind als einzelne Funktionen exportiert, damit Tests sie direkt nutzen.
 *
 * Verwendet von: Views, TableExportService, ReminderService.
 */

/**
 * Maskiert eine Rufnummer: „+49 151 12345948“ → „+49 151 •••• 948“.
 * @param {string} num
 * @returns {string}
 */
export function maskPhone(num) {
  const s = String(num || '').trim();
  if (!s) return '';
  const digits = s.replace(/\D/g, '');
  if (digits.length < 6) return '••••';
  const parts = s.split(/\s+/);
  const head = parts.length >= 3 ? parts.slice(0, 2).join(' ') : s.slice(0, Math.min(6, s.length - 3));
  return `${head} •••• ${digits.slice(-3)}`;
}

/**
 * Lokales Datum als JJJJ-MM-TT (ohne Zeitzonen-Verschiebung).
 * @param {Date} d
 * @returns {string}
 */
export function isoDay(d) {
  const p = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Liest JJJJ-MM-TT als lokales Datum (Mitternacht) oder null.
 * @param {string} s
 * @returns {Date|null}
 */
export function parseDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

/**
 * Ganze Tage zwischen zwei Daten (b − a), Uhrzeit wird ignoriert.
 * @param {Date} a
 * @param {Date} b
 * @returns {number}
 */
export function daysBetween(a, b) {
  const A = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const B = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((B - A) / 86400000);
}

export class FormatService {
  /** @param {import('./I18nService.js').I18nService} i18n */
  constructor(i18n) {
    this.i18n = i18n;
  }

  /** @param {number|null|undefined} n @param {number} [digits] @returns {string} */
  num(n, digits = 1) {
    if (n === null || n === undefined || !Number.isFinite(n)) return '–';
    return new Intl.NumberFormat(this.i18n.locale(), { maximumFractionDigits: digits }).format(n);
  }

  /** @param {number|null} n @param {string} [cur] @returns {string} */
  money(n, cur = 'EUR') {
    if (n === null || !Number.isFinite(n)) return this.i18n.t('common.amountMissing');
    return new Intl.NumberFormat(this.i18n.locale(), { style: 'currency', currency: cur || 'EUR' }).format(n);
  }

  /**
   * Speichergröße: unter 1000 GB in GB, sonst in TB.
   * @param {number|null} gb
   * @returns {string}
   */
  size(gb) {
    if (gb === null || gb === undefined) return '–';
    return gb >= 1000 ? `${this.num(gb / 1000, 2)} TB` : `${this.num(gb, 1)} GB`;
  }

  /** @param {number|null} mb @returns {string} */
  sizeMb(mb) {
    if (mb === null || mb === undefined) return '';
    return mb >= 1000 ? `${this.num(mb / 1000, 2)} GB` : `${this.num(mb, 0)} MB`;
  }

  /**
   * Datum lang (z. B. „1. November 2023“) aus JJJJ-MM-TT oder ISO.
   * @param {string} s
   * @returns {string}
   */
  date(s) {
    const d = parseDay(s) || (s ? new Date(s) : null);
    if (!d || isNaN(+d)) return '–';
    return new Intl.DateTimeFormat(this.i18n.locale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  }

  /** Datum + Uhrzeit kurz aus ISO. @param {string} iso @returns {string} */
  dateTime(iso) {
    if (!iso) return this.i18n.t('common.never');
    const d = new Date(iso);
    if (isNaN(+d)) return '–';
    return new Intl.DateTimeFormat(this.i18n.locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(d);
  }

  /**
   * „heute“ / „morgen“ / „in 5 Tagen“.
   * @param {number} n Tage ab heute
   * @returns {string}
   */
  inDays(n) {
    return this.i18n.t(n <= 0 ? 'common.today' : n === 1 ? 'common.tomorrow' : 'common.inDays', { n });
  }

  /** Prozent ganzzahlig. @param {number|null} used @param {number|null} total @returns {number|null} */
  pct(used, total) {
    if (used === null || total === null || !total) return null;
    return Math.round((used / total) * 100);
  }

  /**
   * Dauer seit einem Datum in Jahren/Monaten, z. B. „1 Jahr 3 Monate“.
   * @param {string} since JJJJ-MM-TT
   * @param {Date} [now]
   * @returns {string}
   */
  durationSince(since, now = new Date()) {
    const d = parseDay(since);
    if (!d) return '–';
    let months = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
    if (now.getDate() < d.getDate()) months--;
    months = Math.max(0, months);
    const y = Math.floor(months / 12), m = months % 12;
    const parts = [];
    if (y) parts.push(this.i18n.t(y === 1 ? 'common.year1' : 'common.years', { n: y }));
    if (m || !y) parts.push(this.i18n.t(m === 1 ? 'common.month1' : 'common.months', { n: m }));
    return parts.join(' ');
  }
}
