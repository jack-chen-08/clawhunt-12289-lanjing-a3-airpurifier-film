#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""由真源 params.json 现推 12289 隐藏期望（时间线/文案/采样帧），不写死任何数字。"""
import hashlib
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
PKG = os.path.dirname(os.path.dirname(HERE))
SPEC = os.path.join(PKG, "02_input", "spec", "params.json")


def main():
    spec = json.load(open(SPEC, encoding="utf-8"))
    total = spec["fps"] * spec["duration"]
    stride = spec["timing"]["featureStride"]
    c = spec["copy"]
    roles = {s["role"]: s for s in spec["scenes"]}

    bounds = {}
    for s in spec["scenes"]:
        bounds[str(s["start"])] = s["id"]
        bounds[str(s["end"] - 1)] = s["id"]

    caps = {str(roles["hook"]["start"] + 30): c["hook"] + " | " + c["hookSub"]}
    for k, txt in enumerate(c["features"]):
        caps[str(roles["features"]["start"] + k * stride + 20)] = txt
    caps[str(roles["cta"]["start"] + 60)] = c["cta"] + " | " + c["price"]

    def pick(role, off):
        sc = roles[role]
        return sc["start"] + min(off, sc["end"] - sc["start"] - 1)

    sample = {
        "hook": pick("hook", 60),
        "features": pick("features", 90),
        "cta": pick("cta", 90),
    }
    prog = [min(60, roles["features"]["start"] - 1), sample["cta"]]

    def cap_of(frame):
        sc = [s for s in spec["scenes"] if s["start"] <= frame < s["end"]][0]
        local = frame - sc["start"]
        if sc["role"] == "hook":
            return c["hook"] + " | " + c["hookSub"]
        if sc["role"] == "features":
            return c["features"][min(len(c["features"]) - 1, local // stride)]
        return c["cta"] + " | " + c["price"]

    for f in list(sample.values()) + [roles["hook"]["start"] + 30]:
        caps[str(f)] = cap_of(f)

    canon = json.dumps(spec, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    out = {
        "order": spec["order"],
        "specSha256": hashlib.sha256(canon.encode()).hexdigest(),
        "timeline": {"total": total, "fps": spec["fps"], "duration": spec["duration"], "bounds": bounds,
                     "scenes": {s["id"]: [s["start"], s["end"]] for s in spec["scenes"]},
                     "roles": {s["role"]: s["id"] for s in spec["scenes"]}},
        "captions": caps,
        "sample_frames": sample,
        "feature_stride": stride,
        "scrub_frame": roles["features"]["start"] + 30,
        "caption_dom_frames": [sample["features"], sample["cta"]],
        "progress_at": {str(f): (f + 1) / total for f in prog},
    }
    jp = os.path.join(HERE, "oracle_expectations.json")
    json.dump(out, open(jp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("ORACLE WRITTEN total=%d scenes=%s sha=%s" % (total, list(roles), out["specSha256"][:12]))


if __name__ == "__main__":
    main()
