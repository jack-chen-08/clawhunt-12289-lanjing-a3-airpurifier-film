# 环境要求

| 项 | 参考解 | 判分器 / 导出 |
|:--|:--|:--|
| 运行时 | 现代浏览器（ESM + Canvas 2D） | Python 3.10+ |
| 依赖 | 无（零外链、零第三方库） | playwright（chromium）、ffmpeg（仅导出 mp4 需要） |
| 网络 | 不需要 | 不需要（本地 http.server，随机端口） |
| 启动 | `python3 -m http.server` | `python3 04_verifier/verify.py` |
