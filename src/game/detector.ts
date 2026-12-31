import { bfs, idx, type Grid, type Tile } from '../core/grid';
import { DETECT } from '../config/tuning';
import type { AudioEngine } from '../core/audio';

/** 探测器：走格数 → 5 档信号 */
export class Detector {
  tier = 0;
  dist = 999;
  private field: Int16Array | null = null;
  private fieldKey = '';
  private beepTimer = 0;
  private pendingTier = 0;
  private pendingTime = 0;
  /** 逃跑后强信号剩余时间 */
  boost = 0;

  reset(){
    this.field = null; this.fieldKey = '';
    this.tier = 0; this.dist = 999; this.boost = 0; this.beepTimer = 0;
  }

  tierOf(dist: number){
    const b = DETECT.bounds;
    if (dist < 0) return 0;
    if (dist <= b[0]) return 4;
    if (dist <= b[1]) return 3;
    if (dist <= b[2]) return 2;
    if (dist <= b[3]) return 1;
    return 0;
  }

  update(dt: number, player: Tile, catAt: Tile | null, grid: Grid, audio: AudioEngine){
    if (this.boost > 0) this.boost = Math.max(0, this.boost - dt);

    const key = player.x + ',' + player.y;
    if (key !== this.fieldKey){
      this.fieldKey = key;
      this.field = bfs(player, grid);
    }
    let dist = 999;
    if (catAt && this.field){
      const v = this.field[idx(Math.round(catAt.x), Math.round(catAt.y))];
      dist = v < 0 ? 999 : v;
    }
    this.dist = dist;

    let raw = this.tierOf(dist);
    if (this.boost > 0) raw = 4;

    // 档位迟滞，避免站在阈值上抖动
    if (raw === this.tier){ this.pendingTime = 0; }
    else {
      if (raw === this.pendingTier) this.pendingTime += dt;
      else { this.pendingTier = raw; this.pendingTime = 0; }
      if (this.pendingTime > 0.22){ this.tier = raw; this.pendingTime = 0; }
    }

    // 滴滴
    const interval = DETECT.beep[this.tier];
    if (interval > 0){
      this.beepTimer += dt;
      if (this.beepTimer >= interval){
        this.beepTimer = 0;
        audio.detect(this.tier);
      }
    } else {
      this.beepTimer = 0;
    }
  }
}
