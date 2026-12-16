// 音效：全部用 WebAudio 现场合成，不加载任何外部音频文件
let ctx = null;

// 懒创建音频上下文（必须在用户手势之后调用）
function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

// 播放一个带包络的单音
function tone(freq, dur = 0.16, type = "sine", gain = 0.12, when = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + when;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}

// 找到一处不同：清脆的双音铃声，连击越高音越高
export function sndFound(streak = 1) {
  const base = 660 + Math.min(streak, 8) * 45;
  tone(base, 0.18, "sine", 0.14);
  tone(base * 1.5, 0.24, "sine", 0.1, 0.07);
}

// 点错：低沉的闷响
export function sndWrong() {
  tone(150, 0.22, "triangle", 0.16);
  tone(112, 0.28, "triangle", 0.12, 0.05);
}

// 使用提示：柔和的竖琴滑音
export function sndHint() {
  [523, 659, 784].forEach((f, i) => tone(f, 0.22, "sine", 0.08, i * 0.06));
}

// 眨眼镜开关：短促的咔哒
export function sndBlink(on) { tone(on ? 880 : 587, 0.07, "square", 0.045); }

// 过关：一段小小的庆祝琶音
export function sndWin() {
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.34, "sine", 0.12, i * 0.11));
}

// 失败：下行的两音
export function sndLose() {
  tone(392, 0.3, "triangle", 0.12);
  tone(311, 0.45, "triangle", 0.12, 0.18);
}
