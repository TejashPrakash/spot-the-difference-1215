// Procedural scenes in 1120x840 coordinates. buildScene(rng, themeKey) lays out
// ~26-34 elements for a theme; drawScene paints sky, ground, then elements in
// y order (painter's algorithm). The right panel is the same scene with a few
// elements mutated (see diffs.js), drawn by this same code path.

import { mulberry32, randRange, randInt, pick } from "./rng.js";

export const VIEW_W = 1120;
export const VIEW_H = 840;

export const THEMES = {
  harbor:   { name: "Harbor Market",    skyTop: "#79c7f2", skyBottom: "#dff3ff", ground: "#d9b77c", groundY: 615 },
  garden:   { name: "Garden Festival",  skyTop: "#5a4a8a", skyBottom: "#f2a65a", ground: "#5f9e4d", groundY: 550 },
  workshop: { name: "Night Workshop",   skyTop: "#101a33", skyBottom: "#54679c", ground: "#767b9c", groundY: 615 },
  skyPier:  { name: "Sky Pier Sunset",  skyTop: "#5a5aa8", skyBottom: "#ffb26b", ground: "#9a6a44", groundY: 640 },
  mountain: { name: "Mountain Village", skyTop: "#6aa8e8", skyBottom: "#dff0ff", ground: "#7fae5a", groundY: 600 },
  neon:     { name: "Neon Rain Street", skyTop: "#0d0d26", skyBottom: "#3a2160", ground: "#454a68", groundY: 620 },
};

const HARBOR_COLORS = ["#e4572e", "#f2a03d", "#2e8b57", "#457b9d", "#c33c5e", "#7a5c2e"];
const GARDEN_COLORS = ["#ff5d8f", "#ffb84d", "#7bd389", "#5bc0eb", "#c77dff", "#ff8f3d"];
const NIGHT_COLORS = ["#ffd166", "#ef476f", "#06d6a0", "#118ab2", "#f78c6b"];
const PIER_COLORS = ["#ff8f3d", "#ff5d8f", "#ffd166", "#5bc0eb", "#7bd389", "#c77dff"];
const MOUNTAIN_COLORS = ["#e4572e", "#f2a03d", "#2e8b57", "#457b9d", "#c33c5e", "#f5b942"];
const NEON_COLORS = ["#ff4fd8", "#37e0ff", "#ffe93f", "#06d6a0", "#ff8f3d", "#c77dff"];

// Click-center of an element: sky/air kinds sit at their y, ground kinds are
// lifted toward their visual mass (approx y-30*s, tuned per kind so the ring
// lands on the part of the element a player would click).
const LIFT = {
  tree: 62, house: 42, gearSign: 42, lamp: 62, sign: 36, stall: 38, person: 32,
  crateStack: 22, barrel: 18, bush: 14, cat: 12, flowers: 10, boat: 20,
  blanket: 6, hill: 14, sea: -70,
};
const SKY_KINDS = new Set(["sun", "moon", "cloud", "bird", "stars", "balloon", "kite", "lantern"]);
export function elementCenter(el) {
  if (el.kind === "bunting") return { x: el.x, y: el.y + 30 * el.s };
  if (SKY_KINDS.has(el.kind)) return { x: el.x, y: el.y };
  return { x: el.x, y: el.y - (LIFT[el.kind] ?? 20) * el.s };
}

// Small diffable elements are drawn bigger so every difference reads at a glance.
const BIG = { kite: 1.5, bird: 1.5, balloon: 1.5, cat: 1.5, person: 1.5, flowers: 1.45 };

function harborElements(rng, gy) {
  const C = () => pick(rng, HARBOR_COLORS);
  const out = [];
  const add = (kind, x, y, o = {}) => out.push({
    kind, x: x + (o.noJitter ? 0 : randRange(rng, -16, 16)), y: y + (o.noJitter ? 0 : randRange(rng, -8, 8)),
    s: (o.s ?? 2) * (BIG[kind] ?? 1), color: o.color ?? C(), color2: o.color2 ?? "#ffffff",
    flip: o.flip ?? 1, lit: o.lit ?? false, n: o.n ?? 3, seed: randInt(rng, 1, 1e9),
  });
  add("sun", 945, 128, { s: 2.2, color: "#ffd94d", noJitter: true });
  add("cloud", 230, 112, { s: 2.6, color: "#ffffff" });
  add("cloud", 550, 84, { s: 2, color: "#ffffff" });
  add("cloud", 790, 176, { s: 1.8, color: "#ffffff" });
  add("bird", 320, 190, { s: 1.9, color: "#33404f" });
  add("bird", 440, 150, { s: 1.5, color: "#33404f" });
  add("bird", 690, 128, { s: 1.7, color: "#33404f" });
  add("bunting", 560, 148, { s: 2.6, color: "#e4572e", color2: "#ffffff", noJitter: true });
  add("sea", 560, gy - 140, { color: "#3d8bba", noJitter: true });
  add("skyline", 560, gy - 138, { color: "#8fb6d9", noJitter: true });
  add("boat", 215, gy - 52, { s: 2.1, color2: "#ffffff" });
  add("boat", 885, gy - 66, { s: 1.8, color: "#2e6b8a", color2: "#ffd94d", flip: -1 });
  add("person", 835, gy + 200, { s: 1.9, flip: -1, color2: C() });
  add("lantern", 360, 270, { s: 1.9, lit: false });
  add("lantern", 765, 255, { s: 1.7, lit: false });
  add("stall", 265, gy + 160, { s: 2.3, color2: "#ffffff" });
  add("stall", 645, gy + 172, { s: 2.1, flip: -1, color2: "#ffffff" });
  add("crateStack", 465, gy + 190, { s: 2, color: "#b07d45", n: 3 });
  add("crateStack", 985, gy + 180, { s: 1.9, color: "#b07d45", n: 2 });
  add("barrel", 395, gy + 198, { s: 2, n: 1 });
  add("barrel", 835, gy + 192, { s: 1.9, n: 2 });
  add("lamp", 118, gy + 182, { s: 2, color: "#ffd166", lit: false, noJitter: true });
  add("lamp", 1045, gy + 190, { s: 1.9, color: "#ffd166", lit: false, noJitter: true });
  add("bush", 88, gy + 150, { s: 2, color: "#5d9151" });
  add("bush", 765, gy + 158, { s: 1.8, color: "#4d7c47" });
  add("person", 540, gy + 192, { s: 2.1, color2: C() });
  add("person", 725, gy + 198, { s: 1.95, flip: -1, color2: C() });
  add("cat", 348, gy + 186, { s: 2, color: "#3a3f4a" });
  add("flowers", 560, gy + 182, { s: 2, n: 7 });
  add("blanket", 915, gy + 205, { s: 2.1, color2: "#ffffff" });
  return out;
}

function gardenElements(rng, gy) {
  const C = () => pick(rng, GARDEN_COLORS);
  const out = [];
  const add = (kind, x, y, o = {}) => out.push({
    kind, x: x + (o.noJitter ? 0 : randRange(rng, -16, 16)), y: y + (o.noJitter ? 0 : randRange(rng, -8, 8)),
    s: (o.s ?? 2) * (BIG[kind] ?? 1), color: o.color ?? C(), color2: o.color2 ?? "#ffffff",
    flip: o.flip ?? 1, lit: o.lit ?? false, n: o.n ?? 3, seed: randInt(rng, 1, 1e9),
  });
  add("sun", 138, 305, { s: 2.5, color: "#ffb84d", noJitter: true });
  add("cloud", 350, 120, { s: 2.4, color: "#ffd9b0", noJitter: true });
  add("cloud", 655, 92, { s: 2, color: "#ffe3c4", noJitter: true });
  add("cloud", 925, 152, { s: 1.9, color: "#ffd9b0", noJitter: true });
  add("hill", 255, gy - 18, { s: 3.2, color: "#4d7c47", noJitter: true });
  add("hill", 855, gy - 4, { s: 2.8, color: "#5d9151", noJitter: true });
  add("bunting", 560, 168, { s: 2.6, color: "#ff5d8f", color2: "#ffffff", noJitter: true });
  add("bird", 478, 185, { s: 1.7, color: "#3a2c4a" });
  add("bird", 762, 142, { s: 1.5, color: "#3a2c4a" });
  add("balloon", 302, 292, { s: 2, color2: "#ffffff" });
  add("balloon", 882, 222, { s: 1.8, color2: "#ffffff" });
  add("kite", 645, 242, { s: 2, color2: "#ffffff" });
  add("lantern", 348, 322, { s: 1.9, lit: true });
  add("lantern", 772, 302, { s: 1.7, lit: true });
  add("tree", 152, gy + 148, { s: 2.4, color: "#3f7d3a", color2: "#ffb84d", n: 5 });
  add("tree", 522, gy + 118, { s: 2.1, color: "#4c8a42", color2: "#ff8fab", n: 6 });
  add("tree", 968, gy + 158, { s: 2.3, color: "#3f7d3a", color2: "#ffb84d", n: 4, flip: -1 });
  add("house", 802, gy + 92, { s: 2.2, color: "#8a6a8f", color2: "#4a3550", lit: true, n: 3 });
  add("bush", 302, gy + 188, { s: 2, color: "#3f7d3a" });
  add("bush", 690, gy + 200, { s: 1.9, color: "#356b31" });
  add("bush", 1022, gy + 214, { s: 2, color: "#3f7d3a" });
  add("flowers", 222, gy + 232, { s: 2, n: 8 });
  add("flowers", 622, gy + 242, { s: 2, n: 9 });
  add("flowers", 905, gy + 222, { s: 1.9, n: 7 });
  add("blanket", 432, gy + 240, { s: 2.2, color2: "#ffffff" });
  add("person", 478, gy + 248, { s: 2, color2: C() });
  add("sign", 758, gy + 240, { s: 2, color2: "#4a3550", lit: true });
  add("cat", 558, gy + 262, { s: 2, color: "#5a4632", flip: -1 });
  add("lamp", 92, gy + 208, { s: 2, color: "#ffd166", lit: true, noJitter: true });
  return out;
}

function workshopElements(rng, gy) {
  const C = () => pick(rng, NIGHT_COLORS);
  const out = [];
  const add = (kind, x, y, o = {}) => out.push({
    kind, x: x + (o.noJitter ? 0 : randRange(rng, -14, 14)), y: y + (o.noJitter ? 0 : randRange(rng, -6, 6)),
    s: (o.s ?? 2) * (BIG[kind] ?? 1), color: o.color ?? C(), color2: o.color2 ?? "#ffffff",
    flip: o.flip ?? 1, lit: o.lit ?? false, n: o.n ?? 3, seed: randInt(rng, 1, 1e9),
  });
  add("stars", 560, 0, { color: "#dfe9ff", noJitter: true });
  add("moon", 962, 132, { s: 2.2, color: "#f4ead2", noJitter: true });
  add("cloud", 298, 118, { s: 2.4, color: "#24304d", noJitter: true });
  add("cloud", 688, 92, { s: 1.9, color: "#1d2742", noJitter: true });
  add("bird", 382, 182, { s: 1.7, color: "#0d1220" });
  add("skyline", 560, gy - 96, { color: "#232c47", noJitter: true });
  add("house", 172, gy + 38, { s: 2.3, color: "#6b5b73", color2: "#3d3448", lit: true, n: 3 });
  add("house", 432, gy + 52, { s: 2.5, color: "#59697f", color2: "#2f3a4d", lit: false, n: 4 });
  add("house", 702, gy + 42, { s: 2.2, color: "#74604f", color2: "#453627", lit: true, n: 3 });
  add("gearSign", 962, gy + 68, { s: 2.2, color: "#2f3a4d", color2: "#ffd166", lit: false });
  add("sign", 302, gy + 142, { s: 2, color2: "#2f3a4d", lit: false });
  add("sign", 822, gy + 152, { s: 1.9, color2: "#2f3a4d", lit: true });
  add("lantern", 252, 308, { s: 1.9, lit: true });
  add("lantern", 562, 262, { s: 1.7, lit: true });
  add("lantern", 882, 326, { s: 1.8, lit: true });
  add("lamp", 118, gy + 182, { s: 2, color: "#ffd166", lit: true, noJitter: true });
  add("lamp", 1042, gy + 188, { s: 1.9, color: "#ffd166", lit: true, noJitter: true });
  add("crateStack", 212, gy + 202, { s: 2, color: "#7a5c3e", n: 3 });
  add("crateStack", 622, gy + 196, { s: 1.9, color: "#7a5c3e", n: 2 });
  add("barrel", 522, gy + 208, { s: 2, n: 2 });
  add("barrel", 902, gy + 204, { s: 1.9, n: 1 });
  add("person", 382, gy + 196, { s: 2, color2: "#1c1f26" });
  add("person", 742, gy + 202, { s: 1.9, flip: -1, color2: "#1c1f26" });
  add("barrel", 472, gy + 194, { s: 2, color: "#7a5c3e", n: 2 });
  add("crateStack", 982, gy + 190, { s: 1.9, color: "#7a5c3e", n: 2 });
  add("bush", 1052, gy + 152, { s: 1.9, color: "#2c4a3a" });
  add("flowers", 562, gy + 182, { s: 1.9, color: "#ef476f", n: 6 });
  return out;
}

function skyPierElements(rng, gy) {
  const C = () => pick(rng, PIER_COLORS);
  const out = [];
  const add = (kind, x, y, o = {}) => out.push({
    kind, x: x + (o.noJitter ? 0 : randRange(rng, -16, 16)), y: y + (o.noJitter ? 0 : randRange(rng, -8, 8)),
    s: (o.s ?? 2) * (BIG[kind] ?? 1), color: o.color ?? C(), color2: o.color2 ?? "#ffffff",
    flip: o.flip ?? 1, lit: o.lit ?? false, n: o.n ?? 3, seed: randInt(rng, 1, 1e9),
  });
  add("sun", 170, 300, { s: 2.6, color: "#ffd166", noJitter: true });
  add("cloud", 420, 110, { s: 2.5, color: "#ffd9c0", noJitter: true });
  add("cloud", 700, 85, { s: 2.1, color: "#ffe3d0", noJitter: true });
  add("cloud", 950, 170, { s: 1.9, color: "#ffd9c0", noJitter: true });
  add("bird", 300, 180, { s: 1.8, color: "#4a3550" });
  add("bird", 520, 150, { s: 1.5, color: "#4a3550" });
  add("bird", 830, 140, { s: 1.7, color: "#4a3550" });
  add("bunting", 560, 150, { s: 2.6, color: "#ff5d8f", color2: "#ffffff", noJitter: true });
  add("balloon", 430, 250, { s: 1.9, color2: "#ffffff" });
  add("kite", 720, 210, { s: 1.9, color2: "#ffffff" });
  add("kite", 980, 320, { s: 1.7, color2: "#ffffff" });
  add("lantern", 350, 340, { s: 1.9, lit: true });
  add("lantern", 820, 330, { s: 1.8, lit: true });
  add("sea", 560, gy - 180, { color: "#2e7fa8", noJitter: true });
  add("skyline", 560, gy - 178, { color: "#8a7aa8", noJitter: true });
  add("boat", 210, gy - 85, { s: 2.1, color2: "#ffffff" });
  add("boat", 540, gy - 60, { s: 1.9, flip: -1, color2: "#ffd166" });
  add("boat", 890, gy - 92, { s: 1.8, color: "#c2503c", color2: "#ffd166", flip: -1 });
  add("stall", 265, gy + 158, { s: 2.3, color2: "#ffffff" });
  add("stall", 665, gy + 168, { s: 2.1, flip: -1, color2: "#ffffff" });
  add("sign", 455, gy + 140, { s: 2, color2: "#3a2c1c", lit: true });
  add("lamp", 110, gy + 178, { s: 2, color: "#ffd166", lit: true, noJitter: true });
  add("lamp", 1025, gy + 182, { s: 1.9, color: "#ffd166", lit: true, noJitter: true });
  add("crateStack", 480, gy + 175, { s: 2, color: "#8a5a33", n: 3 });
  add("crateStack", 975, gy + 165, { s: 1.9, color: "#8a5a33", n: 2 });
  add("barrel", 390, gy + 170, { s: 2, n: 1 });
  add("barrel", 845, gy + 162, { s: 1.9, n: 2 });
  add("bush", 95, gy + 140, { s: 2, color: "#4d7c47" });
  add("bush", 770, gy + 150, { s: 1.9, color: "#3f7d3a" });
  add("person", 545, gy + 188, { s: 2.1, color2: C() });
  add("person", 735, gy + 194, { s: 1.95, flip: -1, color2: C() });
  add("person", 345, gy + 168, { s: 2, color2: C() });
  add("flowers", 600, gy + 158, { s: 2, n: 8 });
  return out;
}

function mountainElements(rng, gy) {
  const C = () => pick(rng, MOUNTAIN_COLORS);
  const out = [];
  const add = (kind, x, y, o = {}) => out.push({
    kind, x: x + (o.noJitter ? 0 : randRange(rng, -16, 16)), y: y + (o.noJitter ? 0 : randRange(rng, -8, 8)),
    s: (o.s ?? 2) * (BIG[kind] ?? 1), color: o.color ?? C(), color2: o.color2 ?? "#ffffff",
    flip: o.flip ?? 1, lit: o.lit ?? false, n: o.n ?? 3, seed: randInt(rng, 1, 1e9),
  });
  add("sun", 955, 125, { s: 2.2, color: "#ffd94d", noJitter: true });
  add("cloud", 240, 105, { s: 2.5, color: "#ffffff", noJitter: true });
  add("cloud", 560, 80, { s: 2, color: "#ffffff", noJitter: true });
  add("cloud", 800, 160, { s: 1.9, color: "#ffffff", noJitter: true });
  add("bird", 330, 175, { s: 1.8, color: "#33404f" });
  add("bird", 500, 140, { s: 1.5, color: "#33404f" });
  add("bird", 700, 120, { s: 1.7, color: "#33404f" });
  add("hill", 255, gy - 32, { s: 3.4, color: "#5d9151", noJitter: true });
  add("hill", 855, gy - 18, { s: 3.0, color: "#4d7c47", noJitter: true });
  add("bunting", 560, 160, { s: 2.6, color: "#2e8b57", color2: "#ffffff", noJitter: true });
  add("balloon", 300, 285, { s: 1.9, color2: "#ffffff" });
  add("lantern", 660, 235, { s: 1.9, color: "#ffca6a", lit: true });
  add("tree", 145, gy + 125, { s: 2.4, color: "#3f7d3a", color2: "#ffb84d", n: 5 });
  add("tree", 435, gy + 100, { s: 2.1, color: "#4c8a42", color2: "#ff8fab", n: 6 });
  add("tree", 705, gy + 135, { s: 2.3, color: "#3f7d3a", color2: "#ffb84d", n: 4, flip: -1 });
  add("tree", 1015, gy + 110, { s: 2.2, color: "#356b31", color2: "#f5b942", n: 5 });
  add("house", 260, gy + 62, { s: 2.3, color: "#8a6a5a", color2: "#4a3550", lit: true, n: 3 });
  add("house", 565, gy + 75, { s: 2.5, color: "#6a7a8f", color2: "#33404f", lit: false, n: 4 });
  add("house", 875, gy + 65, { s: 2.2, color: "#7a5c6a", color2: "#453627", lit: true, n: 3 });
  add("lamp", 95, gy + 170, { s: 2, color: "#ffd166", lit: true, noJitter: true });
  add("lamp", 1025, gy + 175, { s: 1.9, color: "#ffd166", lit: true, noJitter: true });
  add("sign", 470, gy + 140, { s: 2, color2: "#33404f", lit: false });
  add("bush", 300, gy + 185, { s: 2, color: "#3f7d3a" });
  add("bush", 650, gy + 200, { s: 1.9, color: "#356b31" });
  add("bush", 985, gy + 195, { s: 2, color: "#3f7d3a" });
  add("flowers", 210, gy + 200, { s: 2, n: 8 });
  add("flowers", 560, gy + 195, { s: 2, n: 9 });
  add("flowers", 880, gy + 205, { s: 1.9, n: 7 });
  add("person", 385, gy + 200, { s: 2, color2: C() });
  add("bush", 760, gy + 205, { s: 1.9, color: "#356b31" });
  add("flowers", 615, gy + 195, { s: 2, n: 7 });
  add("barrel", 505, gy + 205, { s: 2, n: 2 });
  add("crateStack", 935, gy + 198, { s: 2, color: "#8a5a33", n: 3 });
  return out;
}

function neonElements(rng, gy) {
  const C = () => pick(rng, NEON_COLORS);
  const out = [];
  const add = (kind, x, y, o = {}) => out.push({
    kind, x: x + (o.noJitter ? 0 : randRange(rng, -14, 14)), y: y + (o.noJitter ? 0 : randRange(rng, -6, 6)),
    s: (o.s ?? 2) * (BIG[kind] ?? 1), color: o.color ?? C(), color2: o.color2 ?? "#ffffff",
    flip: o.flip ?? 1, lit: o.lit ?? false, n: o.n ?? 3, seed: randInt(rng, 1, 1e9),
  });
  add("stars", 560, 0, { color: "#dfe9ff", noJitter: true });
  add("moon", 155, 115, { s: 2, color: "#f4ead2", noJitter: true });
  add("cloud", 620, 95, { s: 2.2, color: "#1e1e3e", noJitter: true });
  add("bird", 420, 175, { s: 1.7, color: "#0a0a18" });
  add("skyline", 560, gy - 100, { color: "#14142c", noJitter: true });
  add("house", 185, gy + 42, { s: 2.3, color: "#3a3350", color2: "#241f38", lit: true, n: 3 });
  add("house", 455, gy + 55, { s: 2.5, color: "#2f3a55", color2: "#1c2438", lit: false, n: 4 });
  add("house", 735, gy + 45, { s: 2.2, color: "#46304a", color2: "#2c1e33", lit: true, n: 3 });
  add("gearSign", 1005, gy + 65, { s: 2.2, color: "#241f3a", color2: "#37e0ff", lit: true });
  add("sign", 305, gy + 148, { s: 2, color: "#ff4fd8", color2: "#2a0a24", lit: true });
  add("sign", 625, gy + 158, { s: 1.95, color: "#37e0ff", color2: "#0a2432", lit: true });
  add("sign", 905, gy + 140, { s: 1.9, color: "#ffe93f", color2: "#2c280a", lit: false });
  add("lantern", 255, 305, { s: 1.9, color: "#ff5da2", lit: true });
  add("lantern", 565, 262, { s: 1.7, color: "#ffb84d", lit: true });
  add("lantern", 880, 318, { s: 1.8, color: "#37e0ff", lit: true });
  add("lamp", 115, gy + 180, { s: 2, color: "#ffd166", lit: true, noJitter: true });
  add("lamp", 1028, gy + 185, { s: 1.9, color: "#ffd166", lit: true, noJitter: true });
  add("crateStack", 215, gy + 188, { s: 2, color: "#5a4a3a", n: 3 });
  add("crateStack", 655, gy + 195, { s: 1.9, color: "#5a4a3a", n: 2 });
  add("barrel", 520, gy + 185, { s: 2, color: "#37e0ff", n: 2 });
  add("barrel", 850, gy + 192, { s: 1.9, color: "#ff4fd8", n: 1 });
  add("person", 385, gy + 195, { s: 2, color2: "#14142c" });
  add("person", 745, gy + 200, { s: 1.9, flip: -1, color2: "#14142c" });
  add("person", 555, gy + 200, { s: 1.85, flip: -1, color2: "#14142c" });
  add("cat", 495, gy + 180, { s: 2, color: "#1c1f26" });
  add("cat", 968, gy + 175, { s: 1.9, color: "#2c2f38", flip: -1 });
  add("bush", 95, gy + 150, { s: 1.9, color: "#24403a" });
  add("flowers", 640, gy + 170, { s: 1.9, color: "#ff4fd8", n: 6 });
  return out;
}

export function buildScene(rng, themeKey) {
  const theme = THEMES[themeKey] ?? THEMES.harbor;
  const key = THEMES[themeKey] ? themeKey : "harbor";
  const elements = key === "harbor" ? harborElements(rng, theme.groundY)
    : key === "garden" ? gardenElements(rng, theme.groundY)
    : key === "workshop" ? workshopElements(rng, theme.groundY)
    : key === "skyPier" ? skyPierElements(rng, theme.groundY)
    : key === "mountain" ? mountainElements(rng, theme.groundY)
    : neonElements(rng, theme.groundY);
  return { theme: key, skyTop: theme.skyTop, skyBottom: theme.skyBottom, ground: theme.ground, groundY: theme.groundY, elements };
}

export function drawScene(ctx, scene) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, scene.skyTop);
  g.addColorStop(1, scene.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = scene.ground;
  ctx.fillRect(0, scene.groundY, VIEW_W, VIEW_H - scene.groundY);
  if (scene.theme === "workshop" || scene.theme === "neon") {
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(0, scene.groundY, VIEW_W, 6);
  }
  // Kites fly in front of everything (never clipped by skyline houses).
  const sorted = scene.elements.slice().sort(
    (a, b) => (a.y + (a.kind === "kite" ? 10000 : 0)) - (b.y + (b.kind === "kite" ? 10000 : 0))
  );
  for (const e of sorted) drawElement(ctx, e, scene);
}

export function drawElement(ctx, e, scene) {
  const fn = DRAWERS[e.kind];
  if (fn) fn(ctx, e, scene);
}

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function rrect(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}
function withFlip(ctx, e, draw) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale((e.flip ?? 1) * e.s, e.s);
  draw();
  ctx.restore();
}

const DRAWERS = {
  sun(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    ctx.fillStyle = e.color;
    for (let i = 0; i < 8; i++) {
      ctx.save(); ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(6, -20); ctx.lineTo(-6, -20); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    circle(ctx, 0, 0, 21, e.color);
    circle(ctx, -5, -5, 12, "rgba(255,255,255,0.35)");
    ctx.restore();
  },
  moon(ctx, e) {
    circle(ctx, e.x, e.y, 22 * e.s, e.color);
    const r = mulberry32(e.seed);
    ctx.fillStyle = "rgba(160,150,120,0.5)";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(e.x + randRange(r, -24, 24), e.y + randRange(r, -24, 24), randRange(r, 4, 9) * (e.s / 2), 0, Math.PI * 2);
      ctx.fill();
    }
  },
  stars(ctx, e) {
    const r = mulberry32(e.seed);
    ctx.fillStyle = "#dfe9ff";
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.35 + r() * 0.6;
      ctx.beginPath(); ctx.arc(r() * VIEW_W, r() * 330, 1.4 + r() * 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
  cloud(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s); ctx.globalAlpha = 0.92;
    ellipse(ctx, 0, 0, 34, 15, e.color);
    ellipse(ctx, -20, 5, 22, 11, e.color);
    ellipse(ctx, 22, 5, 24, 12, e.color);
    ellipse(ctx, 2, -9, 22, 14, e.color);
    ctx.restore();
  },
  hill(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(-150, 60);
    ctx.quadraticCurveTo(-70, -52, 10, -34);
    ctx.quadraticCurveTo(90, -16, 150, 60);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  sea(ctx, e, scene) {
    const bottom = scene ? scene.groundY : VIEW_H;
    ctx.fillStyle = e.color;
    ctx.fillRect(0, e.y, VIEW_W, Math.max(0, bottom - e.y));
    const r = mulberry32(e.seed);
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 22; i++) {
      const x = r() * VIEW_W, y = e.y + 18 + r() * 95, w = 22 + r() * 30;
      ctx.beginPath(); ctx.arc(x, y, w / 2, Math.PI, 0); ctx.stroke();
    }
  },
  skyline(ctx, e) {
    const r = mulberry32(e.seed);
    ctx.fillStyle = e.color;
    let x = -10;
    while (x < VIEW_W + 10) {
      const w = 90 + r() * 100, h = 80 + r() * 120;
      ctx.fillRect(x, e.y - h, w, h + 12);
      ctx.beginPath();
      ctx.moveTo(x - 6, e.y - h); ctx.lineTo(x + w / 2, e.y - h - 30 - r() * 20); ctx.lineTo(x + w + 6, e.y - h);
      ctx.closePath(); ctx.fill();
      x += w + 12 + r() * 26;
    }
  },
  boat(ctx, e) {
    withFlip(ctx, e, () => {
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.moveTo(-44, 0); ctx.lineTo(44, 0); ctx.lineTo(32, 17); ctx.lineTo(-30, 17); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#5d3a22"; ctx.fillRect(-40, -4, 80, 5);
      ctx.strokeStyle = "#6b4a2a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -52); ctx.stroke();
      ctx.fillStyle = e.color2;
      ctx.beginPath(); ctx.moveTo(2, -50); ctx.lineTo(2, -10); ctx.lineTo(30, -10); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-2, -46); ctx.lineTo(-2, -12); ctx.lineTo(-24, -12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#e4572e";
      ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(14, -48); ctx.lineTo(0, -44); ctx.closePath(); ctx.fill();
    });
  },
  stall(ctx, e) {
    withFlip(ctx, e, () => {
      ctx.fillStyle = "#8a5a33";
      ctx.fillRect(-52, -8, 104, 34);
      ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(-52, 14, 104, 12);
      ctx.fillStyle = "#6b4a2a";
      ctx.fillRect(-56, -58, 6, 86); ctx.fillRect(50, -58, 6, 86);
      const cols = [e.color, e.color2];
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = cols[i % 2];
        ctx.beginPath();
        ctx.moveTo(-64 + i * 21.5, -52);
        ctx.lineTo(-42.5 + i * 21.5, -52);
        ctx.lineTo(-36 + i * 21.5, -74);
        ctx.lineTo(-57.5 + i * 21.5, -74);
        ctx.closePath(); ctx.fill();
      }
      const r = mulberry32(e.seed);
      const goods = ["#e4572e", "#f2a03d", "#7fb069", "#c33c5e", "#ffd94d"];
      for (let i = 0; i < 7; i++) circle(ctx, -42 + i * 14 + randRange(r, -2, 2), -14, 6.5, pick(r, goods));
      rrect(ctx, -16, -42, 32, 15, 3, "rgba(255,255,255,0.9)");
      ctx.fillStyle = "#333"; ctx.fillRect(-10, -36, 20, 3); ctx.fillRect(-10, -31, 14, 3);
    });
  },
  crateStack(ctx, e) {
    const positions = [[0, 0], [-52, -48], [50, -44], [0, -94], [-50, -92]].slice(0, Math.max(1, Math.min(5, e.n)));
    for (const [dx, dy] of positions) {
      const x = e.x + dx * e.s * 0.55, y = e.y + dy * e.s * 0.55, w = 62 * e.s * 0.55, h = 44 * e.s * 0.55;
      ctx.fillStyle = e.color; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + 3, y - h + 3); ctx.lineTo(x + w / 2 - 3, y - 3);
      ctx.moveTo(x + w / 2 - 3, y - h + 3); ctx.lineTo(x - w / 2 + 3, y - 3);
      ctx.stroke();
    }
  },
  barrel(ctx, e) {
    const n = Math.max(1, Math.min(3, e.n));
    for (let i = 0; i < n; i++) {
      const x = e.x + (i - (n - 1) / 2) * 56 * e.s * 0.55;
      ctx.save(); ctx.translate(x, e.y); ctx.scale(e.s, e.s);
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.moveTo(-13, -30);
      ctx.quadraticCurveTo(14, -24, 13, 0);
      ctx.quadraticCurveTo(14, 20, 10, 30);
      ctx.lineTo(-10, 30);
      ctx.quadraticCurveTo(-14, 20, -13, 0);
      ctx.quadraticCurveTo(-14, -24, -13, -30);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(-14, -20, 28, 4); ctx.fillRect(-13, 10, 26, 4);
      ctx.restore();
    }
  },
  tree(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale((e.flip ?? 1) * e.s, e.s);
    ctx.fillStyle = "#6b4a2a";
    ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(-3, -52); ctx.lineTo(3, -52); ctx.lineTo(7, 0); ctx.closePath(); ctx.fill();
    circle(ctx, 0, -72, 34, e.color);
    circle(ctx, -26, -52, 24, e.color);
    circle(ctx, 26, -54, 25, e.color);
    circle(ctx, 0, -88, 22, e.color);
    const r = mulberry32(e.seed);
    ctx.fillStyle = e.color2;
    for (let i = 0; i < e.n; i++) {
      ctx.beginPath(); ctx.arc(randRange(r, -38, 38), randRange(r, -96, -48), 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  },
  bush(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    circle(ctx, -16, -10, 15, e.color); circle(ctx, 4, -16, 19, e.color); circle(ctx, 22, -9, 14, e.color);
    ctx.restore();
  },
  flowers(ctx, e) {
    const r = mulberry32(e.seed);
    ctx.strokeStyle = "#3f7d3a"; ctx.lineWidth = 3.5;
    for (let i = 0; i < e.n; i++) {
      const x = e.x + randRange(r, -62, 62) * e.s * 0.72, y = e.y - randRange(r, 10, 28) * e.s * 0.72;
      const bx = e.x + randRange(r, -55, 55) * e.s * 0.72;
      ctx.beginPath(); ctx.moveTo(bx, e.y); ctx.lineTo(x, y); ctx.stroke();
      circle(ctx, x, y, 7.5 * e.s * 0.72, e.color);
      circle(ctx, x, y, 3.2 * e.s * 0.72, "#fff3b0");
    }
  },
  lamp(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    ctx.fillStyle = "#22262f"; ctx.fillRect(-3, -66, 6, 66);
    ctx.fillRect(-9, 0, 18, 5);
    if (e.lit) {
      const g = ctx.createRadialGradient(0, -72, 4, 0, -72, 46);
      g.addColorStop(0, "rgba(255,209,102,0.85)");
      g.addColorStop(1, "rgba(255,209,102,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -72, 46, 0, Math.PI * 2); ctx.fill();
    }
    rrect(ctx, -9, -84, 18, 22, 5, e.lit ? "#ffd166" : "#3a414e");
    ctx.fillStyle = "#22262f";
    ctx.beginPath(); ctx.moveTo(-12, -84); ctx.lineTo(0, -94); ctx.lineTo(12, -84); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  bunting(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    const w = 300, sag = 34;
    ctx.strokeStyle = "rgba(40,40,40,0.8)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(0, sag * 2, w / 2, 0); ctx.stroke();
    const cols = [e.color, e.color2];
    for (let i = 0; i < 11; i++) {
      const t = (i + 0.5) / 11;
      const x = (1 - t) * (1 - t) * (-w / 2) + t * t * (w / 2);
      const y = 2 * (1 - t) * t * sag;
      ctx.fillStyle = cols[i % 2];
      ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x + 12, y); ctx.lineTo(x, y + 23); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  },
  balloon(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    ellipse(ctx, 0, 0, 17, 21, e.color);
    ellipse(ctx, -6, -7, 6, 9, "rgba(255,255,255,0.45)");
    ctx.fillStyle = e.color;
    ctx.beginPath(); ctx.moveTo(-4, 20); ctx.lineTo(4, 20); ctx.lineTo(0, 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(50,50,50,0.7)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(8, 40, 0, 54); ctx.stroke();
    ctx.restore();
  },
  kite(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s); ctx.rotate(-0.12);
    ctx.fillStyle = e.color;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(17, 0); ctx.lineTo(0, 26); ctx.lineTo(-17, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = e.color2;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(17, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(60,60,60,0.7)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 26); ctx.moveTo(-17, 0); ctx.lineTo(17, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(10, 44, 2, 62); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = e.color2;
      ctx.beginPath(); ctx.moveTo(3 + i * 3, 38 + i * 11); ctx.lineTo(11 + i * 3, 42 + i * 11); ctx.lineTo(4 + i * 3, 46 + i * 11); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  },
  bird(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale((e.flip ?? 1) * e.s, e.s);
    ctx.strokeStyle = e.color; ctx.lineWidth = 3.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-15, 3); ctx.quadraticCurveTo(-7, -8, 0, 0); ctx.quadraticCurveTo(7, -8, 15, 3); ctx.stroke();
    ctx.restore();
  },
  person(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale((e.flip ?? 1) * e.s, e.s);
    ctx.fillStyle = "#3d3d4d";
    ctx.fillRect(-8, -18, 6, 18); ctx.fillRect(2, -18, 6, 18);
    rrect(ctx, -11, -40, 22, 24, 7, e.color);
    circle(ctx, 0, -48, 9, "#f2c79b");
    ctx.fillStyle = e.color2;
    ctx.beginPath(); ctx.moveTo(-12, -54); ctx.lineTo(0, -66); ctx.lineTo(12, -54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath(); ctx.arc(0, -57, 9, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = e.color; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(9, -34); ctx.lineTo(17, -24); ctx.stroke();
    ctx.restore();
  },
  cat(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale((e.flip ?? 1) * e.s, e.s);
    ctx.fillStyle = e.color;
    ellipse(ctx, 0, -7, 16, 10, e.color);
    circle(ctx, 12, -16, 8, e.color);
    ctx.beginPath(); ctx.moveTo(6, -21); ctx.lineTo(8, -28); ctx.lineTo(12, -22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(13, -22); ctx.lineTo(17, -28); ctx.lineTo(19, -21); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = e.color; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-14, -6); ctx.quadraticCurveTo(-24, -12, -20, -24); ctx.stroke();
    ctx.restore();
  },
  house(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    if (e.lit) {
      const g = ctx.createRadialGradient(0, -30, 6, 0, -30, 70);
      g.addColorStop(0, "rgba(255,209,102,0.20)");
      g.addColorStop(1, "rgba(255,209,102,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -30, 70, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = e.color; ctx.fillRect(-44, -58, 88, 58);
    ctx.fillStyle = e.color2;
    ctx.beginPath(); ctx.moveTo(-52, -58); ctx.lineTo(0, -86); ctx.lineTo(52, -58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2c2c38"; ctx.fillRect(-9, -30, 18, 30);
    const r = mulberry32(e.seed);
    for (let i = 0; i < e.n; i++) {
      const wx = -32 + (i % 3) * 26 + randRange(r, -3, 3);
      const wy = -48 + (i > 2 ? -18 : 0);
      ctx.fillStyle = e.lit ? "#ffd166" : "#39445c";
      ctx.fillRect(wx, wy, 15, 17);
      ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(wx, wy, 15, 17);
      ctx.beginPath(); ctx.moveTo(wx + 7.5, wy); ctx.lineTo(wx + 7.5, wy + 17); ctx.stroke();
    }
    ctx.restore();
  },
  sign(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    ctx.fillStyle = "#5d4a33"; ctx.fillRect(-3, -52, 6, 52);
    rrect(ctx, -26, -66, 52, 24, 5, e.lit ? "#ffd166" : e.color);
    ctx.fillStyle = e.color2;
    ctx.fillRect(-18, -57, 36, 5); ctx.fillRect(-18, -49, 26, 5);
    ctx.restore();
  },
  gearSign(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    ctx.fillStyle = "#5d4a33"; ctx.fillRect(-3, -6, 6, 6);
    rrect(ctx, -34, -78, 68, 72, 8, e.color);
    ctx.translate(0, -42);
    ctx.fillStyle = e.lit ? "#ffd166" : e.color2;
    if (e.lit) {
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
      g.addColorStop(0, "rgba(255,209,102,0.55)");
      g.addColorStop(1, "rgba(255,209,102,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd166";
    }
    for (let i = 0; i < 8; i++) {
      ctx.save(); ctx.rotate((i * Math.PI) / 4); ctx.fillRect(-4, -24, 8, 10); ctx.restore();
    }
    circle(ctx, 0, 0, 16, e.lit ? "#ffd166" : e.color2);
    circle(ctx, 0, 0, 7, e.color);
    ctx.restore();
  },
  lantern(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    ctx.strokeStyle = "rgba(60,50,40,0.8)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, -44); ctx.stroke();
    if (e.lit) {
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 40);
      g.addColorStop(0, "rgba(255,200,110,0.75)");
      g.addColorStop(1, "rgba(255,200,110,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
    }
    ellipse(ctx, 0, 0, 15, 18, e.lit ? "#ffca6a" : e.color);
    ctx.strokeStyle = "rgba(0,0,0,0.2)"; ctx.lineWidth = 1.6;
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(dx * 0.6, -17); ctx.quadraticCurveTo(dx, 0, dx * 0.6, 17); ctx.stroke(); }
    ctx.fillStyle = "#8a5a33"; ctx.fillRect(-7, -21, 14, 4); ctx.fillRect(-7, 17, 14, 4);
    ctx.beginPath(); ctx.moveTo(0, 21); ctx.lineTo(0, 28); ctx.stroke();
    ctx.restore();
  },
  blanket(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    ctx.fillStyle = e.color; ctx.fillRect(-44, -16, 88, 26);
    ctx.fillStyle = e.color2;
    for (let i = 0; i < 4; i++) ctx.fillRect(-44 + i * 22, -16, 10, 26);
    ctx.fillStyle = "rgba(0,0,0,0.15)"; ctx.fillRect(-44, -6, 88, 4);
    ctx.fillStyle = "#8a5a33"; ctx.fillRect(-8, -26, 20, 12);
    ctx.fillStyle = "#c9a86a"; ctx.fillRect(-8, -26, 20, 4);
    circle(ctx, -28, -12, 6, "#ffffff"); circle(ctx, 28, -12, 6, "#ffffff");
    ctx.restore();
  },
};
