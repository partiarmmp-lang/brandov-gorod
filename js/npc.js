const NPCManager = {
  npcs: [],
  reset() { this.npcs = []; for (let i = 0; i < 20; i++) this.spawn(); },
  spawn() {
    this.npcs.push({
      x: Math.random()*World.width, y: Math.random()*World.height,
      targetX: Math.random()*World.width, targetY: Math.random()*World.height,
      speed: 1 + Math.random()*1.5,
      color: `hsl(${Math.random()*360},60%,55%)`,
      cooldown: 0,
    });
  },
  update(dt) {
    for (const n of this.npcs) {
      const dx = n.targetX-n.x, dy = n.targetY-n.y, d = Math.hypot(dx,dy);
      if (d < 5) { n.targetX = Math.random()*World.width; n.targetY = Math.random()*World.height; }
      else { n.x += (dx/d)*n.speed; n.y += (dy/d)*n.speed; }
      n.cooldown -= dt;
      if (n.cooldown <= 0) {
        const b = Buildings.getAt(n.x, n.y);
        if (b && b.owner === 'player' && (b.type === 'SHOP' || b.type === 'CLUB')) {
          const tip = Math.floor(5 + Math.random()*15) * b.level;
          Economy.state.money += tip;
          n.cooldown = 5000;
          UI.updateHUD();
        }
      }
    }
  },
  draw(ctx, camera) {
    for (const n of this.npcs) {
      const sx = n.x-camera.x, sy = n.y-camera.y;
      if (sx < -20 || sx > camera.w+20 || sy < -20 || sy > camera.h+20) continue;
      ctx.fillStyle = n.color; ctx.beginPath(); ctx.arc(sx, sy, 10, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#f5cba7'; ctx.beginPath(); ctx.arc(sx, sy-4, 6, 0, Math.PI*2); ctx.fill();
    }
  },
};