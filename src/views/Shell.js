// @ts-check
/**
 * Shell.js – Grundgerüst der Oberfläche (wie Argos Tracker / ABEM Vault):
 *   - Seitenleiste links (Handy: Reiter oben) mit App-Logo und alphabetisch sortierten Reitern
 *   - Kopfbereich: Titel MITTIG, darunter Untertitel, alles in einem goldenen Rahmen; Sprach-Dropdown
 *   - Hinweisleiste (Abo bald fällig, Prepaid aktiv halten, Sicherungsgerät)
 *   - blasses Hintergrund-Logo (abschaltbar)
 * Reagiert auf Ereignisse: 'data', 'settings', 'lang', 'navigate', 'saved'.
 *
 * Abhängigkeiten: alle Views, NavigationController, ReminderService, SettingsService.
 * Verwendet von: main.js.
 */
import { h, clear, append } from './components/dom.js';
import { t, btn } from './components/ui.js';
import { toast } from './components/Toast.js';
import { AppsView } from './AppsView.js';
import { DevicesView } from './DevicesView.js';
import { SubscriptionsView } from './SubscriptionsView.js';
import { SettingsView } from './SettingsView.js';
import { PlannedView } from './PlannedView.js';
import { SimilarView } from './SimilarView.js';
import { AboutView, NamesView, LogoView, logoImg } from './InfoViews.js';
import { APP_CONFIG, APP_FULL_NAME } from '../config.js';
import { isoDay } from '../services/FormatService.js';

export class Shell {
  /** @param {import('../main.js').Ctx} ctx */
  constructor(ctx) {
    this.ctx = ctx;
    /** @type {Record<string, {render:(root:HTMLElement)=>void}>} */
    this.views = {
      apps: new AppsView(ctx), devices: new DevicesView(ctx), subs: new SubscriptionsView(ctx), settings: new SettingsView(ctx),
      planned: new PlannedView(ctx), similar: new SimilarView(ctx), about: new AboutView(ctx), names: new NamesView(ctx), logo: new LogoView(ctx),
    };
    this.nav = h('nav', { class: 'nav', 'aria-label': 'Navigation' });
    this.head = h('header', { class: 'titlebox' });
    this.banner = h('div', { class: 'banner-wrap', 'aria-live': 'polite' });
    this.view = h('section', { class: 'view', id: 'view' });
    this.main = h('main', null, this.head, this.banner, this.view);
    this.foot = h('div', { class: 'side-foot small muted' });
    this.wm = logoImg(ctx.embed.logos.bg, '', 'wm');
    this.wm.setAttribute('aria-hidden', 'true');
  }

  /** Aufbau beim Start. @param {HTMLElement} mount */
  mount(mount) {
    const { ctx } = this;
    const aside = h('aside', null,
      h('button', { type: 'button', class: 'brand', title: t('tab.logo'), on: { click: () => ctx.nav.go('logo') } },
        logoImg(ctx.embed.logos.app, t('logo.appAlt'), 'side-logo')),
      this.nav, this.foot);
    clear(mount);
    mount.append(h('div', { class: 'shell' }, aside, this.main), this.wm);
    ctx.bus.on('data', () => this.refresh());
    ctx.bus.on('settings', (/** @type {any} */ e) => { this.applyLook(); if (!String(e?.path || '').startsWith('local.')) this.refresh(); else this.renderFoot(); });
    ctx.bus.on('lang', () => this.full());
    ctx.bus.on('navigate', () => { this.renderNav(); this.renderView(true); });
    ctx.bus.on('saved', () => this.renderFoot());
    this.full();
  }

  /** Alles neu (Sprachwechsel). */
  full() {
    document.title = `${APP_CONFIG.shortName} – ${t('app.subtitle')}`;
    this.applyLook();
    this.renderHead();
    this.renderNav();
    this.refresh();
  }

  /** Daten-/Einstellungsänderung: Hinweise, Ansicht, Fußzeile. */
  refresh() {
    this.renderBanner();
    this.renderView(false);
    this.renderFoot();
  }

  /** Farbwelt, ⓘ an/aus, Hintergrund-Logo. */
  applyLook() {
    const S = this.ctx.settings;
    const root = document.documentElement;
    root.dataset.theme = S.get('theme');
    root.classList.toggle('noinfo', S.get('infoMode') === 'off');
    root.classList.toggle('compact', S.get('viewMode') === 'compact');
    this.wm.style.display = S.get('bgLogo') ? '' : 'none';
  }

  renderHead() {
    const { ctx } = this;
    const langBtn = h('button', { type: 'button', class: 'tbtn lang', 'aria-haspopup': 'true', title: t('set.lang') }, `${ctx.i18n.lang.toUpperCase()} ▾`);
    const menu = h('div', { class: 'langmenu hidden', role: 'menu' }, ctx.i18n.languages().map((l) =>
      h('button', { type: 'button', role: 'menuitem', on: { click: () => { menu.classList.add('hidden'); ctx.settings.set('lang', l); ctx.i18n.setLang(l); } } }, h('b', null, l.toUpperCase()), t(`lang.${l}`))));
    langBtn.addEventListener('click', (e) => { e.stopPropagation(); menu.classList.toggle('hidden'); });
    document.addEventListener('click', () => menu.classList.add('hidden'));
    clear(this.head);
    this.head.append(
      h('div', { class: 'title-frame' }, h('h1', null, APP_CONFIG.shortName), h('div', { class: 'subtitle' }, APP_FULL_NAME), h('div', { class: 'subtitle2' }, t('app.subtitle'))),
      h('div', { class: 'langwrap' }, langBtn, menu));
  }

  renderNav() {
    const { ctx } = this;
    clear(this.nav);
    for (const tab of ctx.nav.tabs()) {
      this.nav.appendChild(h('button', { type: 'button', class: 'navbtn' + (tab.id === ctx.nav.current ? ' on' : ''), 'aria-current': tab.id === ctx.nav.current ? 'page' : null,
        on: { click: () => ctx.nav.go(tab.id) } }, tab.label));
    }
  }

  /** @param {boolean} resetScroll */
  renderView(resetScroll) {
    const y = resetScroll ? 0 : (document.scrollingElement?.scrollTop || 0);
    const mainY = resetScroll ? 0 : this.main.scrollTop;
    clear(this.view);
    this.view.className = 'view';
    const v = this.views[this.ctx.nav.current];
    try { v.render(this.view); } catch (e) { console.error(e); this.view.appendChild(h('div', { class: 'err' }, t('common.renderError'), ' ', String(e))); }
    this.ctx.i18n.apply(this.view);
    if (document.scrollingElement) document.scrollingElement.scrollTop = y;
    this.main.scrollTop = mainY;
  }

  renderBanner() {
    const { ctx } = this;
    clear(this.banner);
    const hints = ctx.reminders.hints(ctx.dc.data);
    if (!hints.length || ctx.settings.get('dismissedBanner') === isoDay(new Date())) return;
    this.banner.appendChild(h('div', { class: 'banner', role: 'alert' },
      h('div', { class: 'banner-list' }, hints.map((x) => h('div', { class: 'hint' }, '⚠ ', t(x.key, x.params),
        x.type !== 'sub' && x.deviceId ? btn('devices.markDone', () => { ctx.devCtl.markDone(/** @type {string} */ (x.deviceId), /** @type {any} */ (x.type), x.simId); toast(t('common.saved'), 'ok'); }, { kind: 'ghost', small: true }) : null,
        x.type === 'sub' ? btn('banner.toSubs', () => ctx.nav.go('subs'), { kind: 'ghost', small: true }) : null))),
      h('button', { type: 'button', class: 'x', title: t('banner.dismiss'), 'aria-label': t('banner.dismiss'), on: { click: () => ctx.settings.set('dismissedBanner', isoDay(new Date())) } }, '✕')));
  }

  renderFoot() {
    const { ctx } = this;
    clear(this.foot);
    append(this.foot, [
      h('div', null, t('foot.version', { v: APP_CONFIG.appVersion })),
      h('div', { title: t('set.lastSaved') }, ctx.dc.saveError ? h('span', { class: 'err' }, t('foot.saveError')) : t('foot.saved', { date: ctx.fmt.dateTime(ctx.dc.data.meta.savedAt) })),
      h('div', { title: t('set.lastExported') }, t('foot.exported', { date: ctx.fmt.dateTime(ctx.dc.data.meta.exportedAt) })),
      ctx.settings.local.deviceName ? h('div', null, t('foot.thisDevice', { name: ctx.settings.local.deviceName })) : null]);
  }
}
