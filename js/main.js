const Game = {
  running: false, lastTick: 0, lastStockTick: 0,

  init() {
    this.canvas = document.getElementById('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
    AudioFX.init();

    document.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) {
        Player.keys[k] = true; e.preventDefault();
      }
      if (k === 'e' && this.running && !UI.menuOpen) Player.tryEnter();
      if (k === 'escape') { if (UI.menuOpen) UI.closeMenu(); else if (!UI.panel.classList.contains('hidden')) UI.closePanel(); else if (Player.inVehicle) Player.exitVehicle(); }
      if (k === 'f5' && this.running) { e.preventDefault(); Save.save(); UI.toast('💾 Сохранено','info'); }
      if (k === 'j' && this.running) Bank.openUI();
      if (k === 'k' && this.running) Stock.openUI();
      if (k === 'i' && this.running) Skins.openUI();
      if (k === 'b' && this.running) Construction.startBuild();
      if (k === 'l' && this.running) document.getElementById('missions').classList.toggle('hidden');
      if (k === 'h' && this.running) Religion.openUI();
      if (k === 'c' && this.running) City.openUI();
      if (k === 'n' && this.running) Country.openUI();
      if (k === 'p' && this.running) { AudioFX.enabled = !AudioFX.enabled; UI.toast('Звук: ' + (AudioFX.enabled?'вкл':'выкл'),'info'); }
      if (k === 'm' && this.running) this.showMap();
    });
    document.addEventListener('keyup', (e) => Player.keys[e.key.toLowerCase()] = false);

    document.querySelectorAll('.mob-btn').forEach(btn => {
      const key = btn.dataset.key;
      btn.addEventListener('touchstart', e => { e.preventDefault(); Player.keys[key] = true; if (key === 'e') Player.tryEnter(); });
      btn.addEventListener('touchend', e => { e.preventDefault(); Player.keys[key] = false; });
      btn.addEventListener('mousedown', e => { e.preventDefault(); Player.keys[key] = true; if (key === 'e') Player.tryEnter(); });
      btn.addEventListener('mouseup', e => { e.preventDefault(); Player.keys[key] = false; });
    });

    UI.init();
    this.loop();
  },

  showMap() {
    document.getElementById('panel-title').textContent = '🗺️ Карта';
    document.getElementById('panel-body').innerHTML = '<canvas id="big-map" width="500" height="500" style="background:#111;width:100%;border-radius:8px"></canvas>';
    UI.openPanel();
    const c = document.getElementById('big-map').getContext('2d');
    for (const b of World.buildings) {
      c.fillStyle = b.owner ? '#ffcc00' : '#444';
      c.fillRect((b.x/World.width)*500, (b.y/World.height)*500, 5, 5);
    }
    c.fillStyle = '#3498db';
    c.beginPath();
    c.arc((Player.x/World.width)*500, (Player.y/World.height)*500, 6, 0, Math.PI*2);
    c.fill();
  },

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  },

  start() { this.running = true; this.lastTick = performance.now(); },

  loop() {
    requestAnimationFrame(() => this.loop());
    if (!this.running) return;

    if (!UI.menuOpen && !Player.inVehicle) Player.update();
    else if (!UI.menuOpen && Player.inVehicle) Player.update();

    this.autoSaveTimer = (this.autoSaveTimer || 0) + 16;
    if (this.autoSaveTimer > 15000) {
      this.autoSaveTimer = 0;
      Save.save();
    }

    const now = performance.now();
    if (now - this.lastStockTick > 5000) {
      this.lastStockTick = now;
      Stock.tick();
    }
    if (now - this.lastTick > 30000) {
      this.lastTick = now;
      Economy.tick();
    }
    
    Weather.update(16);
    NPCManager.update(16);
    Missions.check();

    const camera = {
      x: Player.x - this.canvas.width / 2,
      y: Player.y - this.canvas.height / 2,
      w: this.canvas.width,
      h: this.canvas.height,
    };
    camera.x = Math.max(0, Math.min(World.width - camera.w, camera.x));
    camera.y = Math.max(0, Math.min(World.height - camera.h, camera.y));

    this.ctx.fillStyle = '#2a2a2a';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    World.draw(this.ctx, camera);
    NPCManager.draw(this.ctx, camera);
    Player.draw(this.ctx, camera);
    Weather.drawOverlay(this.ctx, camera);

    UI.updateLocation();
  }
};

window.addEventListener('DOMContentLoaded', () => Game.init());