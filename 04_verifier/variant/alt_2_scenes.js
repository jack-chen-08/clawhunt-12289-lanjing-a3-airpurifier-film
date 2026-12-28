// 等价实现 B：分层函数式绘制（矩形圆角逐个 arc 拼）+ 灯体加暖色径向光晕，输出与参考解同判。
export const easeOut = (p) => { const x = Math.min(1, Math.max(0, p)); return 1 - (1 - x) * (1 - x) * (1 - x); };
export const easeInOut = (p) => { const x = Math.min(1, Math.max(0, p)); return 0.5 - 0.5 * Math.cos(Math.PI * x); };

export function frameInfo(spec, i) {
  const total = spec.fps * spec.duration;
  const frame = Math.min(total - 1, Math.max(0, Math.round(i)));
  const sc = spec.scenes.reduce((acc, s) => (frame >= s.start && frame < s.end ? s : acc), spec.scenes[0]);
  const len = sc.end - sc.start;
  const local = frame - sc.start;
  return { frame, total, t: frame / spec.fps, scene: sc, local, len, progress: local / len };
}

export function captionAt(spec, i) {
  const { scene, local } = frameInfo(spec, i);
  const c = spec.copy;
  switch (scene.role) {
    case "hook":
      return c.hook + " | " + c.hookSub;
    case "features":
      return c.features[Math.min(c.features.length - 1, Math.floor(local / spec.timing.featureStride))];
    default:
      return c.cta + " | " + c.price;
  }
}

function panel(ctx, x, y, w, h, r, color, alpha) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.save();
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawFrame(ctx, spec, i) {
  const W = spec.canvas.w, H = spec.canvas.h, P = spec.palette, c = spec.copy;
  const { frame, local, scene } = frameInfo(spec, i);

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, P.bg0);
  grad.addColorStop(1, P.bg1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (scene.role === "hook") {
    const t = easeOut(local / 26);
    panel(ctx, W / 2 - 150, 420 - 200 * (1 - t), 300, 12, 6, P.accent, t);
    ctx.save();
    ctx.globalAlpha = t;
    ctx.fillStyle = P.text;
    ctx.font = "bold 130px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.hook, W / 2, 760 - 64 * (1 - t));
    ctx.fillStyle = P.muted;
    ctx.font = "44px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.hookSub, W / 2, 900);
    ctx.restore();

    // 柔和冷光晕（径向渐变：浅青 → 透明，不占用卡片/胶囊色域）
    const halo = ctx.createRadialGradient(W / 2, 1260, 20, W / 2, 1260, 300);
    halo.addColorStop(0, "#e6f6ff");
    halo.addColorStop(1, "rgba(230,246,255,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(W / 2, 1260, 300, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = P.frame;
    ctx.beginPath(); ctx.ellipse(W / 2, 1090, 168, 46, 0, 0, Math.PI * 2); ctx.fill();
    panel(ctx, W / 2 - 130, 1058, 260, 44, 22, P.glow);
    panel(ctx, W / 2 - 148, 1110, 296, 320, 48, P.shade);
    ctx.save();
    ctx.strokeStyle = P.frame;
    ctx.lineWidth = 12;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 - 100, 1210 + k * 40);
      ctx.lineTo(W / 2 + 100, 1210 + k * 40);
      ctx.stroke();
    }
    ctx.restore();
    panel(ctx, W / 2 - 46, 1140, 92, 30, 15, P.accent);
    panel(ctx, W / 2 - 170, 1440, 340, 70, 30, P.frame);
  } else if (scene.role === "features") {
    ctx.fillStyle = P.text;
    ctx.font = "bold 72px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.sectionTitle, W / 2, 300);
    c.features.forEach((txt, k) => {
      const begin = k * spec.timing.featureStride;
      if (local < begin) return;
      const p = easeInOut((local - begin) / 38);
      const y = 560 + k * 300;
      panel(ctx, 120 + 80 * (1 - p), y, W - 240, 220, 36, P.card, p);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = P.accent;
      ctx.font = "bold 60px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
      ctx.fillText("0" + (k + 1), 250, y + 110);
      ctx.fillStyle = P.text;
      ctx.font = "bold 64px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(txt, 330, y + 112);
      ctx.restore();
    });
  } else {
    const p = easeOut(local / 28);
    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = P.text;
    ctx.font = "bold 88px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.cta, W / 2, 760);
    ctx.restore();
    panel(ctx, W / 2 - 230, 900, 460, 170, 85, P.pill);
    ctx.fillStyle = P.text;
    ctx.font = "bold 96px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.price, W / 2, 988);
    ctx.fillStyle = P.muted;
    ctx.font = "40px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.ctaFoot, W / 2, 1160);
  }

  // 进度条：底槽 + 线性增长
  ctx.fillStyle = P.barTrack;
  ctx.fillRect(0, H - 24, W, 24);
  ctx.fillStyle = P.accent;
  ctx.fillRect(0, H - 24, Math.round(W * (frame + 1) / (spec.fps * spec.duration)), 24);
  return frame;
}
