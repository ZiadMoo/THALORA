import { atlasTiles, coastFocus, coastImage, destination, globeImages } from './geography.js';
import { createAtlas } from './atlas.js';
import { introText } from './copy.js';
import { journeyChapters, runJourney } from './journey.js';
import { runOpeningLogo } from './logo.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let active = false;

async function loadImage(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export function startIntro({ app, language, resortPhoto, reveal }) {
  if (active || reducedMotion.matches) return false;
  active = true;

  const overlay = document.querySelector('#earth-intro');
  const scene = overlay.querySelector('.intro-stage');
  const skip = overlay.querySelector('.intro-skip');
  const loading = overlay.querySelector('.intro-loading');
  const credit = overlay.querySelector('.intro-credit');
  const title = overlay.querySelector('.intro-title');
  const detail = overlay.querySelector('.intro-detail');
  const note = overlay.querySelector('.intro-note');
  const progress = overlay.querySelector('.intro-progress');
  const counter = progress.querySelector('.intro-progress-count');
  const gsap = window.gsap;
  const say = key => introText(language, key);
  const oldOverflow = document.body.style.overflow;
  let earth, atlas, timeline, logo, timer, mediaTimer, coast, resort, globe;
  let handedOff = false;
  let loadingDone = false;
  let ended = false;
  let revealed = false;

  skip.textContent = say('skip');
  loading.textContent = say('loading');
  overlay.setAttribute('aria-label', 'THALORA');
  for (const node of [title, detail, note, counter]) node.textContent = '';
  overlay.hidden = false;
  overlay.classList.remove('intro-fallback');
  overlay.classList.add('is-logo-opening');
  document.body.style.overflow = 'hidden';
  app.inert = true;
  loading.hidden = false;
  credit.hidden = true;
  credit.textContent = 'NASA Earthdata · Solar System Scope';
  progress.hidden = true;
  progress.setAttribute('aria-label', say('journey'));
  progress.setAttribute('aria-valuenow', '0');
  progress.removeAttribute('aria-valuetext');
  progress.removeAttribute('style');
  skip.focus({ preventScroll: true });

  function showLabel(chapter) {
    title.textContent = chapter === 'resort' ? 'THALORA' : say(chapter);
    detail.textContent = chapter === 'kilo' ? say('area') : chapter === 'resort' && resort ? say('illustration') : '';
    note.textContent = chapter === 'kilo' && !destination.property ? say('approximate') : '';
    const index = journeyChapters.findIndex(([key]) => key === chapter) + 1;
    const count = journeyChapters.length - (resort ? 0 : 1);
    const digits = new Intl.NumberFormat(language, { minimumIntegerDigits: 2 });
    progress.setAttribute('aria-valuenow', String(index));
    progress.setAttribute('aria-valuemax', String(count));
    progress.setAttribute('aria-valuetext', title.textContent);
    progress.style.setProperty('--journey-completion', index / count);
    counter.textContent = digits.format(index) + ' / ' + digits.format(count);
    if (chapter === 'egypt') credit.textContent = 'NASA Earthdata / Blue Marble';
    if (chapter === 'mediterranean') credit.textContent = 'NASA Earthdata / Blue Marble · Landsat';
    if (index >= 5) credit.textContent = 'NASA Earthdata / Landsat · Sentinel-2';
    if (chapter === 'kilo' && !atlas) credit.textContent = 'NASA Earthdata / Landsat WELD';
    if (chapter === 'resort' && resort) credit.hidden = true;
  }

  function revealLogin() {
    if (revealed) return;
    revealed = true;
    reveal();
  }

  function releaseEarth() {
    earth?.dispose();
    earth = null;
  }

  function finish(focus = false) {
    if (ended) return;
    ended = true;
    active = false;
    clearTimeout(timer);
    clearTimeout(mediaTimer);
    timeline?.kill();
    logo?.revert();
    releaseEarth();
    atlas?.dispose();
    reducedMotion.removeEventListener('change', preferenceChanged);
    overlay.removeEventListener('keydown', onKey);
    skip.removeEventListener('click', onSkip);
    scene.replaceChildren();
    overlay.removeAttribute('style');
    overlay.querySelector('.intro-location').removeAttribute('style');
    overlay.classList.remove('is-logo-opening');
    overlay.hidden = true;
    document.body.style.overflow = oldOverflow;
    app.inert = false;
    revealLogin();
    if (focus) app.querySelector('[name="code"]')?.focus({ preventScroll: true });
  }

  const onSkip = () => finish(true);
  const preferenceChanged = event => { if (event.matches) finish(true); };
  function onKey(event) {
    if (event.key === 'Escape') finish(true);
    if (event.key === 'Tab') {
      event.preventDefault();
      skip.focus();
    }
  }

  function addImage(image, className) {
    image.className = 'intro-image ' + className;
    image.alt = '';
    scene.append(image);
    return image;
  }

  function fallback() {
    if (ended) return;
    if (revealed) return finish(true);
    timeline?.kill();
    releaseEarth();
    atlas?.dispose();
    atlas = null;
    loading.hidden = true;
    progress.hidden = true;
    timeline = gsap.timeline({ onComplete: () => finish(true) });
    const loginAt = coast ? 1.55 : .28;
    if (coast) {
      credit.hidden = false;
      coast.style.objectPosition = coastFocus(destination.property ?? destination.region);
      overlay.querySelector('.intro-location').removeAttribute('style');
      overlay.classList.add('intro-fallback');
      showLabel('kilo');
      timeline.to(coast, { opacity: 1, duration: .7, ease: 'sine.inOut' });
    } else {
      credit.hidden = true;
      title.textContent = detail.textContent = note.textContent = '';
    }
    timeline.call(revealLogin, [], loginAt)
      .to(overlay, { opacity: 0, duration: .65, ease: 'sine.inOut' }, loginAt);
  }

  skip.addEventListener('click', onSkip);
  overlay.addEventListener('keydown', onKey);
  reducedMotion.addEventListener('change', preferenceChanged);
  if (!gsap) {
    finish();
    return true;
  }

  function startJourneyWhenReady() {
    if (ended || !handedOff || !loadingDone) return;
    if (!globe) return fallback();
    const [module, day, night, clouds, detail] = globe;
    try {
      earth = module.createEarth(scene, { day, night, clouds, detail }, fallback);
      const maps = {};
      atlas = createAtlas(scene, day, maps, say);
      if (!atlas) return fallback();
      for (const { name } of atlasTiles) {
        loadImage('assets/intro/atlas/' + name + '.webp').then(image => {
          if (!ended && atlas) maps[name] = image;
        }).catch(() => {});
      }
      loading.hidden = true;
      credit.hidden = false;
      progress.hidden = false;
      timeline = runJourney({ gsap, earth, atlas, stage: overlay, resort, showLabel, releaseEarth, revealLogin, complete: () => finish(true) });
    } catch {
      fallback();
    }
  }

  function completeLoading(result) {
    if (ended || loadingDone) return;
    loadingDone = true;
    globe = result;
    clearTimeout(timer);
    clearTimeout(mediaTimer);
    startJourneyWhenReady();
  }

  logo = runOpeningLogo(gsap, overlay, () => {
    handedOff = true;
    startJourneyWhenReady();
  });

  timer = setTimeout(() => completeLoading(null), 4500);
  const coastReady = loadImage(coastImage).then(image => {
    if (!ended && !loadingDone) coast = addImage(image, 'intro-coast');
  }).catch(() => {});
  const resortReady = loadImage(resortPhoto).then(image => {
    if (!ended && !loadingDone) resort = addImage(image, 'intro-resort');
  }).catch(() => {});

  const mobile = matchMedia('(max-width: 700px)').matches;
  const dayReady = mobile ? loadImage(globeImages.dayMobile) :
    loadImage(globeImages.day).catch(() => loadImage(globeImages.dayMobile));
  const globeReady = Promise.all([
    import('./earth.js'), dayReady, loadImage(globeImages.night),
    loadImage(globeImages.clouds), loadImage(globeImages.detail)
  ]).catch(() => null);
  const optionalMedia = Promise.race([
    Promise.all([coastReady, resortReady]),
    new Promise(resolve => { mediaTimer = setTimeout(resolve, 650); })
  ]);
  Promise.all([globeReady, optionalMedia]).then(([result]) => completeLoading(result));
  return true;
}
