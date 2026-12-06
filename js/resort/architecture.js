import * as T from '../../assets/vendor/three.module.min.js';

const roomWidth = 12.8;
const roomDepth = 14;
const roomHeight = 5.25;
const wallThickness = .23;
const rightAngle = Math.PI / 2;

function architecturalCurves(kit) {
  const batches = new Map();
  const point = new T.Vector3();
  const normal = new T.Vector3();

  function add(geometry, material, x, y, z, yaw = 0, pitch = 0) {
    const positions = geometry.getAttribute('position');
    const normals = geometry.getAttribute('normal');
    const uvs = geometry.getAttribute('uv');
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, 0));
    const normalMatrix = new T.Matrix3().getNormalMatrix(matrix);
    matrix.setPosition(x, y, z);
    if (!batches.has(material)) batches.set(material, { position: [], normal: [], uv: [], index: [] });
    const batch = batches.get(material);
    const base = batch.position.length / 3;
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(matrix);
      normal.fromBufferAttribute(normals, i).applyMatrix3(normalMatrix);
      batch.position.push(point.x, point.y, point.z);
      batch.normal.push(normal.x, normal.y, normal.z);
      batch.uv.push(uvs.getX(i), uvs.getY(i));
    }
    const indices = geometry.getIndex();
    for (let i = 0; i < (indices?.count ?? positions.count); i++) {
      batch.index.push(base + (indices ? indices.getX(i) : i));
    }
    geometry.dispose();
  }

  function complete() {
    for (const [material, batch] of batches) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(batch.position, 3));
      geometry.setAttribute('normal', new T.Float32BufferAttribute(batch.normal, 3));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(batch.uv, 2));
      geometry.setIndex(batch.index);
      kit.mesh(geometry, material);
    }
  }

  return { add, complete };
}

function columnShaft(height, radius) {
  const profile = [
    [0, 1.31], [.017, 1.31], [.031, 1.22], [.053, 1.20], [.063, 1.12],
    [.081, 1.12], [.099, 1.02], [.135, 1], [.24, .99], [.43, .97],
    [.65, .92], [.84, .84], [.886, .84], [.898, .91], [.919, .93],
    [.935, 1.05], [.954, 1.06], [.974, 1.21], [1, 1.23]
  ];
  const sides = 84;
  const position = [];
  const uv = [];
  const indices = [];

  for (const [level, breadth] of profile) {
    const fluting = T.MathUtils.smoothstep(level, .08, .16) * (1 - T.MathUtils.smoothstep(level, .825, .9));
    for (let segment = 0; segment <= sides; segment++) {
      const angle = segment / sides * 2 * Math.PI;
      const groove = .115 * fluting * ((1 - Math.cos(angle * 14)) / 2);
      const width = radius * (breadth - groove);
      position.push(Math.cos(angle) * width, level * height, Math.sin(angle) * width);
      uv.push(segment / sides, level);
    }
  }

  for (let ring = 0; ring < profile.length - 1; ring++) {
    for (let segment = 0; segment < sides; segment++) {
      const lower = ring * (sides + 1) + segment;
      const upper = lower + sides + 1;
      indices.push(lower, upper, upper + 1, lower, upper + 1, lower + 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function column(kit, curves, x, z, height = 4.5, radius = .24, material = 'limestone') {
  const span = radius * 2.83;
  kit.box(material, x, .09, z, span, .18, span, 0, .033);
  curves.add(columnShaft(height - .32, radius), material, x, .16, z);
  kit.box(material, x, height - .075, z, span, .15, span, 0, .031);
}

function aperture(radius, spring, bottom = 0) {
  const path = new T.Shape();
  path.moveTo(-radius, bottom);
  path.lineTo(-radius, spring);
  path.absarc(0, spring, radius, Math.PI, 0, true);
  path.lineTo(radius, bottom);
  path.closePath();
  return path;
}

function carvedArch(radius, spring, trim, bottom = 0) {
  const outer = radius + trim;
  const path = new T.Shape();
  path.moveTo(-outer, bottom);
  path.lineTo(-outer, spring);
  path.absarc(0, spring, outer, Math.PI, 0, true);
  path.lineTo(outer, bottom);
  path.lineTo(radius, bottom);
  path.lineTo(radius, spring);
  path.absarc(0, spring, radius, 0, Math.PI, false);
  path.lineTo(-radius, bottom);
  path.closePath();
  return path;
}

function masonry(radius, spring, span, height) {
  const path = new T.Shape();
  path.moveTo(-span / 2, 0);
  path.lineTo(-radius, 0);
  path.lineTo(-radius, spring);
  path.absarc(0, spring, radius, Math.PI, 0, true);
  path.lineTo(radius, 0);
  path.lineTo(span / 2, 0);
  path.lineTo(span / 2, height);
  path.lineTo(-span / 2, height);
  path.closePath();
  return path;
}

function extrude(shape, depth, bevel = 0) {
  return new T.ExtrudeGeometry(shape, {
    depth, curveSegments: 24, bevelEnabled: bevel > 0,
    bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1
  }).translate(0, 0, -depth * .5);
}

function roundedMolding(curves, material, x, z, radius, spring, band, depth, yaw = 0, base = 0) {
  curves.add(extrude(carvedArch(radius, spring, band, base), depth, .010), material, x, 0, z, yaw);
}

function endWall(kit, curves, z, detailing = true) {
  const r = 1.76;
  const spring = 2.56;
  curves.add(extrude(masonry(r, spring, roomWidth, roomHeight), .31), 'plaster', 0, 0, z);
  roundedMolding(curves, 'marble', 0, z, r, spring, .27, .51);
  roundedMolding(curves, 'limestone', 0, z, r + .26, spring, .12, .43);
  roundedMolding(curves, 'gold', 0, z, r + .015, spring, .028, .537);
  for (const side of [-1, 1]) {
    kit.box('marble', side * 2.1, .12, z, .66, .24, .60, 0, .017);
    const span = 4.03;
    const center = side * 4.35;
    kit.box('limestone', center, .12, z, span, .24, .45);
    kit.box('marble', center, 4.91, z, span, .17, .46);
    if (!detailing) continue;
    const face = z === 0 ? z - .166 : z + .166;
    curves.add(extrude(aperture(.91, 2.69, 1.17), .036), 'wine', side * 4.21, 0, face);
    roundedMolding(curves, 'limestone', side * 4.21, face, .89, 2.69, .095, .084, 0, 1.15);
    kit.box('marble', side * 4.21, 1.17, face + (z === 0 ? -.055 : .055), 2.12, .09, .26, 0, .012);
  }
}

function windowArcade(kit, curves) {
  const wall = 6.37;
  const radius = 1.63;
  const spring = 2.82;
  const sill = .97;
  const length = roomDepth / 3;
  for (let i = 0; i < 3; i++) {
    const z = -(i + .5) * length;
    curves.add(extrude(masonry(radius, spring, length, roomHeight), wallThickness), 'plaster', wall, 0, z, -rightAngle);
    curves.add(extrude(aperture(radius - .018, spring, sill), .024), 'clearGlass', wall + .034, 0, z, -rightAngle);
    roundedMolding(curves, 'black', wall + .013, z, radius - .075, spring, .1, .17, -rightAngle, sill);
    roundedMolding(curves, 'limestone', wall - .152, z, radius + .048, spring, .15, .28, -rightAngle, sill - .065);
    kit.box('marble', wall, sill / 2, z, .42, sill, length);
    kit.box('marble', wall - .045, sill + .03, z, .56, .12, length, 0, .018);
    kit.box('black', wall, 2.79, z, .095, .049, radius * 2 - .09);
    kit.box('black', wall, sill + .103, z, .11, .083, radius * 2 - .10);
    for (const offset of [-.81, 0, .81]) {
      const high = spring + Math.sqrt(radius * radius - offset * offset) - .052;
      kit.box('black', wall, (high + sill) / 2, z + offset, .108, high - sill, offset === 0 ? .084 : .052);
    }
    if (i < 2) column(kit, curves, 6.10, -(i + 1) * length, 4.88, .22);
  }
}

function wallPanels(kit, curves, utility) {
  kit.box(utility ? 'white' : 'plaster', -6.37, roomHeight / 2, -roomDepth / 2, wallThickness, roomHeight, roomDepth);
  const seatWall = -6.217;
  kit.box('marble', seatWall, .56, -7, .085, 1.12, 13.96);
  kit.box('limestone', seatWall + .035, 1.11, -7, .115, .10, 13.96, 0, .011);
  kit.box('marble', seatWall + .036, .16, -7, .15, .24, 13.96, 0, .017);
  if (utility) {
    for (const y of [1.55, 1.98, 2.41]) kit.box('grout', seatWall + .046, y, -7, .008, .014, 13.95);
    return;
  }

  for (const z of [-1.28, -5.03, -8.97, -12.72]) {
    column(kit, curves, -6.05, z, 4.87, .215);
  }
  for (const z of [-3.24, -7, -10.77]) {
    const arch = .98;
    curves.add(extrude(aperture(arch, 2.94, 1.21), .022), 'wine', seatWall + .042, 0, z, rightAngle);
    roundedMolding(curves, 'limestone', seatWall + .054, z, arch - .02, 2.94, .106, .07, rightAngle, 1.17);
    kit.box('marble', seatWall + .086, 1.2, z, .32, .10, 2.21, 0, .018);
    wallSconce(kit, seatWall + .207, 2.63, z);
  }
}

function wallSconce(kit, x, y, z) {
  kit.cylinder('brass', x, y - .235, z, .09, .13, .07);
  kit.cylinder('lamp', x, y, z, .089, .105, .35);
  kit.cylinder('brass', x, y + .199, z, .10, .083, .05);
  for (const delta of [-.075, .075]) kit.box('brass', x - .034, y, z + delta, .035, .416, .023);
}

function marbleStrip(kit, x, z, width, depth, material = 'wine', level = .007) {
  kit.box(material, x, level, z, width, .012, depth);
}

function roomFloor(kit, utility, outdoor) {
  kit.box(outdoor ? 'limestone' : utility ? 'concrete' : 'floor', 0, -.083, -7, roomWidth, .166, roomDepth);
  if (utility) return;
  for (const sign of [-1, 1]) {
    marbleStrip(kit, sign * 5.79, -7, .115, roomDepth - .32);
    marbleStrip(kit, sign * 5.67, -7, .03, roomDepth - .32, 'gold');
    marbleStrip(kit, sign * 1.63, -7, .085, roomDepth - .32);
    marbleStrip(kit, sign * 1.742, -7, .023, roomDepth - .32, 'marble');
  }
  for (const z of [-.21, -13.79]) marbleStrip(kit, 0, z, 11.70, .09, 'wine', .011);
}

function ceiling(kit, curves, utility) {
  kit.box(utility ? 'white' : 'plaster', 0, roomHeight + .04, -7, roomWidth, .15, roomDepth);
  for (const sign of [-1, 1]) {
    kit.box('limestone', sign * 6.22, 4.98, -7, .34, .22, 13.99, 0, .025);
    kit.box('marble', sign * 6.12, 4.88, -7, .27, .10, 13.99, 0, .014);
    kit.box('plaster', sign * 5.48, 5.09, -7, .18, .14, 13.99);
    if (!utility) kit.box('lamp', sign * 5.60, 5.11, -7, .041, .028, 13.60);
  }
  for (const z of [-.20, -4.69, -9.31, -13.80]) {
    kit.box('limestone', 0, 5.015, z, 12.63, .194, .27, 0, .016);
    kit.box('plaster', 0, 4.934, z, 12.44, .086, .38, 0, .015);
  }
  if (utility) {
    for (const z of [-3.2, -7.1, -11.1]) {
      kit.box('black', 2.9, 4.94, z, 2.31, .14, .20, 0, .04);
      kit.box('lamp', 2.9, 4.857, z, 2.21, .05, .15, 0, .02);
      kit.point('#fff3df', 12, 9, 2.9, 4.6, z);
    }
    return;
  }
  for (const z of [-2.5, -7.0, -11.5]) {
    for (const x of [-4.3, 4.3]) {
      kit.cylinder('marble', x, 4.96, z, .116, .116, .051);
      kit.cylinder('lamp', x, 4.926, z, .079, .079, .028);
    }
  }
  for (const z of [-2.75, -7.45, -11.57]) {
    kit.cylinder('brass', 0, 5.015, z, .15, .15, .10);
    for (let i = 0; i < 3; i++) {
      const angle = i * 2 * Math.PI / 3;
      kit.cylinder('brass', Math.cos(angle) * .65, 4.55, z + Math.sin(angle) * .65, .010, .010, .77);
    }
    curves.add(new T.TorusGeometry(.68, .053, 9, 48), 'brass', 0, 4.175, z, 0, -rightAngle);
    curves.add(new T.TorusGeometry(.68, .027, 8, 48), 'lamp', 0, 4.139, z, 0, -rightAngle);
  }
  for (const z of [-3.0, -7.3, -11.2]) kit.point('#ffe4bb', 12, 9, 0, 3.87, z);
}

function openTerrace(kit, curves, key) {
  for (const side of [-1, 1]) {
    const x = side * 6.24;
    kit.box('limestone', x, .32, -7, .31, .64, 13.94);
    kit.box('marble', x, .67, -7, .48, .11, 13.94, 0, .022);
    for (const z of [-.32, -3.61, -7.1, -10.44, -13.61]) column(kit, curves, x, z, key === 'theatre' ? 4.26 : 3.49, .26);
    kit.box('limestone', x, key === 'theatre' ? 4.29 : 3.55, -7, .52, .20, 13.99, 0, .018);
    kit.box('marble', x, key === 'theatre' ? 4.44 : 3.7, -7, .63, .10, 13.99, 0, .021);
    if (key === 'theatre') {
      for (const z of [-2.03, -5.26, -8.86, -12.0]) {
        roundedMolding(curves, 'marble', x, z, 1.39, 2.80, .16, .30, rightAngle, .725);
      }
    }
  }
}

export function buildArchitecture(kit, key) {
  const curves = architecturalCurves(kit);
  const outdoor = key === 'theatre' || key === 'meditation';
  const utility = key === 'laundry' || key === 'maintenance';
  roomFloor(kit, utility, outdoor);
  endWall(kit, curves, 0, !utility);
  if (key === 'meditation') {
    kit.box('limestone', 0, .44, -13.85, roomWidth, .88, .23);
    kit.box('marble', 0, .91, -13.85, roomWidth, .11, .34, 0, .022);
  } else {
    endWall(kit, curves, -roomDepth, !utility);
  }
  if (outdoor) {
    openTerrace(kit, curves, key);
  } else {
    wallPanels(kit, curves, utility);
    if (utility) {
      kit.box('white', 6.37, roomHeight / 2, -7, wallThickness, roomHeight, roomDepth);
      kit.box('marble', 6.23, .37, -7, .12, .74, roomDepth);
    } else {
      windowArcade(kit, curves);
    }
    ceiling(kit, curves, utility);
  }
  curves.complete();
}

function passageSurfaces(kit, length) {
  const z = -length / 2;
  kit.box('floor', 0, -.081, z, 4, .162, length);
  kit.box('plaster', 0, 4.18, z, 4, .19, length);
}

function passageWall(kit, x, z, length, yaw = 0) {
  kit.box('plaster', x, 2.1, z, .22, 4.2, length, yaw);
  kit.box('marble', x, .49, z, .25, .98, length, yaw);
  kit.box('limestone', x, 1.003, z, .32, .080, length, yaw, .013);
  kit.box('marble', x, 3.992, z, .37, .149, length, yaw, .019);
}

export function buildPassage(kit, size) {
  const curves = architecturalCurves(kit);
  passageSurfaces(kit, size);
  for (const side of [-1, 1]) {
    passageWall(kit, side * 1.97, -size / 2, size);
    marbleStrip(kit, side * 1.62, -size / 2, .085, size, 'wine');
    kit.box('lamp', side * 1.83, 4.062, -size / 2, .026, .029, size - .12);
  }
  const archCount = Math.max(1, Math.floor(size / 3.7));
  for (let i = 0; i < archCount; i++) {
    const z = -(i + .5) * size / archCount;
    roundedMolding(curves, 'limestone', 0, z, 1.68, 2.44, .15, .32);
    roundedMolding(curves, 'marble', 0, z, 1.82, 2.44, .057, .246);
    kit.point('#ffdfb2', 7, 6, 0, 3.58, z);
  }
  curves.complete();
}

export function buildCorner(kit, turn) {
  const curves = architecturalCurves(kit);
  passageSurfaces(kit, 4);
  passageWall(kit, turn * 1.98, -2, 4);
  passageWall(kit, 0, -3.98, 4, rightAngle);
  curves.add(extrude(aperture(.97, 2.71, 1.15), .046), 'wine', 0, 0, -3.832);
  roundedMolding(curves, 'marble', 0, -3.82, .93, 2.71, .114, .111, 0, 1.15);
  kit.box('marble', 0, 1.15, -3.75, 2.25, .117, .35, 0, .02);
  for (const x of [-1.29, 1.29]) wallSconce(kit, x, 2.52, -3.73);
  curves.add(new T.RingGeometry(.92, .958, 64), 'wine', 0, .012, -2, 0, -rightAngle);
  curves.add(new T.RingGeometry(.804, .829, 64), 'gold', 0, .013, -2, 0, -rightAngle);
  kit.point('#ffdfb2', 9, 6, 0, 3.42, -2.09);
  curves.complete();
}
