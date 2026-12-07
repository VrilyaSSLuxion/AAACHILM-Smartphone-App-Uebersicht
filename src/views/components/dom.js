// @ts-check
/**
 * dom.js – kleinster Baustein: HTML-Elemente bequem erzeugen.
 *
 * h('button', { class:'btn', on:{ click: fn }, title:'…' }, 'Text', kindElement)
 *   - attrs.class / attrs.style / attrs.dataset / attrs.on (Ereignisse) / sonstige Attribute
 *   - Kinder: Text, Elemente, Arrays; null/false/undefined werden übersprungen
 * Texte NIE fest eintragen, sondern immer über i18n.t(...) übergeben.
 *
 * Verwendet von: allen Views und Komponenten.
 */

/** @typedef {string|number|Node|null|undefined|false|Child[]} Child */

/**
 * @param {string} tag
 * @param {Record<string, any>|null} [attrs]
 * @param {...Child} children
 * @returns {HTMLElement}
 */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, /** @type {any} */ (fn));
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v; // nur für eingebettete, vertrauenswürdige SVGs
    else if (k in el && typeof v !== 'string') /** @type {any} */ (el)[k] = v;
    else el.setAttribute(k === 'className' ? 'class' : k, v === true ? '' : String(v));
  }
  append(el, children);
  return el;
}

/**
 * Hängt Kinder an (rekursiv für Arrays).
 * @param {Node} el
 * @param {Child[]} children
 */
export function append(el, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

/** Leert ein Element. @param {Element} el */
export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}
