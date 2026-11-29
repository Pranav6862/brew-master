// Zero-latency Web Audio API ASMR Coffee & Kissa Sound Synthesizer
// All sounds are procedurally generated in real time at native sample rate (44.1/48 kHz)
// with pre-built noise buffers, Kyoto cedar room reverb, and an optional single continuous
// MediaStreamAudioDestinationNode -> <audio> bridge for iOS Silent-Switch / WebView compatibility.

export type AmbientMode = 'none' | 'matsukaze' | 'amaoto';
export type BrewAudioMode = 'espresso' | 'lever' | 'pourover' | 'matcha' | 'syphon' | 'steam';

class KissaSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbGain: GainNode | null = null;
  private outputNode: AudioNode | null = null;
  private mediaDest: MediaStreamAudioDestinationNode | null = null;
  private bridgeAudioEl: HTMLAudioElement | null = null;
  private bridgePlaying = false;

  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private masterVolume = 0.72;
  private clickCrispness = 0.85; // 0.2 (soft wood) -> 1.2 (crisp switch)
  private roomReverb = 0.22; // 0 (dry) -> 0.5 (warm Kyoto wooden room)

  // Route Web Audio through a single continuous <audio srcObject={stream}> media channel by default
  // so iOS Silent Switch / WebViews stay audible with zero WAV seams or src-swapping glitches.
  private mediaBridge = true;

  // Active loops
  private brewSessionId = 0;
  private brewNodes: {
    stop: () => void;
  } | null = null;

  private previewTimer: number | null = null;

  private ambientSessionId = 0;
  private ambientNodes: {
    mode: AmbientMode;
    stop: () => void;
  } | null = null;

  private currentAmbient: AmbientMode = 'none';

  private applyAudioSession() {
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // ignore unsupported browsers
    }
  }

  private routeOutput() {
    if (!this.ctx || !this.outputNode) return;
    try {
      this.outputNode.disconnect();
    } catch {
      // ignore if not connected yet
    }

    if (this.mediaBridge && this.mediaDest) {
      this.outputNode.connect(this.mediaDest);
      this.ensureBridgePlaying();
    } else {
      this.outputNode.connect(this.ctx.destination);
      if (this.bridgeAudioEl && !this.bridgeAudioEl.paused) {
        try {
          this.bridgeAudioEl.pause();
        } catch {
          // ignore
        }
        this.bridgePlaying = false;
      }
    }
  }

  private ensureBridgePlaying() {
    if (!this.mediaBridge || !this.bridgeAudioEl) return;
    if (!this.bridgeAudioEl.paused && this.bridgePlaying) return;
    try {
      this.bridgeAudioEl.muted = false;
      this.bridgeAudioEl.volume = 1.0;
      const p = this.bridgeAudioEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this.bridgePlaying = true;
        }).catch(() => {
          // If <audio srcObject> play is blocked or unsupported, fall back cleanly to ctx.destination
          this.bridgePlaying = false;
          if (this.ctx && this.outputNode) {
            try {
              this.outputNode.disconnect();
              this.outputNode.connect(this.ctx.destination);
            } catch {
              // ignore
            }
          }
        });
      }
    } catch {
      // ignore
    }
  }

  public init(): Promise<void> {
    this.applyAudioSession();

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return Promise.resolve();
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;

      try {
        // Master compressor + warm EQ
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 18;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.002;
        compressor.release.value = 0.15;

        // Dry path
        this.masterGain.connect(compressor);

        // Subtle warm wooden Kyoto room reverb send
        const convolver = this.ctx.createConvolver();
        convolver.buffer = this.buildRoomImpulse(0.48, 2.8);
        const roomFilter = this.ctx.createBiquadFilter();
        roomFilter.type = 'lowpass';
        roomFilter.frequency.value = 2800; // Warm cedar-wood high-frequency absorption
        this.reverbGain = this.ctx.createGain();
        this.reverbGain.gain.value = this.roomReverb;

        this.masterGain.connect(convolver);
        convolver.connect(roomFilter);
        roomFilter.connect(this.reverbGain);
        this.reverbGain.connect(compressor);

        this.outputNode = compressor;
      } catch {
        this.outputNode = this.masterGain;
      }

      if (typeof this.ctx.createMediaStreamDestination === 'function' && typeof Audio !== 'undefined') {
        try {
          this.mediaDest = this.ctx.createMediaStreamDestination();
          const el = new Audio();
          el.setAttribute('playsinline', 'true');
          el.autoplay = true;
          el.srcObject = this.mediaDest.stream;
          this.bridgeAudioEl = el;
        } catch {
          this.mediaDest = null;
          this.bridgeAudioEl = null;
        }
      }

      this.routeOutput();
      this.buildNoiseBuffers();
    } else if (this.mediaBridge) {
      this.ensureBridgePlaying();
    }

    if (this.ctx.state !== 'running') {
      return this.ctx
        .resume()
        .then(() => {
          if (this.ctx && this.ctx.state === 'running') {
            const buf = this.ctx.createBuffer(1, 1, 22050);
            const src = this.ctx.createBufferSource();
            src.buffer = buf;
            src.connect(this.outputNode ?? this.ctx.destination);
            src.start(0);
          }
          if (this.mediaBridge) {
            this.ensureBridgePlaying();
          }
        })
        .catch(() => {});
    }
    return Promise.resolve();
  }

  public setForceHtmlClicks(enabled: boolean) {
    this.mediaBridge = enabled;
    this.routeOutput();
  }

  public getForceHtmlClicks(): boolean {
    return this.mediaBridge;
  }

  public isRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public getStatusLabel(): string {
    if (this.muted) return 'Muted';
    if (!this.ctx) return 'Waiting for tap';
    const sr = this.ctx.sampleRate ? `${Math.round(this.ctx.sampleRate / 1000)}kHz` : '';
    const route = this.mediaBridge && this.bridgePlaying ? 'Media Bridge' : 'Direct';
    return this.ctx.state === 'running'
      ? `Active · ${sr} (${route})`
      : `Paused (${this.ctx.state})`;
  }

  public playTestTone(channel: 'html5' | 'webaudio'): Promise<string> {
    if (channel === 'html5') {
      try {
        const sr = 22050;
        const samples = Math.floor(sr * 0.28);
        const buffer = new ArrayBuffer(44 + samples * 2);
        const view = new DataView(buffer);
        const writeStr = (off: number, s: string) => {
          for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
        };
        writeStr(0, 'RIFF');
        view.setUint32(4, 36 + samples * 2, true);
        writeStr(8, 'WAVE');
        writeStr(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, sr, true);
        view.setUint32(28, sr * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        writeStr(36, 'data');
        view.setUint32(40, samples * 2, true);
        for (let i = 0; i < samples; i++) {
          const t = i / sr;
          const env = Math.min(1, t / 0.008) * Math.exp(-t * 10);
          const s = Math.sin(2 * Math.PI * 528 * t) * 0.5 * env;
          view.setInt16(44 + i * 2, Math.floor(s * 32767), true);
        }
        const url = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
        const a = new Audio(url);
        a.setAttribute('playsinline', 'true');
        a.volume = Math.max(0.25, Math.min(1, this.masterVolume));
        return a
          .play()
          .then(() => {
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            return 'HTML5 <audio> played';
          })
          .catch((err) => `HTML5 blocked: ${err?.name || 'error'}`);
      } catch {
        return Promise.resolve('HTML5 Audio unsupported');
      }
    }

    return this.init().then(() => {
      if (!this.ctx || this.ctx.state !== 'running') {
        return `WebAudio not running (${this.ctx?.state || 'none'})`;
      }
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(g);
      g.connect(this.outputNode ?? this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
      return `WebAudio played (${this.ctx.sampleRate}Hz · ${this.mediaBridge && this.bridgePlaying ? 'Media Bridge' : 'Direct'})`;
    });
  }

  private withReadyAudio(fn: (ctx: AudioContext, master: GainNode) => void) {
    if (this.muted) return;
    const ready = this.init();
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'running') {
      fn(this.ctx, this.masterGain);
    } else {
      ready.then(() => {
        if (this.ctx && this.masterGain && this.ctx.state === 'running' && !this.muted) {
          fn(this.ctx, this.masterGain);
        }
      });
    }
  }

  private buildRoomImpulse(durationSec: number, decay: number): AudioBuffer {
    const sr = this.ctx!.sampleRate;
    const len = Math.floor(sr * durationSec);
    const impulse = this.ctx!.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay) * (i < sr * 0.012 ? i / (sr * 0.012) : 1);
        data[i] = (Math.random() * 2 - 1) * env * 0.35;
      }
    }
    return impulse;
  }

  private buildNoiseBuffers() {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = sr * 3; // 3 seconds seamless noise

    const white = this.ctx.createBuffer(1, len, sr);
    const wData = white.getChannelData(0);
    for (let i = 0; i < len; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = white;

    // Pink noise (Paul Kellet's refined filter)
    const pink = this.ctx.createBuffer(1, len, sr);
    const pData = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    this.pinkNoiseBuffer = pink;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : this.masterVolume, this.ctx.currentTime, 0.02);
    }
  }

  public getMuted() {
    return this.muted;
  }

  public setVolume(v: number) {
    this.masterVolume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.02);
    }
  }

  public getVolume() {
    return this.masterVolume;
  }

  public setCrispness(v: number) {
    this.clickCrispness = Math.max(0.3, Math.min(1.3, v));
  }

  public getCrispness() {
    return this.clickCrispness;
  }

  public setRoomReverb(v: number) {
    this.roomReverb = Math.max(0, Math.min(0.55, v));
    if (this.reverbGain && this.ctx) {
      this.reverbGain.gain.setTargetAtTime(this.roomReverb, this.ctx.currentTime, 0.03);
    }
  }

  public getRoomReverb() {
    return this.roomReverb;
  }

  private haptic(ms = 6) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore unsupported environments
    }
  }

  // 1. Tactile Mechanical Keycap / Espresso Toggle Click (Crisp + Creamy Thock)
  public playMechanicalClick(pitchScale = 1.0, intensity = 1.0) {
    this.haptic(8);
    this.withReadyAudio((ctx, master) => {
      const now = ctx.currentTime;

      // Layer A: Sub-thock body (warm PBT keycap resonance)
      const thockOsc = ctx.createOscillator();
      const thockGain = ctx.createGain();
      thockOsc.type = 'triangle';
      thockOsc.frequency.setValueAtTime(195 * pitchScale, now);
      thockOsc.frequency.exponentialRampToValueAtTime(68 * pitchScale, now + 0.028);

      thockGain.gain.setValueAtTime(0.32 * intensity, now);
      thockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      thockOsc.connect(thockGain);
      thockGain.connect(master);
      thockOsc.start(now);
      thockOsc.stop(now + 0.035);

      // Layer B: Micro switch snap transient (2.6kHz bandpass noise)
      if (this.noiseBuffer) {
        const snapSrc = ctx.createBufferSource();
        snapSrc.buffer = this.noiseBuffer;
        const snapFilter = ctx.createBiquadFilter();
        snapFilter.type = 'bandpass';
        snapFilter.frequency.value = 2600 * pitchScale * this.clickCrispness;
        snapFilter.Q.value = 3.2;

        const snapGain = ctx.createGain();
        snapGain.gain.setValueAtTime(0.28 * intensity * this.clickCrispness, now);
        snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.011);

        snapSrc.connect(snapFilter);
        snapFilter.connect(snapGain);
        snapGain.connect(master);
        snapSrc.start(now, Math.random() * 1.5, 0.015);
      }

      // Layer C: Tiny high-end ceramic tick 9ms later (double-action tactile release feel)
      const relOsc = ctx.createOscillator();
      const relGain = ctx.createGain();
      relOsc.type = 'sine';
      relOsc.frequency.setValueAtTime(1450 * pitchScale, now + 0.009);
      relOsc.frequency.exponentialRampToValueAtTime(820 * pitchScale, now + 0.019);
      relGain.gain.setValueAtTime(0.0001, now);
      relGain.gain.setValueAtTime(0.08 * intensity * this.clickCrispness, now + 0.009);
      relGain.gain.exponentialRampToValueAtTime(0.001, now + 0.021);
      relOsc.connect(relGain);
      relGain.connect(master);
      relOsc.start(now + 0.008);
      relOsc.stop(now + 0.025);
    });
  }

  // 2. Soft Washi/Ceramic Hover or Micro-Button Tap
  public playSoftTap(pitch = 1.0) {
    this.withReadyAudio((ctx, master) => {
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520 * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(220 * pitch, now + 0.018);

      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.022);
    });
  }

  // 3. Precision Rotary Watch-Bezel Dial Detent Tick
  public playDialTick(normalized = 0.5) {
    this.haptic(4);
    this.withReadyAudio((ctx, master) => {
      const now = ctx.currentTime;
      const pitch = 0.85 + normalized * 0.45;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1250 * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(340 * pitch, now + 0.012);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.014);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.016);

      if (this.noiseBuffer) {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 3800 * pitch;
        bp.Q.value = 4.5;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.11 * this.clickCrispness, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.007);
        nSrc.connect(bp);
        bp.connect(nGain);
        nGain.connect(master);
        nSrc.start(now, Math.random(), 0.01);
      }
    });
  }

  // 4. Frosted Glass Arc Slide + Japanese Pentatonic Harmonic Chime
  public playArcSlide(stepIndex: number) {
    this.withReadyAudio((ctx, master) => {
      if (!this.pinkNoiseBuffer) return;
      const now = ctx.currentTime;

      const glideSrc = ctx.createBufferSource();
      glideSrc.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(900, now);
      bp.frequency.exponentialRampToValueAtTime(2100, now + 0.11);
      bp.Q.value = 2.0;

      const gGain = ctx.createGain();
      gGain.gain.setValueAtTime(0.001, now);
      gGain.gain.linearRampToValueAtTime(0.09, now + 0.03);
      gGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      glideSrc.connect(bp);
      bp.connect(gGain);
      gGain.connect(master);
      glideSrc.start(now, Math.random(), 0.16);

      // Japanese Yo Pentatonic Note (D5, G5, A5)
      const freqs = [587.33, 783.99, 880.0];
      const freq = freqs[stepIndex % freqs.length];

      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.value = freq;
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2.0;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.25;

      noteGain.gain.setValueAtTime(0.001, now + 0.02);
      noteGain.gain.linearRampToValueAtTime(0.11, now + 0.035);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);

      osc.connect(noteGain);
      osc2.connect(subGain);
      subGain.connect(noteGain);
      noteGain.connect(master);

      osc.start(now + 0.02);
      osc2.start(now + 0.02);
      osc.stop(now + 0.38);
      osc2.stop(now + 0.38);
    });
  }

  // 5. Machine Selection Heavy Stainless Detent + Warm Wood Chime
  public playMachineSelect() {
    this.haptic(10);
    this.playMechanicalClick(0.82, 1.15);
    this.withReadyAudio((ctx, master) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now + 0.025);
      osc.frequency.setValueAtTime(660, now + 0.06);
      g.gain.setValueAtTime(0.001, now + 0.02);
      g.gain.linearRampToValueAtTime(0.075, now + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);
      osc.connect(g);
      g.connect(master);
      osc.start(now + 0.02);
      osc.stop(now + 0.28);
    });
  }

  // 6. Water Pouring / Bubbling ASMR Burst
  public playWaterPour(duration = 1.1) {
    this.withReadyAudio((ctx, master) => {
      if (!this.pinkNoiseBuffer) return;
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(680, now);
      bp.frequency.linearRampToValueAtTime(1120, now + duration);
      bp.Q.value = 1.3;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.12);
      gain.gain.setValueAtTime(0.2, now + duration - 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(master);
      src.start(now);
      src.stop(now + duration + 0.05);

      const plopCount = 7;
      for (let i = 0; i < plopCount; i++) {
        const t = now + 0.1 + (i / plopCount) * (duration - 0.2) + Math.random() * 0.05;
        const pOsc = ctx.createOscillator();
        const pGain = ctx.createGain();
        const baseF = 380 + (i / plopCount) * 420 + Math.random() * 120;
        pOsc.type = 'sine';
        pOsc.frequency.setValueAtTime(baseF, t);
        pOsc.frequency.exponentialRampToValueAtTime(baseF * 1.9, t + 0.045);
        pGain.gain.setValueAtTime(0.07, t);
        pGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        pOsc.connect(pGain);
        pGain.connect(master);
        pOsc.start(t);
        pOsc.stop(t + 0.055);
      }
    });
  }

  // 7. Steam Wand Purge Hiss
  public playSteamPurge() {
    this.withReadyAudio((ctx, master) => {
      if (!this.noiseBuffer) return;
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2200, now);
      hp.frequency.exponentialRampToValueAtTime(4200, now + 0.55);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

      src.connect(hp);
      hp.connect(gain);
      gain.connect(master);
      src.start(now);
      src.stop(now + 0.7);
    });
  }

  // 8. Japanese Rin Singing Bowl Chime (Brew Complete)
  public playRinChime() {
    this.withReadyAudio((ctx, master) => {
      const now = ctx.currentTime;

      const partials = [
        { freq: 528, gain: 0.16, decay: 2.2 },
        { freq: 1056, gain: 0.07, decay: 1.5 },
        { freq: 1592, gain: 0.04, decay: 1.0 },
      ];

      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = p.freq;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(p.gain, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0005, now + p.decay);
        osc.connect(g);
        g.connect(master);
        osc.start(now);
        osc.stop(now + p.decay + 0.05);
      });
    });
  }

  // 9. Live Procedural Extraction ASMR Loop (6 Distinct Acoustic Signatures)
  public startBrewAudio(mode: BrewAudioMode) {
    this.stopBrewAudio(false);
    const sessionId = ++this.brewSessionId;
    this.withReadyAudio((ctx, master) => {
      if (sessionId !== this.brewSessionId || !this.pinkNoiseBuffer || !this.noiseBuffer) return;

      const now = ctx.currentTime;
      const loopGain = ctx.createGain();
      loopGain.gain.setValueAtTime(0.001, now);
      loopGain.gain.linearRampToValueAtTime(0.85, now + 0.35);
      loopGain.connect(master);

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = mode === 'matcha' ? this.noiseBuffer : this.pinkNoiseBuffer;
      noiseSrc.loop = true;

      const filter = ctx.createBiquadFilter();
      if (mode === 'espresso') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340, now);
        filter.frequency.linearRampToValueAtTime(640, now + 1.1);
        filter.frequency.linearRampToValueAtTime(410, now + 2.1);
        filter.Q.value = 1.4;
      } else if (mode === 'lever') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(240, now);
        filter.frequency.exponentialRampToValueAtTime(160, now + 2.0);
        filter.Q.value = 0.9;
      } else if (mode === 'pourover') {
        filter.type = 'bandpass';
        filter.frequency.value = 1150;
        filter.Q.value = 1.6;
      } else if (mode === 'syphon') {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(480, now);
        filter.frequency.linearRampToValueAtTime(760, now + 1.8);
        filter.Q.value = 2.2;
      } else if (mode === 'steam') {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(3100, now);
        filter.frequency.exponentialRampToValueAtTime(1250, now + 2.1);
        filter.Q.value = 1.1;
      } else {
        filter.type = 'bandpass';
        filter.frequency.value = 1650;
        filter.Q.value = 1.2;
      }

      const noiseGain = ctx.createGain();
      noiseGain.gain.value =
        mode === 'espresso'
          ? 0.14
          : mode === 'lever'
          ? 0.08
          : mode === 'pourover'
          ? 0.19
          : mode === 'syphon'
          ? 0.16
          : mode === 'steam'
          ? 0.21
          : 0.09;

      noiseSrc.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(loopGain);
      noiseSrc.start(now);

      let pumpOsc: OscillatorNode | null = null;
      let pumpHarmonic: OscillatorNode | null = null;

      if (mode === 'espresso') {
        pumpOsc = ctx.createOscillator();
        pumpHarmonic = ctx.createOscillator();
        const pumpGain = ctx.createGain();
        const harmGain = ctx.createGain();

        pumpOsc.type = 'sine';
        pumpOsc.frequency.setValueAtTime(52, now);
        pumpOsc.frequency.linearRampToValueAtTime(68, now + 1.0);
        pumpOsc.frequency.linearRampToValueAtTime(56, now + 2.1);

        pumpHarmonic.type = 'triangle';
        pumpHarmonic.frequency.setValueAtTime(104, now);
        pumpHarmonic.frequency.linearRampToValueAtTime(136, now + 1.0);
        pumpHarmonic.frequency.linearRampToValueAtTime(112, now + 2.1);

        pumpGain.gain.value = 0.075;
        harmGain.gain.value = 0.025;

        pumpOsc.connect(pumpGain);
        pumpHarmonic.connect(harmGain);
        pumpGain.connect(loopGain);
        harmGain.connect(loopGain);
        pumpOsc.start(now);
        pumpHarmonic.start(now);
      } else if (mode === 'lever') {
        const latchOsc = ctx.createOscillator();
        const latchGain = ctx.createGain();
        latchOsc.type = 'triangle';
        latchOsc.frequency.setValueAtTime(220, now);
        latchOsc.frequency.exponentialRampToValueAtTime(75, now + 0.065);
        latchGain.gain.setValueAtTime(0.26, now);
        latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        latchOsc.connect(latchGain);
        latchGain.connect(loopGain);
        latchOsc.start(now);
        latchOsc.stop(now + 0.075);

        const springOsc = ctx.createOscillator();
        const springGain = ctx.createGain();
        springOsc.type = 'sine';
        springOsc.frequency.setValueAtTime(640, now + 0.08);
        springOsc.frequency.exponentialRampToValueAtTime(420, now + 0.38);
        springGain.gain.setValueAtTime(0.001, now + 0.08);
        springGain.gain.linearRampToValueAtTime(0.032, now + 0.14);
        springGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
        springOsc.connect(springGain);
        springGain.connect(loopGain);
        springOsc.start(now + 0.08);
        springOsc.stop(now + 0.45);
      }

      const tickMs =
        mode === 'matcha'
          ? 150
          : mode === 'syphon'
          ? 135
          : mode === 'espresso'
          ? 210
          : mode === 'pourover'
          ? 270
          : mode === 'steam'
          ? 310
          : 420;

      const interval = window.setInterval(() => {
        if (!this.ctx || !this.masterGain || this.muted || sessionId !== this.brewSessionId) return;
        const t = this.ctx.currentTime;

        if (mode === 'matcha') {
          const whiskSrc = this.ctx.createBufferSource();
          whiskSrc.buffer = this.noiseBuffer!;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 2100 + Math.random() * 500;
          bp.Q.value = 2.4;
          const wg = this.ctx.createGain();
          wg.gain.setValueAtTime(0.001, t);
          wg.gain.linearRampToValueAtTime(0.09, t + 0.03);
          wg.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
          whiskSrc.connect(bp);
          bp.connect(wg);
          wg.connect(loopGain);
          whiskSrc.start(t, Math.random(), 0.12);
        } else if (mode === 'syphon') {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          const base = 290 + Math.random() * 380;
          osc.frequency.setValueAtTime(base, t);
          osc.frequency.exponentialRampToValueAtTime(base * 2.15, t + 0.055);
          g.gain.setValueAtTime(0.055, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
          osc.connect(g);
          g.connect(loopGain);
          osc.start(t);
          osc.stop(t + 0.07);
        } else if (mode === 'steam') {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          const base = 460 + Math.random() * 180;
          osc.frequency.setValueAtTime(base, t);
          osc.frequency.exponentialRampToValueAtTime(base * 0.72, t + 0.04);
          g.gain.setValueAtTime(0.028, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
          osc.connect(g);
          g.connect(loopGain);
          osc.start(t);
          osc.stop(t + 0.05);
        } else {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          const base =
            mode === 'lever'
              ? 240 + Math.random() * 90
              : mode === 'espresso'
              ? 390 + Math.random() * 220
              : 580 + Math.random() * 440;
          osc.frequency.setValueAtTime(base, t);
          osc.frequency.exponentialRampToValueAtTime(
            base * (mode === 'lever' ? 1.85 : 1.5),
            t + (mode === 'lever' ? 0.05 : 0.035)
          );
          g.gain.setValueAtTime(mode === 'lever' ? 0.065 : 0.035, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + (mode === 'lever' ? 0.06 : 0.042));
          osc.connect(g);
          g.connect(loopGain);
          osc.start(t);
          osc.stop(t + 0.065);
        }
      }, tickMs);

      this.brewNodes = {
        stop: () => {
          window.clearInterval(interval);
          if (!this.ctx) return;
          loopGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
          setTimeout(() => {
            try {
              noiseSrc.stop();
              pumpOsc?.stop();
              pumpHarmonic?.stop();
              loopGain.disconnect();
            } catch {
              // ignore already stopped
            }
          }, 300);
        },
      };
    });
  }

  public stopBrewAudio(completed = false) {
    this.brewSessionId++;
    if (this.previewTimer) {
      window.clearTimeout(this.previewTimer);
      this.previewTimer = null;
    }
    if (this.brewNodes) {
      this.brewNodes.stop();
      this.brewNodes = null;
    }
    if (completed) {
      this.playRinChime();
    }
  }

  // Short 2.2s ASMR Sound Preview for Brew Recipe cards
  public previewBrewAudio(mode: BrewAudioMode, durationMs = 2200, onEnded?: () => void) {
    this.startBrewAudio(mode);
    this.previewTimer = window.setTimeout(() => {
      this.stopBrewAudio(false);
      onEnded?.();
    }, durationMs);
  }

  // 10. Kyoto Ambient Soundscape (Matsukaze Kettle / Amaoto Rain)
  public setAmbient(mode: AmbientMode) {
    if (this.currentAmbient === mode) return;
    this.currentAmbient = mode;
    const sessionId = ++this.ambientSessionId;

    if (this.ambientNodes) {
      this.ambientNodes.stop();
      this.ambientNodes = null;
    }

    if (mode === 'none') return;
    this.withReadyAudio((ctx, master) => {
      if (sessionId !== this.ambientSessionId || !this.pinkNoiseBuffer) return;

      const now = ctx.currentTime;
      const ambGain = ctx.createGain();
      ambGain.gain.setValueAtTime(0.001, now);
      ambGain.gain.linearRampToValueAtTime(mode === 'matsukaze' ? 0.14 : 0.16, now + 0.8);
      ambGain.connect(master);

      const src = ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      if (mode === 'matsukaze') {
        filter.type = 'bandpass';
        filter.frequency.value = 620;
        filter.Q.value = 0.9;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 1850;
      }

      src.connect(filter);
      filter.connect(ambGain);
      src.start(now);

      let dropTimer: number | null = null;
      if (mode === 'amaoto') {
        dropTimer = window.setInterval(() => {
          if (!this.ctx || this.muted || sessionId !== this.ambientSessionId) return;
          const r = Math.random();
          if (r < 0.38) {
            const t = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            const f = 680 + Math.random() * 420;
            osc.frequency.setValueAtTime(f, t);
            osc.frequency.exponentialRampToValueAtTime(f * 1.45, t + 0.04);
            g.gain.setValueAtTime(0.025, t);
            g.gain.exponentialRampToValueAtTime(0.0005, t + 0.05);
            osc.connect(g);
            g.connect(ambGain);
            osc.start(t);
            osc.stop(t + 0.055);
          } else if (r < 0.48) {
            this.playShishiOdoshi(0.35);
          }
        }, 1500);
      }

      this.ambientNodes = {
        mode,
        stop: () => {
          if (dropTimer) window.clearInterval(dropTimer);
          if (!this.ctx) return;
          ambGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
          setTimeout(() => {
            try {
              src.stop();
              ambGain.disconnect();
            } catch {
              // ignore
            }
          }, 450);
        },
      };
    });
  }

  // 11. Precision Steel/Ceramic Burr Grinder Purr (ASMR Bean Crackle)
  public playGrinderBurr(duration = 1.4, micron = 260) {
    this.withReadyAudio((ctx, master) => {
      if (!this.noiseBuffer) return;
      const now = ctx.currentTime;

      const motor = ctx.createOscillator();
      const motorGain = ctx.createGain();
      motor.type = 'triangle';
      const rpmPitch = 96 + (1 - (micron - 180) / 720) * 38;
      motor.frequency.setValueAtTime(rpmPitch * 0.75, now);
      motor.frequency.exponentialRampToValueAtTime(rpmPitch, now + 0.14);
      motor.frequency.setValueAtTime(rpmPitch, now + duration - 0.18);
      motor.frequency.exponentialRampToValueAtTime(rpmPitch * 0.55, now + duration);

      motorGain.gain.setValueAtTime(0.001, now);
      motorGain.gain.linearRampToValueAtTime(0.16, now + 0.1);
      motorGain.gain.setValueAtTime(0.14, now + duration - 0.2);
      motorGain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      motor.connect(motorGain);
      motorGain.connect(master);
      motor.start(now);
      motor.stop(now + duration + 0.05);

      const crackles = 18;
      for (let i = 0; i < crackles; i++) {
        const t = now + 0.08 + (i / crackles) * (duration - 0.25) + Math.random() * 0.04;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400 + Math.random() * 2200;
        bp.Q.value = 3.5;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.11 * (0.6 + Math.random() * 0.6), t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);

        src.connect(bp);
        bp.connect(g);
        g.connect(master);
        src.start(t, Math.random() * 1.5, 0.04);
      }
    });
  }

  // 12. Hollow Bamboo Shishi-Odoshi Water Knock
  public playShishiOdoshi(vol = 0.65) {
    this.withReadyAudio((ctx, master) => {
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(410, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.09);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(835, now);
      osc2.frequency.exponentialRampToValueAtTime(620, now + 0.05);

      const g2 = ctx.createGain();
      g2.gain.value = 0.28;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2 * vol, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);

      osc.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.28);
      osc2.stop(now + 0.28);
    });
  }

  // 13. Tactile Hanko Ink Seal Stamp Thump
  public playHankoStamp() {
    this.haptic(14);
    this.withReadyAudio((ctx, master) => {
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.07);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.09);
    });

    this.playMechanicalClick(0.88, 0.75);
  }

  public getAmbient(): AmbientMode {
    return this.currentAmbient;
  }
}

export const soundEngine = new KissaSoundEngine();
