// @ts-check
/**
 * SettingsController.js – Export/Import, Tabellen-Export, GitHub-Abgleich, Auto-Export, Zurücksetzen.
 *
 * Speicherziele (mehrere gleichzeitig): lokal (Download), GitHub (privates Repo).
 * Google Drive und web.de sind „geplant“ (ausgegraut).
 *
 * Abhängigkeiten: DataController, SettingsService, ExportImportService, TableExportService,
 * GitHubSyncService, DownloadService.
 * Verwendet von: SettingsView, main.js (Auto-Export beim Start).
 */
import { APP_CONFIG } from '../config.js';
import { buildSeed } from './DataController.js';
import { nowIso } from '../models/Entity.js';

export class SettingsController {
  /**
   * @param {import('./DataController.js').DataController} dc
   * @param {import('../services/SettingsService.js').SettingsService} settings
   * @param {import('../services/ExportImportService.js').ExportImportService} xio
   * @param {import('../services/TableExportService.js').TableExportService} tables
   * @param {import('../services/GitHubSyncService.js').GitHubSyncService} gh
   * @param {import('../services/DownloadService.js').DownloadService} dl
   */
  constructor(dc, settings, xio, tables, gh, dl) {
    this.dc = dc;
    this.settings = settings;
    this.xio = xio;
    this.tables = tables;
    this.gh = gh;
    this.dl = dl;
  }

  /** GitHub-Konfiguration inkl. lokalem Token. @returns {import('../services/GitHubSyncService.js').GitHubConfig} */
  ghConfig() {
    return { ...this.settings.get('github'), token: this.settings.local.githubToken };
  }

  /** Exportinhalt erzeugen. */
  buildExport() {
    return this.xio.buildExport(this.dc.data, { deviceName: this.settings.local.deviceName, includePhones: !!this.settings.get('exportPhones') });
  }

  /**
   * Exportiert an alle eingeschalteten Ziele.
   * @param {{forceLocal?:boolean}} [opt] forceLocal = immer auch herunterladen (Knopf „Exportieren“)
   * @returns {Promise<{local:boolean, github:boolean|string}>} github: true, false (aus) oder i18n-Fehlerschlüssel
   */
  async exportAll(opt = {}) {
    const ex = this.buildExport();
    const targets = this.settings.get('targets');
    /** @type {{local:boolean, github:boolean|string}} */
    const res = { local: false, github: false };
    if (targets.local || opt.forceLocal) { this.dl.save(ex.filename, ex.text, 'application/json'); res.local = true; }
    if (targets.github) {
      try { await this.gh.upload(this.ghConfig(), ex.text, `${APP_CONFIG.shortName}: ${ex.filename}`); res.github = true; }
      catch (e) { res.github = /** @type {Error} */ (e).message || 'github.errOther'; }
    }
    this.dc.data.meta.exportedAt = ex.exportedAt;
    this.dc.persist();
    this.dc.bus.emit('saved', null);
    return res;
  }

  /**
   * Auto-Export prüfen (beim Start und stündlich). Nur wenn fällig.
   * @param {Date} [now]
   * @returns {Promise<boolean>} true = exportiert
   */
  async autoExportIfDue(now = new Date()) {
    const mode = this.settings.get('autoExport');
    if (mode === 'off') return false;
    const last = this.settings.get('lastAutoExport');
    const days = mode === 'weekly' ? 7 : 1;
    if (last && (now.getTime() - new Date(last).getTime()) < days * 86400000 - 60000) return false;
    await this.exportAll();
    this.settings.set('lastAutoExport', now.toISOString());
    return true;
  }

  /**
   * Datei wählen und Vorschau erstellen (noch nichts übernommen).
   * @returns {Promise<import('../services/ExportImportService.js').ImportPreview|null>}
   */
  async pickImport() {
    const f = await this.dl.pickText('.json,application/json');
    if (!f) return null;
    return this.xio.preview(f.text, this.dc.data);
  }

  /**
   * Import übernehmen.
   * @param {import('../services/ExportImportService.js').ImportPreview} p
   * @param {'replace'|'merge'} mode
   */
  applyImport(p, mode) {
    const next = mode === 'replace' ? this.xio.replace(this.dc.data, p.rawData) : this.xio.merge(this.dc.data, p.rawData);
    this.dc.replaceData(next, false);
  }

  /** @returns {Promise<import('../services/ExportImportService.js').ImportPreview>} */
  async githubPreview() {
    const text = await this.gh.download(this.ghConfig());
    return this.xio.preview(text, this.dc.data);
  }

  /** @returns {Promise<{private:boolean}>} */
  githubCheck() {
    return this.gh.checkRepo(this.ghConfig());
  }

  /**
   * CSV einer Tabelle herunterladen.
   * @param {import('../services/TableExportService.js').TableName} table
   */
  exportCsv(table) {
    const rows = this.tables.rows(table, this.dc.data, { includePhones: !!this.settings.get('exportPhones') });
    const name = this.tables.i18n.t(`table.${table}`).replace(/[^\p{L}\p{N}]+/gu, '-');
    this.dl.save(`${APP_CONFIG.fileSlug}_${name}_${nowIso().slice(0, 10)}.csv`, this.tables.toCsv(rows, this.settings.get('csvSeparator') || ';'), 'text/csv;charset=utf-8');
  }

  /** Excel-Datei mit allen Tabellen. @returns {'own'|'sheetjs'} verwendeter Schreiber */
  exportXlsx() {
    const r = this.tables.toXlsx(this.dc.data, { includePhones: !!this.settings.get('exportPhones'), engine: this.settings.get('xlsxEngine') });
    this.dl.save(`${APP_CONFIG.fileSlug}_${nowIso().slice(0, 10)}.xlsx`, r.bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return r.engineUsed;
  }

  /**
   * Alles zurücksetzen. VORHER wird automatisch exportiert (Sicherung).
   * Die doppelte Rückfrage macht die SettingsView.
   */
  async resetAll() {
    const ex = this.buildExport();
    this.dl.save(ex.filename.replace('.json', '_vor-Zuruecksetzen.json'), ex.text, 'application/json');
    this.settings.reset();
    const seed = buildSeed(/** @type {any} */ (this.dc.embed));
    this.dc.replaceData(seed, false);
  }
}
