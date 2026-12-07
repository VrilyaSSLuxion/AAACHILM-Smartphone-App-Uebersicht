// @ts-check
/**
 * SimilarView.js – Reiter „Ähnliche Programme“ (wie in Vault/Tracker): Tabelle mit Recherche,
 * Filter nach Art, Suche und Sortieren per Klick auf die Spaltenüberschrift.
 *
 * Daten: data/similar.json (DE/EN je Feld).
 * Abhängigkeiten: ui.js.
 * Verwendet von: Shell (Reiter „similar“).
 */
import { h, clear } from './components/dom.js';
import { t, select, enumOptions, pageHead } from './components/ui.js';
import { ENUMS } from '../models/enums.js';

const ART_CLS = { oss: 'os', free: 'free', freemium: 'fm', paid: 'paid' };
const COLS = /** @type {const} */ (['name', 'art', 'platform', 'what', 'inMine', 'idea']);

export class SimilarView {
  /** @param {import('../main.js').Ctx} ctx */
  constructor(ctx) {
    this.ctx = ctx;
    this.art = '';
    this.q = '';
    /** @type {string} */ this.sortCol = 'name';
    this.sortDir = 1;
  }

  /** @param {HTMLElement} root */
  render(root) {
    const { ctx } = this;
    const S = ctx.embed.similar;
    const en = ctx.i18n.lang === 'en';
    const tbl = h('table', { class: 'stable' });
    const q = /** @type {HTMLInputElement} */ (h('input', { type: 'search', class: 'search', value: this.q, placeholder: t('apps.search'), 'aria-label': t('apps.search') }));
    q.addEventListener('input', () => { this.q = q.value; draw(); });
    const val = (/** @type {any} */ p, /** @type {string} */ c) => c === 'name' ? p.name : c === 'art' ? ctx.i18n.e('similarArt', p.art) : (en ? p[`${c}En`] : p[`${c}De`]) || '';
    const draw = () => {
      clear(tbl);
      const rows = S.programme.filter((/** @type {any} */ p) => (!this.art || p.art === this.art) && (!this.q || COLS.some((c) => val(p, c).toLowerCase().includes(this.q.toLowerCase()))));
      rows.sort((/** @type {any} */ a, /** @type {any} */ b) => val(a, this.sortCol).localeCompare(val(b, this.sortCol), ctx.i18n.lang) * this.sortDir);
      tbl.append(
        h('thead', null, h('tr', null, h('th', null, '#'), COLS.map((c) => h('th', { tabindex: '0', on: { click: () => { this.sortDir = this.sortCol === c ? -this.sortDir : 1; this.sortCol = c; draw(); } } },
          t(`similar.col.${c}`), this.sortCol === c ? h('span', { class: 'arr' }, this.sortDir > 0 ? '▲' : '▼') : null)))),
        h('tbody', null, rows.map((/** @type {any} */ p, /** @type {number} */ i) => h('tr', null, h('td', null, String(i + 1)),
          h('td', null, h('a', { href: p.url, target: '_blank', rel: 'noopener' }, p.name)),
          h('td', null, h('span', { class: `art ${/** @type {any} */ (ART_CLS)[p.art]}` }, val(p, 'art'))),
          ['platform', 'what', 'inMine', 'idea'].map((c) => h('td', null, val(p, c)))))));
    };
    root.append(...pageHead('tab.similar'), h('p', { class: 'sub' }, en ? S.standEn : S.standDe),
      h('div', { class: 'filters' }, select([{ value: '', label: t('similar.allArt') }, ...enumOptions('similarArt', ENUMS.similarArt)], this.art, (v) => { this.art = v; draw(); }), q),
      h('div', { class: 'scrollx' }, tbl));
    draw();
  }
}
