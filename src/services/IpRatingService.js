// @ts-check
/**
 * IpRatingService.js – erklärt IP-Schutzklassen im Klartext (z. B. „IP68“).
 *
 * 1. Ziffer = Staub (5 staubgeschützt, 6 staubdicht, X nicht getestet)
 * 2. Ziffer = Wasser (4 Spritzwasser, 7 kurz untertauchen bis 1 m, 8 dauerhaft untertauchen,
 *    9 heiße Hochdruck-Wasserstrahlen)
 * Die Texte selbst stehen in den Sprachdateien (ip.dust.N / ip.water.N), hier nur die Zerlegung.
 *
 * Abhängigkeiten: I18nService.
 * Verwendet von: DevicesView (Klartext + ⓘ).
 */

/**
 * Zerlegt „IP68“ / „IPX8“ in Staub- und Wasserziffer.
 * @param {string} code
 * @returns {{code:string, dust:string, water:string}|null}
 */
export function parseIp(code) {
  const m = /^IP\s*([0-6X])\s*([0-9X])(K?)$/i.exec(String(code).trim());
  if (!m) return null;
  return { code: `IP${m[1].toUpperCase()}${m[2].toUpperCase()}${m[3].toUpperCase()}`, dust: m[1].toUpperCase(), water: m[2].toUpperCase() };
}

export class IpRatingService {
  /** @param {import('./I18nService.js').I18nService} i18n */
  constructor(i18n) {
    this.i18n = i18n;
  }

  /**
   * Klartext für eine Schutzklasse, z. B. „IP68: staubdicht · dauerhaft untertauchen …“.
   * @param {string} code
   * @returns {string}
   */
  explain(code) {
    const p = parseIp(code);
    if (!p) return code;
    const k = (/** @type {string} */ key) => (this.i18n.has(key) ? this.i18n.t(key) : this.i18n.t('ip.unknownDigit'));
    return `${p.code}: ${k(`ip.dust.${p.dust}`)} · ${k(`ip.water.${p.water}`)}`;
  }
}
