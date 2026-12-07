const Player = {
  x:0, y:0, speed:4, size:20, keys:{}, inVehicle:false,
  reset() { this.x = 400; this.y = 400; this.inVehicle = false; Vehicles.playerCar = null; },
  update() { this.inVehicle && Vehicles.playerCar ? this.moveVehicle() : this.moveOnFoot(); },
  moveOnFoot() {
    let dx = 0, dy = 0;
    if (this.keys['w'] || this.keys['ArrowUp']) dy -= 1;
    if (this.keys['s'] || this.keys['ArrowDown']) dy += 1;
    if (this.keys['a'] || this.keys['ArrowLeft']) dx -= 1;
    if (this.keys['d'] || this.keys['ArrowRight']) dx += 1;
    if (dx === 0 && dy === 0) return;
    const len = Math.hypot(dx, dy);
    const nx = this.x + (dx/len)*this.speed, ny = this.y + (dy/len)*this.speed;
    if (!World.collides(nx, this.y, this.size)) this.x = nx;
    if (!World.collides(this.x, ny, this.size)) this.y = ny;
    this.x = Math.max(20, Math.min(World.width-20, this.x));
    this.y = Math.max(20, Math.min(World.height-20, this.y));
  },
  moveVehicle() {
    const car = Vehicles.playerCar; if (!car) return;
    const spd = CarTypes[car.type].speed;
    let dx = 0, dy = 0;
    if (this.keys['w'] || this.keys['ArrowUp']) dy -= 1;
    if (this.keys['s'] || this.keys['ArrowDown']) dy += 1;
    if (this.keys['a'] || this.keys['ArrowLeft']) dx -= 1;
    if (this.keys['d'] || this.keys['ArrowRight']) dx += 1;
    if (dx === 0 && dy === 0) return;
    const len = Math.hypot(dx, dy);
    const nx = car.x + (dx/len)*spd, ny = car.y + (dy/len)*spd;
    if (!World.collides(nx, car.y, 20)) car.x = nx;
    if (!World.collides(car.x, ny, 20)) car.y = ny;
    car.x = Math.max(20, Math.min(World.width-40, car.x));
    car.y = Math.max(20, Math.min(World.height-40, car.y));
    this.x = car.x + car.w/2; this.y = car.y + car.h/2;
  },
  draw(ctx, camera) {
    if (this.inVehicle) return;
    const sx = this.x - camera.x, sy = this.y - camera.y;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(sx+3, sy+this.size+3, this.size, this.size/2, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = Skins.getCurrentColor(); ctx.beginPath(); ctx.arc(sx, sy, this.size, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#f5cba7'; ctx.beginPath(); ctx.arc(sx, sy-5, this.size*0.6, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ffcc00'; ctx.beginPath(); ctx.arc(sx+10, sy-5, 3, 0, Math.PI*2); ctx.fill();
  },
  tryEnter() {
    const plot = Construction.getAt(this.x, this.y);
    if (plot) { Construction.tryBuild(plot); return; }
    const car = Vehicles.getAt(this.x, this.y);
    if (car) {
      if (car.forSale) { UI.openMenu('Автосалон: ' + CarTypes[car.type].name, [{ text:`Купить за ${CarTypes[car.type].price} ₽`, action: () => Economy.buyCar(car) }]); return; }
      if (car.owned) { Vehicles.playerCar = car; this.inVehicle = true; UI.toast(`Вы сели в ${CarTypes[car.type].name}`); return; }
      UI.toast('Не ваша машина','error'); return;
    }
    const b = Buildings.getAt(this.x, this.y);
    if (b) { this.enterBuilding(b); return; }
    UI.toast('Нечего использовать','error');
  },
  enterBuilding(b) {
    if (b.name === 'Собор' || b.type === 'CHURCH') { Religion.openUI(); return; }
    if (b.name === 'Мэрия' || b.type === 'TOWNHALL') { City.openUI(); return; }
    if (b.name === 'Парламент' || b.type === 'PARLIAMENT') { Country.openUI(); return; }
    const options = [];
    if (b.owner === 'player') {
      options.push({ text:'🚪 Зайти внутрь', action:() => Interiors.enter(b) });
      options.push({ text:`⬆️ Улучшить (ур. ${b.level} → ${b.level+1})`, price:Math.floor(b.basePrice*0.5*b.level), action:() => Economy.upgradeBuilding(b) });
      options.push({ text:'💵 Собрать доход', action:() => Economy.earn(b.income*b.level) });
      options.push({ text:'💸 Продать', price:Math.floor(b.basePrice*b.level*0.8), action:() => Economy.sellBuilding(b) });
    } else if (b.forSale) {
      options.push({ text:`Купить ${b.name}`, price:b.basePrice*b.level, action:() => Economy.buyBuilding(b) });
    } else {
      options.push({ text:'Здание занято', disabled:true });
    }
    UI.openMenu(`${b.icon} ${b.name}`, options);
  },
  exitVehicle() {
    if (!this.inVehicle) return;
    const car = Vehicles.playerCar;
    if (car) { this.x = car.x + car.w + 25; this.y = car.y + car.h/2; }
    this.inVehicle = false; Vehicles.playerCar = null;
    UI.toast('Вы вышли из машины');
  },
};