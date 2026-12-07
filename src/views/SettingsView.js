// @ts-check
/**
 * SettingsView.js – Reiter „Einstellungen“ im Aufbau des Argos Trackers:
 * Karten mit Überschrift, Zeilen „Beschriftung + ⓘ | Bedienelement“, Schalter.
 *
 * Karten: Aussehen · Allgemein · Erinnerungen · Speichern & Sicherung · Tabellen-Export · GitHub · Zurücksetzen.
 * Jede Einstellung hat ein ⓘ. Alle Funktionen einzeln an/aus.
 *
 * Abhängigkeiten: SettingsService, SettingsController, ui/Modal/Toast.
 * Verwendet von: Shell (Reiter „settings“).
 */
import { h } from './components/dom.js';
import { t, btn, info, toggle, select, setRow, card, pageHead, pill } from './components/ui.js';
import { openModal, confirmDialog } from './components/Modal.js';
import { toast } from './components/Toast.js';
import { TABLES, TableExportService } from '../services/TableExportService.js';
import { DATA_LISTS } from '../models/AppData.js';

/** Farbmuster je Farbwelt (nur Anzeige). */
const THEME_SWATCHES = {
  schwarz_violett: ['#0a090c', '#84329B', '#d4a017', '#30d158'],
  gold_violett: ['#09090c', '#e3b23c', '#9b4dff', '#30d158'],
  gold_grau: ['#1f1f23', '#e0a526', '#a1a1aa', '#30d158'],
  klassisch: ['#f5f6f8', '#2457d6', '#ffffff', '#1a9a52'],
};

export class SettingsView {
  /** @param {import('../main.js').Ctx} ctx */
  constructor(ctx) {
    this.ctx = ctx;
  }

  /** @param {HTMLElement} root */
  render(root) {
    root.append(...pageHead('tab.settings', 'settings.sub'),
      this.lookCard(), this.generalCard(), this.reminderCard(), this.saveCard(), this.tableCard(), this.githubCard(), this.resetCard());
  }

  /** Schalter-Zeile für einen Einstellungs-Pfad. @param {string} path @param {string} labelKey @param {string} infoKey @param {{disabled?: boolean}} [o] */
  sw(path, labelKey, infoKey, o = {}) {
    const S = this.ctx.settings;
    return setRow(labelKey, infoKey, toggle(!!S.get(path), (v) => S.set(path, v), { disabled: o.disabled, labelKey }));
  }

  lookCard() {
    const S = this.ctx.settings;
    const themes = h('div', { class: 'theme-pick' }, Object.entries(THEME_SWATCHES).map(([id, sw]) =>
      h('button', { type: 'button', class: S.get('theme') === id ? 'on' : '', on: { click: () => S.set('theme', id) } },
        h('div', { class: 'sw' }, sw.map((c) => h('i', { style: { background: c } }))), h('b', null, t(`theme.${id}`)), h('br'), h('span', { class: 'small muted' }, t(`theme.${id}.sub`)))));
    return card('settings.look', 'info.set.theme', [themes,
      this.sw('bgLogo', 'set.bgLogo', 'info.set.bgLogo'),
      setRow('set.infoMode', 'info.set.infoMode', select([{ value: 'all', label: t('set.infoMode.all') }, { value: 'off', label: t('set.infoMode.off') }], S.get('infoMode'), (v) => S.set('infoMode', v))),
      setRow('set.viewMode', 'info.set.viewMode', select([{ value: 'detailed', label: t('set.viewMode.detailed') }, { value: 'compact', label: t('set.viewMode.compact') }], S.get('viewMode'), (v) => S.set('viewMode', v))),
      this.sw('showPrivacy', 'set.showPrivacy', 'info.set.showPrivacy')]);
  }

  generalCard() {
    const { ctx } = this;
    const S = ctx.settings;
    const devOpts = [{ value: '', label: t('apps.globalList') }, ...ctx.devCtl.sorted().map((d) => ({ value: d.id, label: d.name }))];
    const nameInp = /** @type {HTMLInputElement} */ (h('input', { type: 'text', value: S.local.deviceName, placeholder: t('ph.thisDevice') }));
    nameInp.addEventListener('change', () => { S.setLocal('deviceName', nameInp.value.trim()); toast(t('common.saved'), 'ok'); });
    return card('settings.general', 'info.set.general', [
      setRow('set.lang', 'info.set.lang', select(ctx.i18n.languages().map((l) => ({ value: l, label: t(`lang.${l}`) })), ctx.i18n.lang, (v) => { S.set('lang', v); ctx.i18n.setLang(v); })),
      setRow('set.defaultDevice', 'info.set.defaultDevice', select(devOpts, S.get('defaultDeviceId'), (v) => S.set('defaultDeviceId', v))),
      setRow('set.categorySort', 'info.apps.sort', select([{ value: 'alpha', label: t('apps.sortAlpha') }, { value: 'manual', label: t('apps.sortManual') }], S.get('categorySort'), (v) => { if (v === 'manual') ctx.appCtl.freezeAlphaOrder(); S.set('categorySort', v); })),
      setRow('set.thisDevice', 'info.set.thisDevice', nameInp)]);
  }

  reminderCard() {
    const S = this.ctx.settings;
    const lead = /** @type {HTMLInputElement} */ (h('input', { type: 'number', min: '0', max: '60', value: String(S.get('leadDays')), class: 'num' }));
    lead.addEventListener('change', () => S.set('leadDays', Math.max(0, Number(lead.value) || 0)));
    return card('settings.reminders', 'info.set.reminders', [
      this.sw('reminders.openHint', 'set.rem.openHint', 'info.set.rem.openHint'),
      setRow('set.leadDays', 'info.set.leadDays', lead, h('span', { class: 'muted' }, t('common.days')),
        [1, 3, 7].map((n) => btn(String(n), () => { S.set('leadDays', n); this.ctx.rerender(); }, { kind: 'ghost', small: true, raw: true }))),
      this.sw('reminders.inAppPlan', 'set.rem.inAppPlan', 'info.set.rem.inAppPlan'),
      this.sw('reminders.calendarButton', 'set.rem.calendarButton', 'info.set.rem.calendarButton'),
      this.sw('reminders.inAppOnly', 'set.rem.inAppOnly', 'info.set.rem.inAppOnly'),
      this.sw('reminders.simKeepAlive', 'set.rem.simKeepAlive', 'info.set.rem.simKeepAlive'),
      this.sw('reminders.backupDevice', 'set.rem.backupDevice', 'info.set.rem.backupDevice'),
      h('div', { class: 'set planned' }, h('div', { class: 'lbl' }, t('set.rem.apk'), info('info.set.rem.apk')), h('div', { class: 'ctl' }, pill(t('common.planned'), 'muted')))]);
  }

  saveCard() {
    const { ctx } = this;
    const S = ctx.settings;
    const m = ctx.dc.data.meta;
    const tg = (/** @type {string} */ k, /** @type {boolean} */ planned = false) =>
      setRow(`set.target.${k}`, `info.set.target.${k}`, toggle(!!S.get(`targets.${k}`), (v) => S.set(`targets.${k}`, v), { disabled: planned, labelKey: `set.target.${k}` }), planned ? pill(t('common.planned'), 'muted') : null);
    return card('settings.save', 'info.set.save', [
      h('div', { class: 'okbox small' },
        h('div', null, t('set.backend'), ': ', h('b', null, t(`backend.${ctx.storage.backend}`))),
        h('div', null, t('set.lastSaved'), ': ', h('b', { id: 'lastSavedLbl' }, ctx.fmt.dateTime(m.savedAt))),
        h('div', null, t('set.lastExported'), ': ', h('b', null, ctx.fmt.dateTime(m.exportedAt)))),
      tg('local'), tg('github'), tg('gdrive', true), tg('webde', true),
      setRow('set.autoExport', 'info.set.autoExport', select(['off', 'daily', 'weekly'].map((v) => ({ value: v, label: t(`set.autoExport.${v}`) })), S.get('autoExport'), (v) => S.set('autoExport', v))),
      this.sw('exportPhones', 'set.exportPhones', 'info.set.exportPhones'),
      h('div', { class: 'flex btnrow' },
        btn('set.exportNow', async () => {
          const r = await ctx.setCtl.exportAll({ forceLocal: true });
          toast(r.github === true ? t('set.exportedGithub') : typeof r.github === 'string' ? t(r.github) : t('set.exported'), typeof r.github === 'string' ? 'err' : 'ok');
          ctx.rerender();
        }, { icon: '⬇' }),
        btn('set.importNow', async () => {
          try { const p = await ctx.setCtl.pickImport(); if (p) this.importDialog(p); } catch (e) { toast(t(/** @type {Error} */ (e).message), 'err'); }
        }, { kind: 'ghost', icon: '⬆' }))]);
  }

  tableCard() {
    const { ctx } = this;
    const S = ctx.settings;
    const hasSheet = TableExportService.hasSheetJs();
    return card('settings.tables', 'info.set.tables', [
      setRow('set.csvSep', 'info.set.csvSep', select([{ value: ';', label: t('set.csvSep.semicolon') }, { value: ',', label: t('set.csvSep.comma') }], S.get('csvSeparator'), (v) => S.set('csvSeparator', v))),
      setRow('set.xlsxEngine', 'info.set.xlsxEngine', select([{ value: 'own', label: t('set.xlsx.own') }, { value: 'sheetjs', label: t(hasSheet ? 'set.xlsx.sheetjs' : 'set.xlsx.sheetjsMissing'), disabled: !hasSheet }], hasSheet ? S.get('xlsxEngine') : 'own', (v) => S.set('xlsxEngine', v))),
      h('div', { class: 'flex btnrow' },
        TABLES.map((tb) => btn(t('set.csvOf', { table: t(`table.${tb}`) }), () => ctx.setCtl.exportCsv(tb), { kind: 'ghost', small: true, raw: true })),
        btn('set.xlsxAll', () => { const used = ctx.setCtl.exportXlsx(); toast(t('set.xlsxDone', { engine: t(`set.xlsx.${used}`) }), 'ok'); }, { small: true }))]);
  }

  githubCard() {
    const { ctx } = this;
    const S = ctx.settings;
    const g = S.get('github');
    const inp = (/** @type {string} */ k, /** @type {string} */ type = 'text') => {
      const el = /** @type {HTMLInputElement} */ (h('input', { type, value: k === 'token' ? S.local.githubToken : g[k] || '', autocomplete: 'off' }));
      el.addEventListener('change', () => { if (k === 'token') S.setLocal('githubToken', el.value.trim()); else S.set(`github.${k}`, el.value.trim()); });
      return el;
    };
    const status = h('div', { class: 'small', role: 'status' });
    const run = async (/** @type {() => Promise<void>} */ fn) => { status.textContent = t('common.working'); status.className = 'small'; try { await fn(); } catch (e) { status.textContent = t(/** @type {Error} */ (e).message || 'github.errOther'); status.className = 'err'; } };
    return card('settings.github', 'info.set.github', [
      h('div', { class: 'warnbox small' }, t('github.warnPrivate'), h('br'), t('github.warnToken')),
      setRow('github.owner', 'info.github.owner', inp('owner')), setRow('github.repo', 'info.github.repo', inp('repo')),
      setRow('github.path', 'info.github.path', inp('path')), setRow('github.branch', 'info.github.branch', inp('branch')),
      setRow('github.token', 'info.github.token', inp('token', 'password')),
      h('div', { class: 'flex btnrow' },
        btn('github.check', () => run(async () => { const r = await ctx.setCtl.githubCheck(); status.textContent = t(r.private ? 'github.okPrivate' : 'github.errPublic'); status.className = r.private ? 'okmsg' : 'err'; }), { kind: 'ghost', small: true }),
        btn('github.upload', () => run(async () => {
          const ex = ctx.setCtl.buildExport();
          await ctx.setCtl.gh.upload(ctx.setCtl.ghConfig(), ex.text, `AAACHILM: ${ex.filename}`);
          ctx.dc.data.meta.exportedAt = ex.exportedAt; ctx.dc.persist();
          status.textContent = t('set.exportedGithub'); status.className = 'okmsg';
        }), { small: true }),
        btn('github.download', () => run(async () => { const p = await ctx.setCtl.githubPreview(); status.textContent = ''; this.importDialog(p); }), { kind: 'ghost', small: true })),
      status]);
  }

  resetCard() {
    const { ctx } = this;
    return card('settings.reset', 'info.set.reset', [
      h('p', { class: 'small muted' }, t('set.resetText')),
      btn('set.resetBtn', async () => {
        if (!await confirmDialog(t('set.resetQ1'), t('set.resetText1'), { okKey: 'set.resetContinue', danger: true })) return;
        if (!await confirmDialog(t('set.resetQ2'), t('set.resetText2'), { okKey: 'set.resetFinal', danger: true })) return;
        await ctx.setCtl.resetAll();
        ctx.i18n.setLang(ctx.settings.get('lang'));
        toast(t('set.resetDone'), 'ok');
      }, { kind: 'danger' })]);
  }

  /**
   * Vorschau-Dialog beim Import: Datei-Infos, Warnung „älter“, Unterschiede, ersetzen/zusammenführen.
   * @param {import('../services/ExportImportService.js').ImportPreview} p
   */
  importDialog(p) {
    const { ctx } = this;
    const rows = DATA_LISTS.map((l) => {
      const d = p.diff[l];
      return h('tr', null, h('td', null, t(`list.${l}`)), h('td', null, String(d.added)), h('td', null, String(d.changed)), h('td', null, String(d.onlyHere)), h('td', null, String(d.same)));
    });
    const m = openModal(t('import.title'), [
      h('div', { class: 'small' }, t('import.fileFrom', { device: p.exportedOn || '?', date: ctx.fmt.dateTime(p.exportedAt) })),
      h('div', { class: 'small' }, t('import.fileChanged', { date: ctx.fmt.dateTime(p.fileChangedAt) }), ' · ', t('import.currentChanged', { date: ctx.fmt.dateTime(ctx.dc.data.meta.dataChangedAt) })),
      p.olderThanCurrent ? h('div', { class: 'warnbox' }, '⚠ ', t('import.older')) : null,
      p.tooNew ? h('div', { class: 'warnbox' }, '⚠ ', t('import.tooNew')) : null,
      h('table', { class: 'vtbl' }, h('thead', null, h('tr', null, ['import.list', 'import.added', 'import.changed', 'import.onlyHere', 'import.same'].map((k) => h('th', null, t(k))))), h('tbody', null, rows)),
      h('p', { class: 'small muted' }, t('import.modes')),
    ], [
      btn('common.cancel', () => m.close(), { kind: 'ghost' }),
      btn('import.merge', () => { ctx.setCtl.applyImport(p, 'merge'); m.close(); toast(t('import.done'), 'ok'); }, { kind: 'violet' }),
      btn('import.replace', async () => {
        if (p.olderThanCurrent && !await confirmDialog(t('import.replace'), t('import.replaceOlderQ'), { okKey: 'import.replace', danger: true })) return;
        ctx.setCtl.applyImport(p, 'replace'); m.close(); toast(t('import.done'), 'ok');
      }, { kind: 'danger' }),
    ], { wide: true });
  }
}
