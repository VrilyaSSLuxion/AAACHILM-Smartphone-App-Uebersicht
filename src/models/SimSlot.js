// @ts-check
/**
 * SimSlot.js – ein SIM-Platz (physisch oder eSIM) eines Geräts.
 *
 * Datenschutz: Rufnummer nur lokal; in Listen maskiert; beim Export/Sync standardmäßig entfernt
 * (siehe ExportImportService.stripPhoneNumbers). Keine IMEI, keine PIN/PUK.
 *
 * Verwendet von: Device, DevicesView, ReminderService (Prepaid aktiv halten),
 * SubscriptionController (Vertrag als Abo verknüpfen).
 */
import { Entity, numOrNull, str } from './Entity.js';
import { enumValue } from './enums.js';
import { intervalTask } from './Storage.js';

export class SimSlot extends Entity {
  /** @param {Record<string, any>} [d] */
  constructor(d = {}) {
    super(d, 'sim');
    /** @type {string} */ this.label = str(d.label);
    /** @type {string} */ this.kind = enumValue('simKind', d.kind);
    /** @type {boolean} */ this.occupied = !!d.occupied;
    /** @type {string} */ this.number = str(d.number);
    /** @type {string} */ this.carrier = str(d.carrier);
    /** @type {string} */ this.plan = enumValue('simPlan', d.plan);
    /** @type {{voice:boolean, sms:boolean, data:boolean, dataGb:number|null}} */
    this.services = { voice: d.services?.voice !== false, sms: d.services?.sms !== false, data: !!d.services?.data, dataGb: numOrNull(d.services?.dataGb) };
    /** @type {string} */ this.status = enumValue('simStatus', d.status);
    /** @type {number|null} */ this.monthlyCost = numOrNull(d.monthlyCost);
    /** @type {string} verknüpftes Abo (bei Vertrag) */ this.subscriptionId = str(d.subscriptionId);
    /** @type {import('./Storage.js').IntervalTask} */ this.keepAlive = intervalTask(d.keepAlive, 90, false);
    /** @type {string} */ this.note = str(d.note);
  }
}
