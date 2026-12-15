// Difference planning: deep-clone the scene, then mutate `count` distinct
// elements in the clone (recolor, move, resize, remove, add, flip, lights,
// count), spaced at least 70px apart centre-to-centre, preferring a variety
// of mutation types. Each diff records the mutated element's NEW centre
// (the old centre for a removal) so a click in either panel can be tested
// against the same point.

import { randRange, randInt, pick } from "./rng.js";
import { elementCenter } from "./scenes.js";

const RECOLOR_PALETTE = ["#e4572e", "#f2a03d", "#2e8b57", "#457b9d", "#c33c5e", "#7bd389", "#ff5d8f", "#ffd166", "#06d6a0", "#118ab2", "#c77dff", "#f78c6b"];
const BACKGROUND_KINDS = new Set(["hill", "sea", "skyline", "stars", "bunting"]);
const MOVE_KINDS = new Set(["bird", "balloon", "kite", "cat", "person", "boat", "cloud", "barrel", "crateStack", "bush"]);
const RESIZE_KINDS = new Set(["tree", "bush", "crateStack", "barrel", "balloon", "cat", "person", "flowers", "house", "stall", "boat", "lamp", "lantern", "sign", "gearSign", "blanket", "sun", "moon", "cloud", "bird", "kite"]);
const REMOVE_KINDS = new Set(["bird", "balloon", "kite", "cat", "flowers", "lantern", "barrel", "person", "blanket", "bush", "tree", "lamp", "sign"]);
const FLIP_KINDS = new Set(["boat", "cat", "person", "tree", "stall", "kite"]);
const COUNT_KINDS = new Set(["crateStack", "barrel", "flowers"]);
const LIGHTS_KINDS = new Set(["lamp", "sign", "gearSign"]);
const ADD_KINDS = ["bird", "balloon", "kite", "flowers", "cat", "barrel", "lantern", "bush"];

const KIND_NAMES = {
  sun: "the sun", moon: "the moon", cloud: "the cloud", hill: "the hill",
  sea: "the sea", skyline: "the skyline", boat: "the boat",
  stall: "the market stall", crateStack: "the crate stack", barrel: "the barrel",
  tree: "the tree", bush: "the bush", flowers: "the flowers",
  lamp: "the street lamp", bunting: "the bunting flags", balloon: "the balloon",
  kite: "the kite", bird: "the bird", person: "the shopkeeper", cat: "the cat",
  house: "the house", sign: "the harbor sign", gearSign: "the workshop sign",
  lantern: "the lantern", blanket: "the picnic blanket", stars: "the stars",
};

function diffLabel(kind, type, grew = false, lit = false) {
  const noun = KIND_NAMES[kind] ?? "the detail";
  let verb;
  switch (type) {
    case "recolor": verb = "changed colour"; break;
    case "move": verb = "moved"; break;
    case "resize": verb = grew ? "grew bigger" : "shrank"; break;
    case "remove": verb = "vanished"; break;
    case "add": verb = "appeared"; break;
    case "count": verb = "changed count"; break;
    case "flip": verb = "flipped around"; break;
    case "lights": verb = lit ? "lit up" : "went dark"; break;
    default: verb = "changed";
  }
  return noun.charAt(0).toUpperCase() + noun.slice(1) + " " + verb;
}

function hitRadius(s) {
  return Math.max(34, Math.min(60, 34 + 12 * ((s ?? 1) - 1)));
}

function shuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = out[i]; out[i] = out[j]; out[j] = t;
  }
  return out;
}

function allowedTypes(el) {
  const types = [];
  const large = el.s >= 2.0; // flip/count/lights only read on large elements
  if (el.color) types.push("recolor");
  if (MOVE_KINDS.has(el.kind)) types.push("move");
  if (RESIZE_KINDS.has(el.kind)) types.push("resize");
  if (REMOVE_KINDS.has(el.kind)) types.push("remove");
  if (FLIP_KINDS.has(el.kind) && large) types.push("flip");
  if (COUNT_KINDS.has(el.kind) && large) types.push("count");
  if (LIGHTS_KINDS.has(el.kind) && large) types.push("lights");
  types.push("add");
  return types;
}

function inMargins(c) {
  return c.x >= 60 && c.x <= 1060 && c.y >= 60 && c.y <= 780;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Mutate `el` (a clone element) in place. Returns the new centre, or null
// when this mutation cannot be applied usefully (caller falls back).
function mutate(el, type, rng, chosenCenters) {
  const oldCenter = elementCenter(el);
  switch (type) {
    case "recolor": {
      const options = RECOLOR_PALETTE.filter((c) => c !== el.color);
      el.color = pick(rng, options);
      return elementCenter(el);
    }
    case "move": {
      for (let tries = 0; tries < 24; tries++) {
        const angle = rng() * Math.PI * 2;
        const d = randRange(rng, 80, 140);
        const nx = Math.min(1060, Math.max(60, el.x + Math.cos(angle) * d));
        const ny = Math.min(800, Math.max(70, el.y + Math.sin(angle) * d));
        const probe = { ...el, x: nx, y: ny };
        const c = elementCenter(probe);
        if (!inMargins(c)) continue;
        if (chosenCenters.some((o) => dist(o, c) < 70)) continue;
        if (dist(oldCenter, c) < 60) continue;
        el.x = nx; el.y = ny;
        return c;
      }
      return null;
    }
    case "resize": {
      el.s = el.s * (rng() < 0.5 ? 0.55 : 1.55);
      const c = elementCenter(el);
      return inMargins(c) ? c : oldCenter;
    }
    case "remove":
      return oldCenter;
    case "flip":
      el.flip = -(el.flip ?? 1);
      return elementCenter(el);
    case "lights":
      el.lit = !el.lit;
      return elementCenter(el);
    case "count": {
      let next;
      if (el.kind === "flowers") {
        next = el.n + (rng() < 0.5 ? -randInt(rng, 2, 3) : randInt(rng, 2, 3));
        next = Math.max(3, Math.min(12, next));
      } else if (el.kind === "barrel") {
        next = el.n === 1 ? randInt(rng, 2, 3) : 1;
      } else {
        next = el.n + (rng() < 0.5 ? -1 : 1);
        next = Math.max(1, Math.min(5, next));
        if (next === el.n) next = el.n === 5 ? 4 : el.n + 1;
      }
      if (next === el.n) return null;
      el.n = next;
      return elementCenter(el);
    }
    default:
      return null;
  }
}

function findAddSpot(sceneB, rng, chosenCenters, minDist = 70) {
  const kind = pick(rng, ADD_KINDS);
  const existing = sceneB.elements.map((e) => elementCenter(e));
  for (let tries = 0; tries < 50; tries++) {
    const skyKind = kind === "bird" || kind === "balloon" || kind === "kite" || kind === "lantern";
    const x = randRange(rng, 90, 1030);
    const y = skyKind ? randRange(rng, 90, 330) : randRange(rng, 680, 800);
    const probe = { kind, x, y, s: kind === "flowers" ? 2.8 : 1.9 };
    const c = elementCenter(probe);
    if (!inMargins(c)) continue;
    if (existing.some((o) => dist(o, c) < 65)) continue;
    if (chosenCenters.some((o) => dist(o, c) < minDist)) continue;
    const palette = kind === "flowers" ? ["#ff5d8f", "#ffd166", "#ef476f"]
      : kind === "bush" ? ["#3f7d3a", "#5d9151"]
      : kind === "cat" ? ["#3a3f4a", "#5a4632", "#23262f"]
      : kind === "lantern" ? ["#ffca6a", "#ef476f"]
      : kind === "barrel" ? ["#b07d45", "#7a5c3e"]
      : ["#e4572e", "#5bc0eb", "#ff5d8f"];
    return {
      kind, x, y, s: randRange(rng, 1.7, 2.1) * (kind === "bird" || kind === "balloon" || kind === "kite" || kind === "cat" || kind === "flowers" ? 1.5 : 1), color: pick(rng, palette),
      color2: "#ffffff", flip: rng() < 0.5 ? -1 : 1, lit: kind === "lantern",
      n: kind === "flowers" ? randInt(rng, 6, 9) : kind === "barrel" ? 1 : 3,
      seed: randInt(rng, 1, 1e9),
    };
  }
  return null;
}

// Consecutive finds with no wrong click build a streak: x1 base, x2 from the
// 3rd find in a row, x3 from the 5th.
export function streakMultiplier(streak) {
  return streak >= 5 ? 3 : streak >= 3 ? 2 : 1;
}

export function planDifferences(scene, rng, count) {
  // High counts (13/15) can crowd a greedy pass into a corner, so retry with
  // fresh candidate orderings (same rng stream: still fully deterministic)
  // and keep the fullest placement.
  let best = null;
  for (let attempt = 0; attempt < 16; attempt++) {
    const result = attemptPlacement(scene, rng, count, attempt);
    if (!best || result.diffs.length > best.diffs.length) best = result;
    if (result.diffs.length >= count) return result;
  }
  return best;
}

function attemptPlacement(scene, rng, count, attempt) {
  const sceneB = JSON.parse(JSON.stringify(scene));
  const diffs = [];
  const chosenCenters = [];
  const usedTypes = new Set();
  const usedEls = new Set();

  let candidates = sceneB.elements.filter(
    (e) => !BACKGROUND_KINDS.has(e.kind) && inMargins(elementCenter(e))
  );
  if (attempt === 0) {
    // Prefer larger elements as targets (stable sort keeps shuffled order
    // among equals); spacing and variety rules below are unchanged.
    candidates = shuffle(rng, candidates);
    candidates.sort((a, b) => b.s - a.s);
  } else if (attempt === 1) {
    candidates.sort((a, b) => b.s - a.s);
  } else {
    candidates = shuffle(rng, candidates);
  }

  function tryCandidate(el, minDist) {
    if (usedEls.has(el)) return false;
    const center = elementCenter(el);
    if (chosenCenters.some((o) => dist(o, center) < minDist)) return false;
    const types = shuffle(rng, allowedTypes(el));
    const ordered = [...types.filter((t) => !usedTypes.has(t)), ...types.filter((t) => usedTypes.has(t))];
    for (const type of ordered) {
      if (type === "add") {
        const extra = findAddSpot(sceneB, rng, chosenCenters, minDist);
        if (!extra) continue;
        sceneB.elements.push(extra);
        const c = elementCenter(extra);
        diffs.push({ x: c.x, y: c.y, type: "add", label: diffLabel(extra.kind, "add"), hitR: hitRadius(extra.s) });
        chosenCenters.push(c);
        usedTypes.add(type);
        usedEls.add(el);
        return true;
      }
      const snapshot = { ...el };
      const c = mutate(el, type, rng, chosenCenters);
      if (!c) { Object.assign(el, snapshot); continue; }
      // The mutated element's new centre must also respect the spacing floor.
      if (chosenCenters.some((o) => dist(o, c) < 70)) { Object.assign(el, snapshot); continue; }
      if (type === "remove") {
        const idx = sceneB.elements.indexOf(el);
        if (idx >= 0) sceneB.elements.splice(idx, 1);
      }
      diffs.push({
        x: c.x, y: c.y, type,
        label: diffLabel(el.kind, type, el.s > snapshot.s, el.lit),
        hitR: hitRadius(el.s),
      });
      chosenCenters.push(c);
      usedTypes.add(type);
      usedEls.add(el);
      return true;
    }
    return false;
  }

  for (const el of candidates) {
    if (diffs.length >= count) break;
    tryCandidate(el, 110);
  }
  // Relax spacing (floor 70px, never below) if the scene is crowded.
  for (const minDist of [90, 70]) {
    if (diffs.length >= count) break;
    for (const el of candidates) {
      if (diffs.length >= count) break;
      tryCandidate(el, minDist);
    }
  }
  return { sceneB, diffs };
}

export function clickHitsDiff(diff, x, y) {
  return Math.hypot(diff.x - x, diff.y - y) <= (diff.hitR ?? 32);
}
