// WebAudio harbour sounds, all synthesized: granite rumble while a stone
// runs, the clack of a take-out, broom swish, and a soft chime when the
// end is scored. No audio files, nothing fetched.

export class HarbourSound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rumbleGain = null;
    this.swishGain = null;
  }

  ensure() {
    if (this.ctx || typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const noise = this.noiseBuffer();
    // Stone rumble: looped brown-ish noise through a low filter.
    const rumble = this.ctx.createBufferSource();
    rumble.buffer = noise;
    rumble.loop = true;
    const rumbleFilter = this.ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.value = 240;
    this.rumbleGain = this.ctx.createGain();
    this.rumbleGain.gain.value = 0;
    rumble.connect(rumbleFilter).connect(this.rumbleGain).connect(this.ctx.destination);
    rumble.start();
    // Broom swish: brighter noise, gain follows sweeping.
    const swish = this.ctx.createBufferSource();
    swish.buffer = noise;
    swish.loop = true;
    swish.playbackRate.value = 1.7;
    const swishFilter = this.ctx.createBiquadFilter();
    swishFilter.type = 'bandpass';
    swishFilter.frequency.value = 1800;
    swishFilter.Q.value = 0.7;
    this.swishGain = this.ctx.createGain();
    this.swishGain.gain.value = 0;
    swish.connect(swishFilter).connect(this.swishGain).connect(this.ctx.destination);
    swish.start();
  }

  noiseBuffer() {
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 3.2;
    }
    return buffer;
  }

  setRunning(speed, sweeping) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rumble = this.muted ? 0 : Math.min(0.16, speed * 0.045);
    const swish = this.muted || !sweeping ? 0 : 0.05;
    this.rumbleGain.gain.setTargetAtTime(rumble, t, 0.08);
    this.swishGain.gain.setTargetAtTime(swish, t, 0.05);
  }

  clack(strength) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1900 + strength * 700, t);
    osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(Math.min(0.32, 0.08 + strength * 0.22), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  chime(good) {
    if (!this.ctx || this.muted) return;
    const notes = good ? [659, 880, 1318] : [440, 349];
    notes.forEach((freq, i) => {
      const t = this.ctx.currentTime + i * 0.13;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.setRunning(0, false);
    return this.muted;
  }
}
