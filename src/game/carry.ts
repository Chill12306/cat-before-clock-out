import { CARRY } from '../config/tuning';
import type { CatCfg } from '../config/cats';

export type CarryEvent =
  | { type: 'warn' }
  | { type: 'struggle' }
  | { type: 'soothe' }
  | { type: 'sootheFail' }
  | { type: 'escape' }
  | { type: 'drop' }
  | { type: 'grab' };

export interface CarryCtx {
  holding: boolean;
  px: number; py: number;     // 玩家位置（格）
  mx: number; my: number;     // 指针位置（格）
  canMove: boolean;           // 外部是否允许移动（暂停时为 false）
}

/** 抱猫：稳定度 / 挣扎 / 安抚 */
export class CarryController {
  active = false;
  stability = 100;
  warning = 0;              // 预警剩余秒数
  struggling = false;
  struggleTimer = 0;
  sootheX = 0; sootheY = 0;
  sootheHold = 0;
  sootheLocked = false;
  graceTimer = 0;
  nextStruggle = 0;
  cat: CatCfg | null = null;

  start(cat: CatCfg){
    this.active = true;
    this.cat = cat;
    this.stability = 100;
    this.warning = 0;
    this.struggling = false;
    this.struggleTimer = 0;
    this.sootheHold = 0;
    this.graceTimer = 0;
    this.sootheLocked = false;
    this.nextStruggle = cat.struggleEvery * 0.75;
  }

  stop(){
    this.active = false;
    this.cat = null;
    this.struggling = false;
    this.warning = 0;
    this.graceTimer = 0;
  }

  get locked(){ return this.struggling || this.warning > 0; }

  update(dt: number, ctx: CarryCtx): CarryEvent[] {
    const out: CarryEvent[] = [];
    if (!this.active || !this.cat) return out;

    const low = this.stability < CARRY.lowAt;
    const mul = this.cat.calmMul * (low ? CARRY.lowMul : 1);

    // 稳定度
    if (ctx.holding){
      this.graceTimer = 0;
      this.stability -= CARRY.baseDrain * mul * dt;
    } else {
      this.graceTimer += dt;
      this.stability -= CARRY.graceDrain * dt;
      if (this.graceTimer >= CARRY.grace){
        out.push({ type: 'drop' });
        this.stop();
        return out;
      }
    }
    if (this.stability <= 0){
      this.stability = 0;
      out.push({ type: 'escape' });
      this.stop();
      return out;
    }

    // 挣扎节奏
    if (!this.struggling && this.warning <= 0){
      this.nextStruggle -= dt;
      if (this.nextStruggle <= 0){
        this.warning = CARRY.warnTime;
        out.push({ type: 'warn' });
      }
    }

    if (this.warning > 0){
      this.warning -= dt;
      if (this.warning <= 0){
        this.warning = 0;
        this.struggling = true;
        this.struggleTimer = CARRY.struggleTime;
        this.sootheHold = 0;
        // 安抚圈出现在玩家侧前方
        const a = Math.random() * Math.PI * 2;
        this.sootheX = ctx.px + Math.cos(a) * 1.05;
        this.sootheY = ctx.py + Math.sin(a) * 0.95;
        out.push({ type: 'struggle' });
      }
    }

    if (this.struggling){
      this.struggleTimer -= dt;
      const d = Math.hypot(ctx.mx - this.sootheX, ctx.my - this.sootheY);
      this.sootheLocked = d < CARRY.sootheRadius;
      if (ctx.holding && this.sootheLocked){
        this.sootheHold += dt;
        if (this.sootheHold >= CARRY.sootheHold){
          this.struggling = false;
          this.struggleTimer = 0;
          this.sootheHold = 0;
          this.stability = Math.min(100, this.stability + CARRY.sootheGain);
          this.nextStruggle = this.cat.struggleEvery * (0.8 + Math.random() * 0.4);
          out.push({ type: 'soothe' });
        }
      } else {
        this.sootheHold = Math.max(0, this.sootheHold - dt * 1.6);
      }
      if (this.struggling && this.struggleTimer <= 0){
        this.struggling = false;
        this.sootheHold = 0;
        this.stability = Math.max(0, this.stability - CARRY.sootheLoss);
        this.nextStruggle = CARRY.failCooldown;
        out.push({ type: 'sootheFail' });
        if (this.stability <= 0){
          out.push({ type: 'escape' });
          this.stop();
        }
      }
    }

    return out;
  }
}
