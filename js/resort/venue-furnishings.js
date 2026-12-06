import * as T from '../../assets/vendor/three.module.min.js';

const halfPi = Math.PI / 2;
const up = new T.Vector3(0, 1, 0);

function span(kit, material, from, to, radius, endRadius = radius) {
  const start = new T.Vector3(...from);
  const end = new T.Vector3(...to);
  const delta = end.clone().sub(start);
  const center = start.addScaledVector(delta, .5);
  const mesh = kit.mesh(new T.CylinderGeometry(endRadius, radius, delta.length(), 8),
    material, center.x, center.y, center.z);
  mesh.quaternion.setFromUnitVectors(up, delta.normalize());
}

function lathe(kit, material, x, y, z, profile, segments = 32) {
  return kit.mesh(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), segments), material, x, y, z);
}

function column(kit, x, z, height, radius) {
  const { box, cylinder, mesh } = kit;
  box('limestone', x, .082, z, radius * 2.8, .164, radius * 2.8, 0, .024);
  cylinder('marble', x, .195, z, radius * 1.17, radius * 1.3, .082);
  cylinder('marble', x, .246, z, radius, radius * 1.22, .045);
  const shaft = new T.CylinderGeometry(radius * .82, radius, height - .46, 96, 1);
  const position = shaft.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const px = position.getX(i);
    const pz = position.getZ(i);
    const groove = 1 - .12 * Math.pow(.5 + .5 * Math.cos(16 * Math.atan2(pz, px)), 2);
    position.setX(i, px * groove);
    position.setZ(i, pz * groove);
  }
  shaft.computeVertexNormals();
  mesh(shaft, 'marble', x, height / 2, z);
  lathe(kit, 'marble', x, height - .25, z, [
    [radius * .81, 0], [radius * .94, .035], [radius * .93, .076],
    [radius * 1.1, .117], [radius * 1.21, .155]
  ]);
  box('limestone', x, height - .055, z, radius * 2.75, .13, radius * 2.75, 0, .025);
}

function arch(kit, material, x, spring, z, inner, outer, thickness) {
  const band = new T.Shape();
  band.moveTo(outer, 0);
  band.absarc(0, 0, outer, 0, Math.PI, false);
  band.lineTo(-inner, 0);
  band.absarc(0, 0, inner, Math.PI, 0, true);
  band.closePath();
  const geometry = new T.ExtrudeGeometry(band, { depth: thickness, bevelEnabled: false, curveSegments: 30 });
  kit.mesh(geometry, material, x, spring, z, -halfPi);
}

function lantern(kit, x, y, z, size = 1) {
  const h = .38 * size;
  const w = .22 * size;
  kit.box('brass', x, y + .02 * size, z, w * 1.12, .045 * size, w * 1.12, 0, .012 * size);
  kit.box('clearGlass', x, y + h * .47, z, w * .94, h * .8, w * .94, 0, .006 * size);
  for (const dx of [-.5, .5]) {
    for (const dz of [-.5, .5]) {
      kit.box('brass', x + dx * w, y + h * .47, z + dz * w, .019 * size, h * .92, .019 * size);
    }
  }
  kit.box('brass', x, y + h * .94, z, w * 1.12, .028 * size, w * 1.12, 0, .013 * size);
  const roof = new T.CylinderGeometry(.055 * size, w * .74, .09 * size, 4);
  kit.mesh(roof, 'brass', x, y + h + .037 * size, z, Math.PI / 4);
  kit.cylinder('lamp', x, y + h * .37, z, .043 * size, .051 * size, .145 * size);
}

function leafCluster(kit) {
  const template = new T.SphereGeometry(1, 8, 5);
  const position = template.attributes.position;
  const normal = template.attributes.normal;
  const uv = template.attributes.uv;
  const batches = new Map();
  const transform = new T.Object3D();
  const normalMatrix = new T.Matrix3();
  const vertex = new T.Vector3();
  return {
    add(material, x, y, z, yaw, pitch, sx, sy, sz) {
      if (!batches.has(material)) batches.set(material, { position: [], normal: [], uv: [], index: [] });
      const batch = batches.get(material);
      const offset = batch.position.length / 3;
      transform.position.set(x, y, z);
      transform.rotation.set(pitch, yaw, 0);
      transform.scale.set(sx, sy, sz);
      transform.updateMatrix();
      normalMatrix.getNormalMatrix(transform.matrix);
      for (let i = 0; i < position.count; i++) {
        vertex.fromBufferAttribute(position, i).applyMatrix4(transform.matrix);
        batch.position.push(vertex.x, vertex.y, vertex.z);
        vertex.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
        batch.normal.push(vertex.x, vertex.y, vertex.z);
        batch.uv.push(uv.getX(i), uv.getY(i));
      }
      for (const index of template.index.array) batch.index.push(index + offset);
    },
    complete() {
      for (const [material, batch] of batches) {
        const geometry = new T.BufferGeometry();
        geometry.setAttribute('position', new T.Float32BufferAttribute(batch.position, 3));
        geometry.setAttribute('normal', new T.Float32BufferAttribute(batch.normal, 3));
        geometry.setAttribute('uv', new T.Float32BufferAttribute(batch.uv, 2));
        geometry.setIndex(batch.index);
        kit.mesh(geometry, material);
      }
      template.dispose();
    }
  };
}

function leaves(kit, x, z, height, flowers = false) {
  const radius = height * .245;
  lathe(kit, flowers ? 'terracotta' : 'ceramic', x, .02, z, [
    [radius * .52, 0], [radius * .61, .035], [radius * .93, height * .12], [radius, height * .24],
    [radius * .92, height * .27], [radius * .97, height * .29], [radius * 1.03, height * .285],
    [radius * .90, height * .26], [radius * .88, height * .20]
  ]);
  kit.cylinder('darkWood', x, height * .24, z, radius * .9, radius * .88, .045);
  const crown = leafCluster(kit);
  span(kit, 'wood', [x, height * .25, z], [x + .06, height * .79, z], height * .026, height * .014);
  for (let branch = 0; branch < 6; branch++) {
    const azimuth = branch * 2.4 + z;
    const spread = height * (.21 + .04 * Math.sin(branch));
    const endX = x + Math.cos(azimuth) * spread;
    const endZ = z + Math.sin(azimuth) * spread;
    const endY = height * (.67 + branch * .065);
    span(kit, 'wood', [x + .03, height * (.48 + branch * .036), z], [endX, endY, endZ], height * .009, height * .004);
    for (let i = 0; i < 5; i++) {
      const angle = azimuth + i * 2.38;
      const lx = endX + Math.cos(angle) * height * .09;
      const lz = endZ + Math.sin(angle) * height * .088;
      const ly = endY + height * .044 * Math.sin(i * 2);
      crown.add(i % 2 ? 'foliage' : 'leaf', lx, ly, lz, angle, .28 * Math.cos(i), height * .1, height * .036, height * .067);
      if (flowers && (i + branch) % 3 === 0) {
        crown.add('wine', lx, ly + height * .031, lz, angle + .4, 0, height * .074, height * .039, height * .069);
      }
    }
  }
  crown.complete();
}

function maintenance(kit) {
  const { box, cylinder, mesh, point } = kit;
  const workshops = [-7.25, -8.36, -9.47, -10.58];
  for (const z of workshops) {
    box('wine', 5.41, .53, z, 1.05, .87, 1.08, 0, .03);
    box('black', 5.36, .083, z, .85, .14, 1.03);
    for (const y of [.33, .55, .77]) {
      box('velvet', 4.865, y, z, .048, .195, 1.012, 0, .022);
      span(kit, 'brass', [4.809, y + .025, z - .24], [4.809, y + .025, z + .24], .019);
      for (const dz of [-.22, .22]) box('brass', 4.839, y + .025, z + dz, .063, .034, .045, 0, .008);
    }
  }
  box('marble', 5.38, 1.01, -8.915, 1.24, .13, 4.59, 0, .034);
  box('plaster', 5.994, 1.105, -8.915, .05, .105, 4.55, 0, .012);
  box('darkWood', 5.98, 2.04, -8.91, .23, 1.54, 4.38, 0, .04);
  box('wine', 5.848, 2.04, -8.91, .06, 1.36, 4.15, 0, .027);
  const pegPositions = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 20; col++) {
      const y = 1.46 + row * .168;
      const z = -10.835 + col * .2015;
      for (let edge = 0; edge < 8; edge++) {
        const a = edge * Math.PI / 4;
        const b = (edge + 1) * Math.PI / 4;
        pegPositions.push(5.814, y, z,
          5.814, y + Math.cos(b) * .013, z + Math.sin(b) * .013,
          5.814, y + Math.cos(a) * .013, z + Math.sin(a) * .013);
      }
    }
  }
  const pegs = new T.BufferGeometry();
  pegs.setAttribute('position', new T.Float32BufferAttribute(pegPositions, 3));
  pegs.computeVertexNormals();
  mesh(pegs, 'darkWood');

  for (let i = 0; i < 7; i++) {
    const z = -10.56 + i * .245;
    const length = .47 - i * .025;
    span(kit, 'steel', [5.768, 2.19 - length, z], [5.768, 2.19, z], .023 - i * .001);
    const wrench = new T.TorusGeometry(.052 - i * .002, .013, 8, 17, 1.55 * Math.PI);
    const head = mesh(wrench, 'steel', 5.768, 2.216, z, -halfPi);
    head.rotateZ(Math.PI * .48);
    cylinder('steel', 5.768, 2.18 - length, z, .037 - i * .001, .037 - i * .001, .022, 0, 0);
  }
  for (let i = 0; i < 6; i++) {
    const z = -8.74 + i * .226;
    cylinder('steel', 5.746, 2.205, z, .011, .014, .29 + (i % 2) * .06);
    cylinder(i % 2 ? 'velvet' : 'wood', 5.746, 1.969, z, .032, .042, .17);
    cylinder('brass', 5.746, 2.063, z, .034, .034, .023);
  }
  box('steel', 5.729, 2.48, -8.36, .045, .087, .75, 0, .022);
  box('wine', 5.7, 2.48, -8.36, .015, .03, .24, 0, .006);
  span(kit, 'wood', [5.734, 1.75, -7.38], [5.734, 2.38, -7.63], .041);
  box('steel', 5.731, 2.405, -7.66, .096, .116, .284, 0, .029);

  box('wood', 5.47, 1.087, -8.20, .57, .026, .78, 0, .018);
  const vice = [
    ['steel', 4.97, 1.09, -10.42, .32, .08, .43],
    ['wine', 4.97, 1.17, -10.42, .25, .12, .31],
    ['steel', 4.84, 1.27, -10.42, .085, .14, .31],
    ['steel', 5.04, 1.27, -10.42, .085, .14, .31]
  ];
  vice.forEach(([material, x, y, z, w, h, d]) => box(material, x, y, z, w, h, d, 0, .026));
  span(kit, 'steel', [4.785, 1.18, -10.61], [4.785, 1.18, -10.25], .018);
  for (let i = 0; i < 3; i++) {
    cylinder('brass', 5.48 + .14 * (i % 2), 1.17, -7.16 - .18 * i, .052, .059, .175 + .027 * i);
  }
  // A separate work island leaves the central aisle and the laundry access clear.
  for (const z of [-7.24, -9.6]) {
    for (const x of [-4.87, -3.48]) box('darkWood', x, .43, z, .15, .86, .16, 0, .026);
  }
  box('wine', -4.17, .21, -8.42, 1.47, .065, 2.24, 0, .025);
  box('wood', -4.17, .905, -8.42, 1.77, .14, 2.66, 0, .043);
  box('steel', -4.07, .985, -8.01, .73, .035, .93, 0, .025);
  point('#ffe6bb', 11, 7, 4.65, 3.25, -8.9);
}

function towel(kit, x, y, z, width, depth, material = 'linen') {
  kit.box(material, x, y, z, width, .11, depth, 0, .045);
  for (const fold of [-.041, .041]) kit.box('linenDark', x, y + fold, z + depth * .495, width * .84, .009, .008, 0, .004);
}

function laundry(kit) {
  const { box, cylinder, mesh, point } = kit;
  for (const z of [-7.05, -8.55, -10.05]) {
    box('white', 5.39, .683, z, 1.19, 1.34, 1.38, 0, .075);
    box('steel', 4.782, .72, z, .078, 1.16, 1.29, 0, .058);
    box('black', 4.736, 1.155, z + .145, .031, .161, .65, 0, .018);
    box('screen', 4.716, 1.157, z + .16, .014, .075, .296, 0, .008);
    const hub = new T.CylinderGeometry(.084, .084, .047, 24);
    mesh(hub, 'steel', 4.71, 1.155, z - .341, 0, 0, halfPi);
    const porthole = new T.CylinderGeometry(.385, .385, .055, 40);
    mesh(porthole, 'black', 4.715, .63, z, 0, 0, halfPi);
    const ring = new T.TorusGeometry(.402, .038, 10, 42);
    mesh(ring, 'steel', 4.682, .63, z, -halfPi);
    mesh(new T.TorusGeometry(.342, .013, 8, 36), 'brass', 4.676, .63, z, -halfPi);
    mesh(new T.SphereGeometry(.35, 32, 16), 'glass', 4.72, .63, z).scale.x = .23;
    box('steel', 4.658, .65, z + .382, .088, .122, .07, 0, .018);
  }
  box('marble', 5.39, 1.42, -8.55, 1.34, .115, 4.62, 0, .038);
  for (const x of [4.82, 5.87]) {
    box('wine', x, 2.11, -8.55, .072, .107, 4.51, 0, .02);
  }
  for (const z of [-10.78, -9.22, -7.86, -6.33]) {
    box('wine', 5.31, 2.5, z, .98, .83, .081, 0, .021);
  }
  for (const y of [2.13, 2.63, 2.89]) {
    box('wood', 5.32, y, -8.55, .95, .071, 4.52, 0, .024);
    if (y > 2.7) continue;
    for (const z of [-10.41, -9.73, -8.92, -8.26, -7.5, -6.83]) {
      for (let fold = 0; fold < (y > 2.4 ? 1 : 3); fold++) {
        towel(kit, 5.27, y + .09 + fold * .095, z, .68, .45, fold % 2 ? 'white' : 'linen');
      }
    }
  }
  box('wine', 2.89, .51, -9.61, 1.59, .84, 2.12, 0, .038);
  box('darkWood', 2.87, .085, -9.61, 1.43, .16, 1.99, 0, .022);
  box('marble', 2.89, .999, -9.61, 1.76, .142, 2.26, 0, .048);
  for (const x of [2.56, 3.14]) {
    for (let i = 0; i < 3; i++) towel(kit, x, 1.125 + i * .102, -9.49, .54, .67, i % 2 ? 'linen' : 'white');
  }
  for (const x of [2.52, 3.26]) {
    span(kit, 'brass', [x - .17, .73, -8.525], [x + .17, .73, -8.525], .016);
  }
  for (const [x, z] of [[-3.13, -7.2], [-4.39, -7.85]]) {
    lathe(kit, 'linenDark', x, .09, z, [[.25, 0], [.34, .12], [.38, .68], [.36, .72], [.33, .7], [.34, .66]]);
    const weaving = new T.TorusGeometry(.365, .016, 8, 28);
    mesh(weaving, 'wood', x, .79, z, 0, -halfPi);
    for (let i = 0; i < 3; i++) {
      cylinder('brass', x, .21 + i * .18, z, .3 + i * .03, .3 + i * .03, .012);
    }
    towel(kit, x + .12, .72, z, .45, .46);
  }
  point('#fff0dd', 9, 7, 4.25, 3.05, -8.6);
}

function curvedBench(kit, x, z, inner, outer, start, end, height, material) {
  const slab = new T.Shape();
  const mark = (radius, angle, first) => {
    const a = -Math.cos(angle) * radius;
    const b = -Math.sin(angle) * radius;
    if (first) slab.moveTo(a, b);
    else slab.lineTo(a, b);
  };
  const divisions = 22;
  for (let i = 0; i <= divisions; i++) mark(outer, T.MathUtils.lerp(start, end, i / divisions), !i);
  for (let i = divisions; i >= 0; i--) mark(inner, T.MathUtils.lerp(start, end, i / divisions), false);
  slab.closePath();
  const geometry = new T.ExtrudeGeometry(slab, { depth: height, bevelEnabled: false });
  kit.mesh(geometry, material, x, 0, z, 0, -halfPi);
}

function banner(kit, x, y, z, width, height) {
  const geometry = new T.PlaneGeometry(width, height, 14, 10);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / width + .5;
    const v = position.getY(i) / height + .5;
    position.setZ(i, .024 * Math.sin(u * Math.PI * 7) * (.3 + .7 * (1 - v)));
    position.setY(i, position.getY(i) + (1 - v) * .155 * (2 * Math.abs(u - .5)));
  }
  geometry.computeVertexNormals();
  kit.mesh(geometry, 'velvet', x, y, z, -halfPi);
  span(kit, 'gold', [x - .01, y + height / 2 + .035, z - width * .63], [x - .01, y + height / 2 + .035, z + width * .63], .023);
  const wreath = new T.TorusGeometry(width * .16, .009, 6, 20, Math.PI * 1.66);
  const ornament = kit.mesh(wreath, 'gold', x - .033, y + .06, z, -halfPi);
  ornament.rotateZ(Math.PI * .66);
}

function theatre(kit) {
  const { box, cylinder, mesh, point } = kit;
  const x = 4.60;
  const z = -8.91;
  cylinder('limestone', x, .161, z, 1.51, 1.57, .32);
  cylinder('marble', x, .328, z, 1.49, 1.50, .054);
  cylinder('floor', x, .358, z, 1.42, 1.43, .022);
  mesh(new T.TorusGeometry(1.46, .014, 8, 96), 'gold', x, .373, z, 0, -halfPi);
  for (let row = 0; row < 3; row++) {
    const inner = 1.79 + row * .412;
    const outer = inner + .4;
    const rise = .19 + row * .155;
    for (const [a, b] of [[-.98, -.16], [.16, .98]]) {
      curvedBench(kit, x, z, inner, outer, a, b, rise, 'limestone');
    }
    for (const angle of [-.85, -.6, -.35, .35, .6, .85]) {
      const r = (inner + outer) * .5;
      const px = x - Math.cos(angle) * r;
      const pz = z + Math.sin(angle) * r;
      box(row === 1 ? 'velvet' : 'linen', px, rise + .054, pz, .24, .099, .42, angle, .043);
    }
    box('marble', x - outer + .19, rise * .5, z, .396, rise, .65 + row * .12, 0, .014);
    if (row > 0) {
      for (const sign of [-1, 1]) lantern(kit, x - outer + .12, rise, z + sign * (.47 + row * .035), .65);
    }
  }
  const colX = 5.52;
  for (const dz of [-1.5, 1.5]) column(kit, colX, z + dz, 2.86, .178);
  arch(kit, 'marble', colX + .10, 2.81, z, 1.35, 1.67, .29);
  arch(kit, 'limestone', colX - .21, 2.81, z, 1.48, 1.63, .054);
  arch(kit, 'gold', colX - .27, 2.81, z, 1.364, 1.389, .021);
  for (const side of [-1, 1]) {
    const middle = z + side * 2.63;
    column(kit, colX, z + side * 3.23, 2.43, .137);
    column(kit, colX, z + side * 2.03, 2.43, .137);
    arch(kit, 'limestone', colX + .06, 2.37, middle, .49, .66, .22);
    box('marble', colX, 2.45, z + side * 1.75, .32, .16, .56, 0, .025);
    banner(kit, colX - .26, 1.50, z + side * 1.78, .415, 1.43);
    lantern(kit, 3.9, .36, z + side * 1.01, .86);
    leaves(kit, 4.87, z + side * 2.49, .88, true);
    point('#ffc486', 7, 5, colX - .57, 1.19, z + side * 1.17);
  }
  // Damp water-side lamps reflect beneath the arches and define the stage aperture.
  for (const offset of [-.89, .89]) lantern(kit, 5.77, .36, z + offset, .75);
  box('linen', 5.40, .574, z, .468, .42, .46, 0, .062);
  cylinder('brass', 5.40, .805, z, .31, .31, .046);
  point('#ffe1b3', 15, 7, 3.82, 2.47, z);
}

function canopy(kit, x, y, z, width, depth) {
  const cloth = new T.PlaneGeometry(width, depth, 16, 10);
  cloth.rotateX(halfPi);
  const position = cloth.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / width + .5;
    const v = position.getZ(i) / depth + .5;
    position.setY(i, -.19 * Math.sin(Math.PI * u) * (.86 + .14 * Math.sin(v * 8)));
  }
  cloth.computeVertexNormals();
  kit.mesh(cloth, 'linen', x, y, z);
}

function meditation(kit) {
  const { box, cylinder, mesh, point } = kit;
  const x = 3.98;
  const z = -9.08;
  box('limestone', x, .112, z, 4.15, .224, 4.75, 0, .088);
  box('marble', 1.77, .057, z, .59, .114, 3.30, 0, .042);
  for (const px of [2.16, 5.80]) {
    for (const pz of [-11.22, -6.94]) column(kit, px, pz, 2.84, .165);
    box('limestone', px, 3.02, z, .255, .248, 4.60, 0, .028);
    box('marble', px, 3.157, z, .319, .062, 4.72, 0, .02);
  }
  for (const pz of [-11.24, -6.92]) {
    box('limestone', x, 3.02, pz, 3.94, .248, .26, 0, .027);
    box('marble', x, 3.15, pz, 4.08, .063, .325, 0, .023);
  }
  for (let i = 0; i < 9; i++) box('wood', x, 3.267, -11.18 + i * .523, 3.94, .12, .092, 0, .016);
  for (const pz of [-10.19, -8.56]) canopy(kit, x, 3.175, pz, 3.56, 1.06);

  for (const [px, pz, angle] of [[3.1, -7.62, -.12], [3.03, -9.16, -.1], [3.22, -10.61, .11], [4.53, -7.28, .17], [4.77, -10.66, -.2]]) {
    box('carpet', px, .245, pz, .85, .044, 1.32, angle, .033);
    box('linenDark', px, .275, pz, .76, .028, 1.22, angle, .024);
    box('linen', px - .07, .353, pz - .25, .57, .14, .57, angle, .068);
    box('velvet', px - .055, .413, pz - .25, .59, .075, .58, angle, .036);
  }
  cylinder('wood', 5.24, .51, -9.0, .44, .39, .56);
  cylinder('marble', 5.24, .816, -9.0, .57, .54, .086);
  lathe(kit, 'brass', 5.24, .863, -9.0, [[.09, 0], [.101, .027], [.151, .051], [.177, .105], [.17, .121], [.156, .108], [.135, .063], [.064, .024]]);
  span(kit, 'wood', [5.35, .88, -9.19], [5.62, .89, -9.04], .026, .023);
  lantern(kit, 5.77, .225, -9.47, .82);
  lantern(kit, 4.83, .23, -9.66, .61);
  for (const [px, pz, size] of [[5.77, -10.8, 1.19], [5.72, -7.36, .85], [2.43, -10.92, .78]]) {
    leaves(kit, px, pz, size, true);
  }
  for (const pz of [-7.08, -11.08]) {
    const branch = new T.CatmullRomCurve3([
      new T.Vector3(5.69, 1.3, pz), new T.Vector3(5.82, 2.43, pz),
      new T.Vector3(5.50, 3.12, pz + .15), new T.Vector3(4.76, 3.18, pz + .23)
    ]);
    mesh(new T.TubeGeometry(branch, 22, .023, 7, false), 'wood');
    const vine = leafCluster(kit);
    for (let i = 1; i < 17; i++) {
      const at = branch.getPoint(.32 + i * .037);
      vine.add(i % 3 ? 'foliage' : 'wine', at.x + Math.sin(i * 2.4) * .12, at.y + .095, at.z + Math.cos(i * 2.4) * .17, i * .8, 0, .11, .057, .116);
    }
    vine.complete();
  }
  point('#ffdbab', 6, 5.5, 5.4, 2.0, -9.16);
}

const venues = { maintenance, laundry, theatre, meditation };

export function furnishVenue(kit, key) {
  venues[key]?.(kit);
}
