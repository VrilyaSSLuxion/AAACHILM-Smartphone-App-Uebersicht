// @ts-check
/**
 * ui.js – kleine, wiederverwendbare Oberflächen-Bausteine im Stil von Argos Tracker / ABEM Vault.
 *
 *   btn()        Knopf (immer mit sichtbarem Rand – siehe components.css)
 *   info()       ⓘ-Kreis mit Erklärung (Text beginnt mit dem Namen des Elements)
 *   toggle()     Schalter an/aus
 *   select()     Auswahlliste
 *   pill()       farbiges Kennzeichen (Status, Kosten …)
 *   tile()       Kennzahl-Kachel
 *   bar()        Füllstandsbalken mit mehreren Abschnitten
 *   setRow()     Einstellungszeile (Beschriftung + ⓘ + Bedienelement), wie im Argos Tracker
 *   card()       Karte mit Überschrift
 *
 * Abhängigkeiten: dom.js, I18nService (Texte werden als Schlüssel übergeben und hier übersetzt).
 * Verwendet von: allen Views.
 */
import { h } from './dom.js';

/** @type {import('../../services/I18nService.js').I18nService} */
let I18N;

/**
 * Einmalig beim Start setzen (main.js).
 * @param {import('../../services/I18nService.js').I18nService} i18n
 */
export function initUi(i18n) {
  I18N = i18n;
}

/** Kurzform für Übersetzung. @param {string} key @param {Record<string, any>} [p] @returns {string} */
export function t(key, p) {
  return I18N.t(key, p);
}

/**
 * Knopf.
 * @param {string} labelKey i18n-Schlüssel (oder fertiger Text, wenn raw=true)
 * @param {(ev: MouseEvent) => void} onClick
 * @param {{kind?: ''|'ghost'|'violet'|'danger', small?: boolean, titleKey?: string, raw?: boolean, disabled?: boolean, icon?: string}} [o]
 * @returns {HTMLElement}
 */
export function btn(labelKey, onClick, o = {}) {
  const cls = ['btn', o.kind || '', o.small ? 'sm' : ''].filter(Boolean).join(' ');
  return h('button', { type: 'button', class: cls, title: o.titleKey ? t(o.titleKey) : null, disabled: !!o.disabled, on: { click: onClick } },
    o.icon ? h('span', { class: 'ico', 'aria-hidden': 'true' }, o.icon) : null, o.raw ? labelKey : t(labelKey));
}

/**
 * ⓘ-Kreis. Der Erklärungstext erscheint beim Drüberfahren (PC) bzw. Antippen (Handy).
 * @param {string} key i18n-Schlüssel des Erklärungstextes
 * @param {Record<string, any>} [params]
 * @returns {HTMLElement}
 */
export function info(key, params) {
  return h('span', { class: 'i', tabindex: '0', role: 'button', 'aria-label': t(key, params), dataset: { tip: t(key, params) } }, 'i');
}

/**
 * Schalter.
 * @param {boolean} checked
 * @param {(v: boolean) => void} onChange
 * @param {{disabled?: boolean, labelKey?: string}} [o]
 * @returns {HTMLElement}
 */
export function toggle(checked, onChange, o = {}) {
  const inp = /** @type {HTMLInputElement} */ (h('input', { type: 'checkbox', checked, disabled: !!o.disabled, 'aria-label': o.labelKey ? t(o.labelKey) : null }));
  inp.addEventListener('change', () => onChange(inp.checked));
  return h('label', { class: 'switch' + (o.disabled ? ' disabled' : '') }, inp, h('span'));
}

/**
 * Auswahlliste.
 * @param {{value:string, label:string, disabled?:boolean}[]} options
 * @param {string} value
 * @param {(v: string) => void} onChange
 * @param {{cls?: string, ariaKey?: string}} [o]
 * @returns {HTMLSelectElement}
 */
export function select(options, value, onChange, o = {}) {
  const s = /** @type {HTMLSelectElement} */ (h('select', { class: o.cls || '', 'aria-label': o.ariaKey ? t(o.ariaKey) : null },
    options.map((op) => h('option', { value: op.value, selected: op.value === value, disabled: !!op.disabled }, op.label))));
  s.addEventListener('change', () => onChange(s.value));
  return s;
}

/**
 * Optionen einer Auswahlliste aus einer Enum-Gruppe.
 * @param {string} group
 * @param {readonly string[]} values
 * @returns {{value:string, label:string}[]}
 */
export function enumOptions(group, values) {
  return values.map((v) => ({ value: v, label: I18N.e(group, v) }));
}

/**
 * Kennzeichen mit Rahmen.
 * @param {string} text fertiger Text
 * @param {string} [cls] Farbklasse (ok, warn, bad, vi, gold, muted)
 * @param {{onClick?: () => void, titleKey?: string}} [o]
 * @returns {HTMLElement}
 */
export function pill(text, cls = '', o = {}) {
  return h(o.onClick ? 'button' : 'span', { type: o.onClick ? 'button' : null, class: `pill ${cls}${o.onClick ? ' click' : ''}`, title: o.titleKey ? t(o.titleKey) : null, on: o.onClick ? { click: o.onClick } : null }, text);
}

/**
 * Kennzahl-Kachel.
 * @param {string} labelKey
 * @param {string} value
 * @param {string} [sub] kleiner Zusatztext
 * @param {string} [infoKey]
 * @returns {HTMLElement}
 */
export function tile(labelKey, value, sub, infoKey) {
  return h('div', { class: 'tile' }, h('div', { class: 'tl' }, t(labelKey), infoKey ? info(infoKey) : null), h('div', { class: 'tv' }, value), sub ? h('div', { class: 'ts' }, sub) : null);
}

/**
 * Füllstandsbalken mit Abschnitten.
 * @param {{value:number, cls:string, label:string}[]} parts Werte in derselben Einheit wie total
 * @param {number} total
 * @returns {HTMLElement}
 */
export function bar(parts, total) {
  return h('div', { class: 'bar', role: 'img', 'aria-label': parts.map((p) => p.label).join(', ') },
    parts.map((p) => h('i', { class: p.cls, title: p.label, style: { width: `${Math.max(0, Math.min(100, (p.value / total) * 100))}%` } })));
}

/**
 * Einstellungszeile wie im Argos Tracker.
 * @param {string} labelKey
 * @param {string|null} infoKey
 * @param {...import('./dom.js').Child} controls
 * @returns {HTMLElement}
 */
export function setRow(labelKey, infoKey, ...controls) {
  return h('div', { class: 'set' }, h('div', { class: 'lbl' }, t(labelKey), infoKey ? info(infoKey) : null), h('div', { class: 'ctl' }, ...controls));
}

/**
 * Karte mit Überschrift (optional ⓘ und Knöpfe rechts).
 * @param {string|null} titleKey
 * @param {string|null} infoKey
 * @param {import('./dom.js').Child[]} body
 * @param {import('./dom.js').Child[]} [actions]
 * @returns {HTMLElement}
 */
export function card(titleKey, infoKey, body, actions = []) {
  return h('div', { class: 'card' },
    titleKey ? h('div', { class: 'card-head' }, h('h2', null, t(titleKey), infoKey ? info(infoKey) : null), h('div', { class: 'spacer' }), ...actions) : null,
    ...body);
}

/** Seitenüberschrift + Untertitel. @param {string} titleKey @param {string} [subKey] @param {Record<string, any>} [p] @returns {HTMLElement[]} */
export function pageHead(titleKey, subKey, p) {
  return [h('h1', { class: 'page' }, t(titleKey, p)), subKey ? h('p', { class: 'sub' }, t(subKey, p)) : null].filter(Boolean);
}
