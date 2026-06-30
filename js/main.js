document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  const progress = $('[data-scroll-progress]');
  const updateScrollProgress = () => {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
    progress.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  };
  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('resize', updateScrollProgress);
  updateScrollProgress();

  const navToggle = $('.nav-toggle');
  const navLinks = $('.nav-links');
  if (navToggle && navLinks) {
    const closeMenu = () => {
      navLinks.classList.remove('is-open');
      navToggle.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
    };
    navToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('is-open');
      navToggle.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('menu-open', open);
    });
    $$('.nav-links a').forEach((link) => link.addEventListener('click', closeMenu));
    window.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });
  }

  const formatNumber = (value, format, prefix = '') => {
    if (format === 'separator') return `${prefix}${Math.round(value).toLocaleString('fr-FR')}`;
    if (format === 'percent') return `${prefix}${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;
    if (format === 'k') return `${prefix}${Math.round(value).toLocaleString('fr-FR')} K`;
    return `${prefix}${Math.round(value).toLocaleString('fr-FR')}`;
  };

  const animateCount = (el) => {
    if (el.dataset.countDone === 'true') return;
    el.dataset.countDone = 'true';
    const target = Number(String(el.dataset.countTo || '0').replace(',', '.'));
    const format = el.dataset.countFormat || 'separator';
    const prefix = el.dataset.countPrefix || '';
    const duration = 1100;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatNumber(target * eased, format, prefix);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = formatNumber(target, format, prefix);
    };
    requestAnimationFrame(tick);
  };
  const counters = $$('[data-count-to]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.35 });
    counters.forEach((counter) => observer.observe(counter));
  } else counters.forEach(animateCount);

  $$('[data-player]').forEach((player) => {
    const audio = $('audio[data-audio]', player);
    const playBtn = $('[data-play]', player);
    const progressBar = $('[data-progress]', player);
    const progressFill = $('[data-progress-fill]', player);
    const timeLabel = $('[data-time]', player);
    const waveform = $('[data-waveform]', player);
    const playIcon = playBtn ? $('.icon-play', playBtn) : null;
    const pauseIcon = playBtn ? $('.icon-pause', playBtn) : null;
    if (!audio || !playBtn) return;

    const formatTime = (seconds) => {
      if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
      const min = Math.floor(seconds / 60);
      const sec = Math.floor(seconds % 60).toString().padStart(2, '0');
      return `${min}:${sec}`;
    };

    const getDuration = () => Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
    const updateUI = () => {
      const duration = getDuration();
      const current = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
      const pct = duration ? (current / duration) * 100 : 0;
      if (progressFill) progressFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
      if (timeLabel) timeLabel.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
    };
    const updateIcons = () => {
      const isPlaying = !audio.paused && !audio.ended;
      if (playIcon) playIcon.style.display = isPlaying ? 'none' : '';
      if (pauseIcon) pauseIcon.style.display = isPlaying ? '' : 'none';
      player.classList.toggle('is-playing', isPlaying);
      if (waveform) waveform.classList.toggle('is-playing', isPlaying);
    };

    playBtn.addEventListener('click', async () => {
      try {
        if (audio.paused || audio.ended) await audio.play();
        else audio.pause();
      } catch (error) {
        console.warn('Lecture audio impossible :', error);
        if (timeLabel) timeLabel.textContent = 'Audio indisponible';
      }
      updateIcons(); updateUI();
    });
    ['loadedmetadata','durationchange','timeupdate','canplay'].forEach((evt) => audio.addEventListener(evt, updateUI));
    ['play','pause','ended'].forEach((evt) => audio.addEventListener(evt, updateIcons));
    audio.addEventListener('ended', updateUI);
    if (progressBar) {
      progressBar.addEventListener('click', (event) => {
        const rect = progressBar.getBoundingClientRect();
        const ratio = rect.width ? (event.clientX - rect.left) / rect.width : 0;
        audio.currentTime = Math.min(getDuration(), Math.max(0, ratio * getDuration()));
        updateUI();
      });
    }
    audio.load(); updateIcons(); updateUI();
  });
});

window.addEventListener('error', (event) => {
  const target = event.target;
  if (target && target.tagName === 'IMG') {
    console.warn('Image manquante ou chemin incorrect :', target.getAttribute('src'));
  }
}, true);
