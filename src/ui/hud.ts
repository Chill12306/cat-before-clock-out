import type { Session } from '../game/session';
import type { CatEntity } from '../game/cat';
import { CATS, PORTRAIT, HOME_LINES } from '../config/cats';
import { DETECT } from '../config/tuning';
import type { SaveData } from '../core/save';

type Handler = {
  onPause: () => void;
  onMute: () => void;
  onHelp: () => void;
  onRestart: () => void;
  onSelectCat: (i: number) => void;
  onToggleAssist: (v: boolean) => void;
  onSettleClose?: () => void;
};

const fmtClock = (m: number) => {
  const h = Math.floor(m / 60) % 24;
  const mm = Math.floor(m % 60);
  return `${h}:${mm.toString().padStart(2, '0')}`;
};

function statusText(c: CatEntity): [string, string] {
  if (c.delivered) return ['已归家', 'done'];
  switch (c.state){
    case 'hidden': return ['躲起来了', ''];
    case 'alert': return ['它看到你了', 'warm'];
    case 'observe': return [`安抚中 ${Math.round(c.relax * 100)}%`, c.relax > 0.92 ? 'done' : 'warm'];
    case 'held': return ['在你怀里', 'warm'];
    case 'struggle': return ['在挣扎！', 'hot'];
    case 'flee': return ['跑走了', 'hot'];
    default: return ['', ''];
  }
}

function dirText(dx: number, dy: number){
  if (Math.abs(dx) < 0.6 && Math.abs(dy) < 0.6) return '';
  const ns = dy < -0.6 ? '北' : dy > 0.6 ? '南' : '';
  const ew = dx < -0.6 ? '西' : dx > 0.6 ? '东' : '';
  return `${ew}${ns}`;
}

export class Hud {
  private root = document.getElementById('stage')!;
  private bar = document.getElementById('topbar')!;
  private side = document.getElementById('side')!;
  private fx = document.getElementById('fx')!;
  private tooltip = document.getElementById('tooltip')!;
  private cards: HTMLElement[] = [];
  private dots: HTMLElement[] = [];
  private clockEl!: HTMLElement;
  private subEl!: HTMLElement;
  private deliveredEl!: HTMLElement;
  private detBars: HTMLElement[] = [];
  private detName!: HTMLElement;
  private detTier!: HTMLElement;
  private detHint!: HTMLElement;
  private detPor!: HTMLImageElement;
  private stab!: HTMLElement;
  private stabBar!: HTMLElement;
  private stabText!: HTMLElement;
  private stabPct!: HTMLElement;
  private tip!: HTMLElement;
  private toast!: HTMLElement;
  private cap!: HTMLElement;
  private capPor!: HTMLImageElement;
  private capName!: HTMLElement;
  private capPct!: HTMLElement;
  private capFill!: HTMLElement;
  private capHint!: HTMLElement;
  private catHint!: HTMLElement;
  private muteBtn!: HTMLElement;
  private modal: HTMLElement | null = null;
  private lastToastId = -1;
  private toastTimer = 0;
  private cache = new Map<string, string>();
  private h: Handler | null = null;
  private muted = false;

  mount(save: SaveData, h: Handler){
    this.h = h;
    // 预解码头像，避免弹窗里出现空图
    CATS.forEach(c => { const im = new Image(); im.src = PORTRAIT[c.id]; });
    this.muted = save.muted;

    this.bar.innerHTML = `
      <div class="logo"><i></i>六点了，猫呢？</div>
      <div class="tb-sep"></div>
      <div class="clock"><b id="clk">17:42</b><i id="clksub">距下班 18 分钟</i></div>
      <div class="tb-sep"></div>
      <div class="prog"><span>归位</span><b id="dlv">0 / 4</b>
        <div class="dots" id="dots">${'<i></i>'.repeat(4)}</div>
      </div>
      <div class="tb-right">
        <div class="ibtn ${this.muted ? '' : 'act'}" id="btnMute" title="音量">♫</div>
        <div class="ibtn" id="btnPause" title="暂停 (Esc)">‖</div>
        <div class="ibtn" id="btnHelp" title="操作说明">?</div>
        <div class="ibtn" id="btnRestart" title="重新开始">↻</div>
      </div>`;

    this.side.innerHTML = `
      <h3>今日猫猫</h3>
      <div id="cards"></div>
      <div class="det">
        <div class="det-head">
          <img id="detPor" src="${PORTRAIT[CATS[0].id]}">
          <div><b id="detName">正在追踪 ${CATS[0].name}</b><i id="detTier">信号强度 · 无信号</i></div>
        </div>
        <div class="bars" id="detBars">${'<i></i>'.repeat(5)}</div>
        <div class="det-hint" id="detHint">点猫的头像可以换追踪目标。</div>
      </div>
      <div class="side-foot">
        <div class="ibtn wide" id="btnSound">音量</div>
        <div class="ibtn wide" id="btnHelp2">说明</div>
        <div class="ibtn wide" id="btnRestart2">重开</div>
      </div>`;

    const cardsBox = this.side.querySelector('#cards')!;
    cardsBox.innerHTML = CATS.map((c, i) => `
      <div class="catcard" data-i="${i}" style="margin-bottom:9px">
        <div class="cc-por"><img src="${PORTRAIT[c.id]}"><div class="home" style="display:none">已归家</div></div>
        <div class="cc-info">
          <div class="cc-name">${c.name} <em>${c.breed}</em></div>
          <div class="cc-trait">${c.trait} · ${c.traitLong.split('，')[0]}</div>
          <div class="cc-state"><i></i><span>躲起来了</span></div>
        </div>
      </div>`).join('');

    this.cards = Array.from(cardsBox.querySelectorAll('.catcard')) as HTMLElement[];
    this.cards.forEach(el => {
      el.addEventListener('click', () => h.onSelectCat(+el.dataset.i!));
    });
    this.dots = Array.from(this.bar.querySelectorAll('.dots i')) as HTMLElement[];
    this.clockEl = this.bar.querySelector('#clk')!;
    this.subEl = this.bar.querySelector('#clksub')!;
    this.deliveredEl = this.bar.querySelector('#dlv')!;
    this.detBars = Array.from(this.side.querySelectorAll('#detBars i')) as HTMLElement[];
    this.detName = this.side.querySelector('#detName')!;
    this.detTier = this.side.querySelector('#detTier')!;
    this.detHint = this.side.querySelector('#detHint')!;
    this.detPor = this.side.querySelector('#detPor') as HTMLImageElement;
    this.muteBtn = this.bar.querySelector('#btnMute')!;

    this.bar.querySelector('#btnMute')!.addEventListener('click', h.onMute);
    this.bar.querySelector('#btnPause')!.addEventListener('click', h.onPause);
    this.bar.querySelector('#btnHelp')!.addEventListener('click', h.onHelp);
    this.bar.querySelector('#btnRestart')!.addEventListener('click', h.onRestart);
    this.side.querySelector('#btnSound')!.addEventListener('click', h.onMute);
    this.side.querySelector('#btnHelp2')!.addEventListener('click', h.onHelp);
    this.side.querySelector('#btnRestart2')!.addEventListener('click', h.onRestart);
    this.bar.querySelectorAll('.ibtn').forEach(b => b.addEventListener('click', () => this.click()));

    this.fx.innerHTML = `
      <div class="stab" id="stab" style="display:none">
        <div class="t"><span>怀抱稳定度</span><b id="stabText">很稳</b></div>
        <div class="bar"><i id="stabBar"></i></div>
      </div>
      <div class="cap" id="cap" style="display:none">
        <img id="capPor" src="">
        <div class="cinfo">
          <div class="crow"><b id="capName">布丁</b><span id="capPct">0%</span></div>
          <div class="cbar"><i id="capFill"></i></div>
          <div class="chint" id="capHint">按住左键，别松手</div>
        </div>
      </div>
      <div class="cathint" id="cathint" style="display:none"></div>
      <div class="tip" id="tip" style="display:none"></div>
      <div class="toast" id="toast" style="display:none"></div>`;
    this.stab = this.fx.querySelector('#stab')!;
    this.stabBar = this.fx.querySelector('#stabBar')!;
    this.stabText = this.fx.querySelector('#stabText')!;
    this.stabPct = this.stabText;
    this.tip = this.fx.querySelector('#tip')!;
    this.toast = this.fx.querySelector('#toast')!;
    this.cap = this.fx.querySelector('#cap')!;
    this.capPor = this.fx.querySelector('#capPor') as HTMLImageElement;
    this.capName = this.fx.querySelector('#capName')!;
    this.capPct = this.fx.querySelector('#capPct')!;
    this.capFill = this.fx.querySelector('#capFill')!;
    this.capHint = this.fx.querySelector('#capHint')!;
    this.catHint = this.fx.querySelector('#cathint')!;

    const st = document.createElement('style');
    st.textContent = `.toast{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);
      background:#121a24e6;border:1px solid #3d4d63;border-radius:9px;padding:7px 14px;
      font-size:12px;color:#e9eff8;white-space:nowrap;transition:opacity .3s;max-width:80%}
      .toast.warn{border-color:#8a6a3f;color:#ffd7a8}
      .toast.bad{border-color:#8a4534;color:#ffb09a}`;
    document.head.appendChild(st);
  }

  private click(){
    const a = (window as any).__audio;
    if (a) a.click();
  }

  setMuted(m: boolean){
    this.muted = m;
    this.muteBtn.classList.toggle('act', !m);
  }

  update(s: Session, dt: number){
    // 时间
    const clk = fmtClock(s.clock);
    const late = s.clock >= 18 * 60;
    this.set(this.clockEl, clk);
    this.clockEl.parentElement!.classList.toggle('late', late);
    const remain = Math.round(18 * 60 - s.clock);
    this.set(this.subEl, late ? `已过下班 ${Math.abs(remain)} 分钟 · 陪猫加班` : `距下班 ${remain} 分钟`);

    this.set(this.deliveredEl, `${s.delivered} / 4`);
    this.dots.forEach((d, i) => d.classList.toggle('on', i < s.delivered));

    // 卡片
    s.cats.forEach((c, i) => {
      const el = this.cards[i];
      el.classList.toggle('on', i === s.targetIdx);
      el.classList.toggle('home', c.delivered);
      const [txt, dot] = statusText(c);
      const stateEl = el.querySelector('.cc-state') as HTMLElement;
      this.set(stateEl.querySelector('span') as HTMLElement, txt);
      const iEl = stateEl.querySelector('i') as HTMLElement;
      iEl.className = dot;
      (el.querySelector('.home') as HTMLElement).style.display = c.delivered ? 'flex' : 'none';
      const flag = el.querySelector('.cc-flag') as HTMLElement | null;
      const wantFlag = i === s.targetIdx && !c.delivered;
      if (wantFlag && !flag){
        const f = document.createElement('div');
        f.className = 'cc-flag';
        f.textContent = '追踪中';
        el.appendChild(f);
      } else if (!wantFlag && flag) flag.remove();
    });

    // 探测器
    const t = s.target;
    if (this.detPor.src.indexOf(PORTRAIT[t.cfg.id]) === -1){
      this.detPor.src = PORTRAIT[t.cfg.id];
      this.set(this.detName, `正在追踪 ${t.cfg.name}`);
    }
    const tier = t.delivered ? 0 : s.detector.tier;
    const label = t.delivered ? '已归家' : DETECT.labels[tier];
    this.set(this.detTier, `信号强度 · ${label}`);
    this.detBars.forEach((b, i) => {
      b.className = tier > 0 && i < tier ? (tier >= 4 ? 'on hot' : 'on') : '';
    });
    let hint = '';
    if (t.delivered) hint = '这只已经在猫屋睡觉了。';
    else if (tier === 0) hint = '一点信号都没有 —— 换个区域找找。';
    else if (tier === 1) hint = '声音很远，还在别的区域。';
    else if (tier === 2) hint = '大概在这一带，注意脚下的线索。';
    else if (tier === 3) hint = '很近了，就在隔壁。';
    else hint = '非常近 —— 它就在你旁边藏着。';
    if (tier >= 3 && !t.delivered){
      const d = dirText(t.pos.x - s.player.x, t.pos.y - s.player.y);
      if (d) hint += `（${d}方向）`;
    }
    if (s.hintLevel >= 1) hint += ' 那片暖光就是提示。';
    this.set(this.detHint, hint);

    // 稳定度
    if (s.carry.active){
      const st = Math.max(0, Math.round(s.carry.stability));
      this.stab.style.display = 'block';
      this.stabBar.style.width = st + '%';
      this.stab.classList.toggle('low', st < 40);
      this.stab.classList.toggle('struggle', s.carry.struggling);
      const txt = s.carry.struggling ? '它在挣扎！' : st < 40 ? '快稳不住了' : st < 70 ? '有点不安' : '很稳';
      this.set(this.stabText, `${st}% · ${txt}`);
    } else {
      this.stab.style.display = 'none';
    }

    // 安抚面板（抓猫阶段的主 UI）
    const pc = s.carry.active ? null : s.pendingCat;
    let capOn = false;
    if (pc && !pc.delivered && (pc.state === 'alert' || pc.state === 'observe')){
      const near = Math.hypot(s.player.x - pc.pos.x, s.player.y - pc.pos.y) <= 2.4 + 1.1;
      const pct = pc.state === 'alert' ? 0 : Math.round(pc.relax * 100);
      capOn = true;
      this.cap.style.display = 'flex';
      this.cap.classList.toggle('done', pct >= 100);
      this.capPor.src = PORTRAIT[pc.cfg.id];
      this.cap.classList.toggle('top', pc.pos.y * 32 > 500);
      this.set(this.capName, `${pc.cfg.name} · ${pc.cfg.breed}`);
      this.set(this.capPct, pct + '%');
      this.capFill.style.width = pct + '%';
      let hint: string;
      if (pc.state === 'alert') hint = '它还在看你 —— 等它坐下就好';
      else if (!near) hint = '走近一点，<b>按住左键</b>别松手';
      else if (s.holdActive) hint = pct > 90 ? '快好了，再撑一下' : '<b>别松手</b>，圆环走满就抱起来了';
      else hint = '<b>按住左键</b>，圆环走满就抱起来了';
      if (this.capHint.innerHTML !== hint) this.capHint.innerHTML = hint;

      // 第一次抓猫：头顶气泡
      if (!s.everGrabbed && pc.state === 'observe' && pc.relax < 0.05){
        this.catHint.style.display = 'block';
        this.catHint.innerHTML = '按住左键，<em>别松手</em> ↓';
        this.catHint.style.left = (pc.pos.x * 32) + 'px';
        this.catHint.style.top = (pc.pos.y * 32 - 34) + 'px';
      } else {
        this.catHint.style.display = 'none';
      }
    } else {
      this.cap.style.display = 'none';
      this.catHint.style.display = 'none';
    }

    // 兜底提示条（没有安抚面板时才显示）
    let tip = '';
    if (!capOn){
      if (s.carry.active){
        if (s.carry.struggling) tip = '把指针移进安抚圈，按住别松';
        else if (inDeliv(s)) tip = s.assistHold ? '点一下放下它' : '<b>松开鼠标</b>，把它放下';
        else if (s.carry.warning > 0) tip = '它要炸毛了 —— 稳住';
      }
    }
    if (tip){
      this.tip.innerHTML = tip;
      this.tip.style.display = 'block';
      this.tip.style.bottom = (s.carry.active ? 96 : 16) + 'px';
      this.tip.style.width = 'auto';
    } else {
      this.tip.style.display = 'none';
    }

    // toast
    if (s.toast && s.toast.id !== this.lastToastId){
      this.lastToastId = s.toast.id;
      this.toast.textContent = s.toast.text;
      this.toast.className = 'toast ' + (s.toast.kind || '');
      this.toast.style.display = 'block';
      this.toast.style.opacity = '1';
      this.toastTimer = 2.6;
    }
    if (this.toastTimer > 0){
      this.toastTimer -= dt;
      if (this.toastTimer <= 0.5){
        this.toast.style.opacity = String(Math.max(0, this.toastTimer / 0.5));
        if (this.toastTimer <= 0) this.toast.style.display = 'none';
      }
    }
  }

  private set(el: HTMLElement | null, text: string){
    if (!el) return;
    if (el.textContent !== text) el.textContent = text;
  }

  hideTooltip(){ this.tooltip.classList.remove('on'); }
  showTooltip(x: number, y: number, text: string){
    this.tooltip.textContent = text;
    this.tooltip.style.left = x + 'px';
    this.tooltip.style.top = y + 'px';
    this.tooltip.classList.add('on');
  }

  /* ---------------- 弹窗 ---------------- */
  closeModal(){
    if (this.modal){ this.modal.remove(); this.modal = null; }
  }
  get modalOpen(){ return !!this.modal; }

  showPause(onResume: () => void, onRestart: () => void, assist: boolean, onAssist: (v: boolean) => void){
    this.closeModal();
    const w = document.createElement('div');
    w.className = 'modal-wrap';
    w.innerHTML = `
      <div class="modal" style="width:520px">
        <h3>先歇一会儿 <em>猫还在等你</em></h3>
        <div style="font-size:12.5px;color:#8fa2b9;line-height:1.8">
          暂停时所有计时都会停住，稳定度不会掉。<br>
          切到别的窗口也会自动暂停。
        </div>
        <label class="chk" style="margin-top:16px">
          <input type="checkbox" id="assistChk" ${assist ? 'checked' : ''}>
          点击切换抱持（不用一直按住鼠标）
        </label>
        <div class="foot">
          <span class="sp"></span>
          <button class="btn" id="mRestart">重新开始</button>
          <button class="btn pri" id="mResume">继续找猫</button>
        </div>
      </div>`;
    this.root.appendChild(w);
    this.modal = w;
    w.querySelector('#mResume')!.addEventListener('click', () => { this.closeModal(); onResume(); });
    w.querySelector('#mRestart')!.addEventListener('click', () => { this.closeModal(); onRestart(); });
    (w.querySelector('#assistChk') as HTMLInputElement).addEventListener('change', (e) => {
      onAssist((e.target as HTMLInputElement).checked);
    });
  }

  showHelp(onClose: () => void){
    this.closeModal();
    const w = document.createElement('div');
    w.className = 'modal-wrap';
    w.innerHTML = `
      <div class="modal">
        <h3>怎么玩 <em>六点了，猫呢？</em></h3>
        <div class="k">
          <i>1</i><div><b>点地面</b>走过去，点家具会先走到旁边再检查。点墙会提示过不去。</div>
          <i>2</i><div><b>看探测器</b>：右边四条信号格 + 滴滴声，越急说明越近。点猫的头像可以换追踪目标。</div>
          <i>3</i><div><b>找线索</b>：纸箱外露的尾巴、椅子后的耳朵、飘出来的 Zzz —— 都说明猫在那儿。</div>
          <i>4</i><div><b>抓猫</b>：靠近后它会先竖起耳朵，等它坐下，<b>按住左键别松手</b>——头上的圆环走满一圈就抱起来了。松手只会让圆环退一点，不会失败。</div>
          <i>5</i><div><b>护送</b>：按住左键朝指针走。它弓背炸毛时是要挣扎了，把指针移进<b>安抚圈</b>按住。</div>
          <i>6</i><div><b>交付</b>：走进猫屋的虚线区，松开鼠标就放下了。</div>
          <i>!</i><div>稳定度归零它会挣脱，但只会跑到附近，顺着脚印追回来就行。</div>
        </div>
        <div class="foot"><span class="sp"></span><button class="btn pri" id="mOk">知道了</button></div>
      </div>`;
    this.root.appendChild(w);
    this.modal = w;
    w.querySelector('#mOk')!.addEventListener('click', () => { this.closeModal(); onClose(); });
  }

  showSettle(data: {
    clock: string; time: number; delivered: number; escapes: number; inspected: number;
    rank: { key: string; name: string }; best: boolean; onRestart: () => void;
  }){
    this.closeModal();
    const mm = Math.floor(data.time / 60), ss = Math.floor(data.time % 60);
    const w = document.createElement('div');
    w.className = 'settle-wrap';
    w.innerHTML = `
      <div class="settle">
        <div>
          <h4>${data.clock} · <em>${data.delivered >= 4 ? '可以下班啦' : '还差一点'}</em></h4>
          <div class="sub">${data.delivered >= 4 ? '四只猫都在猫屋了，灯我关了。' : '还有猫没回家，别关灯。'}</div>
          <div class="row4">
            ${CATS.map(c => `
              <div class="b">
                <img src="${PORTRAIT[c.id]}">
                <span>${c.name}</span>
                <i>已回家</i>
              </div>`).join('')}
          </div>
          <div class="stats">
            <div class="s"><span>本局耗时</span><b>${mm}:${ss.toString().padStart(2, '0')}</b></div>
            <div class="s"><span>归位</span><b>${data.delivered} / 4</b></div>
            <div class="s"><span>被抓脱</span><b>${data.escapes}</b></div>
            <div class="s"><span>翻过的藏身点</span><b>${data.inspected}</b></div>
          </div>
        </div>
        <div class="rank">
          <div class="score">${data.rank.key} <em>${data.rank.name}</em></div>
          <div class="quote">${quoteFor(data)}</div>
          <div class="btns">
            <button class="btn pri" id="sAgain">再来一局</button>
            <button class="btn" id="sClose">看看猫屋</button>
          </div>
        </div>
      </div>`;
    this.root.appendChild(w);
    this.modal = w;
    w.querySelector('#sAgain')!.addEventListener('click', () => { this.closeModal(); data.onRestart(); });
    w.querySelector('#sClose')!.addEventListener('click', () => this.closeModal());
  }
}

function inDeliv(s: Session){
  const p = s.player;
  return p.x >= 31 && p.x <= 35 && p.y >= 15.3 && p.y <= 17.5;
}

function quoteFor(d: { escapes: number; time: number; delivered: number }){
  if (d.delivered < 4) return '"下次记得先看探测器。<br>猫不会怪你，但会记住。"';
  if (d.escapes === 0) return '"一次都没被挣脱。<br>你比猫还了解猫。"';
  if (d.escapes >= 3) return '"猫跑了三次，你追了三次。<br>这就是双向下班。"';
  if (d.time < 150) return '"六分钟搞定四只猫。<br>你是不是提前踩过点？"';
  return '"你比保安还熟这层楼的角落。<br>明天记得早点来，元宝又在会议桌上睡着了。"';
}
