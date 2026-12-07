// @ts-check
/**
 * MigrationService.js – hebt alte Datenstände auf die aktuelle Schema-Version.
 *
 * Damit bleiben alte Exporte IMMER ladbar. Für jede neue Schema-Version wird hier eine
 * Funktion `MIGRATIONS[n]` ergänzt, die Daten von Version n-1 auf n bringt.
 * Die Model-Konstruktoren ergänzen ohnehin fehlende Felder mit Standardwerten – Migrationen
 * sind nur nötig, wenn Felder umbenannt/umgebaut werden.
 *
 * Abhängigkeiten: config.js (aktuelle schemaVersion).
 * Verwendet von: DataController (beim Laden), ExportImportService (beim Import).
 */
import { APP_CONFIG } from '../config.js';

/**
 * Migrationsschritte: Schlüssel = Zielversion.
 * @type {Record<number, (raw: Record<string, any>) => Record<string, any>>}
 */
export const MIGRATIONS = {
  // 0 → 1: Daten ohne meta (z. B. Handarbeit) bekommen leere Listen.
  1: (raw) => ({ categories: [], apps: [], subscriptions: [], devices: [], deviceApps: [], reminders: [], planned: [], settings: {}, ...raw }),
};

/**
 * Migriert Rohdaten auf die aktuelle Schema-Version.
 * @param {Record<string, any>} raw
 * @returns {{data: Record<string, any>, from: number, to: number, tooNew: boolean}}
 */
export function migrate(raw) {
  const from = Number(raw?.meta?.schemaVersion) || 0;
  const to = APP_CONFIG.schemaVersion;
  let data = { ...raw };
  for (let v = from + 1; v <= to; v++) if (MIGRATIONS[v]) data = MIGRATIONS[v](data);
  data.meta = { ...(data.meta || {}), schemaVersion: Math.max(from, to) };
  return { data, from, to, tooNew: from > to };
}
