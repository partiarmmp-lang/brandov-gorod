const Weather = {
  time: 8*60, dayLength: 24*60, realDayDuration: 300000,
  weatherType: 'clear', weatherTimer: 0, lastMinute: -1,
  reset() { this.time = 8*60; this.weatherType = 'clear'; this.lastMinute = -1; },
  update(dt) {
    this.time += (dt/this.realDayDuration) * this.dayLength;
    if (this.time >= this.dayLength) { this.time -= this.dayLength; Bank.dailyTick(); City.dailyTick(); Country.dailyTick(); Economy.state.reputation += 1; }
    const m = Math.floor(this.time);
    if (m !== this.lastMinute) { this.lastMinute = m; this.updateClock(); }
    this.weatherTimer += dt;
    if (this.weatherTimer > 60000) {
      this.weatherTimer = 0;
      const r = Math.random();
      this.weatherType = r < 0.6 ? 'clear' : r < 0.85 ? 'rain' : 'snow';
    }
  },
  isNight() { const h = Math.floor(this.time/60); return h < 6 || h >= 20; },
  updateClock() {
    const h = Math.floor(this.time/60), m = Math.floor(this.time%60);
    const c = document.getElementById('clock'); if (c) c.textContent = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
    const w = document.getElementById('weather'); if (w) w.textContent = { clear:'☀️', rain:'🌧️', snow:'❄️' }[this.weatherType];
  },
  drawOverlay(ctx, camera) {
    if (this.isNight()) { ctx.fillStyle = 'rgba(10,15,40,0.55)'; ctx.fillRect(0, 0, camera.w, camera.h); }
    if (this.weatherType === 'rain') {
      ctx.strokeStyle = 'rgba(150,200,255,0.5)'; ctx.lineWidth = 1;
      for (let i = 0; i < 100; i++) {
        const x = (Math.random()*camera.w) + Math.sin(performance.now()*0.001+i)*20;
        const y = Math.random()*camera.h;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x-3, y+15); ctx.stroke();
      }
    }
    if (this.weatherType === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 80; i++) {
        const x = (Math.random()*camera.w + performance.now()*0.02*(i%3)) % camera.w;
        const y = (Math.random()*camera.h + performance.now()*0.05) % camera.h;
        ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI*2); ctx.fill();
      }
    }
  },
};