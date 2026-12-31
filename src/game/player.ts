import { aStar, smooth, nearestWalkable, type Grid, type Tile } from '../core/grid';
import { PLAYER, CARRY } from '../config/tuning';

/** 玩家：沿 A* 路径移动，抱猫时降速 */
export class Player {
  x = 0; y = 0;              // 格坐标（小数，指向脚下中心）
  path: Tile[] = [];
  carrying = false;
  moving = false;
  animTime = 0;
  facing = 1;
  stepTimer = 0;

  constructor(private grid: Grid, start: Tile){
    this.x = start.x + 0.5;
    this.y = start.y + 0.5;
  }

  get tile(): Tile { return { x: Math.floor(this.x), y: Math.floor(this.y) }; }
  get speedNow(){ return PLAYER.speed * (this.carrying ? CARRY.speedMul : 1); }

  moveTo(t: Tile, allowNearest = true){
    let target = t;
    if (!this.grid.ok(t.x, t.y)){
      if (!allowNearest){ this.path = []; return false; }
      target = nearestWalkable(t, this.grid, 2);
    }
    const raw = aStar(this.tile, target, this.grid);
    if (!raw.length){ this.path = []; return false; }
    const sm = smooth(raw, this.grid);
    this.path = sm.slice(1);
    return true;
  }

  clear(){ this.path = []; this.moving = false; }

  update(dt: number){
    if (!this.path.length){ this.moving = false; return; }
    let remain = this.speedNow * dt;
    while (remain > 0 && this.path.length){
      const n = this.path[0];
      const tx = n.x + 0.5, ty = n.y + 0.5;
      const dx = tx - this.x, dy = ty - this.y;
      const d = Math.hypot(dx, dy);
      if (d <= remain){
        this.x = tx; this.y = ty; remain -= d; this.path.shift();
      } else {
        this.x += (dx / d) * remain;
        this.y += (dy / d) * remain;
        if (Math.abs(dx) > 0.01) this.facing = dx > 0 ? 1 : -1;
        remain = 0;
      }
    }
    this.moving = this.path.length > 0;
    this.animTime += dt;
    if (this.moving){
      this.stepTimer -= dt;
    }
  }

  distTo(x: number, y: number){ return Math.hypot(this.x - x, this.y - y); }
}
