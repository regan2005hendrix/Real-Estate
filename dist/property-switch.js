(() => {
  const arrivalKey = 'ozone-property-arrival';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const links = [...document.querySelectorAll('[data-property-switch]')];
  const imageFor = source => {
    const image = new Image();
    image.src = new URL(source, document.baseURI).href;
    return image;
  };

  if (document.documentElement.classList.contains('property-arriving')) {
    const source = sessionStorage.getItem(arrivalKey);
    sessionStorage.removeItem(arrivalKey);
    const image = imageFor(source || document.querySelector('link[rel="preload"]')?.href || '');
    Promise.race([image.decode().catch(() => {}), new Promise(resolve => setTimeout(resolve, 1700))])
      .then(() => requestAnimationFrame(() => document.documentElement.classList.remove('property-arriving')));
  }

  let switching = false;
  for (const link of links) {
    link.addEventListener('pointerenter', () => imageFor(link.dataset.to));
    link.addEventListener('focus', () => imageFor(link.dataset.to));
    link.addEventListener('click', async event => {
      if (switching) { event.preventDefault(); return; }
      if (reduceMotion.matches) return;
      event.preventDefault();
      switching = true;
      const from = new URL(link.dataset.from, document.baseURI).href;
      const to = new URL(link.dataset.to, document.baseURI).href;
      const overlay = document.createElement('div');
      overlay.id = 'property-transition';
      overlay.setAttribute('aria-hidden', 'true');
      overlay.innerHTML = '<div class="switch-plate switch-from"></div><div class="switch-plate switch-to"></div><div class="switch-light"></div><div class="switch-label"></div>';
      overlay.querySelector('.switch-from').style.backgroundImage = `url("${from}")`;
      overlay.querySelector('.switch-to').style.backgroundImage = `url("${to}")`;
      overlay.querySelector('.switch-label').textContent = link.textContent.trim();
      document.body.append(overlay);
      document.getElementById('experience').setAttribute('aria-busy', 'true');
      requestAnimationFrame(() => overlay.classList.add('visible'));
      const image = imageFor(to);
      await Promise.race([image.decode().catch(() => {}), new Promise(resolve => setTimeout(resolve, 2500))]);
      await new Promise(resolve => setTimeout(resolve, 380));
      const duration = 2150;
      overlay.classList.add('moving');
      const start = performance.now();
      const animate = now => {
        const linear = Math.min(1, (now - start) / duration);
        const progress = linear * linear * (3 - 2 * linear);
        const edge = -8 + progress * 116;
        overlay.querySelector('.switch-to').style.clipPath = `polygon(0 0, ${edge}% 0, ${edge}% 100%, 0 100%)`;
        overlay.querySelector('.switch-light').style.left = `${edge}%`;
        if (linear < 1) requestAnimationFrame(animate);
        else {
          sessionStorage.setItem(arrivalKey, to);
          location.assign(link.href);
        }
      };
      requestAnimationFrame(animate);
    });
  }
})();
