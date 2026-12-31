/** 本地存档：音量、静音、辅助模式、最佳成绩 */

export interface SaveData {
  volume: number;
  muted: boolean;
  assistHold: boolean;   // 点击切换抱持
  best: { time: number; escapes: number; rank: string } | null;
  plays: number;
}

const KEY = 'sixoclock.cats.v1';

const DEFAULTS: SaveData = {
  volume: 0.7,
  muted: false,
  assistHold: false,
  best: null,
  plays: 0
};

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const d = JSON.parse(raw);
    return { ...DEFAULTS, ...d, best: d.best ?? null };
  } catch {
    return { ...DEFAULTS };
  }
}

export function writeSave(d: SaveData){
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* 隐私模式忽略 */ }
}
