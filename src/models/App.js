// @ts-check
/**
 * App.js – ein Eintrag der globalen App-Liste (Katalog), unabhängig vom Gerät.
 *
 * Geräte-spezifische Angaben (installiert, Performance …) stehen in DeviceApp.
 * Abo-Details stehen in Subscription (Verknüpfung über `subscriptionId`).
 *
 * Verwendet von: AppData, AppController, AppsView, CompatibilityService, TableExportService.
 */
import { Entity, str } from './Entity.js';
import { enumValue } from './enums.js';

/**
 * @typedef {Object} MinOs
 * @property {string} android  z. B. „10“ (leer = keine Angabe)
 * @property {string} ios      z. B. „17“
 */

export class App extends Entity {
  /** @param {Record<string, any>} [d] */
  constructor(d = {}) {
    super(d, 'app');
    /** @type {string} */ this.name = str(d.name);
    /** @type {string} */ this.categoryId = str(d.categoryId);
    /** @type {string} */ this.platform = enumValue('platform', d.platform);
    /** @type {string} */ this.status = enumValue('appStatus', d.status);
    /** @type {string} */ this.note = str(d.note);
    /** @type {string} */ this.costType = enumValue('costType', d.costType);
    /** @type {string} */ this.subscriptionId = str(d.subscriptionId);
    /** @type {boolean} */ this.hasLogin = !!d.hasLogin;
    /** @type {string} */ this.privacyNote = str(d.privacyNote);
    /** @type {string} */ this.privacyLevel = enumValue('privacyLevel', d.privacyLevel);
    /** @type {MinOs} */ this.minOs = { android: str(d.minOs?.android), ios: str(d.minOs?.ios) };
  }
}
