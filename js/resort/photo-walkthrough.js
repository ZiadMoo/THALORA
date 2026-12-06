import { interiors, portrait } from './interiors.js';

export function createWalkthrough(stage, chapters, onUnavailable, readDevices) {
  const views = chapters.map((key, at) => ({ ...interiors[key], key, at }));
  const photos = new Map();
  let position = 0;
  let backdrop;
  let closed = false;

  function load(index) {
    if (!views[index] || photos.has(index)) return;
    const image = new Image();
    const picture = document.createElement('picture');
    const source = document.createElement('source');
    source.media = '(max-width:599px)';
    source.srcset = portrait(views[index].key);
    image.className = 'walkthrough-frame';
    image.alt = '';
    image.decoding = 'async';
    image.style.objectPosition = (views[index].focus ?? .5) * 100 + '% center';
    photos.set(index, image);
    image.onload = draw;
    image.onerror = () => {
      if (chapters.length === 1 && !closed) onUnavailable();
    };
    picture.append(source, image);
    image.src = views[index].src;
    stage.append(picture);
  }

  const ready = image => image?.complete && image.naturalWidth > 0;

  function draw() {
    if (closed) return;
    const next = views.findIndex(view => view.at > position);
    const current = next < 0 ? views.length - 1 : next - 1;
    load(current);
    if (next >= 0) load(next);
    load(current + 2);
    load(current - 1);
    const at = views[current].at;
    const span = (views[next]?.at ?? at + 1) - at;
    const progress = Math.min(1, Math.max(0, (position - at) / span));
    const blend = Math.min(1, Math.max(0, (progress - .2) / .8));
    const incoming = photos.get(next);
    const base = photos.get(current);
    if (ready(base)) backdrop = base;
    const devices = readDevices?.();
    for (const [index, image] of photos) {
      if (image !== backdrop && image !== incoming && Math.abs(index - current) > 2) {
        image.onload = image.onerror = null;
        image.parentElement.remove();
        photos.delete(index);
        continue;
      }
      const front = image === incoming && ready(incoming);
      image.style.opacity = front ? blend * blend * (3 - 2 * blend) : Number(image === backdrop);
      image.style.zIndex = front ? 1 : 0;
      const advance = front ? 0 : image === base ? progress : 0;
      image.style.transform = 'scale(' + (1 + advance * .09) + ')';
      if (devices) image.style.filter = 'brightness(' + (devices.light ? .65 + devices.brightness * .0035 : .48) + ')';
    }
  }

  draw();
  return {
    seek(value) {
      position = Math.max(0, value);
      draw();
    },
    refresh: draw,
    dispose() {
      closed = true;
      for (const image of photos.values()) {
        image.onload = image.onerror = null;
        image.parentElement.remove();
      }
      photos.clear();
    }
  };
}
