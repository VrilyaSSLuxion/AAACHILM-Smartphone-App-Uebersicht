// @ts-check
/**
 * SubscriptionsView.js – Reiter „Abos & Erinnerungen“.
 *
 * - Summen pro Monat und pro Jahr, Anzahl ohne Betrag
 * - nächste Fälligkeiten chronologisch, wie lange jedes Abo schon läuft
 * - Knopf „In Kalender eintragen“ (.ics) pro Abo und für alle
 * - eigener Erinnerungsplan (täglich / wöchentlich / X Tage vor Abbuchung) + Browser-Benachrichtigungen
 *
 * Abhängigkeiten: SubscriptionController, ReminderService, FormatService, ui/Modal/forms.
 * Verwendet von: Shell (Reiter „subs“).
 */
import { h } from './components/dom.js';
import { t, btn, info, pill, tile, card, pageHead } from './components/ui.js';
import { formDialog, confirmDialog } from './components/Modal.js';
import { toast } from './components/Toast.js';
import { subFields, reminderFields } from './forms.js';
import { isoDay } from '../services/FormatService.js';

export class SubscriptionsView {
  /** @param {import('../main.js').Ctx} ctx */
  constructor(ctx) {
    this.ctx = ctx;
  }

  /** @param {HTMLElement} root */
  render(root) {
    const { ctx } = this;
    const f = ctx.fmt;
    const tot = ctx.subCtl.totals();
    const calOn = ctx.settings.get('reminders.calendarButton') && !ctx.settings.get('reminders.inAppOnly');
    const upcoming = ctx.reminders.upcoming(ctx.dc.data);
    root.append(...pageHead('tab.subs', 'subs.sub'),
      h('div', { class: 'tiles' },
        tile('subs.perMonth', f.money(tot.monthly), tot.missing ? t('tile.subsMissing', { n: tot.missing }) : '', 'info.subs.sum'),
        tile('subs.perYear', f.money(tot.yearly), '', 'info.subs.sum'),
        tile('subs.count', String(tot.count)),
        tile('subs.next', upcoming[0] ? upcoming[0].name : '–', upcoming[0] ? `${f.inDays(upcoming[0].daysLeft)} (${f.date(isoDay(upcoming[0].date))})` : t('subs.noDates'))),
      card('subs.upcoming', 'info.subs.upcoming', [
        upcoming.length ? h('ol', { class: 'due-list' }, upcoming.map((u) => h('li', { class: u.daysLeft <= (ctx.settings.get('leadDays') || 0) ? 'soon' : '' },
          h('b', null, f.date(isoDay(u.date))), ' · ', u.name, ' · ',
          u.sub.amount === null ? h('span', { class: 'todo' }, t('common.amountMissing')) : f.money(u.sub.amount, u.sub.currency),
          ' · ', h('span', { class: 'muted' }, f.inDays(u.daysLeft)))))
          : h('p', { class: 'muted' }, t('subs.noDates')),
      ], calOn ? [btn('subs.allToCalendar', () => { const n = ctx.subCtl.downloadIcs(); toast(n ? t('subs.icsDone', { n }) : t('subs.icsNone'), n ? 'ok' : 'err'); }, { kind: 'ghost', small: true, titleKey: 'info.subs.ics' })] : []),
      card('subs.list', 'info.subs.list', [this.table()], [btn('subs.add', () => this.editSub(null), { small: true, icon: '+' })]),
      this.reminderCard());
  }

  /** Tabelle aller Abos. @returns {HTMLElement} */
  table() {
    const { ctx } = this;
    const f = ctx.fmt;
    const calOn = ctx.settings.get('reminders.calendarButton') && !ctx.settings.get('reminders.inAppOnly');
    const subs = ctx.i18n.sortBy(ctx.dc.data.subscriptions, (s) => ctx.reminders.subName(ctx.dc.data, s));
    if (!subs.length) return h('p', { class: 'muted' }, t('subs.none'));
    return h('div', { class: 'scrollx' }, h('table', { class: 'vtbl subs-tbl' },
      h('thead', null, h('tr', null, ['field.sub.label', 'field.sub.amount', 'field.sub.debitDay', 'field.sub.since', 'subs.runningFor', 'field.sub.renewsOn', 'field.sub.cancelBy', 'field.sub.paymentMethod', 'subs.actions'].map((k) => h('th', null, t(k))))),
      h('tbody', null, subs.map((s) => h('tr', { class: s.active ? '' : 'inactive' },
        h('td', null, h('b', null, ctx.reminders.subName(ctx.dc.data, s)), !s.active ? [' ', pill(t('subs.inactive'), 'muted')] : null, s.note ? h('div', { class: 'small muted' }, s.note) : null),
        h('td', null, s.amount === null ? h('span', { class: 'todo' }, t('common.amountMissing')) : `${f.money(s.amount, s.currency)} ${ctx.i18n.e('interval', s.interval)}`),
        h('td', null, s.debitDay ? t('subs.dayN', { n: s.debitDay }) : '–'),
        h('td', null, s.since ? f.date(s.since) : '–'),
        h('td', null, s.since ? f.durationSince(s.since) : '–'),
        h('td', null, s.renewsOn ? f.date(s.renewsOn) : '–'),
        h('td', null, s.cancelBy ? f.date(s.cancelBy) : s.noticePeriod || '–'),
        h('td', null, s.paymentMethod || '–'),
        // v2: Knöpfe brechen bei wenig Platz in die nächste Zeile um, statt rechts abgeschnitten zu werden
        h('td', { class: 'acts-cell' }, h('div', { class: 'acts' },
          btn('common.edit', () => this.editSub(s.id), { kind: 'ghost', small: true }),
          calOn ? btn('subs.toCalShort', () => { const n = ctx.subCtl.downloadIcs(s.id); if (!n) toast(t('subs.icsNoDate'), 'err'); }, { kind: 'ghost', small: true, titleKey: 'info.subs.ics' }) : null,
          btn('common.delete', () => this.deleteSub(s.id), { kind: 'danger', small: true }))))))));
  }

  /** Karte „Erinnerungsplan“. @returns {HTMLElement} */
  reminderCard() {
    const { ctx } = this;
    const S = ctx.settings;
    const perm = typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
    const disabled = !S.get('reminders.inAppPlan') || S.get('reminders.inAppOnly');
    const subOpts = ctx.dc.data.subscriptions.map((s) => ({ value: s.id, label: ctx.reminders.subName(ctx.dc.data, s) }));
    const rows = ctx.dc.data.reminders.map((r) => {
      const what = r.kind === 'daily' ? t('rem.dailyAt', { time: r.time })
        : r.kind === 'weekly' ? t('rem.weeklyAt', { day: t(`weekday.${r.weekday}`), time: r.time })
          : t('rem.beforeDebit', { n: r.daysBefore ?? 0, time: r.time, sub: r.subscriptionId ? (subOpts.find((o) => o.value === r.subscriptionId)?.label || '?') : t('field.rem.allSubs') });
      return h('div', { class: 'simrow' }, h('div', { class: 'sim-main' },
        pill(t(r.enabled ? 'common.on' : 'common.off'), r.enabled ? 'ok' : 'muted'), h('span', null, what), h('span', { class: 'spacer' }),
        btn('common.edit', () => formDialog(t('rem.edit'), reminderFields(subOpts), { ...r, weekday: String(r.weekday) }, (p) => { ctx.subCtl.saveReminder(r.id, p); }), { kind: 'ghost', small: true }),
        btn('common.delete', async () => { if (await confirmDialog(t('common.deleteQ'), t('rem.deleteText'), { okKey: 'common.delete', danger: true })) ctx.subCtl.deleteReminder(r.id); }, { kind: 'danger', small: true })));
    });
    return card('rem.title', 'info.rem.plan', [
      disabled ? h('div', { class: 'warnbox' }, t('rem.disabledHint')) : null,
      h('div', { class: 'flex' }, h('span', null, t('rem.permission'), ': ', h('b', null, t(`rem.perm.${perm}`))),
        perm === 'default' ? btn('rem.allow', async () => { await ctx.subCtl.requestPermission(); ctx.rerender(); }, { small: true }) : null,
        perm === 'granted' ? btn('rem.test', () => { new Notification(t('notify.title'), { body: t('notify.test') }); }, { kind: 'ghost', small: true }) : null),
      h('p', { class: 'small muted' }, t('rem.openOnly')),
      ...rows,
    ], [btn('rem.add', () => formDialog(t('rem.new'), reminderFields(subOpts), { kind: 'weekly', weekday: '1', time: '18:00', daysBefore: 3, enabled: true }, (p) => { ctx.subCtl.saveReminder(null, p); }), { small: true, icon: '+' })]);
  }

  /** @param {string|null} id */
  editSub(id) {
    const { ctx } = this;
    const apps = ctx.i18n.sortBy(ctx.dc.data.apps, (a) => a.name).map((a) => ({ value: a.id, label: a.name }));
    const sub = id ? ctx.subCtl.sub(id) : null;
    formDialog(t(id ? 'subs.edit' : 'subs.new'), subFields(apps), sub || { interval: 'month', currency: 'EUR', active: true }, (p) => {
      const s = ctx.subCtl.saveSub(id, p);
      // App mit Abo verknüpfen (Kosten = Abo)
      const app = ctx.dc.data.apps.find((a) => a.id === s.appId);
      if (app && app.subscriptionId !== s.id) ctx.appCtl.saveApp(app.id, { costType: 'subscription', subscriptionId: s.id });
    });
  }

  /** @param {string} id */
  async deleteSub(id) {
    const { ctx } = this;
    const s = ctx.subCtl.sub(id);
    if (s && await confirmDialog(t('common.deleteQ'), t('subs.deleteText', { name: ctx.reminders.subName(ctx.dc.data, s) }), { okKey: 'common.delete', danger: true })) ctx.subCtl.deleteSub(id);
  }
}
