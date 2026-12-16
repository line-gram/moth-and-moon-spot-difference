// 六个场景的画家：全部用 Canvas 代码绘制，无外部图片素材。
// 每位画家接收 variant（0=原图，1=改图），只在差异点上改变画法；
// SCENES 里的 diffs 坐标必须与画家里的分支位置一一对应。
export const PW = 560, PH = 440;

// 确定性伪随机：左右两图用同一种子，纹理点完全一致
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
// 圆角矩形路径
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
// 填色圆角矩形
function box(c, x, y, w, h, r, fill) { rr(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); }
// 填色圆 / 椭圆
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); }
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill();
}
// 线段
function line(c, x1, y1, x2, y2, stroke, w = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = "round"; c.stroke();
}
// 多边形
function poly(c, pts, fill) {
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath(); c.fillStyle = fill; c.fill();
}
// 五角星
function star(c, x, y, r, fill, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}
// 竖直渐变背景
function grad(c, stops) {
  const g = c.createLinearGradient(0, 0, 0, PH);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  c.fillStyle = g; c.fillRect(0, 0, PW, PH);
}
// 散布星星/雪点（同种子保证两图一致）
function speckle(c, seed, n, color, rMax = 2, yMax = PH) {
  const r = rng(seed); c.fillStyle = color;
  for (let i = 0; i < n; i++) {
    c.globalAlpha = 0.35 + r() * 0.65;
    c.beginPath(); c.arc(r() * PW, r() * yMax, 0.6 + r() * rMax, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}
// 灯光光晕
function glow(c, x, y, r, color = "rgba(255,205,110,") {
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, color + "0.55)"); g.addColorStop(1, color + "0)");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}
// 叶子
function leaf(c, x, y, len, ang, fill) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
  c.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  c.fillStyle = fill; c.fill();
  line(c, 2, 0, len - 3, 0, "rgba(0,0,0,.18)", 1.4);
  c.restore();
}
// 小花（五瓣）
function flower(c, x, y, r, petal, center = "#ffd166") {
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 - Math.PI / 2;
    circ(c, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, petal);
  }
  circ(c, x, y, r * 0.55, center);
}
// 盆栽
function potPlant(c, x, y, s, pot, leafCol, flowerCol = null) {
  poly(c, [[x - 20 * s, y], [x + 20 * s, y], [x + 15 * s, y + 30 * s], [x - 15 * s, y + 30 * s]], pot);
  box(c, x - 23 * s, y - 6 * s, 46 * s, 9 * s, 3 * s, pot);
  for (let i = -2; i <= 2; i++) leaf(c, x, y - 4 * s, 34 * s, -Math.PI / 2 + i * 0.42, leafCol);
  if (flowerCol) { flower(c, x - 14 * s, y - 30 * s, 7 * s, flowerCol); flower(c, x + 13 * s, y - 38 * s, 8 * s, flowerCol); flower(c, x + 1 * s, y - 22 * s, 6 * s, flowerCol); }
}
// 一排书
function bookRow(c, x, y, n, seed, h = 52) {
  const cols = ["#c75146", "#2e7d6b", "#e0a458", "#4a6fa5", "#8e5ea2", "#d97b8f", "#5b8c5a", "#b5651d"];
  const r = rng(seed); let cx = x;
  for (let i = 0; i < n; i++) {
    const w = 13 + r() * 9, bh = h * (0.82 + r() * 0.3);
    box(c, cx, y - bh, w, bh, 2, cols[i % cols.length]);
    box(c, cx + 2, y - bh + 7, w - 4, 3, 1, "rgba(255,240,200,.75)");
    box(c, cx + 2, y - 12, w - 4, 3, 1, "rgba(255,240,200,.55)");
    cx += w + 3;
  }
  return cx;
}
// 坐着的猫（剪影 + 眼睛）
function cat(c, x, y, s, fur, opts = {}) {
  ell(c, x, y, 26 * s, 30 * s, fur);                       // 身体
  circ(c, x, y - 38 * s, 19 * s, fur);                     // 头
  poly(c, [[x - 17 * s, y - 48 * s], [x - 13 * s, y - 68 * s], [x - 4 * s, y - 54 * s]], fur);
  poly(c, [[x + 17 * s, y - 48 * s], [x + 13 * s, y - 68 * s], [x + 4 * s, y - 54 * s]], fur);
  c.beginPath(); c.arc(x + 24 * s, y + 16 * s, 20 * s, -0.4, 2.2); // 尾巴
  c.strokeStyle = fur; c.lineWidth = 9 * s; c.lineCap = "round"; c.stroke();
  circ(c, x - 7 * s, y - 40 * s, 2.6 * s, "#ffe9a8");
  circ(c, x + 7 * s, y - 40 * s, 2.6 * s, "#ffe9a8");
  if (opts.collar) { c.beginPath(); c.arc(x, y - 24 * s, 15 * s, 0.25, Math.PI - 0.25); c.strokeStyle = opts.collar; c.lineWidth = 5 * s; c.stroke(); }
  if (opts.bell) circ(c, x, y - 12 * s, 5.5 * s, "#ffd166");
  if (opts.bow) { poly(c, [[x + 12 * s, y - 58 * s], [x + 26 * s, y - 66 * s], [x + 25 * s, y - 50 * s]], opts.bow); poly(c, [[x + 12 * s, y - 58 * s], [x + 2 * s, y - 68 * s], [x + 1 * s, y - 52 * s]], opts.bow); circ(c, x + 12 * s, y - 58 * s, 4 * s, opts.bow); }
}
// 挂灯笼
function lantern(c, x, y, lit, hue = "#ffb84d") {
  line(c, x, y - 46, x, y - 16, "rgba(30,20,10,.7)", 2.5);
  if (lit) glow(c, x, y, 62);
  ell(c, x, y, 20, 24, lit ? hue : "#7d8aa0");
  for (const dx of [-12, -6, 0, 6, 12]) {
    c.beginPath(); c.ellipse(x, y, Math.max(3, 20 - Math.abs(dx)), 24, 0, 0, 7);
    c.strokeStyle = "rgba(90,40,10,.35)"; c.lineWidth = 1.4; c.stroke();
  }
  box(c, x - 9, y - 28, 18, 6, 2, "#5a3a1a"); box(c, x - 9, y + 22, 18, 6, 2, "#5a3a1a");
  line(c, x, y + 28, x, y + 42, "#c75146", 3);
}
// 时钟
function clock(c, x, y, r, hourAng, minAng) {
  circ(c, x, y, r + 5, "#6b4420"); circ(c, x, y, r, "#fdf3d8");
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    line(c, x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6), x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2), "#6b4420", 2);
  }
  line(c, x, y, x + Math.cos(hourAng) * r * 0.52, y + Math.sin(hourAng) * r * 0.52, "#33241a", 4);
  line(c, x, y, x + Math.cos(minAng) * r * 0.78, y + Math.sin(minAng) * r * 0.78, "#33241a", 3);
  circ(c, x, y, 3.5, "#c75146");
}
// 文字小牌
function sign(c, x, y, w, text, bg = "#6b4420", fg = "#ffe9bd") {
  box(c, x - w / 2, y - 17, w, 34, 6, bg);
  rr(c, x - w / 2, y - 17, w, 34, 6); c.strokeStyle = "rgba(255,233,189,.6)"; c.lineWidth = 2; c.stroke();
  c.fillStyle = fg; c.font = "bold 19px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, x, y + 1);
}

/* ---------- 场景 1：植物学家的窗 ---------- */
function paintBotanist(c, v, t) {
  grad(c, [[0, "#2e5d50"], [0.65, "#1f4438"], [1, "#16332a"]]);
  // 拱形玻璃窗与窗外晨光
  const sky = c.createLinearGradient(0, 30, 0, 350);
  sky.addColorStop(0, v ? "#3d4a7a" : "#f7c873"); sky.addColorStop(0.6, v ? "#7a6aa8" : "#f2a56b"); sky.addColorStop(1, "#7fb069");
  c.beginPath();
  c.moveTo(64, 348); c.lineTo(64, 150); c.arc(212, 150, 148, Math.PI, 0); c.lineTo(360, 348); c.closePath();
  c.fillStyle = sky; c.fill();
  c.save(); c.clip();
  if (v === 0) { // 太阳
    glow(c, 150, 105, 90, "rgba(255,220,130,");
    circ(c, 150, 105, 30, "#ffe9a8");
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.4; line(c, 150 + Math.cos(a) * 38, 105 + Math.sin(a) * 38, 150 + Math.cos(a) * 50, 105 + Math.sin(a) * 50, "#ffd166", 4); }
  } else { // 月亮
    glow(c, 150, 105, 80, "rgba(200,215,255,");
    circ(c, 150, 105, 28, "#f4f1de"); circ(c, 164, 96, 24, "#4a5484");
    star(c, 105, 70, 7, "#fff3c4"); star(c, 205, 62, 5, "#fff3c4");
  }
  // 远山与树冠
  poly(c, [[40, 348], [140, 255], [235, 348]], "rgba(46,93,80,.75)");
  poly(c, [[190, 348], [300, 240], [390, 348]], "rgba(35,77,64,.85)");
  speckle(c, 11, 26, "rgba(255,255,255,.8)", 1.4, 200);
  // 树枝与小鸟（差异：右图鸟飞走了）
  c.beginPath(); c.moveTo(360, 118); c.quadraticCurveTo(318, 138, 282, 150);
  c.strokeStyle = "#4a2f1d"; c.lineWidth = 7; c.lineCap = "round"; c.stroke();
  leaf(c, 292, 146, 30, -0.7, "#3e7d4e"); leaf(c, 322, 132, 26, -1.2, "#4c9459"); leaf(c, 348, 122, 24, -0.4, "#3e7d4e");
  if (v === 0) {
    ell(c, 302, 132, 15, 11, "#4a90c2", -0.3); circ(c, 315, 122, 8.5, "#5ea8d8");
    poly(c, [[322, 122], [332, 125], [322, 128]], "#f2a541");
    ell(c, 300, 133, 9, 6, "#2e6da3", -0.5); circ(c, 317, 120, 2, "#14202e");
    poly(c, [[289, 138], [274, 148], [290, 146]], "#2e6da3");
  }
  c.restore();
  // 窗框与窗格
  c.beginPath(); c.moveTo(64, 348); c.lineTo(64, 150); c.arc(212, 150, 148, Math.PI, 0); c.lineTo(360, 348);
  c.strokeStyle = "#3d2712"; c.lineWidth = 10; c.stroke();
  line(c, 212, 8, 212, 348, "#3d2712", 6); line(c, 64, 230, 360, 230, "#3d2712", 6);
  line(c, 110, 60, 110, 348, "rgba(61,39,18,.65)", 4); line(c, 314, 60, 314, 348, "rgba(61,39,18,.65)", 4);
  // 吊挂植物
  for (const [hx, len] of [[96, 74], [330, 92]]) {
    line(c, hx, 0, hx, len, "rgba(20,40,30,.8)", 2.5);
    potPlant(c, hx, len + 16, 0.72, "#b5651d", "#4c9459");
    for (let i = 0; i < 4; i++) leaf(c, hx - 14 + i * 9, len + 34 + (i % 2) * 12, 20, Math.PI / 2 + (i - 1.5) * 0.35, "#3e7d4e");
  }
  // 右侧层架与盆栽
  box(c, 392, 196, 148, 10, 3, "#5a3a1a"); box(c, 392, 322, 148, 10, 3, "#5a3a1a");
  potPlant(c, 425, 162, 0.85, "#c75146", "#3e7d4e", "#f2a541");
  potPlant(c, 505, 164, 0.8, "#4a6fa5", "#4c9459", "#d97b8f");
  lantern(c, 462, 118, v === 0); // 差异：灯笼亮/灭
  potPlant(c, 432, 286, 1.0, "#7a4a21", "#3e7d4e", v ? "#5b8def" : "#e4572e"); // 差异：花色
  bookRow(c, 478, 322, 4, 7, 46);
  // 蝴蝶（差异：颜色）
  const bx = 385, by = 232 + Math.sin(t * 2.2) * 4, wing = v ? "#9b7ede" : "#f28c38";
  ell(c, bx - 13, by - 8, 15, 9, wing, -0.6); ell(c, bx + 13, by - 8, 15, 9, wing, 0.6);
  ell(c, bx - 11, by + 8, 11, 7, wing, 0.5); ell(c, bx + 11, by + 8, 11, 7, wing, -0.5);
  ell(c, bx, by, 3.5, 13, "#33241a");
  circ(c, bx - 14, by - 9, 3, "#fff3c4"); circ(c, bx + 14, by - 9, 3, "#fff3c4");
  // 窗台、猫与铃铛（差异：铃铛有无）
  box(c, 44, 348, 340, 16, 4, "#6b4420");
  potPlant(c, 92, 318, 0.8, "#2e7d6b", "#4c9459", "#f6d365");
  cat(c, 185, 318, 0.95, "#3a3348", { collar: "#c75146", bell: v === 0 });
  potPlant(c, 262, 322, 0.75, "#b5651d", "#3e7d4e");
  // 浇水壶（差异：颜色）
  const can = v ? "#e4572e" : "#2e8b8b";
  box(c, 298, 372, 52, 40, 9, can);
  poly(c, [[298, 382], [268, 362], [276, 354], [300, 370]], can);
  circ(c, 271, 357, 7, can);
  c.beginPath(); c.arc(352, 390, 17, -1.2, 1.2); c.strokeStyle = can; c.lineWidth = 7; c.stroke();
  circ(c, 318, 388, 5, "rgba(255,255,255,.5)");
  // 地面、木牌（差异：文字）与散落花瓣
  c.fillStyle = "#12291f"; c.fillRect(0, 412, PW, 28);
  sign(c, 468, 378, 104, v ? "MOSS" : "FERN");
  line(c, 468, 395, 468, 420, "#5a3a1a", 6);
  const r = rng(23);
  for (let i = 0; i < 16; i++) ell(c, 40 + r() * 480, 416 + r() * 18, 5, 2.6, ["#f2a541", "#d97b8f", "#f6d365"][i % 3], r() * 3);
}

/* ---------- 场景 2：制图师的书桌 ---------- */
function paintCartographer(c, v) {
  grad(c, [[0, "#232c4e"], [0.7, "#1a2140"], [1, "#121830"]]);
  speckle(c, 31, 40, "rgba(255,243,196,.7)", 1.3, 150);
  // 墙上大地图
  box(c, 42, 42, 330, 216, 8, "#e8d5a8");
  rr(c, 42, 42, 330, 216, 8); c.strokeStyle = "#8a6a35"; c.lineWidth = 5; c.stroke();
  const land = "#b7c98a", land2 = "#d9b878";
  poly(c, [[70, 90], [150, 66], [196, 104], [160, 150], [96, 146], [66, 118]], land);
  poly(c, [[215, 80], [300, 66], [344, 116], [300, 158], [238, 140], [212, 110]], land2);
  poly(c, [[120, 180], [200, 168], [238, 212], [180, 240], [126, 224]], land2);
  poly(c, [[272, 186], [332, 178], [350, 222], [296, 240], [268, 214]], land);
  for (let i = 0; i < 5; i++) line(c, 52, 74 + i * 42, 362, 74 + i * 42, "rgba(138,106,53,.25)", 1.4);
  // 航线（差异：颜色与终点标记）
  c.beginPath(); c.moveTo(92, 214); c.bezierCurveTo(150, 150, 210, 210, 262, 128); c.bezierCurveTo(292, 84, 322, 96, 338, 84);
  c.strokeStyle = v ? "#2e8b8b" : "#c75146"; c.lineWidth = 3.4; c.setLineDash([8, 6]); c.stroke(); c.setLineDash([]);
  circ(c, 92, 214, 6, "#33241a");
  line(c, 330, 76, 346, 92, v ? "#2e8b8b" : "#c75146", 4); line(c, 346, 76, 330, 92, v ? "#2e8b8b" : "#c75146", 4);
  // 罗盘（差异：指针方向）
  circ(c, 452, 104, 52, "#8a6a35"); circ(c, 452, 104, 45, "#fdf3d8");
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; star(c, 452 + Math.cos(a) * 34, 104 + Math.sin(a) * 34, i % 2 ? 5 : 8, "#8a6a35", a + Math.PI / 2); }
  const na = v ? Math.PI * 0.78 : -Math.PI / 2;
  poly(c, [[452 + Math.cos(na) * 38, 104 + Math.sin(na) * 38], [452 + Math.cos(na + 2.6) * 11, 104 + Math.sin(na + 2.6) * 11], [452 + Math.cos(na - 2.6) * 11, 104 + Math.sin(na - 2.6) * 11]], "#c75146");
  poly(c, [[452 - Math.cos(na) * 38, 104 - Math.sin(na) * 38], [452 + Math.cos(na + 2.6) * 11, 104 + Math.sin(na + 2.6) * 11], [452 + Math.cos(na - 2.6) * 11, 104 + Math.sin(na - 2.6) * 11]], "#4a6fa5");
  circ(c, 452, 104, 6, "#6b4420");
  c.fillStyle = "#6b4420"; c.font = "bold 17px Georgia, serif"; c.textAlign = "center"; c.fillText("N", 452, 48);
  // 小圆窗（差异：星星有无）
  circ(c, 524, 52, 27, "#6b4420"); circ(c, 524, 52, 21, "#2c3a6e");
  circ(c, 532, 44, 8, "#f4f1de"); circ(c, 537, 41, 7, "#2c3a6e");
  if (v === 0) star(c, 512, 58, 6, "#ffe9a8");
  // 地球仪（差异：大陆颜色）
  glow(c, 468, 268, 76, "rgba(140,180,255,");
  circ(c, 468, 262, 52, "#4a90c2");
  c.save(); c.beginPath(); c.arc(468, 262, 52, 0, 7); c.clip();
  poly(c, [[428, 232], [468, 218], [486, 248], [458, 276], [430, 262]], v ? "#e08a3c" : "#5b8c5a");
  poly(c, [[478, 282], [512, 274], [516, 306], [484, 314]], v ? "#e08a3c" : "#5b8c5a");
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(468, 262, Math.abs(i) * 20 + 6, 52, 0, 0, 7); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1.6; c.stroke(); }
  c.restore();
  c.beginPath(); c.arc(468, 262, 58, 0.5, 2.4); c.strokeStyle = "#c9a227"; c.lineWidth = 5; c.stroke();
  line(c, 468, 318, 468, 338, "#6b4420", 7); box(c, 432, 336, 72, 10, 4, "#6b4420");
  // 书桌
  box(c, 30, 346, 500, 18, 5, "#6b4420"); box(c, 48, 364, 18, 62, 4, "#4a2d14"); box(c, 494, 364, 18, 62, 4, "#4a2d14");
  c.fillStyle = "#0d1226"; c.fillRect(0, 426, PW, 14);
  // 烛台（差异：一支蜡烛熄灭）
  for (const [cx, lit] of [[82, true], [112, v === 0]]) {
    box(c, cx - 8, 300, 16, 46, 3, "#f4ead2");
    if (lit) { glow(c, cx, 288, 44); ell(c, cx, 288, 6, 11, "#ffb84d"); ell(c, cx, 291, 3, 6, "#ffe9a8"); }
    else line(c, cx, 298, cx + 3, 288, "#8a8a8a", 2);
    box(c, cx - 14, 344, 28, 6, 3, "#c9a227");
  }
  // 帆船模型（差异：帆上条纹）
  poly(c, [[238, 338], [356, 338], [338, 356], [256, 356]], "#7a4a21");
  line(c, 296, 338, 296, 252, "#4a2d14", 5);
  poly(c, [[300, 256], [300, 330], [348, 330]], "#fdf3d8");
  poly(c, [[292, 262], [292, 330], [250, 330]], "#f2e3c2");
  if (v === 0) { poly(c, [[300, 282], [326, 282], [334, 296], [300, 296]], "#c75146"); poly(c, [[300, 308], [338, 308], [344, 320], [300, 320]], "#c75146"); }
  else { poly(c, [[300, 282], [326, 282], [334, 296], [300, 296]], "#4a6fa5"); }
  poly(c, [[296, 252], [322, 258], [296, 266]], "#c75146");
  // 卷轴、墨水瓶（差异：瓶盖）、放大镜
  ell(c, 392, 338, 34, 10, "#e8d5a8"); box(c, 358, 328, 68, 12, 6, "#f0dfb2");
  line(c, 392, 326, 392, 342, "#c75146", 5);
  box(c, 442, 316, 30, 30, 6, "#1d2b4f"); circ(c, 457, 330, 7, "#0d1226");
  if (v === 0) box(c, 448, 304, 18, 13, 3, "#c9a227");
  c.beginPath(); c.arc(196, 330, 20, 0, 7); c.fillStyle = "rgba(190,225,255,.35)"; c.fill();
  c.strokeStyle = "#c9a227"; c.lineWidth = 5; c.stroke();
  line(c, 211, 345, 232, 364, "#6b4420", 7);
  // 桌下书排（差异：一本书的颜色由种子外单独画）
  bookRow(c, 150, 424, 7, 41, 54);
  box(c, 262, 372, 17, 52, 2, v ? "#2e7d6b" : "#c75146");
  box(c, 264, 379, 13, 3, 1, "rgba(255,240,200,.8)");
  bookRow(c, 286, 424, 5, 43, 50);
  sign(c, 452, 398, 118, "ATLAS");
}

/* ---------- 场景 3：雪夜面包房 ---------- */
function paintBakery(c, v) {
  grad(c, [[0, "#2b3a67"], [0.55, "#4a4a7a"], [1, "#7a6a8a"]]);
  speckle(c, 53, 90, "rgba(255,255,255,.9)", 2.2, 330);
  circ(c, 500, 58, 24, "#f4f1de"); circ(c, 512, 50, 20, "#333f6b");
  // 烟囱与炊烟（差异：烟圈数量）
  box(c, 452, 66, 34, 52, 3, "#8a5a4a"); box(c, 446, 58, 46, 12, 3, "#6e4638");
  const puffs = v ? 1 : 3;
  for (let i = 0; i < puffs; i++) ell(c, 469 + i * 13, 44 - i * 17, 13 + i * 5, 9 + i * 3, "rgba(240,240,250,.75)");
  // 店面主体
  box(c, 118, 108, 372, 272, 8, "#a85f4d");
  for (let y = 128; y < 372; y += 26) line(c, 124, y, 484, y, "rgba(90,40,30,.28)", 2);
  poly(c, [[104, 112], [304, 52], [504, 112]], "#5a3a4a");
  poly(c, [[104, 112], [304, 52], [504, 112], [488, 112], [304, 66], [120, 112]], "#f4f6fb");
  sign(c, 304, 128, 190, v ? "CAKE · CO" : "BAKE · CO", "#4a2d14"); // 差异：招牌字母
  // 遮阳棚（差异：条纹颜色）
  for (let i = 0; i < 9; i++) {
    const x = 132 + i * 34;
    poly(c, [[x, 168], [x + 34, 168], [x + 40, 200], [x - 6, 200]], i % 2 ? "#fdf3d8" : (v ? "#2e8b8b" : "#c75146"));
    c.beginPath(); c.arc(x + 17, 200, 17, 0, Math.PI); c.fillStyle = i % 2 ? "#fdf3d8" : (v ? "#2e8b8b" : "#c75146"); c.fill();
  }
  // 橱窗与暖光
  glow(c, 262, 286, 150);
  box(c, 146, 214, 232, 148, 8, "#ffe3ae");
  rr(c, 146, 214, 232, 148, 8); c.strokeStyle = "#4a2d14"; c.lineWidth = 8; c.stroke();
  line(c, 262, 214, 262, 362, "#4a2d14", 6); line(c, 146, 288, 378, 288, "#4a2d14", 5);
  // 橱窗里的蛋糕（差异：樱桃有无）
  box(c, 168, 316, 76, 10, 4, "#c9a227");
  box(c, 176, 288, 60, 30, 6, "#f6c6d3"); box(c, 184, 264, 44, 26, 6, "#fdf3d8");
  for (let i = 0; i < 5; i++) circ(c, 190 + i * 9, 266, 4.5, "#fff");
  if (v === 0) { circ(c, 206, 256, 7, "#c2183f"); line(c, 206, 250, 212, 242, "#3e7d4e", 2.5); }
  // 面包篮（差异：面包数量）
  poly(c, [[292, 326], [362, 326], [350, 356], [304, 356]], "#b5651d");
  const loaves = v ? 2 : 3;
  for (let i = 0; i < loaves; i++) {
    ell(c, 308 + i * 22, 320, 15, 10, "#e0a458", -0.25);
    line(c, 300 + i * 22, 314, 310 + i * 22, 320, "#b5651d", 2.4);
  }
  // 小蛋糕塔与姜饼人
  for (let i = 0; i < 3; i++) { box(c, 176 + i * 4, 232 + i * 16, 44 - i * 8, 14, 4, ["#8a5a3a", "#c98a5a", "#e8b478"][i]); }
  circ(c, 322, 238, 11, "#b5651d"); box(c, 314, 248, 16, 24, 7, "#b5651d");
  circ(c, 318, 236, 1.8, "#fff"); circ(c, 326, 236, 1.8, "#fff");
  circ(c, 322, 256, 2.6, "#c2183f"); circ(c, 322, 264, 2.6, "#2e7d6b");
  // 门与花环（差异：蝴蝶结颜色）
  box(c, 404, 216, 72, 164, 8, "#3e5c50");
  rr(c, 404, 216, 72, 164, 8); c.strokeStyle = "#2c443a"; c.lineWidth = 5; c.stroke();
  box(c, 420, 232, 40, 52, 6, "#ffe3ae");
  c.beginPath(); c.arc(440, 322, 25, 0, 7); c.strokeStyle = "#2e7d4e"; c.lineWidth = 11; c.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; circ(c, 440 + Math.cos(a) * 25, 322 + Math.sin(a) * 25, 3.4, "#c2183f"); }
  const bow = v ? "#e8b45a" : "#c2183f";
  poly(c, [[440, 348], [420, 338], [422, 358]], bow); poly(c, [[440, 348], [460, 338], [458, 358]], bow);
  circ(c, 440, 348, 5, bow);
  circ(c, 466, 306, 5, "#c9a227");
  // 路灯（差异：亮/灭）
  line(c, 62, 380, 62, 196, "#23202e", 7);
  poly(c, [[44, 196], [80, 196], [70, 168], [54, 168]], "#23202e");
  if (v === 0) glow(c, 62, 186, 66);
  box(c, 52, 172, 20, 24, 4, v ? "#5a6478" : "#ffd98a");
  // 雪地与雪人（差异：围巾颜色）
  c.fillStyle = "#eef2fb"; c.fillRect(0, 380, PW, 60);
  ell(c, 120, 384, 150, 20, "#f7faff"); ell(c, 430, 388, 170, 18, "#f7faff");
  circ(c, 96, 384, 30, "#ffffff"); circ(c, 96, 338, 21, "#ffffff");
  circ(c, 89, 334, 2.6, "#23202e"); circ(c, 103, 334, 2.6, "#23202e");
  poly(c, [[96, 340], [118, 344], [96, 348]], "#f28c38");
  box(c, 76, 354, 40, 11, 5, v ? "#2e7d6b" : "#c2183f");
  box(c, 104, 362, 11, 26, 4, v ? "#2e7d6b" : "#c2183f");
  line(c, 72, 378, 44, 358, "#6b4420", 4); line(c, 120, 378, 148, 356, "#6b4420", 4);
  circ(c, 96, 378, 3.4, "#23202e"); circ(c, 96, 392, 3.4, "#23202e");
  cat(c, 512, 384, 0.72, "#23202e", { collar: "#e8b45a" });
}

/* ---------- 场景 4：木偶剧场 ---------- */
function paintTheatre(c, v) {
  grad(c, [[0, "#2a1a4a"], [0.6, "#3a2560"], [1, "#1e1236"]]);
  // 背景幕：夜空、山丘、城堡
  box(c, 74, 62, 412, 300, 10, "#2c3a6e");
  speckle(c, 67, 46, "rgba(255,243,196,.9)", 1.6, 240);
  // 月亮（差异：月牙朝向）
  glow(c, 432, 116, 64, "rgba(220,228,255,");
  circ(c, 432, 116, 27, "#f4f1de");
  circ(c, v ? 418 : 446, 108, 23, "#2c3a6e");
  poly(c, [[74, 362], [190, 268], [300, 362]], "#2e5d50");
  poly(c, [[260, 362], [390, 282], [486, 362]], "#26503f");
  // 城堡与旗帜（差异：旗色）
  box(c, 438, 238, 38, 74, 3, "#8a7aa8"); box(c, 430, 222, 54, 20, 3, "#6e5f8e");
  box(c, 452, 196, 12, 30, 2, "#8a7aa8");
  line(c, 458, 196, 458, 172, "#d9d2e8", 3);
  poly(c, [[458, 172], [484, 179], [458, 187]], v ? "#2e8b8b" : "#e56b9f");
  box(c, 450, 268, 14, 24, 6, "#ffd98a"); box(c, 446, 240, 9, 12, 3, "#ffd98a");
  // 苹果树（差异：苹果颜色）
  line(c, 104, 362, 104, 282, "#4a2f1d", 11);
  circ(c, 104, 244, 46, "#2e7d4e"); circ(c, 72, 268, 32, "#35935c"); circ(c, 136, 268, 32, "#2a7046");
  const apple = v ? "#a8c256" : "#e4572e";
  for (const [ax, ay] of [[82, 232], [118, 222], [132, 256], [92, 268], [108, 250]]) circ(c, ax, ay, 6.5, apple);
  // 猫头鹰（差异：眼睛睁/闭）
  line(c, 238, 262, 330, 250, "#4a2f1d", 8);
  ell(c, 284, 222, 27, 34, "#8a5a3a"); ell(c, 284, 232, 18, 24, "#e8cfa8");
  poly(c, [[262, 196], [268, 178], [278, 194]], "#8a5a3a");
  poly(c, [[306, 196], [300, 178], [290, 194]], "#8a5a3a");
  circ(c, 273, 212, 10, "#fdf3d8"); circ(c, 295, 212, 10, "#fdf3d8");
  if (v === 0) { circ(c, 273, 212, 4.6, "#23202e"); circ(c, 295, 212, 4.6, "#23202e"); }
  else { line(c, 266, 212, 280, 212, "#23202e", 3); line(c, 288, 212, 302, 212, "#23202e", 3); }
  poly(c, [[279, 222], [289, 222], [284, 230]], "#f2a541");
  ell(c, 258, 230, 10, 22, "#75502f", 0.35); ell(c, 310, 230, 10, 22, "#75502f", -0.35);
  // 狐狸木偶（差异：围巾颜色）
  ell(c, 168, 330, 34, 40, "#e07b39");
  ell(c, 168, 344, 20, 26, "#fdf3d8");
  circ(c, 168, 278, 27, "#e07b39");
  poly(c, [[146, 262], [142, 230], [164, 250]], "#e07b39");
  poly(c, [[190, 262], [194, 230], [172, 250]], "#e07b39");
  poly(c, [[148, 256], [146, 240], [158, 250]], "#7a3a1d");
  poly(c, [[188, 256], [190, 240], [178, 250]], "#7a3a1d");
  ell(c, 168, 292, 15, 11, "#fdf3d8"); circ(c, 168, 286, 4.5, "#23202e");
  circ(c, 156, 272, 3.4, "#23202e"); circ(c, 180, 272, 3.4, "#23202e");
  box(c, 140, 300, 56, 13, 6, v ? "#c2183f" : "#2e8b8b");
  box(c, 182, 310, 13, 30, 5, v ? "#c2183f" : "#2e8b8b");
  c.beginPath(); c.arc(206, 352, 26, -0.6, 2.4); c.strokeStyle = "#e07b39"; c.lineWidth = 17; c.lineCap = "round"; c.stroke();
  circ(c, 226, 332, 10, "#fdf3d8");
  line(c, 168, 238, 168, 196, "rgba(255,255,255,.55)", 1.6); // 提线
  // 兔子木偶（差异：一只耳朵耷拉）
  ell(c, 392, 336, 30, 36, "#d9d2e8"); ell(c, 392, 350, 17, 23, "#ffffff");
  circ(c, 392, 288, 24, "#e6e0f2");
  ell(c, 380, 240, 9, 30, "#e6e0f2", -0.14); ell(c, 380, 242, 4.5, 20, "#f2b8c6", -0.14);
  if (v === 0) { ell(c, 404, 240, 9, 30, "#e6e0f2", 0.14); ell(c, 404, 242, 4.5, 20, "#f2b8c6", 0.14); }
  else { ell(c, 420, 272, 9, 28, "#e6e0f2", 0.95); ell(c, 420, 274, 4.5, 18, "#f2b8c6", 0.95); }
  circ(c, 383, 284, 3.2, "#23202e"); circ(c, 401, 284, 3.2, "#23202e");
  ell(c, 392, 294, 5, 3.6, "#e56b9f");
  box(c, 378, 300, 5, 9, 1, "#ffffff"); box(c, 384, 300, 5, 9, 1, "#ffffff");
  line(c, 392, 252, 392, 210, "rgba(255,255,255,.55)", 1.6);
  // 舞台地板
  box(c, 54, 362, 452, 34, 6, "#6b4420");
  for (let x = 80; x < 500; x += 42) line(c, x, 364, x - 8, 394, "rgba(40,22,8,.5)", 2.4);
  // 脚灯（差异：一盏熄灭）
  for (let i = 0; i < 7; i++) {
    const fx = 96 + i * 62, lit = !(v === 1 && i === 2);
    if (lit) glow(c, fx, 404, 40);
    circ(c, fx, 404, 11, lit ? "#ffd98a" : "#5a6478");
    box(c, fx - 13, 412, 26, 8, 3, "#8a6a35");
  }
  // 两侧幕布与顶部帷幔
  for (const side of [0, 1]) {
    const x0 = side ? PW - 74 : 0;
    c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + (side ? 74 : 74), 0);
    c.bezierCurveTo(x0 + (side ? 26 : 48), 150, x0 + (side ? 40 : 34), 290, x0 + (side ? 66 : 8), 440);
    c.lineTo(x0 + (side ? 74 : 0), 440); c.closePath();
    c.fillStyle = "#8e2434"; c.fill();
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      const fx = x0 + (side ? 58 - i * 16 : 16 + i * 16);
      c.moveTo(fx, 0); c.bezierCurveTo(fx + (side ? -14 : 14), 160, fx + (side ? -6 : 6), 300, fx + (side ? 8 : -8), 440);
      c.strokeStyle = "rgba(60,8,18,.55)"; c.lineWidth = 7; c.stroke();
    }
    box(c, side ? PW - 66 : 44, 300, 22, 10, 5, "#e8b45a");
  }
  box(c, 0, 0, PW, 44, 0, "#8e2434");
  for (let i = 0; i < 10; i++) { c.beginPath(); c.arc(28 + i * 56, 44, 28, 0, Math.PI); c.fillStyle = "#8e2434"; c.fill(); }
  // 横幅星星（差异：数量）
  const stars = v ? 3 : 5;
  for (let i = 0; i < stars; i++) star(c, 280 + (i - (stars - 1) / 2) * 52, 24, 11, "#ffd166");
  sign(c, 280, 424, 150, "PUPPET SHOW", "#4a2d14");
}

/* ---------- 场景 5：灯塔守望人的房间 ---------- */
function paintLighthouse(c, v) {
  grad(c, [[0, "#33506b"], [0.7, "#27435e"], [1, "#1b3049"]]);
  for (let y = 40; y < 420; y += 44) line(c, 0, y, PW, y, "rgba(255,255,255,.05)", 3);
  // 圆形舷窗与海景
  circ(c, 158, 158, 118, "#8a6a35"); circ(c, 158, 158, 106, "#a8d8ea");
  c.save(); c.beginPath(); c.arc(158, 158, 106, 0, 7); c.clip();
  const sea = c.createLinearGradient(0, 60, 0, 270);
  sea.addColorStop(0, "#f2c48d"); sea.addColorStop(0.55, "#7fb6c9"); sea.addColorStop(1, "#2e7d9b");
  c.fillStyle = sea; c.fillRect(40, 40, 240, 240);
  circ(c, 96, 104, 22, "#ffe9a8"); glow(c, 96, 104, 66);
  // 海鸥（差异：数量）
  const gull = (x, y, s) => {
    c.beginPath(); c.arc(x - 10 * s, y, 10 * s, Math.PI * 1.15, Math.PI * 1.85);
    c.arc(x + 10 * s, y, 10 * s, Math.PI * 1.15, Math.PI * 1.85);
    c.strokeStyle = "#33506b"; c.lineWidth = 3 * s; c.lineCap = "round"; c.stroke();
  };
  gull(196, 96, 1); if (v === 0) gull(232, 122, 0.75);
  // 帆船（差异：帆色）
  poly(c, [[118, 216], [196, 216], [182, 234], [132, 234]], "#6b4420");
  line(c, 156, 216, 156, 150, "#4a2d14", 4.5);
  poly(c, [[160, 154], [160, 210], [194, 210]], v ? "#c75146" : "#fdf3d8");
  poly(c, [[152, 160], [152, 210], [124, 210]], v ? "#a83a32" : "#f2e3c2");
  for (let i = 0; i < 6; i++) {
    c.beginPath(); c.arc(66 + i * 38, 248 + (i % 2) * 10, 16, Math.PI * 1.05, Math.PI * 1.95);
    c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 3.4; c.stroke();
  }
  c.restore();
  circ(c, 158, 158, 118, "rgba(0,0,0,0)");
  c.beginPath(); c.arc(158, 158, 112, 0, 7); c.strokeStyle = "#6e5426"; c.lineWidth = 7; c.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; circ(c, 158 + Math.cos(a) * 112, 158 + Math.sin(a) * 112, 4.5, "#c9a227"); }
  // 海图（差异：图钉有无）
  box(c, 392, 168, 128, 96, 6, "#e8d5a8");
  poly(c, [[404, 196], [452, 182], [486, 208], [452, 240], [410, 232]], "#b7c98a");
  c.beginPath(); c.moveTo(404, 248); c.bezierCurveTo(440, 214, 470, 238, 506, 196);
  c.strokeStyle = "#4a90c2"; c.lineWidth = 3; c.setLineDash([7, 5]); c.stroke(); c.setLineDash([]);
  if (v === 0) { circ(c, 456, 216, 8, "#c2183f"); circ(c, 453, 213, 2.6, "#ffb3c2"); }
  // 时钟（差异：时间）
  clock(c, 456, 96, 40, v ? Math.PI * 0.72 : -Math.PI * 0.42, v ? -Math.PI / 2 : Math.PI * 0.28);
  // 桌子
  box(c, 56, 352, 448, 17, 5, "#6b4420"); box(c, 76, 369, 17, 56, 4, "#4a2d14"); box(c, 468, 369, 17, 56, 4, "#4a2d14");
  c.fillStyle = "#12263c"; c.fillRect(0, 425, PW, 15);
  // 灯塔模型（差异：灯亮/灭）
  poly(c, [[76, 352], [118, 352], [110, 282], [84, 282]], "#fdf3d8");
  poly(c, [[82, 322], [112, 322], [110, 300], [84, 300]], "#c75146");
  box(c, 82, 262, 30, 22, 3, "#33506b");
  if (v === 0) { glow(c, 97, 273, 58); circ(c, 97, 273, 8, "#ffd98a"); }
  else circ(c, 97, 273, 8, "#5a6478");
  poly(c, [[78, 262], [116, 262], [97, 244]], "#c75146");
  box(c, 90, 330, 14, 22, 6, "#33506b");
  // 茶杯（差异：蒸汽有无）
  box(c, 272, 326, 46, 26, 7, "#e56b9f");
  c.beginPath(); c.arc(322, 338, 11, -1.2, 1.2); c.strokeStyle = "#e56b9f"; c.lineWidth = 5; c.stroke();
  ell(c, 295, 326, 23, 5, "#8a5a3a");
  box(c, 264, 350, 62, 6, 3, "#fdf3d8");
  if (v === 0) for (const sx of [286, 302]) {
    c.beginPath(); c.moveTo(sx, 316); c.bezierCurveTo(sx - 7, 304, sx + 7, 296, sx, 284);
    c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 3.4; c.lineCap = "round"; c.stroke();
  }
  // 望远镜（差异：角度）
  const ta = v ? -0.18 : -0.62;
  c.save(); c.translate(392, 322); c.rotate(ta);
  box(c, -8, -11, 96, 22, 9, "#c9a227"); box(c, 74, -14, 22, 28, 6, "#8a6a35");
  box(c, -26, -8, 20, 16, 6, "#6b4420"); circ(c, 96, 0, 9, "#a8d8ea");
  c.restore();
  line(c, 392, 330, 368, 356, "#4a2d14", 6); line(c, 392, 330, 416, 356, "#4a2d14", 6); line(c, 392, 330, 392, 358, "#4a2d14", 6);
  // 书、绳圈、油灯
  bookRow(c, 168, 352, 5, 71, 48);
  c.beginPath(); c.arc(478, 332, 21, 0, 7); c.strokeStyle = "#c9a876"; c.lineWidth = 8; c.stroke();
  c.beginPath(); c.arc(478, 332, 11, 0, 7); c.strokeStyle = "#b08d55"; c.lineWidth = 6; c.stroke();
  // 雨靴（差异：颜色）
  const boot = v ? "#c2183f" : "#e8b45a";
  for (const bx of [452, 492]) {
    box(c, bx, 378, 24, 38, 5, boot);
    poly(c, [[bx, 404], [bx + 38, 404], [bx + 38, 420], [bx, 420]], boot);
    box(c, bx - 2, 374, 28, 9, 4, "rgba(0,0,0,.25)");
  }
  cat(c, 140, 396, 0.78, "#e8e2d4", { collar: "#2e8b8b" });
  sign(c, 320, 404, 150, "KEEPER'S ROOM", "#27435e");
}

/* ---------- 场景 6：夜行列车包厢 ---------- */
function paintTrain(c, v) {
  grad(c, [[0, "#4a2c3a"], [0.65, "#3a2230"], [1, "#2a1824"]]);
  for (let x = 30; x < PW; x += 64) line(c, x, 0, x, 440, "rgba(255,220,180,.05)", 10);
  // 行李架与箱子（差异：贴纸）
  box(c, 330, 128, 206, 10, 4, "#6b4420");
  line(c, 344, 128, 344, 104, "#8a6a35", 4); line(c, 522, 128, 522, 104, "#8a6a35", 4);
  box(c, 356, 76, 92, 52, 9, "#8a5a3a"); box(c, 356, 96, 92, 8, 3, "#6e4630");
  box(c, 392, 76, 9, 52, 3, "#5a3a1a"); box(c, 420, 76, 9, 52, 3, "#5a3a1a");
  if (v === 0) star(c, 402, 102, 13, "#ffd166");
  else circ(c, 402, 102, 10, "#7fb069");
  box(c, 460, 84, 66, 44, 8, "#2e7d6b"); box(c, 460, 102, 66, 7, 3, "#1f5c4f");
  circ(c, 493, 106, 7, "#e8b45a");
  // 车窗与夜景
  box(c, 56, 62, 252, 212, 26, "#1d2b4f");
  c.save(); rr(c, 56, 62, 252, 212, 26); c.clip();
  const sky = c.createLinearGradient(0, 62, 0, 274);
  sky.addColorStop(0, "#1d2b4f"); sky.addColorStop(0.65, "#3a4a7a"); sky.addColorStop(1, "#2e5d50");
  c.fillStyle = sky; c.fillRect(56, 62, 252, 212);
  speckle(c, 83, 34, "rgba(255,243,196,.9)", 1.5, 190);
  // 月亮（差异：满月/月牙）
  glow(c, 138, 118, 70, "rgba(220,228,255,");
  circ(c, 138, 118, 27, "#f4f1de");
  if (v === 1) circ(c, 152, 110, 23, "#26355e");
  else { circ(c, 128, 110, 5, "rgba(190,180,150,.6)"); circ(c, 146, 128, 4, "rgba(190,180,150,.6)"); }
  poly(c, [[40, 274], [130, 196], [220, 274]], "#26503f");
  poly(c, [[170, 274], [268, 188], [340, 274]], "#1f4438");
  for (const [tx, ty, ts] of [[92, 238, 1], [238, 226, 1.2], [282, 246, 0.85]]) {
    poly(c, [[tx, ty - 34 * ts], [tx - 14 * ts, ty], [tx + 14 * ts, ty]], "#16332a");
    poly(c, [[tx, ty - 48 * ts], [tx - 11 * ts, ty - 18 * ts], [tx + 11 * ts, ty - 18 * ts]], "#1c4034");
  }
  // 信号灯（差异：红/绿）
  line(c, 292, 274, 292, 216, "#23202e", 6);
  box(c, 280, 188, 24, 34, 6, "#23202e");
  glow(c, 292, 205, 34, v ? "rgba(255,90,90," : "rgba(110,255,170,");
  circ(c, 292, 205, 8, v ? "#ff5d5d" : "#51e39a");
  c.restore();
  rr(c, 56, 62, 252, 212, 26); c.strokeStyle = "#8a6a35"; c.lineWidth = 9; c.stroke();
  line(c, 182, 62, 182, 274, "#8a6a35", 6);
  // 窗帘与束带（差异：束带有无，帘形随之变化）
  c.beginPath(); c.moveTo(308, 56); c.lineTo(356, 56);
  if (v === 0) c.bezierCurveTo(330, 130, 322, 170, 338, 210);
  else c.bezierCurveTo(344, 140, 344, 220, 348, 282);
  c.lineTo(308, 282); c.closePath(); c.fillStyle = "#8e2434"; c.fill();
  for (let i = 0; i < 3; i++) line(c, 320 + i * 12, 62, 322 + i * 9, 276, "rgba(60,8,18,.5)", 5);
  if (v === 0) { box(c, 316, 196, 34, 12, 6, "#e8b45a"); circ(c, 333, 202, 6, "#c98a2e"); }
  // 壁灯（差异：灯罩颜色）
  glow(c, 96, 44, 52);
  poly(c, [[72, 52], [120, 52], [106, 24], [86, 24]], v ? "#7fd8c9" : "#ffb84d");
  line(c, 96, 52, 96, 62, "#8a6a35", 5);
  // 海报（差异：火车颜色）
  box(c, 392, 162, 128, 118, 6, "#fdf3d8");
  rr(c, 392, 162, 128, 118, 6); c.strokeStyle = "#8a6a35"; c.lineWidth = 4; c.stroke();
  circ(c, 492, 188, 13, "#f2a541");
  poly(c, [[400, 238], [452, 202], [512, 238]], "#7fb069");
  const trainCol = v ? "#2e8b8b" : "#c75146";
  box(c, 416, 222, 62, 24, 5, trainCol); box(c, 462, 208, 20, 38, 4, trainCol);
  box(c, 466, 214, 12, 12, 2, "#ffe3ae");
  for (const wx of [428, 448, 472]) { circ(c, wx, 250, 7, "#23202e"); circ(c, wx, 250, 3, "#c9c9c9"); }
  line(c, 402, 258, 512, 258, "#6b4420", 4);
  c.fillStyle = "#4a2c3a"; c.font = "bold 16px Georgia, serif"; c.textAlign = "center";
  c.fillText("NIGHT LINE", 456, 176);
  // 座椅
  box(c, 44, 330, 300, 74, 18, "#5c2e4a");
  box(c, 44, 296, 300, 52, 18, "#6e3858");
  for (let x = 84; x < 340; x += 52) line(c, x, 302, x, 398, "rgba(30,10,24,.45)", 5);
  for (let i = 0; i < 10; i++) circ(c, 70 + i * 28, 322, 3.4, "#e8b45a");
  box(c, 356, 330, 168, 74, 18, "#2e5d6b");
  box(c, 356, 296, 168, 52, 18, "#386e7d");
  for (let x = 396; x < 520; x += 44) line(c, x, 302, x, 398, "rgba(10,30,36,.45)", 5);
  // 小桌、茶杯（差异：杯纹）、书
  box(c, 300, 356, 108, 12, 5, "#6b4420"); line(c, 354, 368, 354, 408, "#4a2d14", 8);
  box(c, 322, 330, 38, 26, 7, "#fdf3d8");
  c.beginPath(); c.arc(364, 342, 10, -1.2, 1.2); c.strokeStyle = "#fdf3d8"; c.lineWidth = 5; c.stroke();
  if (v === 0) { box(c, 322, 338, 38, 5, 2, "#c75146"); box(c, 322, 347, 38, 5, 2, "#c75146"); }
  else for (const dx of [330, 341, 352]) circ(c, dx, 343, 3.4, "#2e8b8b");
  ell(c, 341, 330, 19, 4.5, "#8a5a3a");
  box(c, 372, 338, 30, 18, 3, "#4a6fa5"); box(c, 375, 341, 24, 3, 1, "#ffe9bd");
  // 猫篮与蝴蝶结（差异：蝴蝶结有无）
  ell(c, 150, 398, 66, 24, "#b5651d");
  for (let i = 0; i < 7; i++) line(c, 96 + i * 18, 384, 100 + i * 18, 410, "rgba(90,50,20,.55)", 3.4);
  cat(c, 150, 366, 0.88, "#4a3a52", { collar: "#e8b45a", bow: v === 0 ? "#e56b9f" : null });
  // 地毯与车票
  c.fillStyle = "#1e1018"; c.fillRect(0, 416, PW, 24);
  ell(c, 300, 428, 190, 11, "#6e3858");
  box(c, 452, 404, 58, 26, 4, "#f4ead2");
  line(c, 458, 413, 502, 413, "#c75146", 3); line(c, 458, 421, 492, 421, "#8a7aa8", 3);
}

/* ---------- 场景注册表：差异坐标与画家分支对应 ---------- */
export const SCENES = [
  { id: "botanist", name: "The Botanist's Window", sub: "Glasshouse dawn", paint: paintBotanist,
    diffs: [
      { x: 150, y: 105, r: 40, label: "The sun became the moon" },
      { x: 302, y: 130, r: 30, label: "The little bird flew away" },
      { x: 462, y: 118, r: 34, label: "The lantern went out" },
      { x: 385, y: 232, r: 30, label: "The butterfly changed colour" },
      { x: 432, y: 262, r: 36, label: "The shelf flowers changed colour" },
      { x: 185, y: 306, r: 34, label: "The cat lost its bell" },
      { x: 324, y: 388, r: 40, label: "The watering can changed colour" },
      { x: 468, y: 378, r: 42, label: "The sign now reads MOSS" },
    ] },
  { id: "cartographer", name: "The Cartographer's Desk", sub: "Maps & compasses", paint: paintCartographer,
    diffs: [
      { x: 210, y: 150, r: 52, label: "The voyage route changed colour" },
      { x: 452, y: 104, r: 48, label: "The compass needle swung round" },
      { x: 524, y: 52, r: 28, label: "A star vanished from the round window" },
      { x: 468, y: 262, r: 50, label: "The globe's continents changed colour" },
      { x: 112, y: 292, r: 30, label: "One candle went out" },
      { x: 316, y: 300, r: 42, label: "The ship's sail stripes changed" },
      { x: 457, y: 316, r: 30, label: "The ink bottle lost its cap" },
      { x: 270, y: 398, r: 32, label: "One book changed colour" },
    ] },
  { id: "bakery", name: "The Baker's Snowy Window", sub: "Snowfall & warm bread", paint: paintBakery,
    diffs: [
      { x: 469, y: 40, r: 38, label: "The chimney smoke thinned" },
      { x: 304, y: 128, r: 52, label: "The sign now reads CAKE" },
      { x: 268, y: 182, r: 52, label: "The awning stripes changed colour" },
      { x: 206, y: 264, r: 36, label: "The cake lost its cherry" },
      { x: 327, y: 330, r: 40, label: "A loaf is missing from the basket" },
      { x: 440, y: 336, r: 42, label: "The wreath bow changed colour" },
      { x: 62, y: 186, r: 34, label: "The street lamp went out" },
      { x: 96, y: 352, r: 40, label: "The snowman's scarf changed colour" },
    ] },
  { id: "theatre", name: "The Puppet Theatre", sub: "Fox, owl & rabbit", paint: paintTheatre,
    diffs: [
      { x: 280, y: 24, r: 60, label: "Stars vanished from the banner" },
      { x: 432, y: 116, r: 40, label: "The crescent moon flipped" },
      { x: 458, y: 180, r: 32, label: "The castle flag changed colour" },
      { x: 104, y: 250, r: 48, label: "The apples turned green" },
      { x: 284, y: 216, r: 40, label: "The owl fell asleep" },
      { x: 168, y: 308, r: 44, label: "The fox's scarf changed colour" },
      { x: 406, y: 252, r: 44, label: "The rabbit's ear flopped down" },
      { x: 220, y: 404, r: 32, label: "One footlight went out" },
    ] },
  { id: "lighthouse", name: "The Lighthouse Keeper's Room", sub: "Sea air & lamplight", paint: paintLighthouse,
    diffs: [
      { x: 158, y: 182, r: 52, label: "The ship's sails turned red" },
      { x: 214, y: 108, r: 44, label: "A gull vanished" },
      { x: 456, y: 96, r: 46, label: "The clock shows another time" },
      { x: 456, y: 216, r: 36, label: "The chart pin is gone" },
      { x: 97, y: 282, r: 42, label: "The model lighthouse went dark" },
      { x: 295, y: 318, r: 38, label: "The tea stopped steaming" },
      { x: 420, y: 316, r: 52, label: "The telescope tilted" },
      { x: 478, y: 398, r: 46, label: "The boots changed colour" },
    ] },
  { id: "train", name: "The Night Train Compartment", sub: "Moonlit miles", paint: paintTrain,
    diffs: [
      { x: 96, y: 40, r: 36, label: "The wall lamp shade changed colour" },
      { x: 138, y: 118, r: 40, label: "The full moon became a crescent" },
      { x: 402, y: 102, r: 36, label: "The suitcase sticker changed" },
      { x: 292, y: 205, r: 34, label: "The signal turned red" },
      { x: 330, y: 190, r: 48, label: "The curtain lost its tieback" },
      { x: 452, y: 228, r: 46, label: "The poster train changed colour" },
      { x: 341, y: 343, r: 34, label: "The teacup pattern changed" },
      { x: 162, y: 316, r: 40, label: "The cat lost its bow" },
    ] },
];
