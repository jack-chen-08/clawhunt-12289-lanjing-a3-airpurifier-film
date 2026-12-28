# 验收 rubric（12289 岚净 A3 桌面空气净化器 · 代码生成产品介绍短片）

> 由 `rubric.json` 渲染，改分项只改 json 再重跑 `python3 render_rubric.py`。

计分：每项 0/1，关键项全过 + 总分比例判读；关键项任一不过即整题不过；共 9 项。

## D · 时间线与字卡口径

为什么考这一组：13 秒 390 帧、三段边界、每条卖点停留约 1.67 秒，是这条片子的硬规格，错一帧就不叫 13 秒。

| 项 | 达标条件（是/否） | 判定依据 |
|:--|:--|:--|
| D1 | 片段规格为 30fps × 13s = 390 帧 | D1_clip_meta 通过 |
| D2 | 三段场景边界严格落在帧 0/120/270/390（119 属 s1、269 属 s2、389 属 s3） | D2_scene_boundaries 通过 |
| D3 | 字卡按排期切换、场景内进度单调、seek 按秒换算并夹紧在片内 | D3_caption_schedule / D4_progress_schedule / D5_seek_and_clamp 全过 |

## V · 三段画面

为什么考这一组：钩子、卖点、CTA 三段在像素上必须各自成立且互不串味，且同一帧重复渲染像素一致。

| 项 | 达标条件（是/否） | 判定依据 |
|:--|:--|:--|
| V1 | 画布 1080×1920、上下双色渐变背景确实绘出 | V1_canvas_geometry / V2_bg_gradient 全过 |
| V2 | 钩子段有主标题/副标题色与产品剪影，且不含卖点卡片与价格胶囊色 | V3_hook_content / V4_hook_cards_absent 全过 |
| V3 | 卖点段绘出三张卡片（卡片色），无价格胶囊 | V5_features_cards 通过 |
| V4 | CTA 段绘出价格胶囊（胶囊色）与标题文字，无卖点卡片 | V6_cta_pill 通过 |
| V5 | 底部进度条宽度随帧号线性增长；同帧两次渲染哈希一致、三场景互不相同 | V7_progress_bar / V8_deterministic_frames / V9_scenes_differ / V10_first_frame_rendered 全过 |

## F · 播放器与预览交互

为什么考这一组：「可运行、可交互」落在播放/暂停/拖动/逐帧五件事上，任何一件失灵，评审就无法核对静帧。

| 项 | 达标条件（是/否） | 判定依据 |
|:--|:--|:--|
| F1 | 播放/暂停、空格切换、←/→/Home 逐帧、拖动条驱动、时间码与字幕联动均成立且控制台无错 | F1_scrub_control / F2_play_pause / F3_space_toggle / F4_frame_step_keys / F5_loop_at_end / F6_caption_dom / F7_timecode / F8_console_clean 全过 |

## 关键项（任一不过 = 整题不过）

D1, D2, V5, F1
