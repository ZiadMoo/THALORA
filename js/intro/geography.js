export const destination = {
  // Area framing. The 241 km road marker does not establish a property pin.
  region: { lat: 31.2, lon: 27.65 },
  property: null // Supply { lat, lon } once a verified property pin is available.
};

export const globeImages = {
  day: 'assets/intro/earth-day.webp',
  dayMobile: 'assets/intro/earth.jpg',
  night: 'assets/intro/earth-night.jpg',
  clouds: 'assets/intro/earth-clouds.webp',
  detail: 'assets/intro/earth-detail.webp'
};
export const coastImage = 'assets/intro/north-coast.jpg';

export const coastalStops = [
  { key: 'alamein', lat: 30.83007, lon: 28.95502 },
  { key: 'abdel', lat: 30.96515, lon: 28.74325 },
  { key: 'sidi', ...destination.region, regional: true }
];

// Each image is an EPSG:4326 rectangle, ordered from broad coverage to local detail.
export const atlasTiles = [
  { name: 'africa', bounds: [-30, -4, 68, 57], enter: 0 },
  { name: 'north-africa', bounds: [-7, 12, 50, 44], enter: 4.65 },
  { name: 'egypt', bounds: [20, 20, 40, 37], enter: 5.8 },
  { name: 'west-coast', bounds: [26.6, 30.3, 29.65, 31.85], enter: 8 },
  { name: 'alamein', bounds: [28.29, 30.57, 29.30, 31.34], enter: 9.7 },
  { name: 'heneish', bounds: [27.25, 30.99, 28.04, 31.46], enter: 14.8 }
];

// Geographic extent of the local North Coast image (west, south, east, north).
const coastBounds = { west: 26.9, south: 30.65, east: 28.35, north: 31.72 };

export function coastFocus({ lat, lon }) {
  const { west, south, east, north } = coastBounds;
  const percent = fraction => (Math.min(1, Math.max(0, fraction)) * 100).toFixed(1) + '%';
  return percent((lon - west) / (east - west)) + ' ' + percent((north - lat) / (north - south));
}

export function coordinates(lat, lon) {
  const phi = lat * Math.PI / 180;
  const theta = lon * Math.PI / 180;
  return [Math.cos(phi) * Math.cos(theta), Math.sin(phi), -Math.cos(phi) * Math.sin(theta)];
}
