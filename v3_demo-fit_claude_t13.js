// Take 13 (Claude for Nils, 25 Nov 2026): size "Try Liva" so the whole demo fits one screen.
// Sets --demo-h (side of the square 3D stage) and --phone-zoom (helper phone, 579 px tall at zoom 1).
(() => {
  const sec = document.getElementById('how-it-works');
  if (!sec) return;
  const mq = matchMedia('(min-width:1000px)');
  const PHONE_H = 579, HEADER = 60;
  sec.classList.add('demo-fit');
  // The "Try another wish" button sits in the wish column instead of below the steps.
  const again = sec.querySelector('.try-again'), home = sec.querySelector('.sc-home');
  if (again && home) home.appendChild(again);

  function fit() {
    if (!mq.matches) { sec.style.removeProperty('--demo-h'); sec.style.removeProperty('--phone-zoom'); return; }
    const wrap = sec.querySelector('.wrap'), stage = sec.querySelector('.sc-stage'), tryStage = sec.querySelector('.try-stage');
    const pad = parseFloat(getComputedStyle(sec).paddingTop) + parseFloat(getComputedStyle(sec).paddingBottom);
    // Everything in the section except the 3D stage (1.2 wide per 1 high): heading, captions, steps.
    const other = wrap.getBoundingClientRect().height - tryStage.getBoundingClientRect().height;
    let d = innerHeight - HEADER - pad - other;
    // Width: wish column + 3D stage (1.2 wide per 1 high) + phone (its width is 0.466 of its height) + gaps.
    const inner = wrap.clientWidth - parseFloat(getComputedStyle(wrap).paddingLeft) * 2;
    const gaps = 230 + 32 + 48 + 40;
    d = Math.min(d, (inner - gaps) / (1.2 + 0.466));
    d = Math.max(300, Math.min(620, Math.floor(d)));
    sec.style.setProperty('--demo-h', d + 'px');
    sec.style.setProperty('--phone-zoom', (d / PHONE_H).toFixed(3));
    dispatchEvent(new Event('resize')); // lets the demo re-place its hints over the 3D keys
  }
  let busy = false;
  addEventListener('resize', () => { if (busy) return; busy = true; requestAnimationFrame(() => { fit(); busy = false; }); }, {passive: true});
  if (document.fonts?.ready) document.fonts.ready.then(fit);
  fit();
})();
