import type { CatCfg } from '../config/cats';
import type { HideSpot } from '../config/map';

export type CatState =
  | 'hidden'    // 躲在藏身点，只露线索
  | 'alert'     // 警惕（不可互动）
  | 'observe'   // 观察，放松值累积
  | 'relaxed'   // 放松窗口
  | 'held'      // 被抱着
  | 'struggle'  // 挣扎
  | 'flee'      // 逃跑中
  | 'home';     // 已归位

/** 一只猫的运行时数据 + 计时器 */
export class CatEntity {
  state: CatState = 'hidden';
  relax = 0;              // 0..1
  timer = 0;              // 当前状态已持续时间
  cooldown = 0;           // 惩罚冷却
  pos: { x: number; y: number };
  spot: HideSpot;
  delivered = false;
  found = false;          // 是否已经被发现过
  bed = 0;
  moveTarget: { x: number; y: number } | null = null;
  moveSpeed = 0;
  wiggle = Math.random() * 6.28;

  constructor(public cfg: CatCfg, spot: HideSpot){
    this.spot = spot;
    this.pos = { x: spot.tile[0] + 0.5, y: spot.tile[1] + 0.5 };
    this.bed = cfg.bed;
  }

  setState(s: CatState){
    this.state = s;
    this.timer = 0;
    if (s === 'observe') this.relax = Math.min(this.relax, 0.15);
    if (s === 'relaxed') this.relax = 1;
    if (s === 'hidden') this.relax = 0;
  }

  update(dt: number){
    this.timer += dt;
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
    this.wiggle += dt;
    // 逃跑位移
    if (this.moveTarget){
      const dx = this.moveTarget.x - this.pos.x, dy = this.moveTarget.y - this.pos.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.06){
        this.pos.x = this.moveTarget.x; this.pos.y = this.moveTarget.y;
        this.moveTarget = null;
      } else {
        const step = Math.min(this.moveSpeed * dt, d);
        this.pos.x += (dx / d) * step;
        this.pos.y += (dy / d) * step;
      }
    }
  }
}
