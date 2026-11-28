// Take 15 (Claude for Nils, 27 Nov 2026): the products come in as you scroll down to "Meet Liva".
// While the product section scrolls from the bottom of the window to the top, --enter on the stage runs from 0 to 1;
// the CSS lets the 3D canvas rise and grow into place. Reduced motion: always 1.
(() => {
 const section = document.getElementById('home'), stage = section && section.querySelector('.experience-stage');
 if (!stage) return;
 if (matchMedia('(prefers-reduced-motion: reduce)').matches) { stage.style.setProperty('--enter', 1); return; }
 const ease = t => t * t * (3 - 2 * t);   // smoothstep: visible over the whole way in
 let queued = false;
 function update() {
  queued = false;
  const top = section.getBoundingClientRect().top, h = innerHeight;
  const t = Math.min(1, Math.max(0, (h - top) / (h - 52)));   // 0 when the section's top touches the bottom of the window, 1 when it reaches the header
  stage.style.setProperty('--enter', ease(t).toFixed(4));
 }
 addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, {passive: true});
 addEventListener('resize', update);
 update();
})();

// Take 15 timeline (Nils, 27 Nov): text beside the models; it stands still while its product holds and changes quickly
// in between: the current text slides up and fades, the next comes up from below. A small column of six dots on a line
// shows where you are. Driven by the same scroll position and the same hold/blend timing as the 3D stage.
(() => {
 const section = document.getElementById('home'), stage = section && section.querySelector('.experience-stage');
 const copy = section && section.querySelector('.experience-copy');
 if (!stage || !copy || !matchMedia('(min-width: 900px) and (min-height: 601px)').matches) return;
 if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
 section.classList.add('timeline-story');
 const panels = [...copy.querySelectorAll('.experience-panel')], n = panels.length - 1;
 const dots = document.createElement('div'); dots.className = 'story-dots'; dots.setAttribute('aria-hidden', 'true');
 dots.innerHTML = panels.map(() => '<span></span>').join(''); copy.prepend(dots);
 const marks = [...dots.children];
 const clamp = v => Math.min(1, Math.max(0, v)), ease = v => { const t = clamp(v); return t * t * t * (t * (t * 6 - 15) + 10); };
 // The stage script makes inactive panels inert; here the panel in view decides.
 new MutationObserver(() => panels.forEach(p => { if (p.inert) p.inert = false; p.removeAttribute('aria-hidden'); }))
  .observe(copy, {subtree: true, attributes: true, attributeFilter: ['inert', 'aria-hidden']});
 // Smoother (Nils, 27 Nov): the scroll only decides which chapter is shown; the change itself is a timed CSS transition
 // (the old text lifts and fades, the new one rises in), so it never stutters with the scroll wheel.
 let current = -1, queued = false;
 function update() {
  queued = false;
  const rect = section.getBoundingClientRect(), S = stage.offsetHeight;
  const value = clamp(-rect.top / Math.max(1, section.offsetHeight - S)) * n, from = Math.min(n - 1, Math.floor(value));
  const blend = ease((value - from - .28) / .52), at = blend < .5 ? from : from + 1;
  if (at === current) return;
  const down = at > current; current = at;
  panels.forEach((p, i) => {
   p.classList.toggle('shown', i === at);
   p.classList.toggle('gone-up', down ? i < at : false); p.classList.toggle('gone-down', down ? false : i > at);
   if (down && i > at) p.classList.remove('gone-up'); if (!down && i < at) p.classList.remove('gone-down');
   p.style.pointerEvents = i === at ? 'auto' : 'none';
  });
  marks.forEach((m, i) => m.classList.toggle('on', i === at));
 }
 addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, {passive: true});
 addEventListener('resize', update); update();
})();

// The phone chain (problem section) plays once when it comes into view.
(() => {
 const chain = document.querySelector('.phone-chain'); if (!chain) return;
 new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { chain.classList.add('play'); io.disconnect(); } }, {threshold: .35}).observe(chain);
})();
