/* =========================================================
   PATTERN REACTOR — Procedural Web Audio Synthesizer
   ========================================================= */
(function (global) {
  'use strict';

  class ReactorAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.humNodes = null;
      this.humGain = null;
      this.lastWarningTime = 0;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setEnabled(val) {
      this.enabled = Boolean(val);
      if (!this.enabled) {
        this.stopHum();
      } else {
        this.init();
      }
    }

    startHum() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx || this.humNodes) return;

      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const masterGain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(52, now);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(104.5, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(190, now);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(1.8, now);
      lfoGain.gain.setValueAtTime(35, now);

      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.exponentialRampToValueAtTime(0.045, now + 0.6);

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(this.ctx.destination);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);

      this.humGain = masterGain;
      this.humNodes = { osc1, osc2, lfo };
    }

    stopHum() {
      if (!this.humNodes || !this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        this.humGain.gain.cancelScheduledValues(now);
        this.humGain.gain.setValueAtTime(Math.max(this.humGain.gain.value, 0.001), now);
        this.humGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        const nodes = this.humNodes;
        setTimeout(() => {
          try {
            nodes.osc1.stop();
            nodes.osc2.stop();
            nodes.lfo.stop();
          } catch (_) {}
        }, 220);
      } catch (_) {}
      this.humNodes = null;
      this.humGain = null;
    }

    playTone(freq, duration, type = 'sine', volume = 0.14, delay = 0, slideTo = null) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;

      const start = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
      }

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    playClick() {
      this.playTone(760, 0.055, 'triangle', 0.09, 0, 1080);
    }

    playCorrect() {
      this.playTone(523.25, 0.12, 'sine', 0.14, 0);
      this.playTone(659.25, 0.14, 'sine', 0.14, 0.07);
      this.playTone(783.99, 0.22, 'triangle', 0.15, 0.14);
    }

    playIncorrect() {
      this.playTone(210, 0.18, 'sawtooth', 0.14, 0, 140);
      this.playTone(155, 0.24, 'sawtooth', 0.13, 0.1, 95);
    }

    playHazardHit() {
      this.playTone(320, 0.12, 'square', 0.12, 0, 110);
    }

    playWarning() {
      const nowMs = performance.now();
      if (nowMs - this.lastWarningTime < 1100) return;
      this.lastWarningTime = nowMs;
      this.playTone(880, 0.14, 'square', 0.08, 0, 660);
    }

    playLevelComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.22, 'triangle', 0.15, idx * 0.09);
      });
    }

    playMeltdown() {
      this.stopHum();
      this.playTone(280, 0.55, 'sawtooth', 0.18, 0, 48);
      this.playTone(180, 0.75, 'square', 0.15, 0.15, 36);
    }
  }

  global.ReactorAudio = new ReactorAudio();
})(window);
