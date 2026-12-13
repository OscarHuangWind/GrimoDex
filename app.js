// GrimoDex project page: plain JS, no build step.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LBD = window.LB;
const TASK = Object.fromEntries(LBD.tasks.map(t => [t.id, t]));
const OURS = LBD.policies.find(p => p.id === 'grimocast');
const CH = ['None', 'Equi.', 'Inv.', 'Full'];

/* ---------- nav, reveal, counters, glow ---------- */
addEventListener('scroll', () => $('#nav').classList.toggle('solid', scrollY > 40), { passive: true });
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
$$('.reveal').forEach(el => io.observe(el));
(window.introDone || Promise.resolve()).then(() => setTimeout(() => $$('[data-count]').forEach(el => {
  const to = +el.dataset.count, dec = String(to).includes('.') ? 1 : 0, t0 = performance.now();
  const tick = t => { const k = Math.min(1, (t - t0) / 1600), v = to * (1 - Math.pow(1 - k, 3));
    el.textContent = v.toFixed(dec) + (el.dataset.suffix || ''); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}), 1500));
$$('.glow').forEach(c => c.addEventListener('mousemove', e => {
  const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
}));


/* hero: the clips are 2x2 camera mosaics (960x720); the hero shows the top-left scene camera only */
const heroV = $('.hero-bg');
function cropHero() { const Q = [36, 29, 444, 331], s = Math.max(innerWidth / Q[2], innerHeight / Q[3]) * 1.04;
  Object.assign(heroV.style, { width: 960 * s + 'px', height: 720 * s + 'px', left: -Q[0] * s - (Q[2] * s - innerWidth) / 2 + 'px', top: -Q[1] * s - (Q[3] * s - innerHeight) / 2 + 'px' }); }
cropHero(); addEventListener('resize', cropHero);

/* scrub bar: play/pause and a draggable progress bar for a video, laid over the bottom of host */
function scrub(v, host) {
  const bar = document.createElement('div'); bar.className = 'scrub';
  bar.innerHTML = '<button class="pp" aria-label="Play or pause">❚❚</button><div class="tr"><i></i><b></b></div><span class="tm"></span>';
  host.appendChild(bar);
  if (!$('.mirror-frame', host)) { host.classList.add('mirror'); host.insertAdjacentHTML('beforeend', '<i class="mirror-frame" aria-hidden="true"></i>'); }
  const pp = $('.pp', bar), tr = $('.tr', bar), fill = $('i', tr), knob = $('b', tr), tm = $('.tm', bar);
  const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const upd = () => { const p = v.duration ? v.currentTime / v.duration * 100 : 0; fill.style.width = knob.style.left = p + '%'; knob.style.setProperty('--p', p); bar.classList.toggle('on', !v.paused);
    tm.textContent = v.duration ? fmt(v.currentTime) + ' / ' + fmt(v.duration) : ''; pp.textContent = v.paused ? '▶' : '❚❚'; };
  ['timeupdate', 'play', 'pause', 'loadedmetadata', 'seeked'].forEach(ev => v.addEventListener(ev, upd));
  let drag = false;
  const seek = e => { const r = tr.getBoundingClientRect(), p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); if (v.duration) v.currentTime = p * v.duration; upd(); };
  tr.addEventListener('pointerdown', e => { drag = true; tr.setPointerCapture(e.pointerId); seek(e); e.stopPropagation(); });
  tr.addEventListener('pointermove', e => drag && seek(e));
  tr.addEventListener('pointerup', () => drag = false);
  pp.onclick = e => { e.stopPropagation(); v.paused ? v.play().catch(() => {}) : v.pause(); };
  bar.addEventListener('click', e => e.stopPropagation());
  upd();
}

/* ---------- sparks: drifting embers, bursts on a cast ---------- */
const cv = $('#sparks'), cx = cv.getContext('2d');
let P = [];
const fit = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; };
fit(); addEventListener('resize', fit);
const spawn = (x, y, burst) => P.push({ x, y, vx: (Math.random() - .5) * (burst ? 6 : .3), vy: burst ? (Math.random() - .7) * 6 : -Math.random() * .5 - .15,
  b: burst, life: 1, decay: burst ? .012 + Math.random() * .02 : .0007 + Math.random() * .0013, r: Math.random() * 1.8 + .6, hue: 30 + Math.random() * 20 });
function burst(el) { const r = el.getBoundingClientRect(); for (let i = 0; i < 90; i++) spawn(r.left + r.width / 2, r.top + r.height / 2, true); }
(function loop() {
  if (P.length < 110 && Math.random() < .3) spawn(Math.random() * innerWidth, innerHeight + 10, false);
  cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
  P = P.filter(p => (p.life -= p.decay) > 0);
  for (const p of P) { p.x += p.vx; p.y += p.vy; if (p.b) { p.vx *= .985; p.vy *= .985; }
    cx.beginPath(); cx.fillStyle = `hsla(${p.hue},95%,65%,${p.life * .8})`; cx.shadowBlur = 8; cx.shadowColor = `hsla(${p.hue},95%,60%,1)`;
    cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
  requestAnimationFrame(loop);
})();

/* ---------- cast a spell ---------- */
const SPELLS = [
  { id: '73', video: 'media/t73-dev.mp4', tac: 'media/t73-dev-tacmap.mp4', hand: 'IIWA7 + Sharpa', crop: [0, 0, 0.5, 0.5],
    cap: '',
    instr: 'Right hand and left hand in turn assemble the green, red, blue, yellow puzzle pieces onto the fixed white puzzle piece in the center of the table, forming a rectangle.',
    word: 'Reparo', label: 'Join two pieces, then push the pair in', mark: '✓',
    say: 'Reparo! Put two pieces side by side just short of their slots, join them, then push the pair in together.',
    trace: [
      ['say', 'hint from a person: set the piece down a little short, then slide it in along the tab'],
      ['cmd', 'put red and green on the table, 3.6 cm short of their slots'],
      ['cmd', 'push them together sideways so they lock into one row'],
      ['cmd', 'both hands push the row into the white piece'],
      ['ok', 'red and green fit'],
      ['cmd', 'do the same with blue and yellow, pushed into the first row'],
      ['ok', 'all four pieces fit: the first complete puzzle'],
      ['ok', 'final program: 52.5% success, best other method 9%'],
    ],
    code: `def main(ctx):
    for row in [("red", "green"), ("blue", "yellow")]:
        pair = ctx.perceive(*row)
        put_down_short(pair, gap=0.036)  # 3.6 cm short of the slots
        join_sideways(pair)              # lock the two into one row
        ctx.choreography(left=push_in, right=push_in)
    hold_still()                         # success must hold 0.5 s`,
    stats: [['52.5%', 'official success rate'], ['9%', 'best other method'], ['128', 'practice episodes']] },
  { id: '76', video: 'media/t76.mp4', hand: 'UR5 + Shadow', cap: 'Official evaluation episode, frozen program (None condition)',
    say: 'Hold the bowl beside the pot with the left hand, ladle two scoops of soup into the bowl, carry the bowl to the front-right area, and return the ladle.',
    trace: [
      ['cmd', 'perceive pot rim, ladle handle and bowl rim from overhead depth'],
      ['cmd', 'try: cage-grasp the ladle handle, pitch the wrist to scoop'],
      ['bad', 'pitch changes swing the ladle in the loose cage'],
      ['say', 'rule: move the ladle with yaw-only orientation changes'],
      ['cmd', 'try: left thumb + index as a "peg" that drags the bowl'],
      ['ok', 'the table carries the bowl; no grasp needed'],
      ['cmd', 'probe: when does the ladle count as returned?'],
      ['out', 'only at 12.5 cm over the table, not at 16 to 22 cm'],
      ['say', 'so lower it last, with the hand opening on the way down'],
      ['ok', '16 of 18 whole runs, 3 of 3 rehearsals → freeze bundle 0749b732'],
    ],
    code: `def main(ctx):
    pot, ladle, bowl = ctx.perceive("pot", "ladle", "bowl")
    ctx.choreography(left=peg_drag(bowl, SCOOP_BOWL),
                     right=cage_grasp(ladle))
    for scoop in range(2):
        move_head(over=bowl, yaw_only=True)   # pitch swings the ladle
        move_head(dip=pot, z=Z_DIP)
    ctx.choreography(left=peg_drag(bowl, SERVE_BOWL),
                     right=release_into(pot))`,
    stats: [['96.5%', 'official success rate'], ['1', 'explorer session'], ['19', 'exploration episodes']] },
  { id: '12', video: 'media/t12.mp4', hand: 'UR5 + RH56DFX', cap: 'Official evaluation episode, frozen program (None condition)',
    say: 'Place both screwdrivers into the box, then pick up the hammer, strike the wooden block once, and place the hammer into the box.',
    trace: [
      ['cmd', 'read handbook › robot.md › Hand ability (RH56DFX)'],
      ['out', 'opposable pairs, aperture ranges, tactile pads: from the hand model'],
      ['cmd', 'perceive("hammer")  # measured from the cameras, no simulator state'],
      ['cmd', 'try: thumb carries the hammer, hook grip'],
      ['out', 'thumb joint lags its command by 0.21 to 0.36 rad under load'],
      ['bad', 'the hammer slipped in 9 of 11 episodes'],
      ['cmd', 'try: opposed fingers carry it, ring finger loaded'],
      ['ok', 'slipped in 1 of 13'],
      ['say', 'keep: check the hold from joint deflection before every strike'],
      ['cmd', 'rehearse the frozen program ×4'],
      ['ok', '4 of 4 full completions → freeze bundle 6b5fc34e'],
    ],
    code: `def main(ctx):
    obj = ctx.perceive("hammer")
    ctx.execute(ctx.plan_wrist(obj))
    ctx.hand("right", "power")
    ctx.hand("right", HOOK_GRIP)    # opposed fingers bear the load
    ctx.choreography(left=hold, right=strike)`,
    stats: [['79.5%', 'official success rate'], ['4', 'explorer sessions'], ['101', 'exploration episodes']] },
];

// Task 73: three incantations, each a strategy the explorers really tried, with its own recorded episode.
// The jigsaw clips carry the operator's debug panels on the right; the stage crops to the camera views.
const JIG = SPELLS.find(s => s.id === '73');
JIG.variants = [
  { word: 'Descendo', label: 'Lower it straight down', mark: '✗', video: 'media/t73-descend.mp4', crop: [0.03, 0.025, 0.61, 0.81],
    cap: 'Recorded try (session 3): the piece sits on its neighbour\'s tab instead of fitting',
    say: 'Descendo! Hold the piece above its slot and lower it straight down.',
    trace: [
      ['cmd', 'hold the red piece flat above its slot, lower it slowly'],
      ['bad', 'it stops about 1.5 cm too high: its tab lands on top of the neighbour\'s tab'],
      ['cmd', 'try again, turned a little so the tab can slip past'],
      ['bad', 'blocked 14 times out of 14'],
      ['cmd', 'try again, tilted, pushing in at an angle'],
      ['bad', 'still blocked'],
      ['say', 'from above, the tabs never slide into each other'],
    ],
    code: `piece = ctx.perceive("red")
hold_above(piece, slot)
lower(piece)   # lands on the neighbour's tab`,
    stats: [['0', 'pieces fitted'], ['14 / 14', 'turned tries blocked'], ['~250', 'tries over two sessions']] },
  { word: 'Expelliarmus', label: 'Let go, then press with a fingertip', mark: '△', video: 'media/t73-press.mp4', crop: [0.03, 0.025, 0.61, 0.81],
    cap: 'Recorded try (session 3): the red piece pressed into its slot',
    say: 'Expelliarmus! Let go of the piece over its slot, then press it down with a fingertip.',
    trace: [
      ['cmd', 'place the red piece over its slot and open the hand'],
      ['cmd', 'press on its top with one fingertip'],
      ['ok', 'the red piece snaps in: the first fit in about 250 tries'],
      ['bad', 'no way found to fit all four pieces like this in one run'],
    ],
    code: `place_over(piece, slot)
ctx.hand("right", "open")
fingertip_press(piece)`,
    stats: [['1 of 4', 'pieces fitted'], ['~250', 'tries before it'], ['3', 'session']] },
  JIG,
];
for (const v of JIG.variants) { v.id = '73'; v.hand = JIG.hand; }

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const hl = line => esc(line).replace(/(#.*$)|("[^"]*")|\b(def|for|in|range|return|True|False)\b|\b(\d+\.?\d*)\b|(\w+)(?=\()/g,
  (m, c, s, k, n, f) => c ? `<span class="c">${c}</span>` : s ? `<span class="s">${s}</span>` : k ? `<span class="k">${k}</span>` : n ? `<span class="n">${n}</span>` : `<span class="f">${f}</span>`);
let castRun = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function setStage(i) { $$('#stages span').forEach((s, j) => { s.classList.toggle('on', j === i); s.classList.toggle('done', j < i); }); }
async function cast(sp, fast) {
  const run = ++castRun, alive = () => run === castRun;
  const body = $('#termBody'), code = $('#codeBody'), stage = $('#stageVideo'), v = $('#castVideo');
  $$('.spell').forEach(b => b.classList.toggle('on', b.dataset.id === sp.id));
  const vr = $('#variants'), host = SPELLS.find(s => s.id === sp.id);
  if (host.variants) {
    vr.innerHTML = `<p>Three incantations for this task, three strategies the agent really tried. Click one:</p>` + host.variants.map((x, i) =>
      `<button class="vchip ${x === sp ? 'on' : ''}" data-i="${i}"><b>${x.word}</b><span>${x.label}</span><i>${x.mark}</i></button>`).join('');
    $$('.vchip', vr).forEach(b => b.onclick = () => { cur = host.variants[+b.dataset.i]; cast(cur); });
    vr.hidden = false;
  } else vr.hidden = true;
  body.innerHTML = ''; code.innerHTML = ''; stage.classList.remove('live'); v.pause();
  const tp = $('#tacPanel'), tv = $('#tacVideo'); tp.hidden = true; tv.pause();
  $('#termTitle').textContent = `explorer · task ${sp.id} · ${sp.hand}`;
  $('#vcap').textContent = sp.cap;
  $('#spellStats').innerHTML = sp.stats.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('');
  setStage(0);
  const typeLine = async (cls, text, speed) => {
    const el = document.createElement('span'); el.className = 'ln ' + cls; body.appendChild(el);
    const caret = document.createElement('span'); caret.className = 'caret';
    if (fast) { el.textContent = text; return; }
    for (let i = 0; i <= text.length; i += 2) { if (!alive()) return; el.textContent = text.slice(0, i); el.appendChild(caret); body.scrollTop = body.scrollHeight; await sleep(speed); }
    el.textContent = text; body.scrollTop = body.scrollHeight;
  };
  await typeLine('say', '“' + sp.say + '”', 12); if (!alive()) return;
  await sleep(fast ? 0 : 500); setStage(1);
  for (const [cls, t] of sp.trace) { await typeLine(cls, t, cls === 'cmd' ? 16 : 10); if (!alive()) return; await sleep(fast ? 0 : 260); }
  setStage(2);
  code.innerHTML = sp.code.split('\n').map(l => `<span class="cl">${hl(l) || ' '}</span>`).join('');
  for (const el of $$('.cl', code)) { if (!alive()) return; await sleep(fast ? 20 : 260); el.classList.add('show'); }
  await sleep(fast ? 100 : 500); if (!alive()) return;
  setStage(3);
  v.src = sp.video; v.currentTime = 0; stage.classList.add('live');
  if (sp.tac) { tv.src = sp.tac; tv.currentTime = 0; tp.hidden = false; } else tv.removeAttribute('src');
  v.onloadedmetadata = () => cropTo(stage, v, sp.crop);
  // the incantation: the spell's name, a wand-light sweep, then the clip
  $$('.incant', stage).forEach(e => e.remove());
  const inc = document.createElement('div'); inc.className = 'incant'; inc.innerHTML = `<span>${sp.word || TASK[sp.id].name}</span><i></i>`; stage.appendChild(inc);
  const c = $('#circle'); c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); burst(stage);
  await sleep(fast ? 0 : 1100); if (!alive()) { inc.remove(); return; }
  inc.classList.add('out'); setTimeout(() => inc.remove(), 400);
  v.play().catch(() => {});
}
// crop [x0, y0, x1, y1] (fractions of the frame) fills the stage with that part of the video
function cropTo(box, v, crop) {
  if (!crop) { v.removeAttribute('style'); return; }
  const cw = box.clientWidth, ch = box.clientHeight, W = v.videoWidth, H = v.videoHeight;
  const w = (crop[2] - crop[0]) * W, h = (crop[3] - crop[1]) * H, s = Math.min(cw / w, ch / h);
  Object.assign(v.style, { position: 'absolute', maxWidth: 'none', width: W * s + 'px', height: H * s + 'px',
    left: (cw - w * s) / 2 - crop[0] * W * s + 'px', top: (ch - h * s) / 2 - crop[1] * H * s + 'px', objectFit: 'fill' });
}
addEventListener('resize', () => { const v = $('#castVideo'); if (v.videoWidth) cropTo($('#stageVideo'), v, cur.crop); });
scrub($('#castVideo'), $('#stageVideo'));
$('#spellPicker').innerHTML = SPELLS.map(s => `<button class="spell" data-id="${s.id}"><small>${TASK[s.id].name.toUpperCase()} · ${s.hand}</small><q>${s.instr || s.say}</q></button>`).join('');
let cur = SPELLS[0];
$$('.spell').forEach(b => b.onclick = () => { cur = SPELLS.find(s => s.id === b.dataset.id); cast(cur); });
$('#skipBtn').onclick = () => cast(cur, true);
$('#replayBtn').onclick = () => cast(cur);
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { cast(cur); o.disconnect(); } }, { threshold: .35 }).observe($('.altar'));

/* ---------- framework scrolly ---------- */
const FW = [2064, 1302];
function focus(step) {
  $$('.step').forEach(s => s.classList.toggle('on', s === step));
  const [x, y, w, h] = step.dataset.r.split(',').map(Number), hlEl = $('#hl');
  $('#fwLabel').innerHTML = `<b>${$('.tag', step).textContent}</b> ${$('h3', step).textContent}`;
  Object.assign(hlEl.style, { left: x / FW[0] * 100 + '%', top: y / FW[1] * 100 + '%', width: w / FW[0] * 100 + '%', height: h / FW[1] * 100 + '%' });
}
// the active step is the one whose middle is nearest the line the reader's eye sits on: level with the figure's
// middle on a wide screen, halfway down the space under the figure on a narrow one
let curStep = null;
function pickStep() {
  const f = $('#fw').getBoundingClientRect(), narrow = innerWidth <= 900;
  const line = narrow ? f.bottom + (innerHeight - f.bottom) / 2 : f.top + f.height / 2;
  let best = null, d = 1e9;
  for (const s of $$('.step')) { const r = s.getBoundingClientRect(), m = r.top + r.height / 2; if (Math.abs(m - line) < d) { d = Math.abs(m - line); best = s; } }
  if (best && best !== curStep) { curStep = best; focus(best); }
}
addEventListener('scroll', pickStep, { passive: true });   // six rects per scroll event: cheap
addEventListener('resize', pickStep);
$$('.step').forEach(s => s.onclick = () => { const f = $('#fw').getBoundingClientRect(), r = s.getBoundingClientRect();
  scrollBy({ top: r.top + r.height / 2 - (f.top + f.height / 2), behavior: 'smooth' }); });
pickStep();

/* ---------- hands ---------- */
const HANDS = [
  { name: 'Sharpa', emb: 'IIWA7 + Sharpa', arm: 'KUKA LBR iiwa 7, both arms', fingers: 5, clips: [['32', 'media/t32.mp4']] },
  { name: 'Shadow', emb: 'UR5 + Shadow', arm: 'Universal Robots UR5, both arms', fingers: 5, clips: [['76', 'media/t76.mp4'], ['43', 'media/t43.mp4']] },
  { name: 'Allegro', emb: 'Panda + Allegro', arm: 'Franka Panda, both arms', fingers: 4, clips: [['64', 'media/t64.mp4']] },
  { name: 'Ability', emb: 'xArm7 + Ability', arm: 'UFACTORY xArm 7, both arms', fingers: 5, clips: [['79', 'media/t79.mp4']] },
];
const best = id => Math.max(...LBD.policies.filter(p => p.id !== 'grimocast' && p.tasks[id] != null).map(p => p.tasks[id]));
$('#handTabs').innerHTML = HANDS.map((h, i) => `<button class="hand-tab" data-i="${i}"><img src="img/hand_${h.name.toLowerCase()}.jpg" alt="">${h.name}</button>`).join('')
  + `<span class="hand-tab" style="cursor:default;padding:6px 16px;color:var(--dim)">+ 8 more hands below</span>`;
function showHand(i) {
  const h = HANDS[i], tasks = LBD.tasks.filter(t => t.emb === h.emb);
  $$('.hand-tab[data-i]').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  const media = $('#handMedia');
  const setClip = k => {
    const [id, src] = h.clips[k];
    media.innerHTML = `<video src="${src}" autoplay muted loop playsinline></video><div class="badge">${TASK[id].name} · simulation</div>`
      + (h.clips.length > 1 ? `<div class="vtabs">${h.clips.map(([cid], j) => `<button data-k="${j}" class="${j === k ? 'on' : ''}">${TASK[cid].name.split(' ')[0]}</button>`).join('')}</div>` : '');
    $$('.vtabs button', media).forEach(b => b.onclick = () => setClip(+b.dataset.k));
    scrub($('video', media), media);
  };
  if (h.clips.length) setClip(0);
  else media.innerHTML = `<img src="img/pair_${h.name.toLowerCase()}.jpg" alt=""><div class="badge">${h.emb} in Bench2Dex · clip to come</div>`;
  $('#handInfo').innerHTML = `<h3>${h.name}</h3><div class="arm">${h.arm} · ${h.fingers} fingers</div>
    <div style="font-size:13px;color:var(--mute)">Shared gesture vocabulary</div>
    <div class="gestures">${['open', 'power', 'pinch', 'stop_on_contact', 'fingertip_query'].map((g, j) => `<span style="animation-delay:${j * .08}s">${g}</span>`).join('')}</div>
    <div style="font-size:13px;color:var(--mute)">Official success rate per task <span style="color:var(--dim)">(│ = best other entry)</span></div>
    ${tasks.map(t => `<div class="trow"><span>${t.name}</span><div class="bar" style="position:relative"><i data-w="${OURS.tasks[t.id]}"></i><em style="position:absolute;top:-3px;bottom:-3px;width:2px;background:#fff;opacity:.7;left:${best(t.id)}%"></em></div><b>${OURS.tasks[t.id].toFixed(1)}</b></div>`).join('')}`;
  requestAnimationFrame(() => requestAnimationFrame(() => $$('#handInfo .bar i').forEach(b => b.style.width = b.dataset.w + '%')));
}
$$('.hand-tab[data-i]').forEach(b => b.onclick = () => showHand(+b.dataset.i));
showHand(0);
const EMBS = [...new Set(LBD.tasks.map(t => t.emb))];
$('#embGrid').innerHTML = EMBS.map(e => { const ts = LBD.tasks.filter(t => t.emb === e), m = ts.reduce((a, t) => a + OURS.tasks[t.id], 0) / ts.length;
  return `<div class="emb"><b>${e}</b><span>${ts.length} task${ts.length > 1 ? 's' : ''}</span><div class="m">${m.toFixed(1)}%</div></div>`; }).join('');

/* ---------- leaderboard ---------- */
const COLORS = { Agent: '#8f74ff', WAM: '#3fd0b0', VTA: '#e86fb0', VLA: '#5b8cff', IL: '#7d7896' };
let metric = 'score', chan = -1, task = '';
$('#taskSel').innerHTML += LBD.tasks.map(t => `<option value="${t.id}">${t.id} · ${t.name} (${t.emb})</option>`).join('');
const val = p => task ? p.tasks[task] : metric === 'sr' && chan >= 0 ? p.ch[chan] : p[metric];
const tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip);
function drawLB() {
  $$('#chanSeg button').forEach(b => b.disabled = !!task || metric !== 'sr');
  const rows = LBD.policies.filter(p => val(p) != null).sort((a, b) => val(b) - val(a)), max = 100;
  $('#lb').innerHTML = rows.map((p, i) => `<div class="lrow ${p.id === 'grimocast' ? 'ours' : ''}" data-id="${p.id}"><span class="rk">${i + 1}</span><span class="nm">${p.name}</span>
    <div class="track"><div class="fill" style="background:${p.id === 'grimocast' ? '' : COLORS[p.type] || '#777'}" data-w="${val(p) / max * 100}"></div></div><span class="val">${val(p).toFixed(1)}</span></div>`).join('');
  requestAnimationFrame(() => requestAnimationFrame(() => $$('#lb .fill').forEach(f => f.style.width = f.dataset.w + '%')));
  $$('#lb .lrow').forEach(r => {
    const p = LBD.policies.find(q => q.id === r.dataset.id);
    r.onmousemove = e => { tip.style.opacity = 1; tip.style.left = Math.min(e.clientX + 16, innerWidth - 260) + 'px'; tip.style.top = e.clientY + 14 + 'px';
      tip.innerHTML = `<b>${p.name}</b> · ${p.type}<br>Score ${p.score} · SR ${p.sr}% · LSCR ${p.lscr}% · Eff ${p.eff}<br>By condition: ${p.ch.map((c, j) => CH[j] + ' ' + c).join(' · ')}<br>`
        + `${p.demos ? 'trained on demonstrations' : 'no demonstrations'} · ${p.tactile ? 'uses touch' : 'no touch'}` + (task ? `<br><b>Task ${task}: ${p.tasks[task]}%</b>` : ''); };
    r.onmouseleave = () => tip.style.opacity = 0;
  });
}
$$('#metricSeg button').forEach(b => b.onclick = () => { metric = b.dataset.m; if (metric !== 'sr') chan = -1;
  $$('#metricSeg button').forEach(x => x.classList.toggle('on', x === b)); $$('#chanSeg button').forEach(x => x.classList.toggle('on', +x.dataset.c === chan)); drawLB(); });
$$('#chanSeg button').forEach(b => b.onclick = () => { chan = +b.dataset.c; $$('#chanSeg button').forEach(x => x.classList.toggle('on', x === b)); drawLB(); });
$('#taskSel').onchange = e => { task = e.target.value; drawLB(); };
$('#legend').innerHTML = Object.entries({ Agent: 'Agent', WAM: 'World action model', VTA: 'Visuo-tactile action model', VLA: 'Vision-language-action', IL: 'Imitation learning' })
  .map(([k, l]) => `<span><i style="background:${COLORS[k]}"></i>${l}</span>`).join('') + '<span><i style="background:linear-gradient(90deg,#ec7f22,#f5b84b)"></i>GrimoDex</span>';
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { drawLB(); o.disconnect(); } }, { threshold: .1 }).observe($('#lb'));
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { drawRobust(); o.disconnect(); } }, { threshold: .3 }).observe($('#robustChart'));

function drawRobust() {
  const pick = ['grimocast', 'touchwam-preview', 'unitacwam-v1', 'pyrua-dex', 'GR00T_N17_TACTILE'];
  const svg = $('#robustChart'), X = j => 50 + j * 105, Y = v => 180 - v * 1.6;
  let s = [0, 25, 50, 75, 100].map(v => `<line x1="40" x2="380" y1="${Y(v)}" y2="${Y(v)}" stroke="#2a2540"/><text x="32" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('');
  s += CH.map((c, j) => `<text x="${X(j)}" y="204" text-anchor="middle">${c}</text>`).join('');
  const ps = pick.map(id => LBD.policies.find(q => q.id === id));
  const labs = ps.map(p => ({ p, y: Y(p.ch[3]) + 4 })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < labs.length; i++) labs[i].y = Math.max(labs[i].y, labs[i - 1].y + 13);
  for (const p of ps) {
    const ours = p.id === 'grimocast', col = ours ? '#f5b84b' : COLORS[p.type];
    const d = p.ch.map((v, j) => `${j ? 'L' : 'M'}${X(j)},${Y(v)}`).join(' ');
    s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${ours ? 3.5 : 1.6}" opacity="${ours ? 1 : .8}" stroke-dasharray="600" stroke-dashoffset="600"><animate attributeName="stroke-dashoffset" to="0" dur="1.4s" fill="freeze"/></path>`;
    s += p.ch.map((v, j) => `<circle cx="${X(j)}" cy="${Y(v)}" r="${ours ? 4.5 : 3}" fill="${col}"><title>${p.name} · ${CH[j]} ${v}%</title></circle>`).join('');
    s += `<text x="${X(3) + 12}" y="${labs.find(l => l.p === p).y}" style="fill:${col};font-size:11.5px;font-weight:${ours ? 700 : 400}">${p.name.replace(' (ours)', '')}</text>`;
  }
  svg.setAttribute('viewBox', '0 0 520 214'); svg.innerHTML = s;
}

/* ---------- gallery ---------- */
const CLIPS = [
  ['76', 't76', 'None'], ['12', 't12', 'None'], ['43', 't43', 'Inv.'], ['34', 't34', 'None'],
  ['21', 't21', 'Inv.'], ['07', 't07', 'None'], ['42', 't42', 'Inv.'], ['60', 't60', 'None'], ['27', 't27', 'Equi.'], ['64', 't64', 'None'], ['79', 't79', 'None'], ['32', 't32', 'None'],
];
const hands = ['All', ...new Set(CLIPS.map(c => TASK[c[0]].emb.split(' + ')[1]))];
$('#galFilters').innerHTML = hands.map((h, i) => `<button class="${i ? '' : 'on'}" data-h="${h}">${h}</button>`).join('');
$('#masonry').innerHTML = CLIPS.map(([id, f, c]) => `<div class="tile" data-h="${TASK[id].emb.split(' + ')[1]}" data-src="media/${f}.mp4" data-cap="${TASK[id].name} · ${TASK[id].emb} · ${c === 'exploration' ? 'exploration episode' : c + ' condition'}">
  <video src="media/${f}.mp4#t=4" muted loop playsinline preload="metadata"></video><span class="sr">${OURS.tasks[id].toFixed(1)}%</span>
  <div class="cap">${TASK[id].name}<span>${TASK[id].emb} · ${c === 'exploration' ? 'exploration episode' : c + ' condition'}</span></div></div>`).join('');
$$('.tile').forEach(t => { const v = $('video', t); scrub(v, t);
  t.onmouseenter = () => v.play().catch(() => {}); t.onmouseleave = () => v.pause();
  t.onclick = () => { $('#lbVideo').src = t.dataset.src; $('#lbCap').textContent = t.dataset.cap; $('#lightbox').classList.add('open'); $('#lbVideo').play(); }; });
$$('#galFilters button').forEach(b => b.onclick = () => { $$('#galFilters button').forEach(x => x.classList.toggle('on', x === b));
  $$('.tile').forEach(t => t.classList.toggle('hide', b.dataset.h !== 'All' && t.dataset.h !== b.dataset.h)); });
const closeLB = () => { $('#lightbox').classList.remove('open'); $('#lbVideo').pause(); };
$('#lbClose').onclick = closeLB; $('#lightbox').onclick = e => e.target.id === 'lightbox' && closeLB();
addEventListener('keydown', e => e.key === 'Escape' && closeLB());


/* ---------- what decides the reach: the paper's four hypotheses ---------- */
{

  // H2: hammer task. Finger loads are joint lags (command - measured, rad) from two development episodes of the same scene
  // (none ep1004): before = batch 20261115T155434Z calls 207/225, after = 20261118T003333Z calls 266/290; thumb = thumb_2.
  const H2 = [{ n: 11, slip: 9, out: '9 of 11 grips: hammer slipped out',
                lag: { lift: [.341, -.004, -.005, -.039, 0], strike: [.002, -.004, -.005, .001, 0] },
                note: { lift: 'The thumb sits 0.34 rad short of its command, pushed past its stop. It carries the hammer alone.',
                        strike: 'Every finger is back at its command: nothing is left to carry. The hammer has dropped.' } },
              { n: 8, slip: 1, out: '1 of 8 grips: hammer slipped out',
                lag: { lift: [.053, -.004, -.005, .098, 0], strike: [.013, -.004, -.005, .071, 0] },
                note: { lift: 'The ring finger (0.10 rad) and the thumb (0.05 rad) share the load.',
                        strike: 'The ring finger still carries the hammer (0.07 rad): it is still hooked.' } }];
  const FING = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'];
  let h2k = 0, h2w = 'lift';
  const drawH2 = () => { const d = H2[h2k], L = d.lag[h2w];
    $('#h2Load').innerHTML = FING.map((f, i) => { const v = L[i], a = Math.abs(v) < .01 ? '0.00' : v.toFixed(2);
      return `<div class="fl ${v >= .03 ? 'on' : ''}"><span>${f}</span><i><b style="width:${Math.max(0, v) / .341 * 100}%"></b></i><em>${a}</em></div>`; }).join('');
    $('#h2Note').textContent = d.note[h2w];
    $('#h2Dots').innerHTML = Array.from({ length: d.n }, (_, i) => `<i class="${i < d.slip ? 'slip' : ''}"></i>`).join('');
    $('#h2Out').textContent = d.out; };
  $$('#h2Seg button').forEach(b => b.onclick = () => { $$('#h2Seg button').forEach(x => x.classList.toggle('on', x === b)); h2k = +b.dataset.k; drawH2(); });
  $$('#h2When button').forEach(b => b.onclick = () => { $$('#h2When button').forEach(x => x.classList.toggle('on', x === b)); h2w = b.dataset.w; drawH2(); });
  drawH2();

  // H3: cut from official evaluation episodes (overhead camera, zoomed; the bowl adds the wrist camera), checked frame by frame
  const H3 = [['06', 'h3-bowl', 'Table', 'None', 'Fingers hooked over the rim slide the bowl across the table toward the centre; the table carries it. Right: the wrist camera.'],
              ['44', 'h3-microwave', 'Hinge', 'None', "The fingers hook the door's edge and swing it open. The hinge carries the door and fixes its arc; the hand only drives it along."],
              ['43', 'h3-fridge', 'Hinge', 'Inv.', 'The fingertips push the fridge door shut along its arc, without grasping it.']];
  const hv = $('#h3Media video'); scrub(hv, $('#h3Media'));
  const showH3 = i => { const [id, f, kind, ch, cap] = H3[i]; $$('#h3Chips button').forEach((b, j) => b.classList.toggle('on', j === i));
    hv.src = `media/${f}.mp4`; hv.play().catch(() => {}); $('#h3Badge').textContent = `${TASK[id].emb} · official evaluation, ${ch} condition`;
    $('#h3Cap').textContent = `${TASK[id].name}: ${cap}`; };
  $('#h3Chips').innerHTML = H3.map(([id, , kind], i) => `<button data-i="${i}"><small>${kind}</small>${TASK[id].name}</button>`).join('') +
    '<span class="more">also: toilet lid raised about its hinge · condiment box pushed toward the centre before the grasp · shoebox pulled toward the centre before loading</span>';
  $$('#h3Chips button').forEach(b => b.onclick = () => showH3(+b.dataset.i));
  showH3(0); hv.pause();
  new IntersectionObserver(([e]) => e.isIntersecting ? hv.play().catch(() => {}) : hv.pause(), { threshold: .4 }).observe(hv);

  // H4: jigsaw timeline
  const H4 = [['Hold and insert', 'The explorer judged a tab wider than the neck of its slot, so pieces could only go in from above. Three sessions tried that, pushing sideways only while still holding the piece: about 625 million tokens, 0 of 54 exploration episodes successful.'],
              ['A one-line hint', 'From a public demonstration video: release the piece onto the table and push it with the fingertips. Exploration success reaches 3.8% in session 4.'],
              ['Beyond the hint', 'One push seats a piece along one seam but cannot engage two perpendicular seams at once. The agent joins two pieces into a row, then slides the row in along parallel seams: 4.5% in session 5, 46.2% in session 6.'],
              ['The result', 'In the benchmark evaluation, the final policy reaches 52.5% success rate, against 9.0% for the best baseline.']];
  const yOf = sr => 128 - sr / 52.5 * 98, P = [[14, yOf(0)], [140, yOf(3.8)], [260, yOf(46.2)], [380, yOf(52.5)]];
  const drawH4 = k => { $$('#h4Steps li').forEach((li, i) => li.classList.toggle('on', i === k)); $$('#h4Steps li').forEach((li, i) => li.classList.toggle('past', i < k));
    const pts = P.slice(0, k + 1).map(p => p.join(',')).join(' ');
    $('#h4Chart').innerHTML = `<line x1="10" x2="392" y1="${yOf(9)}" y2="${yOf(9)}" class="base"/><text x="392" y="${yOf(9) - 5}" text-anchor="end" class="lbl">best other method 9.0%</text>
      <line x1="10" x2="392" y1="128" y2="128" class="axis"/>${P.map(([x], i) => `<text x="${x}" y="146" text-anchor="${i ? i === 3 ? 'end' : 'middle' : 'start'}" class="lbl ${i === k ? 'cur' : ''}">${H4[i][0]}</text>`).join('')}
      <polyline points="${pts}" class="line"/>${P.slice(0, k + 1).map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === k ? 6 : 4}" class="pt"/>`).join('')}
      ${k === 3 ? `<text x="372" y="26" text-anchor="end" class="val">52.5%</text>` : ''}`; };
  $('#h4Steps').innerHTML = H4.map(([t, d], i) => `<li data-i="${i}"><b>${t}</b><span>${d}</span></li>`).join('');
  $$('#h4Steps li').forEach(li => li.onclick = () => { $('#h4Range').value = li.dataset.i; drawH4(+li.dataset.i); });
  $('#h4Range').oninput = e => drawH4(+e.target.value);
  drawH4(0);
  $('#h4Cast').onclick = () => { const b = $('.spell[data-id="73"]'); if (b) b.click(); };
}

/* ---------- the margin scholar: sparks at the wand tip, and a streak of light to each margin note as it is written ---------- */
{
  const tip = $('.reach-head .wand-tip');
  if (tip && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const lit = () => getComputedStyle(tip).opacity > .5;
    setInterval(() => { if (!lit() || document.hidden) return;
      const s = document.createElement('i'); s.className = 'tip-spark'; s.style.left = '93%'; s.style.top = '43.4%';
      tip.parentNode.appendChild(s);
      const dx = (Math.random() - .5) * 40, dy = -10 - Math.random() * 30;
      s.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 0 }], { duration: 1200 + Math.random() * 600, easing: 'ease-out' }).onfinish = () => s.remove();
    }, 700);
    // each note starts writing .5 s after its card reveals (style.css); the streak lands just before
    const fly = note => { const a = tip.getBoundingClientRect(), b = note.getBoundingClientRect();
      const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + 8, y1 = b.top + b.height / 2;
      const bolt = document.createElement('i'); bolt.className = 'tip-bolt'; document.body.appendChild(bolt);
      const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 80;
      const pts = Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = 1 - t;
        return { transform: `translate(${u * u * x0 + 2 * u * t * mx + t * t * x1}px,${u * u * y0 + 2 * u * t * my + t * t * y1}px)`, opacity: i === 12 ? 0 : 1 }; });
      bolt.animate(pts, { duration: 650, easing: 'ease-in' }).onfinish = () => bolt.remove(); };
    const seen = new Set();
    new MutationObserver(ms => ms.forEach(m => { const card = m.target;
      if (card.classList.contains('in') && !seen.has(card)) { seen.add(card); const n = card.querySelector('.mnote'); if (n) setTimeout(() => fly(n), 250); } }))
      .observe($('#reach .ins-grid'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  }
}

/* ---------- stardust rising from the edges of the video frames in view ---------- */
{
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const onScreen = new Set();
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target)));
    const watch = () => $$('.mirror').forEach(m => { if (!m.dataset.dust) { m.dataset.dust = 1; io.observe(m); } });
    setInterval(() => { watch(); if (document.hidden) return;
      onScreen.forEach(m => { if (!m.isConnected) { onScreen.delete(m); return; } if (Math.random() > .55) return;
        const w = m.clientWidth, h = m.clientHeight, side = Math.random();
        // only along the rim: left, right or bottom 7% of the frame
        const x = side < .35 ? Math.random() * w * .07 : side < .7 ? w - Math.random() * w * .07 : Math.random() * w;
        const y = side < .7 ? h * (.3 + Math.random() * .7) : h - Math.random() * h * .07;
        const d = document.createElement('i'); d.className = 'mirror-dust'; d.style.left = x + 'px'; d.style.top = y + 'px'; m.appendChild(d);
        d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 0 }, { opacity: .9, offset: .2 }, { transform: `translate(${(Math.random() - .5) * 16}px,${-30 - Math.random() * 40}px) scale(.4)`, opacity: 0 }],
          { duration: 1800 + Math.random() * 1200, easing: 'ease-out' }).onfinish = () => d.remove(); });
    }, 450);
  }
}

/* ---------- the visuo-tactile map follows the cast video frame by frame ---------- */
{
  const v = $('#castVideo'), tv = $('#tacVideo');
  const sync = () => { if (!tv.getAttribute('src') || $('#tacPanel').hidden) return;
    if (Math.abs(tv.currentTime - v.currentTime) > .08) tv.currentTime = v.currentTime;
    if (v.paused !== tv.paused) v.paused ? tv.pause() : tv.play().catch(() => {}); };
  ['play', 'pause', 'seeked', 'timeupdate', 'ended'].forEach(e => v.addEventListener(e, sync));
}

/* ---------- the grimoire: it opens, then turns a page per finding ---------- */
{
  const P = [
    { title: true },
    { n: 'I1', sp: 'Transfero Peritiam', gl: 'carry the craft, not the grip', t: 'Physical priors and tooling transfer across hands; grasps are re-explored per hand.',
      old: 'a grip that works on one hand works on any hand', nu: 'keep the physical priors and the tools, re-explore the grip',
      num: '63/64 <small>vs</small> 27/64', what: 'paired successes on Citrus Plate Loading with and without the physical priors' },
    { n: 'I2', sp: 'Onus Partior', gl: 'let the load be shared', t: 'Grasp stability depends on the load path; verification needs touch and knowledge of the hand.',
      old: 'touch says it is held', nu: 'thumb alone? it slips. share the load, or rest it on joint limits',
      num: '9 <small>of</small> 11', what: 'hammer grips that slipped when the thumb alone carried the load, against 1 of 8 when the ring finger shared it. The programs also brace fingers at their joint limits, so the load rests on the limits rather than on position control.' },
    { n: 'I3', sp: 'Mensa Portat', gl: 'the table shall bear it', t: 'Environmental contact reduces reliance on a secure grasp.',
      old: 'grip it tight and carry it', nu: 'let the hinge or the table carry it',
      num: '12 <small>tasks</small>', what: 'in which the programs push, drag or hook objects while a hinge or the table bears their weight' },
    { n: 'I4', sp: 'Dubita Priora', gl: 'doubt what you assumed', t: 'Exploration can stall on untested priors.',
      old: 'hold the piece while it goes in', nu: 'let go, push it in with the fingertips',
      num: '0/54 <small>→</small> 52.5%', what: 'jigsaw exploration episodes under one wrong prior, then the success rate after a one-sentence hint (best other method 9.0%)' },
  ];
  const REST = [4.2, 10.6, 16.6, 22.6, 28.6], TURN = [8.0, 14.0, 20.0, 26.0];
  const v = $('#bookVid'), L = $('#bLeft'), R = $('#bRight'), book = $('#book'), dots = $('#bDots');
  let k = -1, busy = false;
  dots.innerHTML = P.map((p, i) => `<button data-i="${i}">${p.title ? '✦' : p.n}</button>`).join('');
  const fill = () => {
    const p = P[k];
    if (p.title) {
      L.innerHTML = `<span class="bn">GrimoDex</span><h3 class="w">Notes from the Margins</h3><p class="bnote w2"><span>what the agents' exploration records taught us</span></p>`;
      R.innerHTML = `<p class="w">Why does code-as-policy succeed on some tasks and stall on others? We traced each result back to the trials and revisions that shaped the program.</p><p class="bturn w2">turn the page ›</p>`;
    } else {
      L.innerHTML = `<span class="bn">Insight ${p.n.slice(1)} of 4</span><h3 class="w">${p.t}</h3>
        <p class="bnote w2"><s>${p.old}</s><span>${p.nu}</span></p>`;
      R.innerHTML = `<p class="bspell w">✦ ${p.sp} ✦<i>${p.gl}</i></p><b class="bnum w">${p.num}</b><p class="w2">${p.what}</p><a class="w3" href="#h${k}">Read the evidence ↓</a>`;
    }
    dots.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === k));
    $('#bPrev').disabled = k <= 0; $('#bNext').disabled = k === P.length - 1;
    book.classList.add('written');
  };
  const playTo = (from, to, done) => {
    v.currentTime = from; v.playbackRate = 1.4;
    const tick = () => { if (v.currentTime >= to || v.ended) { v.pause(); done(); } else requestAnimationFrame(tick); };
    v.play().then(() => requestAnimationFrame(tick)).catch(() => { v.currentTime = to; done(); });
  };
  const go = (to) => {
    if (busy || to === k || to < 0 || to >= P.length) return;
    busy = true; book.classList.remove('written'); cast();
    const land = () => { k = to; fill(); busy = false; };
    if (to === k + 1 && k >= 0) setTimeout(() => playTo(TURN[k], REST[to], land), 250);
    else setTimeout(() => { v.currentTime = REST[to]; land(); }, 300);
  };
  const load = () => { if (!v.getAttribute('src')) { v.preload = 'auto'; v.src = 'media/grimoire-1920.mp4'; v.load(); } };
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); load(); } }, { rootMargin: '900px 0px' }).observe(book);
  const cast = () => { const tip = $('.reach-head .wand-tip'); if (!tip || !tip.offsetParent) return;
    tip.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(3.2)', opacity: 1, offset: .3 }, { transform: 'scale(1)', opacity: 1 }], { duration: 900, easing: 'ease-out' }); burst(tip);
    const a = tip.getBoundingClientRect(), b = book.getBoundingClientRect(), bolt = document.createElement('i');
    bolt.className = 'tip-bolt'; document.body.appendChild(bolt);
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width * .6, y1 = b.top + b.height * .5, mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 60;
    bolt.animate(Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = 1 - t;
      return { transform: `translate(${u * u * x0 + 2 * u * t * mx + t * t * x1}px,${u * u * y0 + 2 * u * t * my + t * t * y1}px)`, opacity: i === 12 ? 0 : 1 }; }),
      { duration: 600, easing: 'ease-in' }).onfinish = () => bolt.remove(); };
  const open = () => { busy = true; load(); cast(); playTo(1.15, REST[0], () => { k = 0; fill(); busy = false; }); };
  $('#bOpen').onclick = () => { if (k < 0 && !busy) { book.classList.add('opened'); open(); } };
  $('#bNext').onclick = () => k < 0 ? $('#bOpen').click() : go(k + 1); $('#bPrev').onclick = () => go(k - 1);
  dots.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (k < 0) $('#bOpen').click(); else go(+b.dataset.i); };
}

/* ---------- fire magic: a fireball leaps from the candle in the closed grimoire, and the scholar is burned onto the page from the feet up ---------- */
{
  const head = $('.reach-head'), box = $('.reach-head .scholar'), book = $('#book');
  const appear = () => box.classList.add('appear');
  if (head && box && book && matchMedia('(prefers-reduced-motion: reduce)').matches) appear();
  else if (head && box && book) {
    const go = () => {
      const hr = head.getBoundingClientRect(), sr = box.getBoundingClientRect(), br = book.getBoundingClientRect();
      const bw = sr.width, bh = Math.max(sr.height, bw * 746 / 527);
      const side = sr.right < br.left + 20; // wide screens: the scholar stands left of the book
      const tx = sr.left + bw * .5, ty = sr.top + bh * .55;
      const star = book.querySelector('#bOpen span'), st = star && star.offsetParent ? star.getBoundingClientRect() : null; // the ✦ on Open the Grimoire
      const sx = st ? st.left + st.width / 2 : tx - bw * .9, sy = st ? st.top + st.height / 2 : ty - bh * .7;
      const L = Math.min(sr.left - bw * .4, sx) - 30, R = Math.max(sr.right + bw * .4, sx) + 30, T = Math.min(sr.top - bh * .3, Math.min(sy, ty) - bh * .62) - 40, B = sr.top + bh * 1.15;
      const c = document.createElement('canvas'); document.body.appendChild(c);
      const W = c.width = R - L, H = c.height = B - T, g = c.getContext('2d');
      Object.assign(c.style, { position: 'absolute', pointerEvents: 'none', zIndex: 50, left: L + scrollX + 'px', top: T + scrollY + 'px', width: W + 'px', height: H + 'px' });
      const pen = box.querySelector('.pencil'), F = [];
      const add = (x, y, vx, vy, life, size, hot) => F.push({ x, y, vx, vy, life, max: life, size, hot });
      const x0 = sx - L, y0 = sy - T, x1 = tx - L, y1 = ty - T, mx = (x0 + x1) / 2, my = Math.min(y0, y1) - bh * 1.1;
      const t0 = performance.now(), FLY = 1600, END = 4900; let last = t0, landed = false;
      const frame = now => { const t = now - t0, dt = Math.min(50, now - last) / 16.7; last = now;
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(0, 0, W, H);
        if (t < FLY) { const v = t / FLY, e = .5 - Math.cos(v * Math.PI) / 2, u = 1 - e; // the fireball on its arc, shedding sparks
          const x = u * u * x0 + 2 * u * e * mx + e * e * x1, y = u * u * y0 + 2 * u * e * my + e * e * y1;
          for (let k = 0; k < 7; k++) add(x + (Math.random() - .5) * 6, y + (Math.random() - .5) * 6, (Math.random() - .5) * 1.2, (Math.random() - .5) * 1.2 - .4, 18 + Math.random() * 20, 5 + Math.random() * 7, true);
        } else if (!landed) { landed = true; appear();
          for (let k = 0; k < 90; k++) { const a = Math.random() * 6.28, s = 2 + Math.random() * 5; add(x1, y1, Math.cos(a) * s, Math.sin(a) * s * .8 - 1, 25 + Math.random() * 30, 3 + Math.random() * 4, Math.random() < .4); } }
        if (landed && t < FLY + 1500 && pen) { const p = pen.getBoundingClientRect(); // flames lick along the burning edge
          for (let k = 0; k < 6; k++) add(p.left - L + Math.random() * p.width, p.top - T, (Math.random() - .5) * .8, -1 - Math.random() * 2.2, 20 + Math.random() * 25, 4 + Math.random() * 6, Math.random() < .5); }
        if (landed && t > FLY + 1500 && t < END - 900 && Math.random() < .5) add(x1 + (Math.random() - .5) * bw * .8, y1 + bh * .3 * Math.random(), (Math.random() - .5) * .5, -.6 - Math.random(), 40 + Math.random() * 30, 1.5 + Math.random() * 2, false); // a few embers drift up
        g.globalCompositeOperation = 'lighter';
        for (let i = F.length - 1; i >= 0; i--) { const p = F[i]; p.life -= dt; if (p.life <= 0) { F.splice(i, 1); continue; }
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= .04 * dt; p.vx *= .98;
          const k = p.life / p.max, r = p.size * (.4 + .6 * k), gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          gr.addColorStop(0, p.hot ? `rgba(255,245,210,${.9 * k})` : `rgba(255,200,110,${.8 * k})`); gr.addColorStop(.35, `rgba(255,${120 + 60 * k | 0},30,${.55 * k})`); gr.addColorStop(1, 'rgba(120,20,0,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.29); g.fill(); }
        if (t < END || F.length) requestAnimationFrame(frame); else c.remove(); };
      requestAnimationFrame(frame); };
    // start once the book is on screen and the section has finished fading in
    let ready = false; const io = new IntersectionObserver(es => { if (!ready && es[0].isIntersecting) { ready = true; io.disconnect(); setTimeout(go, 450); } }, { threshold: .5 });
    io.observe(book);
    // Browse the Grimoire replays the magic each time, once the smooth scroll has landed
    let again = false;
    document.querySelectorAll('a.jumpbtn[href="#reach"]').forEach(a => a.addEventListener('click', () => {
      if (!ready || again) return; again = true;
      box.classList.remove('appear');
      setTimeout(() => { go(); again = false; }, 1100);
    }));
  }
}
// pressing a path on the hero map lights its landmark for a moment (touch screens have no hover)
document.querySelectorAll('.pathmap .jumpbtn').forEach(a => a.addEventListener('click', () => {
  const m = a.closest('.pathmap'), k = a.classList.contains('pm-a') ? 'lit-a' : 'lit-b';
  m.classList.add(k); setTimeout(() => m.classList.remove(k), 1600);
}));

/* ---------- ablation cards: turn a card, the 64 paired episodes follow ---------- */
{
  // per episode: ablated outcome, then GrimoDex outcome (1 = success); 4 settings x 16 seeds, paired by seed
  const AB = {"citrus": {"t": "Citrus plate", "a": "without the physical layer", "g": "with the physical layer", "b": "01011111110111111101010111011111011111110111110111110100110111011111010101110101011101010111010101010111010111010101110101110101"}, "hammer": {"t": "Hammer", "a": "thumb carries the hammer alone", "g": "ring finger shares the load", "b": "01010001010101010100010100010001010001010101010001010101010101000101010001000001000001010100000100010101010101010000000101000011"}, "canned": {"t": "Canned food", "a": "support fingers 3° off the joint limit", "g": "braced at the abduction limit", "b": "11011100010001110101110011011111111100111111011111110101010101001000011101011011110111111111110111111111111100110101111111010011"}, "wine": {"t": "Wine", "a": "no squeeze", "g": "squeeze before the pour", "b": "11111111111100101111010111111111111111111111110111110111111101111111110111110111111111010111111111111111111101111111110111111111"}, "lid": {"t": "Toilet lid", "a": "grasp the lid", "g": "flip it up from below with the fingertips", "b": "11111101111111111111001111010111111111110111011111110101011101111111110011110011110101111111010111111101111101111101001111110101"}, "jigsaw": {"t": "Jigsaw", "a": "before the hint: hold the piece while it goes in", "g": "after the hint: let go, push it in", "b": "00010101000000000000010100010100000000000101000100000001010100000000000000010000000000000101000101000000010001000001000001010000"}};
  $$('.abl').forEach(el => {
    const d = AB[el.dataset.k], n = d.b.length / 2, ab = [...Array(n)].map((_, i) => [+d.b[2 * i], +d.b[2 * i + 1]]);
    const na = ab.filter(x => x[0]).length, ng = ab.filter(x => x[1]).length;
    el.innerHTML = `<button class="abl-card" aria-pressed="false" aria-label="${d.t}: ablated ${na} of ${n}, GrimoDex ${ng} of ${n}. Turn the card"><span class="abl-in">
        <span class="abl-s abl-a"><span class="abl-turn" aria-hidden="true">↻ turn</span><small>${d.t} · ablated</small><b>${d.a}</b><em>${na}<i>/ ${n}</i></em></span>
        <span class="abl-s abl-g"><small>${d.t} · GrimoDex</small><b>${d.g}</b><em>${ng}<i>/ ${n}</i></em></span></span></button>
      <div class="abl-grid" aria-hidden="true">${ab.map(x => `<i data-a="${x[0]}" data-g="${x[1]}"></i>`).join('')}</div>`;
    const card = el.querySelector('.abl-card');
    card.onclick = () => { const on = !el.classList.contains('g'); el.classList.toggle('g', on); card.setAttribute('aria-pressed', on); };
  });
}
