// @ts-check
/**
 * CompatibilityService.js – prüft, ob eine App auf einem Gerät laufen kann (Mindest-Systemversion).
 *
 * Beispiel: ChatGPT braucht iOS 17, Gerät hat max. iOS 15 → „Läuft auf diesem Gerät nicht“.
 * Ergebnis-Arten:
 *   'ok'        – passt (oder keine Angaben)
 *   'update'    – aktuelle Version zu alt, aber ein Update auf die nötige Version ist möglich
 *   'blocked'   – auch die maximal mögliche Version reicht nicht
 *   'platform'  – App gibt es für dieses System nicht (z. B. nur Android, Gerät ist iPhone)
 *
 * Abhängigkeiten: keine.
 * Verwendet von: AppsView (Warnhinweis bei der App), DevicesView.
 */

/**
 * Vergleicht Versionsnummern („17.2“ vs „15“). Nicht-Zahlen werden ignoriert.
 * @param {string} a
 * @param {string} b
 * @returns {number} <0 wenn a<b, 0 gleich, >0 wenn a>b
 */
export function compareVersions(a, b) {
  const pa = String(a).match(/\d+/g)?.map(Number) || [];
  const pb = String(b).match(/\d+/g)?.map(Number) || [];
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}

/**
 * @typedef {Object} CompatResult
 * @property {'ok'|'update'|'blocked'|'platform'} level
 * @property {string} need   benötigte Version
 * @property {string} have   aktuelle Version
 * @property {string} max    maximal mögliche Version
 * @property {string} os     „Android“ / „iOS“
 */

/**
 * @param {import('../models/App.js').App} app
 * @param {import('../models/Device.js').Device} device
 * @returns {CompatResult}
 */
export function checkCompat(app, device) {
  const osName = device.os === 'ios' ? 'iOS' : 'Android';
  const base = { need: '', have: device.software.osVersion, max: device.software.maxOsVersion, os: osName };
  if (app.platform !== 'both' && app.platform !== device.os) return { level: 'platform', ...base };
  const need = device.os === 'ios' ? app.minOs.ios : app.minOs.android;
  if (!need) return { level: 'ok', ...base };
  const r = { ...base, need };
  const max = device.software.maxOsVersion;
  const have = device.software.osVersion;
  if (max && compareVersions(max, need) < 0) return { level: 'blocked', ...r };
  if (have && compareVersions(have, need) < 0) return { level: max ? 'update' : 'blocked', ...r };
  return { level: 'ok', ...r };
}
