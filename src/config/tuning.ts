/** 所有可调数值集中在这里 */

/* ---------- 时间 ---------- */
export const TIME_START = 17 * 60 + 42;      // 17:42
export const SEC_PER_GAME_MIN = 18;          // 现实 18 秒 = 游戏 1 分钟

/* ---------- 探测器 ---------- */
export const DETECT = {
  /** 走格数的分档上界：<=3 非常近，<=7 强，<=12 中等，<=19 微弱，其余无信号 */
  bounds: [3, 7, 12, 19],
  labels: ['无信号', '微弱', '中等', '强', '非常近'],
  /** 每档的滴滴间隔（秒），0 = 静音 */
  beep: [0, 1.5, 1.0, 0.62, 0.32],
  /** 每档的音高 */
  pitch: [380, 470, 580, 720, 880],
  /** 刷新频率 */
  hz: 5
};

/* ---------- 兜底提示 ---------- */
export const HINT = {
  t1: 45,     // 房间泛光
  t2: 78,     // 半房间
  t3: 115     // 冒问号
};

/* ---------- 抓捕（v2：一个动作，没有失败态） ---------- */
export const CAPTURE = {
  alertTime: 0.85,      // 猫发现你后警觉多久（纯表演，不能失败）
  calmTime: 1.5,        // 按住多久能抱住
  calmDecay: 0.55,      // 松手后进度回落速度（每秒），不清零
  nearRange: 1.1        // 在交互距离之外再放宽这么多格仍算"够得着"
};

/* ---------- 护送 ---------- */
export const CARRY = {
  speedMul: 0.72,
  baseDrain: 2.1,          // %/秒
  lowAt: 40,
  lowMul: 1.4,
  grace: 0.5,              // 松开宽限
  graceDrain: 8,
  warnTime: 1.2,
  struggleTime: 3.5,
  sootheRadius: 1.3,      // 安抚圈半径（格）
  sootheHold: 0.6,
  sootheGain: 26,
  sootheLoss: 16,
  failCooldown: 1.5,
  stopRadius: 0.85         // 指针离角色这么近就停下
};

/* ---------- 玩家 ---------- */
export const PLAYER = {
  speed: 3.4,              // 格/秒
  radius: 0.28,
  interactRange: 2.4
};

/* ---------- 评分 ---------- */
export const RANK = [
  { min: 0,   key: 'C', name: '猫奴实习生' },
  { min: 260, key: 'B', name: '铲屎熟练工' },
  { min: 430, key: 'A', name: '猫语十级' },
  { min: 570, key: 'S', name: '这层楼的传说' }
];
