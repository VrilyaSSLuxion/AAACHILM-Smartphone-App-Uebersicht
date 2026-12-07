// @ts-check
/**
 * ExportImportService.js – JSON-Export/-Import mit Zeitstempel, Gerät, Vergleich und Zusammenführen.
 *
 * Exportdatei:
 *   { format:"AAACHILM", appVersion, schemaVersion, exportedOn (Gerät), exportedAt (ISO), dataChangedAt, data:{…} }
 *   Dateiname: AAACHILM_<Gerät>_<JJJJ-MM-TT>_<HHMM>.json
 * Import:
 *   - Migration auf aktuelles Schema
 *   - Warnung, wenn die Datei älter ist als der aktuelle Stand
 *   - Vergleich (neu / geändert / nur hier) pro Liste
 *   - „ersetzen“ oder „zusammenführen“ (pro Datensatz gewinnt der neuere `updatedAt`)
 * Datenschutz: Rufnummern werden entfernt, außer „Rufnummern mitnehmen“ ist an.
 * Lokale Werte (GitHub-Token, Gerätename) sind nie in den Daten.
 *
 * Abhängigkeiten: config.js, AppData, MigrationService.
 * Verwendet von: SettingsController (Knöpfe), GitHubSyncService, Auto-Export.
 */
import { APP_CONFIG } from '../config.js';
import { AppData, DATA_LISTS } from '../models/AppData.js';
import { migrate } from './MigrationService.js';

/**
 * @typedef {Object} ImportPreview
 * @property {Record<string, any>} rawData     migrierte Rohdaten
 * @property {string} exportedAt
 * @property {string} exportedOn
 * @property {string} fileChangedAt          letzte inhaltliche Änderung laut Datei
 * @property {boolean} olderThanCurrent
 * @property {boolean} tooNew                 Datei aus neuerer Programmversion
 * @property {Record<string, {added:number, changed:number, onlyHere:number, same:number}>} diff
 */

/**
 * Macht aus einem Gerätenamen einen sicheren Dateinamen-Teil („Samsung Galaxy A11“ → „Samsung-Galaxy-A11“).
 * @param {string} s
 * @returns {string}
 */
export function slug(s) {
  return String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'Geraet';
}

/**
 * Entfernt Rufnummern aus einer Daten-Kopie (für Export/Sync ohne Rufnummern).
 * @param {Record<string, any>} json
 * @returns {Record<string, any>}
 */
export function stripPhoneNumbers(json) {
  (json.devices || []).forEach((/** @type {any} */ d) => (d.simSlots || []).forEach((/** @type {any} */ s) => { s.number = ''; }));
  return json;
}

export class ExportImportService {
  /**
   * Erzeugt Exportinhalt und Dateinamen.
   * @param {AppData} data
   * @param {{deviceName:string, includePhones:boolean, now?:Date}} opt
   * @returns {{filename:string, text:string, exportedAt:string}}
   */
  buildExport(data, opt) {
    const now = opt.now || new Date();
    const json = data.toJSON();
    if (!opt.includePhones) stripPhoneNumbers(json);
    const exportedAt = now.toISOString();
    const file = {
      format: APP_CONFIG.shortName,
      appVersion: APP_CONFIG.appVersion,
      schemaVersion: APP_CONFIG.schemaVersion,
      exportedOn: opt.deviceName || '',
      exportedAt,
      dataChangedAt: data.meta.dataChangedAt,
      phonesIncluded: !!opt.includePhones,
      data: json,
    };
    const p = (/** @type {number} */ n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}_${p(now.getHours())}${p(now.getMinutes())}`;
    const filename = `${APP_CONFIG.fileSlug}_${slug(opt.deviceName)}_${stamp}.json`;
    return { filename, text: JSON.stringify(file, null, 2), exportedAt };
  }

  /**
   * Liest eine Importdatei, migriert sie und vergleicht mit dem aktuellen Stand.
   * Wirft Error('import.errFormat'), wenn die Datei kein AAACHILM-Export ist.
   * @param {string} text Dateiinhalt
   * @param {AppData} current aktueller Stand
   * @returns {ImportPreview}
   */
  preview(text, current) {
    /** @type {any} */ let file;
    try { file = JSON.parse(text); } catch { throw new Error('import.errJson'); }
    const raw = file && file.data && typeof file.data === 'object' ? file.data : file;
    if (!raw || !Array.isArray(raw.apps)) throw new Error('import.errFormat');
    const { data, tooNew } = migrate(raw);
    const fileChangedAt = file.dataChangedAt || raw.meta?.dataChangedAt || file.exportedAt || '';
    const curChanged = current.meta.dataChangedAt || '';
    return {
      rawData: data,
      exportedAt: file.exportedAt || raw.meta?.exportedAt || '',
      exportedOn: file.exportedOn || raw.meta?.deviceName || '',
      fileChangedAt,
      olderThanCurrent: !!(fileChangedAt && curChanged && fileChangedAt < curChanged),
      tooNew,
      diff: this.diff(current.toJSON(), data),
    };
  }

  /**
   * Vergleicht zwei Datenstände Liste für Liste (nach ID).
   * @param {Record<string, any>} cur
   * @param {Record<string, any>} inc
   * @returns {Record<string, {added:number, changed:number, onlyHere:number, same:number}>}
   */
  diff(cur, inc) {
    /** @type {Record<string, {added:number, changed:number, onlyHere:number, same:number}>} */
    const out = {};
    for (const list of DATA_LISTS) {
      const a = new Map((cur[list] || []).map((/** @type {any} */ x) => [x.id, x]));
      const b = new Map((inc[list] || []).map((/** @type {any} */ x) => [x.id, x]));
      const r = { added: 0, changed: 0, onlyHere: 0, same: 0 };
      b.forEach((x, id) => {
        const y = a.get(id);
        if (!y) r.added++;
        else if (JSON.stringify(stripMeta(x)) === JSON.stringify(stripMeta(y))) r.same++;
        else r.changed++;
      });
      a.forEach((_, id) => { if (!b.has(id)) r.onlyHere++; });
      out[list] = r;
    }
    return out;
  }

  /**
   * Ergebnis „ersetzen“: komplett die Importdaten (lokale Einstellungen bleiben unberührt).
   * Rufnummern, die in der Datei fehlen (Export ohne Rufnummern), werden aus dem aktuellen Stand übernommen.
   * @param {AppData} current
   * @param {Record<string, any>} incoming migrierte Rohdaten
   * @returns {AppData}
   */
  replace(current, incoming) {
    const next = AppData.fromJSON(incoming);
    keepPhones(current, next);
    return next;
  }

  /**
   * Ergebnis „zusammenführen“: alle Datensätze beider Stände; bei gleicher ID gewinnt der neuere.
   * Einstellungen: die aktuellen bleiben.
   * @param {AppData} current
   * @param {Record<string, any>} incoming
   * @returns {AppData}
   */
  merge(current, incoming) {
    const cur = current.toJSON();
    /** @type {Record<string, any>} */
    const out = { ...cur };
    for (const list of DATA_LISTS) {
      const map = new Map((cur[list] || []).map((/** @type {any} */ x) => [x.id, x]));
      (incoming[list] || []).forEach((/** @type {any} */ x) => {
        const y = map.get(x.id);
        if (!y || String(x.updatedAt || '') > String(y.updatedAt || '')) map.set(x.id, x);
      });
      out[list] = [...map.values()];
    }
    const next = AppData.fromJSON(out);
    keepPhones(current, next);
    return next;
  }
}

/**
 * Feld-Vergleich ohne Zeitstempel.
 * @param {Record<string, any>} x
 * @returns {Record<string, any>}
 */
function stripMeta(x) {
  const { updatedAt, createdAt, ...rest } = x;
  return rest;
}

/**
 * Leere Rufnummern im neuen Stand aus dem alten Stand auffüllen (gleiche SIM-ID).
 * @param {AppData} from
 * @param {AppData} to
 */
function keepPhones(from, to) {
  /** @type {Map<string, string>} */
  const nums = new Map();
  from.devices.forEach((d) => d.simSlots.forEach((s) => { if (s.number) nums.set(s.id, s.number); }));
  to.devices.forEach((d) => d.simSlots.forEach((s) => { if (!s.number && nums.has(s.id)) s.number = /** @type {string} */ (nums.get(s.id)); }));
}
