// Програмний синтезатор звукових ефектів через Web Audio API.
// У коментарях вказано шляхи до кастомних файлів у /public/assets/, які можна підставити за бажанням.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.screamNodes = null;
    this.customScreamAudio = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  // Магічне розсипання стартового вікна при натисканні "Зареєструватися"
  playMagicBurst() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const freqs = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 1.6, now + 0.75 + idx * 0.04);

      gain.gain.setValueAtTime(0.001, now + idx * 0.04);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.08 + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9 + idx * 0.04);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.04);
      osc.stop(now + 0.95 + idx * 0.04);
    });
  }

  // Приглушені крики/стогін та похмурий гул у темряві під час QTE-клікера
  // Щоб підключити власний файл: покладіть screams.mp3 у client/public/assets/screams.mp3
  startScreamsLoop() {
    this.stopScreamsLoop();

    // Варіант із кастомним MP3 (за бажанням розкоментуйте, коли додасте файл):
    /*
    try {
      this.customScreamAudio = new Audio('/assets/screams.mp3');
      this.customScreamAudio.loop = true;
      this.customScreamAudio.volume = 0.45;
      this.customScreamAudio.play().catch(() => {});
    } catch (_) {}
    */

    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const droneOsc = this.ctx.createOscillator();
    const droneFilter = this.ctx.createBiquadFilter();
    const droneGain = this.ctx.createGain();

    droneOsc.type = 'sawtooth';
    droneOsc.frequency.setValueAtTime(58, now);
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(160, now);
    droneGain.gain.setValueAtTime(0.14, now);

    droneOsc.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this.ctx.destination);
    droneOsc.start(now);

    const intervalId = setInterval(() => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const moanOsc = this.ctx.createOscillator();
      const bandpass = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      const baseFreq = 190 + Math.random() * 140;
      moanOsc.type = 'sawtooth';
      moanOsc.frequency.setValueAtTime(baseFreq, t);
      moanOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, t + 0.75);

      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(420, t);
      bandpass.Q.setValueAtTime(3.5, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);

      moanOsc.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(this.ctx.destination);
      moanOsc.start(t);
      moanOsc.stop(t + 0.85);
    }, 950);

    this.screamNodes = { droneOsc, droneGain, intervalId };
  }

  stopScreamsLoop() {
    if (this.customScreamAudio) {
      this.customScreamAudio.pause();
      this.customScreamAudio = null;
    }
    if (this.screamNodes) {
      clearInterval(this.screamNodes.intervalId);
      try {
        this.screamNodes.droneOsc.stop();
        this.screamNodes.droneOsc.disconnect();
      } catch (_) {}
      this.screamNodes = null;
    }
  }

  // Звук удару в QTE-клікері
  playHitSlash() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240 + Math.random() * 90, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);

    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  // Звук випльовування Таам Кенчем
  playTahmSpit() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(75, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.35);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.95);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 1.1);
  }

  // М'який клік репліки в коміксі
  playDialogClick() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.07);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // Дзвін золотих монет
  playCoin() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [987.77, 1318.51].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.12, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.3);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.32);
    });
  }

  // Перемога у квесті / бою (Сапер)
  playChallengeWin() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.14, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.38);
    });
  }

  // Підрив на міні в Сапері
  playMineExplosion() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  // Глобальний банер VICTORY / DEFEAT
  playEndBanner(isVictory) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = isVictory ? [523.25, 659.25, 783.99, 1046.5] : [311.13, 277.18, 233.08, 174.61];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isVictory ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.16, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.58);
    });
  }
}

export const soundEngine = new SoundEngine();