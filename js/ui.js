import { languages } from './translations.js';

export const logo = 'assets/images/logo/thalora-logo.jpeg';
export const icon = (name, className = '') => '<i aria-hidden="true" class="' + className + '" data-lucide="' + name + '"></i>';
export const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));

export function languageOptions(language) {
  return Object.entries(languages).map(([key, name]) =>
    '<option lang="' + key + '" value="' + key + '"' + (key === language ? ' selected' : '') + '>' + name + '</option>'
  ).join('');
}

export function historyPanel(t, number, records, section, currency, date) {
  const history = records.filter(record => record.section === section).slice().reverse();
  return '<aside class="panel"><h2>' + t('history') + '</h2>' + (history.length ? history.map(record => {
    const minutes = (Date.now() - record.created) / 60000;
    const status = minutes >= 40 ? 'complete' : minutes >= 5 ? 'progress' : 'pending';
    const items = record.items?.map(item => number(item.quantity) + ' × ' + (item.name ? escapeHtml(item.name) : t(item.id))).join(' · ');
    const details = [record.serviceLevel, record.timing, record.urgency].filter(Boolean).map(key => t(key));
    if (record.bags) details.push(t('bags') + ' ' + number(record.bags));
    return '<article class="history-item"><div class="inline"><strong>' + t(record.type) + '</strong><span class="status">' + t(status) + '</span></div>' +
      '<small>' + date(record.created) + '</small>' +
      (items ? '<p>' + items + ' · ' + currency(record.total, record.currency) + '</p>' : '') +
      (details.length ? '<p>' + details.join(' · ') + '</p>' : '') +
      (record.notes ? '<p dir="auto">' + escapeHtml(record.notes) + '</p>' : '') + '</article>';
  }).join('') : '<p>' + t('empty') + '</p>') + '</aside>';
}

export function stepper(t, id, quantity, controls = {}) {
  const { low = false, high = false, remove = false, formatted = quantity } = controls;
  return '<div class="stepper"><button class="icon-btn" type="button" data-step="' + id + '" data-delta="-1" aria-label="' + t('minus') + '"' + (low ? ' disabled' : '') + '>' + icon('minus') + '</button>' +
    '<output data-count="' + id + '" aria-live="polite">' + formatted + '</output>' +
    '<button class="icon-btn" type="button" data-step="' + id + '" data-delta="1" aria-label="' + t('plus') + '"' + (high ? ' disabled' : '') + '>' + icon('plus') + '</button>' +
    (remove ? '<button class="icon-btn" type="button" data-step="' + id + '" data-delta="0" aria-label="' + t('remove') + '">' + icon('trash-2') + '</button>' : '') + '</div>';
}
