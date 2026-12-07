const BuildingTypes = {
  HOME:    { name:'Квартира', color:'#8b6f47', icon:'🏠', price:15000, income:50 },
  SHOP:    { name:'Магазин', color:'#4a7c59', icon:'🏪', price:25000, income:120 },
  OFFICE:  { name:'Офис', color:'#3d5a80', icon:'🏢', price:40000, income:200 },
  FACTORY: { name:'Завод', color:'#7c4a4a', icon:'🏭', price:60000, income:350 },
  CLUB:    { name:'Клуб', color:'#5c2d91', icon:'🎭', price:80000, income:500 },
  CHURCH:  { name:'Церковь', color:'#c9a961', icon:'☦️', price:100000, income:400 },
  TOWNHALL:{ name:'Мэрия', color:'#1e3a8a', icon:'🏛️', price:150000, income:600 },
  PARLIAMENT:{ name:'Парламент', color:'#7c1d1d', icon:'🏰', price:250000, income:1000 },
};

const Buildings = {
  generate() {
    World.buildings = [];
    const keys = Object.keys(BuildingTypes);
    for (let gx = 0; gx < World.width; gx += 400) {
      for (let gy = 0; gy < World.height; gy += 400) {
        if (Math.random() > 0.2) {
          const k = keys[Math.floor(Math.random() * keys.length)];
          const t = BuildingTypes[k];
          World.buildings.push({
            id:'b_'+gx+'_'+gy, x:gx+130, y:gy+130, w:240, h:240,
            type:k, name:t.name, color:t.color, icon:t.icon,
            basePrice:t.price, income:t.income,
            owner:null, level:1, forSale:Math.random() > 0.3,
          });
        }
      }
    }
    // Гарантированные ключевые здания
    World.buildings.push(
      { id:'church_main', x:1350, y:550, w:240, h:240, type:'CHURCH', name:'Собор', color:'#c9a961', icon:'☦️', basePrice:100000, income:400, owner:null, level:1, forSale:true, special:true },
      { id:'townhall_main', x:550, y:1350, w:240, h:240, type:'TOWNHALL', name:'Мэрия', color:'#1e3a8a', icon:'🏛️', basePrice:150000, income:600, owner:null, level:1, forSale:true, special:true },
      { id:'parliament_main', x:2550, y:1350, w:240, h:240, type:'PARLIAMENT', name:'Парламент', color:'#7c1d1d', icon:'🏰', basePrice:250000, income:1000, owner:null, level:1, forSale:true, special:true },
    );
  },
  draw(ctx, camera) {
    for (const b of World.buildings) {
      const sx = b.x - camera.x, sy = b.y - camera.y;
      if (sx+b.w < 0 || sx > camera.w || sy+b.h < 0 || sy > camera.h) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(sx+8, sy+8, b.w, b.h);
      ctx.fillStyle = b.owner ? '#c9a961' : b.color; ctx.fillRect(sx, sy, b.w, b.h);
      ctx.strokeStyle = b.owner ? '#ffcc00' : '#222'; ctx.lineWidth = b.owner ? 4 : 2;
      ctx.strokeRect(sx, sy, b.w, b.h);
      ctx.font = '60px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.icon, sx+b.w/2, sy+b.h/2-20);
      ctx.font = 'bold 16px Arial'; ctx.fillStyle = '#fff';
      ctx.fillText(b.name + (b.owner ? ' ⭐' : ''), sx+b.w/2, sy+b.h-40);
      if (b.forSale && !b.owner) {
        ctx.fillStyle = '#ffcc00'; ctx.font = 'bold 14px Arial';
        ctx.fillText('ПРОДАЖА', sx+b.w/2, sy+b.h-15);
      }
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  },
  getAt(x, y) {
    return World.buildings.find(b => x >= b.x && x <= b.x+b.w && y >= b.y && y <= b.y+b.h);
  },
};