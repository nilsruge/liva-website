// Take 13 (Claude for Nils, 25 Nov 2026): film dialog and the band-or-speaker vote.
// The vote stays in this browser only (demo), like the other votes on the page.
(() => {
  const film = document.getElementById('film-dialog');
  if (film) {
    const video = film.querySelector('video');
    let opener = null;
    document.querySelectorAll('[data-film]').forEach(b => b.addEventListener('click', () => {
      opener = b; film.showModal(); document.body.classList.add('modal-open');
      video.play().catch(() => {});
    }));
    film.querySelector('.dialog-close').addEventListener('click', () => film.close());
    film.addEventListener('click', e => { if (e.target === film) film.close(); });
    film.addEventListener('close', () => {
      video.pause(); document.body.classList.remove('modal-open');
      opener?.focus({ preventScroll: true });
    });
  }

  const form = document.getElementById('stretch-vote');
  if (form) {
    const out = document.getElementById('stretch-result');
    const say = v => { out.textContent = `Thank you. Your vote for the ${v} is saved on this device.`; };
    try {
      const saved = localStorage.getItem('liva-stretch-first');
      if (saved) {
        const input = form.querySelector(`input[value="${CSS.escape(saved)}"]`);
        if (input) { input.checked = true; say(saved); }
      }
    } catch {}
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = form.querySelector('input[name="stretch-first"]:checked')?.value;
      if (!v) return;
      try { localStorage.setItem('liva-stretch-first', v); } catch {}
      say(v);
    });
    document.getElementById('clear-choices')?.addEventListener('click', () => {
      try { localStorage.removeItem('liva-stretch-first'); } catch {}
      form.reset(); out.textContent = '';
    });
  }
})();

// Less empty (Nils, 25 Nov): numbers count up and content eases in while scrolling.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) return;
  // Count-up: keep the formatting of the final text (€360,000 / 3,000 Liva Homes / 26).
  const counters = [...document.querySelectorAll('.campaign-step strong, .wall-count strong')];
  const run = el => {
    const final = el.textContent, m = final.match(/[\d,]+/); if (!m) return;
    const target = Number(m[0].replace(/,/g, '')), t0 = performance.now(), dur = 1400;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = final.replace(m[0], Math.round(target * e).toLocaleString('en-US'));
      if (k < 1) requestAnimationFrame(step); else el.textContent = final;
    };
    requestAnimationFrame(step);
  };
  const countIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { run(e.target); countIO.unobserve(e.target); } }), {threshold: .6});
  counters.forEach(el => countIO.observe(el));
  // Reveal: headings, cards, photos and rungs below the opener; the demo and the 3D story keep their own motion.
  const sel = ['.section-heading', '.at-home-grid figure', '.promise-grid>div', '.campaign-panel', '.reward', '.rung', '.timeline li', '.community-grid>*', '.stretch-vote', '.circle-card', '.bring', '.faq-list'];
  const els = document.querySelectorAll(sel.map(s => `main > section:not(#vision):not(#home):not(#how-it-works) ${s}`).join(','));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'});
  els.forEach((el, i) => {
    const r = el.getBoundingClientRect(); if (r.top < innerHeight) return; // already on screen: leave as is
    el.classList.add('reveal');
    const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.style.transitionDelay = Math.min(sib, 5) * 70 + 'ms';
    io.observe(el);
  });
  // Jumping by anchor (nav, ?tour) must not leave content hidden.
  addEventListener('hashchange', () => document.querySelectorAll('.reveal').forEach(el => { if (el.getBoundingClientRect().top < innerHeight * 1.2) el.classList.add('in'); }));
})();
