// Take 14 (Claude for Nils, 25 Nov 2026): the two stretch-goal products on "Back Liva" turn in 3D next to their photos.
// Same Blender export, materials, light rings and studio light as the 3D story on the home page (v3_product_claude_t12.js),
// trimmed to two products. Each card gets its own small canvas; drawing stops while the cards are off screen.
const stages = [...document.querySelectorAll('[data-stretch3d]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (stages.length) {
 try {
  const THREE = await import('./vendor/three.module.js');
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

  // Light rings: Liva's five colours running round, as on the home page.
  const lightColors = ['#FF7EB9', '#FFC94D', '#5FD3A8', '#5AA8F5', '#A982F0'].map(c => new THREE.Color(c));
  const ringMat = new THREE.ShaderMaterial({
   uniforms: {uTime: {value: 0}, uColors: {value: lightColors}},
   vertexShader: `varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader: `precision mediump float;varying vec3 vPos;uniform float uTime;uniform vec3 uColors[5];
   void main(){float a=fract(atan(vPos.z,vPos.x)/6.28318+.5+uTime*.05)*5.;int i=int(floor(a));float f=fract(a);
   vec3 c0=uColors[0],c1=uColors[1];for(int k=0;k<5;k++){if(k==i){c0=uColors[k];c1=uColors[k==4?0:k+1];}}
   gl_FragColor=vec4(mix(mix(c0,c1,smoothstep(0.,1.,f)),vec3(1.),.45),1.);}`
  });
  // 3D-knit fabric cells as a bump map (speaker fabric, band strap).
  const weave = document.createElement('canvas'); weave.width = weave.height = 128; const wc = weave.getContext('2d');
  { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) { const g = wc.createRadialGradient(x + 4 + rnd() * 3 - 1.5, y + 4 + rnd() * 3 - 1.5, 0, x + 4, y + 4, 3.4 + rnd());
     g.addColorStop(0, '#f2f2f2'); g.addColorStop(1, 'rgba(120,120,120,0)'); wc.fillStyle = '#b2b2b2'; wc.fillRect(x, y, 8, 8); wc.fillStyle = g; wc.fillRect(x, y, 8, 8); } }
  const weaveTex = new THREE.CanvasTexture(weave); weaveTex.wrapS = weaveTex.wrapT = THREE.RepeatWrapping;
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
   const finish = {
    'aluminium matte': ['#BDC1C7', .82, .46], 'aluminium matte remote': ['#D3D6DB', .62, .42],
    'aluminium polished chamfer': ['#E6E8EB', 1, .16], 'engraved aluminium': ['#7F838B', .9, .3],
    'acoustic fabric': ['#C9C9CA', 0, .95], 'soft-touch silicone': ['#DDDCD8', 0, .8]
   }[name];
   if (finish) {
    obj.material = obj.material.clone();
    obj.material.color.set(finish[0]); obj.material.metalness = finish[1]; obj.material.roughness = finish[2];
    if (finish[1] > 0) obj.material.envMapIntensity = 1.15;
   }
   if (/light$/.test(name) && name !== 'indicator') {
    obj.geometry = obj.geometry.clone(); obj.geometry.computeBoundingBox();
    const size = new THREE.Vector3(), centre = new THREE.Vector3(); obj.geometry.boundingBox.getSize(size); obj.geometry.boundingBox.getCenter(centre);
    obj.geometry.translate(-centre.x, -centre.y, -centre.z);
    obj.position.add(centre.multiply(obj.scale).applyQuaternion(obj.quaternion));
    if (size.z < size.y) { obj.geometry.rotateX(Math.PI / 2); obj.rotateX(-Math.PI / 2); }
    obj.material = ringMat; obj.castShadow = false;
   } else if (name === 'acoustic fabric' || name === 'soft-touch silicone') {
    obj.geometry = obj.geometry.clone(); planarUV(obj.geometry);
    obj.material = obj.material.clone();
    const bs = obj.geometry.boundingBox.getSize(new THREE.Vector3()), tex = weaveTex.clone(); tex.repeat.set(Math.max(1, bs.x * 5.4), Math.max(1, bs.y * 5.4)); tex.needsUpdate = true;
    obj.material.bumpMap = tex; obj.material.bumpScale = name === 'acoustic fabric' ? 3 : .3;
    if (name === 'acoustic fabric') { const col = tex.clone(); col.colorSpace = THREE.SRGBColorSpace; col.needsUpdate = true; obj.material.map = col; obj.material.color.set('#EDEDEE'); }
   }
  });

  const views = [];
  for (const stage of stages) {
   const node = gltf.scene.getObjectByName(stage.dataset.stretch3d);
   if (!node) continue;
   const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true, powerPreference: 'low-power'});
   renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
   renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .96;
   renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
   renderer.domElement.setAttribute('aria-hidden', 'true');
   stage.appendChild(renderer.domElement);
   const scene = new THREE.Scene();
   // Studio: Blender's area lights as glowing panels around a near-white room, prefiltered for reflections.
   const env = new THREE.Scene(); env.background = new THREE.Color(.9, .9, .92);
   for (const [x, y, z, watts, area] of [[-3.2, 3.6, 3.4, 520, 3], [4, 1.6, 2.6, 150, 2.5], [1.5, 3, -3.5, 420, 3], [0, 5, .5, 160, 4]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(area, area), new THREE.MeshBasicMaterial({color: new THREE.Color(1, 1, 1).multiplyScalar(watts / area / area / 6), side: THREE.DoubleSide}));
    panel.position.set(x, y, z); panel.lookAt(0, 0, 0); env.add(panel);
   }
   const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(env, .04).texture; pmrem.dispose();
   scene.environmentIntensity = .82;
   const key = new THREE.DirectionalLight(0xffffff, 1.75); key.position.set(-3.2, 6, 3.4); key.castShadow = true;
   key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 8; key.shadow.blurSamples = 16; key.shadow.bias = -.0005; key.shadow.normalBias = .02;
   Object.assign(key.shadow.camera, {left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 20}); scene.add(key);
   // The product, centred on its own footprint and scaled to the same height in every card.
   const copy = node.clone(true); copy.position.set(0, 0, 0); copy.rotation.set(0, 0, 0); copy.scale.set(1, 1, 1);
   copy.updateMatrixWorld(true);
   const inner = new THREE.Group(); inner.add(copy);
   const box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
   const k = 1.9 / Math.max(size.y, Math.hypot(size.x, size.z));   // its widest turn fits the card
   inner.scale.setScalar(k); inner.position.set(-c.x * k, -box.min.y * k, -c.z * k);
   const turn = new THREE.Group(); turn.add(inner); scene.add(turn);
   const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({opacity: .14})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
   const camera = new THREE.PerspectiveCamera(25, 1, .1, 100);
   const h = size.y * k;
   camera.position.set(0, h * .5 + 1.6, 8.6); camera.lookAt(0, h * .46, 0);
   const view = {stage, renderer, scene, camera, turn, visible: false, phase: Number(stage.dataset.phase || 0)};
   const fit = () => { const r = stage.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); };
   fit(); new ResizeObserver(() => { fit(); draw(view, last); }).observe(stage);
   new IntersectionObserver(es => { view.visible = es[0].isIntersecting; if (view.visible) wake(); }, {rootMargin: '120px'}).observe(stage);
   views.push(view);
  }
  let last = 0, frame = 0;
  function draw(v, t) {
   // A slow, even turn (one turn in 24 s); a still three-quarter view with reduced motion.
   v.turn.rotation.y = reduced ? -.5 : v.phase + t * (Math.PI * 2 / 24);
   ringMat.uniforms.uTime.value = reduced ? 0 : t;
   v.renderer.render(v.scene, v.camera);
  }
  function tick(now) {
   frame = 0; last = now / 1000;
   let any = false;
   for (const v of views) if (v.visible) { draw(v, last); any = true; }
   if (any && !reduced) frame = requestAnimationFrame(tick);
  }
  function wake() { if (!frame) frame = requestAnimationFrame(tick); }
  views.forEach(v => draw(v, 0));
  document.documentElement.classList.add('stretch3d-ready');
 } catch (error) {
  // Without WebGL the photos alone tell the story.
  stages.forEach(s => s.remove());
  console.warn('Stretch-goal 3D unavailable', error);
 }
}
