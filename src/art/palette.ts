/** 像素调色板 + 颜色工具 */

export function hex2rgb(h: string): [number, number, number] {
  const s = h.replace('#', '');
  const n = s.length === 3
    ? parseInt(s[0] + s[0] + s[1] + s[1] + s[2] + s[2], 16)
    : parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgb2hex(r: number, g: number, b: number){
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
}
export function mix(a: string, b: string, t: number){
  const A = hex2rgb(a), B = hex2rgb(b);
  return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
/** k>1 变亮，k<1 变暗 */
export function shade(h: string, k: number){
  const [r, g, b] = hex2rgb(h);
  return k >= 1 ? mix(h, '#ffffff', Math.min(0.85, k - 1)) : mix(h, '#20140c', Math.min(0.85, 1 - k));
}

/** 统一色板（星露谷式：暖木、米色墙纸、饱和点缀） */
export const PAL = {
  ink: '#3a2a1c',
  ink2: '#4c3722',

  woodA: '#cf9f63', woodB: '#c4935a', woodC: '#d9ab70', woodD: '#bd8b52',
  woodSeam: '#9a6d3d',
  woodDarkA: '#a8763f', woodDarkB: '#9b6a38', woodDarkC: '#b58349', woodDarkD: '#946232',

  wallTop: '#3d2c1d',
  wallTopHi: '#54402c',
  wallPaper: '#e6d5ae',
  wallPaper2: '#ddc9a0',
  wallPaper3: '#efe1c0',
  wainscot: '#a87a4a',
  wainscotHi: '#c69a63',
  baseboard: '#6d4c2d',

  carpetA: '#8d9aa2', carpetB: '#838f98', carpetLine: '#79858e',
  carpetTealA: '#4f7a72', carpetTealB: '#48706a', carpetTealLine: '#426660',
  carpetRoseA: '#8f514c', carpetRoseB: '#864a45', carpetRoseLine: '#7c443f',
  tileA: '#e3d3b2', tileB: '#cfb992', tileLine: '#b9a37c',
  concreteA: '#9a9588', concreteB: '#918c7f', concreteLine: '#86816f',
  rugA: '#c68a5e', rugB: '#b87b52',
  terraA: '#b56a4c', terraB: '#a65f43',

  leaf1: '#4e8b3a', leaf2: '#66a648', leaf3: '#3f7230', leaf4: '#83bd5c',
  potTerra: '#b5654a', potTerraDark: '#8d4a34',

  screen: '#2b3038', screenLit: '#5f8f9c', screenGlow: '#8fc7cf',
  metal: '#8a939c', metalDark: '#6a737c',
  paper: '#f4ecd8'
};
