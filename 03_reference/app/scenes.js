// 场景渲染层：帧号 → 画面。零随机、零外部资源，逐帧确定性（同帧两次渲染像素一致）。
export const easeOut = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
export const easeInOut = (p) => {
  const x = Math.min(1, Math.max(0, p));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

export function frameInfo(spec, i) {
  const total = spec.fps * spec.duration;
  const frame = Math.max(0, Math.min(total - 1, Math.round(i)));
  const sc = spec.scenes.find((s) => frame >= s.start && frame < s.end) || spec.scenes[spec.scenes.length - 1];
  const local = frame - sc.start;
  const len = sc.end - sc.start;
  return { frame, total, t: frame / spec.fps, scene: sc, local, len, progress: local / len };
}

export function captionAt(spec, i) {
  const { scene, local } = frameInfo(spec, i);
  const c = spec.copy;
  const stride = spec.timing.featureStride;
  if (scene.role === "hook") return c.hook + " | " + c.hookSub;
  if (scene.role === "features") {
    const idx = Math.min(c.features.length - 1, Math.floor(local / stride));
    return c.features[idx];
  }
  return c.cta + " | " + c.price;
}

function rrect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawFrame(ctx, spec, i) {
  const { w, h } = spec.canvas;
  const P = spec.palette;
  const { frame, local, progress, scene } = frameInfo(spec, i);
  const c = spec.copy;

  // 背景：上下双色竖向渐变（逐帧一致）
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, P.bg0);
  g.addColorStop(1, P.bg1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (scene.role === "hook") {
    const a = easeOut(local / 24);
    ctx.globalAlpha = a;
    ctx.fillStyle = P.accent;
    rrect(ctx, w / 2 - 150, 420 - 200 * (1 - a), 300, 12, 6);
    ctx.fill();
    ctx.fillStyle = P.text;
    ctx.font = "bold 132px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.hook, w / 2, 760 - 60 * (1 - a));
    ctx.fillStyle = P.muted;
    ctx.font = "44px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.hookSub, w / 2, 900);
    // 产品剪影：桌面空气净化器（顶出风环 + 机身 + 进风百叶 + 指示灯 + 底座）
    ctx.globalAlpha = 1;
    ctx.fillStyle = P.frame;
    ctx.beginPath();
    ctx.ellipse(w / 2, 1090, 168, 46, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = P.glow;
    rrect(ctx, w / 2 - 130, 1058, 260, 44, 22);
    ctx.fill();
    ctx.fillStyle = P.shade;
    rrect(ctx, w / 2 - 148, 1110, 296, 320, 48);
    ctx.fill();
    ctx.strokeStyle = P.frame;
    ctx.lineWidth = 12;
    for (let k = 0; k < 5; k++) {
      const y = 1210 + k * 40;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 100, y);
      ctx.lineTo(w / 2 + 100, y);
      ctx.stroke();
    }
    ctx.fillStyle = P.accent;
    rrect(ctx, w / 2 - 46, 1140, 92, 30, 15);
    ctx.fill();
    ctx.fillStyle = P.frame;
    rrect(ctx, w / 2 - 170, 1440, 340, 70, 30);
    ctx.fill();
  } else if (scene.role === "features") {
    const stride = spec.timing.featureStride;
    ctx.fillStyle = P.text;
    ctx.font = "bold 72px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.sectionTitle, w / 2, 300);
    c.features.forEach((txt, k) => {
      const start = k * stride;
      const p = easeInOut((local - start) / 36);
      if (local < start) return;
      const y = 560 + k * 300;
      ctx.globalAlpha = p;
      ctx.fillStyle = P.card;
      rrect(ctx, 120 + 80 * (1 - p), y, w - 240, 220, 36);
      ctx.fill();
      ctx.fillStyle = P.accent;
      ctx.font = "bold 60px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
      ctx.fillText("0" + (k + 1), 250, y + 110);
      ctx.fillStyle = P.text;
      ctx.font = "bold 64px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(txt, 330, y + 112);
      ctx.textAlign = "center";
      ctx.globalAlpha = 1;
    });
  } else {
    const p = easeOut(local / 30);
    ctx.fillStyle = P.text;
    ctx.font = "bold 88px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.globalAlpha = p;
    ctx.fillText(c.cta, w / 2, 760);
    ctx.fillStyle = P.pill;
    rrect(ctx, w / 2 - 230, 900, 460, 170, 85);
    ctx.fill();
    ctx.fillStyle = P.text;
    ctx.font = "bold 96px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.price, w / 2, 988);
    ctx.globalAlpha = 1;
    ctx.fillStyle = P.muted;
    ctx.font = "40px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.ctaFoot, w / 2, 1160);
  }

  // 进度条（全片常驻）：底槽 + 按帧号线性增长的高亮
  ctx.fillStyle = P.barTrack;
  ctx.fillRect(0, h - 24, w, 24);
  ctx.fillStyle = P.accent;
  ctx.fillRect(0, h - 24, Math.round(w * (frame + 1) / (spec.fps * spec.duration)), 24);
  return frame;
}
