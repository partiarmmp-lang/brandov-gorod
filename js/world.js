const World = {
  width: 3000, height: 3000, roads: [], buildings: [], cars: [],
  init() {
    this.roads = [];
    for (let i = 200; i < this.width; i += 400) {
      this.roads.push({ x:i, y:0, w:80, h:this.height });
      this.roads.push({ x:0, y:i, w:this.width, h:80 });
    }
    Buildings.generate();
    Vehicles.spawnTraffic();
    Construction.reset();
    NPCManager.reset();
  },
  isOnRoad(x, y) {
    return this.roads.some(r => x >= r.x-20 && x <= r.x+r.w+20 && y >= r.y-20 && y <= r.y+r.h+20);
  },
  collides(x, y, radius=15) {
    for (const b of this.buildings) {
      if (x+radius > b.x && x-radius < b.x+b.w && y+radius > b.y && y-radius < b.y+b.h) return b;
    }
    return null;
  },
  draw(ctx, camera) {
    ctx.fillStyle = '#1e3a1e'; ctx.fillRect(0, 0, camera.w, camera.h);
    ctx.fillStyle = '#555';
    for (const r of this.roads) ctx.fillRect(r.x-camera.x-15, r.y-camera.y-15, r.w+30, r.h+30);
    ctx.fillStyle = '#333';
    for (const r of this.roads) ctx.fillRect(r.x-camera.x, r.y-camera.y, r.w, r.h);
    ctx.strokeStyle = '#ffcc00'; ctx.setLineDash([30,30]); ctx.lineWidth = 3;
    for (const r of this.roads) {
      ctx.beginPath();
      if (r.w < r.h) { ctx.moveTo(r.x+r.w/2-camera.x, r.y-camera.y); ctx.lineTo(r.x+r.w/2-camera.x, r.y+r.h-camera.y); }
      else { ctx.moveTo(r.x-camera.x, r.y+r.h/2-camera.y); ctx.lineTo(r.x+r.w-camera.x, r.y+r.h/2-camera.y); }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    Buildings.draw(ctx, camera);
    Construction.draw(ctx, camera);
    Vehicles.drawAll(ctx, camera);
  }
};