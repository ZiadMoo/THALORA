import * as T from '../../assets/vendor/three.module.min.js';
import { createRoomBuilders } from './rooms.js';
import { createPalette } from './materials.js';
import { buildRoute, chapterRail } from './rail.js';
import { buildArchitecture, buildPassage, buildCorner } from './architecture.js';
import { furnishHotel } from './hotel-furnishings.js';
import { furnishVenue } from './venue-furnishings.js';
import { loadPlanter } from './decor.js';

const motion = (value, from, to) => T.MathUtils.smoothstep(value, from, to);
const yAxis = new T.Vector3(0, 1, 0);
const lookAngles = { reception: .63, bell: .62, language: .48, housekeeping: .68, dining: .79, devices: .75, maintenance: .58, laundry: .63, theatre: .68, meditation: .72 };
const utility = new Set(['maintenance', 'laundry', 'theatre', 'meditation']);
const planters = {
  reception: [2.03, -8.14, .62, 1.283],
  bell: [2.12, -4.55, .86],
  language: [1.92, -3.5, .74],
  housekeeping: [5.32, -5.25, .85],
  dining: [5.4, -4.75, .85],
  theatre: [2.16, -4.12, .83],
  meditation: [1.85, -4.0, .67]
};
const contacts = {
  reception: [[3.74, -8.12, 5.2, 2.15, .069], [-4.1, -8.55, 3.1, 1.8]],
  bell: [[3.74, -7.92, 2.8, 2.1, .069]],
  language: [[3.55, -8.6, 3.3, 2.2, .069]],
  housekeeping: [[3.77, -9.28, 3.7, 4.7, .079]],
  dining: [[3.6, -6.5, 2.75, 2.55, .079], [3.77, -9.92, 3.55, 4.1, .079]],
  devices: [[3.77, -9.28, 3.7, 4.7, .079]],
  maintenance: [[4.8, -8.8, 3.8, 1.9]],
  laundry: [[3.78, -8.52, 3.5, 2.4]],
  theatre: [[4.28, -8.98, 4.4, 3.1]],
  meditation: [[4.22, -8.91, 3.8, 4.6]]
};

function disposePlanter(model) {
  model?.traverse(object => {
    if (!object.isMesh) return;
    object.geometry.dispose();
    object.material.dispose();
  });
}

function coastline(scene) {
  const dusk = { value: 0 };
  const time = { value: 0 };
  const sky = new T.Mesh(new T.SphereGeometry(100, 28, 16), new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: { dusk },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform float dusk;
      void main() {
        vec3 d = normalize(direction);
        float altitude = smoothstep(-.035, .8, d.y);
        vec3 horizon = mix(vec3(.79,.86,.87), vec3(.56,.36,.44), dusk);
        vec3 zenith = mix(vec3(.15,.39,.61), vec3(.12,.14,.31), dusk);
        float haze = smoothstep(.18,.67,sin(d.x*11.+d.z*21.)*.5+sin(d.z*63.+d.x*24.)*.24)
          * smoothstep(.02,.10,d.y) * (1.-smoothstep(.1,.26,d.y));
        vec3 light = mix(mix(horizon, zenith, altitude), horizon * 1.06, haze*.36);
        gl_FragColor = vec4(light,1.);
        #include <colorspace_fragment>
      }`,
    depthWrite: false
  }));
  sky.renderOrder = -2;

  const sea = new T.Mesh(new T.PlaneGeometry(330, 330).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: { time, dusk },
    vertexShader: `
      varying vec3 world;
      void main() {
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }`,
    fragmentShader: `
      uniform float time;
      uniform float dusk;
      varying vec3 world;
      void main() {
        vec3 cameraRay = cameraPosition - world;
        float distanceFromEye = length(cameraRay);
        vec2 p = world.xz;
        float ripple = sin(p.x*7.3+p.y*2.8+time*.57) + sin(p.y*9.5-p.x*3.8-time*.69)*.55;
        float wave = sin(p.x*.67+p.y*.74+time*.46);
        float glint = smoothstep(1.38,1.55,ripple) * (wave*.36+.48) * (1.-smoothstep(12.,72.,distanceFromEye));
        float reflection = exp(-abs(dot(normalize(cameraRay.xz), vec2(.7,-.7))) * 3.7);
        vec3 deep = mix(vec3(.035,.19,.22), vec3(.038,.072,.13), dusk);
        vec3 color = deep + (wave*.25+.34) * vec3(.10,.22,.22);
        color += glint * mix(vec3(.36,.51,.53), vec3(.55,.28,.18), dusk) * (.34+.66*reflection);
        vec3 horizon = mix(vec3(.79,.86,.87), vec3(.56,.36,.44), dusk);
        gl_FragColor = vec4(mix(color, horizon, smoothstep(24.,130.,distanceFromEye)),1.);
        #include <colorspace_fragment>
      }`
  }));
  sea.position.y = -.58;
  sea.frustumCulled = false;
  sky.frustumCulled = false;
  scene.add(sky, sea);
  return {
    update(camera, hour, seconds) {
      sky.position.copy(camera.position);
      dusk.value = hour;
      time.value = seconds;
    },
    dispose() {
      for (const object of [sky, sea]) {
        object.geometry.dispose();
        object.material.dispose();
      }
    }
  };
}

export function createWalkthrough(stage, chapters, onLost, readDevices, options = {}) {
  const canvas = document.createElement('canvas');
  const desktop = (stage.clientWidth || stage.parentElement.clientWidth) >= 680;
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: desktop ? 'high-performance' : 'low-power' });
  if (!context) throw new Error('WebGL 2 is unavailable');
  const gpu = context.getExtension('WEBGL_debug_renderer_info');
  const software = gpu && /swiftshader|llvmpipe|lavapipe|software/i.test(context.getParameter(gpu.UNMASKED_RENDERER_WEBGL));

  const renderer = new T.WebGLRenderer({ canvas, context });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  scene.fog = new T.FogExp2('#b0bec1', .019);
  const camera = new T.PerspectiveCamera(58, 1, .06, 148);
  const route = buildRoute();
  const closestRoom = chapters.length === 1 ? route.rooms.get(chapters[0]) : undefined;
  const track = closestRoom ? null : chapterRail(options.receptionPilot
    ? [0, route.rooms.get('reception').stop, route.rooms.get('bell').from + 2.2]
    : [0, ...chapters.slice(1).map(key => route.rooms.get(key).stop), route.length]);
  const surface = closestRoom ? null : stage.closest('.home-journey');
  const palette = createPalette(renderer, schedule, software);
  const builders = createRoomBuilders(palette.materials);
  scene.environment = palette.environment;
  scene.environmentIntensity = .6;
  const water = coastline(scene);

  const sun = new T.DirectionalLight('#fff0d9', 2.12);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1024);
  sun.shadow.normalBias = .025;
  sun.shadow.bias = -.00018;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: .5, far: 36 });
  sun.shadow.camera.updateProjectionMatrix();
  const ambient = new T.HemisphereLight('#deebff', '#9c6546', 1.51);
  const bounced = new T.DirectionalLight('#fff3db', .61);
  bounced.position.set(-6, 4, 5);
  const practicals = Array.from({ length: software ? 2 : 4 }, () => new T.PointLight(0xffffff, 0, 9, 2));
  scene.add(sun, sun.target, ambient, bounced, ...practicals);

  const active = new Map();
  const listeners = new AbortController();
  const position = new T.Vector3();
  const forward = new T.Vector3();
  const target = new T.Vector3();
  const sampled = new T.Vector3();
  const manual = new T.Vector2();
  const desired = new T.Vector2();
  const day = new T.Color('#c7d3d2');
  const dusk = new T.Color('#a57986');
  let frame = 0;
  let waterFrame = 0;
  let disposed = false;
  let lastTime = 0;
  let progress = 0;
  let drag;
  let sizeKey = '';
  let quality = software ? 2 : 0;
  let slowFrames = 0;
  let fastFrames = 0;
  let shadowView = -Infinity;
  let planter;

  function decorate(segment, group) {
    const placement = planters[segment.key];
    if (!planter || !placement) return;
    const [x, z, scale, y = 0] = placement;
    const ornament = planter.clone();
    ornament.position.set(x, y, z);
    ornament.rotation.y = -.29;
    ornament.scale.setScalar(scale);
    group.add(ornament);
  }

  if (!closestRoom || planters[closestRoom.key]) {
    loadPlanter().then(model => {
      if (disposed) {
        disposePlanter(model);
        return;
      }
      planter = model;
      for (const [segment, { kit }] of active) decorate(segment, kit.group);
      shadowView = -Infinity;
      schedule();
    }).catch(() => {});
  }

  function load(segment) {
    const kit = builders.begin();
    kit.group.position.copy(segment.position);
    kit.group.rotation.y = segment.yaw;
    let controls;
    if (segment.type === 'room') {
      buildArchitecture(kit, segment.key);
      controls = utility.has(segment.key) ? furnishVenue(kit, segment.key) : furnishHotel(kit, segment.key);
      for (const contact of contacts[segment.key]) kit.contact(...contact);
    } else if (segment.type === 'corner') {
      buildCorner(kit, segment.turn);
    } else {
      buildPassage(kit, segment.size);
    }
    kit.finalize();
    decorate(segment, kit.group);
    scene.add(kit.group);
    kit.group.updateMatrixWorld(true);
    const lights = kit.lights.map(light => ({
      light,
      position: kit.group.localToWorld(light.position.clone())
    }));
    active.set(segment, { kit, controls, lights });
    shadowView = -Infinity;
  }

  function syncWorld(distance, compact) {
    const start = distance - (compact ? 10 : 15);
    const end = distance + (compact ? 22 : 30);
    for (const [segment, current] of active) {
      if (segment.to >= start - 5 && segment.from <= end + 5) continue;
      scene.remove(current.kit.group);
      current.kit.dispose();
      active.delete(segment);
    }
    for (const segment of route.elements) {
      if (segment.to >= start && segment.from <= end && !active.has(segment)) load(segment);
    }
  }

  function lightRoom(view, seconds) {
    const theatre = route.rooms.get('theatre');
    const meditation = route.rooms.get('meditation');
    const evening = motion(view, theatre.from - 9, theatre.stop) * (1 - .37 * motion(view, meditation.from, meditation.stop + 3));
    scene.fog.color.copy(day).lerp(dusk, evening);
    water.update(camera, evening, seconds);
    sun.position.copy(position).add(new T.Vector3(12, 6, 2.5));
    sun.target.position.copy(position).add(new T.Vector3(-1.8, 0, -3));
    sun.intensity = 2.18 - evening * 1.55;
    ambient.intensity = 1.52 - evening * .45;
    bounced.intensity = .61 - evening * .10;
    scene.environmentIntensity = .62 - evening * .18;

    const sources = [];
    for (const { lights } of active.values()) {
      for (const source of lights) {
        if (source.light.intensity <= 0) continue;
        const range = source.light.distance || 10;
        const distanceSquared = camera.position.distanceToSquared(source.position);
        if (distanceSquared > (range + 5) ** 2) continue;
        const weight = (1 - motion(Math.sqrt(distanceSquared), range * .65, range + 5));
        sources.push({ source, weight, rank: distanceSquared / Math.sqrt(source.light.intensity) });
      }
    }
    sources.sort((a, b) => a.rank - b.rank);
    practicals.forEach((light, index) => {
      const entry = sources[index];
      if (!entry) {
        light.intensity = 0;
        return;
      }
      light.color.copy(entry.source.light.color);
      light.position.copy(entry.source.position);
      light.intensity = entry.source.light.intensity * entry.weight;
      light.distance = entry.source.light.distance;
    });
  }

  function render(now) {
    frame = 0;
    if (disposed || !stage.clientWidth || !stage.clientHeight) return;
    const started = performance.now();
    const frameGap = lastTime ? now - lastTime : 16;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const compact = width < 660;
    const size = width + 'x' + height + ':' + quality;
    if (size !== sizeKey) {
      sizeKey = size;
      const maxPixels = compact ? 530000 : 1250000;
      const scale = [1, .80, .64, .51][quality];
      renderer.setPixelRatio(scale * Math.min(devicePixelRatio || 1, compact ? 1.1 : 1.38, Math.sqrt(maxPixels / (width * height))));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = compact ? 78 : 55;
      camera.updateProjectionMatrix();
      const shadowSize = compact || quality > 0 ? 512 : 1024;
      if (sun.shadow.mapSize.x !== shadowSize) {
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
        sun.shadow.mapSize.setScalar(shadowSize);
        shadowView = -Infinity;
      }
    }

    const view = closestRoom ? closestRoom.stop : track(progress);
    syncWorld(view, compact);
    position.copy(route.path.getPoint(view / route.length));
    sampled.copy(route.path.getPoint((Math.min(view + .72, route.length)) / route.length));
    forward.copy(route.path.getPoint((Math.max(0, view - .48)) / route.length));
    forward.subVectors(sampled, forward).normalize();
    let headTurn = 0;
    for (const [key, room] of route.rooms) {
      if (view < room.from || view > room.to) continue;
      const approach = motion(view, room.stop - 3.65, room.stop);
      const exit = 1 - motion(view, room.stop + 1.2, Math.min(room.to - .75, room.stop + 6.0));
      headTurn = lookAngles[key] * approach * (key === 'meditation' ? 1 : exit);
      break;
    }
    const delta = lastTime ? Math.min(.07, (now - lastTime) / 1000) : .016;
    lastTime = now;
    manual.x = T.MathUtils.damp(manual.x, desired.x, 12, delta);
    manual.y = T.MathUtils.damp(manual.y, desired.y, 12, delta);
    camera.position.copy(position);
    camera.position.y += Math.sin(view * 2.44) * (closestRoom ? 0 : .016);
    target.copy(forward).applyAxisAngle(yAxis, -headTurn + manual.x * .30);
    target.y = -.067 - manual.y * .21;
    camera.lookAt(target.add(camera.position));
    if (readDevices) active.get(closestRoom)?.controls?.applyDevices(readDevices());
    lightRoom(view, now / 1000);
    if (Math.abs(view - shadowView) > .65) {
      shadowView = view;
      renderer.shadowMap.needsUpdate = true;
      sun.shadow.needsUpdate = true;
    }
    renderer.render(scene, camera);
    if (!closestRoom) {
      const cost = performance.now() - started;
      const slow = cost > 42 || (frameGap > 46 && frameGap < 280);
      slowFrames = slow ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      fastFrames = cost < 16 && frameGap < 24 ? fastFrames + 1 : 0;
      if (slowFrames >= 4 && quality < 3) {
        quality++;
        slowFrames = 0;
      } else if (fastFrames >= 90 && quality > 0) {
        quality--;
        fastFrames = 0;
      }
    }
    if (manual.distanceToSquared(desired) > .000025) schedule();
    if (!compact && !closestRoom && view >= route.rooms.get('theatre').from && !document.hidden && !waterFrame) {
      waterFrame = setTimeout(() => {
        waterFrame = 0;
        schedule();
      }, 100);
    }
  }

  function schedule() {
    if (!disposed && !frame) frame = requestAnimationFrame(render);
  }

  if (surface) {
    const options = { signal: listeners.signal };
    surface.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || event.target.closest('button,a,input,select,textarea,[data-tour-controls]')) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: desired.x, startY: desired.y, moving: false };
    }, options);
    surface.addEventListener('pointermove', event => {
      if (event.pointerId !== drag?.id) return;
      const x = event.clientX - drag.x;
      const y = event.clientY - drag.y;
      if (!drag.moving) {
        if (Math.abs(x) < 7 && Math.abs(y) < 7) return;
        if (event.pointerType === 'touch' && Math.abs(y) > Math.abs(x)) {
          drag = undefined;
          return;
        }
        drag.moving = true;
        surface.setPointerCapture(event.pointerId);
      }
      if (event.cancelable) event.preventDefault();
      desired.set(T.MathUtils.clamp(drag.startX + x / 200, -1, 1), T.MathUtils.clamp(drag.startY + y / 220, -1, 1));
      schedule();
    }, options);
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) {
      surface.addEventListener(name, event => {
        if (event.pointerId === drag?.id) drag = undefined;
      }, options);
    }
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    onLost();
  }, { signal: listeners.signal });
  const resize = new ResizeObserver(schedule);
  resize.observe(stage);
  stage.append(canvas);
  schedule();

  return {
    refresh() {
      shadowView = -Infinity;
      schedule();
    },
    seek(value) {
      if (Math.abs(value - progress) > .03 && !drag) desired.set(0, 0);
      progress = Math.max(0, value);
      schedule();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      clearTimeout(waterFrame);
      listeners.abort();
      resize.disconnect();
      for (const { kit } of active.values()) kit.dispose();
      active.clear();
      scene.clear();
      disposePlanter(planter);
      water.dispose();
      builders.dispose();
      palette.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
      canvas.remove();
    }
  };
}
