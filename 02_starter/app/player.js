import SPEC from "./spec.js";
import { drawFrame, frameInfo, captionAt } from "./scenes.js";

const FRAMES = SPEC.fps * (SPEC.duration - 1);
const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const scrub = document.getElementById("scrub");
const btn = document.getElementById("play");
const timeEl = document.getElementById("time");
const capEl = document.getElementById("caption");

let cur = 0;
let playing = false;
let raf = 0;
let t0 = 0;
let f0 = 0;

const pad = (n) => String(Math.floor(n)).padStart(2, "0");

function paint() {
  drawFrame(ctx, SPEC, cur);
  scrub.value = String(cur);
  const t = cur / SPEC.fps;
  timeEl.textContent = `00:${pad(t)} / 00:${pad(SPEC.duration)}`;
  capEl.textContent = captionAt(SPEC, cur);
  btn.textContent = playing ? "暂停" : "播放";
  btn.setAttribute("aria-pressed", String(playing));
}

function seekFrame(i) {
  cur = Math.max(0, Math.min(FRAMES - 1, Math.round(Number(i) || 0)));
  paint();
  return cur;
}

function seek(t) {
  return seekFrame(Number(t) * SPEC.fps);
}

function tick(ts) {
  if (!playing) return;
  if (!t0) { t0 = ts; f0 = cur; }
  const adv = Math.floor(((ts - t0) / 1000) * SPEC.fps);
  const next = f0 + adv;
  if (next >= FRAMES) {
    cur = FRAMES - 1; t0 = ts; f0 = FRAMES - 1;
    paint();
  } else if (next !== cur) {
    cur = next;
    paint();
  }
  raf = requestAnimationFrame(tick);
}

function play() {
  if (playing) return true;
  playing = true;
  t0 = 0;
  paint();
  raf = requestAnimationFrame(tick);
  return true;
}

function pause() {
  playing = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  paint();
  return true;
}

const toggle = () => (playing ? pause() : play());

btn.addEventListener("click", toggle);
scrub.max = String(FRAMES - 1);
scrub.addEventListener("input", () => {
  const v = Number(scrub.value);
  pause();
  seekFrame(v);
});
window.addEventListener("keydown", (ev) => {
  if (ev.code === "Space") { ev.preventDefault(); toggle(); }
  if (ev.key === "ArrowRight") { pause(); seekFrame(cur + 1); }
  if (ev.key === "ArrowLeft") { pause(); seekFrame(cur - 1); }
  if (ev.key === "Home") { pause(); seekFrame(0); }
});

window.Video = {
  spec: SPEC,
  frames: FRAMES,
  fps: SPEC.fps,
  duration: SPEC.duration,
  renderFrame: (i) => seekFrame(i),
  seekFrame,
  seek,
  currentFrame: () => cur,
  play,
  pause,
  toggle,
  playing: () => playing,
  sceneAt: (i) => frameInfo(SPEC, i).scene.id,
  captionAt: (i) => captionAt(SPEC, i),
  frameInfo: (i) => {
    const f = frameInfo(SPEC, i);
    return { frame: f.frame, t: f.t, scene: f.scene.id, local: f.local, progress: f.progress, len: f.len };
  },
  ready: true,
};

paint();
window.__LAB_READY = true;
