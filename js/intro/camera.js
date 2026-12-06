import { destination } from './geography.js';

const aim = destination.property ?? destination.region;
// Time, latitude, longitude, and vertical field of view in geographic degrees.
const stops = [
  [4.2, 25.8, 18.8, 31],
  [5.55, 28.1, 25.0, 22],
  [6.75, 27.85, 29.3, 13.8],
  [7.55, 29.8, 30.46, 7],
  [8.65, 30.66, 29.19, 2.60],
  [10.4, 30.902, 28.98, .55],
  [11.6, 30.963, 28.81, .40],
  [12.4, 31.005, 28.712, .44],
  [13.55, 31.02, 28.37, .64],
  [14.55, 31.16, 27.99, .54],
  [15.45, 31.18, 27.745, .385],
  [16.55, 31.205, 27.646, .245],
  [18.9, aim.lat, aim.lon, destination.property ? .12 : .185]
].map(([time, lat, lon, span]) => ({ time, lat, lon, zoom: Math.log(span) }));

function slope(a, b, key) {
  return (b[key] - a[key]) / (b.time - a.time);
}

function tangent(i, key) {
  if (i === 0 || i === stops.length - 1) return 0;
  const left = slope(stops[i - 1], stops[i], key);
  const right = slope(stops[i], stops[i + 1], key);
  return left * right > 0 ? 2 * left * right / (left + right) : 0;
}

export function atlasCamera(time) {
  const i = stops.findIndex((stop, index) => index + 1 < stops.length && time < stops[index + 1].time);
  if (i < 0) {
    const last = stops.at(-1);
    return { lat: last.lat, lon: last.lon, span: Math.exp(last.zoom) };
  }
  const a = stops[i], b = stops[i + 1];
  const duration = b.time - a.time;
  const t = Math.max(0, (time - a.time) / duration);
  function sample(key) {
    const square = t * t, cube = square * t;
    return (2 * cube - 3 * square + 1) * a[key] + (-2 * cube + 3 * square) * b[key]
      + (cube - 2 * square + t) * duration * tangent(i, key)
      + (cube - square) * duration * tangent(i + 1, key);
  }
  return { lat: sample('lat'), lon: sample('lon'), span: Math.exp(sample('zoom')) };
}
