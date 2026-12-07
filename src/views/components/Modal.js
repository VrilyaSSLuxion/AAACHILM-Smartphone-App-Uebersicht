// @ts-check
/**
 * Modal.js – Dialogfenster: allgemeiner Dialog, Rückfrage (Ja/Nein), Formular-Dialog.
 *
 * Formular-Dialog: Felder werden beschrieben (FieldSpec), Werte über Pfade gelesen/geschrieben
 * (z. B. 'specs.chip'). Ergebnis ist ein „Patch“ { pfad: wert }, den der Controller übernimmt.
 * Jedes Feld kann ein ⓘ haben.
 *
 * Abhängigkeiten: dom.js, ui.js, DataController.getPath.
 * Verwendet von: allen Views, die etwas bearbeiten.
 */
import { h, clear } from './dom.js';
import { t, btn, info } from './ui.js';
import { getPath } from '../../controllers/DataController.js';

/**
 * @typedef {Object} FieldSpec
 * @property {string} [path]      Datenpfad (bei type 'heading' leer)
 * @property {string} label       i18n-Schlüssel
 * @property {'text'|'number'|'date'|'time'|'select'|'checkbox'|'tri'|'textarea'|'list'|'heading'|'password'} type
 * @property {{value:string, label:string}[]} [options]  für select
 * @property {string} [info]      i18n-Schlüssel der ⓘ-Erklärung
 * @property {string} [placeholder] i18n-Schlüssel
 * @property {string} [step]
 * @property {boolean} [required]
 * @property {boolean} [full]     ganze Breite
 */

/**
 * Öffnet einen Dialog. Schließt mit Esc oder Klick auf den dunklen Hintergrund.
 * @param {string} title fertiger Text
 * @param {import('./dom.js').Child[]} body
 * @param {HTMLElement[]} buttons
 * @param {{wide?: boolean, onClose?: () => void}} [o]
 * @returns {{close: () => void, root: HTMLElement}}
 */
export function openModal(title, body, buttons, o = {}) {
  const prevFocus = /** @type {HTMLElement|null} */ (document.activeElement);
  const close = () => { root.remove(); document.removeEventListener('keydown', onKey); o.onClose?.(); prevFocus?.focus?.(); };
  const onKey = (/** @type {KeyboardEvent} */ e) => { if (e.key === 'Escape') close(); };
  const box = h('div', { class: 'modal' + (o.wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'modal-head' }, h('h2', null, title), h('button', { type: 'button', class: 'x', 'aria-label': t('common.close'), title: t('common.close'), on: { click: close } }, '✕')),
    h('div', { class: 'modal-body' }, ...body),
    h('div', { class: 'modal-foot' }, ...buttons));
  const root = h('div', { class: 'overlay', on: { mousedown: (/** @type {MouseEvent} */ e) => { if (e.target === root) close(); } } }, box);
  document.body.appendChild(root);
  document.addEventListener('keydown', onKey);
  setTimeout(() => /** @type {HTMLElement|null} */ (box.querySelector('input,select,textarea,button.btn'))?.focus(), 30);
  return { close, root };
}

/**
 * Rückfrage mit Ja/Abbrechen.
 * @param {string} title fertiger Text
 * @param {string} text fertiger Text
 * @param {{okKey?: string, danger?: boolean}} [o]
 * @returns {Promise<boolean>}
 */
export function confirmDialog(title, text, o = {}) {
  return new Promise((resolve) => {
    let done = false;
    const m = openModal(title, [h('p', { class: 'pre' }, text)], [
      btn('common.cancel', () => { done = true; m.close(); resolve(false); }, { kind: 'ghost' }),
      btn(o.okKey || 'common.ok', () => { done = true; m.close(); resolve(true); }, { kind: o.danger ? 'danger' : '' }),
    ], { onClose: () => { if (!done) resolve(false); } });
  });
}

/**
 * Eingabe eines einzelnen Textes (z. B. Name eines Reiters).
 * @param {string} title
 * @param {{key:string, label:string, value?:string}[]} inputs
 * @returns {Promise<Record<string, string>|null>}
 */
export function promptDialog(title, inputs) {
  return new Promise((resolve) => {
    let done = false;
    /** @type {Record<string, HTMLInputElement>} */
    const els = {};
    const body = inputs.map((i) => {
      els[i.key] = /** @type {HTMLInputElement} */ (h('input', { type: 'text', value: i.value || '' }));
      return h('label', { class: 'f' }, h('span', null, t(i.label)), els[i.key]);
    });
    const ok = () => {
      /** @type {Record<string, string>} */ const out = {};
      for (const k of Object.keys(els)) out[k] = els[k].value.trim();
      done = true; m.close(); resolve(out);
    };
    const m = openModal(title, body, [btn('common.cancel', () => { done = true; m.close(); resolve(null); }, { kind: 'ghost' }), btn('common.save', ok)],
      { onClose: () => { if (!done) resolve(null); } });
    m.root.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
  });
}

/**
 * Formular-Dialog.
 * @param {string} title fertiger Text
 * @param {FieldSpec[]} fields
 * @param {Record<string, any>} values Datensatz (wird über `path` gelesen)
 * @param {(patch: Record<string, any>) => (void|string)} onSave liefert ggf. i18n-Fehlerschlüssel
 * @param {{extraButtons?: HTMLElement[], wide?: boolean}} [o]
 */
export function formDialog(title, fields, values, onSave, o = {}) {
  /** @type {{spec: FieldSpec, el: HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement}[]} */
  const inputs = [];
  const err = h('div', { class: 'err', role: 'alert' });
  const grid = h('div', { class: 'form-grid' });
  for (const f of fields) {
    if (f.type === 'heading') { grid.appendChild(h('h3', { class: 'form-h' }, t(f.label), f.info ? info(f.info) : null)); continue; }
    const v = f.path ? getPath(values, f.path) : '';
    /** @type {any} */ let el;
    if (f.type === 'select') {
      el = h('select', null, (f.options || []).map((op) => h('option', { value: op.value, selected: String(v ?? '') === op.value }, op.label)));
    } else if (f.type === 'tri') {
      const cur = v === true ? 'yes' : v === false ? 'no' : '';
      el = h('select', null, [['', 'common.unknown'], ['yes', 'common.yes'], ['no', 'common.no']].map(([val, k]) => h('option', { value: val, selected: cur === val }, t(k))));
    } else if (f.type === 'checkbox') {
      el = h('input', { type: 'checkbox', checked: !!v });
    } else if (f.type === 'textarea') {
      el = h('textarea', { rows: '3' });
      el.value = v ?? '';
    } else {
      // Zahlen als Text mit Dezimal-Tastatur: so gehen Komma UND Punkt (z. B. „29,99“) in jedem Browser
      const type = f.type === 'list' || f.type === 'number' ? 'text' : f.type;
      el = h('input', { type, inputmode: f.type === 'number' ? 'decimal' : null, placeholder: f.placeholder ? t(f.placeholder) : null, autocomplete: f.type === 'password' ? 'off' : null });
      el.value = f.type === 'list' ? (Array.isArray(v) ? v.join(', ') : '') : v ?? '';
    }
    inputs.push({ spec: f, el });
    const lab = h('label', { class: 'f' + (f.full || f.type === 'textarea' ? ' full' : '') + (f.type === 'checkbox' ? ' chk' : '') },
      h('span', null, t(f.label), f.required ? ' *' : '', f.info ? info(f.info) : null), el);
    grid.appendChild(lab);
  }
  const save = () => {
    /** @type {Record<string, any>} */ const patch = {};
    for (const { spec: f, el } of inputs) {
      if (!f.path) continue;
      const raw = /** @type {HTMLInputElement} */ (el).type === 'checkbox' ? /** @type {HTMLInputElement} */ (el).checked : el.value;
      if (f.required && !String(raw).trim()) { err.textContent = t('form.required', { field: t(f.label) }); el.focus(); return; }
      if (f.type === 'tri') patch[f.path] = raw === 'yes' ? true : raw === 'no' ? false : null;
      else if (f.type === 'list') patch[f.path] = String(raw).split(/[,;+]/).map((s) => s.trim()).filter(Boolean);
      else if (f.type === 'number') {
        const s = String(raw).trim().replace(/\s/g, '').replace(',', '.');
        if (s !== '' && !Number.isFinite(Number(s))) { err.textContent = t('form.number', { field: t(f.label) }); el.focus(); return; }
        patch[f.path] = s === '' ? null : Number(s);
      }
      else patch[f.path] = typeof raw === 'string' ? raw.trim() : raw;
    }
    const e = onSave(patch);
    if (e) { err.textContent = t(e); return; }
    m.close();
  };
  const m = openModal(title, [grid, err], [...(o.extraButtons || []), btn('common.cancel', () => m.close(), { kind: 'ghost' }), btn('common.save', save)], { wide: o.wide ?? fields.length > 8 });
  m.root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !(e.target instanceof HTMLTextAreaElement)) { e.preventDefault(); save(); } });
  return m;
}

/** Inhalt eines offenen Dialogs ersetzen (für Vorschau-Dialoge). @param {HTMLElement} body @param {import('./dom.js').Child[]} children */
export function replaceBody(body, children) {
  clear(body);
  children.forEach((c) => c instanceof Node && body.appendChild(c));
}
