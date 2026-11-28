// Take 14 (Claude for Nils, 25 Nov 2026): joining forms a circle. When "Count me in" succeeds, Liva-coloured dots
// fly in from all sides and settle as a ring around Liva's orb; the last, white dot is you. Plain canvas, no library.
(() => {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
 // 26 Nov (Nils: "put the circle animation somewhere on the website too"): one circle per place it is shown,
 // in the join dialog and, since then, at the top of the home page's closing section.
 function mount(host, className, noYou = false, forever = false, faces = null, opts = {}) {   // opts.faceSlots (Nils, 28 Nov): our six faces (HTML) sit in every second place of the logo ring; the canvas draws only the six dots between them and does not turn   // faces: [{src, color}] become six dots of the ring that open into portraits   // noYou: a closed ring without the white dot (Nils, 26 Nov: closing section)
 const wrap = document.createElement('div'); wrap.className = className; wrap.setAttribute('aria-hidden', 'true');
 const cv = document.createElement('canvas'); wrap.appendChild(cv); host.prepend(wrap);
 const colors = ['#FF7EB9', '#FF9E5E', '#FFC94D', '#5FD3A8', '#5AA8F5', '#A982F0'];
 // Nils, 28 Nov: the new logo: twelve equal dots in its colour order (pink at the top, clockwise), orb .62 of the ring radius
 const LOGO = !faces, N = LOGO ? 12 : 30; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
 const dots = Array.from({length: N}, (_, i) => ({a0: rnd() * Math.PI * 2, r0: 1.6 + rnd() * .9, delay: rnd() * .55, c: opts.ringFaces ? colors[(i % 2 === 0 ? i / 2 : (i - 1) / 2 + 3) % colors.length] : colors[i % colors.length],   /* team ring (Nils, 28 Nov): strictly face, dot, face, dot; each dot has the colour of the person almost opposite, so no colour sits next to itself */ s: LOGO ? 1 : .8 + rnd() * .4, skip: false}));
 const ringImgs = (opts.ringFaces || []).map(f => { const im = new Image(); im.src = f.src; return im; });
 const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
 const back = t => { t = Math.min(1, Math.max(0, t)); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };   // a little overshoot
 // Take 15 (Nils, 27 Nov: "the circle turns, and at the top one dot at a time grows into one of us"): every fifth dot is one
 // of us, in our colour. The ring turns step by step; whoever arrives at the top grows into a portrait, holds a moment and
 // shrinks back into a dot as the ring moves on, then the next one comes up.
 const STEP = faces ? N / faces.length : 0;
 const imgs = (faces || []).map((f, j) => { const im = new Image(); im.src = f.src; dots[j * STEP].c = f.color; return im; });
 const LAND = 1.95;   // when your dot has joined the circle
 const TURN_T0 = 1.6, TURN = .9, HOLD = 1.6;   // faces: when the turning starts, how long one step takes, how long a face stays up
 const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
 let raf = 0, t0 = 0;
 function draw(t) {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = wrap.clientWidth, h = wrap.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { /* take 15: the height too (it stayed small when only the height changed) */ cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = Math.min(w, h) * (faces ? .34 : .36);
  let spin = opts.ringFaces ? t * .12 : t * .25;   // Nils, 28 Nov: the team ring turns too, slowly
  if (faces) {   // step by step, anticlockwise, so Nils, Don, Cecile … come up in turn
   // Nils, 27 Nov: steadier and smoother: one even turn, easing in once at the start; a face passes the top every 2.8 s.
   const tt = Math.max(0, t - TURN_T0), ramp = 1.2, turns = (tt < ramp ? tt * tt / (2 * ramp) : tt - ramp / 2) / 2.8;
   spin = -turns * Math.PI * 2 / faces.length - Math.PI / 2 - (-Math.PI / 2 - LAND * .25) - (.5 / N) * Math.PI * 2;
  }
  // Liva's orb in the middle, breathing a little once the circle has formed.
  const pulse = 1 + .04 * Math.sin(t * 2.4) * ease(t - 1.2), ro = R * (LOGO ? .62 : .42) * pulse;
  const blobs = [[-.45, -.4, '255,126,185'], [.5, -.35, '255,201,77'], [.55, .45, '95,211,168'], [-.1, .6, '90,168,245'], [-.55, .2, '169,130,240']];
  x.save(); x.beginPath(); x.arc(cx, cy, ro, 0, Math.PI * 2); x.clip(); x.fillStyle = '#EFE9F8'; x.fillRect(cx - ro, cy - ro, 2 * ro, 2 * ro);
  blobs.forEach(([dx, dy, c], i) => {
   const a = t * (.6 + i * .13) + i, ox = cx + (dx + .18 * Math.cos(a)) * ro, oy = cy + (dy + .18 * Math.sin(a * 1.2)) * ro;
   const g = x.createRadialGradient(ox, oy, 0, ox, oy, ro); g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(cx - ro, cy - ro, 2 * ro, 2 * ro);
  });
  x.restore();
  // The circle: every dot flies from outside onto its place on the ring. Then the ring opens a gap at the top
  // and you join it: from then on your dot is one of the circle and turns with it.
  const open = noYou ? 0 : ease((t - 1.0) / .6), youA = -Math.PI / 2 - (opts.ringFaces ? 0 : LAND * .25);
  dots.forEach((d, i) => {
   const k = ease((t - d.delay) / 1.1);
   const b = LOGO ? i : i + .5, a1 = youA + (b / N + ((i + 1) / (N + 1) - b / N) * open) * Math.PI * 2 + spin;
   const a = d.a0 + (a1 - d.a0) * k, r = R * (d.r0 + (1 - d.r0) * k);
   let size = LOGO ? R * .16 : R * .075 * d.s;
   if (faces) {   // the face at the top grows; the dots beside it make room
    const j = Math.round(i / STEP) % faces.length, off = Math.min(Math.abs(i - j * STEP), N - Math.abs(i - j * STEP)), fd = dots[j * STEP];
    if (off === 0) {
     const top = Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2));   // angle from the top, -π … π
     d.x = cx + Math.cos(a) * r; d.y = cy + Math.sin(a) * r; // Nils, 27 Nov: all of us visible all the time, each one growing and shrinking in turn, like a wave around the ring.
     const jj = i / STEP, wave = .5 + .5 * Math.sin(t * 1.4 - jj * Math.PI * 2 / faces.length);
     d.g = ease((t - 1.0) / .7) * (.45 + .55 * wave); void top;
     if (d.g > .02) return; size = R * .085;
    }
    else if (fd.g !== undefined) size *= 1 - fd.g * (off === 1 ? .7 : 0);
   }
   // Nils, 27 Nov: the dots flew in out of a visible square (the canvas edge); they now fade in towards the edge instead.
   const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r, edge = Math.min(1, Math.max(0, (Math.min(px, w - px, py, h - py) - size) / (R * .45)));
   x.globalAlpha = Math.min(1, (t - d.delay) * 4) * (edge + (1 - edge) * k); x.fillStyle = d.c;   // the edge fade only while flying in (28 Nov: landed dots looked pale)
   x.beginPath(); x.arc(px, py, size, 0, Math.PI * 2); x.fill();
   // Nils, 28 Nov: in the team ring the first of each colour pair is one of us (Nils at the top, clockwise); the dot opposite keeps the colour
   // team ring (Nils, 28 Nov): of each opposite pair of one colour, one is the person of that colour, the other stays a dot;
   // faces and dots alternate (Nils at the top), so each of us sits exactly opposite our own colour
   if (opts.ringFaces && i % 2 === 0) {
    const fr = R * .22, im = ringImgs[i / 2];
    x.beginPath(); x.arc(px, py, fr, 0, Math.PI * 2); x.fill();
    if (im.complete && im.naturalWidth) { x.save(); x.beginPath(); x.arc(px, py, fr, 0, Math.PI * 2); x.clip(); x.drawImage(im, px - fr, py - fr, 2 * fr, 2 * fr); x.restore(); }
   }
  });
  // The portrait at the top: it grows out of its dot, upright, with a soft shadow.
  if (faces) faces.forEach((f, j) => {
   const d = dots[j * STEP], k = d.g || 0;
   if (k <= .02 || d.x === undefined) return;
   const rr = R * .085 + (R * .27 - R * .085) * k;   // Nils, 27 Nov: faces not so big
   x.globalAlpha = 1; x.save(); x.shadowColor = 'rgba(29,28,26,.22)'; x.shadowBlur = rr * .45; x.shadowOffsetY = rr * .12;
   x.fillStyle = f.color; x.beginPath(); x.arc(d.x, d.y, rr, 0, Math.PI * 2); x.fill(); x.restore();
   const im = imgs[j]; if (im.complete && im.naturalWidth) { x.save(); x.beginPath(); x.arc(d.x, d.y, rr, 0, Math.PI * 2); x.clip(); x.globalAlpha = Math.min(1, k * 1.6); x.drawImage(im, d.x - rr, d.y - rr, 2 * rr, 2 * rr); x.restore(); }
  });
  // You: white with a dark ring, drops into the gap and turns with the circle from then on.
  if (t > 1.15 && !noYou) {
   const ky = ease((t - 1.15) / (LAND - 1.15)), a = youA + spin, r = R * (1 + (1 - ky) * 1.4);
   const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r, edge = Math.min(1, Math.max(0, (Math.min(px, w - px, py, h - py) - R * .1) / (R * .45)));
   x.globalAlpha = Math.min(1, (t - 1.15) * 4) * (edge + (1 - edge) * ky); x.fillStyle = '#fff'; x.strokeStyle = '#1F2226'; x.lineWidth = 2;
   x.beginPath(); x.arc(px, py, LOGO ? R * .15 : R * .1, 0, Math.PI * 2); x.fill(); x.stroke();
  }
  x.globalAlpha = 1;
 }
 // forever: keep turning while it is on screen (Nils, 27 Nov: the team circle should stay alive); callers stop it when it leaves.
 function loop(now) { const t = (now - t0) / 1000; draw(t); raf = (forever || t < 12) ? requestAnimationFrame(loop) : 0; }
 function play() {
  cancelAnimationFrame(raf);
  if (reduced) { draw(faces ? TURN_T0 + .5 : 3); return; }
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
 // Take 15 (Nils, 27 Nov): the circle left the busy closing photo; it forms above "Six of us. One dream." once the team comes into view.
 document.querySelector('body[data-page="home"] .closing .mini-orb')?.remove();
 const team = document.querySelector('body[data-page="home"] #team-heading');
 if (team) {
  // Centred above the heading; the ring forms each time the team comes into view and keeps turning while it is visible.
  const card = team.closest('.team-card');
  const faces = [...card.querySelectorAll('.team-face')].map(f => ({src: f.querySelector('img').getAttribute('src'), color: f.style.getPropertyValue('--orb').trim()}));
  // Nils, 27 Nov (later): the faces go back into a small row below; the ring is just the circle again. Set USE_FACES to bring them back.
  const USE_FACES = false;
  const c = mount(card, 'team-circle', true, true, USE_FACES && faces.length ? faces : null, {ringFaces: faces});
  card.classList.toggle('faces-in-circle', USE_FACES && faces.length > 0);
  new IntersectionObserver(es => { if (es[0].isIntersecting) c.play(); else c.stop(); }, {threshold: .9}).observe(card.querySelector('.team-circle'));
 }
 // Community page (Nils, 27 Nov: "it lacks life"): the circle forms above "Nobody helps alone." and your white dot joins it;
 // it replays whenever the heading comes back into view.
 const ch = document.querySelector('.community-circle-host');
 if (ch) {
  const c = mount(ch, 'community-circle', false, true);
  new IntersectionObserver(es => { if (es[0].isIntersecting) c.play(); else c.stop(); }, {threshold: .5}).observe(ch);
 }
 // The founders' wall counts up and the names arrive one after another the first time it comes into view.
 const wall = document.querySelector('.circle-card.wall');
 if (wall && !reduced) {
  const num = wall.querySelector('.wall-count strong'), target = num ? +num.textContent : 0, names = [...wall.querySelectorAll('.wall-names li')];
  wall.classList.add('wall-arrive');
  new IntersectionObserver((es, ob) => {
   if (!es[0].isIntersecting) return; ob.disconnect();
   names.forEach((li, i) => setTimeout(() => li.classList.add('in'), 120 + i * 55));
   const t0 = performance.now(), dur = 1400;
   (function tick(now) { const k = Math.min(1, (now - t0) / dur); if (num) num.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); })(t0);
  }, {threshold: .3}).observe(wall);
 }

})();
