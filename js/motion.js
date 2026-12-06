const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const gsap = window.gsap;
const scroll = window.ScrollTrigger;
if (gsap && scroll) gsap.registerPlugin(scroll);
let page;

export function clearMotion() {
  page?.revert();
}

export function animateView(root) {
  if (!gsap || reduced.matches) return;
  page = gsap.context(() => {
    const opening = root.querySelectorAll('[data-enter]');
    const login = root.querySelector('.login');
    const hero = root.querySelector('.hero');
    if (login) {
      gsap.from('.login-content', { opacity: 0, y: 20, rotationX: -4, transformPerspective: 900, duration: .85, ease: 'power3.out', clearProps: 'opacity,transform' });
    }
    if (opening.length) gsap.from(opening, { autoAlpha: 0, y: 16, duration: .68, stagger: .075, ease: 'power3.out' });
    if (hero && scroll) {
      gsap.to('.hero .scene', {
        yPercent: -12, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      });
    }
    root.querySelectorAll('[data-reveal-group]').forEach(group => {
      let visible = 0;
      group.querySelectorAll('[data-reveal]').forEach(card => {
        const options = { opacity: 0, y: 16, duration: .55, ease: 'power2.out' };
        if (group.classList.contains('service-form')) Object.assign(options, { rotationX: -7, transformPerspective: 900, clearProps: 'transform,opacity' });
        if (scroll && card.getBoundingClientRect().top > innerHeight * .86) {
          options.scrollTrigger = { trigger: card, start: 'top 92%', once: true };
        } else {
          options.delay = Math.min(visible++, 7) * .055;
        }
        gsap.from(card, options);
      });
    });
  }, root);
}

export function pulse(element) {
  if (!element || reduced.matches) return;
  element.classList.remove('quantity-pop');
  void element.offsetWidth;
  element.classList.add('quantity-pop');
}
