#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""时间线与播放器断言（D* 时间线 / F* 播放交互）——只调 window.Video 公开 API 与 DOM。"""
import json


def txt(pg, sel):
    return (pg.ev("(document.querySelector(%s) || {}).textContent || ''" % repr(sel)) or "").strip()


def tc(frame, fps, dur):
    return "00:%02d / 00:%02d" % (int(frame / fps), int(dur))


def run(pg, app, spec, oracle):
    res = []
    T = oracle["timeline"]
    total, fps, dur = T["total"], T["fps"], T["duration"]
    feat_start = T["scenes"][T["roles"]["features"]][0]

    # D1 总帧数/帧率/时长
    meta = pg.ev("({frames: Video.frames, fps: Video.fps, duration: Video.duration})")
    res.append(("D1_clip_meta", meta["frames"] == total and meta["fps"] == fps
                and meta["duration"] == dur, str(meta)))

    # D2 场景边界（每个场景首帧与末帧）
    got = {k: pg.ev("Video.sceneAt(%d)" % int(k)) for k in T["bounds"]}
    ok = all(got[k] == v for k, v in T["bounds"].items()) and len(got) == len(T["bounds"])
    res.append(("D2_scene_boundaries", ok, "边界=%s 期望=%s" % (got, T["bounds"])))

    # D3 文案随场景/条目切换
    caps = {k: pg.ev("Video.captionAt(%d)" % int(k)) for k in oracle["captions"]}
    bad = [k for k, v in oracle["captions"].items() if caps.get(k) != v]
    res.append(("D3_caption_schedule", not bad, "全部一致=%s%s" % (not bad, "" if not bad else " 差: %s" % bad)))

    # D4 每个场景内进度：首帧 0、末帧近 1、区间单调
    checks = []
    for sid, (a, b) in T["scenes"].items():
        p0 = pg.ev("Video.frameInfo(%d).progress" % a)
        p1 = pg.ev("Video.frameInfo(%d).progress" % (b - 1))
        mono = pg.ev("(() => { let p = -1; for (let i = %d; i < %d; i++) { const q = Video.frameInfo(i).progress;"
                     " if (q < p) return false; p = q; } return true; })()" % (a, b))
        checks.append([sid, p0 == 0, abs(p1 - (b - 1 - a) / (b - a)) < 1e-9, mono is True])
    res.append(("D4_progress_schedule", all(c[1] and c[2] and c[3] for c in checks), str(checks)))

    # D5 seek 按秒换算、越界夹紧、局部帧正确
    mid = feat_start + 70
    r = pg.ev("(() => { const a = Video.seek(5); const b = Video.seek(%d); const c = Video.seek(-3);"
              " const d = Video.seekFrame(99999); const e = Video.frameInfo(%d).local; return [a,b,c,d,e]; })()"
              % (dur, mid))
    want = [min(5 * fps, total - 1), total - 1, 0, total - 1, 70]
    res.append(("D5_seek_and_clamp", r == want, "got=%s want=%s" % (r, want)))

    # F1 拖动条驱动
    sf = oracle["scrub_frame"]
    pg.ev("(() => { const s = document.getElementById('scrub'); s.value = '%d';"
          " s.dispatchEvent(new Event('input')); })()" % sf)
    cur = pg.ev("Video.currentFrame()")
    tm = txt(pg, "#time")
    res.append(("F1_scrub_control", cur == sf and tm == tc(sf, fps, dur),
                "frame=%s time=%s 期望 frame=%d time=%s" % (cur, tm, sf, tc(sf, fps, dur))))

    # F2 play 前进 / pause 停住
    pg.ev("Video.seekFrame(0); Video.play();")
    advanced = True
    try:
        pg.page.wait_for_function("Video.currentFrame() > 3", timeout=5000)
    except Exception:
        advanced = False
    during = pg.ev("Video.currentFrame()")
    pg.ev("Video.pause();")
    pg.page.wait_for_timeout(350)
    after = pg.ev("Video.currentFrame()")
    res.append(("F2_play_pause", advanced and during > 3 and after == during,
                "播放后 frame=%s 暂停后=%s" % (during, after)))

    # F3 空格切换
    pg.ev("Video.pause(); Video.seekFrame(10); document.body.focus();")
    pg.page.keyboard.press("Space")
    p1 = pg.ev("Video.playing()")
    pg.page.keyboard.press("Space")
    p2 = pg.ev("Video.playing()")
    res.append(("F3_space_toggle", p1 is True and p2 is False, "空格一次=%s 两次=%s" % (p1, p2)))

    # F4 ←/→/Home
    pg.ev("Video.pause(); Video.seekFrame(50);")
    pg.page.keyboard.press("ArrowRight")
    a1 = pg.ev("Video.currentFrame()")
    pg.page.keyboard.press("ArrowLeft")
    a2 = pg.ev("Video.currentFrame()")
    pg.page.keyboard.press("Home")
    a3 = pg.ev("Video.currentFrame()")
    res.append(("F4_frame_step_keys", a1 == 51 and a2 == 50 and a3 == 0, "→%s ←%s Home→%s" % (a1, a2, a3)))

    # F5 播到片尾回首帧
    pg.ev("Video.seekFrame(%d); Video.play();" % (total - 5))
    wrapped_ok = True
    try:
        pg.page.wait_for_function("Video.currentFrame() < 100", timeout=8000)
    except Exception:
        wrapped_ok = False
    wrapped = pg.ev("Video.currentFrame()")
    pg.ev("Video.pause()")
    res.append(("F5_loop_at_end", wrapped_ok and 0 <= wrapped < 100, "片尾播放后 frame=%s" % wrapped))

    # F6 画布下方字幕联动
    f1, f2 = oracle["caption_dom_frames"]
    pg.ev("Video.seekFrame(%d)" % f1)
    c1 = txt(pg, "#caption")
    pg.ev("Video.seekFrame(%d)" % f2)
    c2 = txt(pg, "#caption")
    ok = c1 == oracle["captions"][str(f1)] and c2 == oracle["captions"][str(f2)]
    res.append(("F6_caption_dom", ok, "%d→%r %d→%r" % (f1, c1, f2, c2)))

    # F7 时间码格式
    pg.ev("Video.seekFrame(%d)" % (total - 1))
    tm = txt(pg, "#time")
    res.append(("F7_timecode", tm == tc(total - 1, fps, dur), "末帧时间码=%s 期望=%s" % (tm, tc(total - 1, fps, dur))))

    # F8 控制台洁净
    res.append(("F8_console_clean", not pg.errors, "pageerror/console.error: %s" % (pg.errors[:2] or "无")))
    return res
