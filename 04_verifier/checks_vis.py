#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""画面断言（V*）——采样帧像素颜色/哈希，不比对整图（允许字体与排版差异）。"""
import hashlib
import verify_lib as VL


def render(pg, i):
    pg.ev("Video.pause(); Video.renderFrame(%d)" % i)


def cat(pg, color, tol=14, step=97):
    n, _ = VL.count_color(pg, "#stage", VL.hex2rgb(color), tol=tol, step=step)
    return n


def url_hash(pg):
    u = pg.ev("document.getElementById('stage').toDataURL('image/png')")
    return hashlib.sha256(u.encode()).hexdigest()[:16]


BAR_JS = """(rgb) => {
  const c = document.getElementById('stage');
  const ctx = c.getContext('2d');
  const y = c.height - 12;
  const d = ctx.getImageData(0, y, c.width, 1).data;
  let n = 0;
  for (let x = 0; x < c.width; x++) {
    const i = x * 4;
    if (Math.abs(d[i]-rgb[0]) <= 14 && Math.abs(d[i+1]-rgb[1]) <= 14 && Math.abs(d[i+2]-rgb[2]) <= 14) n++;
  }
  return n;
}"""


def run(pg, app, spec, oracle):
    res = []
    P = spec["palette"]
    SF = oracle["sample_frames"]
    w = pg.ev("document.getElementById('stage').width")
    h = pg.ev("document.getElementById('stage').height")

    res.append(("V1_canvas_geometry", w == spec["canvas"]["w"] and h == spec["canvas"]["h"],
                "canvas=%sx%s" % (w, h)))

    render(pg, SF["hook"])
    top_ok = VL.has_color(pg, "#stage", 16, 16, VL.hex2rgb(P["bg0"]), r=4, tol=10)
    bot_ok = VL.has_color(pg, "#stage", 16, h - 40, VL.hex2rgb(P["bg1"]), r=4, tol=14)
    res.append(("V2_bg_gradient", top_ok and bot_ok, "顶部近 bg0=%s 底部近 bg1=%s" % (top_ok, bot_ok)))

    acc, txt_c, mut_c = cat(pg, P["accent"]), cat(pg, P["text"]), cat(pg, P["muted"])
    res.append(("V3_hook_content", acc > 30 and txt_c > 40 and mut_c > 20,
                "accent=%d text=%d muted=%d" % (acc, txt_c, mut_c)))
    card_h, pill_h = cat(pg, P["card"]), cat(pg, P["pill"])
    res.append(("V4_hook_cards_absent", card_h == 0 and pill_h == 0,
                "card=%d pill=%d（hook 段应无）" % (card_h, pill_h)))

    render(pg, SF["features"])
    card_n, pill_n = cat(pg, P["card"]), cat(pg, P["pill"])
    res.append(("V5_features_cards", card_n > 20 and pill_n == 0, "card=%d pill=%d" % (card_n, pill_n)))

    render(pg, SF["cta"])
    card_n2, pill_n2, txt_c2 = cat(pg, P["card"]), cat(pg, P["pill"]), cat(pg, P["text"])
    res.append(("V6_cta_pill", pill_n2 > 20 and card_n2 == 0 and txt_c2 > 20,
                "pill=%d card=%d text=%d" % (pill_n2, card_n2, txt_c2)))

    # 进度条宽度随帧号线性增长
    bars = []
    for k in sorted(oracle["progress_at"], key=int):
        render(pg, int(k))
        px = pg.page.evaluate(BAR_JS, list(VL.hex2rgb(P["accent"])))
        bars.append((int(k), px, w * oracle["progress_at"][k]))
    ok = all(abs(px - want) < 40 for _, px, want in bars) and bars[-1][1] > bars[0][1]
    res.append(("V7_progress_bar", ok, " ".join("帧%d=%dpx(期望%.0f)" % b for b in bars)))

    f_hook, f_feat, f_cta = SF["hook"], SF["features"], SF["cta"]
    render(pg, f_hook); h1 = url_hash(pg)
    render(pg, f_feat); h2 = url_hash(pg)
    render(pg, f_cta); h3 = url_hash(pg)
    render(pg, f_hook); h1b = url_hash(pg)
    render(pg, f_feat); h2b = url_hash(pg)
    res.append(("V8_deterministic_frames", h1 == h1b and h2 == h2b,
                "帧%d %s→%s 帧%d %s→%s" % (f_hook, h1, h1b, f_feat, h2, h2b)))
    res.append(("V9_scenes_differ", len({h1, h2, h3}) == 3, "三态哈希 %s %s %s" % (h1, h2, h3)))

    render(pg, 0)
    h0 = url_hash(pg)
    res.append(("V10_first_frame_rendered", h0 != h1, "首帧 %s 有别于帧%d %s" % (h0, f_hook, h1)))
    return res
