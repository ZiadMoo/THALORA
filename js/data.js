// Demo credentials. Replace the auth adapter when connecting the existing backend.
export const accounts = {
  TH1: '11111',
  TH2: '22222',
  TH3: '33333',
  TH4: '44444',
  TH5: '55555',
  TH6: '66666',
  TH7: '77777',
  TH8: '88888',
  TH9: '99999',
  TH10: '1010101010'
};

export const services = [
  ['reception', 'concierge-bell'], ['housekeeping', 'sparkles'],
  ['dining', 'utensils'], ['bell', 'luggage'], ['maintenance', 'wrench'],
  ['laundry', 'shirt'], ['devices', 'sliders-horizontal'], ['theatre', 'drama'], ['meditation', 'flower-2']
];

export const requestTypes = {
  reception: { wakeUp: 'alarm-clock', transfer: 'car', lateCheckout: 'clock', keyCard: 'key-round', restaurantTable: 'utensils', excursions: 'map', expressCheckout: 'credit-card', general: 'message-circle' },
  housekeeping: { cleaning: 'sparkles', towels: 'bath', pillows: 'bed', sheets: 'bed-double', toiletries: 'droplets', turndown: 'moon', minibar: 'cup-soda', other: 'circle-help' },
  bell: { pickup: 'arrow-up-from-line', delivery: 'arrow-down-to-line', storeBags: 'archive', carBags: 'car', moveBags: 'luggage' },
  maintenance: { ac: 'wind', plumbing: 'droplet', lighting: 'lightbulb', entertainment: 'tv', lock: 'door-closed', wifi: 'wifi', other: 'circle-help' }
};

export const requestTimes = ['rightNow', 'halfHour', 'oneHour', 'thisEvening'];
export const urgencies = ['convenient', 'urgent'];
export const laundryServices = { regular: 'clock', express: 'zap', dryClean: 'sparkles' };
export const climateModes = ['cool', 'heat', 'autoMode', 'fan'];
export const fanSpeeds = ['low', 'medium', 'high'];

export { menu } from './restaurant-menu.js';

export const laundry = [{ id: 'shirt', price: 5 }, { id: 'tshirt', price: 4 }, { id: 'trousers', price: 6 }, { id: 'dress', price: 9 }, { id: 'suit', price: 14 }, { id: 'swimwear', price: 4 }];

// Sample weekly program. Days are numbered Monday (1) to Sunday (7).
export const schedule = [
  { id: 'strings', section: 'theatre', day: 1, time: '19:30', duration: 60, capacity: 30 },
  { id: 'myths', section: 'theatre', day: 3, time: '20:00', duration: 50, capacity: 24 },
  { id: 'cinema', section: 'theatre', day: 6, time: '20:30', duration: 90, capacity: 36 },
  { id: 'sunrise', section: 'meditation', day: 1, time: '07:00', duration: 30, capacity: 10 },
  { id: 'breath', section: 'meditation', day: 4, time: '17:00', duration: 45, capacity: 12 },
  { id: 'sound', section: 'meditation', day: 6, time: '18:00', duration: 45, capacity: 14 }
];
