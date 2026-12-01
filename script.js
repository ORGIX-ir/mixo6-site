(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const toast = $('#toast');
  let toastTimer;
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  // Menu and full-screen stage controls.
  const menuToggle = $('#menuToggle');
  const quickMenu = $('#quickMenu');
  menuToggle?.addEventListener('click', () => {
    const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!expanded));
    quickMenu.hidden = expanded;
  });

  const sections = $$('.section[id], .pc-section[id]');
  const progress = $('#scrollProgress');
  const sideIndex = $('#sideIndex');
  const sceneCounter = $('#sceneCounter');
  let activeScene = Math.max(0, sections.findIndex((section) => section.id === location.hash.slice(1)));
  if (activeScene < 0) activeScene = 0;
  let sceneLocked = false;
  let wheelBucket = 0;
  let wheelReset;
  let touchStartY = null;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function syncSceneUI(index = activeScene) {
    activeScene = Math.max(0, Math.min(sections.length - 1, index));
    const count = String(activeScene + 1).padStart(2, '0');
    if (sideIndex) sideIndex.textContent = sections[activeScene]?.dataset.index || count;
    if (sceneCounter) sceneCounter.textContent = `${count} / ${String(sections.length).padStart(2, '0')}`;
    if (progress) progress.style.width = `${sections.length > 1 ? activeScene / (sections.length - 1) * 100 : 100}%`;
    if (sections[activeScene] && location.hash !== `#${sections[activeScene].id}`) {
      history.replaceState(null, '', `#${sections[activeScene].id}`);
    }
  }
  function goToScene(index, behavior = 'smooth') {
    const targetIndex = Math.max(0, Math.min(sections.length - 1, index));
    if (!sections[targetIndex]) return;
    activeScene = targetIndex;
    syncSceneUI(targetIndex);
    sections[targetIndex].scrollIntoView({ behavior: reducedMotion ? 'auto' : behavior, block: 'start' });
    sceneLocked = true;
    window.setTimeout(() => { sceneLocked = false; }, reducedMotion ? 120 : 820);
  }
  function determineScene() {
    const point = window.scrollY + window.innerHeight * 0.48;
    let best = 0, bestDistance = Infinity;
    sections.forEach((section, index) => {
      const center = section.offsetTop + section.offsetHeight * 0.5;
      const distance = Math.abs(center - point);
      if (distance < bestDistance) { best = index; bestDistance = distance; }
    });
    syncSceneUI(best);
  }
  window.addEventListener('scroll', determineScene, { passive: true });
  window.addEventListener('resize', () => goToScene(activeScene, 'auto'), { passive: true });
  $('#scenePrev')?.addEventListener('click', () => goToScene(activeScene - 1));
  $('#sceneNext')?.addEventListener('click', () => goToScene(activeScene + 1));

  // One wheel gesture = one complete viewport scene. No long-page free scrolling.
  window.addEventListener('wheel', (event) => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (sceneLocked || Math.abs(event.deltaY) < 1) return;
    wheelBucket += event.deltaY;
    clearTimeout(wheelReset);
    wheelReset = setTimeout(() => { wheelBucket = 0; }, 140);
    if (Math.abs(wheelBucket) >= 55) {
      const direction = wheelBucket > 0 ? 1 : -1;
      wheelBucket = 0;
      goToScene(activeScene + direction);
    }
  }, { passive: false });
  window.addEventListener('touchstart', (event) => {
    if (event.touches.length === 1) touchStartY = event.touches[0].clientY;
  }, { passive: true });
  window.addEventListener('touchend', (event) => {
    if (touchStartY === null || !event.changedTouches.length) return;
    const delta = touchStartY - event.changedTouches[0].clientY;
    touchStartY = null;
    if (Math.abs(delta) > 65 && !sceneLocked) goToScene(activeScene + (delta > 0 ? 1 : -1));
  }, { passive: true });
  window.addEventListener('keydown', (event) => {
    const target = event.target;
    const typing = target && (['INPUT','TEXTAREA','SELECT'].includes(target.tagName) || target.isContentEditable);
    if (typing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (['ArrowDown','PageDown',' '].includes(event.key)) { event.preventDefault(); goToScene(activeScene + 1); }
    if (['ArrowUp','PageUp'].includes(event.key)) { event.preventDefault(); goToScene(activeScene - 1); }
    if (event.key === 'Home') { event.preventDefault(); goToScene(0); }
    if (event.key === 'End') { event.preventDefault(); goToScene(sections.length - 1); }
  });
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const id = link.getAttribute('href').slice(1);
      const index = sections.findIndex((section) => section.id === id);
      if (index >= 0) {
        event.preventDefault();
        if (quickMenu && !quickMenu.hidden) quickMenu.hidden = true;
        menuToggle?.setAttribute('aria-expanded', 'false');
        goToScene(index);
      }
    });
  });
  // Initial route supports a direct GitHub Pages hash link.
  if (location.hash) {
    const initial = sections.findIndex((section) => `#${section.id}` === location.hash);
    if (initial >= 0) requestAnimationFrame(() => goToScene(initial, 'auto'));
  }
  syncSceneUI(activeScene);

  // Optional callsign. Name personalization is local and can be skipped entirely.
  const callSign = $('#callSign');
  const callSignPreview = $('#callSignPreview');
  const playerGreeting = $('#playerGreeting');
  const storedName = (() => { try { return localStorage.getItem('mixo6-callsign') || ''; } catch { return ''; } })();
  function applyCallsign(value) {
    if (callSignPreview) callSignPreview.textContent = value ? value.toUpperCase() : 'GUEST';
    if (playerGreeting) playerGreeting.textContent = value ? `Welcome to the loadout, ${value}.` : 'Welcome to the loadout.';
  }
  if (storedName && callSign) callSign.value = storedName;
  applyCallsign(storedName);
  $('#saveCallSign')?.addEventListener('click', () => {
    const value = (callSign?.value || '').trim().slice(0, 20);
    try { if (value) localStorage.setItem('mixo6-callsign', value); else localStorage.removeItem('mixo6-callsign'); } catch { /* local storage can be disabled */ }
    applyCallsign(value);
    showToast(value ? `CALLSIGN SAVED // ${value.toUpperCase()}` : 'GUEST MODE // NO NAME SAVED');
  });
  callSign?.addEventListener('keydown', (event) => { if (event.key === 'Enter') $('#saveCallSign')?.click(); });

  // Intro reveal effects (no effect on the page-by-page wheel navigation).
  const revealTargets = $$('.section-inner, .game-card, .game-inspector, .pc-title, .board-hud, .part-inspector, .workshop-visual, .workshop-copy');
  revealTargets.forEach((element) => element.classList.add('reveal'));
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06 });
    revealTargets.forEach((element) => revealObserver.observe(element));
  } else revealTargets.forEach((element) => element.classList.add('in-view'));

  // Game vault: uniform portrait artwork from the Steam library.
  const gameData = [
    ['RAINBOW SIX SIEGE', 'Angles, utility, and patience. Tactical rounds always keep it interesting.'],
    ['COUNTER-STRIKE 2', 'Aim, timing, utility and a little bit of chaos.'],
    ['ARENA BREAKOUT INFINITE', 'Loot in. Get out. Try not to lose the whole kit.'],
    ['BATTLEFIELD 6', 'Big maps, fast fights and full-scale chaos.'],
    ['RUST', 'Trust nobody. Build something. Lose it. Repeat.'],
    ['VICTORIA 3', 'A different kind of battlefield: economy, diplomacy and power.'],
    ['GTA ONLINE', 'Open-world sessions and side quests that were never planned.'],
    ['OTHER GAMES', 'The rotation never ends. There is always something else to install.']
  ];
  $$('.game-card').forEach((card) => {
    const index = Number(card.dataset.game);
    card.addEventListener('click', () => {
      $$('.game-card').forEach((item) => item.classList.toggle('selected', item === card));
      const [name, note] = gameData[index] || gameData[7];
      $('#inspectName').textContent = name;
      $('#inspectNote').textContent = note;
      $('#gameSelected').textContent = `SELECTED // ${String(index + 1).padStart(2, '0')}`;
    });
    const image = $('img', card);
    image?.addEventListener('error', () => {
      image.style.opacity = '0';
      card.classList.add('cover-unavailable');
      if (!$('.cover-fallback', card)) {
        const fallback = document.createElement('span');
        fallback.className = 'cover-fallback';
        fallback.textContent = 'M6 / ART NOT FOUND';
        card.appendChild(fallback);
      }
    }, { once: true });
  });

  // Interactive motherboard inspector. Select with hover, keyboard or touch.
  const parts = {
    cpu: { type: '01 / PROCESSOR', symbol: '▣', name: 'CORE<br><em>ENGINE.</em>', model: 'Intel Core i5-14600KF', a: 'CPU', b: '14TH GEN', desc: 'The processor at the center of the build. LGA 1700 socket layout.' },
    gpu: { type: '02 / GRAPHICS', symbol: '▰', name: 'VISUAL<br><em>POWER.</em>', model: 'NVIDIA GeForce RTX 4070 Ti', a: 'GPU', b: 'RTX 4070 Ti', desc: 'Triple-fan graphics card. Three animated rotors and illuminated PCIe power paths.' },
    ram: { type: '03 / MEMORY', symbol: '▥', name: 'FAST<br><em>ACCESS.</em>', model: '64 GB DDR5 / 6000 MHz', a: '64 GB', b: '6000 MHz', desc: 'Memory bank visualised with four DIMM slots. Capacity and speed match the supplied specs.' },
    vrm: { type: '04 / POWER CONTROL', symbol: 'ϟ', name: 'POWER<br><em>STAGE.</em>', model: 'VRM / Voltage regulation', a: 'VRM', b: 'POWER', desc: 'Voltage regulation and heatsink area. Exact motherboard and VRM model were not provided.' },
    storage: { type: '05 / STORAGE', symbol: '▤', name: 'M.2<br><em>STORAGE.</em>', model: 'M.2 / PCIe area', a: 'M.2', b: 'NVMe ZONE', desc: 'Storage slot is represented as a visual board component. Drive model was not supplied.' },
    power: { type: '06 / CONNECTIONS', symbol: '⌁', name: 'POWER<br><em>FLOW.</em>', model: 'Power delivery / I-O', a: 'I/O', b: 'POWER', desc: 'Sculpted power connectors and sleeved cable routes with animated current-flow highlights.' },
    chipset: { type: '07 / CHIPSET', symbol: '▦', name: 'BOARD<br><em>LOGIC.</em>', model: 'Chipset / motherboard core', a: 'PCH', b: 'BOARD', desc: 'The chipset area of the board illustration. Motherboard model was not specified.' }
  };
  function selectPart(key) {
    const part = parts[key];
    if (!part) return;
    $$('[data-part]').forEach((element) => element.classList.toggle('active', element.dataset.part === key));
    $('#partType').textContent = part.type;
    $('#partSymbol').textContent = part.symbol;
    $('#partName').innerHTML = part.name;
    $('#partModel').textContent = part.model;
    $('#partSpecA').textContent = part.a;
    $('#partSpecB').textContent = part.b;
    $('#partDesc').textContent = part.desc;
  }
  $$('[data-part]').forEach((element) => {
    element.addEventListener('pointerenter', (event) => { if (event.pointerType !== 'touch') selectPart(element.dataset.part); });
    element.addEventListener('focus', () => selectPart(element.dataset.part));
    element.addEventListener('click', () => selectPart(element.dataset.part));
    element.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectPart(element.dataset.part); }
    });
  });
  selectPart('gpu');

  // Each queue item loads its own official/hosted platform widget on selection.
  // Playback is started from the provider's own play button (browser autoplay rules).
  const tracks = [
    {
      title: 'MELATONIN', artist: 'XWHISKY & PIDAR', label: '01 / NIGHT DRIVE', source: 'APPLE MUSIC', initial: 'M',
      url: 'https://music.apple.com/us/album/melatonin-single/6839274064',
      embed: 'https://embed.music.apple.com/us/album/melatonin-single/6839274064?itscg=30200&itsct=music_box_player',
      kind: 'apple', note: 'Official Apple Music single embed. Availability of previews/full playback depends on Apple Music and your region.'
    },
    {
      title: 'TOXIC LUV', artist: 'GUCCIFLAME × ASHKAN KAGAN', label: '02 / DARK MODE', source: 'SPOTIFY', initial: 'TL',
      url: 'https://open.spotify.com/album/2LYyK1gaEs9hHmYq6VDN78',
      embed: 'https://open.spotify.com/embed/album/2LYyK1gaEs9hHmYq6VDN78?utm_source=generator&theme=0',
      kind: 'spotify', note: 'Official Spotify single embed for TOXIC LUV. Full playback may require a Spotify account; preview availability is platform-controlled.'
    },
    {
      title: 'NARO / 30IMPS', artist: 'SOUNDCLOUD LINK', label: '03 / SOUND CLOUD', source: 'SOUNDCLOUD', initial: '30',
      url: 'https://soundcloud.com/oevkeggf5vdb',
      embed: 'https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Foevkeggf5vdb&color=%23ff515c&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false&show_teaser=true',
      kind: 'soundcloud', note: 'Embedded from the SoundCloud URL you sent. That URL resolves as a SoundCloud account/profile address, so the widget can show its available tracks rather than identifying one direct track.'
    },
    {
      title: 'DIGE LUVI NI', artist: 'FRAZI BOI', label: '04 / LATE NIGHT', source: 'AMAZON MUSIC', initial: 'DL',
      url: 'https://music.amazon.com/artists/B0CLY13KC2/frazi-boi',
      embed: 'https://music.amazon.com/embed/B0CLY13KC2',
      kind: 'amazon', note: 'Frazi Boi’s Amazon Music catalogue is embedded here; Dige Luvi Ni is listed in the catalogue. Choose that exact title inside the widget. A direct single-specific embed URL was not available, so this is not presented as a direct-track player.'
    }
  ];
  let selectedTrack = 0;
  const player = $('#providerPlayer');
  const recordStage = $('#recordStage');
  const waveform = $('#waveform');
  for (let i = 0; i < 42; i += 1) {
    const bar = document.createElement('i');
    bar.style.setProperty('--h', `${6 + ((i * 13 + 7) % 38)}px`);
    bar.style.animationDelay = `${(i % 11) * -0.07}s`;
    waveform?.appendChild(bar);
  }
  function setMusicArtwork(track) {
    if (!recordStage) return;
    recordStage.dataset.provider = track.kind;
    recordStage.classList.remove('playing');
    const label = $('#recordInitial');
    if (label) label.textContent = track.initial;
  }
  function loadSelectedTrack(showNotice = false) {
    const track = tracks[selectedTrack];
    if (!track || !player) return;
    player.innerHTML = '';
    player.classList.toggle('is-soundcloud', track.kind === 'soundcloud');
    player.classList.toggle('is-amazon', track.kind === 'amazon');
    const iframe = document.createElement('iframe');
    iframe.src = track.embed;
    iframe.title = `${track.title} by ${track.artist} — official music player`;
    iframe.loading = 'eager';
    iframe.allow = 'autoplay; encrypted-media; clipboard-write; fullscreen; picture-in-picture';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allowFullscreen = true;
    player.appendChild(iframe);
    recordStage?.classList.add('playing');
    $('#playHelp').textContent = 'Player ready · press Play inside the provider widget. / پخش از کنترل خود سرویس';
    if (showNotice) showToast(`${track.source} PLAYER READY`);
  }
  function chooseTrack(index, load = true) {
    const track = tracks[index];
    if (!track) return;
    selectedTrack = index;
    $('#nowLabel').textContent = track.label;
    $('#nowTitle').textContent = track.title;
    $('#nowArtist').textContent = track.artist;
    $('#musicSourceTag').textContent = track.source;
    $('#openTrack').href = track.url;
    $('#musicFootnote').textContent = track.note;
    $$('.track-row').forEach((row, rowIndex) => {
      row.classList.toggle('selected', rowIndex === index);
      row.setAttribute('aria-pressed', String(rowIndex === index));
    });
    setMusicArtwork(track);
    if (load) loadSelectedTrack(false);
  }
  $$('.track-row').forEach((row) => {
    row.addEventListener('click', () => chooseTrack(Number(row.dataset.track), true));
  });
  $('#loadTrack')?.addEventListener('click', () => loadSelectedTrack(true));
  chooseTrack(0, true);

  // Device-local star rating. Nothing is sent to a server.
  let rating = 0;
  const stars = $$('.rating-stars button');
  function renderStars() {
    stars.forEach((star) => {
      const value = Number(star.dataset.star);
      star.classList.toggle('active', value <= rating);
      star.setAttribute('aria-pressed', String(value === rating));
    });
    $('#ratingValue').textContent = rating ? `${rating} / 5` : '— / 5';
  }
  stars.forEach((star) => star.addEventListener('click', () => { rating = Number(star.dataset.star); renderStars(); }));
  $('#submitRating')?.addEventListener('click', () => {
    if (!rating) { showToast('PICK A STAR SCORE FIRST'); return; }
    const payload = { rating, note: ($('#ratingNote')?.value || '').trim(), date: new Date().toISOString() };
    try { localStorage.setItem('mixo6-rating', JSON.stringify(payload)); } catch { /* local-only feature */ }
    $('#ratingStatus').textContent = `Saved on this device: ${rating}/5. This demo does not send ratings to a server.`;
    showToast(`RATING SAVED // ${rating}/5`);
  });
  try {
    const savedRating = JSON.parse(localStorage.getItem('mixo6-rating') || 'null');
    if (savedRating && Number.isInteger(savedRating.rating) && savedRating.rating >= 1 && savedRating.rating <= 5) {
      rating = savedRating.rating;
      if ($('#ratingNote')) $('#ratingNote').value = savedRating.note || '';
      $('#ratingStatus').textContent = `Your previous rating on this device: ${rating}/5.`;
      renderStars();
    }
  } catch { /* ignore invalid or blocked storage */ }

  // Pointer glow for desktop; touch devices stay clean and responsive.
  const glow = $('#cursorGlow');
  if (glow && window.matchMedia('(pointer:fine)').matches) {
    document.addEventListener('pointermove', (event) => {
      glow.style.left = `${event.clientX}px`;
      glow.style.top = `${event.clientY}px`;
      glow.style.opacity = '.9';
    }, { passive: true });
    document.addEventListener('pointerleave', () => { glow.style.opacity = '0'; });
  }

  // Procedural 3D motherboard + RTX 4070 Ti triple-fan assembly.
  // Three.js is loaded on demand; the existing SVG remains the no-WebGL fallback.
  async function initMixo3DHardware() {
    const canvas = $('#pcScene');
    const boardStage = $('.board-stage');
    if (!canvas || !boardStage) return;
    try {
      const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js');
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 80);
      camera.position.set(0.7, 10.6, 14.8);
      camera.lookAt(0, 0.2, 0);
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.setClearColor(0x000000, 0);
      scene.add(new THREE.HemisphereLight(0xbad8c4, 0x080a0d, 2.0));
      const key = new THREE.DirectionalLight(0xffffff, 3.2); key.position.set(-5, 10, 7); scene.add(key);
      const rimGreen = new THREE.PointLight(0xbaff45, 28, 17); rimGreen.position.set(4, 4, -2); scene.add(rimGreen);
      const rimRed = new THREE.PointLight(0xf04452, 24, 16); rimRed.position.set(-5, 3, 5); scene.add(rimRed);
      const fill = new THREE.PointLight(0x9ab8c5, 10, 14); fill.position.set(1, 5, 7); scene.add(fill);

      const board = new THREE.Group(); scene.add(board);
      const mat = (color, metalness = 0.35, roughness = 0.42, emissive = 0x000000, intensity = 0) => new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive, emissiveIntensity: intensity });
      const pcb = mat(0x111d19, 0.66, 0.34);
      const pcbDark = mat(0x070d0c, 0.48, 0.28);
      const blackMetal = mat(0x171d20, 0.82, 0.27);
      const steel = mat(0x7d8988, 0.9, 0.22);
      const silver = mat(0xb9c4c0, 0.85, 0.2);
      const greenGlow = new THREE.MeshStandardMaterial({ color: 0x9bd942, metalness: 0.25, roughness: 0.24, emissive: 0x82ff35, emissiveIntensity: 1.3 });
      const redGlow = new THREE.MeshStandardMaterial({ color: 0xff5964, metalness: 0.28, roughness: 0.2, emissive: 0xf04452, emissiveIntensity: 1.35 });
      const gold = mat(0xc49342, 0.86, 0.25, 0x5c2c06, 0.18);
      const rubber = mat(0x080a0d, 0.12, 0.82);

      function box(parent, name, size, pos, material, part) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
        mesh.name = name; mesh.position.set(...pos); mesh.castShadow = true; mesh.receiveShadow = true;
        if (part) mesh.userData.part = part;
        parent.add(mesh); return mesh;
      }
      function cylinder(parent, name, radiusTop, radiusBottom, height, pos, material, radial = 32, part) {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radial), material);
        mesh.name = name; mesh.position.set(...pos); mesh.castShadow = true; mesh.receiveShadow = true;
        if (part) mesh.userData.part = part;
        parent.add(mesh); return mesh;
      }
      function markPart(group, key) { group.traverse(o => { if (o.isMesh) o.userData.part = key; }); return group; }

      // PCB sandwich, edge rails, mounting holes and copper contacts.
      box(board, 'PCB / multilayer substrate', [11.4, .30, 7.25], [0, -.16, 0], pcb);
      box(board, 'PCB lower shadow layer', [11.15, .12, 7.0], [0, -.34, 0], pcbDark);
      box(board, 'PCB edge light', [11.34, .035, 7.18], [0, -.005, 0], mat(0x25382d, .72, .3, 0x335b25, .38));
      // Mounting holes and metal fasteners.
      for (const [x,z] of [[-5.22,-3.18],[5.22,-3.18],[-5.22,3.18],[5.22,3.18],[-5.22,0],[5.22,0]]) {
        const screw = cylinder(board,'Mounting screw',.105,.105,.07,[x,.04,z],silver,20);
        const slot = box(board,'Screw slot',[.12,.012,.018],[x,.081,z],rubber);
        slot.rotation.y = Math.PI/4;
      }
      // Small solder pads along the perimeter.
      for(let i=0;i<34;i++){
        const x=-4.85+(i%17)*.60, z=i<17?-3.43:3.43;
        box(board,'Solder pad',[.12,.025,.1],[x,.02,z],gold);
      }

      // CPU socket + metallic contact bed + Intel heat spreader.
      const cpu = new THREE.Group(); cpu.position.set(-1.72,.02,-1.15); board.add(cpu);
      box(cpu,'LGA 1700 socket frame',[2.35,.20,2.25],[0,.14,0],blackMetal,'cpu');
      box(cpu,'CPU load plate',[2.08,.12,1.98],[0,.29,0],steel,'cpu');
      box(cpu,'Intel CPU heat spreader',[1.68,.17,1.62],[0,.42,0],silver,'cpu');
      box(cpu,'CPU brushed center',[1.46,.015,1.40],[0,.515,0],mat(0x899490,.84,.24),'cpu');
      box(cpu,'CPU etched line',[.95,.018,.025],[0,.529,-.38],mat(0xd0d8d2,.9,.22),'cpu');
      for(let i=0;i<8;i++){
        box(cpu,'LGA retention teeth',[.045,.04,1.92],[-1.11+i*.32,.23,0],gold,'cpu');
      }
      const cpuLight = new THREE.PointLight(0xbaff45, 2.8, 3.8); cpuLight.position.set(-1.7,1,-1.2); scene.add(cpuLight);

      // VRM stages and finned heatsinks left of the socket.
      const vrm = new THREE.Group(); vrm.position.set(-3.85,.02,-1.42); board.add(vrm);
      box(vrm,'VRM heatsink',[.82,.42,2.4],[0,.32,0],blackMetal,'vrm');
      for(let i=0;i<10;i++) box(vrm,'VRM cooling fin',[.05,.48,2.18],[-.34+i*.076,.40,0],steel,'vrm');
      for(let i=0;i<7;i++){
        box(vrm,'Power stage module',[.27,.20,.25],[.62,.16,-.95+i*.31],mat(0x202c2b,.78,.28),'vrm');
        box(vrm,'Power stage top',[.20,.04,.18],[.62,.28,-.95+i*.31],silver,'vrm');
      }

      // Four DDR5 memory modules, layered heat spreaders and illuminated edges.
      const ram = new THREE.Group(); ram.position.set(.13,.02,-2.62); board.add(ram);
      for(let i=0;i<4;i++){
        const x=i*.46;
        box(ram,`DDR5 DIMM ${i+1}`,[.22,.56,2.18],[x,.40,0],blackMetal,'ram');
        box(ram,`DDR5 aluminium heatspreader ${i+1}`,[.16,.54,1.98],[x,.43,0],i%2?mat(0x252a30,.85,.25):mat(0x26342a,.82,.22),'ram');
        box(ram,`DIMM RGB light ${i+1}`,[.028,.035,1.9],[x+.094,.71,0],i%2?redGlow:greenGlow,'ram');
        for(let j=0;j<10;j++) box(ram,'Memory contact',[.08,.025,.06],[x,.08,-1.03+j*.22],gold,'ram');
      }

      // M.2 NVMe drive with a layered heatspreader.
      const storage = new THREE.Group(); storage.position.set(-3.4,.02,1.7); board.add(storage);
      box(storage,'M.2 NVMe PCB',[2.1,.10,.46],[0,.13,0],pcbDark,'storage');
      box(storage,'NVMe aluminium cover',[1.48,.16,.38],[.05,.25,0],steel,'storage');
      box(storage,'NVMe thermal strip',[1.15,.025,.26],[.05,.345,0],mat(0x182122,.76,.32,0x1d6b3c,.3),'storage');
      box(storage,'NVMe connector',[.28,.08,.42],[-.88,.18,0],gold,'storage');

      // Chipset heat plate, I/O bank, ports and power headers.
      const chipset = new THREE.Group(); chipset.position.set(4.0,.03,-.95); board.add(chipset);
      box(chipset,'Chipset heatsink',[1.45,.34,1.28],[0,.25,0],blackMetal,'chipset');
      box(chipset,'Chipset metal cap',[1.12,.055,.95],[0,.45,0],steel,'chipset');
      for(let i=0;i<7;i++) box(chipset,'Chipset cooling groove',[.045,.012,.82],[-.46+i*.15,.483,0],rubber,'chipset');
      const io = new THREE.Group(); io.position.set(-5.15,.03,-.08); board.add(io);
      for(let i=0;i<7;i++){
        box(io,'I-O port housing',[.30,.42,.53],[0,.26,-2.25+i*.70],blackMetal,'power');
        box(io,'I-O port inset',[.20,.24,.018],[.0,.28,-2.25+i*.70+.275],mat(0x10191b,.65,.25,0x1b4a4b,.18),'power');
      }
      box(board,'24-pin power socket',[.45,.6,1.05],[5.05,.30,-1.55],blackMetal,'power');
      box(board,'EPS power socket',[.52,.40,.65],[-4.7,.24,-2.72],blackMetal,'power');

      // PCIe slot and the heavy, triple-fan RTX 4070 Ti assembly.
      box(board,'PCIe reinforced slot',[5.4,.16,.28],[.1,.10,.45],blackMetal,'gpu');
      box(board,'PCIe metallic latch',[.22,.21,.38],[2.65,.18,.45],silver,'gpu');
      const gpu = new THREE.Group(); gpu.position.set(.38,.48,1.78); board.add(gpu);
      box(gpu,'RTX 4070 Ti backplate',[5.9,.46,1.82],[0,.12,0],blackMetal,'gpu');
      box(gpu,'GPU upper armour',[5.8,.14,1.70],[0,.41,0],mat(0x242b2e,.88,.23),'gpu');
      box(gpu,'GPU top red accent',[5.15,.035,.035],[0,.49,-.80],redGlow,'gpu');
      box(gpu,'GPU top green accent',[5.15,.025,.025],[0,.50,.80],greenGlow,'gpu');
      box(gpu,'GPU I-O bracket',[.20,.58,1.75],[-3.00,.10,0],steel,'gpu');
      box(gpu,'GPU power connector',[.38,.42,.78],[2.80,.44,-.16],blackMetal,'gpu');
      const fans=[];
      function addFan(x, label){
        const fan = new THREE.Group(); fan.position.set(x,.54,0); gpu.add(fan); fan.userData.part='gpu';
        const outer = new THREE.Mesh(new THREE.TorusGeometry(.68,.075,12,56),steel); outer.rotation.x=Math.PI/2; outer.userData.part='gpu'; fan.add(outer);
        const inset = cylinder(fan,'Fan outer ring',.61,.61,.09,[0,.02,0],rubber,56,'gpu');
        const rotor = new THREE.Group(); rotor.position.y=.095; fan.add(rotor); rotor.userData.part='gpu';
        const bladeMat = mat(0x9aa6a2,.78,.25,0x1b2b26,.16);
        for(let b=0;b<9;b++){
          const angle=b*Math.PI*2/9;
          const shape=new THREE.Shape();
          shape.moveTo(.10,.12); shape.bezierCurveTo(.22,.42,.47,.54,.50,.30); shape.bezierCurveTo(.47,.12,.29,-.06,.12,-.17); shape.lineTo(.10,.12);
          const geom=new THREE.ShapeGeometry(shape,12); geom.rotateX(-Math.PI/2);
          const blade=new THREE.Mesh(geom,bladeMat); blade.rotation.y=angle; blade.position.y=.05; blade.userData.part='gpu'; rotor.add(blade);
        }
        cylinder(rotor,'Fan hub base',.245,.245,.18,[0,.06,0],blackMetal,40,'gpu');
        cylinder(rotor,'Fan hub cap',.15,.15,.035,[0,.165,0],silver,40,'gpu');
        cylinder(rotor,'Fan hub emblem',.075,.075,.045,[0,.19,0],redGlow,32,'gpu');
        const ringPulse = new THREE.Mesh(new THREE.TorusGeometry(.57,.018,8,56),greenGlow); ringPulse.rotation.x=Math.PI/2; ringPulse.position.y=.12; ringPulse.userData.part='gpu'; fan.add(ringPulse);
        fans.push(rotor);
        const side = box(gpu,`Fan ${label} side LED`,[.035,.035,1.5],[x,.44,.02],label==='02'?redGlow:greenGlow,'gpu');
        return fan;
      }
      addFan(-1.88,'01'); addFan(0,'02'); addFan(1.88,'03');
      // GPU shroud edge fins.
      for(let i=0;i<24;i++) box(gpu,'GPU side ventilation fin',[.055,.16,.35],[-2.65+i*.23,.12,-.97],steel,'gpu');
      // Power cable bundle: braided dark sleeves + live red and green current lines.
      function cable(points, radius, material, part='power'){
        const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
        const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,84,radius,10,false),material); mesh.userData.part=part; board.add(mesh); return {mesh,curve};
      }
      const cableSet=[];
      for(let i=0;i<3;i++){
        const offset=i*.16;
        cable([[3.2,.72,1.35+offset],[3.75,1.25,1.45+offset],[4.30,1.38,.95+offset],[4.95,.72,.25+offset],[5.05,.35,-1.15+offset]],.085, rubber);
        cableSet.push(cable([[3.2,.78,1.35+offset],[3.75,1.29,1.45+offset],[4.30,1.42,.95+offset],[4.95,.77,.25+offset],[5.05,.40,-1.15+offset]],.022,i===1?redGlow:greenGlow));
      }
      cable([[4.96,.28,-1.15],[5.1,.24,-1.8],[5.0,.22,-2.55]],.105,blackMetal,'power');

      // Circuit traces, vias and moving packets of light.
      const pulseSystems=[];
      const tracePaths=[
        [[-5,.03,-2.8],[-4.2,.04,-2.8],[-4.2,.05,-2.1],[-3.5,.05,-2.1],[-3.0,.05,-1.5],[-2.8,.05,-1.15]],
        [[-5,.04,2.8],[-4.35,.05,2.8],[-4.35,.05,1.7],[-3.4,.05,1.7],[-2.9,.06,1.4]],
        [[-1.7,.05,-2.5],[-.9,.05,-2.5],[-.9,.05,-1.95],[.0,.05,-1.95],[.4,.05,-1.6]],
        [[.0,.05,-3.2],[1.0,.05,-3.2],[1.0,.05,-2.8],[1.8,.05,-2.8],[2.7,.05,-2.4]],
        [[2.3,.05,-1.5],[3.0,.05,-1.5],[3.0,.05,-.65],[3.8,.05,-.65],[4.3,.05,-.1]],
        [[-4.8,.05,.1],[-4.0,.05,.1],[-4.0,.05,.7],[-3.4,.05,.7],[-3.1,.05,1.3]],
        [[-2.6,.05,2.7],[-1.4,.05,2.7],[-1.4,.05,2.3],[-.8,.05,2.3],[-.2,.05,2.15]],
        [[1.9,.05,2.7],[2.7,.05,2.7],[2.7,.05,2.35],[3.4,.05,2.35],[4.1,.05,1.9]],
        [[4.8,.05,2.8],[4.2,.05,2.8],[4.2,.05,2.2],[3.8,.05,1.8]],
        [[-4.5,.05,-.8],[-3.6,.05,-.8],[-3.6,.05,-.25],[-2.8,.05,-.25],[-2.3,.05,-.6]],
        [[.6,.05,.0],[1.5,.05,.0],[1.5,.05,-.5],[2.7,.05,-.5],[3.0,.05,-.8]],
        [[-1.5,.05,2.9],[-.7,.05,2.9],[-.7,.05,2.45],[.4,.05,2.45]]
      ];
      tracePaths.forEach((pts,index)=>{
        const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
        const base=new THREE.Mesh(new THREE.TubeGeometry(curve,70,.018,5,false),mat(0x6a8c70,.55,.42,0x385c39,.25)); board.add(base);
        const liveColor=index%4===0||index%4===3?redGlow:greenGlow;
        const live=new THREE.Mesh(new THREE.TubeGeometry(curve,70,.009,5,false),new THREE.MeshBasicMaterial({color:index%4===0||index%4===3?0xff5d67:0xc2ff5b,transparent:true,opacity:.76})); board.add(live);
        const packets=[];
        for(let j=0;j<3;j++){
          const packet=new THREE.Mesh(new THREE.SphereGeometry(.055,10,10),liveColor); board.add(packet); packets.push({mesh:packet,phase:j/3});
        }
        pulseSystems.push({curve,packets,speed:.07+(index%4)*.018});
      });
      for(let i=0;i<65;i++){
        const x=-5+(i%13)*.82, z=-3+(Math.floor(i/13))*.15;
        const via=cylinder(board,'PCB via',.035,.035,.025,[x,.03,z],gold,12);
      }

      // Floating pins and fine board detailing, deliberately restrained.
      for(let i=0;i<20;i++){
        const x=-4.65+i*.49;
        box(board,'Surface mount component',[.15,.11,.13],[x,.08,-.12],i%3===0?redGlow:blackMetal);
      }
      const focusRing = new THREE.Mesh(new THREE.TorusGeometry(1.38,.022,8,80),greenGlow);
      focusRing.rotation.x=Math.PI/2; focusRing.position.set(-1.72,.08,-1.15); focusRing.visible=false; board.add(focusRing);

      board.rotation.x=-.04;
      board.rotation.y=-.12;
      board.scale.setScalar(1.03);
      boardStage.classList.add('three-ready');

      const raycaster=new THREE.Raycaster();
      const pointer=new THREE.Vector2();
      let drag=null, hovering='';
      function onResize(){
        const rect=canvas.getBoundingClientRect();
        const w=Math.max(1,rect.width),h=Math.max(1,rect.height);
        renderer.setSize(w,h,false); camera.aspect=w/h;
        if(w/h < .95){ camera.fov=47; camera.position.set(.7,17.8,20.2); }
        else { camera.fov=33; camera.position.set(.7,10.6,14.8); }
        camera.lookAt(0,.2,0); camera.updateProjectionMatrix();
      }
      onResize(); window.addEventListener('resize',onResize,{passive:true});
      canvas.addEventListener('pointerdown',event=>{
        if(event.pointerType==='touch') return;
        drag={x:event.clientX,y:event.clientY,ry:board.rotation.y,rx:board.rotation.x,moved:false};
        canvas.setPointerCapture?.(event.pointerId);
      });
      canvas.addEventListener('pointermove',event=>{
        const rect=canvas.getBoundingClientRect();
        pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
        pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
        if(drag){
          const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
          if(Math.abs(dx)+Math.abs(dy)>4) drag.moved=true;
          board.rotation.y=drag.ry+dx*.004;
          board.rotation.x=Math.max(-.34,Math.min(.24,drag.rx+dy*.0023));
        }
      });
      canvas.addEventListener('pointerup',()=>{drag=null;});
      canvas.addEventListener('pointercancel',()=>{drag=null;});
      canvas.addEventListener('click',()=>{
        if(hovering) selectPart(hovering);
      });
      const clock=new THREE.Clock();
      let raf=0;
      function render(){
        raf=requestAnimationFrame(render);
        const dt=Math.min(.04,clock.getDelta()),t=clock.elapsedTime;
        fans.forEach((fan,i)=>{fan.rotation.y+=dt*(i===1?2.8:2.35);});
        pulseSystems.forEach(system=>system.packets.forEach(packet=>{
          const u=(t*system.speed+packet.phase)%1;
          packet.mesh.position.copy(system.curve.getPointAt(u));
        }));
        rimGreen.intensity=25+Math.sin(t*1.25)*4;
        rimRed.intensity=22+Math.sin(t*1.1+1.3)*4;
        if(!drag){ board.position.y=Math.sin(t*.7)*.055; board.rotation.y=-.12+Math.sin(t*.16)*.065; }
        raycaster.setFromCamera(pointer,camera);
        const hits=raycaster.intersectObject(board,true).filter(hit=>hit.object.userData.part);
        const key=hits[0]?.object.userData.part||'';
        if(key!==hovering){
          hovering=key;
          canvas.style.cursor=key?'pointer':'grab';
          if(key) selectPart(key);
          focusRing.visible=key==='cpu';
        }
        renderer.render(scene,camera);
      }
      render();
      document.addEventListener('visibilitychange',()=>{ if(document.hidden) cancelAnimationFrame(raf); else { clock.start(); render(); } });
    } catch (error) {
      console.warn('MiXO 6: WebGL board unavailable; keeping the SVG fallback.', error);
      boardStage.classList.add('three-fallback');
      const help=$('#partDesc'); if(help) help.textContent='3D preview could not load on this device. The interactive board fallback is still available.';
    }
  }
  initMixo3DHardware();

  // Pointer-driven poster tilt on desktop, with no tilt on touch devices.
  if (window.matchMedia('(pointer:fine)').matches) {
    $$('.game-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect=card.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width-.5;
        const y=(event.clientY-rect.top)/rect.height-.5;
        card.style.transform=`perspective(900px) rotateY(${x*8}deg) rotateX(${-y*7}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave',()=>{card.style.transform='';});
    });
  }

})();
