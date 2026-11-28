// Take 14 (Claude for Nils, 25 Nov 2026): joining forms a circle. When "Count me in" succeeds, Liva-coloured dots
// fly in from all sides and settle as a ring around Liva's orb; the last, white dot is you. Plain canvas, no library.
(() => {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
 // 26 Nov (Nils: "put the circle animation somewhere on the website too"): one circle per place it is shown,
 // in the join dialog and, since then, at the top of the home page's closing section.
 function mount(host, className, noYou = false) {   // noYou: a closed ring without the white dot (Nils, 26 Nov: closing section)
 const wrap = document.createElement('div'); wrap.className = className; wrap.setAttribute('aria-hidden', 'true');
 const cv = document.createElement('canvas'); wrap.appendChild(cv); host.prepend(wrap);
 const colors = ['#FF7EB9', '#FF9E5E', '#FFC94D', '#5FD3A8', '#5AA8F5', '#A982F0'];
 const N = 30; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
 const dots = Array.from({length: N}, (_, i) => ({a0: rnd() * Math.PI * 2, r0: 1.6 + rnd() * .9, delay: rnd() * .55, c: colors[i % colors.length], s: .8 + rnd() * .4}));
 const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
 const LAND = 1.95;   // when your dot has joined the circle
 let raf = 0, t0 = 0;
 function draw(t) {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = wrap.clientWidth, h = wrap.clientHeight;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .36, spin = t * .25;
  // Liva's orb in the middle, breathing a little once the circle has formed.
  const pulse = 1 + .06 * Math.sin(t * 2.4) * ease(t - 1.2), ro = R * .42 * pulse;
  const blobs = [[-.45, -.4, '255,126,185'], [.5, -.35, '255,201,77'], [.55, .45, '95,211,168'], [-.1, .6, '90,168,245'], [-.55, .2, '169,130,240']];
  x.save(); x.beginPath(); x.arc(cx, cy, ro, 0, Math.PI * 2); x.clip(); x.fillStyle = '#EFE9F8'; x.fillRect(cx - ro, cy - ro, 2 * ro, 2 * ro);
  blobs.forEach(([dx, dy, c], i) => {
   const a = t * (.6 + i * .13) + i, ox = cx + (dx + .18 * Math.cos(a)) * ro, oy = cy + (dy + .18 * Math.sin(a * 1.2)) * ro;
   const g = x.createRadialGradient(ox, oy, 0, ox, oy, ro); g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(cx - ro, cy - ro, 2 * ro, 2 * ro);
  });
  x.restore();
  // The circle: every dot flies from outside onto its place on the ring. Then the ring opens a gap at the top
  // and you join it: from then on your dot is one of the circle and turns with it.
  const open = noYou ? 0 : ease((t - 1.0) / .6), youA = -Math.PI / 2 - LAND * .25;
  dots.forEach((d, i) => {
   const k = ease((t - d.delay) / 1.1);
   const a1 = youA + ((i + .5) / N + ((i + 1) / (N + 1) - (i + .5) / N) * open) * Math.PI * 2 + spin;
   const a = d.a0 + (a1 - d.a0) * k, r = R * (d.r0 + (1 - d.r0) * k);
   x.globalAlpha = Math.min(1, (t - d.delay) * 4); x.fillStyle = d.c;
   x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, R * .075 * d.s, 0, Math.PI * 2); x.fill();
  });
  // You: white with a dark ring, drops into the gap and turns with the circle from then on.
  if (t > 1.15 && !noYou) {
   const ky = ease((t - 1.15) / (LAND - 1.15)), a = youA + spin, r = R * (1 + (1 - ky) * 1.4);
   x.globalAlpha = Math.min(1, (t - 1.15) * 4); x.fillStyle = '#fff'; x.strokeStyle = '#1F2226'; x.lineWidth = 2;
   x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, R * .1, 0, Math.PI * 2); x.fill(); x.stroke();
  }
  x.globalAlpha = 1;
 }
 function loop(now) { const t = (now - t0) / 1000; draw(t); raf = t < 12 ? requestAnimationFrame(loop) : 0; }
 function play() {
  cancelAnimationFrame(raf);
  if (reduced) { draw(3); return; }
  t0 = performance.now(); raf = requestAnimationFrame(loop);
 }
 return {play, stop: () => cancelAnimationFrame(raf)};
 }
 const success = document.getElementById('join-success');
 if (success) {
  const c = mount(success, 'join-circle');
  new MutationObserver(() => { if (!success.hidden) c.play(); else c.stop(); }).observe(success, {attributes: true, attributeFilter: ['hidden']});
  window.livaCircle = c.play;   // for the video recording
 }
 // The home page's closing: the circle forms once when it comes into view (in place of the small orb).
 const closing = document.querySelector('body[data-page="home"] .closing .wrap');
 if (closing) {
  closing.querySelector(':scope > .mini-orb')?.remove();
  const c = mount(closing, 'closing-circle', true);
  new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { c.play(); io.disconnect(); } }, {threshold: .6}).observe(closing.firstElementChild);
 }
})();
