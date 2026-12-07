// @ts-check
/**
 * PlannedItem.js – ein Eintrag im Reiter „Für später geplant“.
 *
 * Start-Einträge haben Text in beiden Sprachen; eigene Einträge nur `textDe`
 * (wird dann in beiden Sprachen gezeigt – Nutzertexte werden nicht übersetzt).
 *
 * Verwendet von: AppData, PlannedView.
 */
import { Entity, str } from './Entity.js';

export class PlannedItem extends Entity {
  /** @param {Record<string, any>} [d] */
  constructor(d = {}) {
    super(d, 'plan');
    /** @type {string} */ this.textDe = str(d.textDe);
    /** @type {string} */ this.textEn = str(d.textEn);
    /** @type {boolean} */ this.done = !!d.done;
    /** @type {'start'|'user'} */ this.source = d.source === 'start' ? 'start' : 'user';
  }

  /** @param {string} lang @returns {string} */
  displayText(lang) {
    return lang === 'en' ? this.textEn || this.textDe : this.textDe || this.textEn;
  }
}
