import Phaser from 'phaser';
import { GameScene } from './scene/GameScene';
import { Hud } from './ui/hud';
import { audio } from './core/audio';
import { loadSave, writeSave } from './core/save';
import { bootCfg } from './game/boot';
import { RANK } from './config/tuning';
import { hashSeed } from './core/rng';
import { CATS } from './config/cats';

const W = 1520, H = 764;

/* ---------------- 舞台缩放 ---------------- */
const stage = document.getElementById('stage')!;
function fit(){
  const s = Math.min((window.innerWidth - 20) / W, (window.innerHeight - 20) / H);
  const scale = Math.max(0.35, Math.min(1.6, s));
  stage.style.transformOrigin = 'top left';
  stage.style.transform = `scale(${scale})`;
  stage.style.left = Math.max(0, (window.innerWidth - W * scale) / 2) + 'px';
  stage.style.top = Math.max(0, (window.innerHeight - H * scale) / 2) + 'px';
}
window.addEventListener('resize', fit);
fit();

/* ---------------- 加载层 ---------------- */
const loading = document.createElement('div');
loading.id = 'loading';
loading.innerHTML = `<div class="t">正在开灯…</div><div class="bar"><i></i></div>`;
document.getElementById('app')!.appendChild(loading);
const loadBar = loading.querySelector('.bar i') as HTMLElement;
let progress = 12;
const progTimer = setInterval(() => {
  progress = Math.min(92, progress + 6 + Math.random() * 8);
  loadBar.style.width = progress + '%';
}, 90);

function finishLoading(){
  clearInterval(progTimer);
  loadBar.style.width = '100%';
  setTimeout(() => {
    loading.style.opacity = '0';
    setTimeout(() => loading.remove(), 420);
  }, 120);
}
function failLoading(msg: string){
  clearInterval(progTimer);
  loading.innerHTML = `<div class="t">加载失败了</div><div class="err">${msg}</div>
    <button class="btn pri" onclick="location.reload()">重试</button>`;
}

/* ---------------- 存档 ---------------- */
const save = loadSave();
audio.setVolume(save.volume);
audio.setMuted(save.muted);

/* ---------------- HUD ---------------- */
const hud = new Hud();
let scene: GameScene | null = null;
let game: Phaser.Game | null = null;
let paused = false;
let restarting = false;

hud.mount(save, {
  onPause: () => togglePause(true),
  onMute: () => {
    save.muted = !save.muted;
    audio.setMuted(save.muted);
    hud.setMuted(save.muted);
    writeSave(save);
  },
  onHelp: () => {
    const wasPlaying = scene && scene.session.phase === 'play' && !paused;
    if (wasPlaying) togglePause(true, true);
    hud.showHelp(() => { if (wasPlaying) togglePause(false); });
  },
  onRestart: () => restart(),
  onSelectCat: (i) => {
    if (!scene || paused) return;
    scene.session.switchTarget(i);
    audio.click();
  },
  onToggleAssist: (v) => {
    save.assistHold = v;
    writeSave(save);
    if (scene) scene.session.assistHold = v;
  }
});
hud.setMuted(save.muted);

/* ---------------- 开局 ---------------- */
function newSeed(){
  const u = new URLSearchParams(location.search).get('seed');
  if (u) return hashSeed(u) || 1;
  return (Date.now() ^ (Math.random() * 1e9)) >>> 0;
}

function startGame(seed: number){
  bootCfg.seed = seed;
  bootCfg.assist = save.assistHold;

  const gameEl = document.getElementById('game')!;
  gameEl.innerHTML = '';

  game = new Phaser.Game({
    type: Phaser.AUTO,
    width: 1280,
    height: 704,
    parent: 'game',
    backgroundColor: '#241a12',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.NO_CENTER },
    audio: { noAudio: true } as any,
    scene: [GameScene],
    callbacks: {
      postBoot: (g) => { /* noop */ }
    }
  });

  const waitScene = setInterval(() => {
    const s = game?.scene.getScene('game') as GameScene | undefined;
    if (s && s.session){
      scene = s;
      clearInterval(waitScene);
      finishLoading();
      fit();
      setTimeout(applyDemo, 260);
    }
  }, 50);
  setTimeout(() => { if (!scene) failLoading('游戏没有正常启动，刷新页面试试。'); }, 8000);
}

/* ---------------- 暂停 / 重开 ---------------- */
function togglePause(show: boolean, silent = false){
  if (!scene || restarting) return;
  if (show && !paused){
    paused = true;
    scene.session.holding = false;
    scene.session.toggleHold = false;
    scene.scene.pause();
    if (!silent){
      hud.showPause(
        () => togglePause(false),
        () => { hud.closeModal(); restart(); },
        save.assistHold,
        (v) => { save.assistHold = v; writeSave(save); if (scene) scene.session.assistHold = v; }
      );
    }
  } else if (!show && paused){
    paused = false;
    hud.closeModal();
    scene.scene.resume();
  }
}

function restart(){
  if (restarting) return;
  if (!scene || !scene.session){
    location.reload();
    return;
  }
  restarting = true;
  paused = false;
  hud.closeModal();
  scene.session.phase = 'play';
  scene.restartSession(newSeed(), save.assistHold);
  setTimeout(() => { restarting = false; }, 120);
}

/* ---------------- 输入 ---------------- */
const inputEl = document.getElementById('input')!;
let activeId: number | null = null;

function toWorld(e: PointerEvent){
  const r = inputEl.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 1280;
  const y = ((e.clientY - r.top) / r.height) * 704;
  return { x: Math.max(0, Math.min(1279.9, x)), y: Math.max(0, Math.min(703.9, y)) };
}

inputEl.addEventListener('pointerdown', (e) => {
  if (!scene || paused || restarting) return;
  audio.resume();
  e.preventDefault();
  activeId = e.pointerId;
  try { inputEl.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  const w = toWorld(e);
  scene.session.setPointer(w.x / 32, w.y / 32);
  scene.session.onDown({ x: Math.floor(w.x / 32), y: Math.floor(w.y / 32) });
});

inputEl.addEventListener('pointermove', (e) => {
  if (!scene) return;
  const w = toWorld(e);
  scene.session.setPointer(w.x / 32, w.y / 32);
  const s = scene.session;
  const overCat = s.cats.some(c => !c.delivered && c.state !== 'hidden' &&
    Math.hypot(c.pos.x * 32 - w.x, c.pos.y * 32 - w.y) < 30);
  inputEl.style.cursor = overCat || s.carry.active ? 'pointer' : 'default';
});

function releasePointer(){
  if (!scene) return;
  scene.session.onUp();
  activeId = null;
}
inputEl.addEventListener('pointerup', () => releasePointer());
inputEl.addEventListener('pointercancel', () => releasePointer());

window.addEventListener('blur', () => {
  if (scene && !paused && scene.session.phase === 'play' && !hud.modalOpen) togglePause(true, true);
  if (scene){ scene.session.holding = false; scene.session.toggleHold = false; }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && scene && !paused && scene.session.phase === 'play') togglePause(true, true);
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape'){
    if (hud.modalOpen){ hud.closeModal(); if (paused){ paused = false; scene?.scene.resume(); } }
    else togglePause(!paused);
  }
  if (e.key === 'r' && e.ctrlKey) restart();
});

/* 首次交互解锁音频 */
window.addEventListener('pointerdown', () => audio.resume(), { once: true });
(window as any).__audio = audio;

/* ---------------- HUD 刷新循环 ---------------- */
let last = performance.now();
function loop(t: number){
  const dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  if (scene && scene.session){
    if (!paused && scene.session.phase === 'play') hud.update(scene.session, dt);
    else hud.update(scene.session, 0);
    if (scene.session.phase === 'settle' && !hud.modalOpen){
      const s = scene.session;
      const score = s.bestRankScore();
      const rank = [...RANK].reverse().find(r => score >= r.min) || RANK[0];
      const time = s.elapsed;
      const isBest = !save.best || time < save.best.time;
      if (isBest){
        save.best = { time, escapes: s.escapes, rank: rank.key };
        save.plays = (save.plays || 0) + 1;
        writeSave(save);
      }
      audio.win();
      hud.showSettle({
        clock: `${Math.floor(s.clock / 60)}:${Math.floor(s.clock % 60).toString().padStart(2, '0')}`,
        time, delivered: s.delivered, escapes: s.escapes, inspected: s.inspected.size,
        rank, best: isBest, onRestart: restart
      });
    }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------------- 启动 ---------------- */
try {
  startGame(newSeed());
} catch (err){
  failLoading(String(err));
}


/* ---------------- 调试：用 URL 参数摆出特定画面（截图/验收用） ---------------- */
function applyDemo(){
  const mode = new URLSearchParams(location.search).get('demo');
  if (!mode || !scene) return;
  const s = scene.session;
  const put = (x: number, y: number) => { s.player.x = x; s.player.y = y; s.player.clear(); };

  const grabDemo = (x: number, y: number) => {
    const c = s.cats[0];
    put(x, y);
    s.switchTarget(0);
    c.setState('held');
    c.pos = { x, y: y - 0.28 };
    s.carry.start(c.cfg);
    s.holding = true;
    s.toggleHold = true;
    s.pendingCat = null;
  };

  if (mode === 'reveal' || mode === 'first'){
    const c = s.cats[0];
    put(c.pos.x + 1.4, c.pos.y + 1.2);
    s.switchTarget(0);
    c.found = true;
    c.setState('observe');
    c.relax = mode === 'first' ? 0 : 0.55;
    s.pendingCat = c;
    s.setPointer(c.pos.x, c.pos.y);
  } else if (mode === 'carry'){
    grabDemo(32.6, 16.1);
    s.carry.stability = 62;
    s.carry.nextStruggle = 999;
    s.setPointer(32.6, 16.1);
  } else if (mode === 'struggle'){
    grabDemo(31.4, 16.4);
    s.carry.stability = 55;
    s.carry.struggling = true;
    s.carry.struggleTimer = 3.0;
    s.carry.sootheX = 32.5;
    s.carry.sootheY = 15.7;
    s.carry.sootheHold = 0.3;
    s.setPointer(32.5, 15.7);
    (s.cats[0] as any).setState('struggle');
  } else if (mode === 'help'){
    hud.showHelp(() => {});
  } else if (mode === 'pause'){
    hud.showPause(() => {}, () => {}, save.assistHold, () => {});
  } else if (mode === 'settle'){
    s.cats.forEach((c) => {
      c.delivered = true;
      c.setState('home');
      c.pos = { x: 30.83 + c.cfg.bed * 1.95, y: 14.05 };
    });
    s.delivered = 4;
    s.elapsed = 372;
    s.escapes = 2;
  } else if (mode === 'hint'){
    const c = s.cats[0];
    put(14, 9.5);
    s.hintLevel = 3;
    s.hintSpot = c.spot;
    s.hintRoom = c.spot.room;
  }
}

/* 供调试/自动测试 */
(window as any).__getSession = () => scene?.session;
(window as any).__hud = hud;
