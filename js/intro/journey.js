import { atlasCamera } from './camera.js';

export const journeyChapters = [
  ['africa', .86], ['northAfrica', 3.45], ['egypt', 6.15], ['mediterranean', 8.25],
  ['alamein', 10], ['abdel', 11.85], ['sidi', 15.25], ['kilo', 17.05], ['resort', 19]
];

// Keep camera and route drawing on their original clock, with a faster coastal leg.
const pacing = [[0, 0], [4.2, 3.2], [9.2, 6.55], [19, 11.55], [21.2, 13.45]];

function playbackTime(time) {
  const index = pacing.findIndex(([end], index) => index > 0 && time <= end);
  const endIndex = index < 0 ? pacing.length - 1 : index;
  const [start, startAt] = pacing[endIndex - 1];
  const [end, endAt] = pacing[endIndex];
  return startAt + (time - start) / (end - start) * (endAt - startAt);
}

export function runJourney({ gsap, earth, atlas, stage, resort, showLabel, releaseEarth, revealLogin, complete }) {
  const state = { light: 0, stars: 0, globe: 0, time: 0 };
  const firstMapView = atlasCamera(4.2);
  let renderGlobe = true;
  let currentChapter = '';

  function draw() {
    const { globe, light, stars, time } = state;
    if (renderGlobe) {
      const turn = 1 - (1 - globe) ** 1.65;
      earth.draw({
        light, stars,
        lat: gsap.utils.interpolate(10, firstMapView.lat, turn),
        lon: gsap.utils.interpolate(-14, firstMapView.lon, turn),
        distance: 1.64 + 3.89 * (1 - globe) ** 1.28,
        spin: .15 * globe,
        cloudDrift: .023 * globe,
        offset: .14 * (1 - globe),
        rise: -.11 * (1 - globe)
      });
    }
    if (time >= 4.15 && (!resort || time < 20.05)) atlas.draw(atlasCamera(time), time, currentChapter);
  }
  const timeline = gsap.timeline({
    onUpdate: draw,
    onComplete: complete
  });
  const label = stage.querySelector('.intro-location');
  const progress = stage.querySelector('.intro-progress');
  function chapter(name, time) {
    const at = playbackTime(time);
    timeline.to(label, { opacity: 0, y: -6, duration: .16, ease: 'power1.in' }, at - .16)
      .call(() => {
        currentChapter = name;
        showLabel(name);
      }, [], at)
      .fromTo(label, { y: 11, opacity: 0 }, { opacity: 1, y: 0, duration: .32, ease: 'power2.out', immediateRender: false }, at);
  }
  draw();
  for (let index = 1; index < pacing.length; index++) {
    const [time, at] = pacing[index];
    const [, previousAt] = pacing[index - 1];
    timeline.to(state, { time, duration: at - previousAt, ease: 'none' }, previousAt);
  }
  timeline.to(state, { stars: .68, duration: 1.05, ease: 'sine.out' }, 0)
    .to(state, { light: 1, duration: .88, ease: 'sine.out' }, 0)
    .to(state, { globe: 1, duration: playbackTime(5.4), ease: 'sine.inOut' }, 0)
    .to(progress, { opacity: 1, duration: .4, ease: 'sine.out' }, playbackTime(.85))
    .to(atlas.canvas, { opacity: 1, duration: playbackTime(5.43) - playbackTime(4.2), ease: 'sine.inOut' }, playbackTime(4.2))
    .call(() => {
      renderGlobe = false;
      releaseEarth();
    }, [], playbackTime(5.43));

  for (const [name, time] of journeyChapters) {
    if (name !== 'resort' || resort) chapter(name, time);
  }
  if (resort) {
    timeline.to(resort, { opacity: 1, scale: 1, duration: .9, ease: 'sine.inOut' }, playbackTime(19));
  }
  const loginAt = playbackTime(20.44);
  timeline.call(revealLogin, [], loginAt)
    .to(stage, { opacity: 0, duration: playbackTime(21.2) - loginAt, ease: 'sine.inOut' }, loginAt);
  return timeline;
}
