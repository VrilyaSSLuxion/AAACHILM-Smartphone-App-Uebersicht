// @ts-check
/**
 * Toast.js – kurze Meldung unten in der Mitte („Gespeichert“, Fehler …), verschwindet von selbst.
 * Außerdem: Info-Kasten für die ⓘ-Kreise (wie in der ABEM Vault: großer goldener Kasten).
 *
 * Abhängigkeiten: dom.js.
 * Verwendet von: allen Views (toast), main.js (initTips einmal beim Start).
 */
import { h } from './dom.js';

/** @type {HTMLElement|null} */ let toastEl = null;
/** @type {any} */ let toastTimer = null;

/**
 * Zeigt eine kurze Meldung.
 * @param {string} text fertiger Text
 * @param {'ok'|'err'|''} [kind]
 */
export function toast(text, kind = '') {
  if (!toastEl) { toastEl = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(toastEl); }
  toastEl.textContent = text;
  toastEl.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { if (toastEl) toastEl.className = 'toast'; }, kind === 'err' ? 6000 : 2600);
}

/**
 * Aktiviert die ⓘ-Erklärungen: Maus drüber (PC) oder Antippen (Handy) zeigt den Kasten.
 * Ein einziger Kasten für die ganze Seite (Ereignis-Delegation).
 */
export function initTips() {
  const box = h('div', { id: 'tipbox', role: 'tooltip' });
  document.body.appendChild(box);
  /** @type {HTMLElement|null} */ let pinned = null;
  const show = (/** @type {HTMLElement} */ el) => {
    box.textContent = el.dataset.tip || '';
    box.style.display = 'block';
    const r = el.getBoundingClientRect();
    const bw = box.offsetWidth, bh = box.offsetHeight;
    let x = r.left + r.width / 2 - bw / 2, y = r.bottom + 8;
    x = Math.max(8, Math.min(x, innerWidth - bw - 8));
    if (y + bh > innerHeight - 8) y = r.top - bh - 8;
    box.style.left = `${x}px`; box.style.top = `${Math.max(8, y)}px`;
  };
  const hide = () => { box.style.display = 'none'; pinned = null; };
  document.addEventListener('mouseover', (e) => {
    const el = /** @type {HTMLElement} */ (e.target).closest?.('.i');
    if (el instanceof HTMLElement) show(el); else if (!pinned) box.style.display = 'none';
  });
  document.addEventListener('click', (e) => {
    const el = /** @type {HTMLElement} */ (e.target).closest?.('.i');
    if (el instanceof HTMLElement) { e.preventDefault(); e.stopPropagation(); if (pinned === el) hide(); else { pinned = el; show(el); } }
    else if (pinned) hide();
  }, true);
  document.addEventListener('focusin', (e) => { const el = /** @type {HTMLElement} */ (e.target); if (el.classList?.contains('i')) show(el); });
  document.addEventListener('focusout', () => { if (!pinned) box.style.display = 'none'; });
  addEventListener('scroll', () => { if (!pinned) box.style.display = 'none'; }, true);
}
