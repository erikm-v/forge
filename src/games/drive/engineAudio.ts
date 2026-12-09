import { Platform } from 'react-native';

type Ctx = AudioContext;

/** Procedural engine sound (web only). Native builds stay silent. */
export class EngineAudio {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private oscs: OscillatorNode[] = [];
  private starterGain: GainNode | null = null;
  private starterLfo: OscillatorNode | null = null;
  private noise: AudioBuffer | null = null;
  muted = false;

  get available() {
    return Platform.OS === 'web' && typeof window !== 'undefined' && !!(window.AudioContext || (window as any).webkitAudioContext);
  }

  ensure() {
    if (!this.available || this.ctx) {
      this.ctx?.resume().catch(() => undefined);
      return;
    }
    const AC: typeof AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AC();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(ctx.destination);

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 400;
    this.filter.Q.value = 4;
    this.filter.connect(this.master);

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineGain.connect(this.filter);

    const mk = (type: OscillatorType, gain: number) => {
      const o = ctx.createOscillator();
      o.type = type;
      const g = ctx.createGain();
      g.gain.value = gain;
      o.connect(g).connect(this.engineGain!);
      o.start();
      this.oscs.push(o);
    };
    mk('sawtooth', 0.6);
    mk('square', 0.25);
    mk('sawtooth', 0.35);

    // Starter motor: whine amplitude-modulated by compression strokes
    const starter = ctx.createOscillator();
    starter.type = 'sawtooth';
    starter.frequency.value = 140;
    this.starterGain = ctx.createGain();
    this.starterGain.gain.value = 0;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 9;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0;
    lfo.connect(lfoGain).connect(this.starterGain.gain);
    starter.connect(this.starterGain).connect(this.master);
    starter.start();
    lfo.start();
    this.starterLfo = lfo;
    (this as any)._lfoGain = lfoGain;

    const len = ctx.sampleRate * 0.4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noise = buf;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.05);
  }

  update(rpm: number, throttle: number, running: boolean, cranking: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.engineGain || !this.filter) return;
    const now = ctx.currentTime;
    const fire = Math.max(1, (rpm / 60) * 2);
    this.oscs[0].frequency.setTargetAtTime(fire, now, 0.02);
    this.oscs[1].frequency.setTargetAtTime(fire * 2.01, now, 0.02);
    this.oscs[2].frequency.setTargetAtTime(fire * 0.5, now, 0.02);
    const spinning = rpm > 60;
    const vol = running ? 0.22 + throttle * 0.35 : spinning ? Math.min(0.2, rpm / 2500) : 0;
    this.engineGain.gain.setTargetAtTime(vol, now, running ? 0.04 : 0.12);
    this.filter.frequency.setTargetAtTime(180 + rpm * 0.22 + throttle * 1600, now, 0.05);

    if (this.starterGain) {
      const lfoGain = (this as any)._lfoGain as GainNode;
      const on = cranking ? 0.08 : 0;
      this.starterGain.gain.setTargetAtTime(on, now, 0.03);
      lfoGain.gain.setTargetAtTime(on, now, 0.03);
    }
  }

  burst(kind: 'grind' | 'stall' | 'clunk') {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.master) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = kind === 'grind' ? 2600 : kind === 'stall' ? 180 : 500;
    bp.Q.value = kind === 'grind' ? 3 : 1;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    const peak = kind === 'grind' ? 0.5 : 0.7;
    g.gain.setValueAtTime(peak, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'grind' ? 0.35 : 0.25));
    src.connect(bp).connect(g).connect(this.master);
    src.start();
    src.stop(now + 0.4);
  }

  dispose() {
    this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.oscs = [];
    this.starterLfo = null;
  }
}
