/**
 * 地图定义：房间 / 墙体 / 门 / 家具 / 藏身点
 * 全部以「格」为单位（1 格 = 32px），浮点坐标允许家具压在格子中间。
 */

export const T = 32;
export const COLS = 40;
export const ROWS = 22;
export const W = COLS * T;
export const H = ROWS * T;

export type FloorKind =
  | 'wood' | 'woodDark' | 'carpet' | 'carpetTeal' | 'carpetRose'
  | 'tile' | 'concrete' | 'rug' | 'terracotta';

export interface Room {
  id: string;
  name: string;
  x: number; y: number; w: number; h: number;
  floor: FloorKind;
}

export const ROOMS: Room[] = [
  { id: 'open',   name: '开放工位区', x: 1,  y: 1,  w: 15, h: 7,  floor: 'carpet' },
  { id: 'meet1',  name: '会议室 1',   x: 17, y: 1,  w: 8,  h: 7,  floor: 'carpetTeal' },
  { id: 'boss',   name: '老板办公室', x: 26, y: 1,  w: 6,  h: 7,  floor: 'woodDark' },
  { id: 'pantry', name: '茶水间',     x: 33, y: 1,  w: 6,  h: 7,  floor: 'tile' },
  { id: 'hall',   name: '走廊',       x: 1,  y: 9,  w: 38, h: 2,  floor: 'wood' },
  { id: 'meet2',  name: '会议室 2',   x: 1,  y: 12, w: 8,  h: 9,  floor: 'carpetRose' },
  { id: 'store',  name: '仓库',       x: 10, y: 12, w: 8,  h: 9,  floor: 'concrete' },
  { id: 'entry',  name: '入口',       x: 19, y: 12, w: 2,  h: 9,  floor: 'terracotta' },
  { id: 'junk',   name: '杂物间',     x: 22, y: 12, w: 6,  h: 9,  floor: 'concrete' },
  { id: 'cath',   name: '宠物猫屋',   x: 29, y: 12, w: 10, h: 9,  floor: 'rug' }
];

export const roomById = (id: string) => ROOMS.find(r => r.id === id)!;

/** 房间名标签（画在地面左上角） */
export const LABELS: [number, number, string][] = [
  [1.45, 1.28, '开放工位区'],
  [17.45, 1.28, '会议室 1'],
  [26.45, 1.28, '老板办公室'],
  [33.45, 1.28, '茶水间'],
  [1.45, 12.28, '会议室 2'],
  [10.45, 12.28, '仓库'],
  [22.45, 12.28, '杂物间'],
  [29.45, 12.28, '宠物猫屋']
];

/* ---------------- 门（墙上的洞） ---------------- */
export const DOORS: [number, number][] = [
  [6, 8], [7, 8], [8, 8],
  [20, 8], [21, 8],
  [28, 8], [29, 8],
  [35, 8], [36, 8],
  [4, 11], [5, 11],
  [13, 11], [14, 11],
  [19, 11], [20, 11],
  [24, 11], [25, 11],
  [32, 11], [33, 11], [34, 11],
  [19, 21], [20, 21]
];
export const doorKey = (x: number, y: number) => x + ',' + y;
const DOOR_SET = new Set(DOORS.map(d => doorKey(d[0], d[1])));

/* ---------------- 墙体 ---------------- */
export const WALLS = new Set<string>();
(function buildWalls(){
  for (let x = 0; x < COLS; x++){ WALLS.add(x + ',0'); WALLS.add(x + ',' + (ROWS - 1)); }
  for (let y = 0; y < ROWS; y++){ WALLS.add('0,' + y); WALLS.add((COLS - 1) + ',' + y); }
  for (let x = 1; x < COLS - 1; x++){
    for (const y of [8, 11]) if (!DOOR_SET.has(doorKey(x, y))) WALLS.add(x + ',' + y);
  }
  for (const x of [16, 25, 32]) for (let y = 1; y <= 8; y++) WALLS.add(x + ',' + y);
  for (const x of [9, 18, 21, 28]) for (let y = 11; y <= 20; y++) WALLS.add(x + ',' + y);
})();

/* ---------------- 家具 ---------------- */
export type PropKind =
  | 'desk' | 'meetTable' | 'sofa' | 'shelf' | 'crate' | 'crateStack' | 'pallet'
  | 'plant' | 'plantBig' | 'fridge' | 'counter' | 'roundTable' | 'chair'
  | 'cabinet' | 'printer' | 'cooler' | 'bookshelf' | 'screen' | 'poster'
  | 'clock' | 'bed' | 'catTree' | 'bowls' | 'yarn' | 'scratch' | 'ladder'
  | 'bucket' | 'pc' | 'rugRect' | 'mat' | 'runner' | 'window' | 'whiteboard'
  | 'fishTank' | 'coatRack' | 'beanbag';

export interface Prop {
  kind: PropKind;
  x: number; y: number; w: number; h: number;
  solid?: boolean;
  c?: string;      // 主色（工位隔断/沙发/地毯等）
  c2?: string;     // 副色
  tag?: string;    // 用于线索/交互绑定
}

const P = (kind: PropKind, x: number, y: number, w: number, h: number, extra?: Partial<Prop>): Prop =>
  ({ kind, x, y, w, h, ...extra });

const DESK_COLORS = ['#8f7fb8', '#8f7fb8', '#c9a24e', '#c9a24e', '#c07b86', '#c07b86'];

export const PROPS: Prop[] = [
  /* ---- 开放工位区 ---- */
  ...[[1.8, 1.9], [6.0, 1.9], [10.2, 1.9], [1.8, 4.9], [6.0, 4.9], [10.2, 4.9]]
    .map((d, i) => P('desk', d[0], d[1], 3.2, 2.0, { c: DESK_COLORS[i], tag: 'desk' + i })),
  P('plantBig', 14.1, 1.2, 1.1, 1.5),
  P('plant', 1.15, 6.1, 0.9, 1.1),
  P('printer', 13.8, 3.4, 1.5, 1.1),
  P('cabinet', 13.9, 5.5, 1.2, 1.3),
  P('whiteboard', 8.6, 0.17, 3.2, 0.5, { solid: false }),
  P('clock', 13.3, 0.17, 0.8, 0.5, { solid: false }),

  /* ---- 会议室 1 ---- */
  P('rugRect', 18.0, 2.5, 6.0, 2.7, { solid: false, c: '#8e5750', c2: '#7a4841' }),
  P('screen', 19.2, 0.17, 3.0, 0.5, { solid: false }),
  P('meetTable', 18.2, 2.9, 5.6, 1.8, { tag: 'meet1table' }),
  P('chair', 18.8, 2.45, 0.85, 0.78, { solid: false }),
  P('chair', 20.5, 2.45, 0.85, 0.78, { solid: false }),
  P('chair', 22.2, 2.45, 0.85, 0.78, { solid: false }),
  P('chair', 18.8, 4.85, 0.85, 0.78, { solid: false }),
  P('chair', 20.5, 4.85, 0.85, 0.78, { solid: false }),
  P('chair', 22.2, 4.85, 0.85, 0.78, { solid: false }),
  P('cabinet', 17.2, 5.9, 1.4, 0.85),
  P('plant', 23.9, 6.1, 0.9, 1.1),
  P('cooler', 23.9, 1.15, 0.9, 1.0),
  P('poster', 17.3, 0.17, 1.2, 0.5, { solid: false }),

  /* ---- 老板办公室 ---- */
  P('desk', 27.4, 1.6, 2.6, 1.9, { c: '#6f5a44' }),
  P('chair', 28.2, 1.05, 0.85, 0.78, { solid: false }),
  P('bookshelf', 30.8, 1.2, 1.0, 2.3),
  P('sofa', 26.4, 5.2, 2.4, 1.2, { c: '#5f6b7a' }),
  P('meetTable', 28.4, 4.2, 1.4, 0.9),
  P('plant', 31.1, 5.6, 0.9, 1.2),
  P('rugRect', 26.9, 3.4, 3.6, 2.0, { solid: false, c: '#8d6f52', c2: '#7a5f46' }),
  P('fishTank', 26.2, 1.2, 0.9, 1.0),

  /* ---- 茶水间 ---- */
  P('counter', 33.2, 1.1, 3.4, 1.0),
  P('fridge', 36.7, 1.2, 0.9, 1.7),
  P('roundTable', 34.9, 4.3, 1.7, 1.7),
  P('chair', 33.6, 4.1, 0.85, 0.78, { solid: false }),
  P('chair', 36.3, 4.8, 0.85, 0.78, { solid: false }),
  P('cooler', 33.3, 6.2, 0.9, 1.0),
  P('plant', 37.6, 6.0, 0.9, 1.1),
  P('poster', 37.0, 0.17, 0.9, 0.5, { solid: false }),

  /* ---- 会议室 2 ---- */
  P('rugRect', 1.6, 14.5, 6.0, 3.0, { solid: false, c: '#c2a273', c2: '#a98a5e' }),
  P('screen', 2.4, 11.17, 3.2, 0.5, { solid: false }),
  P('meetTable', 1.9, 15.3, 5.4, 1.8),
  P('chair', 2.6, 14.85, 0.85, 0.78, { solid: false }),
  P('chair', 4.2, 14.85, 0.85, 0.78, { solid: false }),
  P('chair', 5.8, 14.85, 0.85, 0.78, { solid: false }),
  P('chair', 2.6, 17.25, 0.85, 0.78, { solid: false }),
  P('chair', 4.2, 17.25, 0.85, 0.78, { solid: false }),
  P('chair', 5.8, 17.25, 0.85, 0.78, { solid: false }),
  P('cabinet', 7.1, 12.2, 1.2, 0.85),
  P('plant', 1.2, 19.5, 0.9, 1.1),
  P('plant', 7.9, 19.3, 0.9, 1.1),
  P('coatRack', 8.4, 12.3, 0.8, 1.0),

  /* ---- 仓库 ---- */
  P('shelf', 10.15, 12.5, 0.95, 4.8, { tag: 'storeShelfW' }),
  P('shelf', 16.85, 12.5, 0.95, 4.0),
  P('crateStack', 12.3, 13.1, 2.2, 1.0),
  P('pallet', 15.0, 12.6, 1.5, 0.9),
  P('crateStack', 14.5, 15.3, 1.8, 1.0),
  P('crateStack', 12.2, 17.0, 2.2, 1.0, { tag: 'storeCrates' }),
  P('crateStack', 15.4, 18.6, 1.8, 1.0),
  P('ladder', 11.2, 18.5, 0.7, 2.0),

  /* ---- 入口 ---- */
  P('mat', 19.15, 19.1, 1.7, 1.4, { solid: false }),
  P('runner', 19.35, 12.6, 1.3, 6.2, { solid: false, c: '#a4563f', c2: '#8e4634' }),

  /* ---- 杂物间 ---- */
  P('shelf', 26.9, 12.5, 0.95, 2.8),
  P('crateStack', 22.3, 13.1, 1.6, 1.0),
  P('bucket', 24.6, 13.2, 0.85, 0.9),
  P('crateStack', 22.5, 17.1, 2.0, 1.0, { tag: 'junkCrates' }),
  P('pc', 25.2, 16.2, 1.0, 0.8),
  P('crateStack', 25.5, 19.0, 1.6, 1.0),
  P('chair', 23.3, 19.6, 0.85, 0.78, { solid: false }),
  P('bucket', 22.3, 15.4, 0.8, 0.85),

  /* ---- 宠物猫屋 ---- */
  P('rugRect', 29.6, 12.7, 8.4, 5.2, { solid: false, c: '#b3815e', c2: '#986a4b' }),
  P('bed', 30.0, 13.4, 1.66, 1.3, { tag: 'bed0' }),
  P('bed', 31.95, 13.4, 1.66, 1.3, { tag: 'bed1' }),
  P('bed', 33.9, 13.4, 1.66, 1.3, { tag: 'bed2' }),
  P('bed', 35.85, 13.4, 1.66, 1.3, { tag: 'bed3' }),
  P('catTree', 29.9, 17.7, 1.6, 1.7),
  P('bowls', 33.4, 18.85, 1.4, 0.6, { solid: false }),
  P('yarn', 36.5, 18.55, 0.7, 0.7, { solid: false }),
  P('scratch', 35.1, 16.1, 1.2, 0.9, { solid: false }),
  P('plant', 38.2, 19.8, 0.9, 1.1),
  P('plant', 29.2, 19.8, 0.9, 1.1),
  P('window', 35.2, 11.16, 2.0, 0.5, { solid: false }),

  /* ---- 走廊 ---- */
  P('rugRect', 6.4, 9.42, 9.0, 1.2, { solid: false, c: '#855045', c2: '#704138' }),
  P('plant', 2.4, 10.02, 0.9, 0.9),
  P('cabinet', 9.9, 10.02, 0.95, 0.88),
  P('plant', 15.6, 10.02, 0.9, 0.9),
  P('cooler', 22.2, 10.02, 0.9, 0.88),
  P('plant', 26.4, 10.02, 0.9, 0.9),
  P('beanbag', 30.0, 10.02, 1.1, 0.86),
  P('plant', 37.2, 10.02, 0.9, 0.9),
  P('poster', 17.9, 8.16, 1.5, 0.5, { solid: false }),
  P('poster', 34.2, 8.16, 1.1, 0.5, { solid: false }),
  P('clock', 5.2, 8.16, 0.8, 0.5, { solid: false })
];

/* ---------------- 藏身点 ---------------- */
export type ClueKind = 'tail' | 'ears' | 'zzz';

export interface HideSpot {
  id: string;
  room: string;
  tile: [number, number];     // 猫所在位置（格）
  clue: ClueKind;
}

export const HIDE_SPOTS: HideSpot[] = [
  { id: 'openDeskA', room: 'open',   tile: [3.3, 3.0],  clue: 'tail' },
  { id: 'openDeskB', room: 'open',   tile: [7.6, 6.0],  clue: 'tail' },
  { id: 'openPlant', room: 'open',   tile: [14.6, 2.4], clue: 'ears' },
  { id: 'meet1Table', room: 'meet1', tile: [20.7, 3.7], clue: 'tail' },
  { id: 'meet1Chair', room: 'meet1', tile: [18.8, 2.6], clue: 'ears' },
  { id: 'bossDesk',  room: 'boss',   tile: [28.6, 2.0], clue: 'tail' },
  { id: 'bossSofa',  room: 'boss',   tile: [28.5, 5.4], clue: 'ears' },
  { id: 'pantryFridge', room: 'pantry', tile: [37.3, 2.6], clue: 'tail' },
  { id: 'pantryCounter', room: 'pantry', tile: [34.6, 1.9], clue: 'ears' },
  { id: 'meet2Screen', room: 'meet2', tile: [3.9, 13.0], clue: 'ears' },
  { id: 'meet2Table', room: 'meet2', tile: [4.6, 16.1], clue: 'tail' },
  { id: 'storeCrates', room: 'store', tile: [13.2, 17.6], clue: 'ears' },
  { id: 'storeShelf',  room: 'store', tile: [16.3, 14.4], clue: 'tail' },
  { id: 'junkBox',   room: 'junk',   tile: [23.3, 17.7], clue: 'ears' },
  { id: 'junkBucket', room: 'junk',  tile: [25.0, 18.9], clue: 'zzz' }
];

/* ---------------- 猫屋交付区 ---------------- */
export const DELIVERY = { x: 31.0, y: 15.3, w: 4.0, h: 2.2 };

/* ---------------- 出生点 & 房间邻接 ---------------- */
export const SPAWN: [number, number] = [19.9, 19.4];

export const ROOM_LINKS: Record<string, string[]> = {
  open: ['hall'], meet1: ['hall'], boss: ['hall'], pantry: ['hall'], hall: [],
  meet2: ['hall', 'hall'], store: ['hall'], entry: ['hall'], junk: ['hall'],
  cath: ['hall']
};
