// @ts-check
/**
 * DeviceApp.js – Angaben zu EINER App auf EINEM Gerät (geräte-spezifische Liste).
 *
 * Wird erst angelegt, wenn man für ein Gerät etwas einträgt (sonst gelten Standardwerte).
 *
 * Verwendet von: AppData, AppController, AppsView (Geräte-Ansicht und globale Übersicht).
 */
import { Entity, numOrNull, str } from './Entity.js';
import { enumValue } from './enums.js';

export class DeviceApp extends Entity {
  /** @param {Record<string, any>} [d] */
  constructor(d = {}) {
    super(d, 'da');
    /** @type {string} */ this.deviceId = str(d.deviceId);
    /** @type {string} */ this.appId = str(d.appId);
    /** @type {boolean} */ this.wanted = d.wanted !== false;
    /** @type {string} Status auf diesem Gerät (leer = wie global) */
    this.status = d.status ? enumValue('appStatus', d.status) : '';
    /** @type {string} */ this.installed = enumValue('installed', d.installed ?? 'no');
    /** @type {string} */ this.performance = enumValue('performance', d.performance);
    /** @type {string} */ this.perfNote = str(d.perfNote);
    /** @type {number|null} belegter Speicher in MB */ this.sizeMb = numOrNull(d.sizeMb);
  }
}
