const AudioFX = {
  ctx: null, enabled: true,
  init() { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} },
  beep(freq=440, dur=0.1, type='sine', vol=0.05) {
    if (!this.enabled || !this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq; g.gain.value = vol;
    o.connect(g); g.connect(this.ctx.destination); o.start();
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.stop(this.ctx.currentTime + dur);
  },
  money() { this.beep(880,0.1,'sine',0.08); setTimeout(()=>this.beep(1200,0.15,'sine',0.08),80); },
  error() { this.beep(200,0.2,'sawtooth',0.1); },
  click() { this.beep(600,0.05,'square',0.03); },
  buy() { this.money(); },
  mission() { this.beep(523,0.1); setTimeout(()=>this.beep(659,0.1),100); setTimeout(()=>this.beep(784,0.2),200); },
  bell() { this.beep(1046,0.6,'sine',0.06); setTimeout(()=>this.beep(783,0.6,'sine',0.05),200); }
};