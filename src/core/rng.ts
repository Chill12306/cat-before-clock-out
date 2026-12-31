/** 可复现随机数：同一个 seed 生成同一局 */
export function mulberry32(seed: number){
  let a = seed >>> 0;
  return function(){
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  private next: () => number;
  constructor(public seed: number){ this.next = mulberry32(seed); }
  float(){ return this.next(); }
  range(a: number, b: number){ return a + (b - a) * this.next(); }
  int(n: number){ return Math.floor(this.next() * n); }
  pick<T>(arr: T[]): T { return arr[Math.floor(this.next() * arr.length)]; }
  /** 按权重挑一个 key */
  weighted(weights: Record<string, number>): string {
    const keys = Object.keys(weights).filter(k => weights[k] > 0);
    const total = keys.reduce((s, k) => s + weights[k], 0);
    let r = this.next() * total;
    for (const k of keys){ r -= weights[k]; if (r <= 0) return k; }
    return keys[keys.length - 1];
  }
}

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
