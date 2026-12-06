const mechanisms = {
  chain: { hint: 'pullChain', travel: 37, threshold: 23 },
  touch: { hint: 'touchLamp' },
  rotary: { hint: 'turnKnob', travel: 56, threshold: 24 },
  push: { hint: 'pressLamp' },
  toggle: { hint: 'flipSwitch' },
  foot: { hint: 'pressFootSwitch' }
};

export function lampPreview(t, key, fixture, on, level) {
  const { model, control } = fixture;
  return `<div class="lamp-scene" data-model="${model}" data-mechanism="${control}" style="--lamp-energy:${on ? level / 100 : 0}">
    <span class="lamp-wash" aria-hidden="true"></span><span class="lamp-pool" aria-hidden="true"></span>
    <span class="lamp-model" aria-hidden="true"><span class="lamp-shadow"></span><span class="lamp-base"></span><span class="lamp-stem"></span><span class="lamp-bulb"></span><span class="lamp-shade"></span></span>
    <span class="lamp-control-anchor">
      ${control === 'chain' ? `<span class="lamp-chain" aria-hidden="true">${'<i></i>'.repeat(11)}</span>` : ''}
      <button class="lamp-control" type="button" data-lamp-control="${key}" aria-label="${t(key)} · ${t(mechanisms[control].hint)}" aria-pressed="${on}"><span aria-hidden="true"></span></button>
    </span>
  </div><small class="lamp-hint">${t(mechanisms[control].hint)}</small>`;
}

export function mountLampControls(root, toggle) {
  const lifetime = new AbortController();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gsap = window.gsap;
  const cleanups = [];
  const options = { signal: lifetime.signal };

  for (const button of root.querySelectorAll('[data-lamp-control]')) {
    const scene = button.closest('.lamp-scene');
    const kind = scene.dataset.mechanism;
    const { travel, threshold } = mechanisms[kind];
    const beads = [...scene.querySelectorAll('.lamp-chain i')];
    const motion = { x: 0, y: 0 };
    let press;
    let settle;

    function draw() {
      if (kind === 'chain') {
        let previousX = 0;
        let previousY = 0;
        beads.forEach((bead, index) => {
          const fraction = (index + 1) / beads.length;
          const x = motion.x * fraction ** 1.55;
          const y = (27 + motion.y) * fraction;
          const angle = Math.atan2(previousX - x, y - previousY);
          bead.style.height = `${Math.hypot(x - previousX, y - previousY)}px`;
          bead.style.transform = `translate(${previousX}px,${previousY}px) rotate(${angle}rad)`;
          previousX = x;
          previousY = y;
        });
        button.style.transform = `translate(${motion.x}px,${27 + motion.y}px)`;
      } else if (kind === 'rotary') {
        scene.style.setProperty('--control-motion', `${motion.y}deg`);
      } else {
        scene.style.setProperty('--control-motion', motion.y);
      }
    }

    function release(event, cancelled = false) {
      if (press?.id !== event.pointerId) return;
      const bounds = press.bounds;
      const inside = event.clientX >= bounds.left - 12 && event.clientX <= bounds.right + 12 &&
        event.clientY >= bounds.top - 12 && event.clientY <= bounds.bottom + 12;
      const reached = kind === 'rotary' ? Math.abs(motion.y) >= threshold : motion.y >= threshold;
      const activate = !cancelled && (travel ? reached : inside);
      press = undefined;
      if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
      if (activate) toggle(button.dataset.lampControl);
      settle?.kill();
      if (gsap && !reduced.matches) {
        settle = gsap.timeline({ onUpdate: draw });
        settle.to(motion, { y: 0, duration: kind === 'chain' ? .65 : .36, ease: 'elastic.out(1,.48)' }, 0);
        if (kind === 'chain') {
          settle.to(motion, { x: motion.x * -.28 - (activate && Math.abs(motion.x) < 2 ? 3 : 0), duration: .2, ease: 'sine.out' }, 0);
          settle.to(motion, { x: 0, duration: .65, ease: 'elastic.out(1,.36)' }, .2);
        }
      } else {
        motion.x = motion.y = 0;
        draw();
      }
    }

    button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || press) return;
      settle?.kill();
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, bounds: button.getBoundingClientRect() };
      button.setPointerCapture(event.pointerId);
      motion.x = 0;
      motion.y = travel ? 0 : 1;
      draw();
    }, options);
    button.addEventListener('pointermove', event => {
      if (press?.id !== event.pointerId) return;
      const dx = event.clientX - press.x;
      const dy = event.clientY - press.y;
      if (kind === 'chain') {
        motion.x = Math.max(-16, Math.min(16, dx * .58));
        motion.y = Math.max(0, Math.min(travel, dy * .86));
      } else if (kind === 'rotary') {
        motion.y = Math.max(-travel, Math.min(travel, (dx - dy) * 1.4));
      } else if (kind === 'toggle') {
        const direction = button.getAttribute('aria-pressed') === 'true' ? 1 : -1;
        motion.y = Math.max(0, Math.min(2, 1 + dy * direction / 18));
      }
      draw();
    }, options);
    button.addEventListener('pointerup', release, options);
    button.addEventListener('pointercancel', event => release(event, true), options);
    button.addEventListener('lostpointercapture', event => release(event, true), options);
    button.addEventListener('click', event => {
      if (event.detail === 0) toggle(button.dataset.lampControl);
    }, options);
    draw();
    cleanups.push(() => settle?.kill());
  }

  return () => {
    lifetime.abort();
    cleanups.forEach(cleanup => cleanup());
  };
}
