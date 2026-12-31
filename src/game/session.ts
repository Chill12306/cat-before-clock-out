import { Grid, nearestWalkable, roomAt, inDelivery, pathDist, type Tile } from '../core/grid';
import { Player } from './player';
import { CatEntity } from './cat';
import { Detector } from './detector';
import { CarryController, type CarryEvent } from './carry';
import { CATS, type CatCfg } from '../config/cats';
import { HIDE_SPOTS, PROPS, DELIVERY, SPAWN, ROOMS, COLS, ROWS, type HideSpot } from '../config/map';
import { TIME_START, SEC_PER_GAME_MIN, CAPTURE, HINT, PLAYER, DETECT } from '../config/tuning';
import { Rng } from '../core/rng';
import { audio } from '../core/audio';

export interface Toast { text: string; kind?: 'ok' | 'warn' | 'bad'; id: number; }

export type Phase = 'play' | 'pause' | 'settle';

export class Session {
  grid = new Grid();
  rng: Rng;
  player: Player;
  cats: CatEntity[] = [];
  detector = new Detector();
  carry = new CarryController();

  clock = TIME_START;
  elapsed = 0;
  phase: Phase = 'play';

  delivered = 0;
  escapes = 0;
  inspected = new Set<string>();

  targetIdx = 0;
  holding = false;
  toggleHold = false;
  pointer: Tile & { fx: number; fy: number } = { x: 0, y: 0, fx: 0, fy: 0 };
  hoverTile: Tile = { x: 0, y: 0 };

  pendingCat: CatEntity | null = null;
  everGrabbed = false;
  grabBurst: { x: number; y: number; life: number } | null = null;
  private lastFollow: string = '';

  marker: { x: number; y: number; bad: boolean; life: number } | null = null;
  footprints: { x: number; y: number; life: number }[] = [];
  toast: Toast | null = null;
  private toastId = 0;

  hintLevel = 0;
  private hintTimer = 0;
  private lastTier = 0;
  hintSpot: HideSpot | null = null;
  hintRoom = '';

  assistHold = false;
  onToast?: (t: Toast) => void;
  onSettle?: () => void;
  onShake?: (intensity: number) => void;

  stands = new Map<string, Tile>();
  propAt: Int16Array;

  constructor(seed: number, assistHold: boolean){
    this.rng = new Rng(seed);
    this.assistHold = assistHold;
    this.player = new Player(this.grid, { x: Math.round(SPAWN[0]), y: Math.round(SPAWN[1]) });
    this.player.x = SPAWN[0];
    this.player.y = SPAWN[1];

    // 每个藏身点找一个站位
    for (const s of HIDE_SPOTS){
      this.stands.set(s.id, nearestWalkable({ x: s.tile[0], y: s.tile[1] }, this.grid, 4, s.room));
    }
    // 格子 → 家具索引
    this.propAt = new Int16Array(COLS * ROWS).fill(-1);
    PROPS.forEach((p, i) => {
      if (p.solid === false) return;
      const x0 = Math.floor(p.x + 0.001), x1 = Math.ceil(p.x + p.w - 0.001) - 1;
      const y0 = Math.floor(p.y + 0.001), y1 = Math.ceil(p.y + p.h - 0.001) - 1;
      for (let y = Math.max(0, y0); y <= Math.min(ROWS - 1, y1); y++)
        for (let x = Math.max(0, x0); x <= Math.min(COLS - 1, x1); x++)
          this.propAt[y * COLS + x] = i;
    });

    this.placeCats();
  }

  /* ---------------- 生成 ---------------- */
  private placeCats(){
    const used = new Set<string>();
    for (const cfg of CATS){
      let room = this.rng.weighted(cfg.roomWeights);
      let pool = HIDE_SPOTS.filter(s => s.room === room && !used.has(s.id));
      if (!pool.length){
        const rooms = Object.keys(cfg.roomWeights).filter(r => r !== room);
        for (const r of rooms){
          pool = HIDE_SPOTS.filter(s => s.room === r && !used.has(s.id));
          if (pool.length){ room = r; break; }
        }
      }
      if (!pool.length) pool = HIDE_SPOTS.filter(s => !used.has(s.id));
      const spot = pool[this.rng.int(pool.length)];
      used.add(spot.id);
      this.cats.push(new CatEntity(cfg, spot));
    }
    this.targetIdx = 0;
  }

  get target(): CatEntity { return this.cats[this.targetIdx]; }
  get holdActive(){ return this.assistHold ? this.toggleHold : this.holding; }

  /* ---------------- 输入 ---------------- */
  pointerTile(t: Tile & { fx: number; fy: number }){
    this.pointer = t;
    this.hoverTile = { x: t.x, y: t.y };
  }

  onDown(t: Tile){
    if (this.phase !== 'play') return;
    this.marker = null;

    if (this.carry.active){
      if (this.assistHold) this.toggleHold = !this.toggleHold;
      else this.holding = true;
      return;
    }

    this.holding = true;

    // 1) 点到猫
    const cat = this.catAt(t.x + 0.5, t.y + 0.5);
    if (cat){
      this.approachCat(cat);
      return;
    }

    // 2) 点到藏身点附近 / 家具
    const spot = this.spotAt(t.x + 0.5, t.y + 0.5);
    if (spot){
      const stand = this.stands.get(spot.id) || nearestWalkable(t, this.grid);
      this.player.moveTo(stand);
      this.pendingInspect = spot;
      this.marker = { x: stand.x + 0.5, y: stand.y + 0.5, bad: false, life: 0.9 };
      audio.click();
      return;
    }

    // 3) 点到家具：走到旁边看看
    const pi = this.propAt[t.y * COLS + t.x];
    if (pi >= 0){
      const p = PROPS[pi];
      const stand = nearestWalkable({ x: Math.floor(p.x + p.w / 2), y: Math.floor(p.y + p.h) }, this.grid, 3);
      this.player.moveTo(stand);
      this.pendingInspect = null;
      this.inspectFlavor = true;
      this.marker = { x: stand.x + 0.5, y: stand.y + 0.5, bad: false, life: 0.9 };
      audio.click();
      return;
    }

    // 4) 地面
    if (this.grid.ok(t.x, t.y)){
      this.player.moveTo(t);
      this.marker = { x: t.x + 0.5, y: t.y + 0.5, bad: false, life: 0.9 };
      audio.click();
    } else {
      this.marker = { x: t.x + 0.5, y: t.y + 0.5, bad: true, life: 0.8 };
      this.say('那边过不去，绕一下。', 'warn');
      audio.nope();
    }
  }

  onMove(t: Tile){ this.pointer.x = t.x; this.pointer.y = t.y; this.pointer.fx = t.x + 0.5; this.pointer.fy = t.y + 0.5; }

  setPointer(fx: number, fy: number){
    this.pointer.fx = fx; this.pointer.fy = fy;
    this.pointer.x = Math.floor(fx); this.pointer.y = Math.floor(fy);
    this.hoverTile = { x: this.pointer.x, y: this.pointer.y };
  }

  onUp(){
    if (this.phase !== 'play') { this.holding = false; return; }
    // 交付
    if (this.carry.active && inDelivery(this.player.x, this.player.y)){
      this.deliver();
      this.holding = false;
      return;
    }
    this.holding = false;
  }

  private pendingInspect: HideSpot | null = null;
  private inspectFlavor = false;

  private approachCat(cat: CatEntity){
    const stand = this.stands.get(cat.spot.id) || nearestWalkable({ x: cat.pos.x, y: cat.pos.y }, this.grid);
    this.player.moveTo(stand);
    this.pendingCat = cat;
    if (!cat.found && cat.state === 'hidden'){
      // 走到附近才算发现
    }
    this.marker = { x: cat.pos.x, y: cat.pos.y, bad: false, life: 1.0 };
  }

  private catAt(fx: number, fy: number): CatEntity | null {
    let best: CatEntity | null = null, bd = 0.85;
    for (const c of this.cats){
      if (c.delivered || c.state === 'hidden') continue;
      const d = Math.hypot(c.pos.x - fx, c.pos.y - fy);
      if (d < bd){ bd = d; best = c; }
    }
    return best;
  }

  private spotAt(fx: number, fy: number): HideSpot | null {
    let best: HideSpot | null = null, bd = 1.15;
    for (const s of HIDE_SPOTS){
      const d = Math.hypot(s.tile[0] + 0.5 - fx, s.tile[1] + 0.5 - fy);
      if (d < bd){ bd = d; best = s; }
    }
    if (!best) return null;
    // 已经归位的猫不再需要检查
    const owner = this.cats.find(c => c.spot.id === best!.id);
    if (owner?.delivered) return null;
    return best;
  }

  private say(text: string, kind: 'ok' | 'warn' | 'bad' = 'ok'){
    this.toast = { text, kind, id: ++this.toastId };
    this.onToast?.(this.toast);
  }

  /* ---------------- 每帧 ---------------- */
  update(dtRaw: number){
    if (this.phase !== 'play') return;
    const dt = Math.min(dtRaw, 0.05);

    this.elapsed += dt;
    this.clock = TIME_START + this.elapsed / SEC_PER_GAME_MIN;

    this.player.carrying = this.carry.active;
    this.player.update(dt);

    for (const c of this.cats) c.update(dt);

    this.handleCaptureHold(dt);

    // 抱猫时的跟随移动
    if (this.carry.active){
      const holdingNow = this.holdActive;
      if (holdingNow && !this.carry.struggling){
        const dist = Math.hypot(this.pointer.fx - this.player.x, this.pointer.fy - this.player.y);
        if (dist > 0.85){
          const key = this.pointer.x + ',' + this.pointer.y;
          if (key !== this.lastFollow){
            this.lastFollow = key;
            this.player.moveTo({ x: this.pointer.x, y: this.pointer.y });
          }
        } else {
          this.player.clear();
        }
      } else {
        this.player.clear();
      }
      const evs = this.carry.update(dt, {
        holding: holdingNow,
        px: this.player.x, py: this.player.y,
        mx: this.pointer.fx, my: this.pointer.fy,
        canMove: true
      });
      this.handleCarryEvents(evs);
      const held = this.cats.find(c => c.state === 'held');
      if (held){ held.pos.x = this.player.x; held.pos.y = this.player.y - 0.28; }
    }

    // 探索中的猫
    this.updateCats(dt);

    // 到点后检查
    if (this.pendingInspect && !this.player.moving){
      const s = this.pendingInspect;
      const stand = this.stands.get(s.id)!;
      if (Math.hypot(this.player.x - (stand.x + 0.5), this.player.y - (stand.y + 0.5)) < 1.6){
        this.doInspect(s);
        this.pendingInspect = null;
      }
    }
    if (this.inspectFlavor && !this.player.moving){
      this.inspectFlavor = false;
      this.say(['翻了翻，只有灰。', '抽屉里是去年的报销单。', '这里什么也没有，除了灰。', '空的。'][this.rng.int(4)]);
    }

    // 探测器
    const tgt = this.target;
    const catTile = tgt.delivered ? null : { x: Math.round(tgt.pos.x), y: Math.round(tgt.pos.y) };
    this.detector.update(dt, this.player.tile, catTile, this.grid, audio);

    // 兜底提示
    this.updateHints(dt, tgt);

    // 计时物件
    if (this.marker){ this.marker.life -= dt; if (this.marker.life <= 0) this.marker = null; }
    if (this.grabBurst){ this.grabBurst.life -= dt; if (this.grabBurst.life <= 0) this.grabBurst = null; }
    for (const f of this.footprints) f.life -= dt;
    this.footprints = this.footprints.filter(f => f.life > 0);

    if (this.delivered >= 4 && this.phase === 'play'){
      this.phase = 'settle';
      this.onSettle?.();
    }
  }

  private handleCarryEvents(evs: CarryEvent[]){
    for (const e of evs){
      if (e.type === 'warn'){ this.say('它开始不安了 —— 准备安抚。', 'warn'); }
      else if (e.type === 'struggle'){ audio.struggle(); this.onShake?.(4); }
      else if (e.type === 'soothe'){ audio.soothe(); this.say('哄好了，继续走。', 'ok'); }
      else if (e.type === 'sootheFail'){ audio.meow(); this.say('没按住……它更慌了。', 'bad'); this.onShake?.(6); }
      else if (e.type === 'drop'){
        this.dropCat(false);
      }
      else if (e.type === 'escape'){
        this.escapeCat();
      }
    }
  }

  private updateCats(dt: number){
    for (const c of this.cats){
      if (c.delivered) continue;
      const dPlayer = Math.hypot(this.player.x - c.pos.x, this.player.y - c.pos.y);

      if (c.state === 'hidden'){
        if (dPlayer < c.cfg.alertRadius){
          c.found = true;
          c.setState('alert');
          audio.found();
          this.say(`找到 ${c.cfg.name} 了 —— 等它坐下，按住左键。`, 'warn');
          if (!this.pendingCat) this.pendingCat = c;
        }
        continue;
      }

      if (c.state === 'alert'){
        c.relax = 0;
        // 靠近、或等了很久，都会自己坐下
        if (c.timer > CAPTURE.alertTime && dPlayer < PLAYER.interactRange + 2){
          c.setState('observe');
        } else if (c.timer > 5){
          c.setState('observe');
        }
        continue;
      }

      if (c.state === 'observe'){
        // 进度由 handleCaptureHold 推进
        if (c.relax > 0.02 && c.timer % 1.1 < dt) audio.purr();
        continue;
      }

      if (c.state === 'flee'){
        if (!c.moveTarget){
          c.setState('hidden');
        }
        continue;
      }
    }
  }

  /* ---------------- 抓捕：按住安抚，进度满了自动抱起 ----------------
   * 只有一个动作：按住左键。
   * 没有"按早了"惩罚，没有短暂窗口，松手只回退不清零。
   */
  handleCaptureHold(dt: number){
    const cat = this.pendingCat;
    if (this.carry.active || !cat || cat.delivered) return;
    if (cat.state === 'held' || cat.state === 'flee') return;

    if (cat.state === 'alert'){
      // 警觉只是表演，时间到了就坐下
      if (cat.timer > CAPTURE.alertTime) cat.setState('observe');
      return;
    }
    if (cat.state !== 'observe') return;

    const d = Math.hypot(this.player.x - cat.pos.x, this.player.y - cat.pos.y);
    const near = d <= PLAYER.interactRange + CAPTURE.nearRange;

    if (near && this.holdActive){
      cat.relax = Math.min(1, cat.relax + dt / CAPTURE.calmTime);
      if (cat.relax >= 1) this.grab(cat);
    } else {
      cat.relax = Math.max(0, cat.relax - CAPTURE.calmDecay * dt);
    }
  }

  private grab(cat: CatEntity){
    cat.setState('held');
    cat.relax = 1;
    this.carry.start(cat.cfg);
    this.pendingCat = null;
    this.toggleHold = true;
    this.player.clear();
    this.lastFollow = '';
    this.everGrabbed = true;
    this.grabBurst = { x: cat.pos.x, y: cat.pos.y, life: 0.8 };
    audio.grab();
    this.say(`抱到 ${cat.cfg.name} 了！按住左键，往猫屋走。`, 'ok');
  }

  /* ---------------- 交付 / 掉落 / 逃跑 ---------------- */
  private deliver(){
    const cat = this.cats.find(c => c.state === 'held');
    if (!cat) return;
    cat.setState('home');
    cat.delivered = true;
    const bedX = 30.0 + cat.cfg.bed * 1.95 + 0.83;
    cat.pos = { x: bedX, y: 14.05 };
    this.delivered++;
    this.carry.stop();
    this.player.carrying = false;
    this.player.clear();
    this.toggleHold = false;
    audio.chime();
    this.say(`${cat.cfg.name} 回家了。${this.delivered < 4 ? '' : '四只都齐了！'}`, 'ok');
    if (this.delivered < 4){
      // 自动切到下一只没回家的
      const next = this.cats.findIndex(c => !c.delivered);
      if (next >= 0) this.targetIdx = next;
    }
  }

  private dropCat(byEscape: boolean){
    const cat = this.cats.find(c => c.state === 'held');
    if (!cat) return;
    const t = nearestWalkable({ x: Math.floor(this.player.x), y: Math.floor(this.player.y) }, this.grid);
    cat.pos = { x: t.x + 0.5, y: t.y + 0.5 };
    cat.setState('observe');
    cat.relax = 0.3;
    cat.cooldown = 0.8;
    this.carry.stop();
    this.player.carrying = false;
    this.player.clear();
    this.toggleHold = false;
    this.pendingCat = cat;
    audio.meow();
    if (!byEscape) this.say('松手太久了，它被放下了 —— 再抱一次。', 'warn');
  }

  private escapeCat(){
    const cat = this.cats.find(c => c.state === 'held');
    if (!cat) return;
    this.escapes++;
    this.carry.stop();
    this.player.carrying = false;
    this.player.clear();
    this.toggleHold = false;
    audio.escape();
    this.onShake?.(10);

    // 只跑到当前房间或很近的藏身点，不会瞬移到地图另一端
    const cur = roomAt(cat.pos.x, cat.pos.y);
    let pool = HIDE_SPOTS.filter(s2 => s2.room === cur);
    if (!pool.length){
      pool = HIDE_SPOTS.filter(s2 => Math.hypot(s2.tile[0] - cat.pos.x, s2.tile[1] - cat.pos.y) < 10);
    }
    if (!pool.length) pool = HIDE_SPOTS;
    pool.sort((a, b) =>
      Math.hypot(a.tile[0] - cat.pos.x, a.tile[1] - cat.pos.y) -
      Math.hypot(b.tile[0] - cat.pos.x, b.tile[1] - cat.pos.y));
    const spot = pool[Math.min(pool.length - 1, this.rng.int(Math.min(2, pool.length)))];

    // 脚印
    for (let i = 0; i < 6; i++){
      const t = i / 5;
      this.footprints.push({
        x: cat.pos.x + (spot.tile[0] + 0.5 - cat.pos.x) * t,
        y: cat.pos.y + (spot.tile[1] + 0.5 - cat.pos.y) * t,
        life: 8
      });
    }
    cat.spot = spot;
    cat.moveTarget = { x: spot.tile[0] + 0.5, y: spot.tile[1] + 0.5 };
    cat.moveSpeed = 4.2;
    cat.setState('flee');
    cat.found = false;
    this.detector.boost = 10;
    this.pendingCat = null;
    this.say(`${cat.cfg.name} 挣脱了！顺着脚印和强信号追。`, 'bad');
    this.targetIdx = this.cats.indexOf(cat);
  }

  private doInspect(s: HideSpot){
    const cat = this.cats.find(c => c.spot.id === s.id);
    this.inspected.add(s.id);
    if (cat && !cat.delivered && cat.state === 'hidden'){
      cat.found = true;
      cat.setState('alert');
      audio.found();
      this.pendingCat = cat;
      this.say(`找到了！${cat.cfg.name} 在这里 —— 别急着上手。`, 'ok');
    } else if (cat && cat.delivered){
      this.say('这儿的猫已经回家了。', 'ok');
    } else {
      this.say(['空的，只有灰。', '这里没有猫，只有零食袋。', '空的 —— 但还挺暖和。', '翻过了，没有。'][this.rng.int(4)], 'warn');
    }
  }

  /* ---------------- 提示 ---------------- */
  private updateHints(dt: number, tgt: CatEntity){
    if (tgt.delivered){ this.hintLevel = 0; return; }
    if (this.detector.tier > this.lastTier){
      this.lastTier = this.detector.tier;
      this.hintTimer = 0;
      this.hintLevel = 0;
    }
    if (this.detector.tier >= 3) this.hintTimer = 0;
    this.hintTimer += dt;

    if (tgt.state !== 'hidden'){
      this.hintLevel = 0;
      return;
    }
    if (this.hintTimer > HINT.t3) this.hintLevel = 3;
    else if (this.hintTimer > HINT.t2) this.hintLevel = 2;
    else if (this.hintTimer > HINT.t1) this.hintLevel = 1;
    this.hintSpot = tgt.spot;
    this.hintRoom = tgt.spot.room;
  }

  /* ---------------- 其它 ---------------- */
  switchTarget(i: number){
    if (i < 0 || i >= this.cats.length) return;
    this.targetIdx = i;
    this.lastTier = 0;
    this.hintTimer = 0;
    this.hintLevel = 0;
    audio.click();
  }

  inspectAround(){
    // 用于「说明」按钮不需要
  }

  bestRankScore(){
    // 越快、被抓脱越少，分越高
    return Math.max(0, Math.round(800 - this.elapsed * 0.9 - this.escapes * 35));
  }
}
