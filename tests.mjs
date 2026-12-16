// Test suite for THE DOUBLE CIRCUS — run with plain `node tests.mjs`.
// Covers scene-data integrity (every difference is a real mutation),
// hit-testing, scoring, hints, modes, save/load shape and endings.
import assert from 'node:assert/strict';
import { SCENES, FAMILIES, TOTALS } from './game/src/data.js';
import {
  createRun, guess, useHint, starsFor, parFor, endingFor, dailyFor,
  blitzOrder, blitzBonus, BLITZ_START, freshSave, recordClear, totalStars,
  journalComplete, mutatedObjects, diffPoint, rng, hashSeed, PANEL_W, PANEL_H,
} from './game/src/engine.js';
import { KINDS } from './game/src/render.js';

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok   ${name}`); }
  catch (e) { failed++; console.log(`FAIL ${name}: ${e.message}`); }
}

// ---- scene data integrity ----
test('14 scenes, 116 differences, 8 families, 4 modes, 4 endings', () => {
  assert.equal(TOTALS.scenes, 14);
  assert.equal(TOTALS.differences, 116);
  assert.equal(TOTALS.families, 8);
  assert.equal(TOTALS.modes, 4);
  assert.equal(TOTALS.endings, 4);
  assert.ok(TOTALS.objects >= 160, `objects ${TOTALS.objects}`);
});
test('differences ramp from 5 to 12 across the campaign', () => {
  assert.equal(SCENES[0].diffs.length, 5);
  assert.equal(SCENES.at(-1).diffs.length, 12);
  for (let i = 1; i < SCENES.length; i++)
    assert.ok(SCENES[i].diffs.length >= SCENES[i - 1].diffs.length - 1, `scene ${i} dips too far`);
});
test('every scene: unique ids, known kinds, objects on-panel', () => {
  const sceneIds = new Set();
  for (const scene of SCENES) {
    assert.ok(!sceneIds.has(scene.id)); sceneIds.add(scene.id);
    const ids = new Set();
    for (const o of scene.objects) {
      assert.ok(!ids.has(o.id), `${scene.id}/${o.id} duplicated`); ids.add(o.id);
      assert.ok(KINDS.includes(o.kind), `${scene.id}/${o.id} unknown kind ${o.kind}`);
      assert.ok(o.x > 0 && o.x < PANEL_W && o.y > 0 && o.y < PANEL_H, `${scene.id}/${o.id} off panel`);
      assert.ok(o.s >= 20, `${scene.id}/${o.id} too small to read`);
    }
    assert.ok(scene.objects.length >= 12, `${scene.id} too sparse`);
  }
});
test('every difference is a real, visible mutation of a real object', () => {
  for (const scene of SCENES) {
    const seen = new Set();
    for (const diff of scene.diffs) {
      const obj = scene.objects.find((o) => o.id === diff.obj);
      assert.ok(obj, `${scene.id}: diff targets missing ${diff.obj}`);
      assert.ok(!seen.has(diff.obj), `${scene.id}: two diffs on ${diff.obj}`); seen.add(diff.obj);
      assert.ok(FAMILIES[diff.type], `${scene.id}: unknown family ${diff.type}`);
      assert.ok(diff.note.length > 8);
      const m = { ...obj, ...diff.patch };
      if (diff.type === 'vanish') assert.equal(m.gone, true);
      else if (diff.type === 'colour') assert.notEqual(m.c, obj.c);
      else if (diff.type === 'move') assert.ok(Math.hypot(m.x - obj.x, m.y - obj.y) >= 28, `${scene.id}/${diff.obj} move too small`);
      else if (diff.type === 'size') assert.ok(Math.abs(m.s - obj.s) >= 12, `${scene.id}/${diff.obj} size change too small`);
      else if (diff.type === 'flip') assert.equal(m.flip, !obj.flip);
      else if (diff.type === 'label') { assert.ok(obj.label && m.label && m.label !== obj.label); }
      else if (diff.type === 'count') assert.notEqual(m.n, obj.n);
      else if (diff.type === 'shadow') assert.equal(m.shadow, -obj.shadow);
      else assert.fail(`unhandled type ${diff.type}`);
    }
  }
});
test('all 8 trick families are used, each at least 5 times', () => {
  const counts = {};
  for (const s of SCENES) for (const d of s.diffs) counts[d.type] = (counts[d.type] ?? 0) + 1;
  for (const t of Object.keys(FAMILIES)) assert.ok((counts[t] ?? 0) >= 5, `${t} only ${counts[t]}`);
});
test('mutated ring differs from the original only by the declared diffs', () => {
  for (const scene of SCENES) {
    const right = mutatedObjects(scene);
    const vanished = scene.diffs.filter((d) => d.type === 'vanish').length;
    assert.equal(right.length, scene.objects.length - vanished, scene.id);
    const diffIds = new Set(scene.diffs.map((d) => d.obj));
    for (const o of right) {
      const orig = scene.objects.find((x) => x.id === o.id);
      if (!diffIds.has(o.id)) assert.deepEqual(o, orig, `${scene.id}/${o.id} changed without a diff`);
    }
  }
});
test('difference click points are on-panel with sane radii', () => {
  for (const scene of SCENES) for (const diff of scene.diffs) {
    const p = diffPoint(scene, diff);
    assert.ok(p.x > 0 && p.x < PANEL_W && p.y > 0 && p.y < PANEL_H, `${scene.id}/${diff.obj}`);
    assert.ok(p.r >= 30 && p.r <= 170, `${scene.id}/${diff.obj} r=${p.r}`);
  }
});
test('no two difference points in a scene overlap ambiguously', () => {
  for (const scene of SCENES) {
    const pts = scene.diffs.map((d) => ({ id: d.obj, ...diffPoint(scene, d) }));
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const dist = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      assert.ok(dist > 55, `${scene.id}: ${pts[i].id} & ${pts[j].id} only ${Math.round(dist)}px apart`);
    }
  }
});

// ---- run logic ----
test('guessing every difference wins the scene', () => {
  for (const scene of SCENES) {
    const run = createRun(scene);
    for (const d of run.diffs) assert.equal(guess(run, d.x, d.y).result, 'found');
    assert.ok(run.won && run.over);
    assert.equal(guess(run, 10, 10).result, 'over');
  }
});
test('streak scoring: 100, 125, 150… and wrong clicks break the streak', () => {
  const run = createRun(SCENES[3]);
  assert.equal(guess(run, run.diffs[0].x, run.diffs[0].y).points, 100);
  assert.equal(guess(run, run.diffs[1].x, run.diffs[1].y).points, 125);
  const wrong = guess(run, 5, 495);
  assert.equal(wrong.result, 'wrong');
  assert.equal(wrong.points, -40);
  assert.equal(run.streak, 0);
  assert.equal(guess(run, run.diffs[2].x, run.diffs[2].y).points, 100);
  assert.equal(run.bestStreak, 2);
});
test('repeat clicks on a found difference are free', () => {
  const run = createRun(SCENES[0]);
  guess(run, run.diffs[0].x, run.diffs[0].y);
  const score = run.score;
  assert.equal(guess(run, run.diffs[0].x, run.diffs[0].y).result, 'repeat');
  assert.equal(run.score, score);
  assert.equal(run.mistakes, 0);
});
test('zen mode: no penalties, unlimited hints', () => {
  const run = createRun(SCENES[0], 'zen');
  assert.equal(guess(run, 5, 495).points, 0);
  assert.ok(run.hintsLeft > 90);
  assert.equal(useHint(run).cost, 0);
});
test('hints stage up: family, quadrant, ring; then budget is spent', () => {
  const run = createRun(SCENES[5]);
  run.score = 1000;
  const h1 = useHint(run), h2 = useHint(run), h3 = useHint(run);
  assert.deepEqual([h1.stage, h2.stage, h3.stage], [1, 2, 3]);
  assert.ok(h1.text.includes('look for') || h1.text.includes('Look for'));
  assert.ok(h2.text.includes('quarter'));
  assert.equal(run.hintsLeft, 0);
  assert.equal(useHint(run), null);
});
test('hint target resets to the next unfound difference', () => {
  const run = createRun(SCENES[5]);
  useHint(run); useHint(run);
  guess(run, run.diffs[0].x, run.diffs[0].y);
  assert.equal(useHint(run).stage, 1);
});

// ---- stars & endings ----
test('stars: flawless+fast = 3, sloppy = 1, unwon = 0', () => {
  const scene = SCENES[0];
  const clean = createRun(scene);
  clean.diffs.forEach((d) => guess(clean, d.x, d.y));
  clean.elapsed = 30;
  assert.equal(starsFor(clean, parFor(scene)), 3);
  const sloppy = createRun(scene);
  sloppy.diffs.forEach((d) => guess(sloppy, d.x, d.y));
  sloppy.mistakes = 6; sloppy.elapsed = 999;
  assert.equal(starsFor(sloppy, parFor(scene)), 1);
  assert.equal(starsFor(createRun(scene), parFor(scene)), 0);
});
test('four endings graded on total stars', () => {
  assert.equal(endingFor(42).title, 'Ringmaster of Both Rings');
  assert.equal(endingFor(30).title, 'Chief Inspector of Illusions');
  assert.equal(endingFor(20).title, 'Friend of the Troupe');
  assert.equal(endingFor(3).title, 'The Audience Member Who Stayed');
});

// ---- modes ----
test('daily is deterministic per date and varies across dates', () => {
  const a = dailyFor('2026-12-16'), b = dailyFor('2026-12-16');
  assert.equal(a.scene.id, b.scene.id);
  assert.equal(a.seed, b.seed);
  const seen = new Set();
  for (let i = 1; i <= 28; i++) seen.add(dailyFor(`2026-12-${String(i).padStart(2, '0')}`).scene.id);
  assert.ok(seen.size >= 6, `only ${seen.size} distinct daily scenes in a month`);
});
test('blitz order is a full permutation; bonuses scale with diffs', () => {
  const order = blitzOrder(1234);
  assert.equal(order.length, SCENES.length);
  assert.deepEqual([...order].sort((a, b) => a - b), SCENES.map((_, i) => i));
  assert.ok(BLITZ_START >= 60);
  assert.ok(blitzBonus(SCENES.at(-1)) > blitzBonus(SCENES[0]));
});
test('seeded rng is deterministic and bounded', () => {
  const r1 = rng(7), r2 = rng(7);
  for (let i = 0; i < 100; i++) {
    const v = r1();
    assert.equal(v, r2());
    assert.ok(v >= 0 && v < 1);
  }
  assert.notEqual(hashSeed('a'), hashSeed('b'));
});

// ---- save / progression ----
test('recordClear unlocks, keeps best stars, fills the journal', () => {
  const save = freshSave();
  assert.equal(save.unlocked, 1);
  recordClear(save, 0, 2, SCENES[0].diffs.map((d) => d.type));
  assert.equal(save.unlocked, 2);
  recordClear(save, 0, 1, []);
  assert.equal(save.stars[SCENES[0].id], 2, 'best stars kept');
  assert.ok(save.journal.vanish >= 1);
  assert.equal(totalStars(save), 2);
  assert.equal(save.ending, null);
});
test('clearing all 14 scenes sets an ending; journal can complete', () => {
  const save = freshSave();
  SCENES.forEach((scene, i) => recordClear(save, i, 3, scene.diffs.map((d) => d.type)));
  assert.equal(totalStars(save), 42);
  assert.equal(save.ending, 'Ringmaster of Both Rings');
  assert.ok(journalComplete(save));
  assert.equal(save.unlocked, SCENES.length);
});
test('save survives a JSON round-trip (localStorage shape)', () => {
  const save = freshSave();
  recordClear(save, 0, 3, ['vanish', 'colour']);
  save.daily['2026-12-16'] = { score: 500, stars: 3, mistakes: 0, seconds: 60 };
  const back = JSON.parse(JSON.stringify(save));
  assert.deepEqual(back, save);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
