import { ROOMS, WALLS, DOORS, PROPS, LABELS, DELIVERY, T, W, H, COLS, ROWS, doorKey } from '../config/map';
import { PAL, shade, mix } from './palette';
import { drawProp } from './props';

type G = CanvasRenderingContext2D;

const R = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const DOOR_SET = new Set(DOORS.map(d => doorKey(d[0], d[1])));

/* ---------------- 地面 ---------------- */
function paintWood(g: G, rx: number, ry: number, rw: number, rh: number, dark = false){
  const tones = dark
    ? ['#a8763f', '#9b6a38', '#b58349', '#946232']
    : ['#cf9f63', '#c4935a', '#d9ab70', '#bd8b52'];
  const seam = dark ? '#7d5530' : '#9a6d3d';
  R(g, rx, ry, rw, rh, tones[0]);
  const plankH = 16;
  for (let y = ry; y < ry + rh; y += plankH){
    const hRow = Math.min(plankH, ry + rh - y);
    let x = rx - Math.floor(hash(y, 3) * 40);
    while (x < rx + rw){
      const pw = 40 + Math.floor(hash(x, y) * 34);
      const tone = tones[Math.floor(hash(x * 0.7, y * 1.3) * 4)];
      const x0 = Math.max(rx, x), x1 = Math.min(rx + rw, x + pw);
      if (x1 > x0){
        R(g, x0, y + 1, x1 - x0, hRow - 2, tone);
        R(g, x0, y + 1, x1 - x0, 1, shade(tone, 1.1));
        R(g, x0, y + hRow - 2, x1 - x0, 1, shade(tone, 0.86));
        // 木纹
        if (hash(x, y) > 0.55){
          R(g, x0 + 6, y + hRow * 0.5, Math.min(18, x1 - x0 - 8), 1, shade(tone, 0.9));
        }
      }
      x += pw;
    }
    R(g, rx, y, rw, 1, seam);
  }
}

function paintCarpet(g: G, rx: number, ry: number, rw: number, rh: number, a: string, b: string, line: string){
  R(g, rx, ry, rw, rh, a);
  for (let y = ry; y < ry + rh; y += 8){
    for (let x = rx; x < rx + rw; x += 8){
      if (hash(x * 0.3, y * 0.3) > 0.55) R(g, x, y, 8, 8, b);
    }
  }
  for (let y = ry + 16; y < ry + rh; y += 32) R(g, rx, y, rw, 1, mix(a, line, 0.55));
  for (let x = rx + 16; x < rx + rw; x += 32) R(g, x, ry, 1, rh, mix(a, line, 0.45));
  // 房间边缘压边
  R(g, rx, ry, rw, 3, mix(line, '#000000', 0.15));
  R(g, rx, ry + rh - 3, rw, 3, mix(line, '#000000', 0.15));
}

function paintTile(g: G, rx: number, ry: number, rw: number, rh: number){
  R(g, rx, ry, rw, rh, PAL.tileLine);
  const s = 24;
  for (let y = ry; y < ry + rh; y += s){
    for (let x = rx; x < rx + rw; x += s){
      const ox = ((y - ry) / s) % 2 === 0 ? 0 : s / 2;
      const tone = hash(x, y) > 0.5 ? PAL.tileA : PAL.tileB;
      g.fillStyle = tone;
      g.fillRect(x + ox + 1, y + 1, Math.min(s - 2, rx + rw - x - ox - 1), Math.min(s - 2, ry + rh - y - 1));
    }
  }
}

function paintConcrete(g: G, rx: number, ry: number, rw: number, rh: number){
  R(g, rx, ry, rw, rh, PAL.concreteA);
  for (let i = 0; i < rw * rh / 900; i++){
    const x = rx + hash(i, 1) * rw, y = ry + hash(i, 2) * rh;
    R(g, x, y, 6 + hash(i, 3) * 12, 3 + hash(i, 4) * 3, PAL.concreteB);
  }
  for (let y = ry + 24; y < ry + rh; y += 48) R(g, rx, y, rw, 1, PAL.concreteLine);
  for (let x = rx + 32; x < rx + rw; x += 64) R(g, x, ry, 1, rh, PAL.concreteLine);
}

function paintTerra(g: G, rx: number, ry: number, rw: number, rh: number){
  R(g, rx, ry, rw, rh, '#7d4433');
  const s = 22;
  for (let y = ry; y < ry + rh; y += s){
    for (let x = rx; x < rx + rw; x += s){
      R(g, x + 1, y + 1, s - 2, s - 2, hash(x, y) > 0.5 ? PAL.terraA : PAL.terraB);
      R(g, x + 1, y + 1, s - 2, 2, mix(PAL.terraA, '#ffffff', 0.14));
    }
  }
}

function paintFloor(g: G, room: typeof ROOMS[number]){
  const rx = room.x * T, ry = room.y * T, rw = room.w * T, rh = room.h * T;
  switch (room.floor){
    case 'wood': paintWood(g, rx, ry, rw, rh); break;
    case 'woodDark': paintWood(g, rx, ry, rw, rh, true); break;
    case 'carpet': paintCarpet(g, rx, ry, rw, rh, PAL.carpetA, PAL.carpetB, PAL.carpetLine); break;
    case 'carpetTeal': paintCarpet(g, rx, ry, rw, rh, PAL.carpetTealA, PAL.carpetTealB, PAL.carpetTealLine); break;
    case 'carpetRose': paintCarpet(g, rx, ry, rw, rh, PAL.carpetRoseA, PAL.carpetRoseB, PAL.carpetRoseLine); break;
    case 'tile': paintTile(g, rx, ry, rw, rh); break;
    case 'concrete': paintConcrete(g, rx, ry, rw, rh); break;
    case 'terracotta': paintTerra(g, rx, ry, rw, rh); break;
    case 'rug': {
      paintWood(g, rx, ry, rw, rh, true);
      break;
    }
  }
}

/* ---------------- 墙体 ---------------- */
function drawWalls(g: G){
  const hasSouth = (x: number, y: number) => !WALLS.has(x + ',' + (y + 1));
  const hasNorth = (x: number, y: number) => !WALLS.has(x + ',' + (y - 1));

  for (const key of WALLS){
    const [xs, ys] = key.split(',');
    const x = +xs, y = +ys;
    const X = x * T, Y = y * T;
    R(g, X, Y, T, T, '#4a3524');
    if (!WALLS.has((x - 1) + ',' + y)) R(g, X, Y, 3, T, '#5c442e');
    if (!WALLS.has((x + 1) + ',' + y)) R(g, X + T - 3, Y, 3, T, '#382718');
    if (hasNorth(x, y)){
      R(g, X, Y, T, 3, PAL.wallTopHi);
      R(g, X, Y, T, 1, shade(PAL.wallTopHi, 1.25));
    }
    if (!hasSouth(x, y)) continue;

    // 墙面：壁纸 → 腰线 → 护墙板 → 踢脚
    R(g, X, Y + 5, T, 16, '#e0cba4');
    for (let i = 0; i < 4; i++) R(g, X + 3 + i * 8, Y + 7, 2, 11, '#d6bf95');
    R(g, X, Y + 6, T, 1, '#efe0bd');
    R(g, X, Y + 21, T, 2, '#c59a68');
    R(g, X, Y + 23, T, 7, '#8f6238');
    for (let i = 0; i < 4; i++) R(g, X + 3 + i * 8, Y + 24, 2, 5, '#7d5430');
    R(g, X, Y + 30, T, 2, '#5b3d24');
    // 落到地面的阴影
    const grd = g.createLinearGradient(0, Y + 32, 0, Y + 50);
    grd.addColorStop(0, 'rgba(38,24,12,0.40)');
    grd.addColorStop(1, 'rgba(38,24,12,0)');
    g.fillStyle = grd;
    g.fillRect(X, Y + 32, T, 18);
  }
}

/* ---------------- 门洞 ---------------- */
function drawDoors(g: G){
  for (const [x, y] of DOORS){
    const X = x * T, Y = y * T;
    // 门洞地面（比室内略暗，像被门框压住）
    R(g, X, Y, T, T, '#a87c4c');
    R(g, X, Y + 2, T, 3, '#8f6739');
    const grd = g.createLinearGradient(0, Y, 0, Y + 22);
    grd.addColorStop(0, 'rgba(50,32,16,0.42)');
    grd.addColorStop(1, 'rgba(50,32,16,0)');
    g.fillStyle = grd;
    g.fillRect(X, Y, T, 22);
    // 门槛
    R(g, X, Y + 26, T, 8, '#c8a878');
    R(g, X, Y + 26, T, 2, '#e2c79a');
    R(g, X, Y + 33, T, 2, '#7d5a34');
    // 门框
    R(g, X, Y, 5, T, '#6d4a2b');
    R(g, X + 1, Y, 2, T, '#8f6238');
    R(g, X + T - 5, Y, 5, T, '#6d4a2b');
    R(g, X + T - 3, Y, 2, T, '#8f6238');
    R(g, X, Y, T, 5, '#5b3d24');
    R(g, X + 5, Y + 4, T - 10, 2, '#8f6238');
  }
}

/* ---------------- 入口大门 ---------------- */
function drawEntrance(g: G){
  const X = 19 * T, Y = 21 * T;
  const w = 2 * T;
  const grd = g.createLinearGradient(0, Y, 0, Y + T);
  grd.addColorStop(0, '#ffd79a');
  grd.addColorStop(0.6, '#f0a763');
  grd.addColorStop(1, '#c46743');
  g.fillStyle = grd;
  g.fillRect(X, Y, w, T);
  R(g, X, Y, w, 4, '#4a3524');
  R(g, X + w / 2 - 1, Y, 3, T, '#4a3524');
  R(g, X, Y + 20, w, 3, '#4a3524');
  R(g, X - 4, Y - 2, 6, T + 2, '#6d4a2b');
  R(g, X + w - 2, Y - 2, 6, T + 2, '#6d4a2b');
  // 地上的光
  const gl = g.createRadialGradient(X + w / 2, Y, 6, X + w / 2, Y, 90);
  gl.addColorStop(0, 'rgba(255,196,128,0.30)');
  gl.addColorStop(1, 'rgba(255,196,128,0)');
  g.fillStyle = gl;
  g.fillRect(X - 70, Y - 100, w + 140, 130);
}

/* ---------------- 交付区地面标记 ---------------- */
function drawDeliveryMark(g: G){
  const X = DELIVERY.x * T, Y = DELIVERY.y * T, Wd = DELIVERY.w * T, Hd = DELIVERY.h * T;
  g.save();
  g.globalAlpha = 0.5;
  g.strokeStyle = '#f0d3a8';
  g.lineWidth = 2;
  g.setLineDash([7, 6]);
  g.strokeRect(X, Y, Wd, Hd);
  g.restore();
  // 爪印
  g.save();
  g.globalAlpha = 0.34;
  for (let i = 0; i < 3; i++){
    const px = X + 18 + i * 34, py = Y + Hd - 14;
    g.fillStyle = '#f7e6cc';
    g.beginPath(); g.ellipse(px, py, 5, 4, 0, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < 3; k++) g.fillRect(px - 6 + k * 5, py - 9, 3, 3);
  }
  g.restore();
}

/* ---------------- 地面杂物 ---------------- */
function drawClutter(g: G){
  const items: [number, number, string][] = [
    [2.6, 4.3, 'paper'], [9.4, 4.2, 'paper'], [13.2, 2.4, 'stain'],
    [19.4, 6.2, 'paper'], [21.4, 4.4, 'mug'], [17.7, 4.6, 'cable'],
    [5.2, 10.2, 'dust'], [12.5, 9.6, 'paper'], [25.2, 10.3, 'dust'],
    [34.4, 3.3, 'stain'], [36.1, 3.6, 'paper'],
    [3.2, 18.4, 'paper'], [6.6, 13.4, 'dust'],
    [15.8, 13.4, 'dust'], [11.6, 16.4, 'stain'], [16.2, 16.0, 'paper'],
    [23.4, 15.0, 'dust'], [26.2, 18.4, 'stain'],
    [31.4, 16.9, 'dust'], [37.4, 17.4, 'paper'], [30.2, 15.6, 'mug']
  ];
  for (const [tx, ty, kind] of items){
    const X = tx * T, Y = ty * T;
    if (kind === 'paper'){
      R(g, X, Y, 12, 9, '#efe6d2');
      R(g, X, Y, 12, 2, '#ffffff');
      R(g, X + 2, Y + 4, 8, 1, '#c9bda4');
      R(g, X + 2, Y + 6, 6, 1, '#d5cab2');
      R(g, X, Y + 9, 12, 1, 'rgba(60,40,20,0.18)');
    } else if (kind === 'stain'){
      g.fillStyle = 'rgba(70,48,28,0.10)';
      g.beginPath(); g.ellipse(X, Y, 13, 8, 0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(70,48,28,0.06)';
      g.beginPath(); g.ellipse(X + 6, Y + 4, 9, 5, 0.3, 0, Math.PI * 2); g.fill();
    } else if (kind === 'dust'){
      for (let i = 0; i < 4; i++){
        R(g, X + i * 5 + hash(i, tx) * 4, Y + hash(i, ty) * 8, 3, 2, 'rgba(90,70,44,0.10)');
      }
    } else if (kind === 'mug'){
      R(g, X, Y, 8, 9, '#c8614f');
      R(g, X + 1, Y - 1, 6, 3, '#e8b49a');
      R(g, X + 8, Y + 2, 3, 5, '#a04c3d');
    } else if (kind === 'cable'){
      for (let i = 0; i < 10; i++) R(g, X + i * 4, Y + Math.sin(i * 0.9) * 4, 4, 2, '#3f4a56');
    }
  }
}

/* ---------------- 光照 ---------------- */
function drawLight(g: G){
  const lamps: [number, number, number][] = [
    [4.5, 3.2, 1.0], [11.0, 5.6, 1.0], [19.5, 2.4, 0.9], [28.5, 2.6, 0.85],
    [35.4, 2.2, 0.85], [36.2, 5.6, 0.7], [5.0, 15.4, 0.95], [14.2, 15.6, 0.9],
    [24.6, 16.2, 0.85], [33.6, 15.6, 0.95], [20.0, 14.0, 0.7], [8.0, 9.9, 0.7],
    [27.5, 9.9, 0.7]
  ];
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const [lx, ly, k] of lamps){
    const cx = lx * T, cy = ly * T, rr = 120 * k;
    const grd = g.createRadialGradient(cx, cy, 6, cx, cy, rr);
    grd.addColorStop(0, 'rgba(255,203,133,0.17)');
    grd.addColorStop(0.45, 'rgba(255,190,115,0.07)');
    grd.addColorStop(1, 'rgba(255,185,110,0)');
    g.fillStyle = grd;
    g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  }
  g.restore();

  // 傍晚整体色调
  const gg = g.createLinearGradient(0, 0, W * 0.9, H);
  gg.addColorStop(0, 'rgba(255,168,96,0.10)');
  gg.addColorStop(0.45, 'rgba(255,150,90,0.03)');
  gg.addColorStop(1, 'rgba(58,44,96,0.13)');
  g.fillStyle = gg;
  g.fillRect(0, 0, W, H);

  // 暗角
  const vg = g.createRadialGradient(W / 2, H * 0.46, H * 0.42, W / 2, H * 0.5, W * 0.66);
  vg.addColorStop(0, 'rgba(26,17,10,0)');
  vg.addColorStop(1, 'rgba(26,17,10,0.34)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
}

/* ---------------- 房间名 ---------------- */
function drawLabels(g: G){
  g.save();
  g.font = '600 11px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  g.textBaseline = 'middle';
  for (const [tx, ty, name] of LABELS){
    const x = tx * T, y = ty * T;
    const w = g.measureText(name).width + 12;
    g.fillStyle = 'rgba(58,40,24,0.32)';
    g.fillRect(x + 1, y + 1, w, 17);
    g.fillStyle = 'rgba(246,233,208,0.90)';
    g.fillRect(x, y, w, 17);
    g.strokeStyle = 'rgba(140,110,72,0.85)';
    g.lineWidth = 1;
    g.strokeRect(x + 0.5, y + 0.5, w - 1, 16);
    g.fillStyle = '#5b4227';
    g.fillText(name, x + 6, y + 9);
  }
  g.restore();
}

/* ---------------- 主入口 ---------------- */
export function paintMap(canvas: HTMLCanvasElement){
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  g.imageSmoothingEnabled = false;

  // 底色
  R(g, 0, 0, W, H, '#2b1d12');

  // 地面
  for (const room of ROOMS) paintFloor(g, room);
  // 走廊 + 入口竖道统一铺木地板（已包含在 ROOMS 中）

  // 地毯 / 地垫（在地面之上、家具之下）
  const FLOOR_PROPS = new Set(['rugRect', 'runner', 'mat']);
  for (const p of PROPS) if (FLOOR_PROPS.has(p.kind)) drawProp(g, p);

  // 墙体
  drawWalls(g);
  drawDoors(g);
  drawEntrance(g);
  drawDeliveryMark(g);

  // 家具按 y 排序，保证遮挡顺序
  const sorted = [...PROPS].filter(p => !FLOOR_PROPS.has(p.kind))
    .sort((a, b) => (a.y + a.h) - (b.y + b.h));
  for (const p of sorted) drawProp(g, p);

  drawClutter(g);
  drawLight(g);
  drawLabels(g);

  return canvas;
}
