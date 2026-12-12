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
  const floorProgress = document.getElementById('floor-progress');
  const chapterTitle = document.getElementById('chapter-title');
  const weatherCapsule = document.getElementById('weather-capsule');
  const weatherChoice = document.getElementById('weather-choice');
  const weatherOptions = [...document.querySelectorAll('.weather-option')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const sources = {
    dusk: './assets/breeze/breeze-hero.webp',
    night: './assets/breeze/breeze-night.webp',
    fog: './assets/breeze/breeze-fog.webp',
    sunrise: './assets/breeze/breeze-sunrise.webp'
  };
  // A restrained set of distant city lights on the Mumbai night plate.
  const nightStars = [[410,155],[890,195],[1950,235]];
  const nightWindows = [[180,1200],[340,1180],[560,1260],[1940,1160],[2100,1200],[2270,1150],[2410,1210],[2570,1160]];
  const amenities = {
    2: { name: 'THE CINEMA', title: 'Private screenings', note: 'Your own cinema, just a few floors from home.', file: 'cinema' },
    3: { name: 'THE GYM', title: 'Move with the sea', note: 'A spacious coastal setting to move, stretch, and recharge.', file: 'gym' },
    b1: { name: 'PARKING B1', title: 'An effortless arrival', note: 'The first secure parking level beneath BREEZE.', file: 'b1' },
    b2: { name: 'PARKING B2', title: 'Space below the city', note: 'A second secure parking level with clear circulation.', file: 'b2' }
  };
  // Level 1 is a residence; Levels 2 and 3 remain amenity floors.
  // Outlooks are illustrative and grouped by actual residential ranges.
  const residenceTiers = [
    { min: 1, max: 1, key: '04', interiorKey: '04', name: 'THE FIRST RESIDENCES', note: 'A lower-level outlook toward Bandra, with the sea beyond the neighborhood.' },
    { min: 4, max: 5, key: '04', interiorKey: '04', name: 'THE NEIGHBORHOOD', note: 'A close view of Bandra, with the sea beyond the neighboring rooftops.' },
    { min: 6, max: 10, key: '06', interiorKey: '04', name: 'THE COAST', note: 'The shoreline appears between the surrounding buildings.' },
    { min: 11, max: 15, key: '11', interiorKey: '11', name: 'THE GARDENS', note: 'The neighborhood begins to open beneath the balcony.' },
    { min: 16, max: 20, key: '16', interiorKey: '11', name: 'THE BAY', note: 'A wider view across the trees, rooftops and Arabian Sea.' },
    { min: 21, max: 25, key: '21', interiorKey: '19', name: 'THE SHORE', note: 'The coastline unfolds below your level.' },
    { min: 26, max: 30, key: '26', interiorKey: '27', name: 'THE LIGHT', note: 'Open water and the changing coastal light.' },
    { min: 31, max: 35, key: '31', interiorKey: '27', name: 'THE HORIZON', note: 'A broad sea view above the city grid.' },
    { min: 36, max: 40, key: '36', interiorKey: '35', name: 'THE SKY', note: 'The city settles lower as the horizon expands.' },
    { min: 41, max: 45, key: '41', interiorKey: '41', name: 'THE UPPER SKY', note: 'A high perspective over Bandra and the water.' },
    { min: 46, max: 47, key: '46', interiorKey: '46', name: 'THE PINNACLE', note: 'The final residences, just beneath the separate rooftop crown.' }
  ];
  const residencePreloads = new Map();
  const images = {};
  for (const [name, src] of Object.entries(sources)) {
    const im = new Image();
    im.onload = draw;
    im.src = src;
    images[name] = im;
  }

  // Facade-edge samples in the corrected 2752 × 1536 master image.
  const outline = [
    [135,1200,1550],[350,1200,1554],[575,1198,1558],
    [800,1195,1564],[1025,1191,1570],[1290,1186,1578]
  ];
  const floorBottom = 1275, floorTop = 150;
  const floorPitch = (floorBottom - floorTop) / 46;
  const floorY = level => floorBottom - (level - 1) * floorPitch;
  const roofBoundary = 128, groundBoundary = 1307;
  const levelLabel = level => level === 'ground' ? 'G' : level === 'roof' ? 'ROOF' : typeof level === 'string' ? level.toUpperCase() : String(level);
  const levels = ['b2', 'b1', 'ground', ...Array.from({ length: 47 }, (_, i) => i + 1), 'roof'];
  const sourceW = 2752, sourceH = 1536;
  let w = 0, h = 0, dpr = 1;
  let selected = 27;
  let weather = 'dusk';
  let transition = null;
  let raf = 0;
  let motionTimer = 0;
  let holdTimer = 0, holdInterval = 0;
  let residenceRun = 0, activeResidenceLevel = null, preloadTimer = 0;
  let roofRun = 0;
  let amenityRun = 0, activeAmenityLevel = null;
  const highlightYFor = level => level === 'roof' ? 106 : (level === 'ground' || level === 'b1' || level === 'b2') ? 1375 : floorY(level);
  let beamFrom = floorY(27), beamTo = beamFrom, beamStart = 0, beamDuration = 1;
  const smoothstep = t => t * t * (3 - 2 * t);
  function beamPosition(now) {
    const progress = reducedMotion.matches ? 1 : Math.min(1, (now - beamStart) / beamDuration);
    return beamFrom + (beamTo - beamFrom) * smoothstep(Math.max(0, progress));
  }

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
    const base = Math.max(w / sourceW, h / sourceH);
    const moving = !reducedMotion.matches && ['weather', 'select'].includes(experience.dataset.mode);
    const phase = performance.now() / 17000;
    const zoom = moving ? 1.017 + .008 * Math.sin(phase) : 1;
    const s = base * zoom;
    return {
      x: (w - sourceW * s) / 2 + (moving ? 5 * Math.sin(phase * .8) : 0),
      y: (h - sourceH * s) / 2 + (moving ? 5 * Math.cos(phase * .65) : 0),
      s
    };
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
    // Keep the glow on the two inhabited wings, not across the open sky gardens.
    for (const [inner, outerIndex] of [[1335, 1], [1415, 2]]) {
      outline.forEach((p, i) => {
        const [x, y] = toScreen(outerIndex === 1 ? p[1] : inner, p[0]);
        if (!i) c.moveTo(x, y); else c.lineTo(x, y);
      });
      [...outline].reverse().forEach(p => {
        const [x, y] = toScreen(outerIndex === 1 ? inner : p[2], p[0]);
        c.lineTo(x, y);
      });
      c.closePath();
    }
    const [px, py] = toScreen(1186, 1290);
    const [pr, pb] = toScreen(1578, 1455);
    c.rect(px, py, pr - px, pb - py);
    const [rx, ry] = toScreen(1190, 88);
    const [rr, rb] = toScreen(1560, 150);
    c.rect(rx, ry, rr - rx, rb - ry);
  }
  function paintImage(im) {
    if (!im || !im.complete || !im.naturalWidth) return;
    const c = cover();
    ctx.drawImage(im, c.x, c.y, sourceW * c.s, sourceH * c.s);
  }
  function paintWeather() {
    if (!transition) return paintImage(images[weather]);
    const p = Math.min(1, (performance.now() - transition.start) / transition.duration);
    const eased = p * p * (3 - 2 * p);
    const feather = Math.min(66, w * .07);
    const edge = -feather + eased * (w + 2 * feather);
    const core = edge - feather / 2;
    paintImage(images[transition.from]);
    if (core > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, Math.min(w, core), h);
      ctx.clip();
      paintImage(images[transition.to]);
      ctx.restore();
    }
    for (let i = 0; i < 8; i++) {
      const x = core + i * feather / 8;
      if (x >= w || x + feather / 8 <= 0) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, 0, feather / 8 + 1, h);
      ctx.clip();
      ctx.globalAlpha = 1 - (i + .5) / 8;
      paintImage(images[transition.to]);
      ctx.restore();
    }
    const light = Math.sin(Math.PI * p);
    const sweep = ctx.createLinearGradient(edge - feather * 2, 0, edge + feather * 2, 0);
    sweep.addColorStop(0, 'rgba(255,248,228,0)');
    sweep.addColorStop(.5, `rgba(255,248,228,${.13 * light})`);
    sweep.addColorStop(1, 'rgba(255,248,228,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = sweep;
    ctx.fillRect(0, 0, w, h);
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
    const parking = selected === 'b1' || selected === 'b2';
    const now = performance.now();
    const sourceY = beamPosition(now);
    if (!reducedMotion.matches && now < beamStart + beamDuration) requestDraw();
    const [left, right] = edgesAt(sourceY);
    const [lx, yy] = toScreen(left, sourceY), [rx] = toScreen(right, sourceY);
    const band = Math.max(4, floorPitch * cover().s * .52);
    gctx.setTransform(1, 0, 0, 1, 0, 0);
    gctx.clearRect(0, 0, glow.width, glow.height);
    gctx.save();
    gctx.scale(.25, .25);
    towerPath(gctx);
    gctx.clip();
    gctx.shadowColor = 'rgba(255,177,80,.94)';
    // Glow is painted at quarter resolution; a large blur spills across floors.
    gctx.shadowBlur = roof ? 8 : 2;
    gctx.fillStyle = roof ? 'rgba(255,180,82,.32)' : 'rgba(255,181,77,.53)';
    if (roof) {
      const [, top] = toScreen(0, 88), [, bottom] = toScreen(0, 170);
      gctx.fillRect(lx - 45, top, rx - lx + 90, bottom - top);
    } else gctx.fillRect(lx - 18, yy - band / 2, rx - lx + 36, band);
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
    ctx.shadowBlur = roof ? 12 : 5;
    const slabY = roof ? yy : toScreen(0, sourceY + floorPitch * .43)[1];
    if (roof) {
      ctx.beginPath();
      const [a, b] = toScreen(1190, 88);
      const [c, d] = toScreen(1560, 150);
      ctx.rect(a, b, c - a, d - b);
      ctx.closePath();
      ctx.stroke();
    } else {
      const [innerLeft] = toScreen(1335, sourceY);
      const [innerRight] = toScreen(1415, sourceY);
      ctx.beginPath();
      ctx.moveTo(lx, slabY); ctx.lineTo(innerLeft, slabY);
      ctx.moveTo(innerRight, slabY); ctx.lineTo(rx, slabY);
      ctx.stroke();
    }
    const lineEnd = Math.min(w - 40, rx + (w < 700 ? 65 : 110));
    ctx.beginPath(); ctx.moveTo(rx + 6, slabY); ctx.lineTo(lineEnd, slabY); ctx.stroke();
    ctx.beginPath(); ctx.arc(rx + 6, slabY, 2.5, 0, Math.PI * 2); ctx.fillStyle = '#fff1ce'; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff9ec';
    ctx.font = '600 10px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(roof ? 'THE CROWN' : ground ? 'GROUND FLOOR' : parking ? `PARKING ${levelLabel(selected)}` : amenities[selected] ? `LEVEL ${selected} · ${amenities[selected].name.slice(4)}` : `LEVEL ${selected} / 47`, lineEnd + 9, slabY + 3);
    ctx.restore();
  }
  function draw() {
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    paintWeather();
    paintNightMotion(performance.now());
    highlight();
    const moving = ['weather','select'].includes(experience.dataset.mode) && !reducedMotion.matches && !document.hidden;
    if (moving && !motionTimer) motionTimer = setTimeout(() => { motionTimer = 0; requestDraw(); }, 40);
    if (!moving && motionTimer) { clearTimeout(motionTimer); motionTimer = 0; }
  }
  function requestDraw() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; draw(); });
  }
  function tierFor(level) {
    if (level === 'roof') return { name: 'THE CROWN', range: 'ROOF', note: 'The sea meets the sky.' };
    if (level === 'ground') return { name: 'THE ARRIVAL', range: 'GROUND', note: 'Welcome to BREEZE by the sea.' };
    if (amenities[level]) return { ...amenities[level], range: typeof level === 'string' ? 'BELOW GROUND' : 'AMENITY' };
    const tier = residenceTiers.find(item => level >= item.min && level <= item.max);
    return { ...tier, range: tier.min === tier.max ? `${tier.min}` : `${tier.min}—${tier.max}` };
  }
  function residenceAsset(tier, view) {
    const key = view === 'interior' ? tier.interiorKey : tier.key;
    return `./assets/breeze/residences/breeze-level-${key}-${view}.webp`;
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
  function setLevel(next, immediate = false) {
    if (typeof next === 'number') next = Math.max(1, Math.min(47, next));
    if (next === selected) return;
    const old = selected;
    const now = performance.now();
    beamTo = highlightYFor(next);
    beamFrom = immediate ? beamTo : beamPosition(now);
    beamStart = now;
    beamDuration = immediate ? 1 : Math.min(180, 85 + Math.abs(beamTo - beamFrom) * .07);
    selected = next;
    numberOld.textContent = levelLabel(old);
    numberNew.textContent = levelLabel(next);
    numberNew.classList.toggle('roof-number', next === 'roof');
    numberOld.classList.remove('swap-out'); numberNew.classList.remove('swap-in');
    void numberOld.offsetWidth;
    numberOld.classList.add('swap-out'); numberNew.classList.add('swap-in');
    const tier = tierFor(next);
    tierName.textContent = tier.name; tierRange.textContent = tier.range; cardNote.textContent = tier.note;
    cardCategory.textContent = next === 'b1' || next === 'b2' ? 'PARKING BELOW' : amenities[next] ? 'THE AMENITIES' : next === 'ground' ? 'THE ARRIVAL' : next === 'roof' ? 'THE CROWN' : 'THE RESIDENCES';
    enterLabel.textContent = next === 'roof' ? 'Enter the crown' : next === 'ground' ? 'Explore the reception' : next === 'b1' || next === 'b2' ? `Explore parking ${levelLabel(next)}` : amenities[next] ? `Explore ${tier.name.toLowerCase()}` : `Enter level ${next}`;
    floorProgress.textContent = typeof next === 'number' ? `${String(next).padStart(2, '0')} / 47` : next === 'roof' ? 'ROOF / 47' : `${levelLabel(next)} / 47`;
    enter.classList.toggle('roof', next === 'roof');
    if (amenities[next]) { const image = new Image(); image.src = `./assets/breeze/amenities/breeze-${amenities[next].file}.webp`; }
    schedulePrefetch(tier);
    requestDraw();
  }
  function step(delta) {
    const index = levels.indexOf(selected);
    setLevel(levels[Math.max(0, Math.min(levels.length - 1, index + delta))]);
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
  document.querySelectorAll('[data-quick-level]').forEach(button => {
    button.addEventListener('click', () => setLevel(button.dataset.quickLevel));
  });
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
    if (y < 86 || y > 1455) return;
    const [l, r] = edgesAt(y);
    if (x < l || x > r) return;
    if (y < roofBoundary) setLevel('roof', true);
    else if (y > groundBoundary) setLevel('ground', true);
    else setLevel(1 + Math.round((floorBottom - y) / floorPitch), true);
  });
  canvas.addEventListener('click', e => {
    if (experience.dataset.mode !== 'select') return;
    const [x, y] = fromScreen(e.clientX, e.clientY);
    if (y < 86 || y > 1455) return;
    const [left, right] = edgesAt(y);
    if (x < left || x > right) return;
    setLevel(y < roofBoundary ? 'roof' : y > groundBoundary ? 'ground' : 1 + Math.round((floorBottom - y) / floorPitch));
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
    transition = { from: weather, to: next, start: performance.now(), duration: reducedMotion.matches ? 1 : 1450 };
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
    const sourceY = floorY(level);
    const [left, right] = edgesAt(sourceY);
    const [pointX, pointY] = toScreen((left + right) / 2, sourceY);
    // Keep the skyline plate close to native size; its tower is too narrow
    // for a deep crop. The next shot is a generated facade detail plate.
    const zoom = 1.14;
    const dx = Math.max(w * (1 - zoom), Math.min(0, w * .5 - pointX * zoom));
    const dy = Math.max(h * (1 - zoom), Math.min(0, h * .5 - pointY * zoom));
    residenceStage.style.setProperty('--target-transform', `translate(${dx}px, ${dy}px) scale(${zoom})`);
    residenceStage.style.setProperty('--focus-x', `${pointX * zoom + dx}px`);
    residenceStage.style.setProperty('--focus-y', `${pointY * zoom + dy}px`);
  }
  function setAmenityTarget(level) {
    const sourceY = typeof level === 'number' ? floorY(level) : 1364;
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
    amenityPhoto.src = `./assets/breeze/amenities/breeze-${item.file}.webp`;
    try { await Promise.all([amenityPhoto.decode(), amenityExterior.decode()]); }
    catch { if (run === amenityRun) { enter.disabled = false; enterLabel.textContent = typeof level === 'string' ? `Explore parking ${levelLabel(level)}` : `Explore ${item.name.toLowerCase()}`; cardNote.textContent = 'The view could not load. Please try again.'; } return; }
    if (run !== amenityRun) return;
    enter.disabled = false;
    enterLabel.textContent = typeof level === 'string' ? `Explore parking ${levelLabel(level)}` : `Explore ${item.name.toLowerCase()}`;
    activeAmenityLevel = level;
    setAmenityTarget(level);
    document.getElementById('amenity-target-level').textContent = levelLabel(level);
    document.getElementById('amenity-kind').textContent = typeof level === 'string' ? 'BREEZE / PARKING' : 'BREEZE / AMENITIES';
    document.getElementById('amenity-floor').textContent = typeof level === 'number' ? `LEVEL ${level}` : `PARKING ${levelLabel(level)}`;
    document.getElementById('amenity-heading').textContent = item.title;
    document.getElementById('amenity-description').textContent = item.note;
    document.getElementById('amenity-next').innerHTML = level === 3 ? 'Explore residences <span>↗</span>' : level === 'b1' ? 'Explore the lobby <span>↗</span>' : 'Next level <span>↗</span>';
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
    const src = `./assets/breeze/amenities/breeze-${item.file}.webp`;
    window.OzoneAmenityViewer?.start(src, () => {
      if (run === amenityRun && experience.dataset.mode === 'amenity') amenityStage.classList.add('panorama-ready');
    });
  }
  document.getElementById('amenity-return').addEventListener('click', () => setMode('select'));
  document.getElementById('amenity-next').addEventListener('click', () => {
    const next = levels[levels.indexOf(activeAmenityLevel) + 1];
    setLevel(next);
    if (next === 'ground') setMode('ground');
    else if (next === 4) openResidence(next);
    else openAmenity(next);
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
    document.getElementById('residence-range').textContent = `ILLUSTRATIVE OUTLOOK · ${tier.min === tier.max ? 'LEVEL' : 'LEVELS'} ${tier.range}`;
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
    await new Promise(resolve => setTimeout(resolve, 1120));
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
