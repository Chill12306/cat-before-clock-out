import { COLS, ROWS, WALLS, PROPS, DOORS, doorKey, DELIVERY, ROOMS } from '../config/map';

export interface Tile { x: number; y: number; }

export const idx = (x: number, y: number) => y * COLS + x;
export const inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

const DOOR_SET = new Set(DOORS.map(d => doorKey(d[0], d[1])));

/**
 * 可行走网格。
 * 墙不可走；门是洞，可走；实体家具不可走；外圈大门只是装饰（走不出去）。
 */
export class Grid {
  walk: Uint8Array;
  blockedProps: Set<number> = new Set();

  constructor(){
    this.walk = new Uint8Array(COLS * ROWS).fill(1);
    for (let y = 0; y < ROWS; y++){
      for (let x = 0; x < COLS; x++){
        if (WALLS.has(x + ',' + y)) this.walk[idx(x, y)] = 0;
      }
    }
    // 外圈入口是装饰，不允许走出去
    this.walk[idx(19, 21)] = 0;
    this.walk[idx(20, 21)] = 0;

    for (const p of PROPS){
      if (p.solid === false) continue;
      // 按覆盖面积判定：盖住超过 42% 才算挡住，避免大桌子把整排走廊封死
      const x0 = Math.floor(p.x), x1 = Math.ceil(p.x + p.w);
      const y0 = Math.floor(p.y), y1 = Math.ceil(p.y + p.h);
      for (let y = Math.max(0, y0); y < Math.min(ROWS, y1); y++){
        for (let x = Math.max(0, x0); x < Math.min(COLS, x1); x++){
          const ox = Math.min(x + 1, p.x + p.w) - Math.max(x, p.x);
          const oy = Math.min(y + 1, p.y + p.h) - Math.max(y, p.y);
          if (ox > 0 && oy > 0 && ox * oy > 0.42){
            this.walk[idx(x, y)] = 0;
            this.blockedProps.add(idx(x, y));
          }
        }
      }
    }
  }

  ok(x: number, y: number){ return inBounds(x, y) && this.walk[idx(x, y)] === 1; }
  okTile(t: Tile){ return this.ok(Math.round(t.x), Math.round(t.y)); }
}

/** BFS 距离场（4 向），用于探测器 */
export function bfs(start: Tile, grid: Grid): Int16Array {
  const dist = new Int16Array(COLS * ROWS).fill(-1);
  const sx = Math.round(start.x), sy = Math.round(start.y);
  if (!grid.ok(sx, sy)) return dist;
  const q: number[] = [idx(sx, sy)];
  dist[idx(sx, sy)] = 0;
  let head = 0;
  while (head < q.length){
    const cur = q[head++];
    const cx = cur % COLS, cy = (cur - cx) / COLS;
    const d = dist[cur];
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of nb){
      const nx = cx + dx, ny = cy + dy;
      if (!grid.ok(nx, ny)) continue;
      const ni = idx(nx, ny);
      if (dist[ni] !== -1) continue;
      dist[ni] = d + 1;
      q.push(ni);
    }
  }
  return dist;
}

/** 从 a 到 b 的走格距离（不可达返回 -1） */
export function pathDist(a: Tile, b: Tile, grid: Grid): number {
  const f = bfs(a, grid);
  const t = idx(Math.round(b.x), Math.round(b.y));
  return f[t];
}

/** 找最近的可行走格；给 room 时只在同一房间内找 */
export function nearestWalkable(t: Tile, grid: Grid, maxR = 3, room?: string): Tile {
  if (room){
    let best: Tile | null = null, bestD = 1e9;
    for (let dy = -maxR; dy <= maxR; dy++){
      for (let dx = -maxR; dx <= maxR; dx++){
        const nx = Math.round(t.x) + dx, ny = Math.round(t.y) + dy;
        if (!grid.ok(nx, ny)) continue;
        if (roomAt(nx, ny) !== room) continue;
        const d = dx * dx + dy * dy;
        if (d < bestD){ bestD = d; best = { x: nx, y: ny }; }
      }
    }
    if (best) return best;
  }
  const cx = Math.round(t.x), cy = Math.round(t.y);
  if (grid.ok(cx, cy)) return { x: cx, y: cy };
  for (let r = 1; r <= maxR; r++){
    let best: Tile | null = null, bestD = 1e9;
    for (let dy = -r; dy <= r; dy++){
      for (let dx = -r; dx <= r; dx++){
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = cx + dx, ny = cy + dy;
        if (!grid.ok(nx, ny)) continue;
        const d = dx * dx + dy * dy;
        if (d < bestD){ bestD = d; best = { x: nx, y: ny }; }
      }
    }
    if (best) return best;
  }
  return { x: cx, y: cy };
}

/** 4/8 向 A*，禁止切角 */
export function aStar(from: Tile, to: Tile, grid: Grid): Tile[] {
  const sx = Math.round(from.x), sy = Math.round(from.y);
  let tx = Math.round(to.x), ty = Math.round(to.y);
  if (!grid.ok(sx, sy)) return [];
  if (!grid.ok(tx, ty)){ const n = nearestWalkable({ x: tx, y: ty }, grid); tx = n.x; ty = n.y; }
  if (sx === tx && sy === ty) return [{ x: sx, y: sy }];

  const open: number[] = [];
  const gScore = new Float32Array(COLS * ROWS).fill(Infinity);
  const fScore = new Float32Array(COLS * ROWS).fill(Infinity);
  const came = new Int32Array(COLS * ROWS).fill(-1);
  const closed = new Uint8Array(COLS * ROWS);
  const h = (x: number, y: number) => {
    const dx = Math.abs(x - tx), dy = Math.abs(y - ty);
    return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy);
  };
  const startI = idx(sx, sy);
  gScore[startI] = 0; fScore[startI] = h(sx, sy);
  open.push(startI);

  while (open.length){
    // 取 f 最小
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (fScore[open[i]] < fScore[open[bi]]) bi = i;
    const cur = open.splice(bi, 1)[0];
    if (cur === idx(tx, ty)) break;
    closed[cur] = 1;
    const cx = cur % COLS, cy = (cur - cx) / COLS;
    for (let dy = -1; dy <= 1; dy++){
      for (let dx = -1; dx <= 1; dx++){
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy;
        if (!grid.ok(nx, ny)) continue;
        // 斜向不允许切角
        if (dx && dy && (!grid.ok(cx + dx, cy) || !grid.ok(cx, cy + dy))) continue;
        const ni = idx(nx, ny);
        if (closed[ni]) continue;
        const step = (dx && dy) ? Math.SQRT2 : 1;
        const g = gScore[cur] + step;
        if (g < gScore[ni]){
          gScore[ni] = g;
          fScore[ni] = g + h(nx, ny);
          came[ni] = cur;
          if (open.indexOf(ni) === -1) open.push(ni);
        }
      }
    }
  }

  if (came[idx(tx, ty)] === -1 && !(sx === tx && sy === ty)) return [];
  const out: Tile[] = [];
  let cur = idx(tx, ty);
  while (cur !== -1){
    const x = cur % COLS, y = (cur - x) / COLS;
    out.push({ x, y });
    if (cur === startI) break;
    cur = came[cur];
  }
  out.reverse();
  return out;
}

/** 视线检测（用于拉直路径） */
export function lineOfSight(a: Tile, b: Tile, grid: Grid): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 4);
  for (let i = 0; i <= steps; i++){
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    if (!grid.ok(Math.round(x), Math.round(y))) return false;
  }
  return true;
}

/** 路径拉直：能直达就跳点 */
export function smooth(path: Tile[], grid: Grid): Tile[] {
  if (path.length <= 2) return path;
  const out: Tile[] = [path[0]];
  let i = 0;
  while (i < path.length - 1){
    let j = path.length - 1;
    while (j > i + 1 && !lineOfSight(path[i], path[j], grid)) j--;
    out.push(path[j]);
    i = j;
  }
  return out;
}

/** 该格属于哪个房间 */
export function roomAt(x: number, y: number): string {
  for (const r of ROOMS){
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r.id;
  }
  return 'hall';
}

/** 交付区判定 */
export function inDelivery(x: number, y: number): boolean {
  return x >= DELIVERY.x && x <= DELIVERY.x + DELIVERY.w &&
         y >= DELIVERY.y && y <= DELIVERY.y + DELIVERY.h;
}
