// Opening: the grimoire rises and glows, its code spills out as glowing characters, and they settle into a robot hand.
// Plays on every visit; the Skip button or Esc ends it, the hero's Replay link plays it again. window.introDone resolves when the first run ends.
// The artifact viewer's frame may load hidden, zero-sized or behind a loading screen: the clock starts only once the page has loaded
// and the overlay is on screen, and any error just ends it.
function runIntro(box) { return new Promise(done => {
  const reveal = () => { box.classList.add('out'); document.body.classList.remove('intro'); done(); };
  const end = () => { if (!box.isConnected) return; reveal(); setTimeout(() => box.remove(), 900); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { box.remove(); document.body.classList.remove('intro'); return done(); }
  try {
  try { history.scrollRestoration = 'manual'; } catch (e) {} scrollTo(0, 0);
  const cv = box.querySelector('canvas'), cx = cv.getContext('2d'), book = new Image();
  book.src = 'img/hero_robot.png';
  let W, H, dpr, B, hand = [], halo;
  const CODE = `def main(ctx): piece = ctx.perceive("red") lower_straight_down(piece) release() press_with_fingertips(piece)
pair = ctx.perceive("blue","yellow") join_sideways(pair) push_in(pair) grasp(ladle, yaw_only=True) scoop(depth=0.04)
pinch(thumb, index) lift(0.12) rotate_wrist(deg=35) hold_still() place_over(bowl, target) `.replace(/\s+/g, ' ');
  const GLYPHS = '{}()[]<>=+*/_.:;#λ∑∂√≈ABCDEFabcdefghijklmnopqrstuvwxyz0123456789';
  const rnd = (a, b) => a + Math.random() * (b - a), ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

  // the hand: palm, three-segment fingers with joint gaps, a two-segment thumb and a wrist, in a 200 x 250 frame
  function handMask(s) {
    const c = document.createElement('canvas'); c.width = 200 * s; c.height = 250 * s; const g = c.getContext('2d');
    g.scale(s, s); g.fillStyle = '#fff';
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); };
    rr(48, 112, 106, 84, 16); rr(74, 204, 54, 40, 6);
    [[51, 18, 82, -14], [76, 19, 96, -4], [101, 19, 88, 6], [127, 17, 68, 16]].forEach(([x, w, L, a]) => {
      g.save(); g.translate(x + w / 2, 110); g.rotate(a * Math.PI / 180);
      const seg = (L - 16) / 3; for (let i = 0; i < 3; i++) rr(-w / 2, -(i + 1) * seg - i * 8, w, seg, 7);
      g.restore(); });
    g.save(); g.translate(54, 180); g.rotate(-60 * Math.PI / 180);
    for (let i = 0; i < 2; i++) rr(-11, -(i + 1) * 40 - i * 8, 22, 40, 8);
    g.restore();
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#f5b84b'; g.fillRect(0, 0, 220, 250);
    return c;
  }

  function layout() {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth || document.documentElement.clientWidth; H = innerHeight || document.documentElement.clientHeight;
    if (!W || !H) return;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bw = Math.min(W * .9, 620); B = { w: bw, h: bw * 620 / 1100, x: W / 2, y: H * .5 };
    const hh = Math.min(H * .62, W * 1.05), s = hh / 250, step = Math.max(5, hh / 56); let m = handMask(s);
    const ox = W / 2 - 100 * s, oy = H * .44 - 125 * s, pts = [], mc = m; m = mc.getContext('2d').getImageData(0, 0, mc.width, mc.height);
    halo = { c: mc, x: ox, y: oy };
    for (let y = step / 2; y < m.height; y += step) for (let x = step / 2; x < m.width; x += step)
      if (m.data[(Math.floor(y) * m.width + Math.floor(x)) * 4 + 3] > 128) pts.push([ox + x, oy + y]);
    hand = pts.map((p, i) => ({ tx: p[0], ty: p[1], ch: CODE[i % CODE.length] === ' ' ? '·' : CODE[i % CODE.length], fs: step * .95,
      emit: 1.3 + Math.random() * 1.5, conv: 3.1 + Math.random() * .7, x: 0, y: 0, vx: 0, vy: 0, sx: 0, sy: 0, born: false, glyph: '', sw: rnd(-1, 1) }));
  }
  const stars = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(.3, 1.4), p: rnd(0, 6) }));
  layout(); addEventListener('resize', layout);

  const T_END = 6.4; let t0 = null, last = 0;
  function frame(now) { try {
    if (!box.isConnected) return;
    if (!hand.length) { layout(); return requestAnimationFrame(frame); }
    if (t0 === null) { t0 = now; setTimeout(end, 9000); }  // a stalled tab must never leave the page covered
    const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    cx.clearRect(0, 0, W, H);
    stars.forEach(s => { cx.globalAlpha = Math.min(1, t) * (.35 + .35 * Math.sin(now / 700 + s.p)); cx.fillStyle = '#efe6ff';
      cx.beginPath(); cx.arc(s.x * W, s.y * H, s.r, 0, 7); cx.fill(); });
    cx.globalAlpha = 1;
    const glowK = t < .6 ? 0 : t < 1.6 ? (t - .6) : t < 3.6 ? 1 : Math.max(0, 1 - (t - 3.6) / .8);
    // the book rises, glows from the pages, then sinks away
    const bookA = Math.min(1, t / .7) * (t < 3.4 ? 1 : Math.max(0, 1 - (t - 3.4) / .8));
    const bob = Math.sin(now / 600) * 6 + (1 - Math.min(1, t / .9)) * 40 + Math.max(0, t - 3.4) * 50;
    if (bookA > 0 && book.complete) {
      const g = cx.createRadialGradient(B.x - B.w * .16, B.y - B.h * .1 + bob, 0, B.x - B.w * .16, B.y - B.h * .1 + bob, B.w * .6);
      g.addColorStop(0, `rgba(255,214,130,${.55 * glowK})`); g.addColorStop(1, 'rgba(255,170,60,0)');
      cx.fillStyle = g; cx.fillRect(0, 0, W, H);
      cx.globalAlpha = bookA; cx.drawImage(book, B.x - B.w / 2, B.y - B.h / 2 + bob, B.w, B.h);
      cx.globalAlpha = 1;
    }
    // the caption under the book: what a grimoire is
    const capA = Math.min(1, Math.max(0, (t - .5) / .8)) * (t < 3.4 ? 1 : Math.max(0, 1 - (t - 3.4) / .6));
    if (capA > 0) {
      const fs = Math.max(17, Math.min(30, W / 24)), y = B.y + B.h / 2 + fs * 1.4 + Math.max(0, 1 - t) * 10;
      cx.save(); cx.globalAlpha = capA; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.font = `700 ${fs}px Cinzel, serif`; const a = 'Grimoire: ', w1 = cx.measureText(a).width;
      cx.font = `600 ${fs}px Cinzel, serif`; const b = 'A Book of Dex Spells', w2 = cx.measureText(b).width, x0 = W / 2 - (w1 + w2) / 2;
      cx.textAlign = 'left'; cx.shadowColor = 'rgba(245,184,75,.55)'; cx.shadowBlur = 18;
      cx.font = `700 ${fs}px Cinzel, serif`; cx.fillStyle = '#ffd27a'; cx.fillText(a, x0, y);
      cx.font = `600 ${fs}px Cinzel, serif`; cx.fillStyle = '#e9e3f5'; cx.fillText(b, x0 + w1, y);
      cx.restore();
    }
    if (t > 4 && t < 6) { const k = Math.min(1, (t - 4) / .6) * Math.max(0, 1 - Math.max(0, t - 5.3) / .7);
      cx.save(); cx.globalAlpha = .22 * k; cx.filter = 'blur(10px)'; cx.drawImage(halo.c, halo.x, halo.y); cx.restore(); }
    // characters: spill from the pages, swirl, then settle into the hand
    const ex = B.x - B.w * .16, ey = B.y - B.h * .1 + bob;  // the open book in the robot's hand
    cx.globalCompositeOperation = 'lighter'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    const out = t > 5.4 ? (t - 5.4) : 0;
    if (hand[0]) cx.font = `600 ${hand[0].fs}px "JetBrains Mono", monospace`;
    hand.forEach(p => {
      if (t < p.emit) return;
      if (!p.born) { p.born = true; p.x = ex + rnd(-B.w * .12, B.w * .12); p.y = ey + rnd(-10, 10); const a = rnd(-Math.PI * .85, -Math.PI * .15), v = rnd(120, 320);
        p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; }
      let a, x, y;
      if (t < p.conv) { p.vx += (-(p.y - H * .4) * .6 * p.sw) * dt; p.vy += ((p.x - W / 2) * .6 * p.sw - 40) * dt; p.vx *= .985; p.vy *= .985;
        p.x += p.vx * dt; p.y += p.vy * dt; p.sx = p.x; p.sy = p.y; x = p.x; y = p.y; a = Math.min(1, (t - p.emit) * 3);
        if (Math.random() < .25) p.glyph = GLYPHS[Math.random() * GLYPHS.length | 0];
      } else { const k = ease(Math.min(1, (t - p.conv) / 1.1)); x = p.sx + (p.tx - p.sx) * k; y = p.sy + (p.ty - p.sy) * k; a = 1;
        p.glyph = k > .85 ? p.ch : (Math.random() < .3 ? GLYPHS[Math.random() * GLYPHS.length | 0] : p.glyph || p.ch);
        if (out) { const dx = p.tx - W / 2, dy = p.ty - H * .44; x += dx * out * 1.6 + p.sw * 30 * out; y += dy * out * 1.6 - 60 * out * out; a = Math.max(0, 1 - out * 1.2); } }
      const settled = t > p.conv + 1.1 && !out, pulse = settled ? .75 + .25 * Math.sin(now / 260 + p.tx * .05 + p.ty * .03) : 1;
      cx.fillStyle = settled ? `rgba(255,${190 + 40 * pulse | 0},${110 + 60 * pulse | 0},${a * pulse})` : `rgba(255,200,110,${a})`;
      cx.fillText(p.glyph || p.ch, x, y);
    });
    cx.globalCompositeOperation = 'source-over';
    // a soft halo behind the finished hand: its blurred silhouette and a warm glow
    if (t > 4 && t < 6) { const k = Math.min(1, (t - 4) / .6) * Math.max(0, 1 - Math.max(0, t - 5.3) / .7);
      const g = cx.createRadialGradient(W / 2, H * .42, 0, W / 2, H * .42, Math.min(W, H) * .5);
      g.addColorStop(0, `rgba(245,184,75,${.16 * k})`); g.addColorStop(1, 'rgba(245,184,75,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
    if (t > 5.6) reveal();
    if (t > T_END) return end();
    requestAnimationFrame(frame);
  } catch (e) { console.error('intro', e); end(); } }
  // start when the page has loaded (or after 2.5 s), the book image is ready, the tab is visible and the overlay is on screen
  const loaded = new Promise(r => document.readyState === 'complete' ? r() : (addEventListener('load', r), setTimeout(r, 2500)));
  const bookReady = new Promise(r => book.complete ? r() : (book.onload = book.onerror = r));
  const onScreen = new Promise(r => { const ob = new IntersectionObserver(es => { if (es.some(e => e.intersectionRatio > .5)) { ob.disconnect(); r(); } }, { threshold: [0, .5, 1] }); ob.observe(cv); });
  Promise.all([loaded, bookReady, onScreen]).then(() => setTimeout(() => requestAnimationFrame(frame), 250));
  box.querySelector('.intro-skip').onclick = end;
  addEventListener('keydown', e => e.key === 'Escape' && end());
  } catch (e) { console.error('intro', e); box.remove(); document.body.classList.remove('intro'); done(); }
}); }
window.introDone = runIntro(document.getElementById('intro'));
function replayIntro() {
  const box = document.createElement('div'); box.id = 'intro'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<canvas></canvas><button class="intro-skip" type="button">Skip intro</button>'; document.body.prepend(box);
  // rewind the title's own entrance so it plays again once the intro lifts (body.intro holds it paused until then)
  document.body.classList.add('intro');
  const anims = [...document.querySelectorAll('.hero-inner, .hero-inner *')].flatMap(el => el.getAnimations());
  anims.forEach(a => { a.cancel(); a.pause(); });
  runIntro(box).then(() => anims.forEach(a => a.play()));
}

// Coming back plays it again: the viewer may keep the page alive between visits (hidden frame, back-forward cache),
// so a return after at least 2 s away, at the top of the page, counts as a new visit.
{
  let away = null;
  const leave = () => { if (away === null) away = performance.now(); };
  const back = () => { if (away === null) return; const gone = performance.now() - away; away = null;
    if (gone > 2000 && scrollY < innerHeight * .6 && !document.getElementById('intro')) replayIntro(); };
  document.addEventListener('visibilitychange', () => document.hidden ? leave() : back());
  addEventListener('pagehide', leave);
  addEventListener('pageshow', e => { if (e.persisted) { away = away ?? performance.now() - 3000; back(); } });
  // a frame hidden by its parent (display:none) fires no visibilitychange; a fixed full-screen probe notices it
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;inset:0;pointer-events:none;visibility:hidden';
  document.body.appendChild(probe);
  new IntersectionObserver(([e]) => e.isIntersecting ? back() : leave()).observe(probe);
}
