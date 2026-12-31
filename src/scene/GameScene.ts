import Phaser from 'phaser';
import { paintMap } from '../art/map';
import { bakeCatTextures, CAT_ORIGIN, PLAYER_ORIGIN } from '../art/cat';
import { Session } from '../game/session';
import { T, COLS, ROWS, PROPS, DELIVERY, WALLS } from '../config/map';
import { CARRY } from '../config/tuning';
import { bootCfg } from '../game/boot';

export class GameScene extends Phaser.Scene {
  session!: Session;
  private catSprites = new Map<string, Phaser.GameObjects.Image>();
  private clueSprites = new Map<string, Phaser.GameObjects.Image>();
  private playerSprite!: Phaser.GameObjects.Image;
  private gfx!: Phaser.GameObjects.Graphics;
  private tick = 0;

  constructor(){ super('game'); }

  create(){
    bakeCatTextures(this);

    const cv = document.createElement('canvas');
    paintMap(cv);
    if (this.textures.exists('office')) this.textures.remove('office');
    this.textures.addCanvas('office', cv);
    this.add.image(0, 0, 'office').setOrigin(0, 0).setDepth(0);

    this.gfx = this.add.graphics().setDepth(20);
    this.setup(bootCfg.seed, bootCfg.assist);
  }

  setup(seed: number, assist: boolean){
    // 清掉上一局的精灵
    this.catSprites.forEach(s => s.destroy());
    this.clueSprites.forEach(s => s.destroy());
    this.catSprites.clear();
    this.clueSprites.clear();
    if (this.playerSprite) this.playerSprite.destroy();

    this.session = new Session(seed, assist);

    for (const id of ['ragdoll', 'golden', 'bluewhite', 'bluegold']){
      for (const kind of ['tail', 'ears', 'zzz']){
        const img = this.add.image(0, 0, `clue_${id}_${kind}`)
          .setOrigin(0.5, 0.833).setDepth(5).setVisible(false);
        this.clueSprites.set(`${id}_${kind}`, img);
      }
    }
    for (const c of this.session.cats){
      const img = this.add.image(0, 0, `cat_${c.cfg.id}_idle`)
        .setOrigin(CAT_ORIGIN.x, CAT_ORIGIN.y).setDepth(10).setVisible(false);
      this.catSprites.set(c.cfg.id, img);
    }
    this.playerSprite = this.add.image(0, 0, 'player_0_none')
      .setOrigin(PLAYER_ORIGIN.x, PLAYER_ORIGIN.y).setDepth(12);

    this.session.onShake = (n) => this.cameras.main.shake(140, 0.0016 * n);
    this.tick = 0;
  }

  restartSession(seed: number, assist: boolean){ this.setup(seed, assist); }

  update(_t: number, delta: number){
    const dt = delta / 1000;
    this.tick += dt;
    if (!this.session) return;
    this.session.update(dt);
    this.syncVisuals();
  }

  private syncVisuals(){
    const s = this.session;

    for (const c of s.cats){
      const img = this.catSprites.get(c.cfg.id)!;
      const visible = !c.delivered ? (c.state !== 'hidden' && c.state !== 'held') : true;
      img.setVisible(visible);
      if (!visible) continue;
      let tex = `cat_${c.cfg.id}_idle`;
      if (c.delivered) tex = `cat_${c.cfg.id}_sleep`;
      else if (c.state === 'alert') tex = `cat_${c.cfg.id}_alert`;
      else if (c.state === 'observe' && c.relax > 0.45) tex = `cat_${c.cfg.id}_relax`;
      else if (c.state === 'held') tex = `cat_${c.cfg.id}_held`;
      else if (c.state === 'struggle') tex = `cat_${c.cfg.id}_struggle`;
      else if (c.state === 'flee') tex = `cat_${c.cfg.id}_alert`;
      if (img.texture.key !== tex) img.setTexture(tex);

      let x = c.pos.x * T, y = c.pos.y * T + 10;
      let scale = 1;
      if (c.state === 'alert' && !c.delivered) x += Math.sin(c.timer * 32) * 1.2;
      if (c.state === 'struggle'){
        x += Math.sin(c.timer * 55) * 2.2;
        y += Math.cos(c.timer * 47) * 1.6;
      }
      if (c.state === 'observe') scale = 1 + Math.sin(this.tick * 5 + c.wiggle) * 0.02;
      img.setPosition(x, y);
      img.setScale(scale);
      img.setDepth(c.state === 'held' ? 13 : 10);
      img.setAlpha(c.delivered ? 1 : 1);
    }

    this.clueSprites.forEach(v => v.setVisible(false));
    for (const c of s.cats){
      if (c.delivered || c.state !== 'hidden') continue;
      const img = this.clueSprites.get(`${c.cfg.id}_${c.spot.clue}`);
      if (!img) continue;
      const bob = Math.sin(this.tick * 2.2 + c.wiggle) * 1.6;
      img.setVisible(true);
      img.setPosition(c.spot.tile[0] * T + T / 2, c.spot.tile[1] * T + T * 0.72 + bob);
      img.setAlpha(0.55 + Math.sin(this.tick * 2.6 + c.wiggle) * 0.25);
    }

    const p = s.player;
    const frame = p.moving ? (Math.floor(p.animTime * 7) % 2) : 0;
    const heldCat = s.cats.find(c => c.state === 'held');
    const key = `player_${frame}_${heldCat ? heldCat.cfg.id : 'none'}`;
    if (this.playerSprite.texture.key !== key) this.playerSprite.setTexture(key);
    this.playerSprite.setPosition(p.x * T, p.y * T + 6);
    this.playerSprite.setFlipX(p.facing < 0);

    this.drawFx();
  }

  private drawFx(){
    const s = this.session;
    const g = this.gfx;
    g.clear();

    if (!s.carry.active && s.player.path.length > 0){
      g.fillStyle(0xffe9c4, 0.30);
      s.player.path.forEach((n, i) => {
        if (i % 2) return;
        g.fillCircle(n.x * T + T / 2, n.y * T + T / 2, 2);
      });
    }

    if (s.marker){
      const a = Math.min(1, s.marker.life * 1.6);
      const col = s.marker.bad ? 0xec8a72 : 0xffe4b0;
      g.lineStyle(2, col, a * 0.9);
      g.strokeEllipse(s.marker.x * T, s.marker.y * T, 26, 13);
      if (s.marker.bad){
        g.lineBetween(s.marker.x * T - 6, s.marker.y * T - 9, s.marker.x * T + 6, s.marker.y * T + 3);
        g.lineBetween(s.marker.x * T + 6, s.marker.y * T - 9, s.marker.x * T - 6, s.marker.y * T + 3);
      }
    }

    const p = s.player;
    const tier = s.detector.tier;
    if (tier > 0){
      for (let i = 0; i < 2; i++){
        const rr = 22 + i * 16 + Math.sin(this.tick * 3 + i) * 2;
        g.lineStyle(2, 0xffd6a2, (0.28 - i * 0.11) * (tier / 4));
        g.strokeEllipse(p.x * T, p.y * T + 8, rr * 2, rr * 1.2);
      }
    }

    for (const f of s.footprints){
      const a = Math.min(1, f.life / 3) * 0.55;
      g.fillStyle(0xf0c48a, a);
      g.fillEllipse(f.x * T, f.y * T, 7, 6);
      g.fillCircle(f.x * T - 4, f.y * T - 5, 2);
      g.fillCircle(f.x * T, f.y * T - 6, 2);
      g.fillCircle(f.x * T + 4, f.y * T - 5, 2);
    }

    const inside = p.x >= DELIVERY.x && p.x <= DELIVERY.x + DELIVERY.w &&
                   p.y >= DELIVERY.y && p.y <= DELIVERY.y + DELIVERY.h;
    if (s.carry.active){
      const pulse = 0.35 + Math.sin(this.tick * 4) * 0.15;
      g.fillStyle(0xffd9a0, inside ? 0.20 : 0.05);
      g.fillRect(DELIVERY.x * T, DELIVERY.y * T, DELIVERY.w * T, DELIVERY.h * T);
      g.lineStyle(2, 0xffd9a0, inside ? 0.9 : 0.3);
      g.strokeRect(DELIVERY.x * T, DELIVERY.y * T, DELIVERY.w * T, DELIVERY.h * T);
      g.lineStyle(3, 0xffe9c4, inside ? pulse : pulse * 0.35);
      g.strokeRect(DELIVERY.x * T - 3, DELIVERY.y * T - 3, DELIVERY.w * T + 6, DELIVERY.h * T + 6);
    }

    if (s.carry.active && s.carry.struggling){
      const cx = s.carry.sootheX * T, cy = s.carry.sootheY * T;
      const r = CARRY.sootheRadius * T;
      const k = Math.min(1, s.carry.sootheHold / CARRY.sootheHold);
      g.fillStyle(0xffffff, 0.10 + k * 0.22);
      g.fillCircle(cx, cy, r);
      g.lineStyle(3, s.carry.sootheLocked ? 0x9fe8d4 : 0xffe0b0, 0.95);
      g.strokeCircle(cx, cy, r);
      g.lineStyle(3, 0xffffff, 0.85);
      g.beginPath();
      g.arc(cx, cy, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
      g.strokePath();
      g.fillStyle(0xffffff, 0.5);
      g.fillCircle(cx, cy + 2, 4);
      g.fillCircle(cx - 5, cy - 4, 2);
      g.fillCircle(cx, cy - 5, 2);
      g.fillCircle(cx + 5, cy - 4, 2);
    }

    // 安抚进度环：一眼能看懂在涨
    const pc = s.pendingCat;
    if (pc && !s.carry.active && (pc.state === 'observe' || pc.state === 'alert')){
      const cx = pc.pos.x * T, cy = pc.pos.y * T + 8;
      const rg = 30;
      const p = pc.state === 'alert' ? 0 : pc.relax;
      g.lineStyle(7, 0x1a1208, 0.55);
      g.strokeCircle(cx, cy, rg);
      g.lineStyle(7, 0x3a2a1c, 0.9);
      g.strokeCircle(cx, cy, rg);
      if (p > 0.005){
        g.lineStyle(6, p > 0.92 ? 0x9fe8d4 : 0xffd08a, 1);
        g.beginPath();
        g.arc(cx, cy, rg, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
        g.strokePath();
      }
      // 外圈呼吸
      const pulse = 0.22 + Math.sin(this.tick * 4) * 0.12;
      g.lineStyle(2, 0xffe9c4, pulse);
      g.strokeCircle(cx, cy, rg + 8);
      g.lineStyle(1, 0xffe9c4, pulse * 0.6);
      g.strokeCircle(cx, cy, rg + 14);
      // 起点指示
      g.fillStyle(0xffe9c4, 0.85);
      g.fillCircle(cx, cy - rg, 3);
      // 警觉阶段：头顶"!"
      if (pc.state === 'alert'){
        g.fillStyle(0x1a1208, 0.6);
        g.fillCircle(cx, cy - rg - 16, 11);
        g.fillStyle(0xffd08a, 1);
        g.fillRect(cx - 2, cy - rg - 23, 5, 9);
        g.fillRect(cx - 2, cy - rg - 11, 5, 4);
      }
    }

    // 抱住瞬间的爆环
    if (s.grabBurst){
      const k = 1 - s.grabBurst.life / 0.8;
      const cx = s.grabBurst.x * T, cy = s.grabBurst.y * T + 8;
      g.lineStyle(4 * (1 - k) + 1, 0xfff0cf, (1 - k) * 0.9);
      g.strokeCircle(cx, cy, 24 + k * 58);
      g.lineStyle(2, 0x9fe8d4, (1 - k) * 0.7);
      g.strokeCircle(cx, cy, 18 + k * 40);
    }

    const ht = s.hoverTile;
    if (ht.x >= 0 && ht.y >= 0 && ht.x < COLS && ht.y < ROWS){
      const pi = s.propAt[ht.y * COLS + ht.x];
      if (pi >= 0){
        const pr = PROPS[pi];
        g.lineStyle(2, 0xffe1ad, 0.5);
        g.strokeRect(pr.x * T - 1, pr.y * T - 1, pr.w * T + 2, pr.h * T + 2);
      } else if (!WALLS.has(ht.x + ',' + ht.y)){
        g.lineStyle(1, 0xffe1ad, 0.18);
        g.strokeRect(ht.x * T + 1, ht.y * T + 1, T - 2, T - 2);
      }
    }

    if (s.hintLevel > 0 && s.hintSpot){
      const spot = s.hintSpot;
      const pulse = 0.10 + Math.sin(this.tick * 2) * 0.04;
      if (s.hintLevel >= 1){
        const rm = roomRect(s.hintRoom);
        if (s.hintLevel === 1){
          g.fillStyle(0xffcf94, pulse);
          g.fillRect(rm.x, rm.y, rm.w, rm.h);
        } else {
          const cx = spot.tile[0] * T, cy = spot.tile[1] * T;
          g.fillStyle(0xffcf94, pulse + 0.04);
          g.fillRect(cx - rm.w / 2, cy - rm.h / 2, rm.w, rm.h);
        }
      }
      if (s.hintLevel >= 3){
        const cx = spot.tile[0] * T + T / 2, cy = spot.tile[1] * T - 16;
        g.fillStyle(0x1a1208, 0.55);
        g.fillCircle(cx, cy + 1, 12);
        g.fillStyle(0xffe0a8, 0.96);
        g.fillCircle(cx, cy, 11);
        g.fillStyle(0x4a3520, 1);
        g.fillRect(cx - 2, cy - 6, 5, 4);
        g.fillRect(cx + 1, cy - 3, 4, 3);
        g.fillRect(cx - 1, cy - 1, 4, 3);
        g.fillRect(cx - 1, cy + 4, 4, 3);
      }
    }
  }
}

const ROOM_RECTS: Record<string, number[]> = {
  open: [1, 1, 15, 7], meet1: [17, 1, 8, 7], boss: [26, 1, 6, 7], pantry: [33, 1, 6, 7],
  hall: [1, 9, 38, 2], meet2: [1, 12, 8, 9], store: [10, 12, 8, 9], entry: [19, 12, 2, 9],
  junk: [22, 12, 6, 9], cath: [29, 12, 10, 9]
};
function roomRect(id: string){
  const r = ROOM_RECTS[id] || ROOM_RECTS.hall;
  return { x: r[0] * T, y: r[1] * T, w: r[2] * T, h: r[3] * T };
}
