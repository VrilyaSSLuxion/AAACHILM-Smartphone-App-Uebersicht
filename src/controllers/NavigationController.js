// @ts-check
/**
 * NavigationController.js – welche Reiter es gibt und welcher gerade offen ist.
 *
 * Die Hauptreiter werden in der aktuellen Sprache ALPHABETISCH sortiert (Übergabe Abschnitt 4).
 * Der zuletzt geöffnete Reiter wird in der Adresse (#apps) gemerkt, damit „Neu laden“ dort bleibt.
 *
 * Abhängigkeiten: I18nService, EventBus ('navigate').
 * Verwendet von: main.js (Seitenleiste), Views.
 */

/** Alle Reiter: id → i18n-Schlüssel des Namens. */
export const TABS = Object.freeze([
  { id: 'apps', key: 'tab.apps' },
  { id: 'devices', key: 'tab.devices' },
  { id: 'subs', key: 'tab.subs' },
  { id: 'settings', key: 'tab.settings' },
  { id: 'planned', key: 'tab.planned' },
  { id: 'similar', key: 'tab.similar' },
  { id: 'about', key: 'tab.about' },
  { id: 'names', key: 'tab.names' },
  { id: 'logo', key: 'tab.logo' },
]);

export class NavigationController {
  /**
   * @param {import('../services/I18nService.js').I18nService} i18n
   * @param {import('../services/EventBus.js').EventBus} bus
   */
  constructor(i18n, bus) {
    this.i18n = i18n;
    this.bus = bus;
    const fromHash = typeof location !== 'undefined' ? location.hash.slice(1) : '';
    /** @type {string} */ this.current = TABS.some((t) => t.id === fromHash) ? fromHash : 'apps';
    // Adresse von Hand geändert (z. B. #logo) → Reiter wechseln
    if (typeof addEventListener !== 'undefined') addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id !== this.current) this.go(id); });
  }

  /** Reiter alphabetisch in der aktuellen Sprache. @returns {{id:string, key:string, label:string}[]} */
  tabs() {
    return this.i18n.sortBy(TABS.map((t) => ({ ...t, label: this.i18n.t(t.key) })), (t) => t.label);
  }

  /** @param {string} id */
  go(id) {
    if (!TABS.some((t) => t.id === id)) return;
    this.current = id;
    try { history.replaceState(null, '', `#${id}`); } catch { /* file:// in manchen Browsern */ }
    this.bus.emit('navigate', id);
  }
}
