// @ts-check
/**
 * Reminder.js – ein Eintrag im eigenen Erinnerungsplan der App.
 *
 * Arten: täglich (Uhrzeit), wöchentlich (Wochentag + Uhrzeit), „X Tage vor Abbuchung“.
 * Benachrichtigt über die Browser-Benachrichtigungen, solange App/PWA offen ist.
 * `lastFired` verhindert doppelte Meldungen am selben Tag.
 *
 * Verwendet von: AppData, ReminderService, SubscriptionsView.
 */
import { Entity, numOrNull, str } from './Entity.js';
import { enumValue } from './enums.js';

export class Reminder extends Entity {
  /** @param {Record<string, any>} [d] */
  constructor(d = {}) {
    super(d, 'rem');
    /** @type {string} */ this.kind = enumValue('reminderKind', d.kind);
    /** @type {number} 0 = Sonntag … 6 = Samstag */ this.weekday = d.weekday !== '' && Number.isInteger(Number(d.weekday)) && Number(d.weekday) >= 0 && Number(d.weekday) <= 6 ? Number(d.weekday) : 1;
    /** @type {string} „HH:MM“ */ this.time = /^\d\d:\d\d$/.test(d.time) ? d.time : '18:00';
    /** @type {number|null} */ this.daysBefore = numOrNull(d.daysBefore) ?? 3;
    /** @type {string} leer = alle Abos */ this.subscriptionId = str(d.subscriptionId);
    /** @type {boolean} */ this.enabled = d.enabled !== false;
    /** @type {string} Datum der letzten Meldung (JJJJ-MM-TT) */ this.lastFired = str(d.lastFired);
  }
}
