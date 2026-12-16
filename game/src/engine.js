// Pure game logic for THE DOUBLE CIRCUS — no DOM, no canvas. The browser
// shell (main.js) and the Node test suite both drive this same code.
import { SCENES, FAMILIES, SUSPECTS } from './data.js';

export const PANEL_W = 600;
export const PANEL_H = 500;

// Hit radius per kind, as a multiple of the object's scale s. Big kinds
// (tent, wheel) are clicked on their body, not their whole silhouette.
const HIT = {
  tent: 0.85, wheel: 0.95, carousel: 0.9, cage: 0.9, car: 0.85, booth: 0.85,
  stage: 0.85, cannon: 0.8, tightrope: 0.35, bunting: 0.4, sign: 0.95,
};
export const hitRadius = (obj) => Math.max(30, obj.s * (HIT[obj.kind] ?? 0.95));

// Deterministic PRNG (mulberry32) — same seed, same dressing, every panel.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hashSeed = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

// The right ring: scene objects with every declared mutation applied.
export function mutatedObjects(scene) {
  const byId = new Map(scene.diffs.map((df) => [df.obj, df]));
  return scene.objects.map((obj) => {
    const df = byId.get(obj.id);
    return df ? { ...obj, ...df.patch } : { ...obj };
  }).filter((obj) => !obj.gone);
}

// Where a difference is clicked: the mutated spot, except a vanished object
// is clicked where it used to be (either ring).
export function diffPoint(scene, diff) {
  const obj = scene.objects.find((o) => o.id === diff.obj);
  const m = { ...obj, ...diff.patch };
  return diff.type === 'vanish' ? { x: obj.x, y: obj.y, r: hitRadius(obj) }
                              : { x: m.x, y: m.y, r: hitRadius(m) };
}

export function createRun(scene, mode = 'campaign', seed = 7) {
  return {
    sceneId: scene.id, mode, seed,
    diffs: scene.diffs.map((df) => ({ ...df, found: false, ...diffPoint(scene, df) })),
    foundCount: 0, mistakes: 0, hintsUsed: 0, hintsLeft: mode === 'zen' ? 99 : 3,
    score: 0, streak: 0, bestStreak: 0, elapsed: 0, over: false, won: false,
    hintStage: 0, hintTarget: null,
    accusation: null, // {suspectId, correct, points} — one per scene
  };
}

// A guess in panel coordinates (either ring — they share coordinates).
// Returns {result: 'found'|'wrong'|'repeat'|'over', diff?, points}
export function guess(run, x, y) {
  if (run.over) return { result: 'over', points: 0 };
  let best = null, bestDist = Infinity;
  for (const df of run.diffs) {
    const dist = Math.hypot(x - df.x, y - df.y);
    if (dist <= df.r && dist < bestDist) { best = df; bestDist = dist; }
  }
  if (best && !best.found) {
    best.found = true;
    run.foundCount++;
    run.streak++;
    run.bestStreak = Math.max(run.bestStreak, run.streak);
    const points = 100 + 25 * (run.streak - 1);
    run.score += points;
    if (run.foundCount === run.diffs.length) { run.over = true; run.won = true; }
    return { result: 'found', diff: best, points };
  }
  if (best && best.found) return { result: 'repeat', diff: best, points: 0 };
  run.mistakes++;
  run.streak = 0;
  const penalty = run.mode === 'zen' ? 0 : 40;
  run.score = Math.max(0, run.score - penalty);
  return { result: 'wrong', points: penalty ? -penalty : 0 };
}


// ---------- ACCUSE THE LIAR (the second verb) ----------
// Each suspect signs their tricks with a pair of families (see SUSPECTS).
// The culprit is the suspect whose signature covers the most differences in
// the scene; scene data guarantees a unique maximum, so the liar is always
// deducible from the evidence. Found differences tally as evidence.
export function signatureCounts(scene, diffs = scene.diffs) {
  const counts = {};
  for (const suspect of SUSPECTS) counts[suspect.id] = 0;
  for (const df of diffs) {
    const owner = SUSPECTS.find((su) => su.signature.includes(df.type));
    if (owner) counts[owner.id]++;
  }
  return counts;
}
export function culpritFor(scene) {
  const counts = signatureCounts(scene);
  return SUSPECTS.reduce((best, su) => (counts[su.id] > counts[best.id] ? su : best), SUSPECTS[0]);
}
// The three suspects presented in a scene: the culprit plus the two closest
// rivals, rotated by scene so the culprit is not always in the same seat.
export function suspectsFor(scene) {
  const counts = signatureCounts(scene);
  const ranked = [...SUSPECTS].sort((a, b) => counts[b.id] - counts[a.id]);
  const trio = ranked.slice(0, 3);
  const rot = hashSeed(scene.id) % 3;
  return [...trio.slice(rot), ...trio.slice(0, rot)];
}
// Evidence so far: signature tallies over the differences already found.
export function evidenceFor(run) {
  return signatureCounts(null, run.diffs.filter((df) => df.found));
}
export const ACCUSE_BASE = 200;      // correct accusation, all lies found
export const ACCUSE_EARLY = 25;      // extra per lie still unfound (the gamble)
export const ACCUSE_WRONG = 150;     // penalty for accusing an innocent
// Accuse once per scene, any time. Correct pays more the earlier you dare;
// wrong costs points (never in Zen). Returns null if already accused.
export function accuse(run, scene, suspectId) {
  if (run.accusation) return null;
  const correct = culpritFor(scene).id === suspectId;
  const unfound = run.diffs.length - run.foundCount;
  const points = correct ? ACCUSE_BASE + ACCUSE_EARLY * unfound
    : run.mode === 'zen' ? 0 : -ACCUSE_WRONG;
  run.score = Math.max(0, run.score + points);
  run.accusation = { suspectId, correct, points, unfoundAtAccusation: unfound };
  return run.accusation;
}

// Staged hints: 1st press names the trick family, 2nd narrows to a quadrant,
// 3rd rings the spot. Each stage costs points; Zen hints are free.
export function useHint(run) {
  if (run.over || run.hintsLeft <= 0) return null;
  const target = run.diffs.find((df) => !df.found);
  if (!target) return null;
  if (run.hintTarget !== target.obj) { run.hintTarget = target.obj; run.hintStage = 0; }
  run.hintStage = Math.min(3, run.hintStage + 1);
  if (run.hintStage === 3 || run.mode !== 'zen') run.hintsLeft--;
  run.hintsUsed++;
  const cost = run.mode === 'zen' ? 0 : 30 * run.hintStage;
  run.score = Math.max(0, run.score - cost);
  const quad = `${target.y < PANEL_H / 2 ? 'upper' : 'lower'} ${target.x < PANEL_W / 2 ? 'left' : 'right'}`;
  const text = run.hintStage === 1 ? `Look for ${FAMILIES[target.type].name.toLowerCase()}.`
    : run.hintStage === 2 ? `It hides in the ${quad} quarter.`
    : 'There — the ringed spot.';
  return { stage: run.hintStage, target, text, cost };
}

// Stars: clean and quick earns three. Zen always earns its stars gently.
export function starsFor(run, parSeconds) {
  if (!run.won) return 0;
  let stars = 1;
  if (run.mistakes <= 2 && run.hintsUsed <= 2) stars++;
  if (run.mistakes === 0 && run.hintsUsed === 0 && run.elapsed <= parSeconds) stars++;
  return stars;
}
export const parFor = (scene) => 45 + scene.diffs.length * 18;

// Campaign endings, graded on total stars across all 20 scenes (max 60).
export const ENDINGS = [
  { min: 51, title: 'Ringmaster of Both Rings', text: 'Every lie caught, every curtain lifted. The Double Circus folds its tents and follows YOU now.' },
  { min: 37, title: 'Chief Inspector of Illusions', text: 'The circus keeps its secrets from everyone except you. A brass key, a front-row seat, forever.' },
  { min: 20, title: 'Friend of the Troupe', text: 'You caught enough to earn the troupe’s respect — and a standing invitation to opening night.' },
  { min: 0,  title: 'The Audience Member Who Stayed', text: 'The tents come down, the lights go out, and some tricks stay tricks. The circus will return.' },
];
export const endingFor = (totalStars) => ENDINGS.find((e) => totalStars >= e.min);

// Daily: one scene + dressing seed derived from the calendar date.
export function dailyFor(dateStr) {
  const seed = hashSeed('double-circus-' + dateStr);
  return { scene: SCENES[seed % SCENES.length], seed };
}

// Blitz: a chain of scenes against one shared clock; each clear banks time.
export const BLITZ_START = 90;
export const blitzBonus = (scene) => 12 + scene.diffs.length * 2;
export function blitzOrder(seed) {
  const rand = rng(seed);
  const idx = SCENES.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

// Persistence shape (localStorage in the browser, plain object in tests).
export function freshSave() {
  return { stars: {}, unlocked: 1, journal: {}, daily: {}, blitzBest: 0, ending: null, unmasked: {} };
}
export function recordClear(save, sceneIndex, stars, foundTypes, accusedCorrectly = false) {
  const scene = SCENES[sceneIndex];
  save.stars[scene.id] = Math.max(save.stars[scene.id] ?? 0, stars);
  save.unlocked = Math.max(save.unlocked, Math.min(SCENES.length, sceneIndex + 2));
  for (const t of foundTypes) save.journal[t] = (save.journal[t] ?? 0) + 1;
  if (accusedCorrectly) { save.unmasked ??= {}; save.unmasked[scene.id] = true; }
  const total = Object.values(save.stars).reduce((a, b) => a + b, 0);
  if (Object.keys(save.stars).length === SCENES.length) save.ending = endingFor(total).title;
  return save;
}
export const totalStars = (save) => Object.values(save.stars).reduce((a, b) => a + b, 0);
export const totalUnmasked = (save) => Object.keys(save.unmasked ?? {}).length;
export const journalComplete = (save) => Object.keys(FAMILIES).every((t) => (save.journal[t] ?? 0) > 0);
