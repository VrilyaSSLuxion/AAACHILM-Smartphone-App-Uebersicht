// @ts-check
/**
 * enums.js – alle festen Auswahllisten (Werte) an einer Stelle.
 *
 * Die Anzeige-Texte stehen NICHT hier, sondern in den Sprachdateien unter
 * `enum.<gruppe>.<wert>` (z. B. `enum.appStatus.need`). tools/check-i18n.mjs prüft,
 * dass für jeden Wert in jeder Sprache ein Text existiert.
 *
 * Verwendet von: Models (Standardwerte), Views (Dropdowns), FilterLogik, Tests.
 */

/** @type {Readonly<Record<string, readonly string[]>>} */
export const ENUMS = Object.freeze({
  platform: ['android', 'ios', 'both'],
  appStatus: ['need', 'maybe', 'notNeeded', 'noLongerUsed'],
  costType: ['free', 'preinstalled', 'subscription', 'oneTime'],
  privacyLevel: ['none', 'harmless', 'tracking', 'critical'],
  interval: ['month', 'year'],
  os: ['android', 'ios'],
  deviceStatus: ['active', 'planned', 'old'],
  deviceRole: ['daily', 'backupHome', 'spare', 'retired'],
  storageType: ['microSD', 'usbStick', 'ssd', 'cloud'],
  memoryType: ['', 'eMMC', 'UFS 2.1', 'UFS 2.2', 'UFS 3.1', 'UFS 4.0', 'UFS 4.1', 'UFS 4.1 Pro', 'NVMe'],
  cooling: ['', 'none', 'vaporChamber', 'fan', 'liquid', 'liquidFan'],
  simKind: ['physical', 'esim'],
  simPlan: ['prepaid', 'contract', 'data'],
  simStatus: ['active', 'inactive', 'cancelled', 'unknown'],
  installed: ['yes', 'no', 'uninstalled'],
  performance: ['untested', 'smooth', 'noLag', 'laggy', 'unusable', 'crashes'],
  reminderKind: ['daily', 'weekly', 'beforeDebit'],
  theme: ['schwarz_violett', 'gold_violett', 'gold_grau', 'klassisch'],
  similarArt: ['oss', 'free', 'freemium', 'paid'],
});

/**
 * Prüft einen Wert gegen eine Liste und liefert sonst den ersten Eintrag (Standard).
 * @param {string} group Name der Liste in ENUMS
 * @param {unknown} value zu prüfender Wert
 * @returns {string} gültiger Wert
 */
export function enumValue(group, value) {
  const list = ENUMS[group];
  return typeof value === 'string' && list.includes(value) ? value : list[0];
}
