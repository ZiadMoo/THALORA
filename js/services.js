import { requestTypes, requestTimes, urgencies, laundryServices, climateModes, fanSpeeds, menu, laundry, schedule } from './data.js';
import { guestReservations } from './storage.js';
import { escapeHtml, icon, historyPanel, stepper } from './ui.js';
import { fixtures, lightingScenes, roomLights } from './room-lighting.js';
import { lampPreview } from './lamp-interaction.js';

const wifiName = 'THALORA Guest';
export const wifiPassword = 'ThaloraStay26';
export const selectionTotal = (items, selection) =>
  items.reduce((total, item) => total + item.price * (selection[item.id] || 0), 0);

const menuPrice = (currency, price) => `${currency(price, 'EGP')} · ${currency(price / 50, 'USD')}`;

const notesField = (t, key) => `<label class="field">${t(key)}<textarea name="notes" rows="4" maxlength="1200"></textarea></label>`;

function choices(t, title, name, options, selected, descriptions = {}) {
  const cards = !Array.isArray(options);
  const entries = cards ? Object.entries(options) : options.map(key => [key]);
  return `<fieldset class="service-choices"><legend>${t(title)}</legend>
    <div class="${cards ? 'choice-grid' : 'choice-chips'}">${entries.map(([key, symbol]) => `<label class="service-choice">
      <input type="radio" name="${name}" value="${key}" ${selected === key ? 'checked' : ''} ${name === 'type' ? 'required' : ''}>
      <span>${symbol ? icon(symbol) : ''}${t(key)}${descriptions[key] ? `<small>${t(descriptions[key])}</small>` : ''}</span></label>`).join('')}</div></fieldset>`;
}

function requestView(ctx) {
  const { t, section, state } = ctx;
  const maintenance = section === 'maintenance';
  return `<div class="service-workspace stack">
    <form class="panel stack service-form" data-form="request" data-reveal-group>
      ${section === 'reception' ? `<div class="call-reception" data-reveal>${icon('phone')}<div><strong>${t('callReception')}</strong><p>${t('dialReception')}</p></div></div>` : ''}
      ${section === 'housekeeping' ? `<label class="service-switch" data-reveal>${icon('ban')}<span><strong>${t('doNotDisturb')}</strong><small>${t('disturbHint')}</small></span><input type="checkbox" role="switch" name="doNotDisturb" ${state.doNotDisturb ? 'checked' : ''}></label>` : ''}
      <div data-reveal>${choices(t, 'requestType', 'type', requestTypes[section])}</div>
      ${section === 'bell' ? `<div class="line service-counter" data-reveal><label for="bag-count">${icon('luggage')} ${t('bags')}</label><div class="stepper">
        <button class="icon-btn" type="button" data-bag-step="-1" aria-label="${t('minus')}" disabled>${icon('minus')}</button><input id="bag-count" name="bags" type="number" min="1" max="25" value="1" required><button class="icon-btn" type="button" data-bag-step="1" aria-label="${t('plus')}">${icon('plus')}</button></div></div>` : ''}
      <div data-reveal>${maintenance ? choices(t, 'urgency', 'urgency', urgencies, urgencies[0]) : choices(t, 'when', 'timing', requestTimes, requestTimes[0])}</div>
      ${notesField(t, section === 'maintenance' ? 'describe' : 'notes')}
      <p class="form-error" role="alert" hidden></p>
      <button class="btn-main" type="submit">${icon('send')}${t('send')}</button>
    </form>
    ${ctx.history()}
  </div>`;
}

export function cartView(ctx) {
  const { t, number, currency, cart } = ctx;
  const selected = menu.filter(item => cart[item.id] > 0);
  return `<h3>${t('cart')}</h3>
    ${selected.length ? selected.map(item => `<div class="line"><div><strong lang="en" dir="ltr">${escapeHtml(item.name)}</strong>
      <p>${menuPrice(currency, item.price * cart[item.id])}</p></div>
      ${stepper(t, item.id, cart[item.id], { remove: true, high: cart[item.id] >= 25, formatted: number(cart[item.id]) })}</div>`).join('') : `<p>${t('empty')}</p>`}
    <div class="line"><strong>${t('total')}</strong><strong data-total>${menuPrice(currency, selectionTotal(menu, cart))}</strong></div>
    <button class="btn-main" type="button" data-action="order" ${selected.length ? '' : 'disabled'}>${icon('check')}${t('submitOrder')}</button>`;
}

export function cartShortcut({ t, number, currency, cart }) {
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  return count ? `<button class="btn-main" type="button" data-action="view-order">${icon('shopping-bag')}
    ${t('cart')} <span class="cart-count">${number(count)}</span> · ${currency(selectionTotal(menu, cart), 'EGP')}</button>` : '';
}

function diningView(ctx) {
  const { t, currency, category } = ctx;
  const categories = ['all', ...new Set(menu.map(item => item.category))];
  return `<div class="filters">${categories.map(key => `<button class="chip" type="button" data-category="${escapeHtml(key)}" aria-pressed="${category === key}" ${key === 'all' ? '' : 'lang="en" dir="ltr"'}>${key === 'all' ? t(key) : escapeHtml(key)}</button>`).join('')}</div>
    <div class="columns meal-layout">
      <div class="stack" data-reveal-group>
        ${categories.slice(1).filter(key => category === 'all' || category === key).map(key => {
          const items = menu.filter(item => item.category === key);
          const groups = new Set(items.map(item => item.group));
          return `<section class="panel stack" data-reveal>
            <h2 lang="en" dir="ltr">${escapeHtml(key)}</h2>
            ${[...groups].map(group => `<div class="stack">
              <h3 lang="en" dir="ltr">${escapeHtml(group)}</h3>
              ${items.filter(item => item.group === group).map(item => `<article class="menu-dish">
                <div lang="en" dir="ltr"><h4>${escapeHtml(item.name)}</h4>${item.description ? `<p>${escapeHtml(item.description)}</p>` : ''}</div>
                <div class="line"><strong>${menuPrice(currency, item.price)}</strong><button class="btn-soft" type="button" data-add="${item.id}">${icon('plus')}${t('add')}</button></div>
              </article>`).join('')}
            </div>`).join('')}
          </section>`;
        }).join('')}
        <p lang="en" dir="ltr">Please tell your server about any food allergies.</p>
      </div>
      <div class="stack"><aside class="panel stack" id="cart" tabindex="-1">${cartView(ctx)}</aside>${ctx.history()}</div>
    </div>
    <div class="cart-shortcut" aria-live="polite">${cartShortcut(ctx)}</div>`;
}

function laundryView(ctx) {
  const { t, number, currency, laundryCounts } = ctx;
  return `<div class="service-workspace stack">
    <form class="panel stack service-form" data-form="laundry" data-reveal-group>
      <div data-reveal>${choices(t, 'serviceLevel', 'serviceLevel', laundryServices, 'regular', { regular: 'readyTomorrow', express: 'fourHours', dryClean: 'oneDay' })}</div>
      ${laundry.map(item => {
        const count = laundryCounts[item.id] ?? 0;
        return `<div class="line service-counter" data-reveal><div>${icon('shirt')} <strong>${t(item.id)}</strong><p>${currency(item.price)}</p></div>
          ${stepper(t, item.id, count, { low: count === 0, high: count >= 25, formatted: number(count) })}</div>`;
      }).join('')}
      <div data-reveal>${choices(t, 'pickupTime', 'timing', requestTimes, requestTimes[0])}</div>
      ${notesField(t, 'notes')}
      <div class="line"><strong>${t('estimate')}</strong><strong data-total>${currency(selectionTotal(laundry, laundryCounts))}</strong></div>
      <div><button class="btn-main" ${selectionTotal(laundry, laundryCounts) ? '' : 'disabled'}>${icon('send')}${t('send')}</button></div>
    </form>${ctx.history()}
  </div>`;
}

function deviceButton(t, id, active) {
  return `<button type="button" class="btn-soft" data-device="${id}" aria-pressed="${active}" aria-label="${t(id === 'light' ? 'lighting' : id)}">${icon('power')}<span>${t(active ? 'on' : 'off')}</span></button>`;
}

function lightingPanel(t, number, devices) {
  const lights = roomLights(devices);
  return `<article class="panel stack" id="control-lighting" data-control-panel="lighting" hidden>
    <fieldset class="service-choices"><legend>${t('lightingScenes')}</legend><div class="lighting-scenes">
      ${Object.entries(lightingScenes).map(([key, scene]) => `<button class="btn-soft" type="button" data-light-scene="${key}" aria-pressed="${devices.lightScene === key}">${icon(scene.icon)}${t(key)}</button>`).join('')}
    </div></fieldset>
    <div class="lighting-grid">${Object.entries(fixtures).map(([key, fixture]) => {
      const { on, level } = lights[key];
      return `<article class="fixture-card" data-fixture="${key}" data-on="${on}">
        ${lampPreview(t, key, fixture, on, level)}
        <div class="fixture-heading"><strong class="fixture-name">${t(key)}</strong><span class="fixture-value">${on ? `${number(level)}%` : t('off')}</span></div>
        <input type="range" min="1" max="100" value="${level || 1}" data-light-level="${key}" aria-label="${t(key)} · ${t('brightness')}" ${on ? '' : 'disabled'}>
      </article>`;
    }).join('')}</div>
  </article>`;
}

function devicesView(ctx) {
  const { t, number, state: { devices: d } } = ctx;
  const opening = d.curtainOpening ?? (d.curtains ? 100 : 0);
  const sections = { curtains: 'panels-top-left', lighting: 'lightbulb', ac: 'wind', wifi: 'wifi' };
  return `<div class="service-workspace stack">
    <div class="panel control-switcher" role="group" aria-label="${t('devices')}">${Object.entries(sections).map(([key, symbol]) => `<button class="btn-soft" type="button" data-control="${key}" aria-controls="control-${key}" aria-pressed="${key === 'curtains'}">${icon(symbol)}${t(key)}</button>`).join('')}</div>
    <article class="panel stack" id="control-curtains" data-control-panel="curtains">
      <div class="window ${d.sheer ? 'has-sheer' : ''}" style="--curtain-scale:${1 - opening * .0081}" aria-hidden="true"><i></i><i></i></div>
      <label class="field">${t('curtains')} <output data-state="curtains">${number(opening)}%</output><input type="range" min="0" max="100" name="curtainOpening" value="${opening}"></label>
      <div class="control-presets">${[[0, 'closeCurtains'], [50, 'halfOpen'], [100, 'openCurtains']].map(([amount, key]) => `<button class="btn-soft" type="button" data-curtain="${amount}">${t(key)}</button>`).join('')}</div>
      <label class="service-switch">${icon('sparkles')}<span>${t('sheer')}</span><input type="checkbox" role="switch" name="sheer" ${d.sheer ? 'checked' : ''}></label>
    </article>
    ${lightingPanel(t, number, d)}
    <article class="panel stack" id="control-ac" data-control-panel="ac" hidden><h3>${t('ac')}</h3>
      <div>${deviceButton(t, 'ac', d.ac)}</div>
      <div class="ac-preview" data-power="${d.ac}" data-mode="${d.climateMode ?? 'cool'}" data-speed="${d.fanSpeed ?? 'medium'}" aria-hidden="true">
        <div class="ac-unit"><span></span></div>
        <div class="ac-airflow"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      </div>
      <div class="climate-dial" style="--dial:${(d.temperature - 16) / 14 * 270}deg"><div>${t('temperature')}<output class="temperature" id="temperature-value">${number(d.temperature)}°C</output></div></div>
      <div class="actions">
        <button class="icon-btn" type="button" data-temperature="-1" aria-label="${t('cooler')}" ${!d.ac || d.temperature <= 16 ? 'disabled' : ''}>${icon('minus')}</button>
        <button class="icon-btn" type="button" data-temperature="1" aria-label="${t('warmer')}" ${!d.ac || d.temperature >= 30 ? 'disabled' : ''}>${icon('plus')}</button>
      </div>
      ${choices(t, 'climateMode', 'climateMode', climateModes, d.climateMode ?? 'cool')}
      ${choices(t, 'fanSpeed', 'fanSpeed', fanSpeeds, d.fanSpeed ?? 'medium')}
    </article>
    <article class="panel stack" id="control-wifi" data-control-panel="wifi" hidden><h3>${t('wifi')}</h3>
      <div><p>${t('network')}</p><code dir="ltr">${wifiName}</code></div>
      <div><p>${t('password')}</p><code dir="ltr">${wifiPassword}</code></div>
      <div><button class="btn-soft" type="button" data-action="copy">${icon('copy')}${t('copy')}</button></div>
    </article>
  </div>`;
}

function upcomingWeek() {
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return monday;
}

export function eventSlots(section, includeElapsed = false) {
  const monday = upcomingWeek();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(today);
  end.setDate(end.getDate() + 7);
  return [0, 7].flatMap(offset => schedule.filter(event => event.section === section).map(event => {
    const date = new Date(monday);
    date.setDate(date.getDate() + event.day - 1 + offset);
    const [hour, minute] = event.time.split(':').map(Number);
    date.setHours(hour, minute);
    const id = event.id + ':' + date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
    return { ...event, id, name: event.id, date, dayKey: id.split(':')[1] };
  })).filter(event => event.date < end && (includeElapsed ? event.date >= today : event.date.getTime() > Date.now()));
}

function reservationView(ctx) {
  const { t, date, number, section, room } = ctx;
  const reservations = guestReservations();
  const slots = eventSlots(section, true);
  const days = Array.from({ length: 7 }, (_, offset) => {
    const day = new Date();
    day.setDate(day.getDate() + offset);
    return { key: `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`, label: date(day) };
  });
  const previous = reservations.filter(booking =>
    booking.room === room && schedule.some(event => event.section === section && booking.id.startsWith(event.id + ':'))
  );
  return `<div class="service-workspace stack" data-schedule>
    <div class="filters" role="group" aria-label="${t('scheduleDays')}"><button type="button" class="chip" data-schedule-day="all" aria-pressed="true">${t('all')}</button>${days.map(day => `<button type="button" class="chip" data-schedule-day="${day.key}" aria-pressed="false">${day.label}</button>`).join('')}</div>
    <p class="panel" data-schedule-empty role="status" ${slots.length ? 'hidden' : ''}>${t('noSessions')}</p>
    <div class="stack">${slots.map(event => {
      const bookings = reservations.filter(booking => booking.id === event.id);
      const available = Math.max(0, event.capacity - bookings.length);
      const label = event.date.getTime() <= Date.now() ? 'past' : bookings.some(booking => booking.room === room) ? 'already' : available ? 'reserve' : 'full';
      return `<article class="panel session-card" data-session-day="${event.dayKey}">
        <p class="eyebrow"><bdi class="session-time">${event.time}</bdi> ${date(event.date)} · ${t('minutes', { count: number(event.duration) })}</p>
        <h3>${t(event.name)}</h3><p>${t(event.name + 'Desc')}</p>
        <meter min="0" max="${event.capacity}" value="${available}" aria-label="${t('seats', { available: number(available), capacity: number(event.capacity) })}"></meter>
        <p>${t('seats', { available: number(available), capacity: number(event.capacity) })} · ${t('bookings', { count: number(bookings.length) })}</p>
        <button type="button" class="btn-main" data-reserve="${event.id}" ${label === 'reserve' ? '' : 'disabled'}>${icon('calendar-check')}${t(label)}</button>
      </article>`;
    }).join('')}</div>
    <aside class="panel"><h2>${t('bookingHistory')}</h2>${previous.map(booking => {
      const [name, day] = booking.id.split(':');
      const event = schedule.find(item => item.id === name);
      const [year, month, dayOfMonth] = day.split('-').map(Number);
      const [hour, minute] = (booking.time || event.time).split(':').map(Number);
      return `<div class="history-item"><strong>${t(name)}</strong><p>${date(new Date(year, month - 1, dayOfMonth, hour, minute))}</p></div>`;
    }).join('') || `<p>${t('empty')}</p>`}</aside>
  </div>`;
}

export function serviceView(ctx) {
  if (ctx.section in requestTypes) return requestView(ctx);
  if (ctx.section === 'dining') return diningView(ctx);
  if (ctx.section === 'laundry') return laundryView(ctx);
  if (ctx.section === 'devices') return devicesView(ctx);
  return reservationView(ctx);
}

export function makeHistory(ctx) {
  return historyPanel(ctx.t, ctx.number, ctx.state.requests, ctx.section, ctx.currency, ctx.date);
}
