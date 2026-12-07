// @ts-check
/**
 * RecoveryAccount.js – ein Konto, das dieses Gerät bzw. eine Rufnummer zur
 * Wiederherstellung oder Zwei-Faktor-Anmeldung nutzt.
 *
 * NUR Dienst + Kontoname, NIEMALS Passwörter oder Codes.
 *
 * Verwendet von: Device, DevicesView.
 */
import { Entity, str } from './Entity.js';

export class RecoveryAccount extends Entity {
  /** @param {Record<string, any>} [d] */
  constructor(d = {}) {
    super(d, 'rec');
    /** @type {string} z. B. „Google“, „GMX“ */ this.service = str(d.service);
    /** @type {string} z. B. „Haupt-Mail“ (frei, ohne Passwort) */ this.accountLabel = str(d.accountLabel);
    /** @type {string} leer = das Gerät selbst, sonst ID des SIM-Platzes */ this.simSlotId = str(d.simSlotId);
    /** @type {string} */ this.note = str(d.note);
  }
}
