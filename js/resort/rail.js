import * as T from '../../assets/vendor/three.module.min.js';

export const roomKeys = ['reception', 'bell', 'language', 'housekeeping', 'dining', 'devices', 'maintenance', 'laundry', 'theatre', 'meditation'];
const turnAfter = { bell: 1, housekeeping: -1, devices: -1, laundry: 1 };
const depth = 14;
const radius = 2;

export function buildRoute() {
  const elements = [];
  const rooms = new Map();
  const path = new T.CurvePath();
  const origin = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  const eye = 1.64;
  let yaw = 0;
  let length = 0;

  function at(x, y, z) {
    return new T.Vector3(x, y, z).applyAxisAngle(up, yaw).add(origin);
  }

  function add(curve) {
    path.add(curve);
    length += curve.getLength();
  }

  function line(z1, z2) {
    add(new T.LineCurve3(at(0, eye, z1), at(0, eye, z2)));
  }

  function element(type, options) {
    const record = { type, position: origin.clone(), yaw, from: length, ...options };
    elements.push(record);
    return record;
  }

  function passage(size) {
    const hall = element('passage', { size });
    line(0, -size);
    hall.to = length;
    origin.copy(at(0, 0, -size));
  }

  for (const [index, key] of roomKeys.entries()) {
    const room = element('room', { key });
    rooms.set(key, room);
    const z0 = index === 0 ? -1.55 : 0;
    add(new T.CubicBezierCurve3(at(0, eye, z0), at(0, eye, z0 - 1.1), at(-.35, eye, -3.8), at(-.35, eye, -5.05)));
    room.stop = length;
    const end = key === 'meditation' ? -8.2 : -depth;
    add(new T.CubicBezierCurve3(at(-.35, eye, -5.05), at(-.35, eye, -6.9), at(0, eye, end + 1.3), at(0, eye, end)));
    room.to = length;
    origin.copy(at(0, 0, -depth));
    if (key === 'meditation') break;

    const turn = turnAfter[key];
    if (!turn) {
      passage(key === 'theatre' ? 5 : 4);
      continue;
    }
    passage(3.6);
    const corner = element('corner', { turn });
    const handle = radius * .5522847;
    add(new T.CubicBezierCurve3(
      at(0, eye, 0), at(0, eye, -handle),
      at(-turn * (radius - handle), eye, -radius), at(-turn * radius, eye, -radius)
    ));
    corner.to = length;
    origin.copy(at(-turn * radius, 0, -radius));
    yaw += turn * Math.PI / 2;
    passage(5.1);
  }
  path.updateArcLengths();
  return { elements, rooms, path, length };
}

export function chapterRail(stops) {
  const slopes = stops.map((stop, index) => {
    if (index === 0 || index === stops.length - 1) return 0;
    const a = stop - stops[index - 1];
    const b = stops[index + 1] - stop;
    return 2 * a * b / (a + b);
  });
  return progress => {
    const index = Math.min(stops.length - 2, Math.max(0, Math.floor(progress)));
    const t = T.MathUtils.clamp(progress - index, 0, 1);
    const square = t * t;
    const cube = square * t;
    return (2 * cube - 3 * square + 1) * stops[index] + (cube - 2 * square + t) * slopes[index]
      + (-2 * cube + 3 * square) * stops[index + 1] + (cube - square) * slopes[index + 1];
  };
}
