// @ts-check
/**
 * SubscriptionController.js – Abos, Summen, Erinnerungsplan, Kalender-Dateien.
 *
 * Abhängigkeiten: DataController, ReminderService, CalendarIcsService, DownloadService, I18nService.
 * Verwendet von: SubscriptionsView, DevicesView (SIM → Kalender), Hinweisleiste.
 */
import { Subscription } from '../models/Subscription.js';
import { Reminder } from '../models/Reminder.js';
import { slug } from '../services/ExportImportService.js';
import { APP_CONFIG } from '../config.js';

export class SubscriptionController {
  /**
   * @param {import('./DataController.js').DataController} dc
   * @param {import('../services/ReminderService.js').ReminderService} reminders
   * @param {import('../services/CalendarIcsService.js').CalendarIcsService} ics
   * @param {import('../services/DownloadService.js').DownloadService} dl
   * @param {import('../services/I18nService.js').I18nService} i18n
   */
  constructor(dc, reminders, ics, dl, i18n) {
    this.dc = dc;
    this.reminders = reminders;
    this.ics = ics;
    this.dl = dl;
    this.i18n = i18n;
  }

  get data() { return this.dc.data; }

  /** @param {string} id @returns {Subscription|undefined} */
  sub(id) { return this.data.subscriptions.find((s) => s.id === id); }

  /**
   * Summen aller aktiven Abos.
   * @returns {{monthly:number, yearly:number, missing:number, count:number}}
   */
  totals() {
    let monthly = 0, missing = 0, count = 0;
    for (const s of this.data.subscriptions) {
      if (!s.active) continue;
      count++;
      const m = s.monthlyAmount();
      if (m === null) missing++; else monthly += m;
    }
    return { monthly, yearly: monthly * 12, missing, count };
  }

  /** @param {string|null} id @param {Record<string, any>} patch @returns {Subscription} */
  saveSub(id, patch) {
    const old = id ? this.sub(id) : null;
    const next = this.dc.patchEntity(old || new Subscription({}), patch, Subscription);
    this.dc.upsert(this.data.subscriptions, next);
    this.dc.changed();
    return next;
  }

  /** Abo löschen; verknüpfte App bekommt Kosten „Kostenlos“ nicht automatisch – nur Verknüpfung lösen. @param {string} id */
  deleteSub(id) {
    this.data.subscriptions = this.data.subscriptions.filter((s) => s.id !== id);
    this.data.apps.forEach((a) => { if (a.subscriptionId === id) { a.subscriptionId = ''; a.touch(); } });
    this.data.devices.forEach((d) => d.simSlots.forEach((s) => { if (s.subscriptionId === id) s.subscriptionId = ''; }));
    this.dc.changed();
  }

  // ---------- Erinnerungsplan ----------

  /** @param {string|null} id @param {Record<string, any>} patch */
  saveReminder(id, patch) {
    const old = id ? this.data.reminders.find((r) => r.id === id) : null;
    const next = this.dc.patchEntity(old || new Reminder({}), patch, Reminder);
    next.lastFired = '';
    this.dc.upsert(this.data.reminders, next);
    this.dc.changed();
  }

  /** @param {string} id */
  deleteReminder(id) {
    this.data.reminders = this.data.reminders.filter((r) => r.id !== id);
    this.dc.changed();
  }

  /** Browser-Benachrichtigungen erlauben lassen. @returns {Promise<string>} Status */
  async requestPermission() {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.requestPermission();
  }

  // ---------- Kalender (.ics) ----------

  /**
   * Lädt eine .ics-Datei für ein Abo oder (subId leer) für alle Abos mit Datum.
   * @param {string} [subId]
   * @returns {number} Anzahl Termine
   */
  downloadIcs(subId) {
    const lead = Number(this.dc.settings.get('leadDays')) || 0;
    const subs = subId ? this.data.subscriptions.filter((s) => s.id === subId) : this.data.subscriptions.filter((s) => s.active);
    const events = subs.map((s) => {
      const name = this.reminders.subName(this.data, s);
      return this.ics.subscriptionEvent(s, {
        summary: this.i18n.t('ics.subSummary', { name }),
        description: this.i18n.t('ics.subDescription', { name, amount: s.amount === null ? this.i18n.t('common.amountMissing') : `${s.amount} ${s.currency}` }),
        alarmText: this.i18n.t('ics.subAlarm', { name, n: lead }),
        daysBefore: lead,
      });
    }).filter(Boolean);
    if (!events.length) return 0;
    const name = subId && subs[0] ? slug(this.reminders.subName(this.data, subs[0])) : 'Abos';
    this.dl.save(`${APP_CONFIG.fileSlug}_${name}.ics`, this.ics.build(/** @type {any} */ (events)), 'text/calendar');
    return events.length;
  }

  /**
   * .ics „alle N Tage“ für eine Intervall-Aufgabe (Prepaid aktiv halten, Sicherungsgerät).
   * @param {string} uid
   * @param {number} days
   * @param {string} summary
   */
  downloadIntervalIcs(uid, days, summary) {
    const ev = this.ics.intervalEvent(uid, days, { summary, description: summary });
    this.dl.save(`${APP_CONFIG.fileSlug}_${slug(summary)}.ics`, this.ics.build([ev]), 'text/calendar');
  }
}
