const prefix = 'thalora:';

function read(storage, key, fallback) {
  try {
    return JSON.parse(storage.getItem(prefix + key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(storage, key, value) {
  storage.setItem(prefix + key, JSON.stringify(value));
}

export const preferences = {
  get language() { return read(localStorage, 'language', 'en'); },
  set language(value) { write(localStorage, 'language', value); }
};

export const session = {
  get room() { return read(sessionStorage, 'room', null); },
  set room(value) { write(sessionStorage, 'room', value); }
};

export function getRoom(room) {
  return read(localStorage, 'room:' + room, {
    requests: [], devices: { curtains: false, light: true, brightness: 65, ac: true, temperature: 23 }
  });
}

export function updateRoom(room, change) {
  const state = getRoom(room);
  change(state);
  write(localStorage, 'room:' + room, state);
}

export function guestReservations() {
  return read(localStorage, 'reservations', []);
}

export function reserve(room, id, capacity, time) {
  const reservations = guestReservations();
  const sessionBookings = reservations.filter(booking => booking.id === id);
  if (sessionBookings.some(booking => booking.room === room)) return 'already';
  if (sessionBookings.length >= capacity) return 'full';
  write(localStorage, 'reservations', [...reservations, { room, id, time }]);
  return 'reserved';
}
