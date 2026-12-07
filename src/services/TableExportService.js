// @ts-check
/**
 * TableExportService.js – Export als Tabelle: CSV (eine Tabelle pro Datei) und Excel .xlsx (alle Blätter).
 *
 * Tabellen: Apps · Apps pro Gerät · Geräte · Abos. Spaltenköpfe und Auswahlwerte in der aktuellen Sprache.
 * Excel: wahlweise eigener Schreiber (XlsxWriter, immer verfügbar) oder SheetJS (nur in der
 * Variante „mit SheetJS“ eingebettet; sonst automatisch eigener Schreiber).
 * Rufnummern nur, wenn „Rufnummern mitnehmen“ an ist.
 *
 * Abhängigkeiten: I18nService, FormatService (maskPhone), XlsxWriter, optional globales `XLSX` (SheetJS).
 * Verwendet von: SettingsController.
 */
import { writeXlsx } from './XlsxWriter.js';

/** @typedef {'apps'|'deviceApps'|'devices'|'subscriptions'} TableName */
export const TABLES = /** @type {TableName[]} */ (['apps', 'deviceApps', 'devices', 'subscriptions']);

export class TableExportService {
  /** @param {import('./I18nService.js').I18nService} i18n */
  constructor(i18n) {
    this.i18n = i18n;
  }

  /** Ist SheetJS in dieser Datei eingebettet? @returns {boolean} */
  static hasSheetJs() {
    return typeof globalThis !== 'undefined' && !!(/** @type {any} */ (globalThis).XLSX?.utils);
  }

  /**
   * Baut die Zeilen einer Tabelle (erste Zeile = Kopf).
   * @param {TableName} table
   * @param {import('../models/AppData.js').AppData} data
   * @param {{includePhones:boolean}} opt
   * @returns {(string|number|null)[][]}
   */
  rows(table, data, opt) {
    const t = (/** @type {string} */ k) => this.i18n.t(k);
    const e = (/** @type {string} */ g, /** @type {string} */ v) => (v ? this.i18n.e(g, v) : '');
    const lang = this.i18n.lang;
    const cat = (/** @type {string} */ id) => data.categories.find((c) => c.id === id)?.displayName(lang) || '';
    const app = (/** @type {string} */ id) => data.apps.find((a) => a.id === id);
    const dev = (/** @type {string} */ id) => data.devices.find((d) => d.id === id);
    const yn = (/** @type {boolean|null} */ b) => (b === null ? '' : t(b ? 'common.yes' : 'common.no'));
    switch (table) {
      case 'apps':
        return [
          ['field.app.name', 'field.app.category', 'field.app.platform', 'field.app.status', 'field.app.costType', 'field.app.hasLogin', 'field.app.privacyLevel', 'field.app.privacyNote', 'field.app.minAndroid', 'field.app.minIos', 'field.app.note'].map(t),
          ...data.apps.map((a) => [a.name, cat(a.categoryId), e('platform', a.platform), e('appStatus', a.status), e('costType', a.costType), yn(a.hasLogin), e('privacyLevel', a.privacyLevel), a.privacyNote, a.minOs.android, a.minOs.ios, a.note]),
        ];
      case 'deviceApps':
        return [
          ['field.device.name', 'field.app.name', 'field.da.wanted', 'field.da.installed', 'field.da.performance', 'field.da.perfNote', 'field.da.sizeMb'].map(t),
          ...data.deviceApps.map((x) => [dev(x.deviceId)?.name || '', app(x.appId)?.name || '', yn(x.wanted), e('installed', x.installed), e('performance', x.performance), x.perfNote, x.sizeMb]),
        ];
      case 'devices':
        return [
          ['field.device.name', 'field.device.maker', 'field.device.model', 'field.device.os', 'field.device.osVersion', 'field.device.maxOsVersion', 'field.device.patchDate', 'field.device.status', 'field.device.role', 'field.device.chip', 'field.device.ramPhysical', 'field.device.ramVirtualCurrent', 'field.device.internalTotal', 'field.device.internalUsed', 'field.device.memoryType', 'field.device.sdPresent', 'field.device.sdMax', 'field.device.ip', 'field.device.port', 'field.device.batteryTypical', 'field.device.price', 'field.device.sims'].map(t),
          ...data.devices.map((d) => [d.name, d.maker, d.model, e('os', d.os), d.software.osVersion, d.software.maxOsVersion, d.software.patchDate, e('deviceStatus', d.status), e('deviceRole', d.role), d.specs.chip, d.ram.physicalGb, d.ram.virtualAvailable ? d.ram.virtualCurrentGb : null, d.internal.totalGb, d.internal.usedGb, d.specs.memoryType, yn(d.sdSlot.present), d.sdSlot.maxGb, d.specs.ipRatings.join(' + '), d.specs.port, d.battery.typicalMah, d.specs.price,
            d.simSlots.map((s) => [s.label, opt.includePhones ? s.number : '', s.carrier, e('simStatus', s.status)].filter(Boolean).join(' / ')).join(' | ')]),
        ];
      case 'subscriptions':
        return [
          ['field.sub.label', 'field.sub.amount', 'field.sub.interval', 'field.sub.debitDay', 'field.sub.since', 'field.sub.renewsOn', 'field.sub.cancelBy', 'field.sub.paymentMethod', 'field.sub.note'].map(t),
          ...data.subscriptions.map((s) => [s.label || app(s.appId)?.name || '', s.amount, e('interval', s.interval), s.debitDay, s.since, s.renewsOn, s.cancelBy, s.paymentMethod, s.note]),
        ];
    }
  }

  /**
   * CSV-Text (mit BOM, damit Excel Umlaute richtig liest).
   * @param {(string|number|null)[][]} rows
   * @param {string} sep Trennzeichen („;“ für deutsches Excel, „,“ international)
   * @returns {string}
   */
  toCsv(rows, sep) {
    const cell = (/** @type {any} */ v) => {
      const s = v === null || v === undefined ? '' : String(v);
      return /[";\n\r,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return '﻿' + rows.map((r) => r.map(cell).join(sep)).join('\r\n');
  }

  /**
   * Excel-Datei mit allen Tabellen als Blättern.
   * @param {import('../models/AppData.js').AppData} data
   * @param {{includePhones:boolean, engine:'own'|'sheetjs'}} opt
   * @returns {{bytes: Uint8Array, engineUsed: 'own'|'sheetjs'}}
   */
  toXlsx(data, opt) {
    const sheets = TABLES.map((tb) => ({ name: this.i18n.t(`table.${tb}`), rows: this.rows(tb, data, opt) }));
    if (opt.engine === 'sheetjs' && TableExportService.hasSheetJs()) {
      const X = /** @type {any} */ (globalThis).XLSX;
      const wb = X.utils.book_new();
      sheets.forEach((s) => X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(s.rows), s.name.slice(0, 31)));
      return { bytes: new Uint8Array(X.write(wb, { type: 'array', bookType: 'xlsx' })), engineUsed: 'sheetjs' };
    }
    return { bytes: writeXlsx(sheets), engineUsed: 'own' };
  }
}
