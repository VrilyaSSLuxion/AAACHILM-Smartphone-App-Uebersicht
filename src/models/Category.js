// @ts-check
/**
 * Category.js – ein Reiter in der Apps-Liste (z. B. „KI-Apps“).
 *
 * Name in beiden Sprachen (nameDe/nameEn). Eigene Reiter des Nutzers dürfen nur
 * einen Namen haben – dann wird er in beiden Sprachen gezeigt.
 * `isOther` = „Sonstige Apps“: steht immer ganz unten, kann nicht gelöscht werden.
 * `manualOrder` = Position, wenn in den Einstellungen „manuell sortieren“ gewählt ist.
 *
 * Verwendet von: AppData, AppController, AppsView.
 */
import { Entity, str } from './Entity.js';

export class Category extends Entity {
  /** @param {Record<string, any>} [d] */
  constructor(d = {}) {
    super(d, 'cat');
    /** @type {string} */ this.nameDe = str(d.nameDe);
    /** @type {string} */ this.nameEn = str(d.nameEn);
    /** @type {boolean} */ this.isOther = !!d.isOther;
    /** @type {number} */ this.manualOrder = Number.isFinite(d.manualOrder) ? d.manualOrder : 0;
  }

  /**
   * Anzeigename in der gewünschten Sprache (Rückfall auf die andere Sprache).
   * @param {string} lang „de“ oder „en“
   * @returns {string}
   */
  displayName(lang) {
    return (lang === 'en' ? this.nameEn || this.nameDe : this.nameDe || this.nameEn) || '?';
  }
}
