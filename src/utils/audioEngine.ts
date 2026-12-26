/**
 * Web Audio 实时分层圣诞声景引擎（零外部音频文件依赖）：
 * - 音乐八音盒 + 冬夜雪风底噪（支持门外低通闷音 <-> 推门清晰暖声无缝过渡）
 * - 材质感知脚步声（雪地咯吱声 / 鹅卵石石板清脆脚步声）
 * - 教堂铜钟多泛音回音钟声（整点/点击敲响）
 * - 推门清脆铜门铃、扭蛋机机械声、盲盒开盒欢呼、购买/吃喝/烟花音效
 * - 一键总静音开关
 */

const MELODY_NOTES: { freq: number; dur: number }[] = [
  { freq: 392.0, dur: 0.42 },
  { freq: 523.25, dur: 0.42 },
  { freq: 523.25, dur: 0.22 },
  { freq: 587.33, dur: 0.22 },
  { freq: 523.25, dur: 0.22 },
  { freq: 493.88, dur: 0.22 },
  { freq: 440.0, dur: 0.42 },
  { freq: 440.0, dur: 0.42 },
  { freq: 440.0, dur: 0.42 },
  { freq: 587.33, dur: 0.42 },
  { freq: 587.33, dur: 0.22 },
  { freq: 659.25, dur: 0.22 },
  { freq: 587.33, dur: 0.22 },
  { freq: 523.25, dur: 0.22 },
  { freq: 493.88, dur: 0.42 },
  { freq: 392.0, dur: 0.42 },
  { freq: 392.0, dur: 0.42 },
  { freq: 659.25, dur: 0.42 },
  { freq: 659.25, dur: 0.22 },
  { freq: 698.46, dur: 0.22 },
  { freq: 659.25, dur: 0.22 },
  { freq: 587.33, dur: 0.22 },
  { freq: 523.25, dur: 0.42 },
  { freq: 440.0, dur: 0.42 },
  { freq: 392.0, dur: 0.22 },
  { freq: 392.0, dur: 0.22 },
  { freq: 440.0, dur: 0.42 },
  { freq: 587.33, dur: 0.42 },
  { freq: 493.88, dur: 0.42 },
  { freq: 523.25, dur: 0.92 },
  { freq: 659.25, dur: 0.34 },
  { freq: 659.25, dur: 0.34 },
  { freq: 659.25, dur: 0.68 },
  { freq: 659.25, dur: 0.34 },
  { freq: 659.25, dur: 0.34 },
  { freq: 659.25, dur: 0.68 },
  { freq: 659.25, dur: 0.34 },
  { freq: 783.99, dur: 0.34 },
  { freq: 523.25, dur: 0.48 },
  { freq: 587.33, dur: 0.22 },
  { freq: 659.25, dur: 0.96 },
];

class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private musicTimer: number | null = null;
  private noteIdx = 0;
  private musicOn = false;
  private masterMuted = false;
  private indoorMode = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.masterMuted ? 0.0001 : 0.68;
    master.connect(ctx.destination);
    this.masterGain = master;

    // 温暖教堂混响延迟总线
    const reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.4;
    const delayL = ctx.createDelay(0.8);
    const delayR = ctx.createDelay(0.8);
    delayL.delayTime.value = 0.28;
    delayR.delayTime.value = 0.43;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2400;
    const fb = ctx.createGain();
    fb.gain.value = 0.35;

    reverbSend.connect(delayL);
    reverbSend.connect(delayR);
    delayL.connect(damp);
    delayR.connect(damp);
    damp.connect(fb);
    fb.connect(delayL);
    damp.connect(master);

    // 室内/门外动态低通滤波器：门外偏柔和低通闷音（1350Hz），推门入店瞬间打开至清晰暖声（11000Hz）
    const musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = this.indoorMode ? 11000 : 1450;
    musicFilter.Q.value = 0.65;
    musicFilter.connect(master);
    musicFilter.connect(reverbSend);
    this.musicFilter = musicFilter;

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0;
    this.musicBus.connect(musicFilter);

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.68;
    this.sfxBus.connect(master);
    this.sfxBus.connect(reverbSend);

    this.ambientBus = ctx.createGain();
    this.ambientBus.gain.value = 0;
    this.ambientBus.connect(master);

    // 柔和冬夜微风雪景底噪
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.985 + white * 0.015;
      data[i] = last * 3.8;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 340;
    bp.Q.value = 1.3;
    noise.connect(bp);
    bp.connect(this.ambientBus);
    noise.start();

    return ctx;
  }

  private playCelestaNote(freq: number, dur: number, gainPeak = 0.14, bus?: GainNode | null) {
    const ctx = this.ctx;
    const target = bus ?? this.musicBus;
    if (!ctx || !target || this.masterMuted) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overGain = ctx.createGain();
    overGain.gain.value = 0.22;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gainPeak, now + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.28, dur * 1.65));

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(target);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + Math.max(0.35, dur * 1.75));
    overtone.stop(now + Math.max(0.35, dur * 1.75));
  }

  private scheduleNextNote = () => {
    if (!this.musicOn || !this.ctx) return;
    const note = MELODY_NOTES[this.noteIdx % MELODY_NOTES.length];
    this.noteIdx++;
    this.playCelestaNote(note.freq, note.dur, 0.14, this.musicBus);
    if (this.noteIdx % 4 === 1) {
      this.playCelestaNote(note.freq * 0.5, note.dur * 2.1, 0.06, this.musicBus);
    }
    this.musicTimer = window.setTimeout(this.scheduleNextNote, note.dur * 1000);
  };

  setMusicEnabled(enabled: boolean) {
    this.musicOn = enabled;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicBus || !this.ambientBus) return;
    const now = ctx.currentTime;
    if (enabled) {
      this.musicBus.gain.setTargetAtTime(this.indoorMode ? 0.42 : 0.3, now, 0.32);
      this.ambientBus.gain.setTargetAtTime(this.indoorMode ? 0.01 : 0.045, now, 0.45);
      if (this.musicTimer === null) this.scheduleNextNote();
    } else {
      this.musicBus.gain.setTargetAtTime(0.0001, now, 0.22);
      this.ambientBus.gain.setTargetAtTime(0.0001, now, 0.25);
      if (this.musicTimer !== null) {
        window.clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
    }
  }

  setMasterMuted(muted: boolean) {
    this.masterMuted = muted;
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.68, this.ctx.currentTime, 0.08);
  }

  isMasterMuted(): boolean {
    return this.masterMuted;
  }

  /**
   * 实时切换门外低通闷音 <-> 推门进入 3D 室内后的清晰暖声（同时压低室外雪风）
   */
  setIndoorAcoustic(indoor: boolean, playDoorChime = false) {
    this.indoorMode = indoor;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.musicFilter) {
      this.musicFilter.frequency.setTargetAtTime(indoor ? 11500 : 1450, now, 0.22);
    }
    if (this.musicBus && this.musicOn) {
      this.musicBus.gain.setTargetAtTime(indoor ? 0.44 : 0.3, now, 0.25);
    }
    if (this.ambientBus && this.musicOn) {
      this.ambientBus.gain.setTargetAtTime(indoor ? 0.008 : 0.045, now, 0.3);
    }
    if (playDoorChime) {
      this.playShopDoorBell();
    }
  }

  /** 小店推门清脆黄铜风铃声 */
  playShopDoorBell() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    [1567.98, 2093.0, 2637.02].forEach((freq, i) => {
      window.setTimeout(() => this.playCelestaNote(freq, 0.38, 0.14, this.sfxBus), i * 75);
    });
  }

  /** 材质感知脚步声：snow（松软咯吱踩雪声）vs stone（清脆湿润鹅卵石板声） */
  playFootstep(surface: 'snow' | 'stone') {
    if (this.masterMuted || !this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (surface === 'snow') {
      const len = Math.floor(ctx.sampleRate * 0.11);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin(t * 28));
        ch[i] = (Math.random() * 2 - 1) * env * 0.22;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1450 + Math.random() * 420;
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxBus);
      src.start(now);
    } else {
      // 清脆鹅卵石板轻踏声
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const base = 185 + Math.random() * 55;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  }

  /** 教堂钟楼多泛音大铜钟声（浑厚金属钟鸣 + 教堂长混响回音） */
  playChurchBell() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    // 真实教堂青铜钟泛音比（Hum 0.5, Prime 1.0, Minor Third 1.188, Fifth 1.5, Nominal 2.0, Superquint 3.0）
    const base = 220;
    const partials = [
      { ratio: 0.5, gain: 0.16, decay: 3.4 },
      { ratio: 1.0, gain: 0.22, decay: 2.9 },
      { ratio: 1.188, gain: 0.13, decay: 2.3 },
      { ratio: 1.5, gain: 0.09, decay: 1.8 },
      { ratio: 2.0, gain: 0.14, decay: 1.6 },
      { ratio: 3.01, gain: 0.06, decay: 1.1 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * p.ratio, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(p.gain, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(g);
      g.connect(this.sfxBus!);
      osc.start(now);
      osc.stop(now + p.decay + 0.08);
    });
  }

  playGashaponCrank() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    [340, 420, 520, 880, 1174.66].forEach((f, i) => {
      window.setTimeout(() => this.playCelestaNote(f, 0.2, 0.12, this.sfxBus), i * 65);
    });
  }

  playBlindBoxOpen() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      window.setTimeout(() => this.playCelestaNote(f, 0.45, 0.15, this.sfxBus), i * 75);
    });
  }

  playCandleLight() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playCelestaNote(880, 0.28, 0.12, this.sfxBus);
    window.setTimeout(() => this.playCelestaNote(1174.66, 0.34, 0.12, this.sfxBus), 65);
  }

  /** 环树圣诞蒸汽小火车鸣笛音效（双音怀旧气笛 + 清脆上行魔法星浪和弦） */
  playTrainWhistle() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    // 复古蒸汽机车双音气笛（呜—呜——）
    [
      { start: 0, dur: 0.32 },
      { start: 0.4, dur: 0.68 },
    ].forEach((blast) => {
      [587.33, 739.99, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + blast.start);
        osc.frequency.linearRampToValueAtTime(freq * 0.985, now + blast.start + blast.dur);
        const peak = idx === 0 ? 0.09 : 0.06;
        g.gain.setValueAtTime(0.0001, now + blast.start);
        g.gain.exponentialRampToValueAtTime(peak, now + blast.start + 0.04);
        g.gain.setValueAtTime(peak * 0.85, now + blast.start + blast.dur - 0.1);
        g.gain.exponentialRampToValueAtTime(0.0001, now + blast.start + blast.dur);
        osc.connect(g);
        g.connect(this.sfxBus!);
        osc.start(now + blast.start);
        osc.stop(now + blast.start + blast.dur + 0.05);
      });
    });
  }

  /** 圣诞树螺旋星光波浪升腾音效 */
  playTreeLightWave() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
    scale.forEach((f, i) => {
      window.setTimeout(() => this.playCelestaNote(f, 0.55, 0.12, this.sfxBus), i * 85);
    });
  }

  playSealOpen() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      window.setTimeout(() => this.playCelestaNote(f, 0.55, 0.16, this.sfxBus), idx * 95);
    });
  }

  playLanternRelease() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    [440, 554.37, 659.25, 880, 1108.73].forEach((f, idx) => {
      window.setTimeout(() => this.playCelestaNote(f, 0.65, 0.14, this.sfxBus), idx * 75);
    });
  }

  playSwitchChime() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playCelestaNote(783.99, 0.32, 0.13, this.sfxBus);
    window.setTimeout(() => this.playCelestaNote(1046.5, 0.4, 0.12, this.sfxBus), 70);
  }

  playHeartReveal() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    [587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
      window.setTimeout(() => this.playCelestaNote(f, 0.58, 0.15, this.sfxBus), idx * 85);
    });
  }

  playPostcardSnap() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playCelestaNote(1318.5, 0.25, 0.16, this.sfxBus);
  }

  playPurchase() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playCelestaNote(987.77, 0.18, 0.14, this.sfxBus);
    window.setTimeout(() => this.playCelestaNote(1318.51, 0.32, 0.16, this.sfxBus), 85);
  }

  playEatOrDrink() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      window.setTimeout(() => this.playCelestaNote(f, 0.24, 0.13, this.sfxBus), idx * 70);
    });
  }

  playNpcTalk() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const base = 620 + Math.random() * 140;
    this.playCelestaNote(base, 0.16, 0.11, this.sfxBus);
    window.setTimeout(() => this.playCelestaNote(base * 1.25, 0.2, 0.1, this.sfxBus), 65);
  }

  playFireworkBurst() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.34);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.4);

    const sparkLen = Math.floor(ctx.sampleRate * 0.48);
    const buf = ctx.createBuffer(1, sparkLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < sparkLen; i++) {
      const env = Math.pow(1 - i / sparkLen, 2.2);
      ch[i] = (Math.random() * 2 - 1) * env * 0.35;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2800;
    hp.Q.value = 0.9;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.16, now + 0.03);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(this.sfxBus);
    noise.start(now + 0.02);

    [1174.66, 1567.98, 2093.0].forEach((f, i) => {
      window.setTimeout(() => this.playCelestaNote(f, 0.3, 0.07, this.sfxBus), 40 + i * 55);
    });
  }

  /** 走过覆雪矮灌木/彩球挂饰时的松枝轻颤与雪粒沙沙微声 */
  playBrushRustle() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env * 0.22;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850 + Math.random() * 500;
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(now);
  }

  /** 路灯走近感应逐盏点亮时的温柔铃音 */
  playLampSparkle() {
    if (this.masterMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [1046.5, 1174.66, 1318.51, 1567.98];
    const f = notes[Math.floor(Math.random() * notes.length)];
    this.playCelestaNote(f, 0.28, 0.055, this.sfxBus);
  }
}

export const audioEngine = new ChristmasAudioEngine();
