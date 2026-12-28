// 等价实现 A：roundRect 原生 API + 先画进度条再画内容，输出与参考解同判（净化器剪影用原生 roundRect 绘制）。
export const easeOut = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
export const easeInOut = (p) => { const x = Math.min(1, Math.max(0, p)); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };

export function frameInfo(spec, i) {
  const total = spec.fps * spec.duration;
  const frame = Math.max(0, Math.min(total - 1, Math.round(i)));
  let sc = spec.scenes[spec.scenes.length - 1];
  for (const s of spec.scenes) if (frame >= s.start && frame < s.end) { sc = s; break; }
  const len = sc.end - sc.start;
  const local = frame - sc.start;
  return { frame, total, t: frame / spec.fps, scene: sc, local, len, progress: len ? local / len : 0 };
}

export function captionAt(spec, i) {
  const info = frameInfo(spec, i);
  const c = spec.copy;
  if (info.scene.role === "hook") return `${c.hook} | ${c.hookSub}`;
  if (info.scene.role === "features") {
    const k = Math.min(c.features.length - 1, Math.trunc(info.local / spec.timing.featureStride));
    return c.features[k];
  }
  return `${c.cta} | ${c.price}`;
}

export function drawFrame(ctx, spec, i) {
  const W = spec.canvas.w, H = spec.canvas.h, P = spec.palette, c = spec.copy;
  const { frame, local, scene } = frameInfo(spec, i);
  const total = spec.fps * spec.duration;

  // 进度条先画（顺序与参考解不同，结果像素同）
  ctx.fillStyle = P.barTrack;
  ctx.fillRect(0, H - 24, W, 24);
  ctx.fillStyle = P.accent;
  ctx.fillRect(0, H - 24, Math.floor(W * (frame + 1) / total), 24);

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, P.bg0);
  bg.addColorStop(1, P.bg1);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H - 24);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.globalAlpha = 1;

  if (scene.role === "hook") {
    const a = easeOut((local + 1) / 25);
    ctx.globalAlpha = a;
    ctx.fillStyle = P.accent;
    ctx.beginPath(); ctx.roundRect(W / 2 - 150, 420 - 200 * (1 - a), 300, 12, 6); ctx.fill();
    ctx.fillStyle = P.text;
    ctx.font = "900 128px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.hook, W / 2, 760 - 56 * (1 - a));
    ctx.fillStyle = P.muted;
    ctx.font = "normal 42px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.hookSub, W / 2, 900);
    ctx.globalAlpha = 1;
    // 净化器：顶出风环 + 机身圆角矩形 + 进风百叶 + 指示灯 + 底座
    ctx.fillStyle = P.frame;
    ctx.beginPath(); ctx.ellipse(W / 2, 1090, 168, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.glow;
    ctx.beginPath(); ctx.roundRect(W / 2 - 130, 1058, 260, 44, 22); ctx.fill();
    ctx.fillStyle = P.shade;
    ctx.beginPath(); ctx.roundRect(W / 2 - 148, 1110, 296, 320, 48); ctx.fill();
    ctx.strokeStyle = P.frame;
    ctx.lineWidth = 12;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 - 100, 1210 + k * 40);
      ctx.lineTo(W / 2 + 100, 1210 + k * 40);
      ctx.stroke();
    }
    ctx.fillStyle = P.accent;
    ctx.beginPath(); ctx.roundRect(W / 2 - 46, 1140, 92, 30, 15); ctx.fill();
    ctx.fillStyle = P.frame;
    ctx.beginPath(); ctx.roundRect(W / 2 - 170, 1440, 340, 70, 30); ctx.fill();
  } else if (scene.role === "features") {
    ctx.fillStyle = P.text;
    ctx.font = "bold 70px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.sectionTitle, W / 2, 300);
    for (let k = 0; k < c.features.length; k++) {
      const start = k * spec.timing.featureStride;
      if (local < start) continue;
      const p = easeInOut((local - start + 1) / 37);
      const y = 560 + 300 * k;
      ctx.globalAlpha = p;
      ctx.fillStyle = P.card;
      ctx.beginPath(); ctx.roundRect(120 + 80 * (1 - p), y, W - 240, 220, 36); ctx.fill();
      ctx.fillStyle = P.accent;
      ctx.font = "bold 58px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
      ctx.fillText("0" + (k + 1), 250, y + 110);
      ctx.fillStyle = P.text;
      ctx.font = "bold 62px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(c.features[k], 330, y + 112);
      ctx.textAlign = "center";
      ctx.globalAlpha = 1;
    }
  } else {
    const p = easeOut((local + 1) / 31);
    ctx.globalAlpha = p;
    ctx.fillStyle = P.text;
    ctx.font = "bold 86px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.cta, W / 2, 760);
    ctx.fillStyle = P.pill;
    ctx.beginPath(); ctx.roundRect(W / 2 - 232, 900, 464, 172, 86); ctx.fill();
    ctx.fillStyle = P.text;
    ctx.font = "bold 94px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.price, W / 2, 988);
    ctx.globalAlpha = 1;
    ctx.fillStyle = P.muted;
    ctx.font = "40px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.ctaFoot, W / 2, 1160);
  }
  return frame;
}
