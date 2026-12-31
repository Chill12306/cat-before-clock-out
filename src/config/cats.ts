/** 四只猫的设定：花色、性格、难度参数、偏好房间 */

export interface CatPal {
  base: string;
  shade: string;
  point: string;
  white: string;
  eye: string;
  nose: string;
  tabby: boolean;
  mask: boolean;
  blaze: boolean;
  patch: string | null;
}

export interface CatCfg {
  id: 'ragdoll' | 'golden' | 'bluewhite' | 'bluegold';
  name: string;
  breed: string;
  trait: string;
  traitLong: string;
  pal: CatPal;
  /** 偏好房间权重，0 表示不去 */
  roomWeights: Record<string, number>;
  /** 放松值填充速度（每秒） */
  relaxRate: number;
  /** 放松窗口（秒） */
  relaxWindow: number;
  /** 护送时挣扎间隔（秒） */
  struggleEvery: number;
  /** 稳定度掉速倍率 */
  calmMul: number;
  /** 走近多少格会开始警惕 */
  alertRadius: number;
  bed: number;
}

export const CATS: CatCfg[] = [
  {
    id: 'ragdoll',
    name: '布丁',
    breed: '布偶',
    trait: '贪睡',
    traitLong: '一整天都在睡，被抱起来也懒得动',
    pal: {
      base: '#eedfcc', shade: '#d9c4a8', point: '#7d6353', white: '#fdfaf3',
      eye: '#5d8ee2', nose: '#e9a8a8', tabby: false, mask: true, blaze: false, patch: null
    },
    roomWeights: { store: 5, junk: 3, cath: 1, meet2: 1 },
    relaxRate: 0.85,
    relaxWindow: 2.7,
    struggleEvery: 14,
    calmMul: 0.7,
    alertRadius: 2.0,
    bed: 0
  },
  {
    id: 'golden',
    name: '元宝',
    breed: '金渐层',
    trait: '活泼',
    traitLong: '会上桌子、会拆纸箱，抓它要眼疾手快',
    pal: {
      base: '#eaa851', shade: '#d5923c', point: '#c8822e', white: '#fae9ca',
      eye: '#6f9c4a', nose: '#e9a8a8', tabby: true, mask: false, blaze: false, patch: null
    },
    roomWeights: { meet1: 5, pantry: 3, open: 2, hall: 1 },
    relaxRate: 1.45,
    relaxWindow: 1.9,
    struggleEvery: 9,
    calmMul: 1.4,
    alertRadius: 2.6,
    bed: 1
  },
  {
    id: 'bluewhite',
    name: '豆花',
    breed: '蓝白',
    trait: '好奇',
    traitLong: '哪里有纸箱和毛线球，哪里就有它',
    pal: {
      base: '#8594a9', shade: '#6d7b90', point: '#5b697d', white: '#f7f6f1',
      eye: '#c98a3a', nose: '#e9a8a8', tabby: false, mask: false, blaze: true, patch: null
    },
    roomWeights: { junk: 4, open: 3, store: 2, meet2: 1 },
    relaxRate: 1.15,
    relaxWindow: 2.2,
    struggleEvery: 10,
    calmMul: 1.1,
    alertRadius: 2.3,
    bed: 2
  },
  {
    id: 'bluegold',
    name: '芝麻',
    breed: '蓝金',
    trait: '胆小',
    traitLong: '风吹草动就跑，但跑不远',
    pal: {
      base: '#8f92a2', shade: '#767a8c', point: '#656878', white: '#f4e8d1',
      eye: '#6f9c4a', nose: '#e9a8a8', tabby: true, mask: false, blaze: false, patch: '#e3bd90'
    },
    roomWeights: { boss: 5, meet2: 2, meet1: 2, pantry: 1 },
    relaxRate: 0.7,
    relaxWindow: 2.4,
    struggleEvery: 9,
    calmMul: 1.6,
    alertRadius: 3.2,
    bed: 3
  }
];

export const catById = (id: string) => CATS.find(c => c.id === id)!;

/** 头像资源 */
export const PORTRAIT: Record<string, string> = {
  ragdoll: 'assets/cats/ragdoll.png',
  golden: 'assets/cats/golden.png',
  bluewhite: 'assets/cats/bluewhite.png',
  bluegold: 'assets/cats/bluegold.png'
};

/** 归位后猫咪说的话 */
export const HOME_LINES: Record<string, string> = {
  ragdoll: '……（已经在床上了，假装睡着）',
  golden: '喵！明天还来抓我吗？',
  bluewhite: '这里纸箱不够多，凑合吧。',
  bluegold: '……别关灯。'
};
