/**
 * THE BACKROOMS // TGA-GRADE WWISE-STYLE SPATIAL ADAPTIVE AUDIO ENGINE
 * Decodes 22 studio-mastered CoreAudio AAC stems from window.BACKROOMS_AUDIO_BANK (zero-CORS),
 * mixes vertical multi-track scores, real HRTF 3D binaural whispers & footsteps,
 * acoustic occlusion filtering, and non-repeating randomized orchestral/waterphone scares.
 */
(function (global) {
  'use strict';

  class TGASpatialAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.scoreBus = null;
      this.occlusionFilter = null;
      this.sfxBus = null;
      this.convolver = null;
      this.reverbSend = null;
      this.reverbReturn = null;

      this.buffers = new Map();
      this.decodingPromise = null;
      this.ready = false;
      this.muted = false;

      this.currentLevel = null;
      this.activeScoreSources = [];
      this.poolLayerGains = [null, null, null];
      this.poolLockedCount = 0;
      this.rainGainNode = null;
      this.tensionSource = null;
      this.tensionGain = null;
      this.dripTimer = null;
      this.uvBuzzOsc = null;
      this.uvBuzzGain = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return this.decodingPromise || Promise.resolve(true);
      }

      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return Promise.resolve(false);

      try {
        this.ctx = new AudioCtx();

        // Mastering Chain: Soft Glue Compressor + Master Gain
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -9;
        comp.knee.value = 10;
        comp.ratio.value = 6;
        comp.attack.value = 0.004;
        comp.release.value = 0.18;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.88;
        this.masterGain.connect(comp);
        comp.connect(this.ctx.destination);

        // Score Bus -> Dynamic Acoustic Occlusion Filter -> Master
        this.scoreBus = this.ctx.createGain();
        this.scoreBus.gain.value = 0.85;
        this.occlusionFilter = this.ctx.createBiquadFilter();
        this.occlusionFilter.type = 'lowpass';
        this.occlusionFilter.frequency.value = 18000;
        this.occlusionFilter.Q.value = 0.7;
        this.scoreBus.connect(this.occlusionFilter);
        this.occlusionFilter.connect(this.masterGain);

        // SFX & 3D Spatial Bus
        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = 0.95;
        this.sfxBus.connect(this.masterGain);

        // Spatial Convolution Reverb Tail
        this.convolver = this.ctx.createConvolver();
        this.convolver.buffer = this._buildImpulse(2.4, 2.6, 0.7);
        this.reverbSend = this.ctx.createGain();
        this.reverbSend.gain.value = 0.34;
        this.reverbReturn = this.ctx.createGain();
        this.reverbReturn.gain.value = 0.42;
        this.reverbSend.connect(this.convolver);
        this.convolver.connect(this.reverbReturn);
        this.reverbReturn.connect(this.masterGain);

        // Subtle UV 365nm Lamp Hum (only active when UV mode toggled ON)
        this.uvBuzzOsc = this.ctx.createOscillator();
        this.uvBuzzGain = this.ctx.createGain();
        const uvFlt = this.ctx.createBiquadFilter();
        uvFlt.type = 'bandpass';
        uvFlt.frequency.value = 420;
        uvFlt.Q.value = 3.0;
        this.uvBuzzOsc.type = 'triangle';
        this.uvBuzzOsc.frequency.value = 210;
        this.uvBuzzGain.gain.value = 0.0001;
        this.uvBuzzOsc.connect(uvFlt);
        uvFlt.connect(this.uvBuzzGain);
        this.uvBuzzGain.connect(this.sfxBus);
        this.uvBuzzOsc.start();

        // Set 3D HRTF Listener orientation (facing -Z, up +Y)
        if (this.ctx.listener) {
          if (this.ctx.listener.positionX) {
            this.ctx.listener.positionX.value = 0;
            this.ctx.listener.positionY.value = 0;
            this.ctx.listener.positionZ.value = 0;
            this.ctx.listener.forwardX.value = 0;
            this.ctx.listener.forwardY.value = 0;
            this.ctx.listener.forwardZ.value = -1;
            this.ctx.listener.upX.value = 0;
            this.ctx.listener.upY.value = 1;
            this.ctx.listener.upZ.value = 0;
          }
        }

        if (global.BACKROOMS_AUDIO_BANK) {
          this.decodingPromise = this._decodeAudioBank();
          return this.decodingPromise;
        }
        return Promise.resolve(true);
      } catch (_) {
        return Promise.resolve(false);
      }
    }

    /** Called automatically when async audio_bank.js finishes downloading over mobile networks */
    onBankReady() {
      if (!this.ctx || this.ready || this.decodingPromise) return;
      if (global.BACKROOMS_AUDIO_BANK) {
        this.decodingPromise = this._decodeAudioBank();
      }
    }

    _buildImpulse(dur, decay, damp) {
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, decay);
          const n = (Math.random() * 2 - 1) * env;
          lp = lp * (1 - damp) + n * damp;
          d[i] = lp * 0.65;
        }
      }
      return buf;
    }

    async _decodeAudioBank() {
      const bank = global.BACKROOMS_AUDIO_BANK;
      if (!bank || !this.ctx) return false;
      const entries = Object.entries(bank);
      await Promise.all(
        entries.map(async ([key, b64]) => {
          try {
            const bin = atob(b64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            const decoded = await this.ctx.decodeAudioData(bytes.buffer.slice(0));
            this.buffers.set(key, decoded);
          } catch (_) {
            // Silently tolerate individual decode failure without blocking others
          }
        })
      );
      this.ready = true;
      if (this.currentLevel) {
        this.setLevel(this.currentLevel, true);
      }
      return true;
    }

    toggleMute() {
      this.init();
      this.muted = !this.muted;
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.88, now, 0.08);
      }
      return this.muted;
    }

    isMuted() {
      return this.muted;
    }

    resumeIfSuspended() {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setUVMode(isUV) {
      if (!this.ctx || !this.uvBuzzGain) return;
      const now = this.ctx.currentTime;
      this.uvBuzzGain.gain.setTargetAtTime(isUV ? 0.018 : 0.0001, now, 0.08);
      this.playClick(isUV ? 760 : 420);
    }

    /** Acoustic Occlusion: 0 = wide open space, 1 = heavily muffled behind thick concrete/door */
    setOcclusion(amount) {
      if (!this.ctx || !this.occlusionFilter) return;
      const clamped = Math.max(0, Math.min(1, amount));
      const freq = 18000 * Math.pow(480 / 18000, clamped);
      this.occlusionFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.35);
    }

    setProximityTension(level, isDanger) {
      if (!this.ctx || !this.ready || this.muted) return;
      if (isDanger && level > 0.72 && Math.random() < 0.018) {
        // Subtle waterphone ghost harmonic shimmer when cursor touches lethal anomaly!
        this._playOneShot('foley_waterphone', {
          gain: 0.065 * level,
          rate: 0.65 + Math.random() * 0.25,
          pan: (Math.random() - 0.5) * 1.4,
          reverb: true,
        });
      }
    }

    _stopScoreSources() {
      if (this.dripTimer) {
        clearInterval(this.dripTimer);
        this.dripTimer = null;
      }
      const old = this.activeScoreSources.slice();
      this.activeScoreSources = [];
      this.poolLayerGains = [null, null, null];
      this.poolLockedCount = 0;
      this.rainGainNode = null;
      const now = this.ctx ? this.ctx.currentTime : 0;
      old.forEach(({ src, gain }) => {
        try {
          if (gain && this.ctx) {
            gain.gain.cancelScheduledValues(now);
            gain.gain.setTargetAtTime(0.0001, now, 0.28);
          }
          setTimeout(() => {
            try { src.stop(); } catch (_) {}
            try { src.disconnect(); } catch (_) {}
          }, 950);
        } catch (_) {}
      });
    }

    _startLoopStem(key, targetGain, rate, dest) {
      const buf = this.buffers.get(key);
      if (!buf || !this.ctx) return null;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.playbackRate.value = rate || 1.0;
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetGain, now + 1.15);
      src.connect(gain);
      gain.connect(dest || this.scoreBus);
      src.start(now);
      this.activeScoreSources.push({ src, gain, key });
      return gain;
    }

    setLevel(levelId, forceRestart) {
      if (!forceRestart && this.currentLevel === levelId && this.activeScoreSources.length > 0) {
        this._applyRoomOcclusionForScene(levelId);
        return;
      }
      this.currentLevel = levelId;
      if (!this.ctx || !this.ready) return;

      this._stopScoreSources();
      this._applyRoomOcclusionForScene(levelId);

      if (levelId === 'entry_atrium' || levelId === 'entry') {
        this._startLoopStem('score_frontrooms', 0.48, 1.0);
      } else if (levelId.startsWith('level0') || levelId.startsWith('l0_') || levelId.startsWith('manila')) {
        // The Caretaker decayed memory version of Frontrooms Grand Piano!
        this._startLoopStem('score_level0', levelId.startsWith('manila') ? 0.34 : 0.52, 1.0);
      } else if (levelId.startsWith('level1') || levelId.startsWith('l1_')) {
        this._startLoopStem('score_level1', 0.56, 1.0);
        // Subtle cavernous water drops in Level 1
        this.dripTimer = setInterval(() => {
          if (this.muted || !this.ctx || (!this.currentLevel.startsWith('level1') && !this.currentLevel.startsWith('l1_'))) return;
          if (Math.random() < 0.45) {
            this._playWaterDrip(820 + Math.random() * 620, 0.055, (Math.random() - 0.5) * 3.5);
          }
        }, 3200);
      } else if (levelId.startsWith('level2') || levelId.startsWith('l2_')) {
        this._startLoopStem('score_level2', 0.54, 1.0);
      } else if (levelId.startsWith('level4') || levelId.startsWith('l4_')) {
        this._startLoopStem('score_level4', 0.44, 1.0);
        this.rainGainNode = this._startLoopStem('foley_rain_window', 0.46, 1.0);
      } else if (levelId === 'the_end') {
        // -6.2 dB chilling vacuum silence: near-zero audio so every distant latch knock pierces your ear!
      } else if (levelId.startsWith('hub')) {
        this._startLoopStem('score_hub', 0.52, 1.0);
      } else if (levelId.startsWith('level37') || levelId.startsWith('l37_')) {
        // Vertical 3-layer synchronized Poolrooms Cathedral Score!
        const g1 = this._startLoopStem('score_pool_1', 0.46, 1.0);
        const g2 = this._startLoopStem('score_pool_2', 0.0001, 1.0);
        const g3 = this._startLoopStem('score_pool_3', 0.0001, 1.0);
        this.poolLayerGains = [g1, g2, g3];
        if (this.poolLockedCount > 0) {
          this.setPoolHarmony(this.poolLockedCount);
        }
      }
    }

    _applyRoomOcclusionForScene(sceneId) {
      if (sceneId.startsWith('manila')) {
        this.setOcclusion(0.68); // Warm thick-walled shelter behind Level 0 buzz
      } else if (sceneId === 'l2_valves' || sceneId === 'l1_crates' || sceneId === 'hub_door37') {
        this.setOcclusion(0.28); // Intimate focused macro acoustics
      } else if (sceneId === 'l4_corridor') {
        this.setOcclusion(0.36); // Rain slightly muffled inside concrete exit hall
      } else {
        this.setOcclusion(0.0);
      }
    }

    /** Dynamically swell Level 37 vertical choir/celesta layers as skylights lock in! */
    setPoolHarmony(lockedCount) {
      this.poolLockedCount = Math.max(0, Math.min(3, lockedCount || 0));
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const [, g2, g3] = this.poolLayerGains;
      if (g2) g2.gain.setTargetAtTime(this.poolLockedCount >= 1 ? 0.34 + this.poolLockedCount * 0.09 : 0.0001, now, 0.7);
      if (g3) g3.gain.setTargetAtTime(this.poolLockedCount >= 3 ? 0.54 : 0.0001, now, 1.1);
    }

    setSteamIntensity(norm) {
      // Modulates Level 2 score urgency subtly
      if (!this.ctx || !this.occlusionFilter) return;
      if (this.currentLevel && (this.currentLevel.startsWith('level2') || this.currentLevel.startsWith('l2_'))) {
        this.setOcclusion(Math.max(0, (1 - norm) * 0.25));
      }
    }

    /* ==================== TRUE 3D BINAURAL HRTF SPATIAL SOUND ==================== */

    _createHRTFPanner(x, y, z) {
      const p = this.ctx.createPanner();
      p.panningModel = 'HRTF';
      p.distanceModel = 'inverse';
      p.refDistance = 1.0;
      p.maxDistance = 18.0;
      p.rolloffFactor = 1.35;
      p.positionX.value = x;
      p.positionY.value = y;
      p.positionZ.value = z;
      return p;
    }

    /**
     * Hellblade / P.T. signature effect: real breathy reverse-reverb whisper circling behind your head!
     * angleDeg: -90 = left ear, 0 = front, +90 = right ear, 180 = directly behind neck
     */
    playSpatialWhisper(key, startAngleDeg, endAngleDeg, distMeters) {
      this.init();
      if (!this.ctx || !this.ready || this.muted) return;
      const buf = this.buffers.get(key);
      if (!buf) return;

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.94 + Math.random() * 0.1;

      const dist = distMeters || 1.1;
      const rad1 = (startAngleDeg * Math.PI) / 180;
      const rad2 = (endAngleDeg * Math.PI) / 180;
      const panner = this._createHRTFPanner(Math.sin(rad1) * dist, 0.05, -Math.cos(rad1) * dist);

      const gain = this.ctx.createGain();
      gain.gain.value = 0.72;

      src.connect(panner);
      panner.connect(gain);
      gain.connect(this.sfxBus);
      gain.connect(this.reverbSend);

      const now = this.ctx.currentTime;
      const dur = buf.duration / src.playbackRate.value;
      panner.positionX.linearRampToValueAtTime(Math.sin(rad2) * dist, now + dur);
      panner.positionZ.linearRampToValueAtTime(-Math.cos(rad2) * dist, now + dur);

      src.start(now);
    }

    /** Play wet concrete footstep at exact 3D coordinates (drives Level 1 sound-localization!) */
    playSpatialFootstep(xMeters, zMeters, gainScale) {
      this.init();
      if (!this.ctx || !this.ready || this.muted) return;
      const buf = this.buffers.get('foley_step_wet');
      if (!buf) return;

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.86 + Math.random() * 0.24;

      const panner = this._createHRTFPanner(xMeters, -0.6, zMeters);
      const gain = this.ctx.createGain();
      gain.gain.value = gainScale || 0.9;

      src.connect(panner);
      panner.connect(gain);
      gain.connect(this.sfxBus);
      gain.connect(this.reverbSend);
      src.start(this.ctx.currentTime);
    }

    /** Play hollow wooden latch knock in 3D space (used in The End -6.2 dB escape!) */
    playSpatialKnock(xMeters, zMeters) {
      this.init();
      if (!this.ctx || !this.ready || this.muted) return;
      const buf = this.buffers.get('foley_door_latch');
      if (!buf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.92 + Math.random() * 0.14;
      const panner = this._createHRTFPanner(xMeters || 2.8, 0, zMeters || -1.2);
      const gain = this.ctx.createGain();
      gain.gain.value = 0.78;
      src.connect(panner);
      panner.connect(gain);
      gain.connect(this.sfxBus);
      src.start(this.ctx.currentTime);
    }

    /* ==================== NON-REPEATING TGA JUMPSCARE DIRECTOR ==================== */

    playJumpscare(variant) {
      this.init();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      // Instant 25ms vacuum duck for maximum visceral shock contrast!
      this.scoreBus.gain.cancelScheduledValues(now);
      this.scoreBus.gain.setTargetAtTime(0.0001, now, 0.01);

      const t0 = now + 0.025;
      const jitterA = 0.90 + Math.random() * 0.22;
      const jitterB = 0.84 + Math.random() * 0.30;

      // Layer 1: CoreAudio Orchestral Timpani + Screaming Strings Stinger
      this._playOneShot('stinger_orchestral', { gain: 0.96, rate: jitterA, when: t0, pan: -0.15 });
      // Layer 2: 24-Mode Horror Waterphone Metal Screech (offset & opposite stereo!)
      this._playOneShot('foley_waterphone', { gain: 0.82, rate: jitterB, when: t0 + 0.03, pan: 0.25, reverb: true });

      // Layer 3: Variant Signature Real Foley
      if (variant === 'window') {
        this._playOneShot('foley_glass_shatter', { gain: 1.0, rate: 0.95 + Math.random() * 0.12, when: t0, reverb: true });
      } else if (variant === 'glitch') {
        this._playOneShot('foley_tape_tear', { gain: 0.98, rate: 0.9 + Math.random() * 0.2, when: t0 });
      } else if (variant === 'pipe') {
        this._playOneShot('foley_valve_metal', { gain: 0.88, rate: 0.65, when: t0, reverb: true });
        this._playOneShot('foley_tape_tear', { gain: 0.65, rate: 0.82, when: t0 + 0.04 });
      } else {
        this._playOneShot('whisper_still', { gain: 0.72, rate: 1.42, when: t0 + 0.02, pan: 0.0 });
        this._playOneShot('foley_tape_tear', { gain: 0.68, rate: 1.08, when: t0 });
      }

      // Restore score softly after shock settles
      setTimeout(() => {
        if (this.ctx && this.scoreBus) {
          this.scoreBus.gain.setTargetAtTime(0.85, this.ctx.currentTime, 0.9);
        }
      }, 1700);
    }

    _playOneShot(key, opts) {
      const buf = this.buffers.get(key);
      if (!buf || !this.ctx) return;
      const o = opts || {};
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = o.rate || 1.0;

      const gain = this.ctx.createGain();
      gain.gain.value = o.gain != null ? o.gain : 0.7;

      let tail = src;
      if (typeof o.pan === 'number' && this.ctx.createStereoPanner) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, o.pan));
        tail.connect(panner);
        tail = panner;
      }

      tail.connect(gain);
      gain.connect(this.sfxBus);
      if (o.reverb) gain.connect(this.reverbSend);

      src.start(o.when || this.ctx.currentTime);
    }

    /* ==================== TACTILE INTERACTION FOLEY ==================== */

    playClick(freq) {
      this.init();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq || 540, now);
      osc.frequency.exponentialRampToValueAtTime((freq || 540) * 0.42, now + 0.028);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.04);
    }

    playStep() {
      this.playSpatialFootstep((Math.random() - 0.5) * 0.4, -0.5, 0.42);
    }

    playNoClipBreak() {
      this.init();
      if (!this.ctx || this.muted) return;
      this._playOneShot('foley_tape_tear', { gain: 0.92, rate: 0.78, reverb: true });
      this._playOneShot('foley_waterphone', { gain: 0.42, rate: 0.55, reverb: true });
    }

    playLightsOut(isDark) {
      this.init();
      if (!this.ctx || this.muted) return;
      this._playOneShot('foley_door_latch', { gain: 0.78, rate: isDark ? 0.55 : 0.85, reverb: true });
      if (isDark) {
        setTimeout(() => {
          if (!this.muted) this.playSpatialWhisper('whisper_still', -115, 110, 1.0);
        }, 700);
      }
    }

    playValveTurn() {
      this.init();
      if (!this.ctx || this.muted) return;
      this._playOneShot('foley_valve_metal', { gain: 0.82, rate: 0.9 + Math.random() * 0.2, reverb: true });
    }

    playDoorUnlock() {
      this.init();
      if (!this.ctx || this.muted) return;
      this._playOneShot('foley_door_latch', { gain: 0.88, rate: 1.0, reverb: true });
    }

    /** Level 0 fluorescent ballast voltage sag (auditory cue for No-clip window) */
    playVoltageDip(enteringDip) {
      this.init();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(enteringDip ? 120 : 88, now);
      osc.frequency.exponentialRampToValueAtTime(enteringDip ? 78 : 120, now + 0.32);
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = enteringDip ? 140 : 210;
      flt.Q.value = 2.4;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(enteringDip ? 0.13 : 0.07, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.45);
      this.setOcclusion(enteringDip ? 0.48 : 0.0);
    }

    /** Crystal single-note celesta chime (used on endings & harmonic feedback) */
    playChime(freq) {
      this.playSkylightHarmony([freq || 440], true);
    }

    playTerminalKey() {
      this.playClick(920 + Math.random() * 140);
    }

    playWarning() {
      this.init();
      if (!this.ctx || this.muted) return;
      this._playOneShot('foley_waterphone', { gain: 0.42, rate: 0.72 + Math.random() * 0.14, reverb: true });
    }

    playSoftScare(side) {
      this.init();
      if (!this.ctx || this.muted) return;
      const whispers = ['whisper_behind', 'whisper_cn1', 'whisper_cn2'];
      const pick = whispers[Math.floor(Math.random() * whispers.length)];
      const startDeg = side < 0 ? -125 : 125;
      const endDeg = side < 0 ? -55 : 55;
      this.playSpatialWhisper(pick, startDeg, endDeg, 0.85);
    }

    playAlmondWater() {
      this.init();
      if (!this.ctx || this.muted) return;
      this._playWaterDrip(620, 0.12, 0);
      setTimeout(() => this._playWaterDrip(880, 0.1, 0.2), 110);
    }

    playHeartbeat(intensity) {
      this.init();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const amp = Math.max(0.08, Math.min(0.32, (intensity || 0.65) * 0.3));
      [0, 0.19].forEach((off, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 60 : 48, now + off);
        osc.frequency.exponentialRampToValueAtTime(26, now + off + 0.15);
        g.gain.setValueAtTime(0.0001, now + off);
        g.gain.linearRampToValueAtTime(idx === 0 ? amp : amp * 0.72, now + off + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.18);
        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(now + off);
        osc.stop(now + off + 0.2);
      });
    }

    /** Level 37 True Acoustic Harmony Tuner (audible beating when out of tune, pure crystal Fmaj triad when locked!) */
    playSkylightHarmony(freqs, locked) {
      this.init();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      freqs.forEach((f, idx) => {
        [1, 2.002].forEach((mult, hIdx) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = f * mult;
          const amp = (hIdx === 0 ? 0.11 : 0.03) * (locked ? 1.25 : 0.85);
          g.gain.setValueAtTime(0.0001, now + idx * 0.04);
          g.gain.linearRampToValueAtTime(amp, now + idx * 0.04 + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
          osc.connect(g);
          g.connect(this.sfxBus);
          g.connect(this.reverbSend);
          osc.start(now + idx * 0.04);
          osc.stop(now + 2.5);
        });
      });
    }

    _playWaterDrip(freq, vol, panX) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.74, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.48, now + 0.055);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol || 0.06, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      const panner = this._createHRTFPanner(panX || 0, -0.4, -2.5);
      osc.connect(panner);
      panner.connect(g);
      g.connect(this.sfxBus);
      g.connect(this.reverbSend);
      osc.start(now);
      osc.stop(now + 0.28);
    }
  }

  global.BackroomsAudio = new TGASpatialAudio();
})(window);
