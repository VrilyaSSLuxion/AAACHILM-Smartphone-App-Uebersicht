// @ts-check
/**
 * StorageService.js – speichert die Daten im Browser.
 *
 * Bevorzugt IndexedDB (groß, robust). Ist IndexedDB nicht verfügbar (z. B. manche Browser bei
 * file://), wird automatisch localStorage verwendet. Speichern ist „entprellt“: viele schnelle
 * Änderungen führen zu einem einzigen Schreibvorgang (Standard 400 ms).
 *
 * Abhängigkeiten: keine (nur Browser-APIs).
 * Verwendet von: DataController (load beim Start, scheduleSave nach jeder Änderung).
 */

const DB_NAME = 'aaachilm';
const STORE = 'kv';
const KEY = 'data';
const LS_KEY = 'aaachilm.data';

export class StorageService {
  constructor() {
    /** @type {'indexeddb'|'localstorage'|'memory'} */ this.backend = 'memory';
    /** @type {IDBDatabase|null} */ this.db = null;
    /** @type {any} */ this.timer = null;
    /** @type {string|null} */ this.memory = null;
  }

  /** Öffnet IndexedDB, sonst Rückfall auf localStorage. @returns {Promise<string>} gewähltes Verfahren */
  async init() {
    try {
      if (typeof indexedDB === 'undefined') throw new Error('no idb');
      this.db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      this.backend = 'indexeddb';
    } catch {
      try { localStorage.setItem('aaachilm.test', '1'); localStorage.removeItem('aaachilm.test'); this.backend = 'localstorage'; }
      catch { this.backend = 'memory'; }
    }
    return this.backend;
  }

  /** Lädt die Rohdaten (oder null, wenn noch nichts gespeichert). @returns {Promise<Record<string, any>|null>} */
  async load() {
    let text = null;
    if (this.backend === 'indexeddb' && this.db) {
      text = await new Promise((resolve, reject) => {
        const req = /** @type {IDBDatabase} */ (this.db).transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => reject(req.error);
      });
      // Daten aus einer früheren localStorage-Phase übernehmen
      if (!text) { try { text = localStorage.getItem(LS_KEY); } catch { /* egal */ } }
    } else if (this.backend === 'localstorage') {
      text = localStorage.getItem(LS_KEY);
    } else {
      text = this.memory;
    }
    if (!text) return null;
    try { return JSON.parse(text); } catch { return null; }
  }

  /**
   * Speichert sofort.
   * @param {Record<string, any>} json
   * @returns {Promise<void>}
   */
  async save(json) {
    const text = JSON.stringify(json);
    if (this.backend === 'indexeddb' && this.db) {
      await new Promise((resolve, reject) => {
        const tx = /** @type {IDBDatabase} */ (this.db).transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(text, KEY);
        tx.oncomplete = () => resolve(undefined);
        tx.onerror = () => reject(tx.error);
      });
    } else if (this.backend === 'localstorage') {
      localStorage.setItem(LS_KEY, text);
    } else {
      this.memory = text;
    }
  }

  /**
   * Speichert verzögert (entprellt).
   * @param {() => Record<string, any>} getJson liefert die aktuellen Daten zum Zeitpunkt des Speicherns
   * @param {(err: unknown|null) => void} [done] Rückmeldung nach dem Speichern
   * @param {number} [delay]
   */
  scheduleSave(getJson, done, delay = 400) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.save(getJson()).then(() => done?.(null), (e) => done?.(e));
    }, delay);
  }
}
