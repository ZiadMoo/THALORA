import * as T from '../../assets/vendor/three.module.min.js';
import { coordinates } from './geography.js';
import { atmosphereFragment, cloudFragment, globeVertex, surfaceFragment } from './earth-shaders.js';

export function createEarth(stage, images, onLost) {
  const compact = matchMedia('(max-width: 700px)').matches;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: !compact, powerPreference: 'low-power' });
  if (!context) throw new Error('WebGL 2 unavailable');
  const renderer = new T.WebGLRenderer({ canvas, context });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(37, 1, .005, 70);
  const anisotropy = Math.min(compact ? 2 : 4, renderer.capabilities.getMaxAnisotropy());
  function map(image, colorSpace = T.NoColorSpace) {
    const texture = new T.Texture(image);
    texture.colorSpace = colorSpace;
    texture.wrapS = T.RepeatWrapping;
    texture.anisotropy = anisotropy;
    texture.needsUpdate = true;
    return { value: texture };
  }

  const maps = {
    daytime: map(images.day, T.SRGBColorSpace),
    cityLights: map(images.night, T.SRGBColorSpace),
    terrainDetail: map(images.detail),
    cloudCover: map(images.clouds)
  };
  const reveal = { value: 0 };
  const sun = { value: new T.Vector3(.55, .51, .66).normalize() };
  const cloudShift = { value: 0 };
  const radius = { value: 1.028 };
  const segments = compact ? 64 : 96;
  const rings = compact ? 44 : 64;
  const globe = new T.Mesh(new T.SphereGeometry(1, segments, rings), new T.ShaderMaterial({
    vertexShader: globeVertex, fragmentShader: surfaceFragment,
    uniforms: { ...maps, reveal, sun, cloudShift }
  }));
  const clouds = new T.Mesh(new T.SphereGeometry(1.0032, segments, rings), new T.ShaderMaterial({
    vertexShader: globeVertex, fragmentShader: cloudFragment,
    uniforms: { cloudCover: maps.cloudCover, reveal, sun },
    transparent: true, depthWrite: false
  }));
  clouds.renderOrder = 1;
  const air = new T.Mesh(new T.SphereGeometry(radius.value, segments, rings), new T.ShaderMaterial({
    vertexShader: globeVertex, fragmentShader: atmosphereFragment,
    uniforms: { reveal, sun, radius },
    transparent: true, depthWrite: false
  }));
  air.renderOrder = 2;
  scene.add(globe, clouds, air);

  const count = compact ? 240 : 620;
  const points = new Float32Array(count * 3);
  let seed = 241;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < count; i++) {
    const y = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    points.set([32 * r * Math.cos(angle), 32 * y, 32 * r * Math.sin(angle)], i * 3);
  }
  const starGeometry = new T.BufferGeometry();
  starGeometry.setAttribute('position', new T.BufferAttribute(points, 3));
  const stars = new T.Points(starGeometry, new T.PointsMaterial({
    color: 0xeacaa1, size: compact ? .066 : .087, transparent: true, opacity: 0, depthWrite: false
  }));
  scene.add(stars);
  const direction = new T.Vector3();
  const axis = new T.Vector3(0, 1, 0);
  let width, height;
  const size = () => {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    const pixelBudget = compact ? 760000 : 1250000;
    renderer.setPixelRatio(Math.min(devicePixelRatio, compact ? 1.25 : 1.6, Math.sqrt(pixelBudget / (width * height))));
    camera.aspect = width / height;
    renderer.setSize(width, height, false);
  };
  const contextLost = event => { event.preventDefault(); onLost(); };
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.addEventListener('webglcontextlost', contextLost);
  stage.append(renderer.domElement);
  addEventListener('resize', size);
  size();

  function draw(state) {
    reveal.value = state.light;
    stars.material.opacity = state.stars;
    globe.rotation.y = state.spin;
    clouds.rotation.y = state.spin + state.cloudDrift;
    cloudShift.value = state.cloudDrift / (2 * Math.PI);
    direction.set(...coordinates(state.lat, state.lon)).applyAxisAngle(axis, state.spin);
    const portrait = camera.aspect < .85;
    const fit = portrait ? Math.max(1, .96 / camera.aspect) : 1;
    camera.position.copy(direction).multiplyScalar(1 + (state.distance - 1) * fit);
    camera.lookAt(0, 0, 0);
    if (!width || !height) return;
    camera.setViewOffset(width, height, -width * state.offset * (portrait ? 0 : 1), -height * (portrait ? state.rise : 0), width, height);
    renderer.render(scene, camera);
  }

  function dispose() {
    removeEventListener('resize', size);
    renderer.domElement.removeEventListener('webglcontextlost', contextLost);
    for (const object of [globe, clouds, air, stars]) {
      object.geometry.dispose();
      object.material.dispose();
    }
    for (const { value } of Object.values(maps)) value.dispose();
    renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
    renderer.domElement.remove();
  }
  return { draw, dispose };
}
