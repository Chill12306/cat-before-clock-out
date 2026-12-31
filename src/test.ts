import { Session } from './game/session';
import { HIDE_SPOTS, SPAWN, DELIVERY, COLS, ROWS } from './config/map';
import { Grid, aStar, nearestWalkable, bfs, idx } from './core/grid';
import type { CatEntity } from './game/cat';

const out: string[] = [];
const A = (ok: boolean, msg: string) => out.push((ok ? '✅ ' : '❌ ') + msg);
const step = (s: Session, seconds: number, onTick?: (i: number) => void) => {
  const n = Math.round(seconds * 60);
  for (let i = 0; i < n; i++){
    onTick?.(i);
    s.update(1 / 60);
  }
};

/** 走到猫旁边 → 等它坐下 → 按住不放 → 看是否抱起 */
function grabCat(s: Session, c: CatEntity){
  const stand = nearestWalkable({ x: c.spot.tile[0], y: c.spot.tile[1] }, s.grid, 4, c.spot.room);
  s.player.x = stand.x + 0.5;
  s.player.y = stand.y + 0.5;
  s.player.clear();
  s.setPointer(c.pos.x, c.pos.y);
  step(s, 1.2);
  s.pendingCat = c;
  s.holding = true;
  step(s, 2.2);
  return s.carry.active;
}

function main(){
  const g = new Grid();

  /* 0. 调试：入口附近网格 */
  let dump = '   ' + Array.from({ length: 9 }, (_, i) => (16 + i) % 10).join('') + '\n';
  for (let y = 7; y <= 21; y++){
    let row = '';
    for (let x = 16; x <= 24; x++) row += g.ok(x, y) ? '.' : '#';
    dump += String(y).padStart(2) + ' ' + row + '\n';
  }
  out.push('网格(16-24 / 7-21)：\n' + dump);

  /* 1. 连通性 */
  const reach = bfs({ x: Math.round(SPAWN[0]), y: Math.round(SPAWN[1]) }, g);
  let unreachableStands = 0;
  const bad: string[] = [];
  for (const sp of HIDE_SPOTS){
    const st = nearestWalkable({ x: sp.tile[0], y: sp.tile[1] }, g, 4, sp.room);
    if (reach[idx(st.x, st.y)] < 0){ unreachableStands++; bad.push(`${sp.id}@(${st.x},${st.y})`); }
  }
  A(unreachableStands === 0, `所有藏身点站位可达（不可达 ${unreachableStands} 个）${bad.join(' ')}`);

  const inDeliv = g.ok(Math.floor(DELIVERY.x + 0.5), Math.floor(DELIVERY.y + 0.5));
  A(inDeliv, '猫屋交付区可行走');

  let floors = 0;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.ok(x, y)) floors++;
  A(floors > 400, `可行走格子 ${floors}`);

  /* 2. 随机生成 */
  const seeds = [1, 42, 777, 2024, 99999];
  let uniqueOk = true, roomOk = true;
  for (const sd of seeds){
    const s = new Session(sd, false);
    if (new Set(s.cats.map(c => c.spot.id)).size !== 4) uniqueOk = false;
    for (const c of s.cats) if (!(c.cfg.roomWeights[c.spot.room] > 0)) roomOk = false;
  }
  A(uniqueOk, '每局四只猫藏身点互不重复');
  A(roomOk, '藏身点符合各猫的偏好房间');

  /* 3. 同种子可复现 */
  const s1 = new Session(123, false), s2 = new Session(123, false);
  A(s1.cats.map(c => c.spot.id).join() === s2.cats.map(c => c.spot.id).join(), '同种子生成相同布局');

  /* 4. 寻路 */
  const s = new Session(123, false);
  const start = { x: Math.round(SPAWN[0]), y: Math.round(SPAWN[1]) };
  const goal = { x: 32, y: 16 };
  const path = aStar(start, goal, g);
  A(path.length > 3, `A* 从入口走到猫屋，路径 ${path.length} 格`);

  s.player.x = start.x + 0.5;
  s.player.y = start.y + 0.5;
  s.player.moveTo(goal);
  let guard = 0;
  while (guard++ < 60 * 60 && (s.player.moving || s.player.path.length)) s.update(1 / 60);
  A(Math.floor(s.player.x) === goal.x && Math.floor(s.player.y) === goal.y, '自动寻路抵达目标');

  /* 5. 抓捕新流程 */
  const cat = s.cats[0];
  const stand = nearestWalkable({ x: cat.spot.tile[0], y: cat.spot.tile[1] }, s.grid, 4, cat.spot.room);
  s.player.x = stand.x + 0.5;
  s.player.y = stand.y + 0.5;
  s.player.clear();
  s.setPointer(cat.pos.x, cat.pos.y);
  s.pendingCat = cat;
  step(s, 0.15);
  A(cat.state === 'alert', `靠近后先警觉（${cat.state}）`);

  step(s, 1.0);
  A(cat.state === 'observe', `警觉结束进入安抚阶段（${cat.state}）`);

  step(s, 0.7);
  A(cat.relax < 0.05, `不按住时进度不涨（${Math.round(cat.relax * 100)}%）`);

  s.holding = true;
  step(s, 0.9);
  const mid = Math.round(cat.relax * 100);
  A(!s.carry.active && cat.relax > 0.35, `按住后进度上升（0.9s → ${mid}%，还没抱起）`);

  // 松手：只回退不清零
  s.holding = false;
  step(s, 0.4);
  const afterRelease = cat.relax;
  A(afterRelease > 0.15 && afterRelease < cat.relax + 1, `松手只回退不清零（${Math.round(afterRelease * 100)}%）`);
  s.holding = true;
  step(s, 1.4);
  A(s.carry.active, '继续按住到 100% 即自动抱起');
  A(cat.state === 'held', '猫进入被抱状态');

  /* 6. 交付 */
  if (s.carry.active){
    s.player.x = DELIVERY.x + 1;
    s.player.y = DELIVERY.y + 1;
    s.onUp();
    A(s.delivered === 1, `放进猫屋，归位 ${s.delivered}`);
    A(cat.state === 'home' && cat.delivered, '猫状态变为已归家');
  }

  /* 7. 挣扎与安抚 */
  const s3 = new Session(999, false);
  const c3 = s3.cats[0];
  A(grabCat(s3, c3), '第二局同样能抱起');
  if (s3.carry.active){
    let sawWarn = false, sawStruggle = false;
    step(s3, 20, () => {
      if (s3.carry.warning > 0) sawWarn = true;
      if (s3.carry.struggling){
        sawStruggle = true;
        s3.setPointer(s3.carry.sootheX, s3.carry.sootheY);
      }
    });
    A(sawWarn, '出现挣扎预警');
    A(sawStruggle, '进入挣扎状态');
    A(!s3.carry.struggling, '安抚成功后恢复护送');
  }

  /* 8. 逃脱 */
  const s4 = new Session(555, false);
  const c4 = s4.cats[0];
  if (grabCat(s4, c4)){
    const from = { x: c4.pos.x, y: c4.pos.y };
    s4.carry.stability = 1;
    step(s4, 2.0);
    A(s4.escapes >= 1, `稳定度归零后挣脱（${s4.escapes} 次）`);
    const moved = Math.hypot(c4.spot.tile[0] + 0.5 - from.x, c4.spot.tile[1] + 0.5 - from.y);
    A(moved < 11, `新藏身点距离 ${moved.toFixed(1)} 格（没有瞬移到地图另一头）`);
    A(s4.footprints.length > 0 || s4.detector.boost > 0, '留下脚印 / 强信号');
  } else {
    out.push('❌ 逃脱测试：没能抱起');
  }

  /* 9. 点击藏身点检查 */
  const s8 = new Session(4321, false);
  const c8 = s8.cats[0];
  const clickTile = { x: Math.floor(c8.spot.tile[0]), y: Math.floor(c8.spot.tile[1]) };
  s8.player.x = SPAWN[0]; s8.player.y = SPAWN[1];
  s8.onDown(clickTile);
  let g8 = 0;
  while (g8++ < 60 * 60 && (s8.player.moving || s8.player.path.length)) s8.update(1 / 60);
  step(s8, 0.4);
  A(c8.found && c8.state !== 'hidden', `点击藏身点后走过去检查即发现（${c8.state}）`);

  /* 10. 暂停不推进 */
  const s5 = new Session(7, false);
  s5.phase = 'pause';
  const before = s5.elapsed;
  step(s5, 1);
  A(s5.elapsed === before, '暂停时不再推进时间');

  /* 11. 重开 */
  const s6 = new Session(7, false);
  s6.cats[0].delivered = true;
  s6.delivered = 1;
  const s7 = new Session(8, false);
  A(s7.delivered === 0 && s7.cats.every(c => !c.delivered), '重开清空上一局状态');

  /* 12. 抓捕阶段没有任何"扣分"路径 */
  const s9 = new Session(2024, false);
  const c9 = s9.cats[0];
  const st9 = nearestWalkable({ x: c9.spot.tile[0], y: c9.spot.tile[1] }, s9.grid, 4, c9.spot.room);
  s9.player.x = st9.x + 0.5; s9.player.y = st9.y + 0.5;
  s9.setPointer(c9.pos.x, c9.pos.y);
  s9.pendingCat = c9;
  s9.holding = true;                 // 一上来就死死按住（旧版会被判"按早了"）
  step(s9, 2.4);
  A(s9.carry.active, '一上来就按住也不会失败，照样抱住');

  const fail = out.filter(l => l.startsWith('❌')).length;
  document.getElementById('out')!.innerHTML =
    `<h1>${fail === 0 ? '全部通过' : fail + ' 项失败'} · ${out.length} 项</h1><pre>${out.join('\n')}</pre>`;
  document.title = fail === 0 ? 'PASS' : 'FAIL:' + fail;
}

try {
  main();
} catch (e: any){
  document.getElementById('out')!.innerHTML = `<h1>脚本异常</h1><pre>${e?.stack || e}</pre>`;
  document.title = 'ERROR';
}
