// @ts-check
/**
 * AppsView.js – Reiter „Apps“: Geräte-Auswahl, Kennzahlen, Filter, Kategorien als aufklappbare Liste.
 *
 * - Geräte-Auswahl oben: „Globale Liste (alle Apps)“ oder ein Gerät
 * - Kategorien untereinander, alphabetisch (oder manuell), „Sonstige Apps“ immer unten
 * - Status, Login und Installiert per Antippen umschaltbar
 * - Warnung, wenn eine App eine höhere Systemversion braucht, als das Gerät (maximal) hat
 *
 * Abhängigkeiten: AppController, DeviceController, SubscriptionController, ui/Modal/forms.
 * Verwendet von: Shell (Reiter „apps“).
 */
import { h, clear } from './components/dom.js';
import { t, btn, info, select, pill, tile, enumOptions, pageHead } from './components/ui.js';
import { formDialog, confirmDialog, promptDialog } from './components/Modal.js';
import { appFields, deviceAppFields, subFields } from './forms.js';
import { ENUMS } from '../models/enums.js';

/** Farbklasse je Status / Performance / Installiert. */
const STATUS_CLS = { need: 'ok', maybe: 'warn', notNeeded: 'muted', noLongerUsed: 'bad' };
const PERF_CLS = { untested: 'muted', smooth: 'ok', noLag: 'ok', laggy: 'warn', unusable: 'bad', crashes: 'bad' };
const INST_CLS = { yes: 'ok', no: 'muted', uninstalled: 'bad' };
const PRIV_CLS = { none: 'muted', harmless: 'ok', tracking: 'warn', critical: 'bad' };

export class AppsView {
  /** @param {import('../main.js').Ctx} ctx */
  constructor(ctx) {
    this.ctx = ctx;
    /** @type {import('../controllers/AppController.js').AppFilter} */
    this.filter = { q: '', status: '', installed: '', cost: '', platform: '', performance: '' };
    /** @type {string} */ this.deviceId = ctx.settings.get('defaultDeviceId') || '';
    /** @type {Set<string>} zugeklappte Kategorien */ this.collapsed = new Set();
    /** @type {HTMLElement|null} */ this.listEl = null;
    /** @type {HTMLElement|null} */ this.tilesEl = null;
  }

  /** @param {HTMLElement} root */
  render(root) {
    const { ctx } = this;
    if (this.deviceId && !ctx.dc.data.devices.some((d) => d.id === this.deviceId)) this.deviceId = '';
    const devOpts = [{ value: '', label: t('apps.globalList') }, ...ctx.devCtl.sorted().map((d) => ({ value: d.id, label: `${d.name} (${ctx.i18n.e('deviceStatus', d.status)})` }))];
    const fsel = (/** @type {keyof import('../controllers/AppController.js').AppFilter} */ key, /** @type {string} */ group, /** @type {readonly string[]} */ values, /** @type {string} */ allKey) =>
      select([{ value: '', label: t(allKey) }, ...enumOptions(group, values)], this.filter[key], (v) => { this.filter[key] = v; this.renderList(); }, { ariaKey: allKey });
    const search = /** @type {HTMLInputElement} */ (h('input', { type: 'search', class: 'search', value: this.filter.q, placeholder: t('apps.search'), 'aria-label': t('apps.search') }));
    search.addEventListener('input', () => { this.filter.q = search.value; this.renderList(); });

    this.tilesEl = h('div', { class: 'tiles' });
    this.listEl = h('div', { class: 'cats' });
    root.append(
      ...pageHead('tab.apps', 'apps.sub'),
      h('div', { class: 'toolbar' },
        h('label', { class: 'devsel' }, h('span', null, t('apps.device'), info('info.apps.device')),
          select(devOpts, this.deviceId, (v) => { this.deviceId = v; this.renderAll(); }, { ariaKey: 'apps.device' })),
        h('div', { class: 'spacer' }),
        btn('apps.addApp', () => this.editApp(null), { icon: '+' }),
        btn('apps.addCategory', () => this.addCategory(), { kind: 'ghost', icon: '+' }),
        select([{ value: 'alpha', label: t('apps.sortAlpha') }, { value: 'manual', label: t('apps.sortManual') }], ctx.settings.get('categorySort'), (v) => {
          if (v === 'manual') ctx.appCtl.freezeAlphaOrder();
          ctx.settings.set('categorySort', v); this.renderList();
        }, { ariaKey: 'apps.sortLabel' }),
        info('info.apps.sort')),
      this.tilesEl,
      h('div', { class: 'filters' }, search,
        fsel('status', 'appStatus', ENUMS.appStatus, 'filter.allStatus'),
        fsel('installed', 'installed', ENUMS.installed, 'filter.allInstalled'),
        fsel('cost', 'costType', ENUMS.costType, 'filter.allCost'),
        fsel('platform', 'platform', ['android', 'ios'], 'filter.allPlatforms'),
        fsel('performance', 'performance', ENUMS.performance, 'filter.allPerformance'),
        btn('apps.expandAll', () => { this.collapsed.clear(); this.renderList(); }, { kind: 'ghost', small: true }),
        btn('apps.collapseAll', () => { ctx.dc.data.categories.forEach((c) => this.collapsed.add(c.id)); this.renderList(); }, { kind: 'ghost', small: true })),
      this.listEl);
    this.renderAll();
  }

  renderAll() {
    this.renderTiles();
    this.renderList();
  }

  renderTiles() {
    const { ctx } = this;
    if (!this.tilesEl) return;
    const s = ctx.appCtl.stats(this.deviceId);
    clear(this.tilesEl);
    this.tilesEl.append(
      tile('tile.need', String(s.need), this.deviceId ? t('tile.needDevice') : t('tile.needGlobal'), 'info.tile.need'),
      tile('tile.installed', `${s.installed} / ${s.installBase}`, this.deviceId ? '' : t('tile.installedGlobal'), 'info.tile.installed'),
      tile('tile.subs', ctx.fmt.money(s.monthly), s.missingAmounts ? t('tile.subsMissing', { n: s.missingAmounts }) : t('tile.perMonth'), 'info.tile.subs'),
      tile('tile.categories', String(s.categories), '', 'info.tile.categories'));
  }

  renderList() {
    const { ctx } = this;
    const el = this.listEl;
    if (!el) return;
    clear(el);
    const lang = ctx.i18n.lang;
    const manual = ctx.settings.get('categorySort') === 'manual';
    const filtering = Object.values(this.filter).some(Boolean);
    let shown = 0;
    for (const cat of ctx.appCtl.categoriesSorted()) {
      const apps = ctx.appCtl.filtered(cat.id, this.filter, this.deviceId);
      if (filtering && !apps.length) continue;
      shown += apps.length;
      const open = !this.collapsed.has(cat.id) || (filtering && apps.length > 0);
      const det = /** @type {HTMLDetailsElement} */ (h('details', { class: 'cat', open }));
      det.addEventListener('toggle', () => { if (det.open) this.collapsed.delete(cat.id); else this.collapsed.add(cat.id); });
      const stop = (/** @type {Event} */ e) => { e.preventDefault(); e.stopPropagation(); };
      det.append(
        h('summary', null,
          h('span', { class: 'cat-name' }, cat.displayName(lang)), h('span', { class: 'cnt' }, String(apps.length)),
          h('span', { class: 'spacer' }),
          manual && !cat.isOther ? [
            h('button', { type: 'button', class: 'mini', title: t('apps.catUp'), 'aria-label': t('apps.catUp'), on: { click: (/** @type {Event} */ e) => { stop(e); ctx.appCtl.moveCategory(cat.id, -1); } } }, '▲'),
            h('button', { type: 'button', class: 'mini', title: t('apps.catDown'), 'aria-label': t('apps.catDown'), on: { click: (/** @type {Event} */ e) => { stop(e); ctx.appCtl.moveCategory(cat.id, 1); } } }, '▼')] : null,
          h('button', { type: 'button', class: 'mini', title: t('apps.addAppHere'), 'aria-label': t('apps.addAppHere'), on: { click: (/** @type {Event} */ e) => { stop(e); this.editApp(null, cat.id); } } }, '+'),
          h('button', { type: 'button', class: 'mini', title: t('apps.renameCat'), 'aria-label': t('apps.renameCat'), on: { click: (/** @type {Event} */ e) => { stop(e); this.renameCategory(cat.id); } } }, '✎'),
          !cat.isOther ? h('button', { type: 'button', class: 'mini danger', title: t('apps.deleteCat'), 'aria-label': t('apps.deleteCat'), on: { click: (/** @type {Event} */ e) => { stop(e); this.deleteCategory(cat.id); } } }, '🗑') : null),
        apps.length ? h('div', { class: 'app-list' }, apps.map((a) => this.appRow(a))) : h('p', { class: 'muted small empty' }, t('apps.emptyCat')));
      el.appendChild(det);
    }
    if (filtering && !shown) el.appendChild(h('p', { class: 'muted' }, t('apps.noMatch')));
  }

  /**
   * Eine App-Zeile.
   * @param {import('../models/App.js').App} a
   * @returns {HTMLElement}
   */
  appRow(a) {
    const { ctx } = this;
    const dev = this.deviceId;
    const compact = ctx.settings.get('viewMode') === 'compact';
    const status = ctx.appCtl.effectiveStatus(a, dev);
    const sub = a.costType === 'subscription' ? ctx.dc.data.subscriptions.find((s) => s.id === a.subscriptionId) : null;
    const costText = a.costType === 'subscription'
      ? `${ctx.i18n.e('costType', a.costType)}: ${sub && sub.amount !== null ? ctx.fmt.money(sub.amount, sub.currency) + (sub.interval === 'year' ? t('common.perYearShort') : t('common.perMonthShort')) : t('common.amountMissing')}`
      : ctx.i18n.e('costType', a.costType);
    const pills = [
      pill(ctx.i18n.e('appStatus', status), /** @type {any} */ (STATUS_CLS)[status], { onClick: () => ctx.appCtl.cycleStatus(a.id, dev), titleKey: 'apps.tapToChange' }),
      pill(ctx.i18n.e('platform', a.platform), 'vi'),
      pill(costText, a.costType === 'subscription' ? (sub?.amount === null ? 'warn' : 'gold') : 'muted', sub ? { onClick: () => this.editSub(sub.id), titleKey: 'apps.editSub' } : {}),
      pill(t(a.hasLogin ? 'apps.loginYes' : 'apps.loginNo'), a.hasLogin ? 'ok' : 'muted', { onClick: () => ctx.appCtl.toggleLogin(a.id), titleKey: 'info.app.hasLogin' }),
      ctx.settings.get('showPrivacy') && a.privacyLevel !== 'none' ? pill(`${t('apps.privacy')}: ${ctx.i18n.e('privacyLevel', a.privacyLevel)}`, /** @type {any} */ (PRIV_CLS)[a.privacyLevel]) : null,
    ];
    /** @type {import('./components/dom.js').Child[]} */
    const lines = [];
    if (dev) {
      const da = ctx.appCtl.deviceApp(dev, a.id);
      pills.push(
        pill(`${ctx.i18n.e('installed', da.installed)}`, /** @type {any} */ (INST_CLS)[da.installed], { onClick: () => ctx.appCtl.cycleInstalled(dev, a.id), titleKey: 'apps.tapToChange' }),
        select(enumOptions('performance', ENUMS.performance), da.performance, (v) => ctx.appCtl.saveDeviceApp(dev, a.id, { performance: v }), { cls: `perf ${/** @type {any} */ (PERF_CLS)[da.performance]}`, ariaKey: 'field.da.performance' }),
        !da.wanted ? pill(t('apps.notWanted'), 'muted') : null,
        da.sizeMb !== null ? pill(ctx.fmt.sizeMb(da.sizeMb), 'muted') : null);
      if (!compact && da.perfNote) lines.push(h('div', { class: 'note perf-note' }, '⏱ ', da.perfNote));
      const c = ctx.appCtl.compat(a, dev);
      if (c && c.level !== 'ok') lines.push(this.compatLine(c));
    } else {
      const chips = ctx.appCtl.devicesOf(a.id).map((da) => {
        const d = ctx.dc.data.devices.find((x) => x.id === da.deviceId);
        if (!d) return null;
        return h('span', { class: `devchip ${/** @type {any} */ (PERF_CLS)[da.performance]}`, title: da.perfNote || '' },
          h('b', null, d.name), ` · ${ctx.i18n.e('installed', da.installed)}`, da.performance !== 'untested' ? ` · ${ctx.i18n.e('performance', da.performance)}` : '');
      }).filter(Boolean);
      // Warnungen für alle Geräte im Einsatz/geplant
      ctx.dc.data.devices.filter((d) => d.status !== 'old' || ctx.appCtl.devicesOf(a.id).some((x) => x.deviceId === d.id)).forEach((d) => {
        const c = ctx.appCtl.compat(a, d.id);
        if (c && c.level === 'blocked') lines.push(this.compatLine(c, d.name));
      });
      if (chips.length) lines.unshift(h('div', { class: 'devchips' }, chips));
    }
    if (!compact && a.note) lines.push(h('div', { class: 'note' }, a.note));
    if (!compact && ctx.settings.get('showPrivacy') && a.privacyNote) lines.push(h('div', { class: 'note priv' }, `🔒 ${a.privacyNote}`));
    return h('div', { class: `app ${compact ? 'compact' : ''}` },
      h('div', { class: 'app-main' }, h('div', { class: 'app-name' }, a.name), h('div', { class: 'pills' }, pills), ...lines),
      h('div', { class: 'app-actions' },
        dev ? btn('apps.deviceDetails', () => this.editDeviceApp(a.id), { kind: 'ghost', small: true, titleKey: 'apps.deviceDetailsTitle' }) : null,
        btn('common.edit', () => this.editApp(a.id), { kind: 'ghost', small: true }),
        btn('common.delete', () => this.deleteApp(a.id), { kind: 'danger', small: true })));
  }

  /**
   * Warnzeile „Läuft auf diesem Gerät nicht …“.
   * @param {import('../services/CompatibilityService.js').CompatResult} c
   * @param {string} [deviceName]
   * @returns {HTMLElement}
   */
  compatLine(c, deviceName) {
    const key = c.level === 'blocked' ? 'compat.blocked' : c.level === 'update' ? 'compat.update' : 'compat.platform';
    return h('div', { class: `compat ${c.level}`, role: 'alert' }, '⚠ ', deviceName ? `${deviceName}: ` : '', t(key, { os: c.os, need: c.need, have: c.have || '?', max: c.max || '?' }));
  }

  /** @param {string|null} id @param {string} [categoryId] */
  editApp(id, categoryId) {
    const { ctx } = this;
    const lang = ctx.i18n.lang;
    const cats = ctx.appCtl.categoriesSorted().map((c) => ({ value: c.id, label: c.displayName(lang) }));
    const app = id ? ctx.appCtl.app(id) : null;
    const values = app || { categoryId: categoryId || cats[0]?.value, platform: 'both', status: 'need', costType: 'free', privacyLevel: 'none', minOs: {} };
    formDialog(t(id ? 'apps.editApp' : 'apps.newApp'), appFields(cats), values, (patch) => { ctx.appCtl.saveApp(id, patch); });
  }

  /** @param {string} appId */
  editDeviceApp(appId) {
    const { ctx } = this;
    const da = ctx.appCtl.deviceApp(this.deviceId, appId);
    const dev = ctx.dc.data.devices.find((d) => d.id === this.deviceId);
    formDialog(t('apps.deviceDetailsDialog', { app: ctx.appCtl.app(appId)?.name || '', device: dev?.name || '' }), deviceAppFields(), da, (patch) => { ctx.appCtl.saveDeviceApp(this.deviceId, appId, patch); });
  }

  /** @param {string} subId */
  editSub(subId) {
    const { ctx } = this;
    const sub = ctx.subCtl.sub(subId);
    if (!sub) return;
    const apps = ctx.i18n.sortBy(ctx.dc.data.apps, (a) => a.name).map((a) => ({ value: a.id, label: a.name }));
    formDialog(t('subs.edit'), subFields(apps), sub, (patch) => { ctx.subCtl.saveSub(subId, patch); });
  }

  /** @param {string} id */
  async deleteApp(id) {
    const { ctx } = this;
    const a = ctx.appCtl.app(id);
    if (!a) return;
    if (await confirmDialog(t('apps.deleteTitle'), t('apps.deleteText', { name: a.name }), { okKey: 'common.delete', danger: true })) ctx.appCtl.deleteApp(id);
  }

  async addCategory() {
    const r = await promptDialog(t('apps.addCategory'), [{ key: 'de', label: 'apps.catNameDe' }, { key: 'en', label: 'apps.catNameEn' }]);
    if (r && (r.de || r.en)) this.ctx.appCtl.addCategory(r.de || r.en, r.en || r.de);
  }

  /** @param {string} id */
  async renameCategory(id) {
    const c = this.ctx.dc.data.categories.find((x) => x.id === id);
    if (!c) return;
    const r = await promptDialog(t('apps.renameCat'), [{ key: 'de', label: 'apps.catNameDe', value: c.nameDe }, { key: 'en', label: 'apps.catNameEn', value: c.nameEn }]);
    if (r && (r.de || r.en)) this.ctx.appCtl.renameCategory(id, r.de || r.en, r.en || r.de);
  }

  /** @param {string} id */
  async deleteCategory(id) {
    const { ctx } = this;
    const c = ctx.dc.data.categories.find((x) => x.id === id);
    if (!c) return;
    const n = ctx.dc.data.apps.filter((a) => a.categoryId === id).length;
    if (await confirmDialog(t('apps.deleteCatTitle'), t('apps.deleteCatText', { name: c.displayName(ctx.i18n.lang), n, other: ctx.appCtl.otherCategory().displayName(ctx.i18n.lang) }), { okKey: 'common.delete', danger: true })) ctx.appCtl.deleteCategory(id);
  }
}
