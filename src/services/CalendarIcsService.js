// @ts-check
/**
 * CalendarIcsService.js – erzeugt .ics-Kalenderdateien (iCalendar, RFC 5545).
 *
 * Damit erinnert der Handy-/PC-Kalender auch, wenn AAACHILM geschlossen ist.
 *   - Abo: wiederkehrender ganztägiger Termin (monatlich am Abbuchungstag bzw. jährlich) mit
 *     Erinnerung X Tage vorher (VALARM).
 *   - Intervall-Aufgabe (z. B. Prepaid-SIM aktiv halten): alle N Tage.
 *
 * Abhängigkeiten: ReminderService.nextDueDate.
 * Verwendet von: SubscriptionsView / DevicesView (Knopf „In Kalender eintragen“).
 */
import { nextDueDate } from './ReminderService.js';

/** @param {Date} d @returns {string} JJJJMMTT */
function icsDate(d) {
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

/** Text für ICS maskieren. @param {string} s @returns {string} */
function icsText(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Zeilen auf 75 Zeichen falten (RFC 5545). @param {string} line @returns {string} */
function fold(line) {
  const out = [];
  for (let i = 0; i < line.length; i += 73) out.push((i ? ' ' : '') + line.slice(i, i + 73));
  return out.join('\r\n');
}

/**
 * @typedef {Object} IcsEvent
 * @property {string} uid
 * @property {Date} start
 * @property {string} rrule        z. B. „FREQ=MONTHLY;BYMONTHDAY=3“
 * @property {string} summary
 * @property {string} description
 * @property {number} alarmDaysBefore
 * @property {string} alarmText
 */

export class CalendarIcsService {
  /**
   * Baut eine komplette .ics-Datei aus Terminen.
   * @param {IcsEvent[]} events
   * @param {Date} [now]
   * @returns {string}
   */
  build(events, now = new Date()) {
    const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AAACHILM//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    for (const ev of events) {
      const end = new Date(ev.start); end.setDate(end.getDate() + 1);
      lines.push('BEGIN:VEVENT', `UID:${ev.uid}@aaachilm`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${icsDate(ev.start)}`, `DTEND;VALUE=DATE:${icsDate(end)}`,
        `RRULE:${ev.rrule}`, `SUMMARY:${icsText(ev.summary)}`, `DESCRIPTION:${icsText(ev.description)}`, 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(ev.alarmText)}`, `TRIGGER:-P${Math.max(0, ev.alarmDaysBefore)}DT0H0M0S`, 'END:VALARM', 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  /**
   * Termin für ein Abo (oder null, wenn kein Datum bekannt).
   * @param {import('../models/Subscription.js').Subscription} sub
   * @param {{summary:string, description:string, alarmText:string, daysBefore:number}} txt
   * @param {Date} [now]
   * @returns {IcsEvent|null}
   */
  subscriptionEvent(sub, txt, now = new Date()) {
    const start = nextDueDate(sub, now);
    if (!start) return null;
    const rrule = sub.interval === 'year'
      ? 'FREQ=YEARLY'
      : sub.debitDay && sub.debitDay > 28 ? 'FREQ=MONTHLY;BYMONTHDAY=-1' : `FREQ=MONTHLY;BYMONTHDAY=${start.getDate()}`;
    return { uid: sub.id, start, rrule, summary: txt.summary, description: txt.description, alarmDaysBefore: txt.daysBefore, alarmText: txt.alarmText };
  }

  /**
   * Termin „alle N Tage“ (z. B. Prepaid-SIM aktiv halten).
   * @param {string} uid
   * @param {number} intervalDays
   * @param {{summary:string, description:string}} txt
   * @param {Date} [now]
   * @returns {IcsEvent}
   */
  intervalEvent(uid, intervalDays, txt, now = new Date()) {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + intervalDays);
    return { uid, start, rrule: `FREQ=DAILY;INTERVAL=${Math.max(1, intervalDays)}`, summary: txt.summary, description: txt.description, alarmDaysBefore: 0, alarmText: txt.summary };
  }
}
