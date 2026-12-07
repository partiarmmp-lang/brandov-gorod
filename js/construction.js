const Construction = {
  plots: [], buildMode: false,
  reset() {
    this.plots = [];
    for (let gx = 0; gx < World.width; gx += 400) {
      for (let gy = 0; gy < World.height; gy += 400) {
        const occupied = World.buildings.some(b => b.x >= gx && b.x < gx+400 && b.y >= gy && b.y < gy+400);
        if (!occupied) this.plots.push({ x:gx+130, y:gy+130, w:240, h:240, built:null });
      }
    }
  },
  startBuild() { this.buildMode = true; UI.toast('Подойдите к свободному участку и нажмите E','info'); },
  tryBuild(plot) {
    if (plot.built) { UI.toast('Уже занято','error'); return; }
    const opts = Object.entries(BuildingTypes).map(([k,t]) => ({
      text: `Построить ${t.icon} ${t.name}`, price: t.price,
      action: () => this.build(plot, k),
    }));
    UI.openMenu('🏗️ Что строим?', opts);
  },
  build(plot, k) {
    const t = BuildingTypes[k];
    if (!Economy.canAfford(t.price)) { UI.toast(`Нужно ${t.price} ₽`,'error'); return; }
    Economy.spend(t.price);
    plot.built = {
      id:'built_'+plot.x+'_'+plot.y, x:plot.x, y:plot.y, w:plot.w, h:plot.h,
      type:k, name:t.name, color:t.color, icon:t.icon,
      basePrice:t.price, income:t.income,
      owner:'player', level:1, forSale:false,
    };
    World.buildings.push(plot.built);
    Economy.state.properties.push(plot.built.id);
    Economy.state.reputation += 10;
    UI.toast(`${t.icon} ${t.name} построен!`,'info');
    this.buildMode = false; UI.updateHUD();
  },
  draw(ctx, camera) {
    for (const p of this.plots) {
      if (p.built) continue;
      const sx = p.x-camera.x, sy = p.y-camera.y;
      if (sx+p.w < 0 || sx > camera.w || sy+p.h < 0 || sy > camera.h) continue;
      ctx.fillStyle = this.buildMode ? 'rgba(76,175,80,0.4)' : 'rgba(76,175,80,0.15)';
      ctx.fillRect(sx, sy, p.w, p.h);
      ctx.strokeStyle = this.buildMode ? '#4caf50' : 'rgba(76,175,80,0.4)';
      ctx.setLineDash([10,10]); ctx.lineWidth = 2; ctx.strokeRect(sx, sy, p.w, p.h); ctx.setLineDash([]);
      ctx.fillStyle = '#4caf50'; ctx.font = 'bold 16px Arial'; ctx.textAlign = 'center';
      ctx.fillText('СВОБОДНЫЙ УЧАСТОК', sx+p.w/2, sy+p.h/2);
    }
    ctx.textAlign = 'left';
  },
  getAt(x, y) { return this.plots.find(p => !p.built && x >= p.x && x <= p.x+p.w && y >= p.y && y <= p.y+p.h); },
};