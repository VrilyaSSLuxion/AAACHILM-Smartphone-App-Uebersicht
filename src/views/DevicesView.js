// @ts-check
/**
 * DevicesView.js – Reiter „Geräte“: eine Karte pro Gerät mit Steckbrief, Speicher-Balken, RAM,
 * Akku/Laden, Software (Patch-Warnung), IP-Schutz im Klartext, SIM-Karten (Rufnummer maskiert),
 * Wiederherstellungs-Konten und Erinnerungen für Sicherungsgeräte.
 *
 * Daten holen: manuell (Formular) · eingebaute Geräteliste · „Im Internet nachschlagen“.
 *
 * Abhängigkeiten: DeviceController, SubscriptionController, IpRatingService, FormatService, ui/Modal/forms.
 * Verwendet von: Shell (Reiter „devices“).
 */
import { h } from './components/dom.js';
import { t, btn, info, select, pill, bar, card, pageHead } from './components/ui.js';
import { formDialog, confirmDialog, openModal } from './components/Modal.js';
import { toast } from './components/Toast.js';
import { deviceFields, storageFields, simFields, recoveryFields } from './forms.js';
import { maskPhone } from '../services/FormatService.js';
import { intervalDaysLeft } from '../services/ReminderService.js';
import { parseIp } from '../services/IpRatingService.js';

const STATUS_CLS = { active: 'ok', planned: 'vi', old: 'muted' };
const SIM_CLS = { active: 'ok', inactive: 'muted', cancelled: 'bad', unknown: 'warn' };

export class DevicesView {
  /** @param {import('../main.js').Ctx} ctx */
  constructor(ctx) {
    this.ctx = ctx;
    /** @type {Set<string>} Geräte, deren Rufnummern gerade sichtbar sind */ this.showPhones = new Set();
  }

  /** @param {HTMLElement} root */
  render(root) {
    const { ctx } = this;
    root.append(...pageHead('tab.devices', 'devices.sub'),
      h('div', { class: 'toolbar' },
        btn('devices.add', () => this.editDevice(null), { icon: '+' }),
        btn('devices.addFromCatalog', () => this.addFromCatalog(), { kind: 'ghost', icon: '+' }), info('info.devices.fetch')));
    for (const d of ctx.devCtl.sorted()) root.appendChild(this.deviceCard(d));
    if (!ctx.dc.data.devices.length) root.appendChild(h('p', { class: 'muted' }, t('devices.none')));
  }

  /**
   * @param {import('../models/Device.js').Device} d
   * @returns {HTMLElement}
   */
  deviceCard(d) {
    const { ctx } = this;
    const e = (/** @type {string} */ g, /** @type {string} */ v) => ctx.i18n.e(g, v);
    const catalogOpts = [{ value: '', label: t('devices.catalogPick') }, ...ctx.catalog.list().map((c) => ({ value: c.catalogId, label: c.label }))];
    const engineSel = select([{ value: 'gsmarena', label: 'GSMArena' }, { value: 'google', label: 'Google' }, { value: 'duckduckgo', label: 'DuckDuckGo' }], 'gsmarena', () => {}, { ariaKey: 'devices.lookupEngine' });
    const head = h('div', { class: 'dev-head' },
      h('div', null, h('h2', null, d.name), h('div', { class: 'muted small' }, d.makerModel())),
      h('div', { class: 'pills' },
        pill(e('os', d.os), 'vi'), pill(e('deviceStatus', d.status), /** @type {any} */ (STATUS_CLS)[d.status]),
        pill(`${t('devices.role')}: ${e('deviceRole', d.role)}`, d.role === 'backupHome' ? 'gold' : ''),
        d.plannedRole && d.plannedRole !== d.role ? pill(t('devices.plannedRole', { role: e('deviceRole', d.plannedRole) }), 'muted') : null),
      h('div', { class: 'spacer' }),
      h('div', { class: 'dev-actions' },
        btn('common.edit', () => this.editDevice(d.id), { small: true }),
        select(catalogOpts, '', (v) => { if (v) { const n = ctx.devCtl.applyCatalog(d.id, v); toast(t('devices.catalogApplied', { n })); } }, { cls: 'sm', ariaKey: 'devices.catalogPick' }),
        h('span', { class: 'lookup' }, engineSel, btn('devices.lookup', () => window.open(ctx.catalog.lookupUrl(d, /** @type {any} */ (engineSel.value)), '_blank', 'noopener'), { kind: 'ghost', small: true, titleKey: 'info.devices.lookup' })),
        btn('common.delete', () => this.deleteDevice(d.id), { kind: 'danger', small: true })));
    return h('section', { class: 'card device' }, head,
      d.note ? h('p', { class: 'note' }, d.note) : null,
      h('div', { class: 'dev-grid' },
        this.storageBlock(d), this.ramBlock(d), this.softwareBlock(d), this.protectBlock(d), this.batteryBlock(d)),
      this.simBlock(d), this.recoveryBlock(d), d.role === 'backupHome' ? this.backupBlock(d) : null);
  }

  /** Zeile „Bezeichnung: Wert“ (nur wenn Wert vorhanden). @param {string} key @param {any} val @param {string} [infoKey] */
  kv(key, val, infoKey) {
    if (val === null || val === undefined || val === '' || val === '–') return null;
    return h('div', { class: 'kv' }, h('span', null, t(key), infoKey ? info(infoKey) : null), h('b', null, String(val)));
  }

  /** @param {string} titleKey @param {string|null} infoKey @param {import('./components/dom.js').Child[]} body @param {HTMLElement[]} [actions] */
  block(titleKey, infoKey, body, actions = []) {
    return h('div', { class: 'block' }, h('h3', null, h('span', { class: 'blk-title' }, t(titleKey), infoKey ? info(infoKey) : null), h('span', { class: 'spacer' }), ...actions), ...body);
  }

  /** @param {import('../models/Device.js').Device} d */
  storageBlock(d) {
    const { ctx } = this;
    const f = ctx.fmt;
    const i = d.internal;
    const virt = d.ram.virtualAvailable ? d.ram.virtualCurrentGb || 0 : 0;
    /** @type {import('./components/dom.js').Child[]} */
    const body = [];
    if (i.totalGb) {
      const used = i.usedGb ?? 0;
      const apps = Math.max(0, used - virt);
      body.push(h('div', { class: 'sto' },
        h('div', { class: 'sto-h' }, h('b', null, t('devices.internal')), info('info.device.internal'),
          h('span', null, t('devices.usedOf', { used: f.size(i.usedGb), total: f.size(i.totalGb), pct: f.pct(i.usedGb, i.totalGb) ?? '–' }))),
        bar([{ value: apps, cls: 'used', label: t('devices.segApps', { v: f.size(apps) }) }, ...(virt ? [{ value: virt, cls: 'virt', label: t('devices.segVirtual', { v: f.size(virt) }) }] : [])], i.totalGb),
        h('div', { class: 'legend small muted' }, h('i', { class: 'lg used' }), t('devices.segApps', { v: f.size(apps) }),
          virt ? [h('i', { class: 'lg virt' }), t('devices.segVirtual', { v: f.size(virt) })] : null,
          h('i', { class: 'lg free' }), t('devices.segFree', { v: f.size(Math.max(0, i.totalGb - used)) }),
          i.updatedOn ? ` · ${t('devices.asOf', { date: f.date(i.updatedOn) })}` : '')));
    }
    if (i.note) body.push(h('div', { class: 'note' }, i.note));
    body.push(h('div', { class: 'small' }, d.sdSlot.present === true ? t('devices.sdYes', { max: d.sdSlot.maxGb ? f.size(d.sdSlot.maxGb) : '?' }) : d.sdSlot.present === false ? t('devices.sdNo') : t('devices.sdUnknown')));
    d.extraStorages.forEach((s, idx) => {
      body.push(h('div', { class: 'sto' + (s.connected ? '' : ' off') },
        h('div', { class: 'sto-h' }, h('b', null, s.label && !/^#\d+$/.test(s.label) ? s.label : t('devices.extra', { n: idx + 1 })),
          pill(ctx.i18n.e('storageType', s.type), 'vi'), pill(t(s.connected ? 'devices.connected' : 'devices.notConnected'), s.connected ? 'ok' : 'muted'),
          h('span', { class: 'spacer' }),
          h('button', { type: 'button', class: 'mini', title: t('common.edit'), 'aria-label': t('common.edit'), on: { click: () => this.editSub(d.id, 'extraStorages', s.id) } }, '✎'),
          h('button', { type: 'button', class: 'mini danger', title: t('common.delete'), 'aria-label': t('common.delete'), on: { click: () => this.deleteSub(d.id, 'extraStorages', s.id) } }, '🗑')),
        s.totalGb ? bar([{ value: s.usedGb ?? 0, cls: 'used', label: f.size(s.usedGb) }], s.totalGb) : null,
        h('div', { class: 'small muted' }, [s.totalGb ? t('devices.usedOf', { used: f.size(s.usedGb), total: f.size(s.totalGb), pct: f.pct(s.usedGb, s.totalGb) ?? '–' }) : '', s.maker, s.connector, s.updatedOn ? t('devices.asOf', { date: f.date(s.updatedOn) }) : ''].filter(Boolean).join(' · '))));
    });
    return this.block('devices.storage', 'info.device.storage', body, [btn('devices.addStorage', () => this.editSub(d.id, 'extraStorages', null), { kind: 'ghost', small: true, icon: '+' })]);
  }

  /** @param {import('../models/Device.js').Device} d */
  ramBlock(d) {
    const f = this.ctx.fmt;
    const r = d.ram;
    /** @type {import('./components/dom.js').Child[]} */
    const body = [];
    if (r.physicalGb !== null) {
      if (r.virtualAvailable && r.virtualCurrentGb) body.push(h('p', null, t('devices.ramFull', { phys: f.num(r.physicalGb), virt: f.num(r.virtualCurrentGb), total: f.num(d.totalRamGb()) })));
      else body.push(h('p', null, t('devices.ramOnly', { phys: f.num(r.physicalGb) })));
    }
    if (r.virtualAvailable && r.virtualStepsGb.length) body.push(this.kv('devices.ramSteps', r.virtualStepsGb.map((x) => `${x} GB`).join(' / ')));
    if (d.os === 'ios') body.push(h('div', { class: 'small muted' }, t('devices.ramIosNoVirtual')));
    if (r.note) body.push(h('div', { class: 'note' }, r.note));
    return this.block('devices.ram', 'info.device.ramVirtual', body);
  }

  /** @param {import('../models/Device.js').Device} d */
  softwareBlock(d) {
    const { ctx } = this;
    const s = d.software;
    const osName = d.os === 'ios' ? 'iOS' : 'Android';
    const outdated = ctx.devCtl.patchOutdated(d);
    return this.block('devices.software', 'info.device.software', [
      this.kv('devices.system', s.osVersion ? `${osName} ${s.osVersion}` : osName),
      this.kv('devices.skin', [s.skin, s.skinVersion].filter(Boolean).join(' ')),
      s.patchDate ? h('div', { class: 'kv' + (outdated ? ' warnrow' : '') }, h('span', null, t('devices.patch'), info('info.device.patch')), h('b', null, ctx.fmt.date(s.patchDate))) : null,
      outdated ? h('div', { class: 'compat update' }, '⚠ ', t('devices.patchOld')) : null,
      this.kv('devices.maxOs', s.maxOsVersion ? `${osName} ${s.maxOsVersion}` : '', 'info.device.maxOs'),
      this.kv('devices.updatesUntil', s.updatesUntil ? ctx.fmt.date(s.updatesUntil) : ''),
      s.receivesUpdates !== null ? h('div', null, pill(t(s.receivesUpdates ? 'devices.getsUpdates' : 'devices.noUpdates'), s.receivesUpdates ? 'ok' : 'warn')) : null,
    ]);
  }

  /** @param {import('../models/Device.js').Device} d */
  protectBlock(d) {
    const { ctx } = this;
    const sp = d.specs;
    const ips = sp.ipRatings.filter((c) => parseIp(c));
    return this.block('devices.protect', 'info.device.ip', [
      this.kv('devices.chip', sp.chip),
      this.kv('devices.memoryType', sp.memoryType, 'info.device.memoryType'),
      ips.length ? h('div', { class: 'ip' }, ips.map((c) => h('div', null, '💧 ', ctx.ip.explain(c)))) : h('div', { class: 'small' }, t('devices.noIp')),
      sp.ipNote ? h('div', { class: 'small muted' }, sp.ipNote) : null,
      ips.length ? h('ul', { class: 'small muted tips' }, ['ip.tip.wetCharge', 'ip.tip.ageing', 'ip.tip.salt', 'ip.tip.diving'].map((k) => h('li', null, t(k)))) : null,
      this.kv('devices.port', sp.port),
      this.kv('devices.cooling', sp.cooling ? ctx.i18n.e('cooling', sp.cooling) : ''),
      this.kv('devices.headphone', sp.headphoneJack === null ? '' : t(sp.headphoneJack ? 'common.yes' : 'common.no')),
      this.kv('devices.price', sp.price !== null ? ctx.fmt.money(sp.price) : ''),
      sp.priceNote ? h('div', { class: 'small muted' }, sp.priceNote) : null,
      this.kv('devices.purchaseDate', sp.purchaseDate ? ctx.fmt.date(sp.purchaseDate) : ''),
    ]);
  }

  /** @param {import('../models/Device.js').Device} d */
  batteryBlock(d) {
    const { ctx } = this;
    const b = d.battery;
    const w = d.chargerWatt();
    const sp = d.specs;
    return this.block('devices.battery', 'info.device.battery', [
      this.kv('devices.batteryTypical', b.typicalMah !== null ? `${ctx.fmt.num(b.typicalMah, 0)} mAh` : ''),
      this.kv('devices.batteryMin', b.minMah !== null ? `${ctx.fmt.num(b.minMah, 0)} mAh` : '', 'info.device.batteryMin'),
      this.kv('devices.batteryHealth', b.healthPct !== null ? `${ctx.fmt.num(b.healthPct, 0)} %` : ''),
      w !== null ? this.kv('devices.charger', t('devices.chargerCalc', { v: ctx.fmt.num(d.charger.volt), a: ctx.fmt.num(d.charger.amp, 2), w: ctx.fmt.num(w) }), 'info.device.charger') : null,
      this.kv('devices.wired', sp.wiredW !== null ? `${ctx.fmt.num(sp.wiredW)} W` : ''),
      this.kv('devices.wireless', sp.wireless ? (sp.wirelessW !== null ? `${ctx.fmt.num(sp.wirelessW)} W` : t('common.yes')) : ''),
    ]);
  }

  /** @param {import('../models/Device.js').Device} d */
  simBlock(d) {
    const { ctx } = this;
    const sum = ctx.devCtl.simSummary(d);
    const visible = this.showPhones.has(d.id);
    const eye = h('button', { type: 'button', class: 'mini', title: t(visible ? 'devices.hidePhones' : 'devices.showPhones'), 'aria-label': t(visible ? 'devices.hidePhones' : 'devices.showPhones'),
      on: { click: () => { if (visible) this.showPhones.delete(d.id); else this.showPhones.add(d.id); this.ctx.rerender(); } } }, visible ? '🙈' : '👁');
    const rows = d.simSlots.map((s) => {
      const left = s.plan === 'prepaid' && s.occupied ? intervalDaysLeft(s.keepAlive, new Date()) : null;
      return h('div', { class: 'simrow' },
        h('div', { class: 'sim-main' },
          h('b', null, s.label || 'SIM'), pill(ctx.i18n.e('simKind', s.kind), 'vi'),
          pill(t(s.occupied ? 'devices.simOccupied' : 'devices.simFree'), s.occupied ? '' : 'muted'),
          s.occupied ? pill(ctx.i18n.e('simStatus', s.status), /** @type {any} */ (SIM_CLS)[s.status]) : null,
          s.number ? h('span', { class: 'phone mono' }, visible ? s.number : maskPhone(s.number)) : null,
          s.carrier ? h('span', null, s.carrier) : null,
          s.occupied ? h('span', { class: 'muted small' }, ctx.i18n.e('simPlan', s.plan)) : null,
          s.monthlyCost !== null ? h('span', { class: 'small' }, `${ctx.fmt.money(s.monthlyCost)}${t('common.perMonthShort')}`) : null,
          s.occupied ? h('span', { class: 'muted small' }, [s.services.voice && t('devices.voice'), s.services.sms && 'SMS', s.services.data && (t('devices.data') + (s.services.dataGb ? ` ${s.services.dataGb} GB` : ''))].filter(Boolean).join(' · ')) : null),
        s.note ? h('div', { class: 'note' }, s.note) : null,
        left !== null && s.keepAlive.on ? h('div', { class: left <= 0 ? 'compat update' : 'small muted' },
          left <= 0 ? t('devices.keepAliveDue') : t('devices.keepAliveIn', { when: ctx.fmt.inDays(left) }),
          ' ', btn('devices.markDone', () => ctx.devCtl.markDone(d.id, 'sim', s.id), { kind: 'ghost', small: true }),
          !this.calendarOff() ? btn('common.toCalendar', () => ctx.subCtl.downloadIntervalIcs(`${s.id}-keepalive`, s.keepAlive.intervalDays, t('ics.simKeepAlive', { device: d.name, sim: s.label })), { kind: 'ghost', small: true }) : null) : null,
        h('div', { class: 'row-actions' },
          s.plan === 'contract' && !s.subscriptionId ? btn('devices.linkSub', () => ctx.devCtl.linkSimSubscription(d.id, s.id, `${d.name} · ${s.label}${s.carrier ? ` (${s.carrier})` : ''}`), { kind: 'ghost', small: true, titleKey: 'info.sim.cost' }) : null,
          s.subscriptionId ? pill(t('devices.linkedSub'), 'gold') : null,
          h('button', { type: 'button', class: 'mini', title: t('common.edit'), 'aria-label': t('common.edit'), on: { click: () => this.editSub(d.id, 'simSlots', s.id) } }, '✎'),
          h('button', { type: 'button', class: 'mini danger', title: t('common.delete'), 'aria-label': t('common.delete'), on: { click: () => this.deleteSub(d.id, 'simSlots', s.id) } }, '🗑')));
    });
    return h('div', { class: 'block wide' },
      h('h3', null, h('span', { class: 'blk-title' }, t('devices.sims'), info('info.device.sim')), h('span', { class: 'sim-sum' }, t('devices.simSummary', { kind: t(sum.kindKey), used: sum.used, total: sum.total })),
        h('span', { class: 'spacer' }), d.simSlots.some((s) => s.number) ? eye : null,
        btn('devices.addSim', () => this.editSub(d.id, 'simSlots', null), { kind: 'ghost', small: true, icon: '+' })),
      ...rows);
  }

  /** @param {import('../models/Device.js').Device} d */
  recoveryBlock(d) {
    const rows = d.recoveryAccounts.map((r) => {
      const sim = d.simSlots.find((s) => s.id === r.simSlotId);
      return h('div', { class: 'simrow' }, h('div', { class: 'sim-main' }, h('b', null, r.service), r.accountLabel ? h('span', null, r.accountLabel) : null,
        h('span', { class: 'muted small' }, sim ? t('devices.viaSim', { sim: sim.label }) : t('devices.viaDevice')), r.note ? h('span', { class: 'muted small' }, r.note) : null,
        h('span', { class: 'spacer' }),
        h('button', { type: 'button', class: 'mini', title: t('common.edit'), 'aria-label': t('common.edit'), on: { click: () => this.editSub(d.id, 'recoveryAccounts', r.id) } }, '✎'),
        h('button', { type: 'button', class: 'mini danger', title: t('common.delete'), 'aria-label': t('common.delete'), on: { click: () => this.deleteSub(d.id, 'recoveryAccounts', r.id) } }, '🗑')));
    });
    return h('div', { class: 'block wide' },
      h('h3', null, h('span', { class: 'blk-title' }, t('devices.recovery'), info('info.device.recovery')), h('span', { class: 'spacer' }),
        btn('devices.addRecovery', () => this.editSub(d.id, 'recoveryAccounts', null), { kind: 'ghost', small: true, icon: '+' })),
      rows.length ? rows : h('p', { class: 'muted small' }, t('devices.recoveryNone')));
  }

  /** @param {import('../models/Device.js').Device} d */
  backupBlock(d) {
    const { ctx } = this;
    const now = new Date();
    const task = (/** @type {'charge'|'updates'} */ k, /** @type {'backupCharge'|'backupUpdates'} */ type) => {
      const tk = d.backupReminders[k];
      if (!tk.on) return null;
      const left = intervalDaysLeft(tk, now);
      return h('div', { class: (left ?? 1) <= 0 ? 'compat update' : 'small' }, t(`devices.backup.${k}`), ': ',
        (left ?? 1) <= 0 ? t('devices.dueNow') : ctx.fmt.inDays(left ?? 0), tk.lastDone ? ` (${t('devices.lastDone', { date: ctx.fmt.date(tk.lastDone) })})` : '', ' ',
        btn('devices.markDone', () => ctx.devCtl.markDone(d.id, type), { kind: 'ghost', small: true }),
        !this.calendarOff() ? btn('common.toCalendar', () => ctx.subCtl.downloadIntervalIcs(`${d.id}-${k}`, tk.intervalDays, t(`ics.backup.${k}`, { device: d.name })), { kind: 'ghost', small: true }) : null);
    };
    return h('div', { class: 'block wide' }, h('h3', null, h('span', { class: 'blk-title' }, t('devices.backupTitle'), info('info.device.backup'))),
      ctx.settings.get('reminders.backupDevice') ? [task('charge', 'backupCharge'), task('updates', 'backupUpdates')] : h('p', { class: 'muted small' }, t('devices.backupOff')));
  }

  /** Kalender-Knöpfe ausgeblendet? @returns {boolean} */
  calendarOff() {
    const s = this.ctx.settings;
    return !s.get('reminders.calendarButton') || !!s.get('reminders.inAppOnly');
  }

  /** @param {string|null} id */
  editDevice(id) {
    const { ctx } = this;
    const d = id ? ctx.devCtl.device(id) : null;
    formDialog(t(id ? 'devices.edit' : 'devices.new'), deviceFields(), d || { os: 'android', status: 'planned', role: 'daily', ram: {}, specs: {}, simCapacity: { physical: 1, esim: 0 }, backupReminders: { charge: { on: true, intervalDays: 30 }, updates: { on: true, intervalDays: 30 } } },
      (patch) => { ctx.devCtl.saveDevice(id, patch); }, { wide: true });
  }

  addFromCatalog() {
    const { ctx } = this;
    const sel = select(ctx.catalog.list().map((c) => ({ value: c.catalogId, label: c.label })), ctx.catalog.list()[0]?.catalogId || '', () => {});
    const m = openModal(t('devices.addFromCatalog'), [h('p', { class: 'small muted' }, t('devices.catalogHint')), sel], [
      btn('common.cancel', () => m.close(), { kind: 'ghost' }),
      btn('common.add', () => {
        const entry = ctx.catalog.list().find((c) => c.catalogId === sel.value);
        if (!entry) return;
        const dev = ctx.devCtl.saveDevice(null, { name: entry.label, status: 'planned' });
        ctx.devCtl.applyCatalog(dev.id, entry.catalogId);
        m.close();
        toast(t('devices.added', { name: entry.label }));
      })]);
  }

  /** @param {string} id */
  async deleteDevice(id) {
    const d = this.ctx.devCtl.device(id);
    if (d && await confirmDialog(t('devices.deleteTitle'), t('devices.deleteText', { name: d.name }), { okKey: 'common.delete', danger: true })) this.ctx.devCtl.deleteDevice(id);
  }

  /**
   * Unterliste bearbeiten (Speicher / SIM / Konto).
   * @param {string} deviceId
   * @param {import('../controllers/DeviceController.js').SubList} list
   * @param {string|null} itemId
   */
  editSub(deviceId, list, itemId) {
    const { ctx } = this;
    const d = ctx.devCtl.device(deviceId);
    if (!d) return;
    const item = itemId ? /** @type {any[]} */ (d[list]).find((x) => x.id === itemId) : null;
    const specs = list === 'extraStorages' ? storageFields() : list === 'simSlots' ? simFields() : recoveryFields(d.simSlots.map((s) => ({ value: s.id, label: s.label || 'SIM' })));
    const defaults = list === 'extraStorages' ? { type: 'usbStick', connected: true } : list === 'simSlots' ? { kind: 'physical', occupied: true, status: 'active', plan: 'prepaid', services: { voice: true, sms: true }, keepAlive: { on: false, intervalDays: 90 } } : {};
    formDialog(t(`devices.dialog.${list}`, { device: d.name }), specs, item || defaults, (patch) => { ctx.devCtl.saveSub(deviceId, list, itemId, patch); });
  }

  /** @param {string} deviceId @param {import('../controllers/DeviceController.js').SubList} list @param {string} itemId */
  async deleteSub(deviceId, list, itemId) {
    if (await confirmDialog(t('common.deleteQ'), t('devices.deleteSubText'), { okKey: 'common.delete', danger: true })) this.ctx.devCtl.deleteSub(deviceId, list, itemId);
  }
}
