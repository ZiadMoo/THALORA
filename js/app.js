import { accounts, services, menu, laundry } from './data.js';
import { authenticate } from './auth.js';
import { preferences, session, getRoom, updateRoom, reserve } from './storage.js';
import { languages, translate } from './translations.js';
import { icon, languageOptions, logo } from './ui.js';
import { serviceView, cartView, cartShortcut, eventSlots, makeHistory, selectionTotal, wifiPassword } from './services.js';
import { clearMotion, animateView, pulse } from './motion.js';
import { startIntro } from './intro/controller.js';
import { introText } from './intro/copy.js';
import { homeView, mountHomeJourney, mountServiceEnvironment, restoreTourStop } from './home.js';
import { applyLightingScene, roomLights } from './room-lighting.js';
import { mountLampControls } from './lamp-interaction.js';
import { loginPhoto, mountLoginSlideshow } from './login-slideshow.js';

const app = document.getElementById('app');
const desktop = matchMedia('(min-width: 900px)');
let language = Object.hasOwn(languages, preferences.language) ? preferences.language : 'en';
let room = Object.hasOwn(accounts, session.room) ? session.room : null;
let section = 'home';
let category = 'all';
let cart = {};
let laundryCounts = {};
let message = '';
let loginPending = false;
let loginCode = '';
let loginError = '';
let unmountLoginSlideshow;
let unmountHomeJourney;
let unmountLampControls;
let serviceEnvironment;

const t = (key, values) => translate(language, key, values);
const number = value => new Intl.NumberFormat(language).format(value);
const currency = (value, code = 'EUR') => new Intl.NumberFormat(language, { style: 'currency', currency: code }).format(value);
const date = value => new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(value);
const makeIcons = () => window.lucide?.createIcons();

function context() {
  const ctx = { t, number, currency, date, room, section, category, cart, laundryCounts, state: getRoom(room) };
  ctx.history = () => makeHistory(ctx);
  return ctx;
}

function loginView() {
  return `<main class="login">
    <div class="login-background" aria-hidden="true"><img class="is-current" src="${loginPhoto}" alt="" width="1600" height="900" fetchpriority="high"></div>
    <section class="login-side">
      <div class="login-languages">${icon('globe-2')}<select name="language" aria-label="${t('language')}">${languageOptions(language)}</select></div>
      <div class="login-content">
        <img class="login-logo" src="${logo}" alt="THALORA Resort" width="155" height="155" data-enter>
        <p class="eyebrow" data-enter>${t('title')}</p>
        <h1 data-enter>${t('welcome')}</h1><p data-enter>${t('loginIntro')}</p>
        <form data-form="login" data-enter novalidate>
          <label class="field">${t('roomCode')}<input name="code" autocomplete="username" autocapitalize="characters" spellcheck="false" dir="ltr" maxlength="8" required></label>
          <label class="field">${t('password')}<span class="password-wrap">
            <input name="password" type="password" autocomplete="current-password" required>
            <button class="icon-btn" data-action="password" type="button" aria-pressed="false" aria-label="${t('show')}">${icon('eye')}</button>
          </span></label>
          <p class="form-error" role="alert" ${loginError ? '' : 'hidden'}>${loginError ? t(loginError) : ''}</p>
          <button class="btn-main" type="submit" ${loginPending ? 'disabled' : ''}>${loginPending ? `<span class="spinner" aria-hidden="true"></span>${t('entering')}` : t('enter') + icon('arrow-right', 'directional')}</button>
        </form>
        <p class="login-help" data-enter>${t('needHelp')}</p>
        <button class="login-replay" type="button" data-action="replay-intro">${introText(language, 'replay')}</button>
      </div>
    </section>
    <button class="login-slideshow-toggle" type="button" data-login-slideshow>${t('pauseLoginPhotos')}</button>
  </main>`;
}

const navItems = [['home', 'house'], ...services];
const navButton = ([key, symbol]) => `<button class="nav-link" type="button" data-nav="${key}" ${key === section ? 'aria-current="page"' : ''}>${icon(symbol)}${t(key)}</button>`;

function portalView() {
  return `<div class="shell">
    <header class="topbar">
      <button class="icon-btn menu-toggle" type="button" data-action="menu" aria-controls="sidebar" aria-expanded="false" aria-label="${t('openMenu')}">${icon('menu')}</button>
      <span class="wordmark" translate="no">THALORA</span>
      <div class="topbar-actions">
        <label class="icon-btn header-language" title="${t('language')}">
          ${icon('globe-2')}<span aria-hidden="true">${language.split('-')[0].toUpperCase()}</span>${icon('chevron-down')}
          <select name="language" aria-label="${t('language')}">${languageOptions(language)}</select>
        </label>
        <span class="room-chip">${icon('key-round')}${t('room')} <bdi>${room}</bdi></span>
      </div>
    </header>
    <div class="overlay" data-action="close-menu" aria-hidden="true"></div>
    <aside class="sidebar" id="sidebar" ${desktop.matches ? '' : 'inert'}>
      <button class="icon-btn drawer-close" type="button" data-action="close-menu" aria-label="${t('close')}">${icon('x')}</button>
      <img class="side-logo" src="${logo}" alt="THALORA Resort" width="100" height="100">
      <nav class="side-list" aria-label="${t('services')}">${navItems.map(navButton).join('')}</nav>
      <div class="logout"><button type="button" class="btn-soft" data-action="logout">${icon('log-out')}${t('logout')}</button></div>
    </aside>
    <div class="service-environment" aria-hidden="true" hidden></div>
    <main class="content" id="content" tabindex="-1"></main>
  </div>`;
}

function contentView() {
  if (section === 'home') return homeView(t, `<bdi>${room}</bdi>`);

  const symbol = services.find(([key]) => section === key)[1];
  return `<header class="section-head service-heading" data-enter>
    <button class="btn-soft tour-return" type="button" data-action="return-tour">${icon('arrow-left', 'directional')}${t('tourReturn')}</button>
    <span class="section-icon">${icon(symbol)}</span><h1>${t(section)}</h1>
    <p>${t(section + 'Intro')}</p></header>
    <div id="feedback" role="status" aria-live="polite">${message ? confirmation(message) : ''}</div>
    ${serviceView(context())}`;
}

const confirmation = key => `<p class="confirmation">${icon(key === 'copyError' ? 'info' : 'circle-check')}${t(key)}</p>`;

function render({ shell = false, motion = true } = {}) {
  unmountLampControls?.();
  unmountLampControls = undefined;
  unmountLoginSlideshow?.();
  unmountLoginSlideshow = undefined;
  unmountHomeJourney?.();
  unmountHomeJourney = undefined;
  clearMotion();
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.title = 'THALORA Resort | ' + t('title');
  if (!room) {
    app.innerHTML = loginView();
    unmountLoginSlideshow = mountLoginSlideshow(app, t);
    app.querySelector('[name="code"]').value = loginCode;
  } else {
    if (shell || !app.querySelector('.shell')) app.innerHTML = portalView();
    app.querySelectorAll('.nav-link').forEach(button => {
      if (button.dataset.nav === section) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    app.querySelector('#content').innerHTML = contentView();
    if (section === 'home') unmountHomeJourney = mountHomeJourney(app);
    if (section === 'devices') unmountLampControls = mountLampControls(app, changeLighting);
  }
  const backdrop = room && section !== 'home' && section !== 'dining' ? app.querySelector('.service-environment') : null;
  if (serviceEnvironment?.stage !== backdrop || serviceEnvironment?.key !== section) {
    serviceEnvironment?.dispose();
    serviceEnvironment = undefined;
    if (backdrop) {
      const readDevices = section === 'devices' ? () => getRoom(room).devices : undefined;
      serviceEnvironment = { stage: backdrop, key: section, ...mountServiceEnvironment(backdrop, section, readDevices) };
    }
  }
  makeIcons();
  if (motion) animateView(app);
}

function feedback(key) {
  message = key;
  const region = app.querySelector('#feedback');
  if (!region) return;
  region.innerHTML = confirmation(key);
  makeIcons();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    region.firstElementChild.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
  }
}

function setDrawer(open, focus = true) {
  const drawer = app.querySelector('#sidebar');
  if (!drawer) return;
  open = open && !desktop.matches;
  drawer.classList.toggle('open', open);
  drawer.inert = !desktop.matches && !open;
  if (open) {
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', t('services'));
  } else {
    drawer.removeAttribute('role');
    drawer.removeAttribute('aria-modal');
    drawer.removeAttribute('aria-label');
  }
  const trigger = app.querySelector('.menu-toggle');
  trigger.setAttribute('aria-expanded', String(open));
  app.querySelector('.overlay').classList.toggle('open', open);
  app.querySelector('.topbar').inert = open;
  app.querySelector('#content').inert = open;
  document.body.style.overflow = open ? 'hidden' : '';
  if (focus && !desktop.matches) (open ? drawer.querySelector('.drawer-close') : trigger).focus();
}

function navigate(next) {
  setDrawer(false, false);
  section = next;
  message = '';
  window.scrollTo(0, 0);
  render();
  app.querySelector('#content').focus({ preventScroll: true });
}

function changeLanguage(next) {
  if (!Object.hasOwn(languages, next) || next === language) return;
  const password = app.querySelector('[name="password"]')?.value;
  loginCode = app.querySelector('[name="code"]')?.value ?? loginCode;
  language = next;
  preferences.language = next;
  render({ shell: true, motion: false });
  if (room) app.querySelector('.header-language select')?.focus({ preventScroll: true });
  else {
    app.querySelector('[name="language"]').focus();
    app.querySelector('[name="password"]').value = password ?? '';
  }
}

function saveRequest(type, details = {}) {
  updateRoom(room, state => state.requests.push({ section, type, created: Date.now(), ...details }));
  render({ motion: false });
  feedback(section === 'dining' ? 'orderReceived' : 'received');
  app.querySelector('#feedback').scrollIntoView({ block: 'nearest' });
}

function submitSelection(items, selection, notes = '', details = {}) {
  const total = selectionTotal(items, selection);
  if (!total) return;
  const selected = items.filter(item => selection[item.id] > 0).map(item => ({
    id: item.id, quantity: selection[item.id], ...(item.name ? { name: item.name } : {})
  }));
  if (section === 'dining') cart = {};
  else laundryCounts = {};
  saveRequest(section, { ...details, total, items: selected, notes, ...(section === 'dining' ? { currency: 'EGP' } : {}) });
}

function setCount(target, id, delta) {
  const isDining = section === 'dining';
  const selection = isDining ? cart : laundryCounts;
  const current = selection[id] ?? 0;
  const next = delta === 0 ? 0 : Math.min(25, Math.max(0, current + delta));
  if (next === current) return;
  selection[id] = next;
  if (isDining) {
    const panel = app.querySelector('#cart');
    const fromCart = panel.contains(target);
    const ctx = context();
    const shortcut = app.querySelector('.cart-shortcut');
    panel.innerHTML = cartView(ctx);
    shortcut.innerHTML = cartShortcut(ctx);
    makeIcons();
    pulse(shortcut.querySelector('.cart-count'));
    pulse(panel.querySelector('[data-count="' + id + '"]') || panel.querySelector('[data-total]'));
    if (fromCart) {
      const equivalent = panel.querySelector('[data-step="' + id + '"][data-delta="' + delta + '"]:not(:disabled)');
      (equivalent || panel.querySelector('button:not(:disabled)') || app.querySelector('[data-add="' + id + '"]') || app.querySelector('#content')).focus({ preventScroll: true });
    }
    return;
  }
  const step = target.closest('.stepper');
  const output = step.querySelector('output');
  output.textContent = number(next);
  step.querySelector('[data-delta="-1"]').disabled = next === 0;
  step.querySelector('[data-delta="1"]').disabled = next >= 25;
  const total = selectionTotal(laundry, selection);
  app.querySelector('[data-total]').textContent = currency(total);
  app.querySelector('[data-form="laundry"] .btn-main').disabled = total === 0;
  pulse(output);
}

function changeLighting(key, level, scene) {
  updateRoom(room, ({ devices }) => {
    const lights = devices.lights = roomLights(devices);
    if (scene) applyLightingScene(lights, scene);
    else if (level === undefined) {
      lights[key].on = !lights[key].on;
      if (lights[key].on && !lights[key].level) lights[key].level = 1;
    } else lights[key].level = level;
    devices.lightScene = scene ?? null;
    devices.light = Object.values(lights).some(light => light.on);
    devices.brightness = Math.max(...Object.values(lights).map(light => light.on ? light.level : 0));
  });
  const devices = getRoom(room).devices;
  for (const card of app.querySelectorAll('[data-fixture]')) {
    const { on, level } = devices.lights[card.dataset.fixture];
    card.dataset.on = String(on);
    card.querySelector('.lamp-scene').style.setProperty('--lamp-energy', on ? level / 100 : 0);
    card.querySelector('[data-lamp-control]').setAttribute('aria-pressed', String(on));
    card.querySelector('.fixture-value').textContent = on ? `${number(level)}%` : t('off');
    const slider = card.querySelector('[data-light-level]');
    slider.value = level || 1;
    slider.disabled = !on;
  }
  for (const button of app.querySelectorAll('[data-light-scene]')) {
    button.setAttribute('aria-pressed', String(button.dataset.lightScene === devices.lightScene));
  }
  serviceEnvironment?.refresh();
}

function changeDevice(key, value) {
  updateRoom(room, state => {
    state.devices[key] = value ?? !state.devices[key];
    if (key === 'curtainOpening') state.devices.curtains = value > 0;
  });
  const d = getRoom(room).devices;
  serviceEnvironment?.refresh();
  if (key === 'curtainOpening' || key === 'sheer') {
    const windowPreview = app.querySelector('.window');
    const opening = d.curtainOpening ?? (d.curtains ? 100 : 0);
    windowPreview.style.setProperty('--curtain-scale', 1 - opening * .0081);
    windowPreview.classList.toggle('has-sheer', Boolean(d.sheer));
    app.querySelector('[name="curtainOpening"]').value = opening;
    app.querySelector('[data-state="curtains"]').textContent = number(opening) + '%';
  }
  if (key === 'ac') {
    const button = app.querySelector('[data-device="' + key + '"]');
    button.setAttribute('aria-pressed', String(d[key]));
    button.querySelector('span').textContent = t(d[key] ? 'on' : 'off');
  }
  if (key === 'ac' || key === 'climateMode' || key === 'fanSpeed') {
    const preview = app.querySelector('.ac-preview');
    preview.dataset.power = String(d.ac);
    preview.dataset.mode = d.climateMode ?? 'cool';
    preview.dataset.speed = d.fanSpeed ?? 'medium';
  }
  if (key === 'ac' || key === 'temperature') {
    const output = app.querySelector('#temperature-value');
    output.textContent = number(d.temperature) + '°C';
    output.closest('.climate-dial').style.setProperty('--dial', (d.temperature - 16) / 14 * 270 + 'deg');
    app.querySelector('[data-temperature="-1"]').disabled = !d.ac || d.temperature <= 16;
    app.querySelector('[data-temperature="1"]').disabled = !d.ac || d.temperature >= 30;
    if (key === 'temperature') pulse(output);
  }
}

app.addEventListener('click', async event => {
  const target = event.target.closest('button, [data-action]');
  if (!target || target.disabled) return;
  const { nav, action, category: filter, add, step, delta, device, temperature, reserve: booking } = target.dataset;
  if (target.dataset.lightScene) changeLighting(undefined, undefined, target.dataset.lightScene);
  if (target.dataset.control) {
    const key = target.dataset.control;
    app.querySelectorAll('[data-control]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.control === key)));
    app.querySelectorAll('[data-control-panel]').forEach(panel => { panel.hidden = panel.dataset.controlPanel !== key; });
  }
  if (target.dataset.curtain !== undefined) changeDevice('curtainOpening', Number(target.dataset.curtain));
  if (target.dataset.bagStep) {
    const input = app.querySelector('[name="bags"]');
    input.value = Math.min(25, Math.max(1, (input.valueAsNumber || 1) + Number(target.dataset.bagStep)));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    pulse(input);
  }
  if (target.dataset.scheduleDay) {
    const day = target.dataset.scheduleDay;
    app.querySelectorAll('[data-schedule-day]').forEach(button => button.setAttribute('aria-pressed', String(button === target)));
    const sessions = [...app.querySelectorAll('[data-session-day]')];
    sessions.forEach(card => { card.hidden = day !== 'all' && card.dataset.sessionDay !== day; });
    app.querySelector('[data-schedule-empty]').hidden = sessions.some(card => !card.hidden);
  }
  if (nav) navigate(nav);
  if (filter && category !== filter) {
    category = filter;
    render();
    app.querySelector('[data-category="' + filter + '"]').focus({ preventScroll: true });
  }
  if (add || step) setCount(target, add || step, add ? 1 : Number(delta));
  if (device) changeDevice(device);
  if (temperature) changeDevice('temperature', getRoom(room).devices.temperature + Number(temperature));
  if (booking) {
    const slot = eventSlots(section).find(item => item.id === booking);
    if (!slot) return feedback('past');
    const bookingRoom = room;
    const bookingSection = section;
    const makeBooking = () => reserve(bookingRoom, slot.id, slot.capacity, slot.time);
    const result = navigator.locks ? await navigator.locks.request('thalora-reservations', makeBooking) : makeBooking();
    if (room !== bookingRoom || section !== bookingSection) return;
    render({ motion: false });
    feedback(result);
    app.querySelector('#feedback').scrollIntoView({ block: 'nearest' });
  }
  if (action === 'menu' || action === 'close-menu') setDrawer(action === 'menu');
  if (action === 'replay-intro') playIntro();
  if (action === 'return-tour') {
    const stop = section;
    navigate('home');
    restoreTourStop(app, stop);
  }
  if (action === 'explore-services') {
    const firstService = app.querySelector('#home-services');
    firstService.focus({ preventScroll: true });
    firstService.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  if (action === 'password') {
    const input = app.querySelector('[name="password"]');
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    target.setAttribute('aria-label', t(visible ? 'hide' : 'show'));
    target.setAttribute('aria-pressed', String(visible));
    target.innerHTML = icon(visible ? 'eye-off' : 'eye');
    makeIcons();
  }
  if (action === 'logout') {
    setDrawer(false, false);
    room = session.room = null;
    loginCode = loginError = message = '';
    section = 'home';
    category = 'all';
    cart = {};
    laundryCounts = {};
    window.scrollTo(0, 0);
    render();
  }
  if (action === 'order') submitSelection(menu, cart);
  if (action === 'view-order') {
    const order = app.querySelector('#cart');
    order.focus({ preventScroll: true });
    order.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  if (action === 'copy') {
    const currentRoom = room;
    let result;
    try {
      await navigator.clipboard.writeText(wifiPassword);
      result = 'copied';
    } catch {
      result = 'copyError';
    }
    if (room === currentRoom && section === 'devices') feedback(result);
  }
});

app.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  const error = form.querySelector('.form-error');
  const showError = key => {
    error.hidden = false;
    error.textContent = t(key);
  };
  if (form.dataset.form === 'login') {
    if (loginPending) return;
    loginCode = data.get('code').trim().toUpperCase();
    const password = data.get('password');
    if (!loginCode || !password) {
      loginError = 'requiredLogin';
      showError(loginError);
      return;
    }
    loginPending = true;
    loginError = '';
    error.hidden = true;
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span>${t('entering')}`;
    const code = loginCode;
    const valid = await authenticate(code, password);
    loginPending = false;
    if (valid) {
      room = session.room = code;
      loginCode = '';
      window.scrollTo(0, 0);
      render();
    } else {
      loginError = 'invalid';
      render({ motion: false });
      app.querySelector('[name="password"]').focus();
    }
    return;
  }
  const notes = String(data.get('notes') || '').trim();
  if (form.dataset.form === 'laundry') return submitSelection(laundry, laundryCounts, notes, { serviceLevel: data.get('serviceLevel'), timing: data.get('timing') });
  if (section === 'maintenance' && !notes) return showError('describeError');
  const details = { notes };
  for (const key of ['timing', 'urgency']) if (data.has(key)) details[key] = data.get(key);
  if (data.has('bags')) details.bags = Number(data.get('bags'));
  saveRequest(data.get('type'), details);
});

app.addEventListener('change', event => {
  const { name, value, checked } = event.target;
  if (name === 'language') changeLanguage(value);
  if (name === 'doNotDisturb') updateRoom(room, state => { state.doNotDisturb = checked; });
  if (name === 'sheer') changeDevice(name, checked);
  if (name === 'climateMode' || name === 'fanSpeed') changeDevice(name, value);
});
app.addEventListener('input', event => {
  if (event.target.dataset.lightLevel) changeLighting(event.target.dataset.lightLevel, Number(event.target.value));
  if (event.target.name === 'curtainOpening') changeDevice('curtainOpening', Number(event.target.value));
  if (event.target.name === 'bags') {
    const count = event.target.valueAsNumber;
    app.querySelector('[data-bag-step="-1"]').disabled = count <= 1;
    app.querySelector('[data-bag-step="1"]').disabled = count >= 25;
  }
});
desktop.addEventListener('change', () => setDrawer(false, false));
document.addEventListener('keydown', event => {
  const drawer = app.querySelector('.sidebar.open');
  if (!drawer) return;
  if (event.key === 'Escape') setDrawer(false);
  if (event.key !== 'Tab') return;
  const buttons = [...drawer.querySelectorAll('button:not(:disabled)')];
  const edge = event.shiftKey ? buttons[0] : buttons.at(-1);
  if (document.activeElement !== edge) return;
  event.preventDefault();
  (event.shiftKey ? buttons.at(-1) : buttons[0]).focus();
});

function playIntro() {
  return startIntro({
    app, language, resortPhoto: loginPhoto,
    reveal: () => {
      clearMotion();
      animateView(app);
    }
  });
}

render({ motion: false });
if (room || !playIntro()) {
  app.inert = false;
  animateView(app);
}
