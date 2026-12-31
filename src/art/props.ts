import type { Prop } from '../config/map';
import { PAL, shade, mix } from './palette';

type G = CanvasRenderingContext2D;

const R = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

function hash(x: number, y: number){
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** 带外描边 + 前面 + 顶面高光的「板」 */
function slab(g: G, x: number, y: number, w: number, h: number, top: string, front: string,
              ol = PAL.ink, faceH = 7){
  R(g, x, y, w, h, ol);
  R(g, x + 2, y + 2, w - 4, h - faceH - 3, top);
  R(g, x + 2, y + h - faceH - 1, w - 4, faceH, front);
  R(g, x + 2, y + 2, w - 4, 2, shade(top, 1.18));
  R(g, x + 2, y + 2, 2, h - faceH - 3, shade(top, 1.1));
}

function shadow(g: G, x: number, y: number, w: number, h = 6){
  g.fillStyle = 'rgba(42,28,16,0.20)';
  g.fillRect(Math.round(x + 2), Math.round(y), Math.round(w), h);
}

/* ============================ 各类家具 ============================ */
export function drawProp(g: G, p: Prop){
  const X = p.x * 32, Y = p.y * 32, W = p.w * 32, H = p.h * 32;
  const r = hash(p.x, p.y);

  switch (p.kind){
    case 'desk': {
      const c = p.c || '#8f7fb8';
      shadow(g, X, Y + H - 3, W, 6);
      // 背后隔断
      R(g, X, Y, W, 12, PAL.ink);
      R(g, X + 2, Y + 2, W - 4, 9, c);
      R(g, X + 2, Y + 2, W - 4, 2, shade(c, 1.26));
      R(g, X + 2, Y + 9, W - 4, 2, shade(c, 0.68));
      // 桌面（顶面 + 前唇）
      R(g, X, Y + 11, W, 34, PAL.ink);
      R(g, X + 2, Y + 12, W - 4, 26, '#d9ad79');
      R(g, X + 2, Y + 12, W - 4, 3, '#eccb9c');
      R(g, X + 2, Y + 38, W - 4, 6, '#a87d4c');
      R(g, X + 2, Y + 38, W - 4, 2, '#c3996a');
      // 桌面木纹
      R(g, X + 6, Y + 34, W - 12, 1, '#c69a68');
      // 显示器
      const mx = X + 26;
      R(g, mx, Y + 13, 46, 22, PAL.ink);
      R(g, mx + 2, Y + 15, 42, 18, '#2b3038');
      R(g, mx + 5, Y + 18, 36, 12, PAL.screenLit);
      R(g, mx + 5, Y + 18, 36, 3, shade(PAL.screenLit, 1.28));
      R(g, mx + 28, Y + 24, 10, 4, '#cfeef2');
      R(g, mx + 20, Y + 35, 6, 3, '#3a4048');
      // 键盘 / 鼠标
      R(g, X + 26, Y + 33, 36, 6, '#efe7d6');
      R(g, X + 28, Y + 34, 32, 2, '#cfc5b0');
      R(g, X + 66, Y + 34, 6, 5, '#ded4c0');
      // 桌上杂物
      const t = Math.floor(r * 3);
      if (t === 0){ R(g, X + 80, Y + 27, 9, 10, '#c8614f'); R(g, X + 80, Y + 27, 9, 2, '#e59079'); }
      else if (t === 1){ R(g, X + 78, Y + 26, 14, 11, PAL.paper); R(g, X + 80, Y + 28, 10, 2, '#c8bda6'); R(g, X + 80, Y + 32, 7, 2, '#d6cbb4'); }
      else { R(g, X + 80, Y + 26, 9, 11, '#6f9fb8'); R(g, X + 80, Y + 26, 9, 2, '#93c2d8'); }
      // 椅子（椅背朝向玩家）
      R(g, X + 36, Y + 44, 30, 4, 'rgba(42,28,16,0.20)');
      R(g, X + 36, Y + 46, 30, 17, PAL.ink);
      R(g, X + 38, Y + 48, 26, 13, '#5d6875');
      R(g, X + 38, Y + 48, 26, 4, '#7f8b98');
      R(g, X + 40, Y + 52, 22, 2, '#4b5561');
      R(g, X + 48, Y + 60, 6, 4, '#3f4854');
      break;
    }

    case 'meetTable': {
      // 投影 + 桌腿
      shadow(g, X + 4, Y + H - 6, W - 8, 8);
      R(g, X + 8, Y + H - 2, 10, 8, '#6d4a2b');
      R(g, X + W - 18, Y + H - 2, 10, 8, '#6d4a2b');
      // 桌面
      R(g, X, Y, W, H, PAL.ink);
      R(g, X + 2, Y + 2, W - 4, H - 10, '#cfa374');
      R(g, X + 2, Y + 2, W - 4, 3, '#e6c39a');
      R(g, X + 2, Y + H - 12, W - 4, 4, '#a97e4d');
      R(g, X + 2, Y + 2, 3, H - 10, '#ddb68c');
      R(g, X + W - 5, Y + 2, 3, H - 10, '#a97e4d');
      // 木纹
      for (let i = 0; i < 2; i++) R(g, X + 8, Y + 8 + i * 11, W - 16, 1, '#c09664');
      // 桌上东西
      R(g, X + 14, Y + 8, 24, 14, PAL.paper);
      R(g, X + 17, Y + 11, 17, 2, '#c9bda4');
      R(g, X + 17, Y + 15, 12, 2, '#d5cab2');
      R(g, X + W - 50, Y + 8, 30, 12, '#5f6f7d');
      R(g, X + W - 47, Y + 10, 24, 8, '#7f95a4');
      if (p.w > 2){ R(g, X + W / 2 - 5, Y + 9, 10, 10, '#c8614f'); R(g, X + W / 2 - 5, Y + 9, 10, 2, '#e08a72'); }
      if (p.w > 3){
        R(g, X + W * 0.72, Y + 24, 26, 8, '#3f4b56');
        R(g, X + W * 0.72 + 3, Y + 26, 20, 4, '#6b7f8c');
      }
      break;
    }

    case 'sofa': {
      const c = p.c || '#5f6b7a';
      shadow(g, X, Y + H - 4, W);
      R(g, X, Y, W, H, PAL.ink);
      R(g, X + 2, Y + 2, W - 4, H - 8, shade(c, 0.9));
      R(g, X + 2, Y + 2, W - 4, 12, c);                    // 靠背
      R(g, X + 2, Y + 2, W - 4, 3, shade(c, 1.2));
      R(g, X + 4, Y + 14, 6, H - 20, shade(c, 1.08));       // 扶手
      R(g, X + W - 10, Y + 14, 6, H - 20, shade(c, 1.08));
      const n = Math.max(1, Math.round(p.w / 1.2));
      for (let i = 0; i < n; i++){
        const cw = (W - 20) / n;
        R(g, X + 10 + i * cw, Y + 15, cw - 2, H - 24, shade(c, 1.14));
        R(g, X + 10 + i * cw, Y + 15, cw - 2, 3, shade(c, 1.3));
      }
      R(g, X + 2, Y + H - 8, W - 4, 5, shade(c, 0.72));
      break;
    }

    case 'shelf': {
      shadow(g, X, Y + H - 4, W);
      R(g, X, Y, W, H, PAL.ink);
      R(g, X + 2, Y + 2, W - 4, H - 6, '#b08a5c');
      R(g, X + 2, Y + 2, 4, H - 6, '#c9a170');
      R(g, X + W - 6, Y + 2, 4, H - 6, '#966f45');
      const rows = Math.max(2, Math.floor(H / 30));
      for (let i = 0; i < rows; i++){
        const ry = Y + 4 + i * ((H - 10) / rows);
        const rh = (H - 10) / rows;
        R(g, X + 6, ry + rh - 4, W - 12, 3, '#8a6335');
        R(g, X + 6, ry + rh - 1, W - 12, 2, '#c9a170');
        // 物品
        let cx = X + 7;
        while (cx < X + W - 12){
          const rr = hash(cx * 0.31, i * 7.7);
          const cw = 6 + Math.floor(rr * 7);
          const col = ['#c8614f', '#5f8fb8', '#dfae5c', '#7fa85f', '#b07fc0', '#e6d6b4'][Math.floor(hash(cx, i) * 6)];
          const ch = rh * (0.4 + rr * 0.4);
          R(g, cx, ry + rh - 5 - ch, cw, ch, col);
          R(g, cx, ry + rh - 5 - ch, cw, 2, shade(col, 1.2));
          cx += cw + 2;
        }
      }
      break;
    }

    case 'crate': {
      shadow(g, X, Y + H - 4, W, 5);
      R(g, X, Y, W, H - 2, PAL.ink);
      R(g, X + 2, Y + 2, W - 4, H - 6, '#c69a63');
      R(g, X + 2, Y + 2, W - 4, 4, '#ddb37a');
      R(g, X + 2, Y + H - 7, W - 4, 5, '#a87f4c');
      R(g, X + 5, Y + 4, 4, H - 12, '#a87f4c');
      R(g, X + W - 9, Y + 4, 4, H - 12, '#a87f4c');
      R(g, X + W / 2 - 6, Y + 3, 12, 4, '#efd29b');
      break;
    }

    case 'crateStack': {
      const unit = 24;
      const cols = Math.max(1, Math.round(W / unit));
      for (let i = 0; i < cols; i++){
        for (let j = 0; j < 2; j++){
          if (hash(p.x + i * 3.1, p.y + j * 5.3) < 0.28 && j === 1) continue;
          const cx = X + i * unit + 2, cy = Y + H - (j + 1) * unit + 2;
          R(g, cx, cy, unit - 4, unit - 4, PAL.ink);
          R(g, cx + 2, cy + 2, unit - 8, unit - 8, j ? '#c99d66' : '#bd8f57');
          R(g, cx + 2, cy + 2, unit - 8, 3, '#ddb37a');
          R(g, cx + 4, cy + 5, 3, unit - 14, '#a87f4c');
          R(g, cx + unit / 2 - 5, cy + 3, 10, 3, '#efd29b');
        }
      }
      break;
    }

    case 'pallet': {
      R(g, X, Y + H - 14, W, 12, '#a87f4c');
      for (let i = 0; i < 4; i++) R(g, X + 3 + i * (W - 6) / 4, Y + H - 14, (W - 12) / 4, 12, '#c39a63');
      R(g, X + 8, Y + 4, W - 16, H - 18, PAL.ink);
      R(g, X + 10, Y + 6, W - 20, H - 22, '#c69a63');
      R(g, X + 10, Y + 6, W - 20, 3, '#ddb37a');
      break;
    }

    case 'plant':
    case 'plantBig': {
      const big = p.kind === 'plantBig';
      const k = big ? 1.3 : 1;
      const pw = 18 * k, ph = 16 * k;
      const px = X + W / 2, py = Y + H - 4;
      shadow(g, px - pw / 2, py - 2, pw, 5);
      // 花盆
      R(g, px - pw / 2 - 2, py - ph - 2, pw + 4, 5, PAL.potTerraDark);
      R(g, px - pw / 2, py - ph, pw, ph, PAL.ink);
      R(g, px - pw / 2 + 1, py - ph + 1, pw - 2, ph - 2, PAL.potTerra);
      R(g, px - pw / 2 + 2, py - ph + 2, pw - 4, 4, shade(PAL.potTerra, 1.2));
      // 叶子：一簇一簇的小方块
      const leaf = (dx: number, dy: number, w: number, h: number, c: string) => {
        R(g, px + dx - w / 2, py - ph - 4 + dy - h, w, h, c);
        R(g, px + dx - w / 2, py - ph - 4 + dy - h, w, 2, shade(c, 1.22));
        R(g, px + dx - w / 2, py - ph - 4 + dy - 2, w, 1, shade(c, 0.8));
      };
      leaf(0, 0, 8, 14, PAL.leaf2);
      leaf(-8 * k, 2, 7, 11, PAL.leaf1);
      leaf(8 * k, 1, 7, 12, PAL.leaf3);
      leaf(-4 * k, -8, 6, 10, PAL.leaf4);
      leaf(5 * k, -7, 6, 10, PAL.leaf2);
      if (big){
        leaf(0, -16, 6, 10, PAL.leaf1);
        leaf(-9 * k, -10, 5, 8, PAL.leaf3);
        leaf(9 * k, -11, 5, 8, PAL.leaf4);
      }
      break;
    }

    case 'fridge': {
      shadow(g, X, Y + H - 4, W);
      R(g, X, Y, W, H, PAL.ink);
      R(g, X + 2, Y + 2, W - 4, H - 5, '#e8ecef');
      R(g, X + 2, Y + 2, W - 4, 4, '#f6f9fb');
      R(g, X + 2, Y + H * 0.42, W - 4, 3, '#b7c1c9');
      R(g, X + W - 10, Y + 8, 3, 12, '#98a3ac');
      R(g, X + W - 10, Y + H * 0.5, 3, 12, '#98a3ac');
      R(g, X + 6, Y + 8, 9, 7, '#f0c98f');            // 便利贴
      R(g, X + 6, Y + H * 0.55, 12, 9, '#9fc3d6');    // 磁贴
      break;
    }

    case 'counter': {
      shadow(g, X, Y + H - 4, W);
      slab(g, X, Y + 4, W, H - 4, '#e8dcc2', '#b5a184', PAL.ink, 10);
      R(g, X + 4, Y + 6, W - 8, 4, '#f6ecd6');
      // 咖啡机
      const mx = X + 10;
      R(g, mx, Y - 4, 30, 24, PAL.ink);
      R(g, mx + 2, Y - 2, 26, 20, '#4a5560');
      R(g, mx + 5, Y + 2, 20, 7, '#7fa6b0');
      R(g, mx + 8, Y + 15, 8, 4, '#d9d0bd');
      // 杯子 / 罐子
      R(g, X + W - 52, Y + 2, 10, 14, '#c8614f');
      R(g, X + W - 36, Y + 4, 9, 12, '#dfae5c');
      R(g, X + W - 22, Y + 1, 11, 15, '#8fb8c9');
      break;
    }

    case 'roundTable': {
      const cx = X + W / 2, cy = Y + H / 2 + 4, rr = W / 2 - 2;
      shadow(g, X + 4, Y + H - 6, W - 8, 5);
      g.fillStyle = PAL.ink;
      g.beginPath(); g.ellipse(cx, cy, rr, rr * 0.82, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#cfa374';
      g.beginPath(); g.ellipse(cx, cy - 2, rr - 3, rr * 0.82 - 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e0bd90';
      g.beginPath(); g.ellipse(cx, cy - 4, rr - 8, rr * 0.62 - 2, 0, 0, Math.PI * 2); g.fill();
      R(g, cx - 8, cy - 12, 14, 9, PAL.paper);
      R(g, cx + 9, cy - 10, 8, 8, '#c8614f');
      break;
    }

    case 'chair': {
      R(g, X, Y + 2, W, H - 2, PAL.ink);
      R(g, X + 2, Y + 4, W - 4, H - 6, '#5d6875');
      R(g, X + 2, Y + 4, W - 4, 5, '#7b8794');
      R(g, X + 2, Y + 4, W - 4, 2, '#8f9dab');
      R(g, X + 2, Y + H - 8, W - 4, 4, '#3f4854');
      break;
    }

    case 'cabinet': {
      shadow(g, X, Y + H - 4, W);
      R(g, X, Y, W, H, PAL.ink);
      R(g, X + 2, Y + 2, W - 4, H - 5, '#b8905e');
      R(g, X + 2, Y + 2, W - 4, 3, '#d3aa76');
      const n = Math.max(2, Math.round(H / 16));
      for (let i = 1; i < n; i++){
        R(g, X + 4, Y + 2 + i * (H - 5) / n, W - 8, 2, '#8f6b40');
        R(g, X + W / 2 - 6, Y + 2 + i * (H - 5) / n + 3, 12, 3, '#e2c48f');
      }
      break;
    }

    case 'printer': {
      shadow(g, X, Y + H - 4, W);
      slab(g, X, Y + 6, W, H - 6, '#d9d3c6', '#a8a294', PAL.ink, 8);
      R(g, X + 6, Y + 8, W - 12, 5, '#eae4d6');
      R(g, X + 8, Y + 2, W - 26, 8, '#f4efe2');       // 出纸
      R(g, X + W - 30, Y + 12, 16, 5, '#4a5560');
      R(g, X + W - 28, Y + 13, 5, 3, '#7fe0a0');
      break;
    }

    case 'cooler': {
      shadow(g, X, Y + H - 4, W);
      R(g, X, Y + 4, W, H - 4, PAL.ink);
      R(g, X + 2, Y + 6, W - 4, H - 8, '#dfe6ea');
      R(g, X + 5, Y - 2, W - 10, 14, '#9fd0e0');      // 水桶
      R(g, X + 5, Y - 2, W - 10, 3, '#c6e8f2');
      R(g, X + W / 2 - 2, Y + H - 16, 4, 6, '#6a8a99');
      break;
    }

    case 'bookshelf': {
      shadow(g, X, Y + H - 4, W);
      R(g, X, Y, W, H, PAL.ink);
      R(g, X + 2, Y + 2, W - 4, H - 5, '#7a5333');
      R(g, X + 2, Y + 2, 4, H - 5, '#96683f');
      const rows = 3;
      for (let i = 0; i < rows; i++){
        const ry = Y + 4 + i * ((H - 10) / rows);
        const rh = (H - 10) / rows;
        R(g, X + 6, ry + rh - 4, W - 12, 3, '#5f3f26');
        let cx = X + 7;
        while (cx < X + W - 12){
          const cw = 5 + Math.floor(hash(cx, i * 3) * 5);
          const col = ['#c8614f', '#5f8fb8', '#dfae5c', '#7fa85f', '#b07fc0'][Math.floor(hash(cx * 2, i) * 5)];
          R(g, cx, ry + rh - 5 - (rh - 10), cw, rh - 10, col);
          cx += cw + 1;
        }
      }
      break;
    }

    case 'screen': {
      R(g, X - 2, Y, W + 4, H + 2, '#25303a');
      R(g, X, Y + 1, W, H - 2, '#4a7c88');
      R(g, X, Y + 1, W, H - 4, mix('#4a7c88', '#8fc7cf', 0.5));
      R(g, X + 6, Y + 3, W * 0.45, 3, '#cdebef');
      R(g, X + W * 0.5, Y + H * 0.55, W * 0.32, 2, '#b6dfe6');
      break;
    }

    case 'poster': {
      R(g, X, Y, W, H, '#4a3524');
      R(g, X + 2, Y + 2, W - 4, H - 4, '#f2e6cc');
      R(g, X + 4, Y + 4, W - 8, H * 0.42, p.c || '#c98f5f');
      R(g, X + 5, Y + H * 0.62, W * 0.5, 2, '#c8b594');
      R(g, X + 5, Y + H * 0.78, W * 0.32, 2, '#d8c7a8');
      break;
    }

    case 'clock': {
      const cx = X + W / 2, cy = Y + H / 2, rr = Math.min(W, H) / 2 - 2;
      g.fillStyle = '#4a3524';
      g.beginPath(); g.arc(cx, cy, rr + 1, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f4ecd8';
      g.beginPath(); g.arc(cx, cy, rr - 1, 0, Math.PI * 2); g.fill();
      R(g, cx - 1, cy - rr + 3, 2, rr * 0.6, '#4a3524');
      R(g, cx, cy - 1, rr * 0.55, 2, '#4a3524');
      break;
    }

    case 'bed': {
      const cushion = p.c || '#e3c0ad';
      const cx = X + W / 2, cy = Y + H / 2 + 3;
      const rx = W / 2 - 1, ry = H / 2 - 2;
      shadow(g, X + 3, Y + H - 7, W - 6, 7);
      // 藤筐
      g.fillStyle = '#8a6238';
      g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c9a171';
      g.beginPath(); g.ellipse(cx, cy - 1, rx - 2, ry - 2, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#a87f4c';
      g.beginPath(); g.ellipse(cx, cy, rx - 5, ry - 4, 0, 0, Math.PI * 2); g.fill();
      // 垫子
      g.fillStyle = cushion;
      g.beginPath(); g.ellipse(cx, cy + 1, rx - 6, ry - 5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = shade(cushion, 1.14);
      g.beginPath(); g.ellipse(cx - 1, cy - 2, rx - 9, ry - 8, 0, 0, Math.PI * 2); g.fill();
      // 枕头
      R(g, X + 6, Y + 6, 13, 8, '#fdf6e8');
      R(g, X + 6, Y + 6, 13, 2, '#ffffff');
      // 毯子
      R(g, X + W - 22, Y + H - 17, 15, 8, '#c98a7e');
      R(g, X + W - 22, Y + H - 17, 15, 2, '#dda49a');
      break;
    }

    case 'catTree': {
      shadow(g, X + 2, Y + H - 6, W - 4, 6);
      R(g, X + 4, Y + H - 12, W - 8, 12, PAL.ink);
      R(g, X + 6, Y + H - 10, W - 12, 8, '#b08a5c');
      R(g, X + W / 2 - 6, Y + 12, 12, H - 24, '#a87f4c');
      R(g, X + W / 2 - 6, Y + 12, 3, H - 24, '#c9a170');
      // 平台
      R(g, X + 2, Y + 2, W - 4, 12, PAL.ink);
      R(g, X + 4, Y + 4, W - 8, 8, '#c9a171');
      R(g, X + 4, Y + 4, W - 8, 3, '#ddb888');
      // 顶上的草
      R(g, X + W / 2 - 6, Y - 6, 12, 10, PAL.leaf2);
      R(g, X + W / 2 - 4, Y - 10, 8, 6, PAL.leaf4);
      break;
    }

    case 'bowls': {
      R(g, X, Y + H - 8, W, 8, '#9aa3ab');
      R(g, X + 2, Y + H - 6, W / 2 - 4, 5, '#7fa6b0');
      R(g, X + W / 2 + 2, Y + H - 6, W / 2 - 4, 5, '#c9a171');
      break;
    }

    case 'yarn': {
      const cx = X + W / 2, cy = Y + H / 2;
      g.fillStyle = PAL.ink;
      g.beginPath(); g.arc(cx, cy, W / 2 - 1, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d98a92';
      g.beginPath(); g.arc(cx, cy, W / 2 - 3, 0, Math.PI * 2); g.fill();
      R(g, cx - 6, cy - 4, 4, 1, '#f0b3b8');
      R(g, cx - 2, cy + 1, 8, 1, '#f0b3b8');
      R(g, cx - 3, cy - 6, 1, 6, '#c4737b');
      R(g, cx + 3, cy - 8, 14, 2, '#d98a92');
      break;
    }

    case 'scratch': {
      R(g, X, Y + 2, W, H - 4, '#8f7a5c');
      R(g, X + 1, Y + 3, W - 2, H - 6, '#cdb794');
      for (let i = 0; i < 5; i++) R(g, X + 2, Y + 5 + i * 5, W - 4, 2, '#a8906d');
      break;
    }

    case 'ladder': {
      R(g, X + 2, Y, 4, H, '#8f6b3f');
      R(g, X + W - 6, Y, 4, H, '#8f6b3f');
      for (let i = 0; i < 5; i++) R(g, X + 2, Y + 6 + i * (H - 14) / 5, W - 4, 4, '#b08a5c');
      break;
    }

    case 'bucket': {
      shadow(g, X, Y + H - 4, W, 5);
      R(g, X + 2, Y + 6, W - 4, H - 8, PAL.ink);
      R(g, X + 4, Y + 8, W - 8, H - 12, '#8fa6b2');
      R(g, X + 4, Y + 8, W - 8, 3, '#b6cbd6');
      R(g, X + W / 2 - 1, Y, 2, 10, '#6b7f8a');
      R(g, X + 4, Y + H - 9, W - 8, 3, '#6b7f8a');
      break;
    }

    case 'pc': {
      shadow(g, X, Y + H - 4, W);
      R(g, X + 2, Y + 2, W - 6, H - 6, PAL.ink);
      R(g, X + 4, Y + 4, W - 10, H - 10, '#cdc6b4');
      R(g, X + 6, Y + 6, W - 14, 8, '#a8a08e');
      R(g, X + 6, Y + 16, W - 14, 3, '#8f8877');
      R(g, X + W - 14, Y + 8, 4, 4, '#7fe0a0');
      break;
    }

    case 'rugRect': {
      R(g, X, Y, W, H, shade(p.c2 || '#8d6f52', 0.8));
      R(g, X + 2, Y + 2, W - 4, H - 4, p.c || '#8d6f52');
      // 内框
      R(g, X + 9, Y + 9, W - 18, 2, shade(p.c || '#8d6f52', 1.2));
      R(g, X + 9, Y + H - 11, W - 18, 2, shade(p.c || '#8d6f52', 0.86));
      R(g, X + 9, Y + 9, 2, H - 18, shade(p.c || '#8d6f52', 1.2));
      R(g, X + W - 11, Y + 9, 2, H - 18, shade(p.c || '#8d6f52', 0.86));
      // 编织纹
      for (let i = 0; i < Math.floor(H / 14); i++){
        R(g, X + 14, Y + 16 + i * 14, W - 28, 1, 'rgba(255,255,255,0.07)');
      }
      // 边角流苏
      for (let i = 0; i < Math.floor(W / 10); i++){
        R(g, X + 4 + i * 10, Y - 2, 2, 4, shade(p.c2 || '#8d6f52', 1.15));
        R(g, X + 4 + i * 10, Y + H - 2, 2, 4, shade(p.c2 || '#8d6f52', 0.9));
      }
      R(g, X + 2, Y + 2, W - 4, 3, 'rgba(255,255,255,0.10)');
      break;
    }

    case 'runner': {
      R(g, X, Y, W, H, p.c2 || '#8e4634');
      R(g, X + 3, Y + 3, W - 6, H - 6, p.c || '#a4563f');
      for (let i = 0; i < 8; i++) R(g, X + 3, Y + 6 + i * (H - 12) / 8, W - 6, 3, 'rgba(255,220,180,0.18)');
      break;
    }

    case 'mat': {
      R(g, X, Y, W, H, '#4c5a55');
      R(g, X + 2, Y + 2, W - 4, H - 4, '#6f7f78');
      for (let i = 0; i < 7; i++) R(g, X + 4, Y + 4 + i * (H - 8) / 7, W - 8, 2, '#5f6f68');
      break;
    }

    case 'window': {
      R(g, X - 2, Y - 1, W + 4, H + 3, '#4a3524');
      const grd = g.createLinearGradient(0, Y, 0, Y + H);
      grd.addColorStop(0, '#ffd79a');
      grd.addColorStop(0.55, '#f6ad6a');
      grd.addColorStop(1, '#d0764a');
      g.fillStyle = grd;
      g.fillRect(X + 1, Y + 1, W - 2, H - 2);
      R(g, X + 6, Y + H * 0.55, W * 0.34, 3, 'rgba(255,235,200,0.5)');
      R(g, X + W / 2 - 1, Y, 2, H, '#4a3524');
      R(g, X, Y + H / 2 - 1, W, 2, '#4a3524');
      break;
    }

    case 'whiteboard': {
      R(g, X - 1, Y, W + 2, H + 2, '#6a737c');
      R(g, X + 1, Y + 1, W - 2, H - 2, '#f7f7f2');
      R(g, X + 6, Y + 3, W * 0.3, 2, '#8fa8c0');
      R(g, X + 6, Y + 7, W * 0.5, 2, '#c8b594');
      R(g, X + W * 0.6, Y + 5, W * 0.22, 7, '#c9d8e4');
      R(g, X + 4, Y + H - 2, W - 8, 2, '#cfd6dc');
      break;
    }

    case 'fishTank': {
      shadow(g, X, Y + H - 4, W);
      R(g, X, Y + 4, W, H - 4, '#4a3524');
      R(g, X + 2, Y + 6, W - 4, H - 8, '#6f9fb8');
      R(g, X + 2, Y + 6, W - 4, H * 0.3, '#8fc4d6');
      R(g, X + 4, Y + 14, W - 8, H - 20, 'rgba(120,180,200,0.5)');
      R(g, X + 8, Y + 18, 5, 3, '#e08a72');
      R(g, X + W - 16, Y + 24, 4, 3, '#e0c26a');
      R(g, X + 2, Y + 6, W - 4, 2, 'rgba(255,255,255,0.5)');
      break;
    }

    case 'coatRack': {
      R(g, X + W / 2 - 2, Y + 8, 4, H - 8, '#8f6b3f');
      R(g, X + 2, Y + H - 8, W - 4, 6, '#6b4f2e');
      R(g, X + 3, Y + 10, 9, 18, '#5f6f8a');
      R(g, X + W - 13, Y + 12, 9, 15, '#7a5f4a');
      R(g, X + W / 2 - 6, Y + 2, 12, 8, '#a87f4c');
      break;
    }

    case 'beanbag': {
      const cx = X + W / 2, cy = Y + H / 2 + 3;
      g.fillStyle = PAL.ink;
      g.beginPath(); g.ellipse(cx, cy, W / 2 - 1, H / 2 - 1, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#6b7f9b';
      g.beginPath(); g.ellipse(cx, cy - 1, W / 2 - 4, H / 2 - 4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8296b0';
      g.beginPath(); g.ellipse(cx - 3, cy - 4, W / 2 - 9, H / 2 - 9, 0, 0, Math.PI * 2); g.fill();
      break;
    }
  }
}
