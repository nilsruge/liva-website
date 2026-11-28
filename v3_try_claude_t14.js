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
 init().catch(err => { console.warn('Try Liva 3D could not start', err); host.classList.add('no-3d'); });

 async function init() {
  const THREE = await import('./vendor/three.module.js');
  const {GLTFLoader} = await import('./vendor/GLTFLoader.js');
  const mount = host.querySelector('.try-canvas');
  const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true, powerPreference: 'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure=.96;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  mount.appendChild(renderer.domElement); renderer.domElement.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, .1, 100);
  // Same studio as the hero (take 9): near-white environment with Blender's four area lights.
  const envScene = new THREE.Scene(); envScene.background = new THREE.Color(.9, .9, .92);
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(8, 32, 16, 0, Math.PI * 2, Math.PI * .55, Math.PI * .45), new THREE.MeshBasicMaterial({color: new THREE.Color(.815, .807, .784).multiplyScalar(.75), side: THREE.BackSide})));
  for (const [x, y, z, w, a] of [[-3.2, 3.6, 3.4, 520, 3], [4, 1.6, 2.6, 150, 2.5], [1.5, 3, -3.5, 420, 3], [0, 5, .5, 160, 4]]) {
   const p = new THREE.Mesh(new THREE.PlaneGeometry(a, a), new THREE.MeshBasicMaterial({color: new THREE.Color(0xffffff).multiplyScalar(w / a / a / 6), side: THREE.DoubleSide}));
   p.position.set(x, y, z); p.lookAt(0, 0, 0); envScene.add(p);
  }
  {const front=new THREE.Mesh(new THREE.PlaneGeometry(9,5),new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,1.5,1.5),side:THREE.DoubleSide}));front.position.set(1.5,2.2,7.5);front.lookAt(0,1,0);envScene.add(front);}
 const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(envScene, .04).texture; pmrem.dispose(); scene.environmentIntensity = .82;
  const key = new THREE.DirectionalLight(0xffffff,1.75); key.position.set(-3.2, 6, 3.4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 8; key.shadow.blurSamples = 16; key.shadow.bias = -.0005; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5, near: .5, far: 20}); scene.add(key);

  const gltf = await (async () => { const b64 = (await import('./assets/v3_liva-family_blender_t4.glb.js')).default; const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer; return new GLTFLoader().parseAsync(bin, ''); })();
  const colors = ['#FF7EB9', '#FFC94D', '#5FD3A8', '#5AA8F5', '#A982F0'].map(c => new THREE.Color(c));
  const uni = {uTime: {value: 0}, uColors: {value: colors}, uBoost: {value: 0}};
  const ringVS = `varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const pick = `float a=fract(atan(vPos.z,vPos.x)/6.28318+.5+uTime*.05)*5.;int i=int(floor(a));vec3 c0=uColors[0],c1=uColors[1];for(int k=0;k<5;k++){if(k==i){c0=uColors[k];c1=uColors[k==4?0:k+1];}}`;
  const ringMat = new THREE.ShaderMaterial({uniforms: uni, vertexShader: ringVS,
   fragmentShader: `precision mediump float;varying vec3 vPos;uniform float uTime,uBoost;uniform vec3 uColors[5];void main(){${pick}gl_FragColor=vec4(mix(mix(c0,c1,smoothstep(0.,1.,fract(a))),vec3(1.),.45-.3*uBoost),1.);}`});
  const weave = document.createElement('canvas'); weave.width = weave.height = 128; const wc = weave.getContext('2d');
  wc.fillStyle = '#bcbcb6'; wc.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) { wc.fillStyle = ((x + y) / 8) % 2 ? '#b6b6b0' : '#c1c1bb'; wc.fillRect(x, y, 3, 7); wc.fillStyle = '#b9b9b3'; wc.fillRect(x + 4, y + 1, 3, 3); }
  // Take 12: 3D-knit cells like the Blender fabric (jittered pits) instead of the woven checker.
 wc.fillStyle = '#d2d2d2'; wc.fillRect(0, 0, 128, 128);
 { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
   for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) { const g = wc.createRadialGradient(x + 4 + rnd() * 3 - 1.5, y + 4 + rnd() * 3 - 1.5, 0, x + 4, y + 4, 3.4 + rnd());
    g.addColorStop(0, '#f2f2f2'); g.addColorStop(1, 'rgba(120,120,120,0)'); wc.fillStyle = '#b2b2b2'; wc.fillRect(x, y, 8, 8); wc.fillStyle = g; wc.fillRect(x, y, 8, 8); } }
   const weaveTex = new THREE.CanvasTexture(weave); weaveTex.wrapS = weaveTex.wrapT = THREE.RepeatWrapping; weaveTex.repeat.set(14, 14);

  // The Pad screen shows what Liva says, with the voice orb (same drawing as the hero's Pad).
  const screen = document.createElement('canvas'); screen.width = 1200; screen.height = 834;
  const sc = screen.getContext('2d'), screenTex = new THREE.CanvasTexture(screen); screenTex.colorSpace = THREE.SRGBColorSpace;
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
  const logo = new Image(); logo.src = 'assets/v3_logo_claude_t2.png';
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
    if (logo.complete && logo.naturalWidth) sc.drawImage(logo, 48, 30, 64 * logo.naturalWidth / logo.naturalHeight, 64);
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
   screenTex.needsUpdate = true;
  }
  function planarUV(g) {
   g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, uv = [];
   for (let i = 0; i < p.count; i++) uv.push((p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y));
   g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
  const finish = {'aluminium matte': ['#BDC1C7', .82, .46], 'aluminium matte remote': ['#D3D6DB', .62, .42], 'aluminium polished chamfer': ['#E6E8EB', 1, .16],
   'engraved aluminium': ['#7F838B', .9, .3], 'acoustic fabric': ['#C9C9CA', 0, .95], 'soft-touch silicone': ['#DDDCD8', 0, .8]};
  gltf.scene.getObjectByName('room_speaker').visible = false; gltf.scene.getObjectByName('liva_band').visible = false;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(obj => {
   if (!obj.isMesh) return;
   const name = obj.material?.name || '', f = finish[name];
   obj.castShadow = obj.receiveShadow = true;
   if (f) { obj.material = obj.material.clone(); obj.material.color.set(f[0]); obj.material.metalness = f[1]; obj.material.roughness = f[2]; if (f[1] > 0) obj.material.envMapIntensity = 1.15; }
   if (/light$/.test(name) && name !== 'indicator') {
    obj.geometry = obj.geometry.clone(); obj.geometry.computeBoundingBox();
    const size = new THREE.Vector3(), c = new THREE.Vector3(); obj.geometry.boundingBox.getSize(size); obj.geometry.boundingBox.getCenter(c);
    obj.geometry.translate(-c.x, -c.y, -c.z); obj.position.add(c.multiply(obj.scale).applyQuaternion(obj.quaternion));
    if (size.z < size.y) { obj.geometry.rotateX(Math.PI / 2); obj.rotateX(-Math.PI / 2); }
    obj.material = ringMat; obj.castShadow = false;
    // Halo: brighter and wider while the talk key is pressed.
    const r = size.x / 2, halo = new THREE.Mesh(new THREE.RingGeometry(r * .55, r * 2.2, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
     uniforms: {...uni, uR: {value: r}}, vertexShader: ringVS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
     fragmentShader: `precision mediump float;varying vec3 vPos;uniform float uTime,uR,uBoost;uniform vec3 uColors[5];void main(){${pick}float d=(length(vPos.xz)-uR)/(uR*(.28+.4*uBoost));gl_FragColor=vec4(mix(c0,c1,fract(a)),exp(-d*d)*(.07+.5*uBoost));}`}));
    halo.castShadow = halo.receiveShadow = false; obj.add(halo);
   } else if (name === 'display') {
    obj.geometry = obj.geometry.clone(); planarUV(obj.geometry);
    obj.material = new THREE.MeshStandardMaterial({color: 0x000000, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 1.12, roughness: 1});
    obj.position.z += .002; obj.castShadow = obj.receiveShadow = false;
   } else if (/^camera_(island|ring|lens)/.test(obj.name)) {
    // 26 Nov (Nils): the camera pill sat behind the screen, which is pushed 2 mm forward above; it goes 2.5 mm forward too.
    obj.position.z += .0025; obj.castShadow = false;
   } else if (name === 'acoustic fabric' || name === 'soft-touch silicone') {
    obj.geometry = obj.geometry.clone(); planarUV(obj.geometry);
    obj.material = obj.material.clone();
    // Take 12: repeat by the mesh's real size (one tile = 16 knit cells = about 24 mm), so the cells stay round on the flat dock;
    // on the fabric the same tile also tints the colour a little, which makes the knit readable at hero size.
    { const bs = obj.geometry.boundingBox.getSize(new THREE.Vector3()), tex = weaveTex.clone(); tex.repeat.set(Math.max(1, bs.x * 5.4), Math.max(1, bs.y * 5.4)); tex.needsUpdate = true;
      obj.material.bumpMap = tex; obj.material.bumpScale = name === 'acoustic fabric' ? 3 : .3;
      if (name === 'acoustic fabric') { const col = tex.clone(); col.colorSpace = THREE.SRGBColorSpace; col.needsUpdate = true; obj.material.map = col; obj.material.color.set('#EDEDEE'); } }
   }
  });
  // Liva Home only: dock, Pad and remote, centred and scaled like the hero.
  const home = new THREE.Group(), turn = new THREE.Group(); turn.add(home); scene.add(turn);
  for (const n of ['dock', 'liva_pad', 'remote_pivot']) home.add(gltf.scene.getObjectByName(n));
  const box = new THREE.Box3().setFromObject(home), centre = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const k = 4.7 / size.x; home.scale.setScalar(k); home.position.copy(centre).multiplyScalar(-k).add(new THREE.Vector3(0, size.y * k / 2, 0));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({opacity: .12})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // The three products now live in `home`, no longer in gltf.scene.
  const talkKey = home.getObjectByName('remote_talk_button'), sosKey = home.getObjectByName('sos_button');
  const talkRest = talkKey.position.clone();
  const target = new THREE.Vector3(0, size.y * k * .5, 0), dir = new THREE.Vector3(.18, .32, 1).normalize();

  let w = 0, h = 0;
  function resize() {
   const r = mount.getBoundingClientRect(); if (!r.width) return;
   w = r.width; h = r.height; renderer.setSize(w, h, false); camera.aspect = w / h;
   // Fit the whole Home with a little air around it.
   const fit = Math.max(size.y * k / 2 / Math.tan(camera.fov * Math.PI / 360), 4.9 / 2 / Math.tan(camera.fov * Math.PI / 360) / camera.aspect) * 1.18;
   camera.position.copy(target).addScaledVector(dir, fit); camera.lookAt(target); camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(mount); resize();

  // Drag to turn a little; it springs back when let go. A short tap on a key presses it.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let yaw = 0, drag = null;
  renderer.domElement.addEventListener('pointerdown', e => { drag = {x: e.clientX, yaw, moved: false}; renderer.domElement.setPointerCapture(e.pointerId); });
  renderer.domElement.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) drag.moved = true; yaw = Math.max(-.55, Math.min(.55, drag.yaw + dx * .006)); });
  renderer.domElement.addEventListener('pointerup', e => {
   if (drag && !drag.moved) {
    const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects([talkKey, sosKey], true)[0];
    if (hit) (hit.object === sosKey || sosKey.children.includes(hit.object) ? pressSos : pressTalk)();
   }
   drag = null;
  });
  renderer.domElement.style.touchAction = 'pan-y';

  const v = new THREE.Vector3();
  function project(obj) { obj.getWorldPosition(v); v.project(camera); return {x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h}; }
  // Draw only while the stage is on screen; the loop itself is cheap when idle.
  let visible = false, last = 0, t = 0;
  function frame(now) {
   requestAnimationFrame(frame);
   const r = host.getBoundingClientRect();
   visible = r.bottom > 0 && r.top < innerHeight && !document.hidden;
   if (!visible) { last = 0; return; }
   const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now; t += dt;
   if (!drag) yaw += (0 - yaw) * .06;
   turn.rotation.y = yaw + Math.sin(t * .35) * .04;
   pad.press += (0 - pad.press) * .12; talkKey.position.z = talkRest.z - pad.press * .0012;
   uni.uBoost.value += ((phase === 'listening' || (phase === 'asking' && pad.orb === 'listen') ? 1 : 0) - uni.uBoost.value) * .1;
   uni.uTime.value = t; drawScreen(t, dt); renderer.render(scene, camera);
   anchors.talk = project(talkKey); anchors.sos = project(sosKey); place();
  }
  requestAnimationFrame(frame);
  host.classList.add('ready');
  if (touring) {
   const go = () => { if (visible) tour(); else setTimeout(go, 300); };
   setTimeout(go, 600);
  }
 }
}
