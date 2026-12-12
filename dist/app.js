(() => {
  const experience = document.getElementById('experience');
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d', { alpha: false });
  const glow = document.createElement('canvas');
  const gctx = glow.getContext('2d');
  const roofStage = document.getElementById('roof-stage');
  const amenityStage = document.getElementById('amenity-stage');
  const amenityPanel = document.getElementById('amenity-panel');
  const amenityExterior = amenityStage.querySelector('.amenity-exterior');
  const amenityPhoto = document.getElementById('amenity-photo');
  const amenityPrevious = document.getElementById('amenity-previous');
  const residenceStage = document.getElementById('residence-stage');
  const residenceExterior = document.getElementById('residence-exterior');
  const residencePanel = document.getElementById('residence-panel');
  const groundPanel = document.getElementById('ground-panel');
  const groundStage = document.getElementById('ground-stage');
  const residenceInterior = document.getElementById('residence-interior');
  const residenceOutlook = document.getElementById('residence-outlook');
  const residenceViews = [...document.querySelectorAll('.residence-view')];
  const numberOld = document.getElementById('number-old');
  const numberNew = document.getElementById('number-new');
  const tierName = document.getElementById('tier-name');
  const tierRange = document.getElementById('tier-range');
  const cardNote = document.getElementById('card-note');
  const cardCategory = document.getElementById('card-category');
  const enter = document.getElementById('enter');
  const enterLabel = document.getElementById('enter-label');
  const chapterTitle = document.getElementById('chapter-title');
  const weatherCapsule = document.getElementById('weather-capsule');
  const weatherChoice = document.getElementById('weather-choice');
  const weatherOptions = [...document.querySelectorAll('.weather-option')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const sources = {
    dusk: './assets/ozone-hero.webp',
    night: './assets/ozone-night.webp',
    fog: './assets/ozone-fog.webp',
    sunrise: './assets/ozone-sunrise.webp'
  };
  // A few faint stars and city windows placed on the actual New York night plate.
  const nightStars = [[190,170],[425,270],[654,145],[1035,175],[1248,310],[1520,210]];
  const nightWindows = [[94,735],[160,763],[256,721],[349,754],[407,738],[482,755],[563,705],[645,725],[715,744],[927,723],[1003,721],[1109,747],[1186,736],[1262,763],[1333,742],[1424,750],[1493,721],[1578,754],[1638,728]];
  const amenities = {
    1: { name: 'THE PLAY ROOM', title: 'A world to discover', note: 'A beautifully considered space for little imaginations.', file: 'play' },
    2: { name: 'THE CINEMA', title: 'Private screenings', note: 'Your own cinema, just a few floors from home.', file: 'cinema' },
    3: { name: 'THE AUDITORIUM', title: 'A place to gather', note: 'An intimate stage for events and shared moments.', file: 'auditorium' },
    4: { name: 'THE TURF', title: 'Room to play', note: 'A generous net-enclosed field above the city.', file: 'turf' },
    5: { name: 'THE GYM', title: 'Strength in the sky', note: 'A spacious setting to move, stretch, and recharge.', file: 'gym' }
  };
  const residenceTiers = [
    { min: 6, max: 19, key: '01', name: 'THE ARRIVAL', note: 'New York begins at your doorstep.' },
    { min: 20, max: 39, key: '20', name: 'THE GARDENS', note: 'A quieter view above the city.' },
    { min: 40, max: 49, key: '40', name: 'THE CITY', note: 'The city, beautifully close.' },
    { min: 50, max: 59, key: '50', name: 'THE TERRACES', note: 'A wider view of New York.' },
    { min: 60, max: 69, key: '60', name: 'THE HORIZON', note: 'The city begins to fall away.' },
    { min: 70, max: 79, key: '70', name: 'THE SKYLINE', note: 'Space to see beyond the city.' },
    { min: 80, max: 89, key: '80', name: 'THE SKY', note: 'The horizon takes the room.' },
    { min: 90, max: 108, key: '90', name: 'THE PINNACLE', note: 'Almost one with the sky.' }
  ];
  const residencePreloads = new Map();
  const images = {};
  for (const [name, src] of Object.entries(sources)) {
    const im = new Image();
    im.onload = draw;
    im.src = src;
    images[name] = im;
  }

  // Twenty measurements from the ruler overlay, in source-image pixels.
  const outline = [
    [44,810,860],[88,810,865],[133,810,865],[177,809,865],
    [221,808,865],[266,808,865],[310,810,866],[354,811,868],
    [399,811,869],[443,811,869],[487,810,867],[531,809,867],
    [576,808,867],[620,807,867],[664,807,868],[709,808,870],
    [753,809,872],[797,809,873],[842,807,874],[886,805,876]
  ];
  const sourceW = 1672, sourceH = 941;
  let w = 0, h = 0, dpr = 1;
  let selected = 72;
  let weather = 'dusk';
  let transition = null;
  let raf = 0;
  let nightTimer = 0;
  let holdTimer = 0, holdInterval = 0;
  let residenceRun = 0, activeResidenceLevel = null, preloadTimer = 0;
  let roofRun = 0;
  let amenityRun = 0, activeAmenityLevel = null;

  function size() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    glow.width = Math.ceil(w / 4);
    glow.height = Math.ceil(h / 4);
    if (activeResidenceLevel !== null) setResidenceTarget(activeResidenceLevel);
    if (activeAmenityLevel !== null) setAmenityTarget(activeAmenityLevel);
    draw();
  }

  function cover() {
    const s = Math.max(w / sourceW, h / sourceH);
    return { x: (w - sourceW * s) / 2, y: (h - sourceH * s) / 2, s };
  }
  function toScreen(x, y) {
    const c = cover();
    return [c.x + x * c.s, c.y + y * c.s];
  }
  function fromScreen(x, y) {
    const c = cover();
    return [(x - c.x) / c.s, (y - c.y) / c.s];
  }
  function edgesAt(y) {
    const yy = Math.max(outline[0][0], Math.min(outline.at(-1)[0], y));
    for (let i = 0; i < outline.length - 1; i++) {
      const a = outline[i], b = outline[i + 1];
      if (yy >= a[0] && yy <= b[0]) {
        const t = (yy - a[0]) / (b[0] - a[0]);
        return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      }
    }
    return [outline.at(-1)[1], outline.at(-1)[2]];
  }
  function towerPath(c) {
    c.beginPath();
    outline.forEach((p, i) => {
      const [x, y] = toScreen(p[1], p[0]);
      if (!i) c.moveTo(x, y); else c.lineTo(x, y);
    });
    [...outline].reverse().forEach(p => {
      const [x, y] = toScreen(p[2], p[0]);
      c.lineTo(x, y);
    });
    c.closePath();
  }
  function paintImage(im) {
    if (!im || !im.complete || !im.naturalWidth) return;
    const c = cover();
    ctx.drawImage(im, c.x, c.y, sourceW * c.s, sourceH * c.s);
  }
  function noise(x, y, drift) {
    let n = (x + drift * 19) * 374761393 + (y - drift * 11) * 668265263;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function paintWeather() {
    if (!transition) return paintImage(images[weather]);
    const p = Math.min(1, (performance.now() - transition.start) / transition.duration);
    paintImage(images[transition.from]);
    const fade = p * p * (3 - 2 * p);
    ctx.save();
    ctx.globalAlpha = fade;
    paintImage(images[transition.to]);
    ctx.restore();
    const cols = 100, rows = 56, cw = w / cols, ch = h / rows;
    const drift = Math.floor((performance.now() - transition.start) / 120);
    ctx.save();
    ctx.beginPath();
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (noise(x, y, drift) < p * 1.18 - .09) ctx.rect(x * cw, y * ch, cw + 1, ch + 1);
      }
    }
    ctx.clip();
    ctx.globalAlpha = .055 * Math.sin(Math.PI * p);
    paintImage(images[transition.to]);
    ctx.restore();
    if (p >= 1) {
      weather = transition.to;
      transition = null;
    } else requestDraw();
  }
  function paintNightMotion(now) {
    if (!['weather','select'].includes(experience.dataset.mode) || reducedMotion.matches || !images.night.naturalWidth) return;
    const progress = transition ? Math.min(1, (now - transition.start) / transition.duration) : 1;
    const strength = transition?.to === 'night' ? progress : transition?.from === 'night' ? 1 - progress : weather === 'night' ? 1 : 0;
    if (strength <= 0) return;
    const c = cover();
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.shadowColor = 'rgba(228,236,255,.9)';
    ctx.shadowBlur = 12;
    for (let i = 0; i < nightStars.length; i++) {
      const [x, y] = nightStars[i];
      const pulse = .5 + .5 * Math.sin(now * (.00072 + i % 4 * .00016) + i * 2.18);
      const alpha = strength * (.12 + .45 * pulse * pulse * pulse);
      ctx.fillStyle = `rgba(237,242,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(c.x + x * c.s, c.y + y * c.s, 1.15 + i % 3 * .14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowColor = 'rgba(255,193,110,.85)';
    ctx.shadowBlur = 8;
    for (let i = 0; i < nightWindows.length; i++) {
      const [x, y] = nightWindows[i];
      const pulse = .5 + .5 * Math.sin(now * (.00055 + i % 5 * .00011) + i * 2.399);
      const alpha = strength * (.08 + .48 * Math.pow(pulse, 5));
      const r = Math.max(1.15, c.s * 1.55);
      ctx.fillStyle = `rgba(255,205,137,${alpha})`;
      ctx.fillRect(c.x + x * c.s - r, c.y + y * c.s - r, r * 2, r * 2);
    }
    ctx.restore();
  }
  function highlight() {
    if (experience.dataset.mode !== 'select') return;
    const roof = selected === 'roof';
    const ground = selected === 'ground';
    const sourceY = roof ? 91 : ground ? 886 : 886 - (selected - 1) / 107 * (886 - 133);
    const [left, right] = edgesAt(sourceY);
    const [lx, yy] = toScreen(left, sourceY), [rx] = toScreen(right, sourceY);
    gctx.setTransform(1, 0, 0, 1, 0, 0);
    gctx.clearRect(0, 0, glow.width, glow.height);
    gctx.save();
    gctx.scale(.25, .25);
    towerPath(gctx);
    gctx.clip();
    gctx.shadowColor = 'rgba(255,177,80,.94)';
    gctx.shadowBlur = roof ? 44 : 32;
    gctx.fillStyle = roof ? 'rgba(255,180,82,.32)' : 'rgba(255,181,77,.53)';
    if (roof) {
      const [, top] = toScreen(0, 38), [, bottom] = toScreen(0, 151);
      gctx.fillRect(lx - 45, top, rx - lx + 90, bottom - top);
    } else gctx.fillRect(lx - 30, yy - 18, rx - lx + 60, 36);
    gctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(glow, 0, 0, w, h);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = 'rgba(255,238,192,.97)';
    ctx.lineWidth = 1.4;
    ctx.shadowColor = '#ffc177';
    ctx.shadowBlur = 16;
    if (roof) {
      ctx.beginPath();
      for (const p of outline.filter(p => p[0] <= 133)) {
        const [x, y] = toScreen(p[1], p[0]);
        if (p === outline[0]) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (const p of [...outline.filter(p => p[0] <= 133)].reverse()) {
        const [x, y] = toScreen(p[2], p[0]);
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(lx, yy); ctx.lineTo(rx, yy); ctx.stroke();
    }
    const lineEnd = Math.min(w - 40, rx + (w < 700 ? 65 : 110));
    ctx.beginPath(); ctx.moveTo(rx + 6, yy); ctx.lineTo(lineEnd, yy); ctx.stroke();
    ctx.beginPath(); ctx.arc(rx + 6, yy, 2.5, 0, Math.PI * 2); ctx.fillStyle = '#fff1ce'; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff9ec';
    ctx.font = '600 10px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(roof ? 'THE CROWN' : ground ? 'GROUND FLOOR' : amenities[selected] ? `LEVEL ${selected} · ${amenities[selected].name.slice(4)}` : `LEVEL ${selected}`, lineEnd + 9, yy + 3);
    ctx.restore();
  }
  function draw() {
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    paintWeather();
    paintNightMotion(performance.now());
    highlight();
    const nightVisible = ['weather','select'].includes(experience.dataset.mode) && !reducedMotion.matches && !document.hidden && (weather === 'night' || transition?.from === 'night');
    if (nightVisible && !nightTimer) nightTimer = setTimeout(() => { nightTimer = 0; requestDraw(); }, 75);
    if (!nightVisible && nightTimer) { clearTimeout(nightTimer); nightTimer = 0; }
  }
  function requestDraw() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; draw(); });
  }
  function tierFor(level) {
    if (level === 'roof') return { name: 'THE CROWN', range: 'ROOF', note: 'The city ends. The sky begins.' };
    if (level === 'ground') return { name: 'THE ARRIVAL', range: 'GROUND', note: 'Step into a new perspective.' };
    if (amenities[level]) return { ...amenities[level], range: 'AMENITY' };
    const tier = residenceTiers.find(item => level >= item.min && level <= item.max);
    return { ...tier, range: `${tier.min}—${tier.max}` };
  }
  function residenceAsset(tier, view) {
    return `./assets/residences/ozone-level-${tier.key}-${view}.webp`;
  }
  function prefetchTier(tier) {
    if (!tier.key) return;
    for (const view of ['interior', 'outlook']) {
      const src = residenceAsset(tier, view);
      if (residencePreloads.has(src)) continue;
      const image = new Image();
      image.src = src;
      residencePreloads.set(src, image);
    }
  }
  function schedulePrefetch(tier) {
    clearTimeout(preloadTimer);
    preloadTimer = setTimeout(() => prefetchTier(tier), 220);
  }
  function setLevel(next) {
    if (typeof next === 'number') next = Math.max(1, Math.min(108, next));
    if (next === selected) return;
    const old = selected;
    selected = next;
    numberOld.textContent = old === 'roof' ? 'ROOF' : old === 'ground' ? 'G' : old;
    numberNew.textContent = next === 'roof' ? 'ROOF' : next === 'ground' ? 'G' : next;
    numberNew.classList.toggle('roof-number', next === 'roof');
    numberOld.classList.remove('swap-out'); numberNew.classList.remove('swap-in');
    void numberOld.offsetWidth;
    numberOld.classList.add('swap-out'); numberNew.classList.add('swap-in');
    const tier = tierFor(next);
    tierName.textContent = tier.name; tierRange.textContent = tier.range; cardNote.textContent = tier.note;
    cardCategory.textContent = amenities[next] ? 'THE AMENITIES' : next === 'ground' ? 'THE ARRIVAL' : next === 'roof' ? 'THE CROWN' : 'THE RESIDENCES';
    enterLabel.textContent = next === 'roof' ? 'Enter the crown' : next === 'ground' ? 'Explore the reception' : amenities[next] ? `Explore ${tier.name.toLowerCase()}` : `Enter level ${next}`;
    enter.classList.toggle('roof', next === 'roof');
    if (amenities[next]) { const image = new Image(); image.src = `./assets/amenities/ozone-${amenities[next].file}.webp`; }
    schedulePrefetch(tier);
    requestDraw();
  }
  function step(delta) {
    if (selected === 'roof') return setLevel(delta < 0 ? 108 : 'roof');
    if (selected === 'ground') return setLevel(delta > 0 ? 1 : 'ground');
    if (selected === 108 && delta > 0) return setLevel('roof');
    if (selected === 1 && delta < 0) return setLevel('ground');
    setLevel(selected + delta);
  }
  function stopHold() {
    clearTimeout(holdTimer); clearInterval(holdInterval);
    holdTimer = 0; holdInterval = 0;
  }
  for (const [id, delta] of [['up', 1], ['down', -1]]) {
    const button = document.getElementById(id);
    button.addEventListener('pointerdown', e => {
      e.preventDefault(); button.setPointerCapture(e.pointerId);
      step(delta); stopHold();
      holdTimer = setTimeout(() => { holdInterval = setInterval(() => step(delta), 115); }, 340);
    });
    button.addEventListener('pointerup', stopHold);
    button.addEventListener('pointercancel', stopHold);
    button.addEventListener('lostpointercapture', stopHold);
    button.addEventListener('click', e => { if (e.detail === 0) step(delta); });
  }
  window.addEventListener('keydown', e => {
    if (['residence','ground','amenity'].includes(experience.dataset.mode) && e.key === 'Escape') {
      e.preventDefault(); setMode('select'); return;
    }
    if (experience.dataset.mode !== 'select') return;
    if (e.key === 'ArrowUp') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowDown') { e.preventDefault(); step(-1); }
  });
  canvas.addEventListener('pointermove', e => {
    if (experience.dataset.mode !== 'select') return;
    const [x, y] = fromScreen(e.clientX, e.clientY);
    if (y < 35 || y > 920) return;
    const [l, r] = edgesAt(y);
    if (x < l || x > r) return;
    if (y < 133) setLevel('roof');
    else if (y > 886) setLevel('ground');
    else setLevel(1 + Math.round((886 - y) / (886 - 133) * 107));
  });
  canvas.addEventListener('click', e => {
    if (experience.dataset.mode !== 'select') return;
    const [x, y] = fromScreen(e.clientX, e.clientY);
    if (y < 35 || y > 920) return;
    const [left, right] = edgesAt(y);
    if (x < left || x > right) return;
    setLevel(y < 133 ? 'roof' : y > 886 ? 'ground' : 1 + Math.round((886 - y) / (886 - 133) * 107));
    enter.click();
  });
  for (const glass of document.querySelectorAll('.glass,.glass-control')) {
    glass.addEventListener('pointermove', e => {
      const box = glass.getBoundingClientRect();
      glass.style.setProperty('--mx', `${e.clientX - box.left}px`);
      glass.style.setProperty('--my', `${e.clientY - box.top}px`);
    });
  }

  function weatherUI() {
    const active = weatherOptions.find(b => b.dataset.weather === weather);
    if (!active) return;
    weatherOptions.forEach(b => {
      const yes = b === active;
      b.classList.toggle('active', yes);
      b.setAttribute('aria-pressed', yes ? 'true' : 'false');
    });
    weatherChoice.style.width = `${active.offsetWidth}px`;
    weatherChoice.style.transform = `translateX(${active.offsetLeft - 4}px)`;
  }
  function changeWeather(next) {
    if (next === weather && !transition) return;
    if (transition) weather = transition.to;
    transition = { from: weather, to: next, start: performance.now(), duration: reducedMotion.matches ? 1 : 1050 };
    weather = next;
    weatherUI();
    requestDraw();
  }
  weatherOptions.forEach(button => button.addEventListener('click', () => changeWeather(button.dataset.weather)));
  weatherCapsule.addEventListener('pointermove', e => {
    const box = weatherCapsule.getBoundingClientRect();
    weatherCapsule.style.setProperty('--lens-x', `${e.clientX - box.left}px`);
    weatherCapsule.style.setProperty('--lens-y', `${e.clientY - box.top}px`);
  });
  weatherCapsule.addEventListener('pointerleave', () => {
    weatherCapsule.style.setProperty('--lens-x', '-100px');
    weatherCapsule.style.setProperty('--lens-y', '-100px');
  });

  function setMode(mode) {
    if (mode !== 'playing') {
      roofRun++;
      roofStage.dataset.phase = 'start';
    }
    if (mode !== 'residence') {
      residenceRun++;
      residencePanel.classList.remove('ready');
      residencePanel.inert = true;
      residenceStage.dataset.phase = 'start';
      residenceStage.classList.remove('entered');
      activeResidenceLevel = null;
    }
    if (mode !== 'ground') {
      groundPanel.inert = true;
      groundStage.setAttribute('aria-hidden', 'true');
      window.OzoneGroundViewer?.stop();
    }
    if (mode !== 'amenity') {
      amenityRun++;
      amenityPanel.inert = true;
      amenityPanel.classList.remove('ready');
      amenityStage.dataset.phase = 'start';
      amenityStage.classList.remove('panorama-ready');
      window.OzoneAmenityViewer?.stop();
      activeAmenityLevel = null;
    }
    experience.dataset.mode = mode;
    if (mode === 'ground') {
      groundPanel.inert = false;
      groundStage.setAttribute('aria-hidden', 'false');
      window.OzoneGroundViewer?.start();
    }
    if (mode === 'weather') weatherUI();
    requestDraw();
  }
  function setResidenceTarget(level) {
    const sourceY = 886 - (level - 1) / 107 * (886 - 133);
    const [left, right] = edgesAt(sourceY);
    const [pointX, pointY] = toScreen((left + right) / 2, sourceY);
    // Keep the skyline plate close to native size; its tower is too narrow
    // for a deep crop. The next shot is a generated facade detail plate.
    const zoom = 1.08;
    const dx = Math.max(w * (1 - zoom), Math.min(0, w * .5 - pointX * zoom));
    const dy = Math.max(h * (1 - zoom), Math.min(0, h * .5 - pointY * zoom));
    residenceStage.style.setProperty('--target-transform', `translate(${dx}px, ${dy}px) scale(${zoom})`);
    residenceStage.style.setProperty('--focus-x', `${pointX * zoom + dx}px`);
    residenceStage.style.setProperty('--focus-y', `${pointY * zoom + dy}px`);
  }
  function setAmenityTarget(level) {
    const sourceY = 886 - (level - 1) / 107 * (886 - 133);
    const [left, right] = edgesAt(sourceY);
    const [pointX, pointY] = toScreen((left + right) / 2, sourceY);
    const zoom = 1.045;
    const dx = Math.max(w * (1 - zoom), Math.min(0, w * .5 - pointX * zoom));
    const dy = Math.max(h * (1 - zoom), Math.min(0, h * .5 - pointY * zoom));
    amenityStage.style.setProperty('--amenity-transform', `translate(${dx}px, ${dy}px) scale(${zoom})`);
    amenityStage.style.setProperty('--amenity-x', `${pointX * zoom + dx}px`);
    amenityStage.style.setProperty('--amenity-y', `${pointY * zoom + dy}px`);
  }
  async function openAmenity(level) {
    const run = ++amenityRun;
    const item = amenities[level];
    const between = experience.dataset.mode === 'amenity' && activeAmenityLevel !== null;
    if (between) {
      try { amenityPrevious.src = document.getElementById('amenity-viewer').toDataURL('image/jpeg', .9); }
      catch { amenityPrevious.src = amenityPhoto.src; }
    }
    amenityStage.classList.remove('panorama-ready');
    window.OzoneAmenityViewer?.stop();
    if (between) {
      amenityStage.dataset.phase = 'between';
      amenityPanel.inert = true;
      amenityPanel.classList.remove('ready');
    }
    enter.disabled = true;
    enterLabel.textContent = 'Preparing your view…';
    amenityExterior.src = sources[weather];
    amenityPhoto.src = `./assets/amenities/ozone-${item.file}.webp`;
    try { await Promise.all([amenityPhoto.decode(), amenityExterior.decode()]); }
    catch { if (run === amenityRun) { enter.disabled = false; enterLabel.textContent = `Explore ${item.name.toLowerCase()}`; cardNote.textContent = 'The view could not load. Please try again.'; } return; }
    if (run !== amenityRun) return;
    enter.disabled = false;
    enterLabel.textContent = `Explore ${item.name.toLowerCase()}`;
    activeAmenityLevel = level;
    setAmenityTarget(level);
    document.getElementById('amenity-target-level').textContent = level;
    document.getElementById('amenity-floor').textContent = `LEVEL ${level}`;
    document.getElementById('amenity-heading').textContent = item.title;
    document.getElementById('amenity-description').textContent = item.note;
    document.getElementById('amenity-next').innerHTML = level === 5 ? 'Explore residences <span>↗</span>' : 'Next amenity <span>↗</span>';
    if (!between) amenityStage.dataset.phase = 'start';
    setMode('amenity');
    if (between) {
      if (!reducedMotion.matches) await new Promise(resolve => setTimeout(resolve, 430));
      if (run !== amenityRun) return;
      amenityStage.dataset.phase = 'swap';
      if (!reducedMotion.matches) await new Promise(resolve => setTimeout(resolve, 560));
      if (run === amenityRun) { amenityPanel.inert = false; amenityPanel.classList.add('ready'); startAmenityPanorama(item, run); }
      return;
    }
    if (!reducedMotion.matches) {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (run !== amenityRun) return;
      amenityStage.dataset.phase = 'approach';
      await new Promise(resolve => setTimeout(resolve, 850));
      if (run !== amenityRun) return;
      amenityStage.dataset.phase = 'veil';
      await new Promise(resolve => setTimeout(resolve, 410));
      if (run !== amenityRun) return;
    }
    amenityStage.dataset.phase = 'reveal';
    if (!reducedMotion.matches) await new Promise(resolve => setTimeout(resolve, 620));
    if (run === amenityRun) { amenityPanel.inert = false; amenityPanel.classList.add('ready'); startAmenityPanorama(item, run); }
  }
  function startAmenityPanorama(item, run) {
    const src = `./assets/amenities/ozone-${item.file}.webp`;
    window.OzoneAmenityViewer?.start(src, () => {
      if (run === amenityRun && experience.dataset.mode === 'amenity') amenityStage.classList.add('panorama-ready');
    });
  }
  document.getElementById('amenity-return').addEventListener('click', () => setMode('select'));
  document.getElementById('amenity-next').addEventListener('click', () => {
    const next = Math.min(6, activeAmenityLevel + 1);
    setLevel(next);
    if (next === 6) openResidence(next); else openAmenity(next);
  });
  function setResidenceView(view) {
    if (experience.dataset.mode !== 'residence' || !residencePanel.classList.contains('ready')) return;
    residenceStage.dataset.phase = view;
    residenceViews.forEach(button => {
      const active = button.dataset.view === view;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }
  residenceViews.forEach(button => button.addEventListener('click', () => setResidenceView(button.dataset.view)));
  document.getElementById('residence-return').addEventListener('click', () => setMode('select'));
  async function openResidence(level) {
    const run = ++residenceRun;
    const tier = tierFor(level);
    const interiorSrc = residenceAsset(tier, 'interior');
    const outlookSrc = residenceAsset(tier, 'outlook');
    enter.disabled = true;
    enterLabel.textContent = 'Preparing your view…';
    try {
      residenceExterior.src = sources[weather];
      residenceInterior.src = interiorSrc;
      residenceOutlook.src = outlookSrc;
      await Promise.all([residenceExterior.decode(), residenceInterior.decode(), residenceOutlook.decode()]);
    } catch {
      if (run === residenceRun) {
        enter.disabled = false;
        enterLabel.textContent = `Enter level ${level}`;
        cardNote.textContent = 'The view could not load. Please try again.';
      }
      return;
    }
    if (run !== residenceRun) return;
    enter.disabled = false;
    enterLabel.textContent = `Enter level ${level}`;
    activeResidenceLevel = level;
    setResidenceTarget(level);
    document.getElementById('residence-range').textContent = `ILLUSTRATIVE · LEVELS ${tier.range}`;
    document.getElementById('residence-heading').textContent = `Level ${level}`;
    document.getElementById('residence-description').textContent = tier.note;
    document.getElementById('residence-target-level').textContent = level;
    residenceViews.forEach(button => {
      const active = button.dataset.view === 'interior';
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    residenceStage.dataset.phase = 'start';
    residenceStage.classList.remove('entered');
    residencePanel.classList.remove('ready');
    setMode('residence');
    if (reducedMotion.matches) {
      residenceStage.dataset.phase = 'interior';
      residenceStage.classList.add('entered');
      residencePanel.classList.add('ready');
      residencePanel.inert = false;
      return;
    }
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (run !== residenceRun) return;
    residenceStage.dataset.phase = 'approach';
    await new Promise(resolve => setTimeout(resolve, 720));
    if (run !== residenceRun) return;
    residenceStage.dataset.phase = 'veil';
    await new Promise(resolve => setTimeout(resolve, 420));
    if (run !== residenceRun) return;
    residenceStage.dataset.phase = 'interior';
    await new Promise(resolve => setTimeout(resolve, 940));
    if (run === residenceRun) {
      residenceStage.classList.add('entered');
      residencePanel.classList.add('ready');
      residencePanel.inert = false;
    }
  }
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function openRoof() {
    const run = ++roofRun;
    const roofTower = roofStage.querySelector('.roof-tower');
    roofTower.src = sources[weather];
    try { await Promise.all([roofTower.decode(), roofStage.querySelector('.roof-pool').decode()]); } catch { /* The image remains available for a normal load. */ }
    if (run !== roofRun) return;
    setMode('playing');
    chapterTitle.textContent = 'The ascent';
    roofStage.dataset.phase = 'start';
    if (reducedMotion.matches) {
      roofStage.dataset.phase = 'pool';
      chapterTitle.textContent = 'View the pool';
      await pause(2500);
      if (run === roofRun) setMode('weather');
      return;
    }
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (run !== roofRun) return;
    roofStage.dataset.phase = 'approach';
    await pause(1450);
    if (run !== roofRun) return;
    roofStage.dataset.phase = 'pool';
    chapterTitle.textContent = 'View the pool';
    await pause(5700);
    if (run !== roofRun) return;
    roofStage.dataset.phase = 'return';
    chapterTitle.textContent = 'The skyline';
    await pause(1500);
    if (run === roofRun) setMode('weather');
  }
  enter.addEventListener('click', () => selected === 'roof' ? openRoof() : selected === 'ground' ? setMode('ground') : amenities[selected] ? openAmenity(selected) : openResidence(selected));
  document.getElementById('skip').addEventListener('click', () => setMode('weather'));
  document.getElementById('choose-again').addEventListener('click', () => setMode('select'));
  document.getElementById('view-weather').addEventListener('click', () => setMode('weather'));
  document.getElementById('ground-return').addEventListener('click', () => setMode('select'));
  window.addEventListener('resize', () => { size(); weatherUI(); });
  document.addEventListener('visibilitychange', requestDraw);
  reducedMotion.addEventListener('change', requestDraw);
  size();
  schedulePrefetch(tierFor(selected));
  requestAnimationFrame(weatherUI);
})();
