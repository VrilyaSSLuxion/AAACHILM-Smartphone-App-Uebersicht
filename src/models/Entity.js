// @ts-check
/**
 * Entity.js – Basisklasse aller gespeicherten Datensätze.
 *
 * Jede Entity hat eine eindeutige `id` sowie `createdAt`/`updatedAt` (ISO-Zeit).
 * `updatedAt` wird beim Zusammenführen von Importen genutzt: der neuere Datensatz gewinnt.
 *
 * Verwendet von: allen Model-Klassen (extends Entity).
 */

/**
 * Erzeugt eine kurze, praktisch eindeutige ID (Zeit + Zufall).
 * @param {string} [prefix] z. B. „app“, „dev“
 * @returns {string}
 */
export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Aktuelle Zeit als ISO-Text. @returns {string} */
export function nowIso() {
  return new Date().toISOString();
}

/**
 * Liest einen Wert als Zahl oder `null` (leer/ungültig).
 * @param {unknown} v
 * @returns {number|null}
 */
export function numOrNull(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/**
 * Liest einen Wert als Text (nie `undefined`).
 * @param {unknown} v
 * @returns {string}
 */
export function str(v) {
  return v === null || v === undefined ? '' : String(v);
}

export class Entity {
  /**
   * @param {Record<string, any>} [d] Rohdaten (z. B. aus JSON)
   * @param {string} [prefix] ID-Präfix für neue Datensätze
   */
  constructor(d = {}, prefix = 'id') {
    /** @type {string} */ this.id = d.id || uid(prefix);
    /** @type {string} */ this.createdAt = d.createdAt || nowIso();
    /** @type {string} */ this.updatedAt = d.updatedAt || this.createdAt;
  }

  /** Setzt `updatedAt` auf jetzt. Nach jeder Änderung aufrufen. */
  touch() {
    this.updatedAt = nowIso();
  }

  /**
   * Reines Datenobjekt für JSON (alle eigenen Felder).
   * @returns {Record<string, any>}
   */
  toJSON() {
    return { ...this };
  }
}
