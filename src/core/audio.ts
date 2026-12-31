/** 全部音效用 WebAudio 实时合成，零音频文件。首次用户交互后解锁。 */

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  muted = false;
  volume = 0.7;

  init(){
    if (this.ctx) return;
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);
    // 一小段噪声，呼噜/挣扎用
    const len = Math.floor(this.ctx.sampleRate * 1.2);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
  }

  resume(){
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(m: boolean){
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.02);
  }
  setVolume(v: number){
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.02);
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number, delay = 0){
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  private noise(dur: number, freq: number, q: number, gain: number, type: BiquadFilterType = 'bandpass', delay = 0){
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + dur + 0.05);
  }

  detect(tier: number){
    if (tier <= 0) return;
    const pitch = [0, 470, 580, 720, 880][tier];
    this.tone(pitch, 0.09, 'sine', 0.10);
    this.tone(pitch * 2, 0.05, 'sine', 0.035, undefined, 0.01);
  }
  click(){ this.tone(520, 0.05, 'square', 0.035, 380); }
  nope(){ this.tone(220, 0.12, 'square', 0.05, 150); }
  step(){ this.noise(0.05, 900, 1.2, 0.02, 'bandpass'); }
  found(){ this.tone(660, 0.1, 'triangle', 0.08); this.tone(880, 0.14, 'triangle', 0.07, undefined, 0.09); }
  grab(){ this.tone(520, 0.12, 'triangle', 0.09, 780); this.noise(0.1, 700, 1, 0.04); }
  purr(){
    this.noise(0.5, 150, 0.8, 0.05, 'lowpass');
    this.tone(58, 0.45, 'sine', 0.05);
  }
  meow(){
    this.tone(700, 0.28, 'sawtooth', 0.045, 460);
    this.tone(1050, 0.22, 'sine', 0.025, 700, 0.02);
  }
  struggle(){ this.noise(0.32, 480, 0.9, 0.08, 'bandpass'); this.tone(300, 0.25, 'sawtooth', 0.05, 520); }
  soothe(){ this.tone(420, 0.3, 'sine', 0.05, 620); this.noise(0.3, 220, 0.7, 0.03, 'lowpass'); }
  chime(){
    [880, 1108, 1320, 1760].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.06, undefined, i * 0.075));
  }
  escape(){ this.tone(520, 0.35, 'sawtooth', 0.07, 180); this.noise(0.3, 380, 0.8, 0.06); }
  win(){
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.06, undefined, i * 0.11));
  }
}

export const audio = new AudioEngine();
