/* =========================================================
   PATTERN REACTOR — Procedural Web Audio Synthesizer & Music
   ========================================================= */
(function (global) {
  'use strict';

  class ReactorAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.musicGain = null;

      this.enabled = true; // Master sound ON/OFF
      this.musicEnabled = true;
      this.sfxEnabled = true;
      this.volume = 0.7;
      this.musicVolume = 0.65;
      this.sfxVolume = 0.85;

      this.musicNodes = null;
      this.arpTimer = null;
      this.arpStep = 0;
      this.musicPaused = false;
      this.musicWanted = false;
      this.lastWarningTime = 0;
    }

    init() {
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return false;
          this.ctx = new AudioCtx();

          this.masterGain = this.ctx.createGain();
          this.sfxGain = this.ctx.createGain();
          this.musicGain = this.ctx.createGain();

          this.sfxGain.connect(this.masterGain);
          this.musicGain.connect(this.masterGain);
          this.masterGain.connect(this.ctx.destination);
          this.updateGains();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      } catch (_) {
        return false;
      }
    }

    updateGains() {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const masterVal = this.enabled ? Math.max(0.0001, this.volume) : 0.0001;
      const sfxVal = this.enabled && this.sfxEnabled ? Math.max(0.0001, this.sfxVolume) : 0.0001;
      const musicTarget = this.enabled && this.musicEnabled && !this.musicPaused
        ? Math.max(0.0001, this.musicVolume)
        : 0.0001;

      try {
        this.masterGain.gain.setTargetAtTime(masterVal, now, 0.03);
        this.sfxGain.gain.setTargetAtTime(sfxVal, now, 0.02);
        this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.08);
      } catch (_) {}
    }

    applySettings({ soundEnabled, musicEnabled, sfxEnabled, volume, musicVolume, sfxVolume }) {
      if (typeof soundEnabled === 'boolean') this.enabled = soundEnabled;
      if (typeof musicEnabled === 'boolean') this.musicEnabled = musicEnabled;
      if (typeof sfxEnabled === 'boolean') this.sfxEnabled = sfxEnabled;
      if (typeof volume === 'number' && !Number.isNaN(volume)) {
        this.volume = Math.max(0, Math.min(1, volume));
      }
      if (typeof musicVolume === 'number' && !Number.isNaN(musicVolume)) {
        this.musicVolume = Math.max(0, Math.min(1, musicVolume));
      }
      if (typeof sfxVolume === 'number' && !Number.isNaN(sfxVolume)) {
        this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
      }

      if (!this.enabled || !this.musicEnabled) {
        this.stopMusic(false);
      } else if (this.musicWanted && !this.musicNodes) {
        this.startMusic();
      }
      this.updateGains();
    }

    setEnabled(val) {
      this.applySettings({ soundEnabled: Boolean(val) });
    }

    // ==================== AMBIENT BACKGROUND MUSIC ====================
    startMusic() {
      this.musicWanted = true;
      this.musicPaused = false;
      if (!this.enabled || !this.musicEnabled) return;
      if (!this.init() || !this.ctx) return;

      if (this.musicNodes) {
        this.updateGains();
        return;
      }

      try {
        const now = this.ctx.currentTime;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        const padGain = this.ctx.createGain();

        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(55, now); // A1

        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(110.2, now); // A2 slight detune

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(210, now);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.35, now);
        lfoGain.gain.setValueAtTime(48, now);

        padGain.gain.setValueAtTime(0.001, now);
        padGain.gain.exponentialRampToValueAtTime(0.055, now + 0.7);

        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(padGain);
        padGain.connect(this.musicGain);

        osc1.start(now);
        osc2.start(now);
        lfo.start(now);

        this.musicNodes = { osc1, osc2, lfo, padGain };
        this.updateGains();

        // Subtle futuristic ambient pulse notes (A minor pentatonic)
        const scale = [220, 261.63, 329.63, 392.0, 440, 329.63, 261.63, 196.0];
        this.arpTimer = setInterval(() => {
          if (!this.ctx || this.ctx.state !== 'running') return;
          if (!this.enabled || !this.musicEnabled || this.musicPaused || document.hidden) return;
          const freq = scale[this.arpStep % scale.length];
          this.arpStep++;
          this.playMusicNote(freq, 0.42, 0.032);
        }, 620);
      } catch (_) {}
    }

    playMusicNote(freq, duration, volume) {
      if (!this.ctx || !this.musicGain) return;
      try {
        const start = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0005, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(start);
        osc.stop(start + duration + 0.03);
      } catch (_) {}
    }

    setMusicPaused(paused) {
      this.musicPaused = Boolean(paused);
      this.updateGains();
    }

    stopMusic(clearWanted = true) {
      if (clearWanted) this.musicWanted = false;
      if (this.arpTimer) {
        clearInterval(this.arpTimer);
        this.arpTimer = null;
      }
      if (!this.musicNodes || !this.ctx) {
        this.musicNodes = null;
        return;
      }
      try {
        const now = this.ctx.currentTime;
        const { osc1, osc2, lfo, padGain } = this.musicNodes;
        padGain.gain.cancelScheduledValues(now);
        padGain.gain.setValueAtTime(Math.max(padGain.gain.value, 0.001), now);
        padGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        setTimeout(() => {
          try {
            osc1.stop();
            osc2.stop();
            lfo.stop();
          } catch (_) {}
        }, 240);
      } catch (_) {}
      this.musicNodes = null;
    }

    // Backwards-compatible aliases
    startHum() {
      this.startMusic();
    }

    stopHum() {
      this.stopMusic();
    }

    // ==================== SOUND EFFECTS ====================
    playTone(freq, duration, type = 'sine', volume = 0.14, delay = 0, slideTo = null) {
      if (!this.enabled || !this.sfxEnabled) return;
      if (!this.init() || !this.ctx || !this.sfxGain) return;

      try {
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
        gain.connect(this.sfxGain);

        osc.start(start);
        osc.stop(start + duration + 0.02);
      } catch (_) {}
    }

    playClick() {
      this.playTone(760, 0.055, 'triangle', 0.1, 0, 1080);
    }

    playGameStart() {
      this.playTone(260, 0.18, 'triangle', 0.12, 0, 520);
      this.playTone(520, 0.22, 'sine', 0.14, 0.08, 780);
    }

    playTileSelect() {
      this.playTone(620, 0.045, 'sine', 0.075, 0, 740);
    }

    playPause() {
      this.playTone(520, 0.14, 'sine', 0.11, 0, 280);
    }

    playResume() {
      this.playTone(300, 0.14, 'sine', 0.11, 0, 560);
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

    playVictory() {
      this.stopMusic();
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.28, 'triangle', 0.16, idx * 0.09);
      });
    }

    playMeltdown() {
      this.stopMusic();
      this.playTone(280, 0.55, 'sawtooth', 0.18, 0, 48);
      this.playTone(180, 0.75, 'square', 0.15, 0.15, 36);
    }
  }

  global.ReactorAudio = new ReactorAudio();
})(window);
