// @ts-check
/**
 * config.js – EINZIGE zentrale Stelle für Name, Version und Schema-Version.
 *
 * Name ändern: nur hier `shortName`, `nameWords` (und ggf. `fileSlug`) anpassen,
 * danach `npm run build` (erzeugt Logo, Titel, Dateinamen neu).
 *
 * Verwendet von: main.js, I18nService (Platzhalter {app}), ExportImportService (Dateinamen),
 * tools/build.mjs, tools/make-logo.mjs.
 */

/**
 * @typedef {Object} AppConfig
 * @property {string} shortName      Kurzform, z. B. „AAACHILM“
 * @property {string[]} nameWords    ausgeschriebene Wörter (alphabetisch)
 * @property {string} fileSlug       Präfix für Dateinamen (Export, Release)
 * @property {number} appVersion     Programmversion (ganzzahlig: 1, 2, 3 …)
 * @property {number} schemaVersion  Version des Datenformats (für Migrationen)
 * @property {string} githubUser     GitHub-Konto für Pages/Sync
 */

/** @type {AppConfig} */
export const APP_CONFIG = Object.freeze({
  shortName: 'AAACHILM',
  nameWords: ['Aegis', 'Arca', 'Atlas', 'Codex', 'Hermes', 'Index', 'Ledger', 'Mobilis'],
  fileSlug: 'AAACHILM',
  appVersion: 2,
  schemaVersion: 1,
  githubUser: 'VrilyaSSLuxion',
});

/** Vollständiger Name, z. B. „Aegis Arca Atlas Codex Hermes Index Ledger Mobilis“. */
export const APP_FULL_NAME = APP_CONFIG.nameWords.join(' ');
