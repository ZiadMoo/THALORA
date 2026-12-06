export function openReceptionPilot(trigger, gsap) {
  const dialog = document.createElement('dialog');
  dialog.className = 'reception-pilot';
  dialog.setAttribute('aria-label', trigger.textContent.trim());
  const stage = document.createElement('div');
  stage.className = 'reception-pilot-stage';
  const controls = document.createElement('div');
  controls.className = 'reception-pilot-controls';
  const label = document.createElement('label');
  label.textContent = trigger.dataset.position;
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.max = '2';
  slider.step = '.01';
  slider.value = '0';
  slider.disabled = true;
  label.append(slider);
  const closeButton = document.createElement('button');
  closeButton.className = 'btn-soft';
  closeButton.textContent = trigger.dataset.close;
  closeButton.type = 'button';
  controls.append(label, closeButton);
  dialog.append(stage, controls);
  document.body.append(dialog);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const playhead = { position: 0 };
  let world;
  let tween;
  let disposed = false;

  function unavailable() {
    if (disposed) return;
    tween?.kill();
    world?.dispose();
    world = undefined;
    stage.textContent = trigger.dataset.fallback;
    slider.disabled = true;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    reduced.removeEventListener('change', respectMotion);
    tween?.kill();
    world?.dispose();
    if (dialog.open) dialog.close();
    dialog.remove();
  }

  function respectMotion() {
    if (reduced.matches) unavailable();
  }

  dialog.addEventListener('close', dispose);
  closeButton.addEventListener('click', dispose);
  reduced.addEventListener('change', respectMotion);
  function move(position) {
    tween?.kill();
    if (gsap) {
      tween = gsap.to(playhead, { position, duration: .4, ease: 'power2.out', onUpdate: () => world?.seek(playhead.position) });
    } else world?.seek(position);
  }
  slider.addEventListener('input', () => move(Number(slider.value)));
  stage.addEventListener('wheel', event => {
    if (!world || event.ctrlKey) return;
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1);
    slider.value = String(Math.max(0, Math.min(2, Number(slider.value) + delta / 850)));
    move(Number(slider.value));
  }, { passive: false });
  dialog.showModal();
  if (reduced.matches) unavailable();
  else import('./walkthrough.js').then(({ createWalkthrough }) => {
    if (disposed || reduced.matches) return;
    world = createWalkthrough(stage, ['welcome', 'reception', 'bell'], unavailable, undefined, { receptionPilot: true });
    slider.disabled = false;
  }).catch(unavailable);

  return dispose;
}
