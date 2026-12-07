// @ts-check
/**
 * Subscription.js – ein Abo (zu einer App oder zu einem SIM-Vertrag).
 *
 * Betrag darf fehlen → Anzeige „Betrag fehlt“. `interval` = monatlich/jährlich.
 * `debitDay` = Abbuchungstag im Monat (1–31). `renewsOn` = Verlängerungsdatum (bei Jahres-Abos
 * maßgeblich für die nächste Fälligkeit).
 *
 * Verwendet von: AppData, SubscriptionController, ReminderService, CalendarIcsService.
 */
import { Entity, numOrNull, str } from './Entity.js';
import { enumValue } from './enums.js';

export class Subscription extends Entity {
  /** @param {Record<string, any>} [d] */
  constructor(d = {}) {
    super(d, 'sub');
    /** @type {string} */ this.label = str(d.label);
    /** @type {string} */ this.appId = str(d.appId);
    /** @type {string} */ this.simSlotId = str(d.simSlotId);
    /** @type {number|null} */ this.amount = numOrNull(d.amount);
    /** @type {string} */ this.currency = str(d.currency) || 'EUR';
    /** @type {string} */ this.interval = enumValue('interval', d.interval);
    /** @type {number|null} */ this.debitDay = numOrNull(d.debitDay);
    /** @type {string} */ this.since = str(d.since);
    /** @type {string} */ this.renewsOn = str(d.renewsOn);
    /** @type {string} */ this.cancelBy = str(d.cancelBy);
    /** @type {string} */ this.noticePeriod = str(d.noticePeriod);
    /** @type {string} */ this.paymentMethod = str(d.paymentMethod);
    /** @type {string} */ this.note = str(d.note);
    /** @type {boolean} */ this.active = d.active !== false;
  }

  /**
   * Betrag pro Monat (Jahres-Abos durch 12) oder null, wenn kein Betrag eingetragen.
   * @returns {number|null}
   */
  monthlyAmount() {
    if (this.amount === null) return null;
    return this.interval === 'year' ? this.amount / 12 : this.amount;
  }
}
