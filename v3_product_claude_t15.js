// Take 14 (Claude for Nils, 26 Nov 2026): as take 12, but the floor that catches the shadows and the key light's shadow
// area reach far beyond the stage (were ±7 and ±5): a product sliding out to the left took its shadow over their edge,
// which showed as a hard grey streak at the left of the window during every change. Shadow map doubled to stay as sharp,
// and the floor's shadows fade out between 3 and 5.5 units from the centre. The camera no longer follows a product
// that slides out (it held the leaving one centred, then swung to the next in a third of a second).
// Liva product study, take 9 (Claude for Nils, built on Jan-Luca's take 7): Nils' Blender models in the same scroll story,
// each product turning once through its chapter.
// Scroll selects six held poses; one frame clock drives geometry, copy and progress.
const section = document.querySelector('.product-experience');
const stage = section.querySelector('.experience-stage');
const mount = document.getElementById('product-canvas');
const panels = [...section.querySelectorAll('[data-chapter]')];
const chapters = [...section.querySelectorAll('[data-go-chapter]')];
const toggle = document.getElementById('motion-toggle');
const progressBar = document.getElementById('product-progress');
const hint = document.getElementById('product-hint');
const productName = document.getElementById('product-name');
const productDetail = document.getElementById('product-detail');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width: 760px), (max-height: 600px)');
const names = ['Liva Home', 'Liva Pad', 'Liva Remote', 'Room speaker', 'Liva Band', 'The Liva family'];
const details = ['Screen, handset and fabric dock', 'A removable screen, made for home', 'A familiar handset. Physical buttons.', 'Optional accessory concept', 'Optional accessory concept', 'One circle. Each part with a purpose.'];
let staticMode = false;
let reduced = preference.matches, paused = false, progress = 0, target = 0, chapter = -1;
const FIT = +(new URLSearchParams(location.search).get('fit') || 1.2);   // Nils, 27 Nov: a little smaller, so there is room around them
// take 15 (Nils, 27 Nov: "more premium, like Apple"): 'studio' = light stage, but a contrasty studio for reflections
// (dark room, bright softbox strips) and satin materials; 'dark' = the same on a dark stage like Apple's HomePod page;
// 'flat' = take 14's near-white studio. ?look=… to compare; the default is set by the page (data-look on the section).
const LOOK = new URLSearchParams(location.search).get('look') || document.getElementById('home')?.dataset.look || 'studio';
if (LOOK === 'dark') document.getElementById('home')?.classList.add('look-dark');
let renderer, scene, camera, rig, dock, tablet, remote, speaker, band, shadow;
const blenderHome = {};
let cameraTarget, cameraDirection;
let drawNow = null; // set once the scene exists; redraws in the same frame after a resize
let renderDt = 1 / 60, frame = 0, visible = true, animationReady = false, contextLost = false, last = 0, clock = 0;
let pointerX = 0, pointerY = 0, tiltX = 0, tiltY = 0, needsFrame = true;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = v => { const t = clamp(v); return t * t * t * (t * (t * 6 - 15) + 10); };
function segment(p) {
 const value = clamp(p) * 5, from = Math.min(4, Math.floor(value));
 // Hold each product before moving. Quintic easing has zero speed/acceleration at both ends.
 return {from, to: from + 1, blend: ease((value - from - .28) / .52)};
}
function selectChapter(index) {
 if (index === chapter) return;
 chapter = index;
 panels.forEach((panel, i) => {
  const active = i === index;
  // Avoid leaving keyboard focus inside a panel that becomes inert during a scroll.
  if (!active && panel.contains(document.activeElement)) chapters[index].focus({preventScroll: true});
  panel.classList.toggle('active', active); panel.inert = !active;
  panel.setAttribute('aria-hidden', String(!active));
 });
 chapters.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
 section.dataset.chapter = String(index);
 productName.textContent = names[index]; productDetail.textContent = details[index];
 layoutStage();
}
function syncStory() {
 const {from, to, blend} = segment(progress);
 selectChapter(blend < .5 ? from : to);
 progressBar.style.transform = `scaleX(${progress})`;
}
function scrollPosition() {
 if (compact.matches || staticMode) return;
 const rect = section.getBoundingClientRect();
 target = clamp(-rect.top / Math.max(1, section.offsetHeight - stage.offsetHeight));
 if (reduced && !paused) { progress = Math.round(target * 5) / 5; syncStory(); }
 needsFrame = true; wake();
}
chapters.forEach(button => button.addEventListener('click', () => {
 const next = Number(button.dataset.goChapter) / 5;
 if (paused || reduced || compact.matches) { progress = target = next; syncStory(); needsFrame = true; wake(); }
 if (!compact.matches) {
  const y = section.getBoundingClientRect().top + scrollY + next * (section.offsetHeight - stage.offsetHeight);
  window.scrollTo({top: y, behavior: reduced || paused ? 'instant' : 'smooth'});
 }
}));
function staticStory() {
 staticMode = true; section.classList.add('is-static'); mount.classList.remove('ready');
 toggle.hidden = true;
 panels.forEach(panel => { panel.inert = false; panel.setAttribute('aria-hidden', 'false'); });
 productName.textContent = 'Liva Home'; productDetail.textContent = 'Static concept render · explore the product story below';
}
function wake() {
 if (animationReady && renderer && !frame && visible && !document.hidden && !contextLost) frame = requestAnimationFrame(animate);
}
// Take 9 stage: the copy sits centred on top, so the model starts below the current chapter's text
// (measured, because its height depends on the window width; the CSS glides between chapters) and
// ends above the chapter bar.
const stacked = matchMedia('(min-width: 761px) and (min-height: 601px)');
function layoutStage() {
 if (!stacked.matches) { mount.style.top = mount.style.bottom = ''; return; }
 const copy = section.querySelector('.experience-copy'), bar = section.querySelector('.experience-bottom');
 const active = panels[Math.max(0, chapter)];
 mount.style.top = `${copy.offsetTop + active.offsetHeight + 12}px`;
 mount.style.bottom = `${stage.clientHeight - bar.offsetTop + 8}px`;
}
function size() {
 layoutStage();
 if (!renderer) return;
 const w = mount.clientWidth, h = mount.clientHeight;
 if (!w || !h) return;
 // Take 9: framing (target and distance) is fitted to the visible products in frameCamera().
 camera.aspect = w / h; camera.updateProjectionMatrix();
 renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
 renderer.setSize(w, h, false);
 // Resizing clears the canvas; drawing straight away avoids an empty frame while the stage glides
 // to the next chapter's height (the Pad seemed to vanish and come back).
 if (drawNow) drawNow(); else { needsFrame = true; wake(); }
}
mount.addEventListener('pointermove', e => {
 if (e.pointerType === 'touch' || reduced || paused) return;
 const rect = mount.getBoundingClientRect();
 pointerX = ((e.clientX - rect.left) / rect.width - .5) * .10;
 pointerY = ((e.clientY - rect.top) / rect.height - .5) * .05; wake();
});
mount.addEventListener('pointerleave', () => { pointerX = pointerY = 0; wake(); });
toggle.addEventListener('click', () => {
 paused = !paused;
 toggle.setAttribute('aria-pressed', String(paused));
 toggle.innerHTML = paused ? 'Resume motion <span aria-hidden="true">▷</span>' : 'Pause motion <span aria-hidden="true">Ⅱ</span>';
 hint.textContent = paused ? 'Motion paused · choose a product below' : 'Scroll to explore each product ↓';
 // Freeze the exact rendered frame, including the orb, labels and tilt.
 if (!paused) { last = 0; needsFrame = true; wake(); }
});
preference.addEventListener('change', e => {
 reduced = e.matches; toggle.hidden = reduced || !animationReady;
 if (reduced && !staticMode) { progress = Math.round(target * 5) / 5; tiltX = tiltY = 0; syncStory(); }
 last = 0; needsFrame = true; wake();
});
compact.addEventListener('change', () => { scrollPosition(); needsFrame = true; wake(); });
addEventListener('scroll', scrollPosition, {passive: true});
addEventListener('resize', () => { size(); scrollPosition(); }, {passive: true});
stacked.addEventListener('change', size);
document.addEventListener('visibilitychange', () => {
 if (document.hidden) { cancelAnimationFrame(frame); frame = 0; last = 0; }
 else { needsFrame = true; wake(); }
});
addEventListener('pagehide', () => { cancelAnimationFrame(frame); frame = 0; last = 0; });
addEventListener('pageshow', () => { scrollPosition(); wake(); });
scrollPosition(); progress = reduced ? Math.round(target * 5) / 5 : target; syncStory();
try {
 const THREE = await import('./vendor/three.module.js');
 await document.fonts.ready;
 scene=new THREE.Scene();
 renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
 // Take 9 look: neutral PBR tone mapping (AgX looked pale on the website), soft shadows, and Blender's four area lights as an environment.
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=.96;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 mount.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
 // Same view direction as take 7; ~25° vertical field of view matches Blender's 50 mm lens at 16:10.
 cameraTarget=new THREE.Vector3(0,1.35,0);cameraDirection=new THREE.Vector3(2.6,1.15,8).normalize();
 camera=new THREE.PerspectiveCamera(25,1,.1,100);
 // Blender lights (area, W, size; Blender z-up converted to y-up) become glowing panels around an
 // empty grey room, prefiltered once into an environment map for reflections and soft fill light.
 const envScene=new THREE.Scene();envScene.background=LOOK!=='dark'?new THREE.Color(.9,.9,.92):new THREE.Color(LOOK==='dark'?.05:.42,LOOK==='dark'?.05:.42,LOOK==='dark'?.055:.44); // take 15: a darker room gives silver crisp highlights
 // Blender's lit paper backdrop under and behind the products, so glossy parts reflect light paper, not a dark void.
 const paper=new THREE.Mesh(new THREE.SphereGeometry(8,32,16,0,Math.PI*2,Math.PI*.55,Math.PI*.45),new THREE.MeshBasicMaterial({color:new THREE.Color(.815,.807,.784).multiplyScalar(LOOK!=='dark'?.75:.18),side:THREE.BackSide}));envScene.add(paper);
 if(LOOK!=='flat'){
  const soft=LOOK==='dark'?1:.22;   // Nils, 27 Nov: too glossy; on the light stage only a faint edge light, like the Blender render
  // Apple-style softboxes: two tall strips left and right, a wide one overhead, a soft card in front. Their sharp edges
  // run as clean highlights along the aluminium edges and the remote's curve.
  for(const [x,y,z,w,h,b] of [[-5.5,2.4,1.5,1.2,6,7],[5.5,2.2,-.5,1.2,6,5.5],[0,6,1,7,1.8,5],[1.5,2,7,6,3,LOOK==='dark'?1.4:2.4],[-2,1.2,-6,4,3,2]]){
   const sb=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(b*soft,b*soft,b*soft),side:THREE.DoubleSide}));sb.position.set(x,y,z);sb.lookAt(0,1,0);envScene.add(sb);
  }
 }
 if(LOOK!=='dark')for(const [x,y,z,watts,area,tint] of [[-3.2,3.6,3.4,520,3,0xffffff],[4,1.6,2.6,150,2.5,0xf3f5ff],[1.5,3,-3.5,420,3,0xffffff],[0,5,.5,160,4,0xffffff]]){
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(area,area),new THREE.MeshBasicMaterial({color:new THREE.Color(tint).multiplyScalar(watts/area/area/6),side:THREE.DoubleSide}));
  panel.position.set(x,y,z);panel.lookAt(0,0,0);envScene.add(panel);
 }
 if(LOOK!=='dark'){const front=new THREE.Mesh(new THREE.PlaneGeometry(9,5),new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,1.5,1.5),side:THREE.DoubleSide}));front.position.set(1.5,2.2,7.5);front.lookAt(0,1,0);envScene.add(front);}
 const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(envScene,.04).texture;pmrem.dispose();
 scene.environmentIntensity=LOOK==='dark'?1:.84;
 renderer.toneMappingExposure=LOOK==='dark'?1.05:.97;
 // One shadow-casting light along Blender's key light.
 const key=new THREE.DirectionalLight(0xffffff,LOOK==='dark'?1.5:1.7);key.position.set(-3.2,6,3.4);key.castShadow=true;
 key.shadow.mapSize.set(2048,2048);key.shadow.radius=8;key.shadow.blurSamples=16;key.shadow.bias=-.0005;key.shadow.normalBias=.02;
 Object.assign(key.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:30});scene.add(key);
 rig=new THREE.Group();scene.add(rig);
 // Take 12: redesigned Blender models of 2026-11-13 (assets/v3_liva-family_blender_t4.glb, exported with
 // ~/code/man-5230-website-3d/export_glb.py) replace the procedural geometry of take 7.
 // Shaders Blender computes procedurally are rebuilt here: Liva's colour light rings, the
 // fabric weave and the Pad screen, which runs the brand book's voice orb animation.
 const {GLTFLoader} = await import('./vendor/GLTFLoader.js');
 const gltf = await (async () => { const b64 = (await import('./assets/v3_liva-family_blender_t4.glb.js')).default; const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer; return new GLTFLoader().parseAsync(bin, ''); })();
 /* Nils, 28 Nov: the new logo has no i-dot: drop the smallest separate piece of each engraved logo (the dot), keep the wordmark */
 gltf.scene.traverse(o => { if (!o.isMesh || !/logo/i.test(o.name + ' ' + (o.parent ? o.parent.name : '')) || !o.geometry.index) return;
  const g = o.geometry, p = g.attributes.position, ix = g.index.array, n = p.count, par = new Int32Array(n).map((_, i) => i), first = new Map();
  const find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
  for (let i = 0; i < n; i++) { const k = Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4); if (first.has(k)) join(i, first.get(k)); else first.set(k, i); }
  for (let t = 0; t < ix.length; t += 3) { join(ix[t], ix[t + 1]); join(ix[t], ix[t + 2]); }
  const box = new Map(); for (let i = 0; i < n; i++) { const r = find(i); const b = box.get(r) || [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; const v = [p.getX(i), p.getY(i), p.getZ(i)]; for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], v[a]); b[a + 3] = Math.max(b[a + 3], v[a]); } box.set(r, b); }
  if (box.size < 2) return; let dot = null, best = 1e9; for (const [r, b] of box) { const d = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]); if (d < best) { best = d; dot = r; } }
  const keep = []; for (let t = 0; t < ix.length; t += 3) if (find(ix[t]) !== dot) keep.push(ix[t], ix[t + 1], ix[t + 2]);
  g.setIndex(keep); });
 const lightColors = ['#FF7EB9', '#FFC94D', '#5FD3A8', '#5AA8F5', '#A982F0'].map(c => new THREE.Color(c));
 const ringMat = new THREE.ShaderMaterial({
  uniforms: {uTime: {value: 0}, uColors: {value: lightColors}},
  vertexShader: `varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `precision mediump float;varying vec3 vPos;uniform float uTime;uniform vec3 uColors[5];
  void main(){float a=fract(atan(vPos.z,vPos.x)/6.28318+.5+uTime*.05)*5.;int i=int(floor(a));float f=fract(a);
  vec3 c0=uColors[0],c1=uColors[1];for(int k=0;k<5;k++){if(k==i){c0=uColors[k];c1=uColors[k==4?0:k+1];}}
  gl_FragColor=vec4(mix(mix(c0,c1,smoothstep(0.,1.,f)),vec3(1.),${LOOK==='flat'?'.45':'.74'}),1.);}`   // take 15: calmer, mostly white rings (Nils: looked like a toy)
 });
 // Fabric weave, as in take 7, used as a bump on Blender's fabric colour.
 const weave = document.createElement('canvas'); weave.width = weave.height = 128; const wc = weave.getContext('2d');
 wc.fillStyle = '#bcbcb6'; wc.fillRect(0, 0, 128, 128);
 for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) { wc.fillStyle = ((x + y) / 8) % 2 ? '#b6b6b0' : '#c1c1bb'; wc.fillRect(x, y, 3, 7); wc.fillStyle = '#b9b9b3'; wc.fillRect(x + 4, y + 1, 3, 3); }
 // Take 12: 3D-knit cells like the Blender fabric (jittered pits) instead of the woven checker.
 wc.fillStyle = '#d2d2d2'; wc.fillRect(0, 0, 128, 128);
 { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
   for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) { const g = wc.createRadialGradient(x + 4 + rnd() * 3 - 1.5, y + 4 + rnd() * 3 - 1.5, 0, x + 4, y + 4, 3.4 + rnd());
    g.addColorStop(0, '#f2f2f2'); g.addColorStop(1, 'rgba(120,120,120,0)'); wc.fillStyle = '#b2b2b2'; wc.fillRect(x, y, 8, 8); wc.fillStyle = g; wc.fillRect(x, y, 8, 8); } }
  const weaveTex = new THREE.CanvasTexture(weave); weaveTex.wrapS = weaveTex.wrapT = THREE.RepeatWrapping; weaveTex.repeat.set(14, 14);
 // Pad screen: home layout of ~/code/man-5230-blender/screen_ui.html with the live voice orb.
 const screenCanvas = document.createElement('canvas'); screenCanvas.width = 1200; screenCanvas.height = 834;
 const sc = screenCanvas.getContext('2d');
 const screenTex = new THREE.CanvasTexture(screenCanvas); screenTex.colorSpace = THREE.SRGBColorSpace;
 const orbColors = ['255,126,185', '255,201,77', '95,211,168', '90,168,245', '169,130,240'];
 const voice = {st: 'idle', e: 0, et: 0, en: 0, ph: [0, 1.3, 2.6, 3.9, 5.2], sp: [.9, 1.15, .8, 1.05, 1.25], k: {L: 0, T: 0, K: 0}};
 // Liva cycles through her states so the orb shows how it follows her voice.
 const voiceScript = [['idle', 3], ['listen', 2.5], ['think', 1.5], ['speak', 4]];
 function voiceOrb(x, cx, cy, R, t, dt) {
  const k = voice.k, s = voice.st, tg = {L: s === 'listen' ? 1 : 0, T: s === 'speak' ? 1 : 0, K: s === 'think' ? 1 : 0};
  for (const q in k) k[q] += (tg[q] - k[q]) * .06;
  if (t > voice.en) { voice.et = s === 'speak' ? .2 + Math.random() * .8 : s === 'listen' ? .15 + Math.random() * .35 : 0; voice.en = t + (s === 'speak' ? .12 + Math.random() * .22 : .4 + Math.random() * .6); }
  voice.e += (voice.et - voice.e) * (s === 'speak' ? .22 : .08); const e = voice.e;
  const speed = .25 + .9 * k.T * (.5 + e) + .6 * k.K + .3 * k.L; for (let i = 0; i < 5; i++) voice.ph[i] += dt * speed * voice.sp[i];
  const r = R * (1 + .025 * Math.sin(t * 1.1) + .05 * k.L + .11 * k.T * e - .02 * k.K);
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip(); x.fillStyle = '#EFE9F8'; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  [[-.5, -.45], [.55, -.4], [.6, .5], [-.1, .7], [-.65, .25]].forEach(([dx, dy], i) => {
   const a = voice.ph[i], amp = .14 + .28 * k.T * (.4 + e) + .2 * k.K;
   const ox = dx * (1 - .3 * k.K) + amp * Math.cos(a), oy = dy * (1 - .3 * k.K) + amp * Math.sin(a * 1.2), pulse = 1 + .35 * k.T * e * Math.sin(t * 9 + i * 1.7) ** 2;
   const g = x.createRadialGradient(cx + ox * r, cy + oy * r, 0, cx + ox * r, cy + oy * r, r * .95 * pulse);
   g.addColorStop(0, `rgba(${orbColors[i]},1)`); g.addColorStop(1, `rgba(${orbColors[i]},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  });
  const glow = x.createRadialGradient(cx, cy, 0, cx, cy, r * .7); glow.addColorStop(0, `rgba(255,255,255,${.3 + .15 * k.L + .25 * k.T * e})`); glow.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = glow; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  if (LOOK !== 'flat') { x.fillStyle = 'rgba(244,243,246,.32)'; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); }   // take 15: pastel like the Blender render
  x.restore();
 }
 let screenClock = 0, screenStep = 0, screenStepEnd = voiceScript[0][1];
 const drawScreen = function(t, dt) {
  if (t > screenStepEnd) { screenStep = (screenStep + 1) % voiceScript.length; voice.st = voiceScript[screenStep][0]; screenStepEnd = t + voiceScript[screenStep][1]; }
  const W = screenCanvas.width, H = screenCanvas.height;
  sc.fillStyle = '#f4f3f1'; sc.fillRect(0, 0, W, H);
  sc.fillStyle = '#77797e'; sc.font = '500 30px -apple-system, "Segoe UI", Arial'; sc.fillText('Monday, 2 November', 64, 118);
  sc.fillStyle = '#25272c'; sc.font = '300 178px -apple-system, "Segoe UI", Arial'; sc.fillText('10:24', 52, 288);
  sc.fillStyle = '#ffffff'; sc.beginPath(); sc.roundRect(62, 342, 470, 152, 24); sc.fill();
  sc.fillStyle = '#898b8d'; sc.font = '600 21px -apple-system, Arial'; sc.fillText('NEXT', 90, 384);
  sc.fillStyle = '#303137'; sc.font = '600 31px -apple-system, Arial'; sc.fillText('Dr. Weber at 11:00', 90, 432);
  sc.fillStyle = '#77797e'; sc.font = '24px -apple-system, Arial'; sc.fillText('Tom drives you, leaves 10:40', 90, 470);
  sc.fillStyle = '#8b8b8c'; sc.font = '600 22px -apple-system, Arial'; sc.fillText('LIVA', 64, 712);
  sc.fillStyle = '#303137'; sc.font = '500 34px -apple-system, Arial';
  sc.fillText(voice.st === 'listen' ? 'Listening…' : voice.st === 'think' ? 'One moment…' : 'Anna brings the groceries at 5 pm.', 64, 764);
  voiceOrb(sc, W * .74, H * .47, H * .25, t, dt);
  sc.save(); sc.beginPath(); sc.rect(0, 0, W, H); sc.roundRect(0, 0, W, H, 46); sc.fillStyle = '#000'; sc.fill('evenodd'); sc.restore();
  screenTex.needsUpdate = true;
 };
 drawScreen(0, 1 / 60);
 // Planar UVs for a mesh facing +Z (the exported meshes carry no UV maps).
 function planarUV(geometry) {
  geometry.computeBoundingBox(); const b = geometry.boundingBox, pos = geometry.attributes.position, uv = [];
  for (let i = 0; i < pos.count; i++) uv.push((pos.getX(i) - b.min.x) / (b.max.x - b.min.x), (pos.getY(i) - b.min.y) / (b.max.y - b.min.y));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
 }
 gltf.scene.updateMatrixWorld(true);
 gltf.scene.traverse(obj => {
  if (!obj.isMesh) return;
  const name = obj.material?.name || '';
  obj.castShadow = obj.receiveShadow = true;
  // Take 9: Apple-like matte silver and neutral materials in the brand book's material colours,
  // instead of the slightly blue, darker values exported from Blender's procedural shaders.
  const finish = {
   'aluminium matte': ['#BDC1C7', .82, .46], 'aluminium matte remote': ['#D3D6DB', .62, .42],
   'aluminium polished chamfer': ['#E6E8EB', 1, .16], 'engraved aluminium': ['#7F838B', .9, .3],
   'acoustic fabric': ['#C9C9CA', 0, .95], 'soft-touch silicone': ['#DDDCD8', 0, .8]
  }[name];
  if (finish && LOOK !== 'flat') {
   // take 15: satin aluminium with a faint clear coat, fabric with a soft sheen, like Apple's product renders.
   const premium = {
    'aluminium matte': ['#CBCDD0', .85, .5, 0], 'aluminium matte remote': ['#D9DADC', .72, .46, 0],   // Nils, 27 Nov: matte, like bead-blasted aluminium in the Blender render
    'aluminium polished chamfer': ['#E6E8EB', 1, .18, 0], 'engraved aluminium': ['#8A8E96', .9, .32, 0],
    'acoustic fabric': ['#CDCDCE', 0, .92, 0], 'soft-touch silicone': ['#E2E1DD', 0, .62, .15]   // take 15: the light bumper stays (Nils: the graphite one tried on 27 Nov looked worse)
   }[name];
   const old = obj.material;
   obj.material = new THREE.MeshPhysicalMaterial({color: premium[0], metalness: premium[1], roughness: premium[2], clearcoat: premium[3], clearcoatRoughness: .22,
    map: old.map || null, normalMap: old.normalMap || null, envMapIntensity: premium[1] ? 1.1 : 1});
   if (name === 'acoustic fabric') { obj.material.sheen = 1; obj.material.sheenRoughness = .55; obj.material.sheenColor.set('#ffffff'); }
   if (name === 'soft-touch silicone') { obj.material.sheen = .4; obj.material.sheenRoughness = .7; obj.material.sheenColor.set('#ffffff'); }
  } else if (finish) {
   obj.material = obj.material.clone();
   obj.material.color.set(finish[0]); obj.material.metalness = finish[1]; obj.material.roughness = finish[2];
   // Bright, even reflections make matte aluminium read as silver rather than grey.
   if (finish[1] > 0) obj.material.envMapIntensity = 1.15;
  }
  if (name === 'sos red' && LOOK !== 'flat') { obj.material = obj.material.clone(); obj.material.color.set('#8E2019'); obj.material.roughness = .42; }   // take 15: a deeper, less toy-like red
  if (/light$/.test(name) && name !== 'indicator') {
   // Light rings face up (speaker) or forward (talk keys); align the ring plane with XZ for the shader.
   obj.geometry = obj.geometry.clone(); obj.geometry.computeBoundingBox();
   const size = new THREE.Vector3(), centre = new THREE.Vector3(); obj.geometry.boundingBox.getSize(size); obj.geometry.boundingBox.getCenter(centre);
   obj.geometry.translate(-centre.x, -centre.y, -centre.z);
   obj.position.add(centre.multiply(obj.scale).applyQuaternion(obj.quaternion));
   if (size.z < size.y) { obj.geometry.rotateX(Math.PI / 2); obj.rotateX(-Math.PI / 2); }
   obj.material = ringMat; obj.castShadow = false;
   // Soft glow around the ring instead of a bloom pass: an additive band in the ring's plane.
   // Strength goes into alpha, so the glow never paints the transparent canvas black.
   const r = size.x / 2, halo = new THREE.Mesh(new THREE.RingGeometry(r * .55, r * 1.7, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: {uTime: ringMat.uniforms.uTime, uColors: ringMat.uniforms.uColors, uR: {value: r}},
    vertexShader: ringMat.vertexShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `precision mediump float;varying vec3 vPos;uniform float uTime,uR;uniform vec3 uColors[5];
    void main(){float a=fract(atan(vPos.z,vPos.x)/6.28318+.5+uTime*.05)*5.;int i=int(floor(a));vec3 c0=uColors[0],c1=uColors[1];
    for(int k=0;k<5;k++){if(k==i){c0=uColors[k];c1=uColors[k==4?0:k+1];}}float d=(length(vPos.xz)-uR)/(uR*.28);
    gl_FragColor=vec4(mix(c0,c1,fract(a)),exp(-d*d)*${LOOK==='flat'?'.05':'.02'});}`
   }));
   halo.castShadow = halo.receiveShadow = false; obj.add(halo);
  } else if (name === 'display') {
   // Lit screen with Blender's emission strength. Kept matte: a glossy screen picked up a dark band
   // from the environment when the Pad tilts, which Blender's render does not show.
   obj.geometry = obj.geometry.clone(); planarUV(obj.geometry);
   obj.material = new THREE.MeshStandardMaterial({color: 0x000000, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 1.12, roughness: 1});
   // Blender keeps the screen 0.3 mm in front of the bezel glass, too close for the browser's depth
   // buffer at this distance; 2 mm keeps it reliably in front without a visible step.
   obj.position.z += .002; obj.castShadow = obj.receiveShadow = false; // A lit screen takes no shadow.
  } else if (/^camera_(island|ring|lens)/.test(obj.name)) {
   // 26 Nov (Nils): the camera pill sat behind the screen, which is pushed 2 mm forward above; it goes 2.5 mm forward too.
   obj.position.z += .0025; obj.castShadow = false;
  } else if (obj.name.startsWith('pad_front_glass')) {
   obj.castShadow = false; // The black bezel glass around the screen.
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
 // Wrap each product so its pivot is its own centre; take 7's poses then move whole products.
 // GLTFLoader turns spaces in Blender names into underscores.
 const blenderScale = 4.7 / new THREE.Box3().setFromObject(gltf.scene.getObjectByName('dock')).getSize(new THREE.Vector3()).x;
 function product(name) {
  const node = gltf.scene.getObjectByName(name), wrap = new THREE.Group(), inner = new THREE.Group();
  const centre = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3());
  homes[{dock: 'dock', liva_pad: 'tablet', remote_pivot: 'remote', room_speaker: 'speaker', liva_band: 'band'}[name]] = centre.clone();
  inner.scale.setScalar(blenderScale); inner.position.copy(centre).multiplyScalar(-blenderScale);
  inner.add(node); wrap.add(inner); rig.add(wrap); return wrap;
 }
 const homes = {};
 dock = product('dock'); tablet = product('liva_pad'); remote = product('remote_pivot'); speaker = product('room_speaker'); band = product('liva_band');
 // Each product's place relative to the dock, in website units.
 for (const [name, centre] of Object.entries(homes)) blenderHome[name] = centre.clone().sub(homes.dock).multiplyScalar(blenderScale);
 // Soft contact shadow without a shadow-map pass.
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=256;shadowCanvas.height=256;const ctx=shadowCanvas.getContext('2d');const gradient=ctx.createRadialGradient(128,128,5,128,128,120);gradient.addColorStop(0,'rgba(35,35,40,.24)');gradient.addColorStop(.5,'rgba(35,35,40,.12)');gradient.addColorStop(1,'rgba(35,35,40,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);shadow=new THREE.Mesh(new THREE.PlaneGeometry(8,3.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.025;scene.add(shadow);
 // Real soft shadows from the key light fall on an invisible floor, like Blender's backdrop.
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,24),new THREE.ShadowMaterial({opacity:LOOK==='dark'?.45:.18}));floor.rotation.x=-Math.PI/2;floor.position.y=-.02;floor.receiveShadow=true;scene.add(floor);
 // The shadows fade out towards the sides of the stage, so a product sliding out to the left takes its shadow away softly.
 floor.material.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('void main() {','varying vec3 vFloorPos;\nvoid main() {').replace('#include <begin_vertex>','#include <begin_vertex>\nvFloorPos=(modelMatrix*vec4(transformed,1.)).xyz;');sh.fragmentShader=sh.fragmentShader.replace('void main() {','varying vec3 vFloorPos;\nvoid main() {').replace('#include <tonemapping_fragment>','gl_FragColor.a*=1.-smoothstep(3.,5.5,abs(vFloorPos.x));\n#include <tonemapping_fragment>');};

 // Each focus pose keeps the chosen product large and unobstructed. Hidden parts
 // move apart while scaling down; no overlapping transparent material passes.
 const part = (x, y, z, scale = 1, rx = 0, ry = 0, rz = 0) => ({x,y,z,scale,rx,ry,rz});
 const poses = [
  {yaw: -.22, dock: part(0,0,0), tablet: part(-.38,1.69,-.1,1,-.12), remote: part(1.81,1.37,.1,1,-.1), speaker: part(-3.1,.6,0,0), band: part(3.1,.7,0,0)},
  {yaw: -.16, dock: part(-.5,-1.4,-.5,0), tablet: part(0,1.4,0,1.14,-.08,-.10), remote: part(3.8,1.3,0,0), speaker: part(-3.1,.6,0,0), band: part(3.1,.7,0,0)},
  {yaw: -.05, dock: part(-.5,-1.4,-.5,0), tablet: part(-3.8,1.6,0,0), remote: part(0,1.35,0,1.70,-.06,-.12,-.06), speaker: part(3.2,.9,0,0), band: part(3.1,.7,0,0)},
  {yaw: -.22, dock: part(-.5,-1.4,-.5,0), tablet: part(-3.8,1.6,0,0), remote: part(-3.4,1.3,0,0), speaker: part(0,1.25,0,2.35,0,.08), band: part(3.1,.7,0,0)},
  {yaw: -.05, dock: part(-.5,-1.4,-.5,0), tablet: part(-3.8,1.6,0,0), remote: part(-3.4,1.3,0,0), speaker: part(-3.2,.9,0,0), band: part(0,1.35,0,1.48,.12,-.25,-.12)},
  {yaw: -.20, dock: part(0,.24,0,.70), tablet: part(-.266,1.59,-.07,.70,-.12), remote: part(1.44,1.35,.07,.70,-.1,-.10,-.06), speaker: part(-2.28,.74,.05,.85), band: part(2.35,1.20,.15,.78,.16,-.25,-.12)}
 ];
 // Home and family views use the arrangement from Nils' Blender file, so the Pad sits in its
 // slot and the remote in its pocket; the other views keep take 7's single-product poses.
 for (const [name, object] of Object.entries(blenderHome)) {
  const h = blenderHome[name];
  // Slightly smaller and higher than 1:1: under the perspective camera the dock's front edge
  // comes closer and would be cut off by the bottom of the frame on wide windows.
  poses[0][name] = part(h.x * .86, h.y * .86 + .5, h.z * .86, name === 'speaker' || name === 'band' ? 0 : .86);
  poses[5][name] = part(h.x * .7, h.y * .7 + .24, h.z * .7, .7);
 }
 // Family view: speaker and band sit symmetrically either side of the dock, so the group is centred
 // on Liva Home (in the Blender scene the speaker stands much further out than the band).
 poses[5].band.x = -poses[5].speaker.x;
 // Since take 12 the band stands upright on its closed strap in the Blender scene; turn it a little towards the viewer.
 poses[4].band = part(0, 1.3, 0, 1.15, .08, -.35, 0);
 // The Blender speaker is larger than take 7's; 2.35 filled the whole frame.
 poses[3].speaker = part(0, 1.15, 0, 1.45, 0, .08);
 // take 15 film (Nils, 27 Nov): Home -> Pad keeps the Pad and the remote where they stood; only the dock sinks away.
 poses[1].tablet = {...poses[0].tablet, y: poses[0].tablet.y + .35, scale: poses[0].tablet.scale}; poses[1].remote = {...poses[0].remote};
 const parts = {dock, tablet, remote, speaker, band};
 // Take 9: the camera fits whatever products are visible, centred in the free stage with the same
 // margin in every chapter, instead of looking at one fixed point. It glides towards the new framing
 // so turns and fades do not make it jump.
 const fitBox = new THREE.Box3(), fitSize = new THREE.Vector3(), fitCentre = new THREE.Vector3();
 const fitCorner = new THREE.Vector3(), fitShift = new THREE.Vector3(), partBox = new THREE.Box3();
 let fitView = 0;
   // take 15: ?fit=0.9 to try other sizes
 const slideShift = new THREE.Vector3(), fitOffset = new THREE.Vector3(); let fitOffsetInit = false, fitDepth = 0;
 const unslide = object => { const o = object.userData.offset; if (o && (o.x || o.y || o.z)) partBox.translate(slideShift.copy(o).negate().applyQuaternion(rig.quaternion)); };
 function frameCamera() {
  fitBox.makeEmpty();
  // Frame only what is arriving or staying, so the camera does not chase products sliding out.
  // Take 14: each product counts where it rests, not where the carousel has slid it, so the camera holds the stage
  // while one product glides out and the next glides in (it used to follow the leaving one, then swing over).
  for (const object of [dock, tablet, remote, speaker, band]) if (object.visible && object.userData.present > .5) { partBox.setFromObject(object); unslide(object); fitBox.union(partBox); }
  if (fitBox.isEmpty()) return;
  fitBox.getSize(fitSize); fitBox.getCenter(fitCentre);
  // Depth counts too: parts in front (the band in the family view) project lower under the tilted camera.
  // take 15 (Nils, 27 Nov: the products were too small to make an impression): a tighter fit, less air around them.
  const view = Math.max(fitSize.y * 1.08 + fitSize.z * .26, Math.max(fitSize.x, fitSize.z) * 1.04 / camera.aspect, 1) * FIT;
  // take 14: a calmer glide (time constant 0.4 s instead of 0.17 s); the quick one read as a jump when the next product took over the framing (Nils)
  const k = !fitView || reduced || paused ? 1 : 1 - Math.exp(-renderDt * 2.5);
  fitView = mix(fitView || view, view, k); cameraTarget.lerp(fitCentre, k);
  fitDepth = !fitDepth || k === 1 ? fitSize.z : mix(fitDepth, fitSize.z, k);   // take 14: the depth glides too (the speaker is deep, the remote flat)
  const distance = fitView / 2 / Math.tan(camera.fov * Math.PI / 360) + fitDepth / 2;
  camera.position.copy(cameraTarget).addScaledVector(cameraDirection, distance);
  camera.near = distance / 10; camera.far = distance * 4; camera.lookAt(cameraTarget); camera.updateProjectionMatrix();
  // Centre what is seen, not the box in space: under the perspective, parts near the camera look larger,
  // so the box's centre sits off the visible centre. Shift the view by the projected offset.
  camera.updateMatrixWorld();
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  // Each product's own box, so the empty corners of one box around the whole group do not count.
  for (const object of [dock, tablet, remote, speaker, band]) {
   if (!object.visible || object.userData.present <= .5) continue;
   partBox.setFromObject(object); unslide(object);
   for (let i = 0; i < 8; i++) {
    fitCorner.set(i & 1 ? partBox.max.x : partBox.min.x, i & 2 ? partBox.max.y : partBox.min.y, i & 4 ? partBox.max.z : partBox.min.z).project(camera);
    minX = Math.min(minX, fitCorner.x); maxX = Math.max(maxX, fitCorner.x); minY = Math.min(minY, fitCorner.y); maxY = Math.max(maxY, fitCorner.y);
   }
  }
  if (minX === Infinity) return;
  const halfH = fitView / 2, halfW = halfH * camera.aspect;
  fitShift.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar((minX + maxX) / 2 * halfW);
  fitCorner.setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar((minY + maxY) / 2 * halfH);
  fitShift.add(fitCorner);
  // Take 14: this centring shift glides like the framing above; set at once, it jumped by a few centimetres the moment
  // the next product took over the framing (the remote jumped up as it slid out, Nils).
  fitOffset.lerp(fitShift, fitOffsetInit ? k : 1); fitOffsetInit = true;
  camera.position.add(fitOffset); camera.updateMatrixWorld();
 }
 drawNow = () => renderPose();
 function renderPose() {
  const {from, to, blend} = segment(progress), a = poses[from], b = poses[to];
  rig.rotation.set(tiltY, mix(a.yaw, b.yaw, blend) + tiltX, 0);
  rig.position.y = 0; rig.scale.setScalar(1);
  // take 15 film (Nils, 27 Nov): one continuous move instead of a carousel. Products in both poses glide to their next
  // place (the camera follows them, so they grow); a product that leaves accelerates out of the frame in its own
  // direction (the dock and speaker sink down, the Pad to the left, the remote to the right); a new one rises from below.
  // Nils, 27 Nov: everything vertical. The dock sinks away below (his first wish), all others leave upwards; new ones rise from below.
  const EXIT = {dock: [0, -6.5, 0], tablet: [0, 6.5, 0], remote: [0, 6.5, 0], speaker: [0, 6.5, 0], band: [0, 6.5, 0]};
  for (const [name, object] of Object.entries(parts)) {
   const start = a[name], end = b[name], inStart = start.scale > .001, inEnd = end.scale > .001;
   const off = object.userData.offset || (object.userData.offset = new THREE.Vector3());
   let pose = null;
   if (inStart && inEnd) { off.set(0, 0, 0); object.userData.present = 1; }
   else if (inStart) { const e = blend * blend; off.set(EXIT[name][0] * e, EXIT[name][1] * e, EXIT[name][2] * e); object.userData.present = 1 - blend; pose = start; }
   else if (inEnd) { const e = (1 - blend) * (1 - blend); off.set(0, -6.5 * e, 0); object.userData.present = blend; pose = end; }
   object.visible = (inStart || inEnd) && off.length() < 6.4;
   if (pose) {
    object.position.set(pose.x + off.x, pose.y + off.y, pose.z + off.z);
    object.rotation.set(pose.rx, pose.ry, pose.rz);
    object.scale.setScalar(Math.max(.0001, pose.scale));
   } else {
    object.position.set(mix(start.x, end.x, blend), mix(start.y, end.y, blend), mix(start.z, end.z, blend));
    object.rotation.set(mix(start.rx, end.rx, blend), mix(start.ry, end.ry, blend), mix(start.rz, end.rz, blend));
    object.scale.setScalar(Math.max(.0001, mix(start.scale, end.scale, blend)));
   }
  }
  // Each product turns once while its chapter scrolls past: it enters seen a little from above and
  // leaves turned towards its side. sweep() runs 0 to 1 across the product's own chapter, so the
  // motion is continuous and only ever adds to the pose above.
  const value = clamp(progress) * 5, sweep = k => clamp(value - k + .5);
  for (const [name, k] of [['tablet', 1], ['remote', 2], ['speaker', 3], ['band', 4]]) {
   // Weighted by how much of the current pose is this product's own chapter, so the Pad does not
   // turn inside its dock in the Home and family views.
   const own = (from === k ? 1 - blend : 0) + (to === k ? blend : 0), f = sweep(k), object = parts[name];
   object.rotation.x += own * mix(.38, -.04, f); object.rotation.y += own * mix(-.45, .55, f);
  }
  // Home and the whole family turn as one group, so the Pad stays in its dock.
  // These chapters sit at the ends of the scroll, so their turn uses the half that is visible.
  // Home's turn finishes within its hold (the first .28 of the scroll), so nothing swings during the lift.
  const home = clamp(value / .28), family = clamp((value - 4.45) / .55);
  rig.rotation.x += mix(.1, 0, home) + mix(0, .14, family);
  rig.rotation.y += mix(0, .28, home) + mix(0, -.32, family);
  shadow.position.y = -.05; shadow.material.opacity = chapter === 0 || chapter === 5 ? .8 : .32;
  ringMat.uniforms.uTime.value = clock;
  if (!reduced && !paused) drawScreen(clock, renderDt);
  frameCamera();
  // Nils, 27 Nov ("Fehler im Schatten"): the family view tilts the group, so the fixed floor cut through the Pad (a dark band
  // across the screen) and shadows floated beside the band and speaker. The shadow floor now lies just under the lowest
  // product that is in view.
  if (!fitBox.isEmpty()) { floor.position.y = fitBox.min.y - .004; shadow.position.y = fitBox.min.y - .03; }
  syncStory(); renderer.render(scene, camera); mount.classList.add('ready');
 }
 renderer.domElement.addEventListener('webglcontextlost', e => {
  e.preventDefault(); contextLost = true; cancelAnimationFrame(frame); frame = 0; last = 0;
  staticStory(); hint.textContent = 'Product concept render';
 });
 renderer.domElement.addEventListener('webglcontextrestored', () => {
  contextLost = false; staticMode = false; section.classList.remove('is-static'); chapter = -1; syncStory(); size(); scrollPosition(); needsFrame = true; toggle.hidden = reduced; wake();
 });
 new ResizeObserver(() => { size(); scrollPosition(); }).observe(mount);
 new IntersectionObserver(entries => {
  visible = entries[0].isIntersecting;
  if (!visible) { cancelAnimationFrame(frame); frame = 0; last = 0; }
  else { needsFrame = true; wake(); }
 }).observe(mount);
 animate = function(now) {
  frame = 0;
  if (!visible || document.hidden || contextLost) return;
  const dt = last ? Math.min((now - last) / 1000, .05) : 1 / 60;
  last = now;
  if (!reduced && !paused) {
   clock += dt; renderDt = dt;
   const damping = 1 - Math.exp(-dt * 6.5);   // take 15: the models follow the scroll more softly (Nils: not smooth enough)
   progress = mix(progress, target, damping);
   if (Math.abs(progress - target) < .0001) progress = target;
   tiltX = mix(tiltX, pointerX, damping); tiltY = mix(tiltY, pointerY, damping);
   renderPose(); needsFrame = false; wake();
  } else if (needsFrame) { renderPose(); needsFrame = false; }
 };
 animationReady = true; size(); toggle.hidden = reduced; wake();
 document.fonts?.ready.then(() => { size(); scrollPosition(); });
} catch (error) {
 staticStory();
 hint.textContent = 'Product concept render';
 console.info('Liva 3D unavailable; static product render retained.', error.message);
}
function animate() {} // Replaced only after geometry and pose data are ready.
