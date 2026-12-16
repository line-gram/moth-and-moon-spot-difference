// Moth & Moon 游戏引擎：双图渲染、点击判定、计时/连击/提示、
// 眨眼镜（右图在两版间闪烁对比）、放大镜、键盘光标与截图模式。
import { SCENES, PW, PH } from "./scenes.js";
import { sndFound, sndWrong, sndHint, sndBlink, sndWin, sndLose } from "./audio.js";

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);
// 画布布局：左右两幅图 + 中间分隔
const LX = 18, RX = 602, PY = 46, GAP_LABEL = 590;
const MODES = {
  relaxed: { time: 300, mistakes: 8, hints: 5 },
  classic: { time: 180, mistakes: 5, hints: 3 },
  expert: { time: 105, mistakes: 3, hints: 1 },
};
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const state = {
  scene: 0, found: new Set(), score: 0, streak: 0, mistakes: 0,
  timeLeft: 180, hints: 3, playing: true, paused: false, over: false,
  hintIdx: -1, hintUntil: 0, blink: false, magnify: false,
  mouse: null, cursor: { panel: 0, x: PW / 2, y: PH / 2, show: false },
  particles: [], popups: [], wrongAt: null, completed: new Set(),
  startedAt: performance.now(), lastTick: performance.now(),
};

// 格式化 mm:ss
function fmt(s) { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
// 当前场景对象
function scene() { return SCENES[state.scene]; }
// 剩余差异数
function remaining() { return scene().diffs.length - state.found.size; }

// 显示一条短暂提示
let toastTimer = 0;
function toast(msg) {
  const el = $("toast"); el.textContent = msg; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}

// 构建场景切换按钮
function buildSceneNav() {
  const nav = $("scenes"); nav.innerHTML = "";
  SCENES.forEach((s, i) => {
    const b = document.createElement("button");
    b.innerHTML = `<small>Scene ${i + 1}</small>${s.name.replace("The ", "")}`;
    b.className = (i === state.scene ? "active " : "") + (state.completed.has(i) ? "done" : "");
    b.onclick = () => startScene(i);
    nav.appendChild(b);
  });
}

// 刷新 HUD 与进度点
function refreshHud() {
  $("remaining").textContent = remaining();
  $("score").textContent = state.score;
  $("streak").textContent = "×" + Math.max(1, state.streak);
  const maxM = MODES[$("difficulty").value].mistakes;
  $("mistakes").textContent = "♥".repeat(Math.max(0, maxM - state.mistakes)) + "♡".repeat(Math.min(maxM, state.mistakes));
  $("clock").textContent = fmt(state.timeLeft);
  const total = MODES[$("difficulty").value].time;
  const bar = $("timebar");
  bar.style.width = `${Math.max(0, state.timeLeft / total * 100)}%`;
  bar.className = state.timeLeft < 30 ? "low" : "";
  $("hints-left").textContent = state.hints;
  $("hint").disabled = state.hints <= 0 || state.over;
  $("scene-name").textContent = scene().name;
  $("found-label").textContent = `${state.found.size} of ${scene().diffs.length} found`;
  const dots = $("dots"); dots.innerHTML = "";
  scene().diffs.forEach((_, i) => {
    const d = document.createElement("i");
    if (state.found.has(i)) { d.className = "on"; d.textContent = "✓"; }
    dots.appendChild(d);
  });
}

// 开始（或重开）一个场景
function startScene(i) {
  state.scene = i; state.found = new Set(); state.streak = 0; state.mistakes = 0;
  const mode = MODES[$("difficulty").value];
  state.timeLeft = mode.time; state.hints = mode.hints;
  state.playing = true; state.paused = false; state.over = false;
  state.hintIdx = -1; state.particles = []; state.popups = []; state.wrongAt = null;
  $("overlay").hidden = true; $("pause").textContent = "❚❚ Pause";
  buildSceneNav(); refreshHud();
  if (!shot) toast(`${scene().name} — find ${scene().diffs.length} differences`);
}

// 撒一圈庆祝粒子
function burst(x, y, color = "#7fe3b1") {
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 130;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.9, color });
  }
}

// 判定一次标记（panel 0=左图 1=右图，坐标为图内坐标）
function mark(panel, x, y) {
  if (!state.playing || state.paused || state.over) return;
  const diffs = scene().diffs;
  let hit = -1, best = 1e9;
  diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist < d.r + 12 && dist < best) { best = dist; hit = i; }
  });
  const px = (panel ? RX : LX) + x, py = PY + y;
  if (hit >= 0) {
    state.found.add(hit); state.streak += 1;
    const gained = 100 + (state.streak - 1) * 25;
    state.score += gained;
    state.popups.push({ x: px, y: py - 14, text: `+${gained}`, life: 1.1 });
    burst(LX + diffs[hit].x, PY + diffs[hit].y);
    burst(RX + diffs[hit].x, PY + diffs[hit].y, "#ffd166");
    sndFound(state.streak);
    toast(`✓ ${diffs[hit].label} · ${remaining()} remaining`);
    if (state.hintIdx === hit) state.hintIdx = -1;
    if (remaining() === 0) winScene();
  } else {
    state.mistakes += 1; state.streak = 0; state.timeLeft -= 5;
    state.wrongAt = { panel, x, y, until: performance.now() + 650 };
    state.popups.push({ x: px, y: py - 14, text: "−5s", life: 1, bad: true });
    sndWrong();
    toast("Not there — 5 seconds and a heart lost");
    if (state.mistakes >= MODES[$("difficulty").value].mistakes || state.timeLeft <= 0) loseScene();
  }
  refreshHud();
}

// 过关：时间奖励 + 星级 + 结算卡
function winScene() {
  state.over = true; state.completed.add(state.scene);
  const bonus = Math.ceil(state.timeLeft) * 5;
  state.score += bonus;
  const frac = state.timeLeft / MODES[$("difficulty").value].time;
  const stars = state.mistakes === 0 && frac > 0.35 ? 3 : state.mistakes <= 2 ? 2 : 1;
  $("overlay-stars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
  $("overlay-title").textContent = state.completed.size === SCENES.length ? "The whole shop, solved!" : "Scene complete!";
  $("overlay-text").textContent =
    `All ${scene().diffs.length} differences found in ${scene().name}. ` +
    `Time bonus +${bonus}. Score ${state.score}. ` +
    (state.completed.size === SCENES.length ? "Every window in the shop is tidy — thank you for playing." : `${SCENES.length - state.completed.size} scene(s) still hide their secrets.`);
  $("overlay-next").textContent = state.scene === SCENES.length - 1 ? "Back to scene 1 →" : "Next scene →";
  $("overlay").hidden = false;
  sndWin(); buildSceneNav(); refreshHud();
}

// 失败：揭示未找到的差异
function loseScene() {
  state.over = true;
  $("overlay-stars").textContent = "☆☆☆";
  $("overlay-title").textContent = state.timeLeft <= 0 ? "Time's up" : "Out of hearts";
  const left = scene().diffs.filter((_, i) => !state.found.has(i)).map((d) => d.label);
  $("overlay-text").textContent = `Still hidden: ${left.join("; ")}. Score ${state.score}.`;
  $("overlay-next").textContent = "Try another scene →";
  $("overlay").hidden = false;
  sndLose(); refreshHud();
}

// 使用提示：脉冲圈住一处未找到的差异
function useHint() {
  if (state.over || state.paused || state.hints <= 0) return;
  const open = scene().diffs.map((_, i) => i).filter((i) => !state.found.has(i));
  if (!open.length) return;
  state.hints -= 1;
  state.hintIdx = open[Math.floor(Math.random() * open.length)];
  state.hintUntil = performance.now() + 2600;
  state.score = Math.max(0, state.score - 40);
  sndHint(); toast("✦ Something glimmers… (−40)");
  refreshHud();
}

// 绘制一幅图（带圆角裁剪与标签）
function drawPanel(x, variant, label, t) {
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, PY, PW, PH, 16); ctx.clip();
  ctx.translate(x, PY);
  scene().paint(ctx, variant, t);
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(x, PY, PW, PH, 16);
  ctx.strokeStyle = "rgba(232,180,90,.55)"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "rgba(20,10,32,.82)";
  ctx.beginPath(); ctx.roundRect(x + 14, PY + 12, label.length * 9.4 + 22, 28, 14); ctx.fill();
  ctx.fillStyle = "#ffe3ae"; ctx.font = "bold 14px Georgia, serif";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(label, x + 25, PY + 27);
}

// 绘制已找到标记、提示脉冲、错误叉、键盘光标
function drawMarks(t) {
  const now = performance.now();
  scene().diffs.forEach((d, i) => {
    if (!state.found.has(i)) return;
    for (const ox of [LX, RX]) {
      const x = ox + d.x, y = PY + d.y, r = Math.min(d.r, 34);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
      ctx.strokeStyle = "#51e39a"; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7);
      ctx.strokeStyle = "rgba(81,227,154,.35)"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x + r * 0.72, y - r * 0.72, 11, 0, 7);
      ctx.fillStyle = "#51e39a"; ctx.fill();
      ctx.strokeStyle = "#10301f"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x + r * 0.72 - 5, y - r * 0.72);
      ctx.lineTo(x + r * 0.72 - 1.5, y - r * 0.72 + 4);
      ctx.lineTo(x + r * 0.72 + 5.5, y - r * 0.72 - 4.5);
      ctx.stroke();
    }
  });
  if (state.hintIdx >= 0 && now < state.hintUntil) {
    const d = scene().diffs[state.hintIdx];
    const pulse = 30 + Math.sin(t * 6) * 9;
    for (const ox of [LX, RX]) {
      ctx.beginPath(); ctx.arc(ox + d.x, PY + d.y, pulse, 0, 7);
      ctx.strokeStyle = "rgba(255,209,102,.95)"; ctx.lineWidth = 4; ctx.setLineDash([9, 7]); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  if (state.wrongAt && now < state.wrongAt.until) {
    const { panel, x, y } = state.wrongAt;
    const px = (panel ? RX : LX) + x, py = PY + y;
    ctx.strokeStyle = "#ff5d5d"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(px - 13, py - 13); ctx.lineTo(px + 13, py + 13);
    ctx.moveTo(px + 13, py - 13); ctx.lineTo(px - 13, py + 13);
    ctx.stroke();
  }
  if (state.cursor.show && !state.over) {
    const px = (state.cursor.panel ? RX : LX) + state.cursor.x, py = PY + state.cursor.y;
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(px, py, 17, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px - 25, py); ctx.lineTo(px - 9, py); ctx.moveTo(px + 9, py); ctx.lineTo(px + 25, py);
    ctx.moveTo(px, py - 25); ctx.lineTo(px, py - 9); ctx.moveTo(px, py + 9); ctx.lineTo(px, py + 25);
    ctx.stroke();
  }
}

// 放大镜：在鼠标处画一个 2 倍放大的圆形取景
function drawMagnifier() {
  if (!state.magnify || !state.mouse) return;
  const { panel, x, y } = state.mouse;
  const cx = (panel ? RX : LX) + x, cy = PY + y, R = 92, zoom = 2.1;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.scale(zoom, zoom); ctx.translate(-x, -y);
  scene().paint(ctx, panel, 0);
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7);
  ctx.strokeStyle = "#e8b45a"; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + R * 0.72, cy + R * 0.72); ctx.lineTo(cx + R * 1.18, cy + R * 1.18);
  ctx.strokeStyle = "#6b4420"; ctx.lineWidth = 15; ctx.lineCap = "round"; ctx.stroke();
}

// 主绘制：背景、双图、标记、粒子、浮字
function draw(now) {
  const t = shot ? 1.25 : (now - state.startedAt) / 1000;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, "#241335"); bg.addColorStop(1, "#170b26");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
  // 顶部标题行
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#f6ead2"; ctx.font = "italic 21px Georgia, serif";
  ctx.fillText(`${scene().name} — ${scene().sub}`, canvas.width / 2, 24);
  const blinkVariant = state.blink && Math.floor(now / 480) % 2 === 0 ? 0 : 1;
  drawPanel(LX, 0, "ORIGINAL", t);
  drawPanel(RX, blinkVariant, state.blink ? (blinkVariant ? "ALTERED · BLINK" : "ORIGINAL · BLINK") : "ALTERED", t);
  // 中间 VS 徽记
  ctx.beginPath(); ctx.arc(GAP_LABEL, PY + PH / 2, 21, 0, 7);
  ctx.fillStyle = "#3d2712"; ctx.fill();
  ctx.strokeStyle = "#e8b45a"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#ffd98a"; ctx.font = "bold 15px Georgia, serif";
  ctx.fillText("vs", GAP_LABEL, PY + PH / 2 + 1);
  drawMarks(t);
  drawMagnifier();
  // 粒子与浮字
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 7); ctx.fillStyle = p.color; ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = "bold 22px Georgia, serif"; ctx.textAlign = "center";
  for (const p of state.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.bad ? "#ff8fa3" : "#7fe3b1";
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  if (state.paused && !state.over) {
    ctx.fillStyle = "rgba(16,7,26,.62)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffe3ae"; ctx.font = "italic 42px Georgia, serif";
    ctx.fillText("Paused — press P to resume", canvas.width / 2, canvas.height / 2);
  }
}

// 主循环：计时、粒子推进、绘制
function frame(now) {
  const dt = Math.min(0.1, (now - state.lastTick) / 1000);
  state.lastTick = now;
  if (!shot && state.playing && !state.paused && !state.over) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) { state.timeLeft = 0; loseScene(); }
    if (Math.floor(now / 250) !== Math.floor((now - dt * 1000) / 250)) refreshHud();
  }
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.popups) { p.y -= 34 * dt; p.life -= dt; }
  state.popups = state.popups.filter((p) => p.life > 0);
  draw(now);
  requestAnimationFrame(frame);
}

// 把鼠标事件换算成图内坐标
function eventPos(e) {
  const rect = canvas.getBoundingClientRect();
  const cx = (e.clientX - rect.left) * canvas.width / rect.width;
  const cy = (e.clientY - rect.top) * canvas.height / rect.height;
  if (cy < PY || cy > PY + PH) return null;
  if (cx >= LX && cx <= LX + PW) return { panel: 0, x: cx - LX, y: cy - PY };
  if (cx >= RX && cx <= RX + PW) return { panel: 1, x: cx - RX, y: cy - PY };
  return null;
}
canvas.addEventListener("click", (e) => { const p = eventPos(e); if (p) mark(p.panel, p.x, p.y); });
canvas.addEventListener("mousemove", (e) => { state.mouse = eventPos(e); });
canvas.addEventListener("mouseleave", () => { state.mouse = null; });

// 按钮与难度
$("hint").onclick = useHint;
$("restart").onclick = () => startScene(state.scene);
$("difficulty").onchange = () => startScene(state.scene);
$("pause").onclick = togglePause;
$("magnify").onclick = toggleMagnify;
$("overlay-replay").onclick = () => startScene(state.scene);
$("overlay-next").onclick = () => startScene((state.scene + 1) % SCENES.length);
const blinkBtn = $("blink");
blinkBtn.addEventListener("pointerdown", () => setBlink(true));
blinkBtn.addEventListener("pointerup", () => setBlink(false));
blinkBtn.addEventListener("pointerleave", () => setBlink(false));

// 暂停开关
function togglePause() {
  if (state.over) return;
  state.paused = !state.paused;
  $("pause").textContent = state.paused ? "▶ Resume" : "❚❚ Pause";
}
// 放大镜开关
function toggleMagnify() {
  state.magnify = !state.magnify;
  $("magnify").classList.toggle("held", state.magnify);
  toast(state.magnify ? "Magnifier on — move over a picture" : "Magnifier off");
}
// 眨眼镜开关
function setBlink(on) {
  if (state.blink === on) return;
  state.blink = on;
  blinkBtn.classList.toggle("held", on);
  sndBlink(on);
}

// 键盘：场景/提示/眨眼/放大镜/暂停/重启 + 光标标记
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k >= "1" && k <= "6") startScene(Number(k) - 1);
  else if (k === "h") useHint();
  else if (k === "b") setBlink(true);
  else if (k === "m") toggleMagnify();
  else if (k === "p") togglePause();
  else if (k === "r") startScene(state.scene);
  else if (k.startsWith("arrow")) {
    e.preventDefault();
    state.cursor.show = true;
    const step = e.shiftKey ? 6 : 18;
    if (k === "arrowleft") state.cursor.x -= step;
    if (k === "arrowright") state.cursor.x += step;
    if (k === "arrowup") state.cursor.y -= step;
    if (k === "arrowdown") state.cursor.y += step;
    if (state.cursor.x < 0 && state.cursor.panel === 1) { state.cursor.panel = 0; state.cursor.x = PW - 4; }
    if (state.cursor.x > PW && state.cursor.panel === 0) { state.cursor.panel = 1; state.cursor.x = 4; }
    state.cursor.x = Math.max(0, Math.min(PW, state.cursor.x));
    state.cursor.y = Math.max(0, Math.min(PH, state.cursor.y));
  } else if (k === "enter" && state.cursor.show) {
    mark(state.cursor.panel, state.cursor.x, state.cursor.y);
  }
});
window.addEventListener("keyup", (e) => { if (e.key.toLowerCase() === "b") setBlink(false); });

// 截图模式：摆好一个有代表性的局面（已找到若干、还剩若干、计数器可见）
function setupShot() {
  const presets = {
    cover: { scene: 0, found: [0, 2, 3], hint: 4, score: 375, streak: 3, time: 142 },
    theatre: { scene: 3, found: [1, 4, 5, 6], hint: -1, score: 550, streak: 4, time: 118 },
    train: { scene: 5, found: [1, 3], hint: -1, score: 225, streak: 2, time: 156, magnify: true },
    win: { scene: 1, found: [0, 1, 2, 3, 4, 5, 6, 7], hint: -1, score: 1425, streak: 8, time: 74, win: true },
    bakery: { scene: 2, found: [2, 3, 7], hint: 5, score: 375, streak: 3, time: 131 },
    lighthouse: { scene: 4, found: [0, 2, 6], hint: -1, score: 375, streak: 3, time: 149 },
  };
  const p = presets[shot] || presets.cover;
  startScene(p.scene);
  state.found = new Set(p.found);
  state.score = p.score; state.streak = p.streak; state.timeLeft = p.time;
  if (p.hint >= 0) { state.hintIdx = p.hint; state.hintUntil = performance.now() + 60000; }
  if (p.magnify) {
    state.magnify = true; $("magnify").classList.add("held");
    state.mouse = { panel: 1, x: 452, y: 228 };
  }
  if (p.win) { state.completed.add(p.scene); winScene(); }
  refreshHud();
}

if (shot) setupShot(); else startScene(0);
requestAnimationFrame(frame);
