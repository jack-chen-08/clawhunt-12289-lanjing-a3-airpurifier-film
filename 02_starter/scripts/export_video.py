#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""逐帧渲染 → ffmpeg 编码 mp4（Canvas toDataURL → PNG 管道）。

    python3 scripts/export_video.py                # 全片（360 帧）→ artifacts/lanjing_a3_12s.mp4
    python3 scripts/export_video.py --dry-run      # 只校验依赖与帧数，不渲染
    python3 scripts/export_video.py --frames 60    # 只导前 60 帧（快检）
"""
import argparse
import base64
import json
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SPEC = json.load(open(os.path.join(os.path.dirname(ROOT), "02_input", "spec", "params.json"), encoding="utf-8"))
OUT = os.path.join(ROOT, SPEC["export"]["out"])


def find_chromium():
    import glob
    pats = ["chromium-*/chrome-linux64/chrome", "chromium-*/chrome-linux/chrome"]
    cands = []
    for p in pats:
        cands += sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/" + p)))
    return cands[-1] if cands else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--frames", type=int, default=None)
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    total = SPEC["fps"] * SPEC["duration"]
    n = min(a.frames or total, total)
    print("SPEC fps=%d duration=%ss frames=%d canvas=%dx%d out=%s" % (
        SPEC["fps"], SPEC["duration"], total, SPEC["canvas"]["w"], SPEC["canvas"]["h"], SPEC["export"]["out"]))
    if a.dry_run:
        print("DRY-RUN OK (will render %d frames)" % n)
        return 0

    sys.path.insert(0, os.path.join(ROOT, "..", "..", "04_verifier"))
    from playwright.sync_api import sync_playwright

    chrome = find_chromium()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(SPEC["fps"]),
           "-c:v", "png", "-i", "-", "-c:v", SPEC["export"]["codec"], "-crf", str(SPEC["export"]["crf"]),
           "-pix_fmt", SPEC["export"]["pixFmt"], "-movflags", "+faststart", OUT]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    import http.server
    import functools
    import threading

    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x):
            return

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    port = srv.server_address[1]

    t0 = time.time()
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
        pg = b.new_page(viewport={"width": SPEC["canvas"]["w"], "height": SPEC["canvas"]["h"]})
        pg.goto("http://127.0.0.1:%d/index.html" % port)
        pg.wait_for_function("window.__LAB_READY === true", timeout=30000)
        for i in range(n):
            data = pg.evaluate("(i) => { Video.pause(); Video.renderFrame(i); return document.getElementById('stage').toDataURL('image/png'); }", i)
            ff.stdin.write(base64.b64decode(data.split(",", 1)[1]))
            if i and i % 60 == 0:
                print("  ... %d/%d (%.1fs)" % (i, n, time.time() - t0), flush=True)
        b.close()
    ff.stdin.close()
    rc = ff.wait()
    srv.shutdown()
    size = os.path.getsize(OUT) if os.path.exists(OUT) else 0
    print("EXPORT %s rc=%d frames=%d bytes=%d elapsed=%.1fs" % (OUT, rc, n, size, time.time() - t0))
    return 0 if rc == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
