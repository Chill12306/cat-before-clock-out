import type Phaser from 'phaser';
import { CATS, type CatPal } from '../config/cats';

type G = CanvasRenderingContext2D;

export type CatState = 'idle' | 'sleep' | 'alert' | 'relax' | 'held' | 'struggle' | 'peek';

const OL = '#3a2a1c';

function oval(g: G, cx: number, cy: number, rx: number, ry: number, c: string, s: number, ox: number, oy: number){
  g.fillStyle = c;
  for (let y = -ry; y <= ry; y += 1){
    const k = 1 - (y * y) / (ry * ry);
    if (k <= 0) continue;
    const w = Math.sqrt(k) * rx;
    g.fillRect(Math.round(ox + (cx - w) * s), Math.round(oy + (cy + y) * s), Math.round(w * 2 * s) + 1, Math.ceil(s));
  }
}

/** 画一只猫；(ox,oy) 是脚下位置 */
export function paintCat(g: G, pal: CatPal, state: CatState, ox: number, oy: number, s: number){
  const R = (cx: number, cy: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(Math.round(ox + (cx - w / 2) * s), Math.round(oy + (cy - h / 2) * s),
               Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
  };
  const tri = (cx: number, baseY: number, w: number, h: number, c: string, inset: number) => {
    for (let i = 0; i < h; i++){
      const ww = Math.max(1, w * (1 - i / h) - inset * 2);
      g.fillStyle = c;
      g.fillRect(Math.round(ox + (cx - ww / 2) * s), Math.round(oy + (baseY - i) * s),
                 Math.max(1, Math.round(ww * s)), Math.ceil(s));
    }
  };
  const ear = (cx: number, baseY: number, w: number, h: number, flat: boolean) => {
    const hh = flat ? h * 0.6 : h;
    tri(cx, baseY, w, hh, OL, 0);
    tri(cx, baseY, w, hh, pal.point, 0.9);
    tri(cx, baseY + hh * 0.42, w * 0.5, hh * 0.52, pal.nose, 0.5);
  };
  const eye = (cx: number, cy: number, ry: number, half: boolean) => {
    oval(g, cx, cy, 1.45, ry, pal.eye, s, ox, oy);
    R(cx - 0.75, cy - 0.9, 0.9, 0.9, '#ffffff');
    if (half){
      R(cx - 1.8, cy - 1.9, 3.6, 1.5, pal.base);
      R(cx - 1.8, cy - 1.9, 3.6, 0.6, OL);
    }
  };

  const arch = state === 'struggle';
  const held = state === 'held';

  if (state === 'peek'){
    ear(-3.6, -0.4, 4.2, 4.6, false);
    ear(3.6, -0.4, 4.2, 4.6, false);
    oval(g, 0, 0.6, 5.6, 2.8, OL, s, ox, oy);
    oval(g, 0, 0.6, 4.8, 2.2, pal.base, s, ox, oy);
    for (let i = 0; i < 7; i++){
      const a = -0.15 + i * 0.3;
      R(6.2 + Math.cos(a) * 2.6, 1.4 - Math.sin(a) * 3.4, 2, 2, i > 4 ? pal.point : pal.base);
    }
    return;
  }

  if (state === 'sleep'){
    oval(g, 0, 0.4, 9.8, 5.8, OL, s, ox, oy);
    oval(g, 0, 0.4, 9.2, 5.2, pal.base, s, ox, oy);
    oval(g, 0.6, 1.9, 6.4, 3.1, pal.white, s, ox, oy);
    if (pal.tabby){ R(-1, -1.6, 5.6, 1, pal.point); R(-2.6, 0.4, 6.6, 1, pal.point); }
    if (pal.patch) oval(g, 3.6, 0, 2.8, 2.3, pal.patch, s, ox, oy);
    oval(g, -5.2, -2.2, 5, 4.4, OL, s, ox, oy);
    oval(g, -5.2, -2.2, 4.2, 3.6, pal.base, s, ox, oy);
    if (pal.mask) oval(g, -6.6, -1.4, 2.1, 1.8, pal.point, s, ox, oy);
    if (pal.blaze) R(-5.2, -3.4, 1.7, 3.6, pal.white);
    ear(-7.6, -5.6, 3.8, 3.8, true);
    ear(-2.8, -5.6, 3.8, 3.8, true);
    R(-7.0, -2.4, 2.6, 0.9, OL);
    R(-3.8, -2.4, 1.4, 0.9, OL);
    R(-5.6, -1.2, 1.3, 0.9, pal.nose);
    for (let i = 0; i < 8; i++){
      const a = 0.2 + i * 0.3;
      R(Math.cos(a) * 6.6, 1.4 + Math.sin(a) * 4.4, 2, 2, i > 4 ? pal.point : pal.base);
    }
    return;
  }

  /* ---------- 站 / 坐 / 被抱 / 挣扎 ---------- */
  oval(g, 0, 7.6, 7.8, 2.3, 'rgba(52,36,20,0.20)', s, ox, oy);

  // 尾巴
  if (arch){
    for (let i = 0; i < 8; i++) R(5.6 + i * 0.3, 1 - i * 1.5, 2, 2, i > 4 ? pal.point : pal.base);
  } else {
    for (let i = 0; i < 8; i++){
      const a = -0.35 + i * 0.34;
      R(5.8 + Math.cos(a) * 2.3, 3.4 - Math.sin(a) * 3.6, 2, 2, i > 4 ? pal.point : pal.base);
    }
  }

  const by = held ? 2.2 : (arch ? 3.2 : 2.6);
  const brx = arch ? 7.4 : (held ? 5.6 : 6.5);
  const bry = arch ? 4.5 : (held ? 5.4 : 5.2);

  oval(g, 0, by, brx + 0.9, bry + 0.9, OL, s, ox, oy);
  oval(g, 0, by, brx, bry, pal.base, s, ox, oy);
  oval(g, 0, by + 1.3, brx * 0.6, bry * 0.6, pal.white, s, ox, oy);
  if (pal.patch) oval(g, 2.8, by - 0.2, 2.7, 2.5, pal.patch, s, ox, oy);
  if (pal.tabby){
    R(-2.6, by - 1.9, 5.4, 0.9, pal.point);
    R(-3.0, by + 0.1, 6.2, 0.9, pal.point);
    R(-2.4, by + 2.1, 4.8, 0.8, pal.point);
  }
  const py = by + bry - 0.3;
  R(-3.8, py, 3.3, 1.9, pal.white);
  R(3.8, py, 3.3, 1.9, pal.white);
  if (held){
    R(-2.8, py + 2.1, 2.4, 2.4, pal.base);
    R(2.8, py + 2.1, 2.4, 2.4, pal.base);
  }

  // 头
  const hy = held ? -4.3 : (arch ? -2.6 : -4.3);
  const hrx = arch ? 5.6 : 5.3, hry = arch ? 4.6 : 4.7;
  oval(g, 0, hy, hrx + 0.9, hry + 0.9, OL, s, ox, oy);
  oval(g, 0, hy, hrx, hry, pal.base, s, ox, oy);
  if (pal.mask){
    oval(g, -2.8, hy + 0.2, 2.4, 2.1, pal.point, s, ox, oy);
    oval(g, 2.8, hy + 0.2, 2.4, 2.1, pal.point, s, ox, oy);
    R(0, hy + 0.4, 1.8, 3.3, pal.white);
  }
  if (pal.blaze) R(0, hy + 0.2, 1.8, 3.5, pal.white);
  oval(g, 0, hy + 2.2, 2.3, 1.6, pal.white, s, ox, oy);
  if (pal.tabby){
    R(-3.6, hy - 3.5, 1.7, 1.3, pal.point);
    R(3.6, hy - 3.5, 1.7, 1.3, pal.point);
    R(0, hy - 4.1, 1.7, 1.3, pal.point);
  }

  const flat = arch || held;
  ear(-3.7, hy - hry + 0.9, 4.4, 4.2, flat);
  ear(3.7, hy - hry + 0.9, 4.4, 4.2, flat);

  const ey = hy + 0.1;
  if (arch){
    R(-3.2, ey, 2.4, 0.9, OL);
    R(3.2, ey, 2.4, 0.9, OL);
    oval(g, 0, hy + 3.3, 1.2, 1.1, pal.nose, s, ox, oy);
  } else if (state === 'relax'){
    eye(-2.2, ey, 1.5, true);
    eye(2.2, ey, 1.5, true);
  } else {
    eye(-2.2, ey, state === 'alert' ? 1.8 : 1.5, false);
    eye(2.2, ey, state === 'alert' ? 1.8 : 1.5, false);
  }
  R(0, hy + 2.2, 1.3, 0.9, pal.nose);
  if (!arch) R(0, hy + 3.0, 1.5, 0.6, pal.point);
}

/* ================= 玩家 ================= */
export function paintPlayer(g: G, ox: number, oy: number, frame: number, carryPal: CatPal | null){
  const R = (cx: number, cy: number, w: number, h: number, c: string) => {
    g.fillStyle = c; g.fillRect(Math.round(ox + cx - w / 2), Math.round(oy + cy - h / 2), Math.round(w), Math.round(h));
  };
  g.fillStyle = 'rgba(52,36,20,0.26)';
  g.beginPath(); g.ellipse(ox + 1, oy + 20, 12, 4.5, 0, 0, Math.PI * 2); g.fill();

  const legPhase = frame % 2 === 0 ? 1 : -1;
  R(-4.5 + legPhase, 12, 6, 9, '#3f4a66');
  R(4.5 - legPhase, 12, 6, 9, '#3f4a66');
  R(-5 + legPhase, 19, 7, 4, '#2c3245');
  R(4 - legPhase, 19, 7, 4, '#2c3245');

  R(0, 1, 19, 19, '#3a4463');
  R(0, 0, 17, 17, '#5b6f9c');
  R(0, -2, 17, 4, '#6f84b4');
  R(-3, 4, 5, 11, '#4d5f88');

  if (carryPal){
    // 抱着的猫：头和耳朵露在胸前
    const p = carryPal;
    const cx = 1, cy = -1;
    g.fillStyle = '#3a2a1c';
    g.beginPath(); g.ellipse(ox + cx, oy + cy, 6.5, 6, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = p.base;
    g.beginPath(); g.ellipse(ox + cx, oy + cy, 5.4, 5, 0, 0, Math.PI * 2); g.fill();
    // 耳
    [[-4, -5], [4, -5]].forEach(([ex, ey]) => {
      g.fillStyle = '#3a2a1c';
      g.beginPath();
      g.moveTo(ox + cx + ex, oy + cy + ey - 5);
      g.lineTo(ox + cx + ex - 3, oy + cy + ey + 1.5);
      g.lineTo(ox + cx + ex + 3, oy + cy + ey + 1.5);
      g.closePath(); g.fill();
      g.fillStyle = p.point;
      g.beginPath();
      g.moveTo(ox + cx + ex, oy + cy + ey - 3.4);
      g.lineTo(ox + cx + ex - 2, oy + cy + ey + 0.6);
      g.lineTo(ox + cx + ex + 2, oy + cy + ey + 0.6);
      g.closePath(); g.fill();
    });
    if (p.mask){
      g.fillStyle = p.point;
      g.beginPath(); g.ellipse(ox + cx - 2.6, oy + cy + 0.4, 2.2, 1.9, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(ox + cx + 2.6, oy + cy + 0.4, 2.2, 1.9, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = p.white;
      g.fillRect(Math.round(ox + cx - 1), Math.round(oy + cy - 0.5), 2, 3.4);
    }
    if (p.blaze){ g.fillStyle = p.white; g.fillRect(Math.round(ox + cx - 1), Math.round(oy + cy - 1.5), 2, 3.6); }
    // 眼
    g.fillStyle = p.eye;
    g.fillRect(Math.round(ox + cx - 4), Math.round(oy + cy - 1), 3, 3);
    g.fillRect(Math.round(ox + cx + 1.4), Math.round(oy + cy - 1), 3, 3);
    g.fillStyle = '#ffffff';
    g.fillRect(Math.round(ox + cx - 3.4), Math.round(oy + cy - 1.4), 1.4, 1.4);
    g.fillRect(Math.round(ox + cx + 2), Math.round(oy + cy - 1.4), 1.4, 1.4);
    g.fillStyle = p.nose;
    g.fillRect(Math.round(ox + cx - 0.6), Math.round(oy + cy + 2.2), 1.6, 1.3);
  }

  // 手臂（抱猫时环在前面）
  R(-10, 1, 6, 12, '#5b6f9c');
  R(10, 1, 6, 12, '#5b6f9c');
  if (carryPal){
    R(-8, 5, 16, 5, '#5b6f9c');
    R(-8, 5, 16, 2, '#6f84b4');
    R(-10.5, 7, 6, 5, '#f0cba8');
    R(10.5, 7, 6, 5, '#f0cba8');
  } else {
    R(-10.5, 8, 6, 6, '#f0cba8');
    R(10.5, 8, 6, 6, '#f0cba8');
  }

  // 头
  R(0, -14, 22, 21, '#b98d68');
  R(0, -15, 20, 18, '#f0cba8');
  R(0, -20, 21, 11, '#3c2f2a');
  R(-8.5, -18, 5, 13, '#3c2f2a');
  R(8.5, -18, 5, 13, '#3c2f2a');
  R(-4.5, -9, 3, 3.5, '#3a2a1c');
  R(4.5, -9, 3, 3.5, '#3a2a1c');
  R(-3.8, -9.6, 1.4, 1.4, '#ffffff');
  R(5.2, -9.6, 1.4, 1.4, '#ffffff');
  g.fillStyle = 'rgba(220,140,120,0.30)';
  g.fillRect(Math.round(ox - 9), Math.round(oy - 6), 4, 3);
  g.fillRect(Math.round(ox + 5), Math.round(oy - 6), 4, 3);
}

/* ================= 线索 ================= */
export function paintClue(g: G, pal: CatPal, kind: 'tail' | 'ears' | 'zzz', ox: number, oy: number, s: number){
  const R = (cx: number, cy: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(Math.round(ox + (cx - w / 2) * s), Math.round(oy + (cy - h / 2) * s),
               Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
  };
  const ear = (cx: number, baseY: number, w: number, h: number) => {
    for (let i = 0; i < h; i++){
      const ww = Math.max(1, w * (1 - i / h));
      g.fillStyle = i < 1 ? OL : pal.point;
      g.fillRect(Math.round(ox + (cx - ww / 2) * s), Math.round(oy + (baseY - i) * s),
                 Math.max(1, Math.round(ww * s)), Math.ceil(s));
    }
  };
  if (kind === 'tail'){
    for (let i = 0; i < 9; i++){
      const t = i / 8;
      R(2 + Math.sin(t * 1.8) * 5, -t * 9, 2, 2, t > 0.5 ? pal.point : pal.base);
    }
  } else if (kind === 'ears'){
    ear(-3.2, 0, 4.2, 4.4);
    ear(3.2, 0, 4.2, 4.4);
    R(0, 0.6, 8, 2.4, pal.base);
  } else {
    g.fillStyle = 'rgba(240,220,190,0.9)';
    g.font = `700 ${Math.round(7 * s)}px ui-monospace, monospace`;
    g.fillText('z', ox + 4 * s, oy - 4 * s);
    g.font = `700 ${Math.round(5 * s)}px ui-monospace, monospace`;
    g.fillText('z', ox + 8 * s, oy - 8 * s);
  }
}

/* ================= 烘焙成贴图 ================= */
const CW = 80, CH = 80;
const ANCHOR_X = 40, ANCHOR_Y = 62;

export const CAT_STATES: CatState[] = ['idle', 'sleep', 'alert', 'relax', 'held', 'struggle', 'peek'];
export const CAT_SCALE = 2;

export function bakeCatTextures(scene: Phaser.Scene){
  for (const c of CATS){
    for (const st of CAT_STATES){
      const cv = document.createElement('canvas');
      cv.width = CW; cv.height = CH;
      const g = cv.getContext('2d')!;
      g.imageSmoothingEnabled = false;
      paintCat(g, c.pal, st, ANCHOR_X, ANCHOR_Y, CAT_SCALE);
      const key = `cat_${c.id}_${st}`;
      if (scene.textures.exists(key)) scene.textures.remove(key);
      scene.textures.addCanvas(key, cv);
    }
    // 线索
    for (const kind of ['tail', 'ears', 'zzz'] as const){
      const cv = document.createElement('canvas');
      cv.width = 48; cv.height = 48;
      const g = cv.getContext('2d')!;
      paintClue(g, c.pal, kind, 24, 40, 2);
      const key = `clue_${c.id}_${kind}`;
      if (scene.textures.exists(key)) scene.textures.remove(key);
      scene.textures.addCanvas(key, cv);
    }
  }
  // 玩家：空手 + 抱四只猫的版本
  const carryPals: [string, CatPal | null][] = [['none', null]];
  for (const c of CATS) carryPals.push([c.id, c.pal]);
  for (let f = 0; f < 2; f++){
    for (const [tag, pal] of carryPals){
      const cv = document.createElement('canvas');
      cv.width = CW; cv.height = CH;
      const g = cv.getContext('2d')!;
      g.imageSmoothingEnabled = false;
      paintPlayer(g, ANCHOR_X, ANCHOR_Y - 4, f, pal);
      const key = `player_${f}_${tag}`;
      if (scene.textures.exists(key)) scene.textures.remove(key);
      scene.textures.addCanvas(key, cv);
    }
  }
}

export const CAT_ORIGIN = { x: ANCHOR_X / CW, y: ANCHOR_Y / CH };
export const PLAYER_ORIGIN = { x: ANCHOR_X / CW, y: (ANCHOR_Y - 4) / CH };
