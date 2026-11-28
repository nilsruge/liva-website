// Take 15 (Claude for Nils, 27 Nov 2026): the demo plays in a real room. Instead of the 3D model on white, the visitor sees
// Nils' photo of Liva Home on a sideboard (P1); the live Pad app is mapped onto the Pad's screen in the photo (a
// perspective transform through its four measured corners), the talk and SOS keys of the remote in the photo are the
// buttons, the wishes float in the room and the helper's phone stands in front of the sofa. Same story and timings as take 14.
// Take 14 (Claude for Nils, 26 Nov 2026): same as take 12, but quicker. The wish reaches the helper's phone 2.3 s after
// it is spoken (was 4.1 s; Nils: the wait was annoying), and the ?tour pointer glides and taps faster.
// Take 11 (Claude for Nils): "Try Liva" in "How it works". Liva Home is the real Blender model in 3D;
// the visitor presses the talk key on the remote, picks one of three prepared wishes, and follows it to a
// helper's phone, where they tap the wish and "I'll do it". Nothing is recognised or sent: every answer is
// prepared. The red SOS key shows the call chain without calling anyone.
// Recording mode for video 3: open the page with ?tour and a pointer plays the whole story by itself,
// always with the same timing (window.livaTour() restarts it).

import {icon, CATEGORY_COLOURS} from './app/shared/icons.js';

const stage = document.querySelector('.sc-stage');
const host = stage && stage.querySelector('.try-stage');
if (host) {
 const $ = s => stage.querySelector(s);
 const steps = [...document.querySelectorAll('[data-sc-step]')];
 const wishes = {
  milk: {icon: 'groceries', padState: 'Tom · today at 5 pm', say: '“Liva, I need milk and bread.”', helper: 'Tom', title: 'Milk and bread', tag: 'Groceries',
   banner: 'Margaret: milk and bread, please.', chips: ['Today', '5 pm', 'Tomorrow'], on: 1, mine: 'You · today at 5 pm',
   done: 'Tom brings your shopping at 5 pm.'},
  light: {icon: 'household', padState: 'Ben · Saturday morning', say: '“Can someone change the hallway light?”', helper: 'Ben', title: 'Change the hallway light', tag: 'Around the home',
   banner: 'Margaret: the hallway light is out.', chips: ['Today', 'Saturday', 'Sunday'], on: 1, mine: 'You · Saturday morning',
   done: 'Ben changes the hallway light on Saturday.'},
  ride: {icon: 'transport', padState: 'Tom · Tuesday at 10:40', say: '“I need a ride to the doctor on Tuesday.”', helper: 'Tom', title: 'Ride to Dr. Weber', tag: 'Rides',
   banner: 'Margaret: a ride on Tuesday.', chips: ['Mon', 'Tue 10:40', 'Wed'], on: 1, mine: 'You · Tuesday at 10:40',
   done: 'Tom drives you on Tuesday at 10:40.'}
 };
 const ui = {
  talk: $('.try-talk'), sos: $('.try-sos'), hint: $('.try-hint'), chips: $('.try-wishes'), again: document.querySelector('.try-again'),
  avatar: $('.sc-avatar'), hi: $('.sc-hi'), bannerText: $('.sc-banner div span'), wish: $('.sc-wish'), take: $('.sc-take'),
  sheetTag: $('.sc-sheet .sc-tag'), sheetTitle: $('.sc-sheet h4'), sheetChips: $('.sc-sheet .sc-chips'), mine: $('.sc-mine .cx-card'),
  pointer: $('.try-pointer')
 };
 // The Pad's request list, as in the prototype's "Your requests".
 const baseReqs = () => [
  {icon: 'appointment', title: 'New glasses', state: 'Ben is on it · Tuesday', dot: 'accepted'},
  {icon: 'other', title: 'Collect a parcel', state: 'Done · thanks to Tom', dot: 'done'}
 ];
 const pad = {line: 'Hello, Margaret.', said: '', saidAt: 0, orb: 'idle', boost: 0, press: 0, reqs: baseReqs(), fresh: 0};
 let phase = 'ready', wish = wishes.milk, timers = [];
 const later = (ms, fn) => timers.push(setTimeout(fn, ms));
 const clear = () => { timers.forEach(clearTimeout); timers = []; };

 function progress(i) { steps.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); }
 function hint(target, text) {
  if (!target) { ui.hint.hidden = true; return; }
  ui.hint.textContent = text; ui.hint.hidden = false; ui.hint.dataset.for = target; ui.hint.classList.toggle('below', target !== 'talk');
  place();
 }
 function fillPhone(w) {
  ui.avatar.textContent = w.helper[0]; ui.hi.textContent = 'Hi ' + w.helper;
  ui.bannerText.textContent = w.banner;
  for (const el of [ui.wish, ui.mine]) { const c = el.querySelector('.sc-cat'); c.innerHTML = icon(w.icon, 15); c.style.background = CATEGORY_COLOURS[w.icon] + '33'; }
  ui.wish.querySelector('b').textContent = w.title;
  ui.sheetTag.textContent = w.tag; ui.sheetTitle.textContent = w.title;
  ui.sheetChips.innerHTML = w.chips.map((c, i) => `<span${i === w.on ? ' class="on"' : ''}>${c}</span>`).join('');
  ui.mine.querySelector('b').textContent = w.title; ui.mine.querySelector('small').textContent = w.mine;
 }
 function ready() {
  clear(); phase = 'ready'; stage.dataset.step = '0'; stage.classList.remove('sos', 'nb');
  Object.assign(pad, {line: 'Hello, Margaret.', said: '', orb: 'idle', reqs: baseReqs()});
  ui.chips.hidden = true; ui.again.hidden = true; progress(0); hint('talk', 'Press to talk');
 }
 function pressTalk() {
  if (phase !== 'ready') return;
  clear(); phase = 'listening'; pad.press = 1; pad.boost = 1;
  Object.assign(pad, {line: '', orb: 'listen'});
  ui.chips.hidden = false; hint(null);
 }
 function chooseWish(key) {
  if (phase !== 'listening') return;
  phase = 'asking'; wish = wishes[key]; fillPhone(wish); ui.chips.hidden = true;
  // Her words appear on the Pad as she says them and stay there; Liva answers below.
  Object.assign(pad, {line: '', said: wish.say, saidAt: performance.now(), orb: 'listen'});
  later(900, () => Object.assign(pad, {line: 'One moment…', orb: 'think', boost: 0}));
  later(1500, () => Object.assign(pad, {line: 'I’ll ask your circle.', orb: 'speak'}));
  later(2300, () => { pad.reqs.unshift({icon: wish.icon, title: wish.title, state: 'Asking your circle', dot: 'open'}); pad.fresh = performance.now(); phase = 'phone'; stage.dataset.step = '1'; pad.orb = 'idle'; progress(1); hint('wish', 'Tap to help'); });
  // Like on iOS, the banner slides away after a moment and leaves the wish in the list.
  later(4800, () => stage.classList.add('nb'));
 }
 function tapWish() { if (phase !== 'phone') return; phase = 'sheet'; stage.dataset.step = '2'; progress(2); hint('take', 'Tap “I’ll do it”'); }
 function tapTake() {
  if (phase !== 'sheet') return;
  phase = 'done'; stage.dataset.step = '3'; progress(3); hint(null);
  Object.assign(pad, {line: wish.done, orb: 'speak'}); pad.reqs[0] = {...pad.reqs[0], state: wish.padState, dot: 'accepted'}; pad.fresh = performance.now();
  later(3200, () => { pad.orb = 'idle'; ui.again.hidden = false; });
 }
 function pressSos() {
  clear(); phase = 'sos'; pad.press = 1; stage.classList.add('sos'); stage.dataset.step = '0'; ui.chips.hidden = true; hint(null);
  stage.classList.remove('nb'); ui.bannerText.textContent = 'SOS from Margaret. Calling you.';
  Object.assign(pad, {line: 'Calling Anna, then Ben, then our emergency partner.', said: '', orb: 'think'});
  later(5200, ready);
 }
 ui.talk.addEventListener('click', pressTalk);
 ui.sos.addEventListener('click', pressSos);
 ui.chips.addEventListener('click', e => { const b = e.target.closest('[data-wish]'); if (b) chooseWish(b.dataset.wish); });
 for (const [el, fn] of [[ui.wish, tapWish], [ui.take, tapTake]]) {
  el.setAttribute('role', 'button'); el.tabIndex = 0;
  el.addEventListener('click', fn); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
 }
 ui.again.addEventListener('click', ready);

 // Hotspots and hints follow the 3D keys on screen.
 const anchors = {talk: null, sos: null};
 function anchorPoint(name) {
  if (name === 'wish' || name === 'take') {
   const r = (name === 'wish' ? ui.wish : ui.take).getBoundingClientRect(), s = stage.getBoundingClientRect();
   return {x: r.left - s.left + r.width / 2, y: r.bottom - s.top, el: true};
  }
  return anchors[name];
 }
 function place() {
  const s = stage.getBoundingClientRect(), h = host.getBoundingClientRect();
  for (const k of ['talk', 'sos']) if (anchors[k]) {
   const btn = ui[k]; btn.style.left = anchors[k].x + 'px'; btn.style.top = anchors[k].y + 'px';
  }
  if (!ui.hint.hidden) {
   const p = ui.hint.dataset.for === 'wish' || ui.hint.dataset.for === 'take' ? anchorPoint(ui.hint.dataset.for)
    : anchors.talk && {x: anchors.talk.x + h.left - s.left, y: anchors.talk.y + h.top - s.top};
   ui.hint.style.visibility = p ? '' : 'hidden';
   if (p) { ui.hint.style.left = p.x + 'px'; ui.hint.style.top = p.y + 'px'; }
  }
 }
 addEventListener('resize', place, {passive: true});

 // Recording tour: a pointer moves to each control and taps it, with fixed timing.
 function pointerTo(el, then) {
  const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
  ui.pointer.hidden = false;
  ui.pointer.style.transform = `translate(${r.left - s.left + r.width / 2}px,${r.top - s.top + r.height / 2}px)`;
  later(650, () => { ui.pointer.classList.remove('tap'); void ui.pointer.offsetWidth; ui.pointer.classList.add('tap'); later(180, then); });
 }
 function tour() {
  ready();
  // Start in the middle of the stage, without gliding in from the corner.
  const s = stage.getBoundingClientRect();
  ui.pointer.style.transition = 'none'; ui.pointer.hidden = false; ui.pointer.style.opacity = '0';
  ui.pointer.style.transform = `translate(${s.width * .45}px,${Math.min(s.height, innerHeight) * .55}px)`;
  void ui.pointer.offsetWidth; ui.pointer.style.transition = 'transform .6s cubic-bezier(.45,0,.2,1),opacity .4s'; ui.pointer.style.opacity = '1';
  later(600, () => pointerTo(ui.talk, () => { pressTalk();
   later(700, () => pointerTo(ui.chips.querySelector('[data-wish="milk"]'), () => { chooseWish('milk');
    later(2500, () => pointerTo(ui.wish, () => { tapWish();
     later(900, () => pointerTo(ui.take, () => { tapTake();
      later(1600, () => { ui.pointer.style.opacity = '0'; });
     }));
    }));
   }));
  }));
 }
 window.livaTour = tour;
 const touring = new URLSearchParams(location.search).has('tour');

 document.querySelectorAll('.cx-icon[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon, 15); el.style.background = CATEGORY_COLOURS[el.dataset.icon] + '33'; });
 document.querySelectorAll('.cx-chev').forEach(el => { el.innerHTML = icon('chevron', 12, 2); });
 ready();
 init();

 function init() {
  const mount = host.querySelector('.try-canvas');
  host.classList.add('photo'); stage.classList.add('room'); document.getElementById('how-it-works')?.classList.add('room-demo');
  if (ui.again && innerWidth > 760) stage.appendChild(ui.again);   // Nils, 27 Nov: "Try another wish" belongs in the room, not under the steps
  // Nils' room photo P11 (27 Nov, 2688 x 1152: Liva Home on a teak sideboard, room on the right for the phone); points
  // below are measured in its pixels (screen edges from the black bezel).
  const PW = 2688, PH = 1152;
  const SCREEN = [[594, 241], [1222, 255], [1259, 702], [632, 715]];   // the Pad's screen: top left, top right, bottom right, bottom left
  const KEYS = {talk: [1370, 490], sos: [1378, 639]};   // P11 t3 (Nils, 27 Nov: realistic look; film border cropped off), measured on the full-size image
  const img = document.createElement('img'); img.className = 'try-photo'; img.alt = 'Liva Home on a teak sideboard in a bright living room with an armchair by the window.';
  img.src = 'assets/v3_p11-demo-room_gpt_t3-match.jpg';   /* Nils, 27 Nov: colours matched to the other photos */ img.width = PW; img.height = PH; mount.appendChild(img);
  // The Pad screen shows what Liva says, with the voice orb (same drawing as the hero's Pad).
  const screen = document.createElement('canvas'); screen.width = 1200; screen.height = 834;
  const sc = screen.getContext('2d');
  const orbColors = ['255,126,185', '255,201,77', '95,211,168', '90,168,245', '169,130,240'];
  const voice = {e: 0, et: 0, en: 0, ph: [0, 1.3, 2.6, 3.9, 5.2], sp: [.9, 1.15, .8, 1.05, 1.25], k: {L: 0, T: 0, K: 0}};
  function orb(cx, cy, R, t, dt) {
   const k = voice.k, s = pad.orb, tg = {L: s === 'listen' ? 1 : 0, T: s === 'speak' ? 1 : 0, K: s === 'think' ? 1 : 0};
   for (const q in k) k[q] += (tg[q] - k[q]) * .06;
   if (t > voice.en) { voice.et = s === 'speak' ? .2 + Math.random() * .8 : s === 'listen' ? .15 + Math.random() * .35 : 0; voice.en = t + (s === 'speak' ? .12 + Math.random() * .22 : .4 + Math.random() * .6); }
   voice.e += (voice.et - voice.e) * (s === 'speak' ? .22 : .08); const e = voice.e;
   const speed = .25 + .9 * k.T * (.5 + e) + .6 * k.K + .3 * k.L; for (let i = 0; i < 5; i++) voice.ph[i] += dt * speed * voice.sp[i];
   const r = R * (1 + .025 * Math.sin(t * 1.1) + .05 * k.L + .11 * k.T * e - .02 * k.K);
   sc.save(); sc.beginPath(); sc.arc(cx, cy, r, 0, Math.PI * 2); sc.clip(); sc.fillStyle = '#EFE9F8'; sc.fillRect(cx - r, cy - r, 2 * r, 2 * r);
   [[-.5, -.45], [.55, -.4], [.6, .5], [-.1, .7], [-.65, .25]].forEach(([dx, dy], i) => {
    const a = voice.ph[i], amp = .14 + .28 * k.T * (.4 + e) + .2 * k.K;
    const ox = dx * (1 - .3 * k.K) + amp * Math.cos(a), oy = dy * (1 - .3 * k.K) + amp * Math.sin(a * 1.2), pulse = 1 + .35 * k.T * e * Math.sin(t * 9 + i * 1.7) ** 2;
    const g = sc.createRadialGradient(cx + ox * r, cy + oy * r, 0, cx + ox * r, cy + oy * r, r * .95 * pulse);
    g.addColorStop(0, `rgba(${orbColors[i]},1)`); g.addColorStop(1, `rgba(${orbColors[i]},0)`); sc.fillStyle = g; sc.fillRect(cx - r, cy - r, 2 * r, 2 * r);
   });
   const glow = sc.createRadialGradient(cx, cy, 0, cx, cy, r * .7); glow.addColorStop(0, `rgba(255,255,255,${.3 + .15 * k.L + .25 * k.T * e})`); glow.addColorStop(1, 'rgba(255,255,255,0)');
   sc.fillStyle = glow; sc.fillRect(cx - r, cy - r, 2 * r, 2 * r); sc.restore();
  }
  function wrapText(text, x, y, max, lh) {
   const words = text.split(' '); let line = '', lines = [];
   for (const w of words) { const t = line ? line + ' ' + w : w; if (sc.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; }
   lines.push(line); lines.slice(-2).forEach((l, i, a) => sc.fillText(l, x, y - (a.length - 1 - i) * lh));
  }
  // Layout of the prototype's LIVA Pad (public/pad in ~/code/man-5230-liva-prototype), drawn at about
  // 1.4x its type sizes so it stays readable on the small 3D screen.
  const logo = new Image(); logo.src = 'assets/v3_logo-ring_claude_t1.svg';
  const iconPaths = {
   groceries: ['M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z', 'M9 8V6a3 3 0 0 1 6 0v2'],
   appointment: ['M6.5 5h11a3 3 0 0 1 3 3v9.5a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z', 'M3.5 10h17M8 3v4M16 3v4'],
   transport: ['M5 16V11.5L7 6.5h10l2 5V16', 'M3.5 16h17v2.5H3.5z', 'M6 18.5V20M18 18.5V20'],
   household: ['M9 18h6M10 21h4', 'M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1 2.2h5.2c0-.9.4-1.7 1-2.2A6 6 0 0 0 12 3z'],
   other: ['M6 12h.01M12 12h.01M18 12h.01'],
   mic: ['M12 3a3.5 3.5 0 0 1 3.5 3.5v4.5a3.5 3.5 0 0 1-7 0V6.5A3.5 3.5 0 0 1 12 3z', 'M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7']
  };
  function drawIcon(name, x, y, size, color, width = 1.8) {
   sc.save(); sc.translate(x, y); sc.scale(size / 24, size / 24);
   sc.strokeStyle = color; sc.lineWidth = name === 'other' ? 3.2 : width; sc.lineCap = sc.lineJoin = 'round';
   for (const d of iconPaths[name] || iconPaths.other) sc.stroke(new Path2D(d));
   sc.restore();
  }
  const dots = {open: '#FFC94D', accepted: '#5FD3A8', done: '#8C9098'};
  function drawScreen(t, dt) {
   const W = screen.width, H = screen.height, sos = phase === 'sos', F = '-apple-system, "SF Pro Text", "Helvetica Neue", Arial', D = '"Bricolage Grotesque", ' + F;
   if (sos) {
    // The prototype's SOS screen: full red, "Help is on the way", who is being called, "I'm OK".
    sc.fillStyle = '#C42F25'; sc.fillRect(0, 0, W, H);
    const pr = (t * .7) % 1; sc.strokeStyle = `rgba(255,255,255,${.35 * (1 - pr)})`; sc.lineWidth = 6; sc.beginPath(); sc.arc(W / 2, 230, 70 + pr * 90, 0, Math.PI * 2); sc.stroke();
    sc.fillStyle = '#fff'; sc.beginPath(); sc.arc(W / 2, 230, 62, 0, Math.PI * 2); sc.fill();
    sc.textAlign = 'center'; sc.fillStyle = '#fff'; sc.font = `800 84px ${D}`; sc.fillText('Help is on the way', W / 2, 430);
    sc.font = `400 42px ${F}`; sc.globalAlpha = .92; sc.fillText(['Calling Anna …', 'Calling Ben …', 'Calling our emergency partner …'][Math.min(2, Math.floor(t % 6 / 2))], W / 2, 500); sc.globalAlpha = 1;
    sc.fillStyle = '#fff'; sc.beginPath(); sc.roundRect(W / 2 - 200, 580, 400, 120, 60); sc.fill();
    sc.fillStyle = '#9A2219'; sc.font = `700 44px ${F}`; sc.fillText('I’m OK', W / 2, 655); sc.textAlign = 'left';
   } else {
    sc.fillStyle = '#F5F5F4'; sc.fillRect(0, 0, W, H);
    // Top: logo left, time and date right.
    if (logo.complete && logo.naturalWidth) sc.drawImage(logo, 48, 34, 56 * logo.naturalWidth / logo.naturalHeight, 56);
    sc.textAlign = 'right'; sc.fillStyle = '#5E626B'; sc.font = `400 30px ${F}`; sc.fillText('Monday, 2 November', W - 48, 82);
    const dw = sc.measureText('Monday, 2 November').width;
    sc.fillStyle = '#1F2226'; sc.font = `600 62px ${D}`; sc.fillText('10:24', W - 48 - dw - 22, 84); sc.textAlign = 'left';
    // Right: "Your requests" panel.
    const px = 690, py = 128, pw = W - 48 - px, ph = H - 40 - py;
    sc.fillStyle = 'rgba(22,24,31,.05)'; sc.beginPath(); sc.roundRect(px, py + 6, pw, ph, 40); sc.fill();
    sc.fillStyle = '#fff'; sc.beginPath(); sc.roundRect(px, py, pw, ph, 40); sc.fill();
    sc.fillStyle = '#1F2226'; sc.font = `600 44px ${D}`; sc.fillText('Your requests', px + 36, py + 76);
    pad.reqs.slice(0, 3).forEach((r, i) => {
     const y = py + 110 + i * 150;
     if (i) { sc.fillStyle = 'rgba(31,34,38,.1)'; sc.fillRect(px + 36, y, pw - 72, 2); }
     if (i === 0 && performance.now() - pad.fresh < 1200) { sc.fillStyle = `rgba(243,238,250,${1 - (performance.now() - pad.fresh) / 1200})`; sc.fillRect(px + 12, y + 6, pw - 24, 138); }
     sc.fillStyle = (CATEGORY_COLOURS[r.icon] || '#8C9098') + '33'; sc.beginPath(); sc.roundRect(px + 36, y + 36, 78, 78, 24); sc.fill();
     drawIcon(r.icon, px + 55, y + 55, 40, '#1F2226', 1.9);
     sc.fillStyle = r.dot === 'done' ? '#5E626B' : '#1F2226'; sc.font = `${r.dot === 'done' ? 500 : 600} 32px ${F}`; let tt = r.title; while (sc.measureText(tt).width > pw - 172 && tt.length > 4) tt = tt.slice(0, -2).trimEnd() + '…'; sc.fillText(tt, px + 136, y + 70);
     sc.fillStyle = dots[r.dot]; sc.beginPath(); sc.arc(px + 144, y + 101, 8, 0, Math.PI * 2); sc.fill();
     sc.fillStyle = '#5E626B'; sc.font = `400 26px ${F}`; sc.fillText(r.state, px + 162, y + 110);
    });
    // Left: orb, Margaret's words, Liva's answer, the talk status.
    const cx = 48 + (px - 48 - 36) / 2;
    orb(cx, 300, 150, t, dt);
    sc.textAlign = 'center';
    if (pad.said) {
     const words = pad.said.split(' '), n = Math.min(words.length, Math.ceil((performance.now() - pad.saidAt) / 1500 * words.length));
     sc.fillStyle = '#8C9098'; sc.font = `400 30px ${F}`; sc.fillText(words.slice(0, n).join(' '), cx, 520);
    }
    sc.fillStyle = '#1F2226'; sc.font = `600 42px ${F}`; wrapText(pad.line, cx, sc.measureText(pad.line).width > 580 ? 628 : 580, 580, 50);
    const on = phase === 'listening' || (phase === 'asking' && pad.orb === 'listen'), st = on ? 'Listening …' : 'Press the talk button on your remote.';
    sc.font = `500 26px ${F}`; const sw = sc.measureText(st).width + 124, sx = cx - sw / 2, sy = 690;
    sc.fillStyle = 'rgba(22,24,31,.06)'; sc.beginPath(); sc.roundRect(sx, sy + 4, sw, 84, 42); sc.fill();
    sc.fillStyle = '#fff'; sc.beginPath(); sc.roundRect(sx, sy, sw, 84, 42); sc.fill();
    if (on) { const g = sc.createConicGradient(t * 1.6, sx + 50, sy + 42); ['#FF7EB9', '#FFC94D', '#5FD3A8', '#5AA8F5', '#A982F0', '#FF7EB9'].forEach((c, i) => g.addColorStop(i / 5, c)); sc.fillStyle = g; sc.beginPath(); sc.arc(sx + 50, sy + 42, 34, 0, Math.PI * 2); sc.fill(); }
    sc.fillStyle = '#fff'; sc.beginPath(); sc.arc(sx + 50, sy + 42, 29, 0, Math.PI * 2); sc.fill();
    sc.strokeStyle = 'rgba(31,34,38,.1)'; sc.lineWidth = 2; sc.stroke();
    drawIcon('mic', sx + 36, sy + 28, 28, '#1F2226', 2.2);
    sc.textAlign = 'left'; sc.fillStyle = on ? '#1F2226' : '#5E626B'; sc.fillText(st, sx + 98, sy + 52);
   }
   sc.save(); sc.beginPath(); sc.rect(0, 0, W, H); sc.roundRect(0, 0, W, H, 46); sc.fillStyle = '#000'; sc.fill('evenodd'); sc.restore();
   // The camera pill at the top of the real Pad stays visible over the app.
   sc.fillStyle = '#0c0c0e'; sc.beginPath(); sc.roundRect(W / 2 - 62, 18, 124, 40, 20); sc.fill();
  }
  screen.className = 'try-screen'; mount.appendChild(screen);
  const glow = document.createElement('span'); glow.className = 'try-glow'; glow.setAttribute('aria-hidden', 'true'); mount.appendChild(glow);
  // Perspective transform that maps the canvas rectangle onto the four screen corners (as in the video 2 composites).
  function homography(src, dst) {
   const A = [], b = [];
   for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
   for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; } }
   const h = b.map((v, i) => v / A[i][i]);
   return [h[0], h[3], 0, h[6], h[1], h[4], 0, h[7], 0, 0, 1, 0, h[2], h[5], 0, 1];
  }
  let w = 0, h = 0;
  function resize() {
   const r = mount.getBoundingClientRect(); if (!r.width) return;
   w = r.width; h = r.height; const s = w / PW;
   const m = homography([[0, 0], [screen.width, 0], [screen.width, screen.height], [0, screen.height]], SCREEN.map(([x, y]) => [x * s, y * s]));
   screen.style.transform = `matrix3d(${m.join(',')})`;
   anchors.talk = {x: KEYS.talk[0] * s, y: KEYS.talk[1] * s}; anchors.sos = {x: KEYS.sos[0] * s, y: KEYS.sos[1] * s};
   stage.style.setProperty('--phone-zoom', Math.max(.5, Math.min(1.1, h * .82 / 579)).toFixed(3));   // the phone stands in the room at 74 % of its height, right of the remote
   glow.style.left = anchors.talk.x + 'px'; glow.style.top = anchors.talk.y + 'px'; glow.style.width = glow.style.height = (78 * s) + 'px';
   place();
  }
  new ResizeObserver(resize).observe(mount); img.addEventListener('load', resize); resize();
  // Draw only while the stage is on screen.
  let visible = false, last = 0, t = 0;
  function frame(now) {
   requestAnimationFrame(frame);
   const r = host.getBoundingClientRect();
   visible = r.bottom > 0 && r.top < innerHeight && !document.hidden;
   if (!visible) { last = 0; return; }
   const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now; t += dt;
   pad.press += (0 - pad.press) * .12;
   const listening = phase === 'listening' || (phase === 'asking' && pad.orb === 'listen');
   glow.classList.toggle('on', listening); glow.style.setProperty('--press', pad.press.toFixed(3));
   drawScreen(t, dt);
  }
  requestAnimationFrame(frame);
  host.classList.add('ready');
  if (touring) {
   const go = () => { if (visible) tour(); else setTimeout(go, 300); };
   setTimeout(go, 600);
  }
 }
}
