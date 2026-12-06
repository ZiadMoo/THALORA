export const loginPhoto = 'assets/images/inside/login.jpeg';

const photos = [loginPhoto, 'assets/images/login/lighthouse.webp', 'assets/images/login/beachfront.webp'];
const interval = 7500;

export function mountLoginSlideshow(app, t) {
  const stage = app.querySelector('.login-background');
  const toggle = app.querySelector('[data-login-slideshow]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime = new AbortController();
  const images = new Map([[0, stage.querySelector('img')]]);
  let active = 0;
  let next = 1;
  let timer;
  let loading = false;
  let paused = reduced.matches;

  const playing = () => !paused && !app.inert && !document.hidden && !lifetime.signal.aborted;

  function schedule() {
    clearTimeout(timer);
    stage.classList.toggle('is-paused', !playing());
    toggle.textContent = t(paused ? 'playLoginPhotos' : 'pauseLoginPhotos');
    if (playing() && !loading) timer = setTimeout(advance, interval);
  }

  async function advance() {
    if (!playing()) return;
    loading = true;
    const index = next;
    next = (next + 1) % photos.length;
    let image = images.get(index);
    try {
      if (!image) {
        image = new Image();
        image.alt = '';
        image.src = photos[index];
        await image.decode();
        if (lifetime.signal.aborted) return;
        images.set(index, image);
        stage.append(image);
        image.getBoundingClientRect();
      }
      if (playing() && active !== index) {
        stage.querySelector('.is-leaving')?.classList.remove('is-leaving');
        images.get(active).classList.replace('is-current', 'is-leaving');
        image.classList.add('is-current');
        active = index;
      }
    } catch {
      // Skip an unavailable photo and retain the current background.
    } finally {
      loading = false;
      if (!lifetime.signal.aborted) schedule();
    }
  }

  const observer = new MutationObserver(schedule);
  observer.observe(app, { attributes: true, attributeFilter: ['inert'] });
  toggle.addEventListener('click', () => { paused = !paused; schedule(); }, { signal: lifetime.signal });
  reduced.addEventListener('change', () => { paused = reduced.matches; schedule(); }, { signal: lifetime.signal });
  document.addEventListener('visibilitychange', schedule, { signal: lifetime.signal });
  schedule();
  return () => {
    lifetime.abort();
    observer.disconnect();
    clearTimeout(timer);
  };
}
