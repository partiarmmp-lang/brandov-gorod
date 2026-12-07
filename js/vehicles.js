const CarTypes = {
  SEDAN:  { name:'Седан', color:'#c0392b', price:8000, speed:4 },
  SPORT:  { name:'Спорткар', color:'#f1c40f', price:35000, speed:7 },
  SUV:    { name:'Внедорожник', color:'#27ae60', price:18000, speed:3.5 },
  LUXURY: { name:'Люкс', color:'#8e44ad', price:90000, speed:6 },
};

const Vehicles = {
  playerCar: null,
  spawnTraffic() {
    World.cars = [];
    for (let i = 0; i < 25; i++) {
      const road = World.roads[Math.floor(Math.random()*World.roads.length)];
      const vertical = road.w < road.h;
      let x, y;
      if (vertical) { x = road.x + road.w/2 - 20; y = Math.random()*World.height; }
      else { x = Math.random()*World.width; y = road.y + road.h/2 - 20; }
      const keys = Object.keys(CarTypes);
      const k = keys[Math.floor(Math.random()*keys.length)];
      World.cars.push({ id:'traffic_'+i, x, y, w:40, h:40, type:k, color:CarTypes[k].color, owned:false });
    }
    const shopX = 750, shopY = 750;
    Object.keys(CarTypes).forEach((k, i) => {
      World.cars.push({ id:'shop_'+k, x:shopX+(i%2)*80, y:shopY+Math.floor(i/2)*80, w:40, h:40, type:k, color:CarTypes[k].color, owned:false, forSale:true });
    });
  },
  drawAll(ctx, camera) {
    for (const c of World.cars) this.draw(ctx, camera, c);
    if (this.playerCar) this.draw(ctx, camera, this.playerCar, true);
  },
  draw(ctx, camera, car, isPlayer=false) {
    const sx = car.x - camera.x, sy = car.y - camera.y;
    if (sx+car.w < 0 || sx > camera.w || sy+car.h < 0 || sy > camera.h) return;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(sx+3, sy+3, car.w, car.h);
    ctx.fillStyle = car.color; ctx.fillRect(sx, sy, car.w, car.h);
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(sx+8, sy+8, car.w-16, car.h-16);
    if (isPlayer) { ctx.strokeStyle = '#ffcc00'; ctx.lineWidth = 3; ctx.strokeRect(sx-2, sy-2, car.w+4, car.h+4); }
    if (car.forSale) { ctx.fillStyle = '#ffcc00'; ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center'; ctx.fillText('$', sx+car.w/2, sy-5); ctx.textAlign = 'left'; }
  },
  getAt(x, y) {
    const all = this.playerCar ? [...World.cars, this.playerCar] : World.cars;
    return all.find(c => x >= c.x && x <= c.x+c.w && y >= c.y && y <= c.y+c.h);
  },
};