// @ts-check
/**
 * ReminderService.js – berechnet Fälligkeiten und verschickt Erinnerungen.
 *
 * Bausteine:
 *   nextDueDate()    nächste Abbuchung eines Abos
 *   upcoming()       alle Abos chronologisch mit „noch X Tage“
 *   hints()          Hinweise für die Hinweisleiste (Abo fällig, Prepaid aktiv halten, Sicherungsgerät)
 *   tick()           prüft den eigenen Erinnerungsplan (täglich/wöchentlich/X Tage vorher) und
 *                    zeigt Browser-Benachrichtigungen – nur solange App/PWA geöffnet ist.
 * Welche Varianten aktiv sind, steht in den Einstellungen (reminders.*), alle einzeln abschaltbar.
 *
 * Abhängigkeiten: FormatService (Datumshilfen), I18nService (Meldungstexte).
 * Verwendet von: main.js (Takt jede Minute), Views (Hinweisleiste, Abo-Übersicht).
 */
import { isoDay, parseDay, daysBetween } from './FormatService.js';

/**
 * @typedef {Object} DueItem
 * @property {import('../models/Subscription.js').Subscription} sub
 * @property {string} name     Anzeigename (App oder Bezeichnung)
 * @property {Date} date
 * @property {number} daysLeft
 */

/**
 * @typedef {Object} Hint
 * @property {'sub'|'sim'|'backupCharge'|'backupUpdates'} type
 * @property {string} key      i18n-Schlüssel
 * @property {Record<string, string|number>} params
 * @property {string} [deviceId]
 * @property {string} [simId]
 */

/** Tage im Monat. @param {number} y @param {number} m 0–11 @returns {number} */
function daysInMonth(y, m) {
  return new Date(y, m + 1, 0).getDate();
}

/**
 * Nächste Abbuchung (heute eingeschlossen) oder null, wenn Angaben fehlen.
 * Monatlich: Abbuchungstag (in kurzen Monaten der letzte Tag). Jährlich: „verlängert sich am“,
 * sonst Abbuchungstag im Monat von „läuft seit“.
 * @param {import('../models/Subscription.js').Subscription} sub
 * @param {Date} now
 * @returns {Date|null}
 */
export function nextDueDate(sub, now) {
  if (!sub.active) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (sub.interval === 'year') {
    const base = parseDay(sub.renewsOn) || (sub.debitDay && parseDay(sub.since) ? new Date(/** @type {Date} */ (parseDay(sub.since)).getFullYear(), /** @type {Date} */ (parseDay(sub.since)).getMonth(), sub.debitDay) : null);
    if (!base) return null;
    for (let y = today.getFullYear() - 1; y <= today.getFullYear() + 1; y++) {
      const d = new Date(y, base.getMonth(), Math.min(base.getDate(), daysInMonth(y, base.getMonth())));
      if (d >= today) return d;
    }
    return null;
  }
  if (!sub.debitDay) {
    const r = parseDay(sub.renewsOn);
    return r && r >= today ? r : null;
  }
  for (let i = 0; i < 2; i++) {
    const y = today.getFullYear(), m = today.getMonth() + i;
    const d = new Date(y, m, Math.min(sub.debitDay, daysInMonth(y + Math.floor(m / 12), m % 12)));
    if (d >= today) return d;
  }
  return null;
}

/**
 * Ist eine Intervall-Aufgabe fällig? Liefert verbleibende Tage (≤ 0 = fällig) oder null (aus).
 * @param {import('../models/Storage.js').IntervalTask} task
 * @param {Date} now
 * @returns {number|null}
 */
export function intervalDaysLeft(task, now) {
  if (!task.on) return null;
  const last = parseDay(task.lastDone);
  if (!last) return 0;
  return task.intervalDays - daysBetween(last, now);
}

export class ReminderService {
  /**
   * @param {import('./I18nService.js').I18nService} i18n
   * @param {import('./SettingsService.js').SettingsService} settings
   * @param {import('./FormatService.js').FormatService} fmt
   */
  constructor(i18n, settings, fmt) {
    this.i18n = i18n;
    this.settings = settings;
    this.fmt = fmt;
  }

  /**
   * Alle aktiven Abos mit nächstem Termin, chronologisch.
   * @param {import('../models/AppData.js').AppData} data
   * @param {Date} [now]
   * @returns {DueItem[]}
   */
  upcoming(data, now = new Date()) {
    /** @type {DueItem[]} */
    const out = [];
    for (const sub of data.subscriptions) {
      const date = nextDueDate(sub, now);
      if (!date) continue;
      out.push({ sub, name: this.subName(data, sub), date, daysLeft: daysBetween(now, date) });
    }
    return out.sort((a, b) => +a.date - +b.date);
  }

  /**
   * Anzeigename eines Abos.
   * @param {import('../models/AppData.js').AppData} data
   * @param {import('../models/Subscription.js').Subscription} sub
   * @returns {string}
   */
  subName(data, sub) {
    if (sub.label) return sub.label;
    const app = data.apps.find((a) => a.id === sub.appId);
    if (app) return app.name;
    for (const d of data.devices) {
      const s = d.simSlots.find((x) => x.id === sub.simSlotId);
      if (s) return `${d.name} · ${s.label || s.carrier || 'SIM'}`;
    }
    return '?';
  }

  /**
   * Hinweise für die Hinweisleiste.
   * @param {import('../models/AppData.js').AppData} data
   * @param {Date} [now]
   * @returns {Hint[]}
   */
  hints(data, now = new Date()) {
    const S = this.settings;
    /** @type {Hint[]} */
    const out = [];
    if (S.get('reminders.openHint')) {
      const lead = Number(S.get('leadDays')) || 0;
      for (const u of this.upcoming(data, now)) {
        if (u.daysLeft > lead) break;
        out.push({ type: 'sub', key: u.daysLeft === 0 ? 'hint.subToday' : u.daysLeft === 1 ? 'hint.subTomorrow' : 'hint.subDays',
          params: { name: u.name, n: u.daysLeft, day: u.date.getDate(), amount: this.fmt.money(u.sub.amount, u.sub.currency) } });
      }
    }
    for (const d of data.devices) {
      if (S.get('reminders.simKeepAlive')) {
        for (const s of d.simSlots) {
          if (!s.occupied || s.plan !== 'prepaid') continue;
          const left = intervalDaysLeft(s.keepAlive, now);
          if (left !== null && left <= 0) out.push({ type: 'sim', key: 'hint.simKeepAlive', params: { device: d.name, sim: s.label || s.carrier || 'SIM' }, deviceId: d.id, simId: s.id });
        }
      }
      if (S.get('reminders.backupDevice') && d.role === 'backupHome') {
        const c = intervalDaysLeft(d.backupReminders.charge, now);
        if (c !== null && c <= 0) out.push({ type: 'backupCharge', key: 'hint.backupCharge', params: { device: d.name }, deviceId: d.id });
        const u = intervalDaysLeft(d.backupReminders.updates, now);
        if (u !== null && u <= 0) out.push({ type: 'backupUpdates', key: 'hint.backupUpdates', params: { device: d.name }, deviceId: d.id });
      }
    }
    return out;
  }

  /** Dürfen Browser-Benachrichtigungen geschickt werden? @returns {boolean} */
  canNotify() {
    return !!this.settings.get('reminders.inAppPlan') && !this.settings.get('reminders.inAppOnly')
      && typeof Notification !== 'undefined' && Notification.permission === 'granted';
  }

  /**
   * Prüft den Erinnerungsplan (jede Minute aufrufen). Ändert `lastFired` → Rückgabe true = speichern.
   * @param {import('../models/AppData.js').AppData} data
   * @param {Date} [now]
   * @param {(title:string, body:string)=>void} [notify] Ausgabe (Standard: Browser-Benachrichtigung)
   * @returns {boolean}
   */
  tick(data, now = new Date(), notify) {
    const send = notify || ((/** @type {string} */ title, /** @type {string} */ body) => { if (this.canNotify()) new Notification(title, { body }); });
    if (!notify && !this.canNotify()) return false;
    const today = isoDay(now);
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    let changed = false;
    for (const r of data.reminders) {
      if (!r.enabled) continue;
      if (r.kind === 'beforeDebit') {
        for (const u of this.upcoming(data, now)) {
          if (r.subscriptionId && u.sub.id !== r.subscriptionId) continue;
          const cycle = `${u.sub.id}@${isoDay(u.date)}`;
          if (u.daysLeft <= (r.daysBefore ?? 3) && hhmm >= r.time && !r.lastFired.split('|').includes(cycle)) {
            send(this.i18n.t('notify.title'), this.i18n.t('notify.subDue', { name: u.name, n: u.daysLeft, date: isoDay(u.date) }));
            r.lastFired = [cycle, ...r.lastFired.split('|').filter(Boolean)].slice(0, 30).join('|');
            changed = true;
          }
        }
        continue;
      }
      const dayOk = r.kind === 'daily' || now.getDay() === r.weekday;
      if (!dayOk || hhmm < r.time || r.lastFired === today) continue;
      const lines = this.hints(data, now).map((h) => this.i18n.t(h.key, h.params));
      const next = this.upcoming(data, now).filter((u) => u.daysLeft <= 7).map((u) => this.i18n.t('notify.subDue', { name: u.name, n: u.daysLeft, date: isoDay(u.date) }));
      const body = [...new Set([...lines, ...next])].join('\n') || this.i18n.t('notify.nothing');
      send(this.i18n.t('notify.title'), body);
      r.lastFired = today;
      changed = true;
    }
    return changed;
  }
}
