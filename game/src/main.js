// THE DOUBLE CIRCUS — browser shell: screens, input, timers, persistence.
// All rules live in engine.js; all art in render.js; all scenes in data.js.
import { SCENES, FAMILIES, TOTALS } from './data.js';
import {
  createRun, guess, useHint, starsFor, parFor, endingFor, dailyFor,
  blitzOrder, blitzBonus, BLITZ_START, freshSave, recordClear, totalStars,
  journalComplete, mutatedObjects, PANEL_W, PANEL_H,
} from './engine.js';
import { drawPanel } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const W = 1280, H = 720;
const PANEL_Y = 98, LEFT_X = 24, RIGHT_X = 656;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');

const SAVE_KEY = 'double-circus-save-v1';
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { ...freshSave(), ...JSON.parse(raw) };
  } catch { /* private mode */ }
  return freshSave();
}
function storeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(view.save)); } catch { /* ignore */ }
}

const view = {
  screen: 'menu', // menu | play | journal
  save: loadSave(),
  run: null, sceneIndex: 0, mode: 'campaign',
  message: '', messageUntil: 0,
  mouse: { x: -99, y: -99 }, lens: false,
  cross: { x: 300, y: 250, on: false },
  paused: false, result: null, // {title, lines, stars, nextLabel}
  blitz: null, // {order, pos, timeLeft, cleared, score}
  dailyInfo: null,
  wrongMarks: [], // {x,y,panel,until}
  hintRing: null, // {x,y,until}
  buttons: [],
  panelCache: null, // {left, right} offscreen canvases for the current run
  lastTickSecond: -1,
};
window.__doubleCircus = { view, SCENES, TOTALS };

// ---------- helpers ----------
const INK = '#1b1035', PAPER = '#fff8ec', GOLD = '#ffd166', PINK = '#ef476f', TEAL = '#06d6a0';
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(str, x, y, size, color = PAPER, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function button(x, y, w, h, label, action, opts = {}) {
  const hover = view.mouse.x >= x && view.mouse.x <= x + w && view.mouse.y >= y && view.mouse.y <= y + h;
  rr(x, y, w, h, 14);
  ctx.fillStyle = opts.disabled ? '#4a4365' : hover ? (opts.hover ?? '#ff5d8f') : (opts.fill ?? PINK);
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,248,236,0.85)'; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size ?? 20, PAPER, 'center', 900);
  if (!opts.disabled) view.buttons.push({ x, y, w, h, action });
}
function bg() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#160b38'); g.addColorStop(1, '#2b1055');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // marquee bulbs along the top
  for (let i = 0; i < 32; i++) {
    ctx.beginPath(); ctx.arc(20 + i * 40, 14, 6, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? GOLD : PINK; ctx.fill();
  }
}
function starsRow(x, y, n, size = 22) {
  for (let i = 0; i < 3; i++) {
    ctx.save(); ctx.translate(x + i * (size + 6), y);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? size * 0.45 : size, a = -Math.PI / 2 + k * Math.PI / 5;
      k ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = i < n ? GOLD : 'rgba(255,248,236,0.22)'; ctx.fill();
    ctx.restore();
  }
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function say(msg, ms = 2600) { view.message = msg; view.messageUntil = performance.now() + ms; }

// ---------- run setup ----------
function cachePanels(scene, runSeed) {
  const mk = (objects) => {
    const c = document.createElement('canvas');
    c.width = PANEL_W; c.height = PANEL_H;
    drawPanel(c.getContext('2d'), scene, objects, runSeed);
    return c;
  };
  view.panelCache = { left: mk(scene.objects), right: mk(mutatedObjects(scene)) };
}
function startScene(index, mode, runSeed = seed) {
  view.sceneIndex = index;
  view.mode = mode;
  view.run = createRun(SCENES[index], mode, runSeed);
  view.result = null; view.paused = false; view.wrongMarks = []; view.hintRing = null;
  view.screen = 'play';
  cachePanels(SCENES[index], runSeed);
  say(mode === 'zen' ? 'No clock, no penalties. Just look.' : 'Click a difference in either ring.', 3000);
}
function startBlitz() {
  view.blitz = { order: blitzOrder(seed + Math.floor(Math.random() * 100000)), pos: 0, timeLeft: BLITZ_START, cleared: 0, score: 0 };
  startScene(view.blitz.order[0], 'blitz');
  say(`Blitz! One clock for every ring. Clear a scene to bank time.`, 3200);
}
function startDaily() {
  const today = new Date().toISOString().slice(0, 10);
  const { scene, seed: dseed } = dailyFor(today);
  const index = SCENES.indexOf(scene);
  view.dailyInfo = { date: today, index, scored: !view.save.daily[today] };
  startScene(index, 'daily', dseed);
  if (!view.dailyInfo.scored) say('Today’s Daily is already scored — this run is practice.', 3400);
  else say('The Daily Ring: one scored attempt today.', 3200);
}

function onSceneCleared() {
  const run = view.run, scene = SCENES[view.sceneIndex];
  const stars = starsFor(run, parFor(scene));
  sfx.win();
  if (view.mode === 'campaign') {
    recordClear(view.save, view.sceneIndex, stars, run.diffs.map((d) => d.type));
    storeSave();
    const done = Object.keys(view.save.stars).length === SCENES.length;
    const total = totalStars(view.save);
    view.result = done
      ? { title: '🎪 The Final Curtain', stars, lines: [endingFor(total).title, endingFor(total).text, `${total} of 42 stars · Journal ${journalComplete(view.save) ? 'complete!' : 'still missing tricks'}`], nextLabel: 'BACK TO THE MAP', next: () => { view.screen = 'menu'; view.result = null; } }
      : { title: 'Ring Cleared!', stars, lines: [`${scene.title} — every lie caught.`, `Score ${run.score} · ${run.mistakes} wrong clicks · ${fmtTime(run.elapsed)}`], nextLabel: 'NEXT SCENE ▶', next: () => startScene(Math.min(SCENES.length - 1, view.sceneIndex + 1), 'campaign') };
  } else if (view.mode === 'blitz') {
    const b = view.blitz;
    b.cleared++; b.score += run.score; b.pos++;
    b.timeLeft += blitzBonus(scene);
    if (b.pos >= b.order.length) return endBlitz(true);
    const nextIndex = b.order[b.pos];
    view.result = { title: `+${blitzBonus(scene)}s banked!`, stars, lines: [`${b.cleared} rings cleared · ${fmtTime(b.timeLeft)} on the clock`], nextLabel: 'NEXT RING ▶', next: () => startScene(nextIndex, 'blitz') };
  } else if (view.mode === 'daily') {
    if (view.dailyInfo.scored) {
      view.save.daily[view.dailyInfo.date] = { score: run.score, stars, mistakes: run.mistakes, seconds: Math.round(run.elapsed) };
      storeSave();
    }
    view.result = { title: 'Daily Ring Cleared!', stars, lines: [`Score ${run.score} · ${run.mistakes} wrong · ${fmtTime(run.elapsed)}`, view.dailyInfo.scored ? 'Scored. Come back tomorrow for a new ring.' : 'Practice run — today was already scored.'], nextLabel: 'BACK TO THE MAP', next: () => { view.screen = 'menu'; view.result = null; } };
  } else { // zen
    view.result = { title: 'All Found. Breathe.', stars, lines: [`${scene.title} — spotted in ${fmtTime(run.elapsed)}.`], nextLabel: 'ANOTHER SCENE ▶', next: () => startScene((view.sceneIndex + 1) % SCENES.length, 'zen') };
  }
}
function endBlitz(finishedAll = false) {
  const b = view.blitz;
  sfx.lose();
  if (b.cleared > view.save.blitzBest) { view.save.blitzBest = b.cleared; storeSave(); }
  view.run.over = true;
  view.result = {
    title: finishedAll ? '🏆 Every Ring Cleared!' : '⏰ The Clock Wins',
    stars: 0,
    lines: [`${b.cleared} of ${SCENES.length} rings cleared · score ${b.score}`, `Best chain so far: ${view.save.blitzBest}`],
    nextLabel: 'BLITZ AGAIN', next: startBlitz,
  };
}

// ---------- guessing ----------
function doGuess(panelX, panelY, panel) {
  const run = view.run;
  if (!run || run.over || view.paused || view.result) return;
  const res = guess(run, panelX, panelY);
  if (res.result === 'found') {
    sfx.found(run.streak);
    say(`✔ ${res.diff.note}  (+${res.points})`, 2200);
    if (run.won) setTimeout(onSceneCleared, 650);
  } else if (res.result === 'wrong') {
    sfx.wrong();
    view.wrongMarks.push({ x: panelX, y: panelY, panel, until: performance.now() + 700 });
    say(run.mode === 'zen' ? 'Not that one. Keep looking.' : `✘ Nothing there. −40, streak lost.`, 1800);
  } else if (res.result === 'repeat') {
    say('Already caught that one.', 1400);
  }
}
function doHint() {
  const run = view.run;
  if (!run || run.over || view.paused) return;
  const hint = useHint(run);
  if (!hint) { say('No hints left in this ring.'); return; }
  sfx.hint();
  say(`💡 ${hint.text}${hint.cost ? `  (−${hint.cost})` : ''}`, 3000);
  if (hint.stage === 3) view.hintRing = { x: hint.target.x, y: hint.target.y, until: performance.now() + 2600 };
}

// ---------- screens ----------
function drawMenu() {
  bg();
  text('🎪 THE DOUBLE CIRCUS', W / 2, 62, 54, PAPER, 'center', 900);
  text('Two rings. One of them is lying. 14 scenes · 116 differences · 8 trick families · 4 modes · 4 endings',
    W / 2, 102, 19, GOLD, 'center', 700);
  // mode cards
  const modes = [
    ['▶ CAMPAIGN', '14 scenes in order\nstars, unlocks, endings', () => startScene(Math.min(view.save.unlocked - 1, SCENES.length - 1), 'campaign'), '#e63946'],
    ['⚡ BLITZ', 'One shared clock,\nchain of rings', startBlitz, '#f77f00'],
    ['📅 DAILY RING', 'Date-seeded scene,\none scored attempt', startDaily, '#118ab2'],
    ['🍃 ZEN', 'No timer, no penalties\nfree hints', () => startScene(0, 'zen'), '#06d6a0'],
  ];
  modes.forEach(([label, sub, action, fill], i) => {
    const x = 40 + i * 305;
    button(x, 128, 285, 58, label, () => { sfx.click(); action(); }, { fill, size: 24 });
    sub.split('\n').forEach((ln, k) => text(ln, x + 142, 206 + k * 20, 15, 'rgba(255,248,236,0.8)', 'center', 600));
  });
  // campaign grid 7 x 2
  text(`CAMPAIGN MAP — ★ ${totalStars(view.save)} / 42${view.save.ending ? ` · Ending: ${view.save.ending}` : ''}${view.save.blitzBest ? ` · Blitz best ${view.save.blitzBest}` : ''}`,
    40, 268, 20, GOLD, 'left', 900);
  SCENES.forEach((scene, i) => {
    const col = i % 7, row = Math.floor(i / 7);
    const x = 40 + col * 172, y = 292 + row * 148, w = 160, h = 134;
    const locked = i >= view.save.unlocked;
    const hover = !locked && view.mouse.x >= x && view.mouse.x <= x + w && view.mouse.y >= y && view.mouse.y <= y + h;
    rr(x, y, w, h, 16);
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, scene.sky[0]); g.addColorStop(1, scene.sky[1]);
    ctx.fillStyle = locked ? '#332b52' : g; ctx.fill();
    if (!locked) { rr(x, y, w, h, 16); ctx.fillStyle = 'rgba(22,11,56,0.42)'; ctx.fill(); }
    ctx.lineWidth = hover ? 5 : 3; ctx.strokeStyle = hover ? GOLD : 'rgba(255,248,236,0.5)'; ctx.stroke();
    text(`${i + 1}`, x + 16, y + 24, 20, GOLD, 'left', 900);
    if (locked) {
      text('🔒', x + w / 2, y + 62, 34, PAPER, 'center');
      text('Locked', x + w / 2, y + 98, 16, 'rgba(255,248,236,0.7)', 'center', 700);
    } else {
      // wrap title to two lines
      const words = scene.title.replace(/^The /, '').split(' ');
      let l1 = '', l2 = '';
      for (const wd of words) { if ((l1 + ' ' + wd).trim().length <= 13 && !l2) l1 = (l1 + ' ' + wd).trim(); else l2 = (l2 + ' ' + wd).trim(); }
      text(l1, x + w / 2, y + 52, 17, PAPER, 'center', 900);
      if (l2) text(l2, x + w / 2, y + 74, 17, PAPER, 'center', 900);
      text(`${scene.diffs.length} differences`, x + w / 2, y + 98, 14, 'rgba(255,248,236,0.85)', 'center', 700);
      starsRow(x + w / 2 - 34, y + 120, view.save.stars[scene.id] ?? 0, 11);
      view.buttons.push({ x, y, w, h, action: () => { sfx.click(); startScene(i, 'campaign'); } });
    }
  });
  button(40, 640, 300, 52, '📖 TRICK JOURNAL', () => { sfx.click(); view.screen = 'journal'; }, { fill: '#5a189a', size: 20 });
  text('Click a difference in either ring · H hint · L lens · Arrows + Enter keyboard play · P pause',
    700, 666, 16, 'rgba(255,248,236,0.75)', 'center', 600);
}

function drawJournal() {
  bg();
  text('📖 THE TRICK JOURNAL', W / 2, 66, 44, PAPER, 'center', 900);
  const caught = Object.keys(FAMILIES).filter((t) => (view.save.journal[t] ?? 0) > 0).length;
  text(`Every trick family you catch is recorded here — ${caught} of 8 families found${caught === 8 ? ' · JOURNAL COMPLETE!' : ''}`,
    W / 2, 106, 19, GOLD, 'center', 700);
  Object.entries(FAMILIES).forEach(([type, fam], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 40 + col * 305, y = 140 + row * 220, w = 285, h = 200;
    const count = view.save.journal[type] ?? 0;
    rr(x, y, w, h, 18);
    ctx.fillStyle = count ? '#2b1055' : '#241a45'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = count ? GOLD : 'rgba(255,248,236,0.3)'; ctx.stroke();
    text(count ? '★' : '?', x + w / 2, y + 44, 40, count ? GOLD : 'rgba(255,248,236,0.35)', 'center', 900);
    text(count ? fam.name : 'Undiscovered trick', x + w / 2, y + 92, 21, PAPER, 'center', 900);
    // wrap blurb
    const words = (count ? fam.blurb : 'Catch one in the campaign to reveal it.').split(' ');
    let lineStr = '', ly = y + 124;
    for (const wd of words) {
      if ((lineStr + ' ' + wd).length > 30) { text(lineStr, x + w / 2, ly, 15, 'rgba(255,248,236,0.8)', 'center', 600); ly += 20; lineStr = wd; }
      else lineStr = (lineStr + ' ' + wd).trim();
    }
    text(lineStr, x + w / 2, ly, 15, 'rgba(255,248,236,0.8)', 'center', 600);
    if (count) text(`caught ×${count}`, x + w / 2, y + h - 24, 16, TEAL, 'center', 800);
  });
  button(W / 2 - 150, 620, 300, 54, '← BACK TO THE MAP', () => { sfx.click(); view.screen = 'menu'; }, { size: 20 });
}

function drawPlay(now) {
  bg();
  const run = view.run, scene = SCENES[view.sceneIndex];
  const left = run.diffs.length - run.foundCount;
  // header
  text(`${view.sceneIndex + 1}. ${scene.title}`, 24, 52, 30, PAPER, 'left', 900);
  text(scene.sub, 24, 80, 15, 'rgba(255,248,236,0.75)', 'left', 600);
  // remaining counter — big and central
  rr(W / 2 - 150, 30, 300, 56, 28);
  ctx.fillStyle = left === 0 ? TEAL : PINK; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = PAPER; ctx.stroke();
  text(left === 0 ? 'ALL FOUND ✔' : `${left} LEFT TO FIND`, W / 2, 59, 27, PAPER, 'center', 900);
  // found pips
  run.diffs.forEach((d, i) => {
    ctx.beginPath();
    ctx.arc(W / 2 - (run.diffs.length - 1) * 13 + i * 26, 104 - 8, 8, 0, Math.PI * 2);
    ctx.fillStyle = d.found ? TEAL : 'rgba(255,248,236,0.3)'; ctx.fill();
  });
  // right header: mode, score, clock
  const clock = view.mode === 'blitz' ? `⏰ ${fmtTime(Math.max(0, view.blitz.timeLeft))}`
    : view.mode === 'zen' ? '🍃 zen' : `⏱ ${fmtTime(run.elapsed)}`;
  text(`${view.mode.toUpperCase()} · ${clock}`, W - 24, 44, 22, view.mode === 'blitz' && view.blitz.timeLeft < 15 ? '#ff5d5d' : GOLD, 'right', 900);
  text(`Score ${run.score}${run.streak > 1 ? ` · 🔥 streak ×${run.streak}` : ''} · ✘ ${run.mistakes}`, W - 24, 74, 17, PAPER, 'right', 700);

  // panels
  for (const [px, img, label] of [[LEFT_X, view.panelCache.left, 'RING A'], [RIGHT_X, view.panelCache.right, 'RING B']]) {
    ctx.save();
    rr(px - 4, PANEL_Y - 4, PANEL_W + 8, PANEL_H + 8, 18);
    ctx.fillStyle = GOLD; ctx.fill();
    rr(px, PANEL_Y, PANEL_W, PANEL_H, 14); ctx.clip();
    ctx.drawImage(img, px, PANEL_Y);
    ctx.restore();
    rr(px + 10, PANEL_Y + 10, 86, 30, 15);
    ctx.fillStyle = 'rgba(27,16,53,0.78)'; ctx.fill();
    text(label, px + 53, PANEL_Y + 26, 16, GOLD, 'center', 900);
  }
  // found markers on both rings
  for (const d of run.diffs) {
    if (!d.found) continue;
    for (const px of [LEFT_X, RIGHT_X]) {
      ctx.beginPath(); ctx.arc(px + d.x, PANEL_Y + d.y, Math.min(46, Math.max(26, d.r * 0.72)), 0, Math.PI * 2);
      ctx.lineWidth = 6; ctx.strokeStyle = TEAL; ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = PAPER;
      ctx.beginPath(); ctx.arc(px + d.x, PANEL_Y + d.y, Math.min(46, Math.max(26, d.r * 0.72)) + 5, 0, Math.PI * 2); ctx.stroke();
      const r = Math.min(46, Math.max(26, d.r * 0.72));
      ctx.beginPath(); ctx.arc(px + d.x + r * 0.72, PANEL_Y + d.y - r * 0.72, 14, 0, Math.PI * 2);
      ctx.fillStyle = TEAL; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = PAPER; ctx.stroke();
      text('✔', px + d.x + r * 0.72, PANEL_Y + d.y - r * 0.72 + 1, 16, PAPER, 'center', 900);
    }
  }
  // hint ring
  if (view.hintRing && now < view.hintRing.until) {
    const pulse = 44 + Math.sin(now / 130) * 8;
    for (const px of [LEFT_X, RIGHT_X]) {
      ctx.beginPath(); ctx.arc(px + view.hintRing.x, PANEL_Y + view.hintRing.y, pulse, 0, Math.PI * 2);
      ctx.lineWidth = 6; ctx.strokeStyle = GOLD; ctx.stroke();
    }
  }
  // wrong marks
  view.wrongMarks = view.wrongMarks.filter((m) => now < m.until);
  for (const m of view.wrongMarks) {
    const px = m.panel === 0 ? LEFT_X : RIGHT_X;
    ctx.strokeStyle = '#ff5d5d'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px + m.x - 16, PANEL_Y + m.y - 16); ctx.lineTo(px + m.x + 16, PANEL_Y + m.y + 16);
    ctx.moveTo(px + m.x + 16, PANEL_Y + m.y - 16); ctx.lineTo(px + m.x - 16, PANEL_Y + m.y + 16);
    ctx.stroke();
  }
  // keyboard crosshair (drawn on both rings)
  if (view.cross.on && !view.result) {
    for (const px of [LEFT_X, RIGHT_X]) {
      const cx = px + view.cross.x, cy = PANEL_Y + view.cross.y;
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 12, cy);
      ctx.moveTo(cx + 12, cy); ctx.lineTo(cx + 34, cy);
      ctx.moveTo(cx, cy - 34); ctx.lineTo(cx, cy - 12);
      ctx.moveTo(cx, cy + 12); ctx.lineTo(cx, cy + 34);
      ctx.stroke();
    }
  }
  // magnifier lens
  if (view.lens && !view.result) {
    const { x: mx, y: my } = view.mouse;
    const inLeft = mx >= LEFT_X && mx < LEFT_X + PANEL_W && my >= PANEL_Y && my < PANEL_Y + PANEL_H;
    const inRight = mx >= RIGHT_X && mx < RIGHT_X + PANEL_W && my >= PANEL_Y && my < PANEL_Y + PANEL_H;
    if (inLeft || inRight) {
      const px = inLeft ? LEFT_X : RIGHT_X;
      const img = inLeft ? view.panelCache.left : view.panelCache.right;
      const R = 92, zoom = 2.0, sx = mx - px, sy = my - PANEL_Y;
      ctx.save();
      ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(img, sx - R / zoom, sy - R / zoom, (2 * R) / zoom, (2 * R) / zoom, mx - R, my - R, 2 * R, 2 * R);
      ctx.restore();
      ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2);
      ctx.lineWidth = 7; ctx.strokeStyle = GOLD; ctx.stroke();
      ctx.beginPath(); ctx.arc(mx, my, 4, 0, Math.PI * 2); ctx.fillStyle = PINK; ctx.fill();
    }
  }
  // footer: message + controls
  const msg = now < view.messageUntil ? view.message : 'Click a difference in either ring.';
  text(msg, W / 2, 624, 20, GOLD, 'center', 800);
  const bw = 196, gap = 14, total = bw * 5 + gap * 4, bx = (W - total) / 2;
  button(bx, 646, bw, 54, `💡 HINT (${run.hintsLeft > 90 ? '∞' : run.hintsLeft})`, doHint, { fill: '#5a189a', size: 19 });
  button(bx + (bw + gap), 646, bw, 54, view.lens ? '🔍 LENS ON' : '🔍 LENS', () => { view.lens = !view.lens; sfx.click(); }, { fill: view.lens ? '#f77f00' : '#118ab2', size: 19 });
  button(bx + 2 * (bw + gap), 646, bw, 54, view.paused ? '▶ RESUME' : '⏸ PAUSE', () => { view.paused = !view.paused; sfx.click(); }, { fill: '#3a506b', size: 19 });
  button(bx + 3 * (bw + gap), 646, bw, 54, '↻ RESTART', () => { sfx.click(); startScene(view.sceneIndex, view.mode, run.seed); }, { fill: '#3a506b', size: 19 });
  button(bx + 4 * (bw + gap), 646, bw, 54, '🎪 MAP', () => { sfx.click(); view.screen = 'menu'; view.result = null; }, { fill: '#e63946', size: 19 });

  if (view.paused && !view.result) {
    ctx.fillStyle = 'rgba(16,8,40,0.82)'; ctx.fillRect(0, 0, W, H);
    text('⏸ PAUSED', W / 2, H / 2 - 40, 56, PAPER, 'center', 900);
    text('The circus holds its breath. Press P or tap Resume.', W / 2, H / 2 + 14, 20, GOLD, 'center', 700);
    button(W / 2 - 140, H / 2 + 48, 280, 58, '▶ RESUME', () => { view.paused = false; }, { size: 22 });
  }
  if (view.result) {
    ctx.fillStyle = 'rgba(16,8,40,0.72)'; ctx.fillRect(0, 0, W, H);
    const r = view.result;
    rr(W / 2 - 340, 190, 680, 340, 26);
    ctx.fillStyle = '#2b1055'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = GOLD; ctx.stroke();
    text(r.title, W / 2, 252, 42, PAPER, 'center', 900);
    if (r.stars) starsRow(W / 2 - 62, 308, r.stars, 24);
    r.lines.forEach((ln, i) => {
      // wrap long lines
      const words = ln.split(' '); let cur = ''; const wrapped = [];
      for (const wd of words) { if ((cur + ' ' + wd).length > 52) { wrapped.push(cur); cur = wd; } else cur = (cur + ' ' + wd).trim(); }
      wrapped.push(cur);
      wrapped.forEach((wln, k) => text(wln, W / 2, (r.stars ? 352 : 322) + i * 58 + k * 26, 19, 'rgba(255,248,236,0.9)', 'center', 650));
    });
    button(W / 2 - 170, 448, 340, 60, r.nextLabel, () => { sfx.click(); r.next(); }, { size: 22 });
  }
}

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (view.screen === 'play' && view.run && !view.run.over && !view.paused && !view.result) {
    view.run.elapsed += dt;
    if (view.mode === 'blitz' && view.blitz) {
      view.blitz.timeLeft -= dt;
      const sec = Math.ceil(view.blitz.timeLeft);
      if (sec <= 5 && sec > 0 && sec !== view.lastTickSecond) { view.lastTickSecond = sec; sfx.tick(); }
      if (view.blitz.timeLeft <= 0) { view.blitz.timeLeft = 0; endBlitz(false); }
    }
  }
  view.buttons = [];
  if (view.screen === 'menu') drawMenu();
  else if (view.screen === 'journal') drawJournal();
  else drawPlay(now);
  requestAnimationFrame(frame);
}

// ---------- input ----------
function toCanvas(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H };
}
canvas.addEventListener('pointermove', (e) => { view.mouse = toCanvas(e); });
canvas.addEventListener('pointerdown', (e) => {
  const p = toCanvas(e);
  view.mouse = p;
  for (const b of [...view.buttons].reverse()) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return; }
  }
  if (view.screen === 'play' && !view.result && !view.paused) {
    if (p.y >= PANEL_Y && p.y < PANEL_Y + PANEL_H) {
      if (p.x >= LEFT_X && p.x < LEFT_X + PANEL_W) doGuess(p.x - LEFT_X, p.y - PANEL_Y, 0);
      else if (p.x >= RIGHT_X && p.x < RIGHT_X + PANEL_W) doGuess(p.x - RIGHT_X, p.y - PANEL_Y, 1);
    }
  }
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (view.screen !== 'play') {
    if (k === 'escape') view.screen = 'menu';
    return;
  }
  const step = e.shiftKey ? 8 : 26;
  if (k.startsWith('arrow')) {
    view.cross.on = true;
    if (k === 'arrowleft') view.cross.x = Math.max(10, view.cross.x - step);
    if (k === 'arrowright') view.cross.x = Math.min(PANEL_W - 10, view.cross.x + step);
    if (k === 'arrowup') view.cross.y = Math.max(10, view.cross.y - step);
    if (k === 'arrowdown') view.cross.y = Math.min(PANEL_H - 10, view.cross.y + step);
    e.preventDefault();
  } else if (k === 'enter' || k === ' ') {
    if (view.result) { view.result.next(); }
    else if (view.cross.on) doGuess(view.cross.x, view.cross.y, 0);
    e.preventDefault();
  } else if (k === 'h') doHint();
  else if (k === 'l' || k === 'm') view.lens = !view.lens;
  else if (k === 'p') view.paused = !view.paused;
  else if (k === 'r') startScene(view.sceneIndex, view.mode, view.run?.seed ?? seed);
  else if (k === 'escape') { view.screen = 'menu'; view.result = null; }
  else if (k === 's') { setMuted(!isMuted()); say(isMuted() ? '🔇 Sound off' : '🔊 Sound on'); }
});

// ---------- screenshot staging (?shot=...&seed=7) ----------
if (shot === 'cover') {
  // Mid-game in the Elephant Parade: 3 caught, 5 still hiding.
  startScene(6, 'campaign');
  for (const d of view.run.diffs.slice(0, 3)) guess(view.run, d.x, d.y);
  view.run.score = 375; view.run.elapsed = 58; view.run.streak = 3;
  say('✔ The baby elephant grew  (+150)', 60000);
} else if (shot === 'map') {
  view.save = { ...freshSave(), unlocked: 9, blitzBest: 6, journal: { vanish: 5, colour: 7, move: 4, size: 3, flip: 6, label: 8, count: 2 },
    stars: { gates: 3, wheel: 3, carousel: 2, lion: 3, clowncar: 2, candy: 3, elephants: 2, magic: 1 } };
  view.screen = 'menu';
} else if (shot === 'journal') {
  view.save = { ...freshSave(), unlocked: 9, journal: { vanish: 5, colour: 7, move: 4, size: 3, flip: 6, label: 8, count: 2 } };
  view.screen = 'journal';
} else if (shot === 'finale') {
  // Tightrope finale with the lens up, mid-hunt.
  startScene(12, 'campaign');
  for (const i of [3, 4, 5, 8, 9]) guess(view.run, view.run.diffs[i].x, view.run.diffs[i].y);
  view.run.score = 640; view.run.elapsed = 96; view.run.streak = 3;
  view.lens = true;
  view.mouse = { x: RIGHT_X + 498, y: PANEL_Y + 385 };
  say('🔥 Streak ×3 — keep it alive!', 60000);
}

requestAnimationFrame(frame);
