// @ts-check
/**
 * I18nService.js – alle sichtbaren Texte kommen aus den Sprachdateien (i18n/de.json, i18n/en.json).
 *
 * Regeln:
 *   - Im Code stehen nur Schlüssel (z. B. t('tab.apps')), nie fertige Texte.
 *   - Platzhalter: {name} im Text wird durch params.name ersetzt; {app} = Kurzname aus config.js.
 *   - Fehlt ein Schlüssel, wird Deutsch, sonst der Schlüssel selbst angezeigt (und in der Konsole gemeldet).
 *   - HTML-Attribute: data-i18n (Text), data-i18n-title (Tooltip), data-i18n-placeholder.
 *   - Nutzertexte (Notizen) werden nicht übersetzt.
 *
 * Abhängigkeiten: EventBus (meldet 'lang'), config.js.
 * Verwendet von: allen Views, ReminderService (Meldungstexte), ExportImportService (Spaltenköpfe).
 */
import { APP_CONFIG } from '../config.js';

export class I18nService {
  /**
   * @param {Record<string, Record<string, string>>} dicts { de: {...}, en: {...} }
   * @param {import('./EventBus.js').EventBus} bus
   */
  constructor(dicts, bus) {
    this.dicts = dicts;
    this.bus = bus;
    /** @type {string} */ this.lang = 'de';
    /** @type {Set<string>} bereits gemeldete fehlende Schlüssel */ this.missing = new Set();
  }

  /** Verfügbare Sprachen. @returns {string[]} */
  languages() {
    return Object.keys(this.dicts);
  }

  /**
   * Sprache wechseln (löst 'lang' aus).
   * @param {string} lang
   */
  setLang(lang) {
    if (!this.dicts[lang] || lang === this.lang) return;
    this.lang = lang;
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
    this.bus.emit('lang', lang);
  }

  /**
   * Text zu einem Schlüssel.
   * @param {string} key z. B. 'tab.apps'
   * @param {Record<string, string|number>} [params] Platzhalterwerte
   * @returns {string}
   */
  t(key, params = {}) {
    let s = this.dicts[this.lang]?.[key] ?? this.dicts.de?.[key];
    if (s === undefined) {
      if (!this.missing.has(key)) { this.missing.add(key); console.warn('[i18n] fehlt:', key); }
      return key;
    }
    const all = { app: APP_CONFIG.shortName, ...params };
    return s.replace(/\{(\w+)\}/g, (m, k) => (k in all ? String(all[k]) : m));
  }

  /**
   * Prüft, ob ein Schlüssel existiert.
   * @param {string} key
   * @returns {boolean}
   */
  has(key) {
    return key in (this.dicts[this.lang] || {}) || key in (this.dicts.de || {});
  }

  /**
   * Text für einen Auswahlwert (enum).
   * @param {string} group z. B. 'appStatus'
   * @param {string} value z. B. 'need'
   * @returns {string}
   */
  e(group, value) {
    return this.t(`enum.${group}.${value || 'empty'}`);
  }

  /**
   * Übersetzt alle markierten Elemente unterhalb von `root`.
   * @param {ParentNode} root
   */
  apply(root) {
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = this.t(/** @type {HTMLElement} */ (el).dataset.i18n || ''); });
    root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.setAttribute('title', this.t(/** @type {HTMLElement} */ (el).dataset.i18nTitle || '')); });
    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.setAttribute('placeholder', this.t(/** @type {HTMLElement} */ (el).dataset.i18nPlaceholder || '')); });
  }

  /**
   * Sortiert alphabetisch nach den Regeln der aktuellen Sprache (Ä bei A usw.).
   * @template T
   * @param {T[]} list
   * @param {(x:T)=>string} keyFn liefert den Sortiertext
   * @returns {T[]} neue, sortierte Liste
   */
  sortBy(list, keyFn) {
    const coll = new Intl.Collator(this.lang, { sensitivity: 'base', numeric: true });
    return [...list].sort((a, b) => coll.compare(keyFn(a), keyFn(b)));
  }

  /** Sprachcode für Intl (de-DE / en-GB). @returns {string} */
  locale() {
    return this.lang === 'en' ? 'en-GB' : 'de-DE';
  }
}
