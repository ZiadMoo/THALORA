import * as T from '../../assets/vendor/three.module.min.js';

function sofa(kit, x, z, width, yaw = 0, cover = 'linen') {
  const { box, cylinder } = kit;
  const rotate = (dx, dz) => [x + Math.cos(yaw) * dx + Math.sin(yaw) * dz, z - Math.sin(yaw) * dx + Math.cos(yaw) * dz];
  const pad = (material, dx, y, dz, w, h, d, radius) => {
    const [px, pz] = rotate(dx, dz);
    box(material, px, y, pz, w, h, d, yaw, radius);
  };

  pad('darkWood', 0, .12, 0, width - .14, .13, .78, .04);
  pad(cover, 0, .35, 0, width, .39, .89, .12);
  pad(cover, 0, .73, -.32, width - .25, .52, .24, .09);
  for (const side of [-1, 1]) {
    pad(cover, side * (width / 2 - .105), .58, .01, .22, .31, .84, .09);
    for (const dz of [-.31, .31]) {
      const [lx, lz] = rotate(side * (width / 2 - .16), dz);
      cylinder('gold', lx, .061, lz, .055, .037, .12);
    }
  }
  const seats = width > 1.32 ? 2 : 1;
  const seatWidth = (width - .46) / seats;
  for (let seat = 0; seat < seats; seat++) {
    const dx = (seat - (seats - 1) / 2) * seatWidth;
    pad(cover, dx, .565, .07, seatWidth - .016, .12, .67, .06);
    pad(cover === 'wine' ? 'linen' : 'velvet', dx * .89, .765, -.18, .29, .33, .125, .057);
  }
}

function carpet(kit, x, z, width, depth) {
  const { box } = kit;
  box('carpet', x, .019, z, width, .018, depth);
  box('wine', x, .033, z, width - .135, .009, depth - .135);
  box('linen', x, .041, z, width - .26, .008, depth - .26);
  for (const side of [-1, 1]) {
    for (const offset of [.20, .27]) {
      box('wine', x + side * (width / 2 - offset), .048, z, .018, .006, depth - .4);
      box('wine', x, .049, z + side * (depth / 2 - offset), width - .4, .006, .018);
    }
  }
}

function arrangement(kit, x, y, z, size = 1, flowers = true) {
  const { box, cylinder } = kit;
  const vase = new T.LatheGeometry([
    [0, 0], [.14, 0], [.21, .09], [.23, .23], [.20, .36], [.115, .41], [.115, .465], [.15, .48], [.15, .50], [0, .50]
  ].map(([r, height]) => new T.Vector2(r * size, height * size)), 24);
  kit.mesh(vase, 'ceramic', x, y, z);
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.39996;
    const radius = i % 3 * .104 * size;
    const px = x + Math.sin(angle) * radius;
    const pz = z + Math.cos(angle) * radius;
    const top = y + (.71 + (i * 7 % 5) * .053) * size;
    cylinder('foliage', px, top - .188 * size, pz, .008 * size, .012 * size, .42 * size, angle, .12);
    box('leaf', px + .02 * size, top - .12 * size, pz + .03 * size, .13 * size, .023 * size, .06 * size, angle, .01 * size);
    if (flowers) {
      box(i % 3 === 2 ? 'wine' : 'velvet', px, top, pz, .145 * size, .12 * size, .145 * size, angle, .047 * size);
      box('wine', px, top + .055 * size, pz, .046 * size, .032 * size, .047 * size, angle, .015 * size);
    } else {
      box('leaf', px, top, pz, .14 * size, .033 * size, .07 * size, angle, .012 * size);
    }
  }
}

function roundTable(kit, x, z, surface, radius, height) {
  const { cylinder } = kit;
  cylinder('gold', x, .041, z, radius * .55, radius * .59, .075);
  cylinder('marble', x, height / 2, z, radius * .33, radius * .43, height - .09);
  for (let i = 0; i < 18; i++) {
    const angle = i * Math.PI / 9;
    cylinder('limestone', x + Math.cos(angle) * radius * .345, height / 2, z + Math.sin(angle) * radius * .345,
      radius * .035, radius * .034, height * .74);
  }
  cylinder('gold', x, height - .041, z, radius - .012, radius - .012, .044);
  cylinder(surface, x, height, z, radius, radius, .059);
}

function lamp(kit, x, y, z, shade = 'linen') {
  const { cylinder, box } = kit;
  cylinder('gold', x, y + .025, z, .143, .16, .048);
  cylinder('brass', x, y + .19, z, .026, .04, .34);
  cylinder(shade, x, y + .40, z, .17, .245, .267);
  cylinder('brass', x, y + .267, z, .243, .245, .024);
  const glow = kit.mesh(new T.SphereGeometry(.052, 12, 8), 'lamp', x, y + .318, z);
  box('gold', x, y + .535, z, .039, .023, .039, 0, .009);
  return glow;
}

function reception(kit) {
  const { box, cylinder } = kit;
  carpet(kit, 3.75, -8.98, 4.24, 4.95);
  box('darkWood', 3.74, .10, -8.25, 4.07, .17, .93, 0, .07);
  box('marble', 3.74, .63, -8.28, 4.28, 1.08, 1.03, 0, .13);
  for (let i = 0; i < 4; i++) {
    const x = 2.33 + i * .94;
    box('marble', x, .66, -7.741, .916, .83, .042, 0, .029);
    box('gold', x, .217, -7.713, .88, .015, .018);
  }
  box('wine', 3.74, 1.175, -8.25, 4.30, .115, 1.115, 0, .054);
  box('marble', 3.74, 1.244, -8.25, 4.36, .078, 1.17, 0, .038);
  for (const x of [3.25, 4.82]) {
    box('steel', x, 1.31, -8.3, .36, .041, .236, 0, .012);
    box('steel', x, 1.46, -8.345, .115, .30, .053, 0, .018);
    box('black', x, 1.66, -8.345, .595, .36, .071, 0, .028);
    box('steel', x, 1.66, -8.305, .555, .32, .016, 0, .017);
    box('black', x + .12, 1.287, -8.62, .41, .017, .127, 0, .006);
    sofa(kit, x, -9.17, .70, 0, 'linenDark');
  }
  cylinder('brass', 3.85, 1.30, -7.95, .105, .115, .035);
  cylinder('gold', 3.85, 1.351, -7.95, .064, .089, .069);
  cylinder('gold', 3.85, 1.406, -7.95, .022, .018, .025);
  box('darkWood', 5.36, 1.29, -8.22, .31, .023, .205, 0, .007);
  box('linen', 5.36, 1.304, -8.22, .28, .01, .183);
  box('wine', 5.39, 1.315, -8.21, .025, .01, .13, -.31);
  sofa(kit, -4.08, -8.72, 2.23, .28);
  roundTable(kit, -3.62, -7.52, 'marble', .45, .48);
  arrangement(kit, -3.62, .515, -7.52, .45);
}

function luggage(kit, x, y, z, scale, body, trim = 'brass', yaw = 0) {
  const { box } = kit;
  box(body, x, y, z, .54 * scale, .66 * scale, .27 * scale, yaw, .061 * scale);
  for (const side of [-1, 1]) {
    box(trim, x + side * .155 * scale, y, z, .042 * scale, .675 * scale, .291 * scale, yaw, .017 * scale);
    box('darkWood', x + side * .09 * scale, y + .359 * scale, z, .044 * scale, .064 * scale, .046 * scale);
  }
  box('darkWood', x, y + .391 * scale, z, .216 * scale, .029 * scale, .042 * scale, yaw, .013 * scale);
  box('gold', x, y + .172 * scale, z + .141 * scale, .079 * scale, .053 * scale, .020 * scale);
}

function bell(kit) {
  const { box, cylinder } = kit;
  carpet(kit, 3.70, -8.82, 4.35, 4.32);
  const x = 3.74;
  const z = -7.92;
  box('darkWood', x, .31, z, 2.10, .13, 1.15, 0, .086);
  box('brass', x, .371, z, 2.15, .052, 1.2, 0, .027);
  box('velvet', x, .410, z, 2.03, .040, 1.09, 0, .023);
  for (const side of [-1, 1]) {
    for (const offset of [-.39, .39]) {
      const wx = x + side * .79;
      const wz = z + offset;
      cylinder('black', wx, .152, wz, .152, .152, .11, 0, Math.PI / 2);
      cylinder('steel', wx, .152, wz + .057, .089, .089, .015, 0, Math.PI / 2);
      cylinder('gold', wx, .152, wz + .068, .036, .036, .017, 0, Math.PI / 2);
      cylinder('brass', wx, .45, wz, .050, .059, .15);
    }
    cylinder('brass', x + side * .885, 1.12, z, .033, .033, 1.49);
    cylinder('gold', x + side * .885, .54, z, .066, .069, .10);
  }
  const arch = new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(-.885, 0, 0), new T.Vector3(-.650, .304, 0), new T.Vector3(0, .42, 0),
    new T.Vector3(.650, .304, 0), new T.Vector3(.885, 0, 0)
  ]), 24, .032, 8);
  kit.mesh(arch, 'brass', x, 1.865, z);
  cylinder('gold', x, 2.296, z, .047, .064, .057);
  box('brass', x, 1.96, z, 1.57, .045, .045, 0, .021);
  box('brass', x + .82, 1.03, z, .043, .042, .85, 0, .021);
  luggage(kit, x - .58, .831, z + .175, 1.18, 'wood');
  luggage(kit, x + .10, .789, z + .16, 1.08, 'wine');
  luggage(kit, x + .62, .682, z - .205, .77, 'darkWood');
  luggage(kit, x - .01, .735, z - .335, .91, 'linenDark');
  sofa(kit, 3.98, -10.25, 2.34, .1);
  roundTable(kit, 3.03, -9.37, 'marble', .37, .46);
  arrangement(kit, 3.03, .505, -9.37, .48);
}

function languageLounge(kit) {
  const { box, cylinder } = kit;
  carpet(kit, 3.76, -9.03, 4.25, 5.08);
  box('darkWood', 3.81, .10, -11.87, 4.04, .17, .55, 0, .025);
  box('wine', 3.81, 1.63, -12.08, 4.12, 3.17, .20, 0, .019);
  for (const x of [1.78, 3.13, 4.49, 5.84]) {
    box('marble', x, 1.65, -11.87, .11, 3.15, .55, 0, .015);
    box('gold', x, 1.93, -11.583, .027, 2.45, .014);
  }
  for (const y of [.63, 1.205, 1.79, 2.375, 2.96]) {
    box('darkWood', 3.81, y, -11.84, 4.016, .083, .52, 0, .011);
    box('gold', 3.81, y + .045, -11.583, 4.02, .018, .019);
  }
  const bookMaterials = ['wine', 'linen', 'wood', 'darkWood', 'marble', 'foliage', 'linenDark'];
  for (let bay = 0; bay < 3; bay++) {
    for (let row = 0; row < 4; row++) {
      for (let book = 0; book < 6; book++) {
        if ((bay * 5 + row * 3 + book) % 7 === 0) continue;
        const x = 1.96 + bay * 1.35 + book * .165;
        const bottom = .674 + row * .582;
        const height = .278 + ((book * 5 + bay * 3 + row) % 7) * .026;
        const material = bookMaterials[(book + bay * 2 + row * 3) % bookMaterials.length];
        const width = .106 + ((book * 3 + row) % 4) * .012;
        box(material, x, bottom + height / 2, -11.808, width, height, .243, 0, .01);
        box('gold', x, bottom + .071, -11.683, width * .68, .013, .01);
      }
    }
  }
  sofa(kit, 2.36, -8.15, .97, .62);
  sofa(kit, 5.15, -8.65, .97, -.68);
  sofa(kit, 3.73, -10.09, 2.14, 0);
  roundTable(kit, 3.68, -8.61, 'marble', .642, .56);
  box('wine', 3.78, .609, -8.40, .29, .04, .24, -.12, .011);
  box('linen', 3.78, .636, -8.40, .26, .02, .21, -.12, .004);
  arrangement(kit, 3.48, .601, -8.77, .54);
  cylinder('brass', 5.82, 1.36, -9.53, .024, .038, 1.16);
  cylinder('gold', 5.82, .058, -9.53, .18, .20, .10);
  cylinder('linen', 5.82, 1.95, -9.53, .19, .27, .32);
}

function bedside(kit, x, z) {
  const { box } = kit;
  box('gold', x, .12, z, .65, .17, .59, 0, .024);
  box('linenDark', x, .43, z, .73, .64, .69, 0, .039);
  box('marble', x, .77, z, .77, .073, .72, 0, .031);
  for (const y of [.316, .556]) {
    box('linen', x, y, z + .348, .647, .219, .061, 0, .02);
    box('gold', x, y + .051, z + .395, .22, .023, .034, 0, .008);
  }
  return lamp(kit, x, .811, z - .073);
}

function bed(kit, x, z) {
  const { box } = kit;
  const head = z - 1.62;
  box('darkWood', x, .12, z, 2.48, .192, 3.06, 0, .052);
  box('linenDark', x, .36, z, 2.63, .46, 3.12, 0, .105);
  box('linen', x, .69, z, 2.68, .32, 3.17, 0, .122);
  box('white', x, .857, z + .155, 2.72, .178, 2.72, 0, .08);
  box('white', x, .758, z + 1.497, 2.70, .273, .183, 0, .071);
  box('gold', x, 1.14, head, 2.86, 1.58, .19, 0, .087);
  box('linenDark', x, 1.15, head + .05, 2.79, 1.53, .19, 0, .095);
  for (let column = 0; column < 15; column++) {
    box(column % 3 ? 'linen' : 'linenDark', x + (column - 7) * .172, 1.27, head + .135, .167, 1.23, .138, 0, .063);
  }
  box('velvet', x, .954, z + .975, 2.72, .042, .693, 0, .017);
  for (const side of [-1, 1]) {
    box('velvet', x + side * 1.35, .801, z + .977, .06, .281, .69, 0, .024);
    box('gold', x, .978, z + .975 + side * .281, 2.718, .008, .014);
    for (let stitch = -7; stitch <= 7; stitch++) {
      const px = x + stitch * .170;
      const edge = z + .975 + side * .246;
      box('gold', px, .979, edge, .133, .006, .009);
      box('gold', px + .059, .980, edge - side * .024, .009, .006, .045);
      box('gold', px + .022, .979, edge - side * .047, .075, .006, .009);
    }
    const px = x + side * .637;
    box('white', px, 1.00, z - 1.13, .95, .253, .574, side * .03, .109);
    box('linen', px, 1.075, z - 1.075, .83, .186, .521, side * -.076, .089);
    box('velvet', x + side * .35, 1.119, z - .856, .422, .19, .39, side * .22, .077);
    box('gold', x + side * .35, 1.218, z - .855, .046, .009, .046, side * .22, .004);
  }
}

function curtains(kit) {
  const { cylinder, box } = kit;
  cylinder('brass', 5.77, 4.10, -8.99, .044, .044, 4.30, 0, Math.PI / 2);
  for (const end of [-1, 1]) box('gold', 5.77, 4.10, -8.99 + end * 2.164, .09, .09, .10, 0, .033);
  const panels = [-1, 1].map(side => {
    const fabric = new T.PlaneGeometry(2.12, 3.99, 45, 8);
    const positions = fabric.attributes.position;
    for (let vertex = 0; vertex < positions.count; vertex++) {
      const u = positions.getX(vertex);
      const v = positions.getY(vertex);
      const hem = (1 - Math.abs(u) / 1.06) * .014;
      positions.setY(vertex, v + (v < -1.8 ? hem : 0));
      positions.setZ(vertex, Math.sin(u * 28 + v * .32) * .058 + Math.sin(u * 56) * .016);
    }
    fabric.computeVertexNormals();
    return { side, mesh: kit.mesh(fabric, 'velvet', 5.77, 2.07, -8.99 + side * 1.05, -Math.PI / 2) };
  });
  return open => {
    for (const { side, mesh } of panels) {
      mesh.scale.x = open ? .29 : 1;
      mesh.position.z = -8.99 + side * (open ? 1.795 : 1.047);
    }
  };
}

function controls(kit, lamps) {
  const { box } = kit;
  const setCurtains = curtains(kit);
  const light = kit.point(0xffd0a2, 8.0, 6.5, 3.77, 2.12, -9.72);
  box('white', 4.75, 3.28, -13.75, 1.18, .302, .325, 0, .059);
  box('steel', 4.75, 3.208, -13.576, 1.045, .038, .040, 0, .012);
  for (let vent = 0; vent < 12; vent++) {
    box('darkWood', 4.289 + vent * .081, 3.209, -13.553, .045, .021, .009);
  }
  const acLight = kit.mesh(new T.BoxGeometry(.066, .023, .009), 'lamp', 5.17, 3.281, -13.585);
  box('gold', 5.903, 1.49, -9.33, .087, .302, .234, 0, .026);
  box('black', 5.855, 1.49, -9.33, .027, .260, .197, 0, .019);
  const screen = kit.mesh(new T.BoxGeometry(.012, .063, .119), 'lamp', 5.838, 1.545, -9.33);
  for (const z of [-9.385, -9.275]) box('steel', 5.837, 1.418, z, .013, .031, .036, 0, .009);

  function applyDevices(state) {
    if (!state) return;
    setCurtains(state.curtains);
    const brightness = state.light ? Math.max(0, Number(state.brightness) || 0) / 100 : 0;
    light.intensity = brightness * 12;
    for (const bulb of lamps) bulb.visible = brightness > .03;
    acLight.visible = Boolean(state.ac);
    screen.visible = Boolean(state.ac || state.light);
  }
  applyDevices({ curtains: true, light: true, brightness: 65, ac: true });
  return { applyDevices };
}

function placeSetting(kit, x, z, y) {
  const { box, cylinder } = kit;
  cylinder('gold', x, y + .021, z, .199, .196, .024);
  cylinder('white', x, y + .039, z, .179, .156, .036);
  cylinder('linenDark', x, y + .06, z, .104, .13, .019);
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4;
    box(i % 3 ? 'leaf' : 'terracotta', x + Math.sin(angle) * .077, y + .078, z + Math.cos(angle) * .075,
      .042, .019, .036, angle, .008);
  }
  for (const side of [-1, 1]) {
    box('steel', x + side * .246, y + .014, z, .034, .014, .245, side * .04, .006);
  }
  cylinder('clearGlass', x + .212, y + .123, z - .26, .056, .037, .169);
  cylinder('clearGlass', x + .212, y + .027, z - .26, .041, .064, .021);
}

function dining(kit) {
  const { box, cylinder } = kit;
  roundTable(kit, 3.6, -6.50, 'marble', .86, .827);
  placeSetting(kit, 3.24, -6.65, .865);
  placeSetting(kit, 3.91, -6.36, .865);
  cylinder('brass', 3.77, .897, -6.94, .151, .17, .041);
  cylinder('brass', 3.77, .984, -6.94, .035, .15, .14);
  cylinder('gold', 3.77, 1.072, -6.94, .028, .031, .045);
  arrangement(kit, 3.49, .862, -6.33, .34);
  box('velvet', 3.51, .873, -6.94, .198, .018, .134, -.22, .006);
  sofa(kit, 2.47, -6.47, .74, .91);
  sofa(kit, 4.65, -6.33, .74, -.95);
}

function suite(kit, key) {
  const { box } = kit;
  carpet(kit, 3.72, -9.05, 4.44, 5.44);
  bed(kit, 3.77, -9.44);
  const lamps = [bedside(kit, 2.08, -10.85), bedside(kit, 5.44, -10.85)];
  arrangement(kit, 5.14, .811, -10.59, .28);
  if (key === 'dining') {
    dining(kit);
  } else {
    box('darkWood', 3.77, .176, -7.54, 1.69, .31, .49, 0, .055);
    box('linen', 3.77, .412, -7.54, 1.77, .209, .59, 0, .084);
    if (key === 'housekeeping') {
      for (let towel = 0; towel < 3; towel++) {
        box('white', 3.96, .571 + towel * .073, -7.54, .612 - towel * .053, .081, .362 - towel * .025, .06 * towel, .036);
      }
    }
  }
  sofa(kit, -4.20, -7.14, 1.75, .63);
  roundTable(kit, -3.25, -7.44, 'marble', .43, .53);
  arrangement(kit, -3.25, .575, -7.44, .47);
  if (key === 'devices') return controls(kit, lamps);
  curtains(kit)(true);
}

export function furnishHotel(kit, key) {
  switch (key) {
    case 'welcome':
    case 'reception': reception(kit); break;
    case 'bell': bell(kit); break;
    case 'language': languageLounge(kit); break;
    case 'housekeeping':
    case 'dining':
    case 'devices': return suite(kit, key);
  }
}
