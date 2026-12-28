#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""缺陷注入（变异体）：每个缺陷改一处语义，expect 为应打红的断言集合。

    python3 defects.py apply <src> <dst> [--all | --id D1 ...]
"""
import os
import shutil
import sys

DEFECTS = [
    {"id": "D1", "desc": "场景内局部帧多算 1 秒（字卡与进度整体提前）", "file": "app/scenes.js",
     "old": "  const local = frame - sc.start;", "new": "  const local = frame - sc.start + 30;",
     "expect": ["D3_caption_schedule", "D4_progress_schedule", "D5_seek_and_clamp", "F6_caption_dom"]},
    {"id": "D2", "desc": "总帧数少算 1 秒（15s 只剩 420 帧）", "file": "app/player.js",
     "old": "const FRAMES = SPEC.fps * SPEC.duration;", "new": "const FRAMES = SPEC.fps * (SPEC.duration - 1);",
     "expect": ["D1_clip_meta", "D5_seek_and_clamp", "F7_timecode"]},
    {"id": "D3", "desc": "进度条宽度写死一半，不随帧号增长", "file": "app/scenes.js",
     "old": "  ctx.fillRect(0, h - 24, Math.round(w * (frame + 1) / (spec.fps * spec.duration)), 24);",
     "new": "  ctx.fillRect(0, h - 24, Math.round(w * 0.5), 24);",
     "expect": ["V7_progress_bar"]},
    {"id": "D4", "desc": "卖点卡片用背景色填充（卡片在画面里消失）", "file": "app/scenes.js",
     "old": "      ctx.fillStyle = P.card;", "new": "      ctx.fillStyle = P.bg1;",
     "expect": ["V5_features_cards"]},
    {"id": "D5", "desc": "字卡索引整体后移一位（第一张字卡被跳过）", "file": "app/scenes.js",
     "old": "    const idx = Math.min(c.features.length - 1, Math.floor(local / stride));",
     "new": "    const idx = Math.min(c.features.length - 1, Math.floor(local / stride) + 1);",
     "expect": ["D3_caption_schedule", "F6_caption_dom"]},
    {"id": "D6", "desc": "播到片尾不回环（停在末帧）", "file": "app/player.js",
     "old": "  if (next >= FRAMES) {\n    cur = 0; t0 = ts; f0 = 0;",
     "new": "  if (next >= FRAMES) {\n    cur = FRAMES - 1; t0 = ts; f0 = FRAMES - 1;",
     "expect": ["F5_loop_at_end"]},
]


def apply(src, dst, ids, all_defects=False):
    if os.path.exists(dst):
        shutil.rmtree(dst)
    shutil.copytree(src, dst)
    for d in DEFECTS:
        if not all_defects and d["id"] not in ids:
            continue
        p = os.path.join(dst, d["file"])
        txt = open(p, encoding="utf-8").read()
        if d["old"] not in txt:
            raise SystemExit("缺陷 %s 锚点未命中: %s" % (d["id"], d["file"]))
        open(p, "w", encoding="utf-8").write(txt.replace(d["old"], d["new"], 1))
    return dst


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) >= 3 and a[0] == "apply":
        ids = [x for x in a[3:] if x.startswith("D") and len(x) == 2]
        apply(a[1], a[2], ids, all_defects="--all" in a)
        print("APPLIED", "all" if "--all" in a else ids, "->", a[2])
    else:
        print(__doc__)
