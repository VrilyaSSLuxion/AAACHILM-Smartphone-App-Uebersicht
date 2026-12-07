// @ts-check
/**
 * EventBus.js – kleiner Ereignis-Verteiler (Beobachter-Muster).
 *
 * Ereignisse in AAACHILM:
 *   'data'      – Daten geändert (→ neu zeichnen + speichern)
 *   'settings'  – Einstellungen geändert
 *   'lang'      – Sprache gewechselt
 *   'saved'     – gespeichert (Zeitstempel aktualisieren)
 *   'navigate'  – Reiter gewechselt
 *
 * Verwendet von: DataController, SettingsService, I18nService, Views.
 */
export class EventBus {
  constructor() {
    /** @type {Map<string, Set<(payload:any)=>void>>} */
    this.handlers = new Map();
  }

  /**
   * Meldet eine Funktion für ein Ereignis an.
   * @param {string} name Ereignisname
   * @param {(payload:any)=>void} fn Funktion
   * @returns {() => void} Funktion zum Abmelden
   */
  on(name, fn) {
    if (!this.handlers.has(name)) this.handlers.set(name, new Set());
    /** @type {Set<(payload:any)=>void>} */ (this.handlers.get(name)).add(fn);
    return () => this.handlers.get(name)?.delete(fn);
  }

  /**
   * Löst ein Ereignis aus. Fehler einzelner Empfänger stoppen die anderen nicht.
   * @param {string} name
   * @param {any} [payload]
   */
  emit(name, payload) {
    this.handlers.get(name)?.forEach((fn) => {
      try { fn(payload); } catch (e) { console.error(`[EventBus] ${name}:`, e); }
    });
  }
}
