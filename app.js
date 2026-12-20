(() => {
  'use strict';
  const screens = ['home', 'setup', 'games', 'music', 'player'];
  const tracks = [
    { title: 'ADHD Remix', artist: 'die4saly', url: 'https://soundcloud.com/die4saly/adhd-remix' },
    { title: 'Vasam Ajib Bood', artist: 'mvshreghi', url: 'https://soundcloud.com/mvshreghi/vasam-ajib-bood' },
    { title: 'Twentysix', artist: 'ramtinqanbari26', url: 'https://soundcloud.com/ramtinqanbari26/twentysix' },
    { title: 'Do Be Shak', artist: 'almightyaliz', url: 'https://soundcloud.com/almightyaliz/do-be-shak' },
    { title: 'Hysteric', artist: 'isamdolavion', url: 'https://soundcloud.com/isamdolavion/hysteric-1' },
    { title: 'Asbab Bazi', artist: 'mvshreghi', url: 'https://soundcloud.com/mvshreghi/asbab-bazi' }
  ];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeScreen = 'home';
  let isTransitioning = false;
  let wheelLock = false;
  let toastTimer = 0;
  let selectedTrack = 0;

  function toPersianNumber(value) {
    return String(value).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  }

  function showToast(message) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2200);
  }

  function updateNavigation(name) {
    $$('.nav-link').forEach(button => {
      const current = button.dataset.go === name;
      button.classList.toggle('is-active', current);
      if (current) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    const index = screens.indexOf(name) + 1;
    $('#screen-counter').textContent = toPersianNumber(index) + ' / ' + toPersianNumber(screens.length);
    $('#prev-screen').disabled = index === 1;
    $('#next-screen').disabled = index === screens.length;
  }

  function showScreen(name, options = {}) {
    if (!screens.includes(name) || name === activeScreen || isTransitioning) return;
    const current = $('[data-screen="' + activeScreen + '"]');
    const next = $('[data-screen="' + name + '"]');
    if (!current || !next) return;
    isTransitioning = true;
    const wipe = $('.transition-wipe');
    document.body.classList.add('is-transitioning');
    if (wipe) wipe.classList.add('is-active');
    current.classList.add('is-leaving');
    const reveal = reducedMotion ? 0 : 250;
    window.setTimeout(() => {
      current.classList.remove('is-active', 'is-leaving');
      current.setAttribute('aria-hidden', 'true');
      next.classList.add('is-active');
      next.setAttribute('aria-hidden', 'false');
      activeScreen = name;
      updateNavigation(name);
      const viewport = $('#viewport');
      if (viewport) viewport.scrollTop = 0;
      if (options.focus) next.focus({ preventScroll: true });
    }, reveal);
    window.setTimeout(() => {
      if (wipe) wipe.classList.remove('is-active');
      document.body.classList.remove('is-transitioning');
      isTransitioning = false;
    }, reducedMotion ? 30 : 690);
  }

  function moveScreen(direction) {
    const current = screens.indexOf(activeScreen);
    const next = Math.max(0, Math.min(screens.length - 1, current + direction));
    if (next !== current) showScreen(screens[next]);
  }

  function makeEmbedUrl(track, autoplay) {
    const base = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(track.url);
    return base + '&color=%237b83f5&auto_play=' + (autoplay ? 'true' : 'false') +
      '&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=true';
  }

  function selectTrack(index, autoplay = true) {
    const track = tracks[index];
    if (!track) return;
    selectedTrack = index;
    $('#now-title').textContent = track.title;
    $('#now-artist').textContent = track.artist;
    $('#soundcloud-player').src = makeEmbedUrl(track, autoplay);
    $('#open-soundcloud').href = track.url;
    $$('.track-row').forEach(button => {
      const selected = Number(button.dataset.track) === index;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    $('#play-selected').innerHTML = '<span>▶</span> پخش ' + track.title;
  }

  function wirePlaylist() {
    $('#track-list').addEventListener('click', event => {
      const button = event.target.closest('[data-track]');
      if (!button) return;
      selectTrack(Number(button.dataset.track), true);
    });
    $('#play-selected').addEventListener('click', () => {
      selectTrack(selectedTrack, true);
      showToast('در حال پخش: ' + tracks[selectedTrack].title);
    });
  }

  function wireNavigation() {
    $$('[data-go]').forEach(button => {
      button.addEventListener('click', () => {
        showScreen(button.dataset.go);
        const menu = $('.main-nav');
        const toggle = $('#menu-toggle');
        menu.classList.remove('is-open');
        toggle.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
    $('#prev-screen').addEventListener('click', () => moveScreen(-1));
    $('#next-screen').addEventListener('click', () => moveScreen(1));
    $('#menu-toggle').addEventListener('click', () => {
      const menu = $('.main-nav');
      const toggle = $('#menu-toggle');
      const open = !menu.classList.contains('is-open');
      menu.classList.toggle('is-open', open);
      toggle.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') {
        $('.main-nav').classList.remove('is-open');
        $('#menu-toggle').classList.remove('is-open');
        $('#menu-toggle').setAttribute('aria-expanded', 'false');
        return;
      }
      if (event.target.closest('button, a, input, textarea, select')) return;
      if (event.key === 'ArrowLeft' || event.key === 'PageDown') moveScreen(1);
      if (event.key === 'ArrowRight' || event.key === 'PageUp') moveScreen(-1);
    });
    document.addEventListener('wheel', event => {
      if (window.innerWidth < 900 || isTransitioning || wheelLock) return;
      const active = $('[data-screen="' + activeScreen + '"]');
      if (!active || active.scrollHeight > active.clientHeight + 12) return;
      if (Math.abs(event.deltaY) < 38) return;
      wheelLock = true;
      moveScreen(event.deltaY > 0 ? 1 : -1);
      window.setTimeout(() => { wheelLock = false; }, reducedMotion ? 80 : 720);
    }, { passive: true });
  }

  function observeCards() {
    if (reducedMotion || !('IntersectionObserver' in window)) return;
    const items = $$('.hardware-card, .game-card, .rank-card, .track-row');
    items.forEach((item, index) => {
      item.style.setProperty('--reveal-delay', (index % 7) * 55 + 'ms');
      item.classList.add('reveal-ready');
    });
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(item => observer.observe(item));
  }

  function boot() {
    updateNavigation(activeScreen);
    wireNavigation();
    wirePlaylist();
    selectTrack(0, false);
    observeCards();
    $('#soundcloud-player').addEventListener('error', () => {
      showToast('پخش‌کننده بارگذاری نشد؛ از لینک SoundCloud استفاده کن.');
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) {
        $('.main-nav').classList.remove('is-open');
        $('#menu-toggle').classList.remove('is-open');
        $('#menu-toggle').setAttribute('aria-expanded', 'false');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();