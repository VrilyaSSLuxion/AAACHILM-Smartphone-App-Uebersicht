// @ts-check
/**
 * PlannedView.js – Reiter „Für später geplant“ (wie in Vault/Tracker).
 *
 * Start-Einträge aus der Übergabe + eigene Einträge; abhaken, hinzufügen, löschen (mit Rückfrage).
 *
 * Abhängigkeiten: DataController, PlannedItem, ui/Modal.
 * Verwendet von: Shell (Reiter „planned“).
 */
import { h } from './components/dom.js';
import { t, btn, pageHead, pill } from './components/ui.js';
import { confirmDialog, promptDialog } from './components/Modal.js';
import { PlannedItem } from '../models/PlannedItem.js';

export class PlannedView {
  /** @param {import('../main.js').Ctx} ctx */
  constructor(ctx) {
    this.ctx = ctx;
  }

  /** @param {HTMLElement} root */
  render(root) {
    const { ctx } = this;
    const lang = ctx.i18n.lang;
    const items = [...ctx.dc.data.planned].sort((a, b) => Number(a.done) - Number(b.done));
    root.append(...pageHead('tab.planned', 'planned.sub'),
      h('div', { class: 'toolbar' }, btn('planned.add', () => this.add(), { icon: '+' })),
      h('div', { class: 'card' }, items.length ? items.map((p) => {
        const cb = /** @type {HTMLInputElement} */ (h('input', { type: 'checkbox', checked: p.done, 'aria-label': t('planned.done') }));
        cb.addEventListener('change', () => { p.done = cb.checked; p.touch(); ctx.dc.changed(); });
        return h('div', { class: 'plan' + (p.done ? ' done' : '') },
          h('label', { class: 'plan-l' }, cb, h('span', null, p.displayText(lang))),
          p.source === 'user' ? pill(t('planned.own'), 'vi') : null,
          h('button', { type: 'button', class: 'mini', title: t('common.edit'), 'aria-label': t('common.edit'), on: { click: () => this.edit(p) } }, '✎'),
          h('button', { type: 'button', class: 'mini danger', title: t('common.delete'), 'aria-label': t('common.delete'), on: { click: () => this.remove(p.id) } }, '🗑'));
      }) : h('p', { class: 'muted' }, t('planned.none'))));
  }

  async add() {
    const r = await promptDialog(t('planned.add'), [{ key: 'text', label: 'planned.text' }]);
    if (r?.text) { this.ctx.dc.data.planned.push(new PlannedItem({ textDe: r.text, source: 'user' })); this.ctx.dc.changed(); }
  }

  /** @param {PlannedItem} p */
  async edit(p) {
    const r = p.source === 'start'
      ? await promptDialog(t('common.edit'), [{ key: 'de', label: 'apps.catNameDe', value: p.textDe }, { key: 'en', label: 'apps.catNameEn', value: p.textEn }])
      : await promptDialog(t('common.edit'), [{ key: 'de', label: 'planned.text', value: p.textDe }]);
    if (!r) return;
    p.textDe = r.de || p.textDe;
    if (p.source === 'start') p.textEn = r.en || p.textEn;
    p.touch();
    this.ctx.dc.changed();
  }

  /** @param {string} id */
  async remove(id) {
    if (await confirmDialog(t('common.deleteQ'), t('planned.deleteText'), { okKey: 'common.delete', danger: true })) {
      this.ctx.dc.data.planned = this.ctx.dc.data.planned.filter((p) => p.id !== id);
      this.ctx.dc.changed();
    }
  }
}
