// @ts-check
/**
 * AppController.js – Logik der Apps-Ansicht: Reiter (Kategorien), Apps, geräte-spezifische Angaben,
 * Filter und Kennzahlen.
 *
 * Abhängigkeiten: DataController, SettingsService, I18nService, CompatibilityService, Models.
 * Verwendet von: AppsView.
 */
import { Category } from '../models/Category.js';
import { App } from '../models/App.js';
import { DeviceApp } from '../models/DeviceApp.js';
import { Subscription } from '../models/Subscription.js';
import { ENUMS } from '../models/enums.js';
import { checkCompat } from '../services/CompatibilityService.js';

/**
 * @typedef {Object} AppFilter
 * @property {string} q            Suchtext (Name, Notiz)
 * @property {string} status       '' oder appStatus
 * @property {string} installed    '' oder installed (nur Geräte-Ansicht)
 * @property {string} cost         '' | 'subscription' | 'free' …
 * @property {string} platform     '' | 'android' | 'ios'
 * @property {string} performance  '' oder performance (nur Geräte-Ansicht)
 */

export class AppController {
  /**
   * @param {import('./DataController.js').DataController} dc
   * @param {import('../services/SettingsService.js').SettingsService} settings
   * @param {import('../services/I18nService.js').I18nService} i18n
   */
  constructor(dc, settings, i18n) {
    this.dc = dc;
    this.settings = settings;
    this.i18n = i18n;
  }

  get data() { return this.dc.data; }

  // ---------- Kategorien (Reiter) ----------

  /** Kategorien in Anzeige-Reihenfolge („Sonstige“ immer zuletzt). @returns {Category[]} */
  categoriesSorted() {
    const lang = this.i18n.lang;
    const normal = this.data.categories.filter((c) => !c.isOther);
    const other = this.data.categories.filter((c) => c.isOther);
    const sorted = this.settings.get('categorySort') === 'manual'
      ? [...normal].sort((a, b) => a.manualOrder - b.manualOrder)
      : this.i18n.sortBy(normal, (c) => c.displayName(lang));
    return [...sorted, ...other];
  }

  /** Die Kategorie „Sonstige Apps“ (wird bei Bedarf angelegt). @returns {Category} */
  otherCategory() {
    let c = this.data.categories.find((x) => x.isOther);
    if (!c) {
      c = new Category({ nameDe: this.i18n.dicts.de?.['cat.other'], nameEn: this.i18n.dicts.en?.['cat.other'], isOther: true, manualOrder: 9999 });
      this.data.categories.push(c);
    }
    return c;
  }

  /** @param {string} nameDe @param {string} nameEn @returns {Category} */
  addCategory(nameDe, nameEn) {
    const c = new Category({ nameDe, nameEn, manualOrder: Math.max(0, ...this.data.categories.map((x) => x.manualOrder)) + 1 });
    this.data.categories.push(c);
    this.dc.changed();
    return c;
  }

  /** @param {string} id @param {string} nameDe @param {string} nameEn */
  renameCategory(id, nameDe, nameEn) {
    const c = this.data.categories.find((x) => x.id === id);
    if (!c) return;
    c.nameDe = nameDe; c.nameEn = nameEn; c.touch();
    this.dc.changed();
  }

  /**
   * Löscht einen Reiter. Seine Apps wandern nach „Sonstige Apps“ (es geht nichts verloren).
   * @param {string} id
   */
  deleteCategory(id) {
    const c = this.data.categories.find((x) => x.id === id);
    if (!c || c.isOther) return;
    const other = this.otherCategory();
    this.data.apps.forEach((a) => { if (a.categoryId === id) { a.categoryId = other.id; a.touch(); } });
    this.data.categories = this.data.categories.filter((x) => x.id !== id);
    this.dc.changed();
  }

  /**
   * Verschiebt einen Reiter in der manuellen Reihenfolge.
   * @param {string} id
   * @param {-1|1} dir
   */
  moveCategory(id, dir) {
    const list = this.data.categories.filter((c) => !c.isOther).sort((a, b) => a.manualOrder - b.manualOrder);
    const i = list.findIndex((c) => c.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    list.forEach((c, k) => { c.manualOrder = k; });
    this.dc.changed();
  }

  /** Übernimmt die aktuelle alphabetische Reihenfolge als manuelle Reihenfolge (beim Umschalten). */
  freezeAlphaOrder() {
    this.i18n.sortBy(this.data.categories.filter((c) => !c.isOther), (c) => c.displayName(this.i18n.lang)).forEach((c, k) => { c.manualOrder = k; });
  }

  // ---------- Apps ----------

  /** @param {string} id @returns {App|undefined} */
  app(id) { return this.data.apps.find((a) => a.id === id); }

  /**
   * Speichert eine App (neu oder geändert) aus Formularwerten.
   * Kosten „Abo“ → Abo-Datensatz wird automatisch angelegt.
   * @param {string|null} id null = neue App
   * @param {Record<string, any>} patch
   * @returns {App}
   */
  saveApp(id, patch) {
    const old = id ? this.app(id) : null;
    const next = old ? this.dc.patchEntity(old, patch, App) : this.dc.patchEntity(new App({ categoryId: this.otherCategory().id }), patch, App);
    if (!next.categoryId || !this.data.categories.some((c) => c.id === next.categoryId)) next.categoryId = this.otherCategory().id;
    if (next.costType === 'subscription' && !this.data.subscriptions.some((s) => s.id === next.subscriptionId)) {
      const sub = new Subscription({ appId: next.id });
      this.data.subscriptions.push(sub);
      next.subscriptionId = sub.id;
    }
    this.dc.upsert(this.data.apps, next);
    this.dc.changed();
    return next;
  }

  /**
   * Löscht eine App inkl. ihrer Geräte-Angaben. Das Abo bleibt erhalten (nur Verknüpfung gelöst),
   * damit keine Zahlungsdaten verloren gehen.
   * @param {string} id
   */
  deleteApp(id) {
    this.data.apps = this.data.apps.filter((a) => a.id !== id);
    this.data.deviceApps = this.data.deviceApps.filter((x) => x.appId !== id);
    this.data.subscriptions.forEach((s) => { if (s.appId === id) { s.appId = ''; s.label = s.label || this.i18n.t('sub.orphan'); s.touch(); } });
    this.dc.changed();
  }

  /**
   * Status per Antippen weiterschalten (global oder auf einem Gerät).
   * @param {string} appId
   * @param {string} deviceId '' = global
   */
  cycleStatus(appId, deviceId) {
    const list = ENUMS.appStatus;
    if (deviceId) {
      const da = this.deviceApp(deviceId, appId, true);
      const cur = da.status || this.app(appId)?.status || list[0];
      da.status = list[(list.indexOf(cur) + 1) % list.length];
      da.touch();
    } else {
      const a = this.app(appId);
      if (!a) return;
      a.status = list[(list.indexOf(a.status) + 1) % list.length];
      a.touch();
    }
    this.dc.changed();
  }

  /** @param {string} appId */
  toggleLogin(appId) {
    const a = this.app(appId);
    if (!a) return;
    a.hasLogin = !a.hasLogin; a.touch();
    this.dc.changed();
  }

  // ---------- Geräte-spezifisch ----------

  /**
   * Geräte-Angaben einer App (bei Bedarf neu anlegen).
   * @param {string} deviceId
   * @param {string} appId
   * @param {boolean} [create]
   * @returns {DeviceApp}
   */
  deviceApp(deviceId, appId, create = false) {
    let da = this.data.deviceApps.find((x) => x.deviceId === deviceId && x.appId === appId);
    if (!da) {
      da = new DeviceApp({ deviceId, appId });
      if (create) this.data.deviceApps.push(da);
    }
    return da;
  }

  /** @param {string} deviceId @param {string} appId */
  cycleInstalled(deviceId, appId) {
    const da = this.deviceApp(deviceId, appId, true);
    const list = ENUMS.installed;
    da.installed = list[(list.indexOf(da.installed) + 1) % list.length];
    da.touch();
    this.dc.changed();
  }

  /** @param {string} deviceId @param {string} appId @param {Record<string, any>} patch */
  saveDeviceApp(deviceId, appId, patch) {
    const da = this.deviceApp(deviceId, appId, true);
    this.dc.upsert(this.data.deviceApps, this.dc.patchEntity(da, patch, DeviceApp));
    this.dc.changed();
  }

  /** Wirksamer Status einer App auf einem Gerät. @param {App} app @param {string} deviceId @returns {string} */
  effectiveStatus(app, deviceId) {
    if (!deviceId) return app.status;
    return this.deviceApp(deviceId, app.id).status || app.status;
  }

  /**
   * Passt die Plattform der App zum System des Geräts? (Android-Apps erscheinen nicht beim iPhone und umgekehrt,
   * außer es gibt schon Angaben für dieses Gerät.)
   * @param {App} app
   * @param {string} deviceId
   * @returns {boolean}
   */
  fitsDevice(app, deviceId) {
    const dev = this.data.devices.find((d) => d.id === deviceId);
    if (!dev || app.platform === 'both' || app.platform === dev.os) return true;
    return this.data.deviceApps.some((x) => x.deviceId === deviceId && x.appId === app.id);
  }

  /** Alle Geräte, auf denen es Angaben zu einer App gibt. @param {string} appId @returns {DeviceApp[]} */
  devicesOf(appId) {
    return this.data.deviceApps.filter((x) => x.appId === appId);
  }

  /**
   * Kompatibilitätsprüfung einer App mit einem Gerät.
   * @param {App} app
   * @param {string} deviceId
   */
  compat(app, deviceId) {
    const dev = this.data.devices.find((d) => d.id === deviceId);
    return dev ? checkCompat(app, dev) : null;
  }

  // ---------- Filter & Kennzahlen ----------

  /**
   * Gefilterte Apps einer Kategorie.
   * @param {string} categoryId
   * @param {AppFilter} f
   * @param {string} deviceId
   * @returns {App[]}
   */
  filtered(categoryId, f, deviceId) {
    const q = f.q.trim().toLowerCase();
    const list = this.data.apps.filter((a) => {
      if (a.categoryId !== categoryId) return false;
      if (q && !`${a.name} ${a.note}`.toLowerCase().includes(q)) return false;
      if (f.status && this.effectiveStatus(a, deviceId) !== f.status) return false;
      if (f.cost && a.costType !== f.cost) return false;
      if (f.platform && a.platform !== f.platform && a.platform !== 'both') return false;
      if (deviceId) {
        if (!this.fitsDevice(a, deviceId)) return false;
        const da = this.deviceApp(deviceId, a.id);
        if (f.installed && da.installed !== f.installed) return false;
        if (f.performance && da.performance !== f.performance) return false;
      } else if (f.installed || f.performance) {
        const das = this.devicesOf(a.id);
        if (f.installed && !das.some((x) => x.installed === f.installed)) return false;
        if (f.performance && !das.some((x) => x.performance === f.performance)) return false;
      }
      return true;
    });
    return this.i18n.sortBy(list, (a) => a.name);
  }

  /**
   * Kennzahlen für die Kacheln.
   * @param {string} deviceId '' = global
   * @returns {{need:number, installed:number, installBase:number, monthly:number, yearly:number, missingAmounts:number, categories:number}}
   */
  stats(deviceId) {
    const needApps = this.data.apps.filter((a) => this.effectiveStatus(a, deviceId) === 'need' && (!deviceId || (this.fitsDevice(a, deviceId) && this.deviceApp(deviceId, a.id).wanted)));
    const installed = deviceId
      ? needApps.filter((a) => this.deviceApp(deviceId, a.id).installed === 'yes').length
      : needApps.filter((a) => this.devicesOf(a.id).some((x) => x.installed === 'yes')).length;
    let monthly = 0, missing = 0;
    for (const s of this.data.subscriptions) {
      if (!s.active) continue;
      const m = s.monthlyAmount();
      if (m === null) missing++; else monthly += m;
    }
    return { need: needApps.length, installed, installBase: needApps.length, monthly, yearly: monthly * 12, missingAmounts: missing, categories: this.data.categories.length };
  }
}
