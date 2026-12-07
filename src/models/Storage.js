// @ts-check
/**
 * Storage.js – ein Zusatzspeicher eines Geräts (microSD, USB-C-Stick, SSD, Cloud).
 *
 * Der interne Speicher steht direkt im Device (`internal`), Zusatzspeicher hier.
 * Größen immer in GB (1 TB = 1000 GB wie bei Herstellerangaben).
 *
 * Verwendet von: Device, DevicesView (Balken + Prozent).
 */
import { Entity, numOrNull, str } from './Entity.js';
import { enumValue } from './enums.js';

/**
 * Gemeinsamer Wert für „Intervall-Erinnerung“ (z. B. Prepaid aktiv halten, Sicherungsgerät laden).
 * @typedef {Object} IntervalTask
 * @property {boolean} on
 * @property {number} intervalDays
 * @property {string} lastDone  JJJJ-MM-TT (leer = noch nie)
 */

/**
 * Liest eine Intervall-Erinnerung mit Standardwerten.
 * @param {any} d Rohdaten
 * @param {number} defDays Standard-Intervall in Tagen
 * @param {boolean} [defOn] Standard an/aus
 * @returns {IntervalTask}
 */
export function intervalTask(d, defDays, defOn = false) {
  return {
    on: d?.on === undefined ? defOn : !!d.on,
    intervalDays: Number(d?.intervalDays) > 0 ? Number(d.intervalDays) : defDays,
    lastDone: str(d?.lastDone),
  };
}

export class ExtraStorage extends Entity {
  /** @param {Record<string, any>} [d] */
  constructor(d = {}) {
    super(d, 'sto');
    /** @type {string} z. B. „Zusatzspeicher 1“ */ this.label = str(d.label);
    /** @type {string} */ this.type = enumValue('storageType', d.type);
    /** @type {string} z. B. „SanDisk Extreme“ */ this.maker = str(d.maker);
    /** @type {string} z. B. „USB-C“, „USB-A per Adapter“ */ this.connector = str(d.connector);
    /** @type {number|null} */ this.totalGb = numOrNull(d.totalGb);
    /** @type {number|null} */ this.usedGb = numOrNull(d.usedGb);
    /** @type {boolean} gerade angeschlossen / in Benutzung */ this.connected = d.connected !== false;
    /** @type {string} JJJJ-MM-TT */ this.updatedOn = str(d.updatedOn);
  }
}
