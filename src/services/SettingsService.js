// @ts-check
/**
 * SettingsService.js – alle Schalter der App mit Standardwerten.
 *
 * Zwei Arten von Einstellungen:
 *   1. gemeinsame (in AppData.settings, werden mit exportiert/synchronisiert)
 *   2. nur dieses Gerät/dieser Browser (localStorage „aaachilm.local“): Gerätename für
 *      Dateinamen, GitHub-Token. Werden NIE exportiert.
 *
 * Abhängigkeiten: EventBus ('settings').
 * Verwendet von: SettingsController, SettingsView, ReminderService, ExportImportService, allen Views.
 */

/** Standardwerte der gemeinsamen Einstellungen. Neue Schalter immer hier ergänzen. */
export const DEFAULT_SETTINGS = Object.freeze({
  lang: 'de',
  theme: 'schwarz_violett',
  defaultDeviceId: '',            // '' = Globale Liste
  categorySort: 'alpha',          // 'alpha' | 'manual'
  viewMode: 'detailed',           // 'detailed' | 'compact'
  showPrivacy: true,
  bgLogo: true,
  infoMode: 'all',                // 'all' | 'off'
  reminders: {
    openHint: true,               // 1. Hinweis beim Öffnen
    inAppPlan: true,              // 2. eigener Erinnerungsplan (Browser-Benachrichtigung)
    calendarButton: true,         // 3. Knopf „In Kalender eintragen“
    inAppOnly: false,             // 4. nur Hinweise in der App (kein Kalender, keine Benachrichtigung)
    simKeepAlive: true,           // Prepaid aktiv halten
    backupDevice: true,           // Sicherungsgerät laden/Updates prüfen
  },
  leadDays: 3,                    // Vorlaufzeit in Tagen
  targets: { local: true, github: false, gdrive: false, webde: false },
  autoExport: 'off',              // 'off' | 'daily' | 'weekly'
  lastAutoExport: '',
  exportPhones: false,            // Rufnummern beim Export/Sync mitnehmen
  csvSeparator: ';',
  xlsxEngine: 'own',              // 'own' | 'sheetjs'
  github: { owner: 'VrilyaSSLuxion', repo: 'aaachilm-daten', path: 'AAACHILM-daten.json', branch: 'main' },
  dismissedBanner: '',            // Datum, an dem der Fälligkeits-Hinweis weggeklickt wurde
});

const LOCAL_KEY = 'aaachilm.local';

/**
 * Tiefes Zusammenführen: fehlende Werte aus `def` ergänzen (Objekte rekursiv).
 * @param {Record<string, any>} def
 * @param {Record<string, any>} val
 * @returns {Record<string, any>}
 */
export function withDefaults(def, val) {
  /** @type {Record<string, any>} */
  const out = {};
  for (const k of Object.keys(def)) {
    const d = def[k], v = val?.[k];
    out[k] = d && typeof d === 'object' && !Array.isArray(d) ? withDefaults(d, v || {}) : v === undefined ? d : v;
  }
  for (const k of Object.keys(val || {})) if (!(k in out)) out[k] = val[k];
  return out;
}

export class SettingsService {
  /** @param {import('./EventBus.js').EventBus} bus */
  constructor(bus) {
    this.bus = bus;
    /** @type {Record<string, any>} */ this.values = withDefaults(DEFAULT_SETTINGS, {});
    /** @type {{deviceName:string, githubToken:string}} */ this.local = { deviceName: '', githubToken: '' };
    this.loadLocal();
  }

  /**
   * Übernimmt Einstellungen aus geladenen Daten (fehlende Werte = Standard).
   * @param {Record<string, any>} raw
   */
  load(raw) {
    this.values = withDefaults(DEFAULT_SETTINGS, raw || {});
  }

  /**
   * Liest einen Wert über Pfad, z. B. get('reminders.openHint').
   * @param {string} path
   * @returns {any}
   */
  get(path) {
    return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), /** @type {any} */ (this.values));
  }

  /**
   * Setzt einen Wert über Pfad und meldet 'settings'.
   * @param {string} path
   * @param {any} value
   */
  set(path, value) {
    const keys = path.split('.');
    let o = this.values;
    for (const k of keys.slice(0, -1)) o = o[k] = o[k] && typeof o[k] === 'object' ? o[k] : {};
    o[keys[keys.length - 1]] = value;
    this.bus.emit('settings', { path, value });
  }

  /** Alle Werte auf Standard. */
  reset() {
    this.values = withDefaults(DEFAULT_SETTINGS, {});
    this.bus.emit('settings', { path: '*', value: null });
  }

  /** Lokale (nicht exportierte) Werte laden. */
  loadLocal() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LOCAL_KEY) : null;
      if (raw) this.local = { ...this.local, ...JSON.parse(raw) };
    } catch { /* localStorage gesperrt → Standard */ }
  }

  /**
   * Lokalen Wert setzen und sofort speichern.
   * @param {'deviceName'|'githubToken'} key
   * @param {string} value
   */
  setLocal(key, value) {
    this.local[key] = value;
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(this.local)); } catch { /* ignorieren */ }
    this.bus.emit('settings', { path: `local.${key}`, value });
  }
}
