(function () {
  const { $, $$ } = window.KP;

  // Live social proof counter (slow, subtle, like real traffic).
  const countEl = $('#conv-count');
  if (countEl) {
    let count = 86319;
    const tick = () => {
      count += 1 + Math.floor(Math.random() * 3);
      countEl.textContent = KP.formatNumber(count);
      setTimeout(tick, 5000 + Math.random() * 6000);
    };
    setTimeout(tick, 4500);
  }

  // 3-second demo: cycle through the 4 screens.
  const screens = $$('.stage-screen');
  const steps = $$('.stage-steps b');
  let current = 0;
  let timer = null;
  const show = (index) => {
    current = (index + screens.length) % screens.length;
    screens.forEach((s, i) => s.classList.toggle('on', i === current));
    steps.forEach((b, i) => b.classList.toggle('on', i === current));
  };
  const auto = () => {
    clearInterval(timer);
    timer = setInterval(() => show(current + 1), 3300);
  };
  if (screens.length) {
    steps.forEach((b, i) => {
      b.setAttribute('role', 'tab');
      b.setAttribute('tabindex', '0');
      b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      const go = () => {
        show(i);
        steps.forEach((x, j) => x.setAttribute('aria-selected', j === i ? 'true' : 'false'));
        auto();
      };
      b.addEventListener('click', go);
      b.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      });
    });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(0);
    } else {
      auto();
    }
  }

  // Vox voice coach demo lines.
  const voxEl = $('#vox-line');
  if (voxEl) {
    const lines = [
      'Elle te teste : reste joueur, ne te justifie pas.',
      'Propose jeudi 19 h. Un verre, une heure max. Simple.',
      'Tu as répondu trop vite ? Laisse-la venir, c’est toi le prix.',
      'Elle a dit non : tu lâches avec classe. On ne relance pas.',
    ];
    let i = 0;
    setInterval(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      voxEl.classList.add('swap');
      setTimeout(() => {
        i = (i + 1) % lines.length;
        voxEl.textContent = lines[i];
        voxEl.classList.remove('swap');
      }, 320);
    }, 4000);
  }

  // Reveal on scroll.
  KP.observeReveal();

  // Mobile sticky CTA appears after the hero, hides near the footer.
  const cta = $('#mobile-cta');
  if (cta) {
    const onScroll = () => {
      const y = window.scrollY;
      const nearBottom = window.innerHeight + y > document.documentElement.scrollHeight - 260;
      cta.classList.toggle('on', y > 640 && !nearBottom);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  KP.initSW();
})();
