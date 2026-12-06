import { atlasTiles, coastalStops, destination } from './geography.js';
import { shorelineRoute } from './shoreline.js';

const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => clamp(value) ** 2 * (3 - 2 * clamp(value));
const references = {
  northAfrica: { key: 'libya', lat: 27.8, lon: 21.6 },
  egypt: { key: 'nileDelta', lat: 31.46, lon: 31.31 }
};

export function createAtlas(stage, world, images, label) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;
  canvas.className = 'intro-atlas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);

  const palette = getComputedStyle(stage);
  const ivory = palette.getPropertyValue('--cream').trim();
  const gold = palette.getPropertyValue('--gold').trim();
  const wine = palette.getPropertyValue('--wine').trim();
  let width, height, ratio;
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    ratio = Math.min(devicePixelRatio, 1.35, Math.sqrt(1_300_000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  addEventListener('resize', resize);
  resize();

  function draw(camera, time, chapter) {
    if (!width || !height) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const ys = height / camera.span;
    const xs = ys * Math.cos(camera.lat * Math.PI / 180);
    const x = lon => width / 2 + (lon - camera.lon) * xs;
    const y = lat => height / 2 - (lat - camera.lat) * ys;
    function land(image, [west, south, east, north], alpha = 1) {
      if (!image || alpha <= 0) return;
      const left = x(west), top = y(north);
      const right = x(east), bottom = y(south);
      const sx = Math.max(0, left), sy = Math.max(0, top);
      const sw = Math.min(width, right) - sx, sh = Math.min(height, bottom) - sy;
      if (sw <= 0 || sh <= 0) return;
      const rx = image.naturalWidth / (right - left), ry = image.naturalHeight / (bottom - top);
      ctx.globalAlpha = alpha;
      ctx.drawImage(image, (sx - left) * rx, (sy - top) * ry, sw * rx, sh * ry, sx, sy, sw, sh);
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = '#08152a';
    ctx.fillRect(0, 0, width, height);
    land(world, [-180, -90, 180, 90]);
    for (const { name, bounds, enter } of atlasTiles) {
      land(images[name], bounds, name === 'africa' ? 1 : smooth((time - enter) / 1.05));
    }
    const reference = references[chapter];
    if (reference) {
      const px = x(reference.lon), py = y(reference.lat);
      if (px > 52 && px < width - 52 && py > 90 && py < height * .65) {
        ctx.globalAlpha = .85;
        ctx.textAlign = 'center';
        ctx.font = '600 12px ' + palette.getPropertyValue('--sans');
        ctx.fillStyle = ivory;
        ctx.shadowColor = '#16121a';
        ctx.shadowBlur = 7;
        ctx.fillText(label(reference.key), px, py);
        ctx.shadowBlur = 0;
      }
    }
    ctx.globalAlpha = 1;
    if (time < 9.2) return;

    const lonStart = shorelineRoute[0][0];
    const lonEnd = shorelineRoute.at(-1)[0];
    const traveled = clamp((lonStart - camera.lon) / (lonStart - lonEnd) + 0.05);
    const index = traveled * (shorelineRoute.length - 1);
    const whole = Math.floor(index);
    const [headLon, headLat] = shorelineRoute[whole];
    const [nextLon, nextLat] = shorelineRoute[Math.min(whole + 1, shorelineRoute.length - 1)];
    ctx.globalAlpha = smooth((time - 9.2) / .75) * .88;
    ctx.lineWidth = 1.55;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ivory;
    ctx.shadowColor = wine;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    for (let i = 0; i <= whole; i++) {
      const [lon, lat] = shorelineRoute[i];
      if (i === 0) ctx.moveTo(x(lon), y(lat));
      else ctx.lineTo(x(lon), y(lat));
    }
    ctx.lineTo(x(headLon + (nextLon - headLon) * (index - whole)), y(headLat + (nextLat - headLat) * (index - whole)));
    ctx.stroke();

    function mark({ lat, lon, regional }, active) {
      const px = x(lon), py = y(lat);
      const radius = regional ? Math.max(18, .023 * ys) : active ? 6 : 3.5;
      if (px < -radius || px > width + radius || py < -radius || py > height + radius) return;
      ctx.globalAlpha = active ? .96 : .65;
      ctx.strokeStyle = ivory;
      ctx.fillStyle = gold;
      ctx.shadowColor = gold;
      ctx.shadowBlur = active ? 13 : 5;
      ctx.beginPath();
      if (regional) {
        ctx.ellipse(px, py, radius * 1.28, radius, 0, 0, 2 * Math.PI);
        ctx.setLineDash([3, 6]);
        ctx.globalAlpha *= .62;
      } else {
        ctx.arc(px, py, radius, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const stop of coastalStops) {
      mark(stop, chapter === stop.key || (!destination.property && chapter === 'kilo' && stop.regional));
    }
    if (destination.property && chapter === 'kilo') mark(destination.property, true);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  function dispose() {
    removeEventListener('resize', resize);
    canvas.width = canvas.height = 0;
    canvas.remove();
  }

  return { canvas, draw, dispose };
}
