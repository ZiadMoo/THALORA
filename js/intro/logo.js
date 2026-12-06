export function runOpeningLogo(gsap, overlay, handoff) {
  const opening = overlay.querySelector('.intro-opening');
  const mast = overlay.querySelector('.intro-brand');
  const wordmark = opening.querySelector('.intro-wordmark');
  const letters = [...wordmark.children];
  const first = letters[0];
  const last = letters.at(-1);
  const middle = letters.slice(1, -1);

  // Start both end letters as one centered pair, then move them into the measured wordmark.
  const pairStart = () => (wordmark.offsetWidth - first.offsetWidth - last.offsetWidth) / 2;
  const offsetFirst = () => pairStart() - first.offsetLeft;
  const offsetLast = () => pairStart() + first.offsetWidth - last.offsetLeft;
  return gsap.context(() => {
    gsap.timeline({ onComplete: () => overlay.classList.remove('is-logo-opening') }).timeScale(1.2)
      .set(first, { x: offsetFirst }, .16)
      .set(last, { x: offsetLast }, .16)
      .fromTo([first, last], { opacity: .015, filter: 'blur(8px)' }, {
        opacity: 1, filter: 'blur(0px)', ease: 'sine.inOut', duration: .88, immediateRender: false
      }, .16)
      .to([first, last], { x: 0, duration: 1.08, ease: 'sine.inOut' }, 1.06)
      .fromTo(middle, { opacity: 0, yPercent: 7.5, filter: 'blur(4px)' }, {
        opacity: 1, yPercent: 0, filter: 'blur(0px)', stagger: .082,
        duration: .48, ease: 'power2.out', immediateRender: false
      }, 1.68)
      .call(handoff, [], 2.96)
      .to(wordmark, { opacity: 0, scale: 1.055, duration: .54, ease: 'sine.inOut' }, 2.96)
      .to(opening, { autoAlpha: 0, duration: .7, ease: 'sine.inOut' }, 3.02)
      .fromTo(mast, { autoAlpha: 0 }, { autoAlpha: 1, duration: .36, immediateRender: false }, 3.42);
  }, opening);
}
