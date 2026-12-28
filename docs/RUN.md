# 运行与判分

## 起参考解（零依赖，任意静态服务器）
```
cd 03_reference && python3 -m http.server 8000   # 打开 http://127.0.0.1:8000/
```
空格播放/暂停，←/→ 逐帧，Home 回首帧，拖动条可任意跳帧。

## 导出 mp4
```
python3 03_reference/scripts/export_video.py --dry-run     # 只校验帧数/参数
python3 03_reference/scripts/export_video.py --frames 60   # 快检 60 帧
python3 03_reference/scripts/export_video.py               # 全片 390 帧 → artifacts/lanjing_a3_13s.mp4
```
依赖：python3 + playwright（chromium）+ ffmpeg（H.264/yuv420p/crf 18）。

## 判分器
```
python3 04_verifier/verify.py            # 31 条断言；末行 VERIFY: PASS n=31 fail=0
python3 04_verifier/run_four_states.py   # 参考/起步/6 变异/2 等价；末行 RESULT: PASS
python3 04_verifier/package_gate.py      # 包闸 15 项；末行 PACKAGE-SELFCHECK 15/15 PASS
```
