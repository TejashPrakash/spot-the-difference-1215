// Spot the Difference: three rounds over seeded canvas scenes. Click a
// difference in either panel to mark it on both; a wrong click costs 3
// seconds; hints pulse one unfound spot. ?shot=<mode> freezes the countdown
// at a readable moment for screenshots (see shots.js).

import { mulberry32 } from "./rng.js";
import { THEMES, buildScene, drawScene } from "./scenes.js";
import { planDifferences, clickHitsDiff, streakMultiplier } from "./diffs.js";
import { ensureAudio, setMuted, isMuted, playClick, playFind, playWrong, playWin, playLose, playClear, playTick, playHint } from "./sound.js";
import { parseShot } from "./shots.js";

const THEME_KEYS = ["harbor", "garden", "workshop", "skyPier", "mountain", "neon"];
const PILL_SHORT = ["HARBOR", "GARDEN", "WORKSHOP", "SKY PIER", "MOUNTAIN", "NEON"];
const ROUNDS = [
  { seed: 11, count: 5, time: 90 },
  { seed: 23, count: 7, time: 75 },
  { seed: 37, count: 9, time: 60 },
  { seed: 41, count: 11, time: 60 },
  { seed: 53, count: 13, time: 75 },
  { seed: 67, count: 15, time: 90 },
];
const BEST_KEY = "spotDiffBest";

const canvasA = document.getElementById("canvasA");
const canvasB = document.getElementById("canvasB");
const ctxA = canvasA.getContext("2d");
const ctxB = canvasB.getContext("2d");
const el = {
  timerLabel: document.getElementById("timerLabel"),
  timeBar: document.getElementById("timeBar"),
  foundCount: document.getElementById("foundCount"),
  streakPill: document.getElementById("streakPill"),
  foundBar: document.getElementById("foundBar"),
  scoreVal: document.getElementById("scoreVal"),
  hintBtn: document.getElementById("hintBtn"),
  hintLeft: document.getElementById("hintLeft"),
  soundBtn: document.getElementById("soundBtn"),
  restartBtn: document.getElementById("restartBtn"),
  roundPills: document.getElementById("roundPills"),
  stage: document.getElementById("stage"),
  message: document.getElementById("message"),
  banner: document.getElementById("banner"),
  bannerTitle: document.getElementById("bannerTitle"),
  bannerText: document.getElementById("bannerText"),
  bannerBtn: document.getElementById("bannerBtn"),
};

const state = {
  round: 0,
  sceneA: null,
  sceneB: null,
  diffs: [],
  found: new Set(),
  score: 0,
  timeLeft: 90,
  deadline: 0,
  hintsLeft: 3,
  streak: 0,
  roundStartScore: 0,
  ledger: [],
  mode: "play", // play | clear | done | timeup
  frozen: false, // shot mode: countdown frozen
  rings: [], // transient expanding rings {x,y,t0,life}
  particles: [], // burst dots {x,y,vx,vy,color,t0,life,size}
  confetti: [],
  wrongMarks: [], // red X flashes {x,y,side,t0,life}
  hintIndex: -1,
  hintUntil: 0,
  bannerAction: null,
  lastTickSecond: -1,
};

function bestScore() {
  try { return Number(localStorage.getItem(BEST_KEY) || 0) || 0; } catch { return 0; }
}
function saveBest() {
  if (state.score > bestScore()) {
    try { localStorage.setItem(BEST_KEY, String(state.score)); } catch { /* private mode */ }
  }
}

function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function setMessage(text, bad = false) {
  el.message.textContent = text;
  el.message.classList.toggle("bad", bad);
  el.message.classList.remove("pop");
  void el.message.offsetWidth;
  el.message.classList.add("pop");
}

function buildPills() {
  el.roundPills.innerHTML = ROUNDS
    .map((r, i) => `<span class="pill">${i + 1}. ${PILL_SHORT[i]} · ${r.count}</span>`)
    .join("");
}

function updateHud() {
  const total = state.diffs.length || ROUNDS[state.round].count;
  el.timerLabel.textContent = fmtTime(state.timeLeft);
  const low = state.timeLeft < 15;
  el.timerLabel.classList.toggle("low", low);
  el.timeBar.style.width = `${Math.max(0, Math.min(100, (state.timeLeft / ROUNDS[state.round].time) * 100))}%`;
  el.timeBar.classList.toggle("low", low);
  el.foundCount.textContent = `${total - state.found.size} LEFT`;
  const mult = streakMultiplier(state.streak);
  el.streakPill.classList.toggle("hidden", mult <= 1);
  if (mult > 1) el.streakPill.textContent = `STREAK x${mult}`;
  el.foundBar.style.width = `${total ? (state.found.size / total) * 100 : 0}%`;
  el.scoreVal.textContent = state.score.toLocaleString("en-US");
  el.hintLeft.textContent = state.hintsLeft;
  el.hintBtn.disabled = state.hintsLeft <= 0 || state.mode !== "play";
  [...el.roundPills.children].forEach((pill, i) => {
    pill.classList.toggle("on", i === state.round && state.mode !== "done");
    pill.classList.toggle("done", i < state.round || state.mode === "done");
  });
}

function showBanner(title, text, btnLabel, action) {
  el.bannerTitle.textContent = title;
  el.bannerText.textContent = text;
  el.bannerBtn.textContent = btnLabel;
  state.bannerAction = action;
  el.banner.classList.remove("hidden");
}
function hideBanner() {
  el.banner.classList.add("hidden");
  state.bannerAction = null;
}

// --- effects -------------------------------------------------------------
function spawnRing(x, y) {
  state.rings.push({ x, y, t0: performance.now(), life: 550 });
}
function spawnBurst(x, y) {
  const colors = ["#f5b942", "#57d58a", "#ffffff"];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const sp = 2 + Math.random() * 3.5;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
      color: colors[i % colors.length], t0: performance.now(),
      life: 650, size: 3 + Math.random() * 3,
    });
  }
}
function spawnConfetti() {
  const colors = ["#f5b942", "#ff5d8f", "#7bd389", "#5bc0eb", "#ff8f3d"];
  for (let i = 0; i < 70; i++) {
    state.confetti.push({
      x: Math.random() * 1120, y: -16 - Math.random() * 90,
      vx: (Math.random() - 0.5) * 1.6, vy: 2.2 + Math.random() * 2.6,
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      color: colors[i % colors.length], t0: performance.now(),
      life: 1900, size: 7 + Math.random() * 6,
    });
  }
}

function drawFoundMarker(ctx, x, y) {
  ctx.save();
  // Translucent gold ring (r27) with a thin mint inner ring: the changed
  // object stays visible inside the ring instead of being occluded by it.
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = "#141a10"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(x, y, 27, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#f5b82e"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, 27, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = "#7dffc4"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.stroke();
  // Green check badge (r16) OUTSIDE the ring, upper-right.
  ctx.globalAlpha = 1;
  const bx = x + 30, by = y - 30;
  ctx.fillStyle = "rgba(20,14,2,0.92)";
  ctx.beginPath(); ctx.arc(bx, by, 18.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3cb85e";
  ctx.beginPath(); ctx.arc(bx, by, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 19px sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("✓", bx, by + 1);
  ctx.restore();
}

function drawEffects(ctx, side, now) {
  // Expired transient effects are dropped here (both passes share the arrays;
  // a filter on the first pass is enough).
  if (side === "A") {
    state.rings = state.rings.filter((r) => now - r.t0 < r.life);
    state.particles = state.particles.filter((p) => now - p.t0 < p.life);
    state.confetti = state.confetti.filter((c) => now - c.t0 < c.life);
    state.wrongMarks = state.wrongMarks.filter((w) => now - w.t0 < w.life);
  }
  for (const r of state.rings) {
    const p = (now - r.t0) / r.life;
    ctx.save();
    ctx.globalAlpha = 1 - p * 0.7;
    ctx.strokeStyle = "#f5b82e"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(r.x, r.y, 14 + 38 * p, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  for (const p of state.particles) {
    const age = (now - p.t0) / 16.7; // frames at 60fps
    const k = Math.min(1, (now - p.t0) / p.life);
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * age, p.y + p.vy * age + age * age * 0.08, p.size * (1 - k * 0.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const c of state.confetti) {
    const k = Math.min(1, (now - c.t0) / c.life);
    const age = (now - c.t0) / 16.7;
    ctx.save();
    ctx.translate(c.x + c.vx * age, c.y + c.vy * age);
    ctx.rotate(c.rot + c.vr * age);
    ctx.globalAlpha = Math.min(1, 2 - k * 2);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 3, c.size, c.size * 0.66);
    ctx.restore();
  }
  for (const w of state.wrongMarks) {
    if (w.side !== side) continue;
    const k = Math.min(1, (now - w.t0) / w.life);
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = "#ff6b5e"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(w.x - 14, w.y - 14); ctx.lineTo(w.x + 14, w.y + 14);
    ctx.moveTo(w.x + 14, w.y - 14); ctx.lineTo(w.x - 14, w.y + 14);
    ctx.stroke();
    ctx.restore();
  }
  // Persistent found markers and the hint pulse, on both panels.
  for (const i of state.found) {
    const d = state.diffs[i];
    if (d) drawFoundMarker(ctx, d.x, d.y);
  }
  if (state.hintIndex >= 0 && !state.found.has(state.hintIndex) && now < state.hintUntil) {
    const d = state.diffs[state.hintIndex];
    if (d) {
      const pulse = 0.5 + 0.5 * Math.sin(now / 150);
      const r1 = 24 + pulse * 6, r2 = 36 + pulse * 8;
      ctx.save();
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -(now / 40) % 20;
      ctx.strokeStyle = "rgba(8,18,20,0.92)"; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(d.x, d.y, r1, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(d.x, d.y, r2, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#39e6c8"; ctx.lineWidth = 5;
      ctx.globalAlpha = 0.65 + pulse * 0.35;
      ctx.beginPath(); ctx.arc(d.x, d.y, r1, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.4 + pulse * 0.3;
      ctx.beginPath(); ctx.arc(d.x, d.y, r2, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
}

// --- game flow -----------------------------------------------------------
function firstUnfound() {
  for (let i = 0; i < state.diffs.length; i++) if (!state.found.has(i)) return i;
  return -1;
}

function markFound(i, { silent = false } = {}) {
  const diff = state.diffs[i];
  if (!diff || state.found.has(i)) return;
  state.found.add(i);
  state.streak += 1;
  state.score += 100 * streakMultiplier(state.streak);
  if (state.hintIndex === i) state.hintIndex = -1;
  if (!silent) {
    spawnRing(diff.x, diff.y);
    spawnBurst(diff.x, diff.y);
    playFind();
  }
  const remaining = state.diffs.length - state.found.size;
  if (!silent) {
    setMessage(`✓ ${diff.label ?? "Found one"} — ${remaining} to go`);
  }
  updateHud();
  if (!silent && remaining === 0) roundClear();
}

function ledgerText(bestOverride = null) {
  const lines = state.ledger
    .filter(Boolean)
    .map((e) => `${e.name} — ${e.found}/${e.total} · ${fmtTime(e.timeLeft)} left · +${e.points.toLocaleString("en-US")}`);
  const best = bestOverride ?? bestScore();
  lines.push(`TOTAL ${state.score.toLocaleString("en-US")} · Best ${best.toLocaleString("en-US")}`);
  return lines.join("\n");
}

function roundClear({ silent = false } = {}) {
  const bonus = Math.round(state.timeLeft) * 5;
  state.score += bonus;
  state.ledger[state.round] = {
    name: THEMES[THEME_KEYS[state.round]].name,
    found: state.found.size,
    total: state.diffs.length,
    timeLeft: state.timeLeft,
    points: state.score - state.roundStartScore,
  };
  saveBest();
  const last = state.round >= ROUNDS.length - 1;
  if (!silent) {
    playClear();
    spawnConfetti();
  }
  state.mode = "clear";
  showBanner(
    "Round clear!",
    `Time bonus +${bonus} · Score ${state.score.toLocaleString("en-US")} · Best ${bestScore().toLocaleString("en-US")}`,
    last ? "Finish" : "Next scene",
    () => { if (last) showFinal(); else startRound(state.round + 1); }
  );
  updateHud();
}

function showFinal() {
  state.mode = "done";
  saveBest();
  playWin();
  spawnConfetti();
  showBanner(
    "You spotted every difference!",
    ledgerText(),
    "Play again",
    () => restartAll()
  );
  updateHud();
}

function timeUp() {
  state.timeLeft = 0;
  state.mode = "timeup";
  playLose();
  updateHud();
  showBanner(
    "Time's up!",
    `You found ${state.found.size} of ${state.diffs.length} differences. Score ${state.score.toLocaleString("en-US")}`,
    "Retry scene",
    () => startRound(state.round)
  );
}

function startRound(i, seedOverride = null) {
  const cfg = ROUNDS[i];
  const themeKey = THEME_KEYS[i % THEME_KEYS.length];
  state.round = i;
  const rng = mulberry32((seedOverride ?? cfg.seed) * 1000 + i);
  state.sceneA = buildScene(rng, themeKey);
  const { sceneB, diffs } = planDifferences(state.sceneA, rng, cfg.count);
  state.sceneB = sceneB;
  state.diffs = diffs;
  state.found = new Set();
  state.streak = 0;
  state.roundStartScore = state.score;
  state.timeLeft = cfg.time;
  state.deadline = performance.now() + cfg.time * 1000;
  state.hintsLeft = 3;
  state.mode = "play";
  state.frozen = false;
  state.rings = []; state.particles = []; state.confetti = []; state.wrongMarks = [];
  state.hintIndex = -1; state.hintUntil = 0;
  state.lastTickSecond = -1;
  hideBanner();
  drawBoth(performance.now());
  updateHud();
  setMessage(`${THEMES[themeKey].name}: ${diffs.length} differences hiding in the right scene. Click one in either picture.`);
}

function restartAll() {
  state.score = 0;
  // Manual restart shuffles the seed; shot modes never come through here
  // at boot, so their staged states stay on the fixed 11/23/37 seeds.
  startRound(0, Math.floor(Math.random() * 1e9));
}

function showHintPulse(i, durationMs) {
  state.hintIndex = i;
  state.hintUntil = performance.now() + durationMs;
}

function useHint() {
  if (state.mode !== "play" || state.hintsLeft <= 0) return;
  const i = firstUnfound();
  if (i < 0) return;
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 30);
  showHintPulse(i, 1400);
  playHint();
  setMessage("A hint rings the spot in cyan — click inside it.");
  updateHud();
}

function onCanvasClick(evt, side) {
  ensureAudio();
  if (state.mode !== "play" || state.frozen) return;
  const canvas = side === "A" ? canvasA : canvasB;
  const rect = canvas.getBoundingClientRect();
  const x = ((evt.clientX - rect.left) / rect.width) * 1120;
  const y = ((evt.clientY - rect.top) / rect.height) * 840;

  let bestIdx = -1;
  let bestDist = Infinity;
  state.diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    if (!clickHitsDiff(d, x, y)) return;
    const dd = Math.hypot(d.x - x, d.y - y);
    if (dd < bestDist) { bestDist = dd; bestIdx = i; }
  });

  if (bestIdx >= 0) {
    markFound(bestIdx);
    return;
  }
  // Miss: -3 seconds, -25 score, streak lost, red X on the clicked panel.
  state.timeLeft = Math.max(0, state.timeLeft - 3);
  state.deadline -= 3000;
  state.score = Math.max(0, state.score - 25);
  state.streak = 0;
  state.wrongMarks.push({ x, y, side, t0: performance.now(), life: 550 });
  playWrong();
  el.stage.classList.remove("shake");
  void el.stage.offsetWidth;
  el.stage.classList.add("shake");
  setMessage("Not that one — 3 seconds lost", true);
  updateHud();
  if (state.timeLeft <= 0) timeUp();
}

function drawBoth(now) {
  if (!state.sceneA || !state.sceneB) return;
  drawScene(ctxA, state.sceneA);
  drawEffects(ctxA, "A", now);
  drawScene(ctxB, state.sceneB);
  drawEffects(ctxB, "B", now);
}

function frame(now) {
  if (state.mode === "play" && !state.frozen) {
    state.timeLeft = Math.max(0, (state.deadline - now) / 1000);
    const whole = Math.ceil(state.timeLeft);
    if (whole !== state.lastTickSecond) {
      state.lastTickSecond = whole;
      if (whole <= 5 && whole > 0) playTick(true);
    }
    updateHud();
    if (state.timeLeft <= 0) timeUp();
  }
  drawBoth(now);
  requestAnimationFrame(frame);
}

// --- screenshot shot modes ----------------------------------------------
function applyShot(mode) {
  state.frozen = true;
  startRound(0);
  state.score = 0;
  const mark = (n) => { for (let i = 0; i < n; i++) markFound(i, { silent: true }); };

  if (mode === "start") {
    setMessage("Five things changed between the two scenes. Click one in either picture.");
  } else if (mode === "cover") {
    mark(2);
    setMessage(`✓ ${state.diffs[1].label} — 3 to go`);
  } else if (mode === "play") {
    startRound(3);
    state.score = 0;
    mark(8);
    state.timeLeft = 41;
    state.deadline = performance.now() + 41 * 1000;
    setMessage(`✓ ${state.diffs[7].label} — ${state.diffs.length - 8} to go`);
  } else if (mode === "hint") {
    startRound(5);
    state.score = 0;
    mark(4);
    state.hintsLeft = 2;
    state.score = Math.max(0, state.score - 30);
    state.timeLeft = 52;
    state.deadline = performance.now() + 52 * 1000;
    showHintPulse(firstUnfound(), Infinity);
    setMessage("A hint rings the spot in cyan — click inside it.");
  } else if (mode === "late") {
    startRound(4);
    state.score = 0;
    mark(11);
    state.timeLeft = 9;
    state.deadline = performance.now() + 9 * 1000;
    setMessage(`✓ ${state.diffs[10].label} — 2 to go`);
  } else if (mode === "garden") {
    startRound(1);
    state.score = 0;
    mark(5);
    state.timeLeft = 12;
    state.deadline = performance.now() + 12 * 1000;
    setMessage(`✓ ${state.diffs[4].label} — 2 to go`);
  } else if (mode === "clear") {
    mark(state.diffs.length);
    state.timeLeft = 34;
    roundClear({ silent: true });
  } else if (mode === "done") {
    startRound(5);
    // Staged ledger/score/best are constants so the shot reads the same on
    // every load (and never overwrites the player's stored best).
    const stagedPoints = [820, 1045, 1260, 1430, 1615, 1780];
    const stagedLeft = [48, 37, 52, 31, 44, 58];
    state.ledger = THEME_KEYS.map((k, i) => ({
      name: THEMES[k].name, found: ROUNDS[i].count, total: ROUNDS[i].count,
      timeLeft: stagedLeft[i], points: stagedPoints[i],
    }));
    state.score = stagedPoints.reduce((a, b) => a + b, 0);
    for (let i = 0; i < state.diffs.length; i++) state.found.add(i);
    state.timeLeft = 52;
    state.mode = "done";
    showBanner(
      "You spotted every difference!",
      ledgerText(state.score - 650),
      "Play again",
      () => restartAll()
    );
    setMessage("Every difference spotted — play again any time.");
  }
  state.frozen = true;
  updateHud();
}

// --- wiring --------------------------------------------------------------
function toggleSound() {
  ensureAudio();
  setMuted(!isMuted());
  el.soundBtn.textContent = isMuted() ? "Sound off" : "Sound on";
  if (!isMuted()) playClick();
}

canvasA.addEventListener("click", (e) => onCanvasClick(e, "A"));
canvasB.addEventListener("click", (e) => onCanvasClick(e, "B"));
el.hintBtn.addEventListener("click", () => { ensureAudio(); useHint(); });
el.soundBtn.addEventListener("click", toggleSound);
el.restartBtn.addEventListener("click", () => { ensureAudio(); playClick(); restartAll(); });
el.bannerBtn.addEventListener("click", () => {
  ensureAudio(); playClick();
  const action = state.bannerAction;
  if (action) action();
});
window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === "h") { ensureAudio(); useHint(); }
  else if (k === "m") toggleSound();
  else if (k === "r") { ensureAudio(); playClick(); restartAll(); }
  else if ((k === "enter" || k === " ") && state.mode !== "play" && state.bannerAction) el.bannerBtn.click();
});

buildPills();
const shot = parseShot();
if (shot) applyShot(shot);
else startRound(0);
requestAnimationFrame(frame);
