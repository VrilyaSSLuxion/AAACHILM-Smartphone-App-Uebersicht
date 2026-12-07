// @ts-check
/**
 * InfoViews.js – die drei reinen Lese-Reiter: „Über“, „Name & Bedeutung“, „Logo“.
 *
 * Alle Texte aus den Sprachdateien (about.*, names.*, logo.*) bzw. data/names.json (DE/EN).
 * Logos werden eingebettet (kein Nachladen, funktioniert offline).
 *
 * Abhängigkeiten: ui.js, eingebettete Logos (ctx.embed.logos).
 * Verwendet von: Shell (Reiter „about“, „names“, „logo“).
 */
import { h } from './components/dom.js';
import { t, pageHead } from './components/ui.js';
import { APP_CONFIG, APP_FULL_NAME } from '../config.js';

/**
 * Absätze aus einem i18n-Text (Absätze getrennt durch „\n\n“, Listenpunkte mit „• “).
 * @param {string} text
 * @returns {HTMLElement[]}
 */
function paras(text) {
  return text.split(/\n\n+/).map((block) => {
    const lines = block.split('\n');
    if (lines.every((l) => l.startsWith('• '))) return h('ul', null, lines.map((l) => h('li', null, l.slice(2))));
    return h('p', null, block);
  });
}

/** Logo als <img> aus eingebettetem SVG. @param {string} svg @param {string} alt @param {string} [cls] @returns {HTMLElement} */
export function logoImg(svg, alt, cls = '') {
  return h('img', { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, alt, class: cls });
}

export class AboutView {
  /** @param {import('../main.js').Ctx} ctx */
  constructor(ctx) { this.ctx = ctx; }

  /** @param {HTMLElement} root */
  render(root) {
    const { ctx } = this;
    root.classList.add('about');
    root.append(
      h('div', { class: 'flex about-head' }, logoImg(ctx.embed.logos.app, t('logo.appAlt'), 'about-logo'),
        h('div', null, h('h1', { class: 'page' }, t('about.title')), h('p', { class: 'vi-text' }, APP_FULL_NAME), h('p', { class: 'small muted' }, t('about.version', { v: APP_CONFIG.appVersion, s: APP_CONFIG.schemaVersion })))),
      h('h2', null, t('about.h.story')), ...paras(t('about.story')),
      h('h2', null, t('about.h.what')), ...paras(t('about.what')),
      h('h2', null, t('about.h.privacy')), ...paras(t('about.privacy')),
      h('h2', null, t('about.h.tech')), ...paras(t('about.tech')));
  }
}

export class NamesView {
  /** @param {import('../main.js').Ctx} ctx */
  constructor(ctx) { this.ctx = ctx; }

  /** @param {HTMLElement} root */
  render(root) {
    const { ctx } = this;
    const N = ctx.embed.names;
    const en = ctx.i18n.lang === 'en';
    root.append(...pageHead('tab.names', 'names.sub', { full: APP_FULL_NAME }),
      h('div', { class: 'acr' }, N.words.map((/** @type {any} */ w) => h('span', null, h('b', null, w.word[0]), w.word.slice(1)))),
      h('div', { class: 'scrollx' }, h('table', { class: 'ptable' },
        h('thead', null, h('tr', null, ['names.col.word', 'names.col.origin', 'names.col.meaning', 'names.col.why'].map((k) => h('th', null, t(k))))),
        h('tbody', null, N.words.map((/** @type {any} */ w) => h('tr', null, h('td', null, w.word), h('td', null, en ? w.originEn : w.originDe), h('td', null, en ? w.meaningEn : w.meaningDe), h('td', null, en ? w.whyEn : w.whyDe)))))),
      h('p', { class: 'small' }, t('names.origins', { list: N.origins.join(' · ') })),
      h('p', { class: 'small muted' }, t('names.change')));
  }
}

export class LogoView {
  /** @param {import('../main.js').Ctx} ctx */
  constructor(ctx) { this.ctx = ctx; }

  /** @param {HTMLElement} root */
  render(root) {
    const { ctx } = this;
    root.classList.add('about');
    root.append(...pageHead('tab.logo', 'logo.sub'),
      h('div', { class: 'logo-grid' },
        h('figure', { class: 'card' }, logoImg(ctx.embed.logos.app, t('logo.appAlt'), 'big-logo'), h('figcaption', null, t('logo.appCaption'))),
        h('figure', { class: 'card' }, logoImg(ctx.embed.logos.bg, t('logo.bgAlt'), 'big-logo bg-preview'), h('figcaption', null, t('logo.bgCaption')))),
      h('h2', null, t('logo.h.layers')), ...paras(t('logo.layers')),
      h('h2', null, t('logo.h.colors')), ...paras(t('logo.colors')),
      h('h2', null, t('logo.h.ring')), ...paras(t('logo.ring')));
  }
}
