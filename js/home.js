import { services } from './data.js';
import { icon } from './ui.js';
import { interiors, portrait } from './resort/interiors.js';

// Switch to '3d' to restore the full connected Three.js walkthrough.
const walkthroughVersion = 'photos';
const importWalkthrough = () => walkthroughVersion === '3d'
  ? import('./resort/walkthrough.js')
  : import('./resort/photo-walkthrough.js');

const route = ['reception', 'bell', 'housekeeping', 'dining', 'devices', 'maintenance', 'laundry', 'theatre', 'meditation'];
const rooms = route.map(key => services.find(([service]) => service === key));

const photo = (key, first = false) => {
  const { src, focus } = interiors[key];
  return `<picture class="journey-picture"><source media="(max-width:599px)" srcset="${portrait(key)}"><img class="journey-photo" src="${src}" style="--journey-focus:${focus * 100}%" alt="" decoding="async" ${first ? 'fetchpriority="high"' : 'loading="lazy"'}></picture>`;
};

function tourControls(t) {
  return `<nav class="journey-controls" data-tour-controls aria-label="${t('tour')}" hidden>
    <div class="journey-controls-row">
      <button type="button" data-tour-step="-1" aria-label="${t('tourPrevious')}" aria-disabled="true" title="${t('tourPrevious')}">${icon('chevron-up')}</button>
      <div class="journey-select">
        ${icon('map-pin')}
        <select data-tour-destination aria-label="${t('tourDestination')}">
          <option value="0">${t('tourArrival')}</option>
          ${rooms.map(([key], index) => `<option value="${index + 1}">${t(key)}</option>`).join('')}
        </select>
        ${icon('chevrons-up-down')}
      </div>
      <button type="button" data-tour-step="1" aria-label="${t('tourNext')}" title="${t('tourNext')}">${icon('chevron-down')}</button>
    </div>
    <progress class="journey-progress" data-tour-progress aria-label="${t('tour')}" max="${rooms.length}" value="0"></progress>
  </nav>`;
}

export function homeView(t, room) {
  return `<div class="home-journey">
    ${tourControls(t)}
    <div class="journey-stage" aria-hidden="true" hidden></div>
    <div class="journey-chapters">
      <section class="journey-chapter journey-welcome" data-tour-stop="welcome">
        ${photo('welcome', true)}
        <div class="journey-copy">
          <p class="eyebrow">${t('coast')}</p>
          <h1>${t('roomWelcome', { room })}</h1>
          <p>${t('homeIntro')}</p>
          <button class="journey-action" type="button" data-action="explore-services">${t('tourStart')}${icon('arrow-down')}</button>
        </div>
      </section>
      ${rooms.map(([key, symbol], index) => `<section class="journey-chapter" data-tour-stop="${key}" ${index === 0 ? 'id="home-services" tabindex="-1"' : ''}>
        ${photo(key)}
        <div class="journey-copy">
          <span class="journey-emblem">${icon(symbol)}</span>
          <h2>${t(key)}</h2>
          <p>${t(key + 'Intro')}</p>
          <button class="journey-action" type="button" data-nav="${key}">${t(key)}${icon('arrow-up-right', 'directional')}</button>
        </div>
      </section>`).join('')}
    </div>
  </div>`;
}

export function restoreTourStop(root, key) {
  const journey = root.querySelector('.home-journey');
  const chapter = [...(journey?.querySelectorAll('[data-tour-stop]') ?? [])].find(stop => stop.dataset.tourStop === key);
  if (!chapter) return;
  if (!journey.classList.contains('has-scroll-motion')) journey.dataset.restoreStop = key;
  chapter.scrollIntoView({ block: 'start', behavior: 'instant' });
}

function mountTourControls(journey, chapters) {
  const controls = journey.querySelector('[data-tour-controls]');
  const destination = controls.querySelector('[data-tour-destination]');
  const progress = controls.querySelector('[data-tour-progress]');
  const steps = [...controls.querySelectorAll('[data-tour-step]')];
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime = new AbortController();
  const last = chapters.length - 1;
  let active;
  let frame;

  function sync() {
    frame = undefined;
    const readingLine = parseFloat(getComputedStyle(chapters[0]).scrollMarginTop) + 4;
    const index = journey.getBoundingClientRect().bottom <= innerHeight + 1
      ? last
      : chapters.findIndex(chapter => chapter.getBoundingClientRect().bottom > readingLine);
    const next = index < 0 ? last : index;
    if (next === active) {
      destination.value = String(active);
      return;
    }
    active = next;
    destination.value = String(active);
    progress.value = active;
    steps[0].setAttribute('aria-disabled', String(active === 0));
    steps[1].setAttribute('aria-disabled', String(active === last));
  }

  function schedule() {
    frame ??= requestAnimationFrame(sync);
  }

  function goTo(index, jump = false) {
    chapters[index]?.scrollIntoView({ block: 'start', behavior: jump || preference.matches ? 'instant' : 'smooth' });
  }

  for (const step of steps) {
    step.addEventListener('click', () => goTo(active + Number(step.dataset.tourStep)), { signal: lifetime.signal });
  }
  destination.addEventListener('change', () => goTo(Number(destination.value), true), { signal: lifetime.signal });
  window.addEventListener('scroll', schedule, { passive: true, signal: lifetime.signal });
  window.addEventListener('resize', schedule, { signal: lifetime.signal });
  const layout = new ResizeObserver(schedule);
  layout.observe(journey);
  controls.hidden = false;
  sync();

  return () => {
    lifetime.abort();
    layout.disconnect();
    cancelAnimationFrame(frame);
  };
}

export function mountHomeJourney(root) {
  const { gsap, ScrollTrigger } = window;
  const journey = root.querySelector('.home-journey');
  const stage = journey.querySelector('.journey-stage');
  const chapters = [...journey.querySelectorAll('.journey-chapter')];
  const unmountControls = mountTourControls(journey, chapters);
  if (!gsap || !ScrollTrigger) return unmountControls;
  const media = gsap.matchMedia();

  media.add('(prefers-reduced-motion: no-preference) and (min-height: 460px)', () => {
    let cancelled = false;
    let world;
    let travel;

    function close() {
      cancelled = true;
      travel?.scrollTrigger?.kill();
      travel?.kill();
      world?.dispose();
      stage.hidden = true;
      journey.classList.remove('has-scroll-motion');
    }

    importWalkthrough().then(({ createWalkthrough }) => {
      if (cancelled) return;
      world = createWalkthrough(stage, ['welcome', ...rooms.map(([key]) => key)], close);
      journey.classList.add('has-scroll-motion');
      stage.hidden = false;
      const restoreStop = journey.dataset.restoreStop;
      if (restoreStop) {
        delete journey.dataset.restoreStop;
        restoreTourStop(root, restoreStop);
      }

      const top = () => parseFloat(getComputedStyle(stage).top);
      const last = chapters.length - 1;
      const playhead = { distance: 0 };
      let stops = [];

      function measure() {
        stops = chapters.map(chapter => chapter.offsetTop - chapters[0].offsetTop);
        stops.push(stops[last] + chapters[last].offsetHeight);
        return stops[last + 1];
      }

      function draw() {
        const distance = Math.max(0, playhead.distance);
        const next = stops.findIndex(stop => stop > distance);
        world.seek(next < 0 ? last + 1 : next - 1 + (distance - stops[next - 1]) / (stops[next] - stops[next - 1]));
      }

      measure();
      draw();
      travel = gsap.to(playhead, {
        distance: measure,
        ease: 'none',
        onUpdate: draw,
        scrollTrigger: {
          trigger: journey,
          start: () => 'top top+=' + top(),
          end: () => 'bottom top+=' + top(),
          scrub: .42,
          invalidateOnRefresh: true,
          onRefreshInit: measure
        }
      });
    }).catch(close);

    return close;
  });

  return () => {
    unmountControls();
    media.revert();
  };
}

export function mountServiceEnvironment(stage, key, readDevices) {
  const photoUrl = new URL(interiors[key].src, document.baseURI);
  stage.style.setProperty('--service-photo', 'url("' + photoUrl.href + '")');
  stage.style.setProperty('--service-portrait', 'url("' + new URL(portrait(key), document.baseURI).href + '")');
  stage.hidden = false;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let cancelled = false;
  let world;

  function release() {
    world?.dispose();
    world = undefined;
  }

  function update() {
    if (preference.matches) {
      release();
      return;
    }
    importWalkthrough().then(({ createWalkthrough }) => {
      if (cancelled || preference.matches || world) return;
      world = createWalkthrough(stage, [key], release, readDevices);
      world.seek(0);
    }).catch(release);
  }

  preference.addEventListener('change', update);
  update();
  return {
    refresh: () => world?.refresh(),
    dispose() {
      cancelled = true;
      preference.removeEventListener('change', update);
      release();
      stage.hidden = true;
    }
  };
}
