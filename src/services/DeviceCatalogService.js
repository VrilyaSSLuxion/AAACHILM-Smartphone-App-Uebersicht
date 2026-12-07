// @ts-check
/**
 * DeviceCatalogService.js – „Daten holen“ für Geräte.
 *
 * Varianten (alle wählbar):
 *   1. manuell eintragen (Formular)
 *   2. eingebaute Geräteliste (data/device-catalog.json) → füllt leere Felder automatisch
 *   3. „Im Internet nachschlagen“ → öffnet eine Websuche (GSMArena, Google, DuckDuckGo) zum Modell
 *   4. automatischer Abruf aus Online-Datenbank → „Für später geplant“
 *
 * Abhängigkeiten: Device-Model.
 * Verwendet von: DeviceController, DevicesView.
 */
import { Device } from '../models/Device.js';

/** Suchmaschinen für „Im Internet nachschlagen“. */
export const LOOKUP_ENGINES = Object.freeze({
  gsmarena: (/** @type {string} */ q) => `https://www.gsmarena.com/results.php3?sQuickSearch=yes&sName=${encodeURIComponent(q)}`,
  google: (/** @type {string} */ q) => `https://www.google.com/search?q=${encodeURIComponent(q + ' specs')}`,
  duckduckgo: (/** @type {string} */ q) => `https://duckduckgo.com/?q=${encodeURIComponent(q + ' specs')}`,
});

/**
 * Überträgt Werte aus `src` in `dst`, aber nur dort, wo `dst` leer ist (nichts überschreiben).
 * @param {Record<string, any>} dst
 * @param {Record<string, any>} src
 * @returns {number} Anzahl übernommener Felder
 */
export function fillEmpty(dst, src) {
  let n = 0;
  for (const [k, v] of Object.entries(src)) {
    if (v === null || v === undefined || v === '') continue;
    const cur = dst[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && cur && typeof cur === 'object' && !Array.isArray(cur)) n += fillEmpty(cur, v);
    else if (cur === null || cur === undefined || cur === '' || (Array.isArray(cur) && cur.length === 0)) { dst[k] = Array.isArray(v) ? [...v] : v; n++; }
  }
  return n;
}

export class DeviceCatalogService {
  /** @param {{devices: Record<string, any>[]}} catalog */
  constructor(catalog) {
    this.catalog = catalog.devices || [];
  }

  /** Einträge der eingebauten Liste. @returns {Record<string, any>[]} */
  list() {
    return this.catalog;
  }

  /**
   * Füllt leere Felder eines Geräts aus einem Katalogeintrag.
   * @param {Device} device
   * @param {string} catalogId
   * @returns {number} Anzahl übernommener Felder
   */
  apply(device, catalogId) {
    const entry = this.catalog.find((c) => c.catalogId === catalogId);
    if (!entry) return 0;
    const { catalogId: _ignore, label: _l, ...values } = entry;
    const n = fillEmpty(/** @type {any} */ (device), values);
    // Normalisieren (z. B. Zahlen, Standardwerte) durch neues Model
    Object.assign(device, new Device(JSON.parse(JSON.stringify(device))));
    return n;
  }

  /**
   * Link für die Websuche zum Modell.
   * @param {Device} device
   * @param {keyof typeof LOOKUP_ENGINES} engine
   * @returns {string}
   */
  lookupUrl(device, engine) {
    const q = device.makerModel() || device.name;
    return (LOOKUP_ENGINES[engine] || LOOKUP_ENGINES.gsmarena)(q);
  }
}
