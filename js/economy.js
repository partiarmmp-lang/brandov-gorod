const Economy = {
  state: { money:10000, properties:[], cars:[], reputation:0, investments:[], businesses:[], totalEarned:0 },
  reset() { this.state = { money:10000, properties:[], cars:[], reputation:0, investments:[], businesses:[], totalEarned:0 }; },
  canAfford(p) { return this.state.money >= p; },
  spend(a) { this.state.money -= a; },
  earn(a) { this.state.money += a; this.state.totalEarned += a; UI.toast(`+${a} ₽`,'info'); },
  buyBuilding(b) {
    const price = b.basePrice * b.level;
    if (!this.canAfford(price)) { UI.toast(`Не хватает ${price-this.state.money} ₽`,'error'); return false; }
    this.spend(price); b.owner = 'player'; b.forSale = false;
    this.state.properties.push(b.id); this.state.reputation += 5;
    AudioFX.buy();
    UI.toast(`Куплено: ${b.name} за ${price} ₽`,'info'); UI.updateHUD();
    return true;
  },
  upgradeBuilding(b) {
    const cost = b.basePrice * 0.5 * b.level;
    if (!this.canAfford(cost)) { UI.toast(`Не хватает`,'error'); return false; }
    this.spend(cost); b.level += 1; this.state.reputation += 3;
    UI.toast(`${b.name} улучшен до уровня ${b.level}`,'info'); UI.updateHUD();
    return true;
  },
  sellBuilding(b) {
    if (b.owner !== 'player') return;
    const price = Math.floor(b.basePrice * b.level * 0.8);
    this.earn(price); b.owner = null; b.forSale = true;
    this.state.properties = this.state.properties.filter(id => id !== b.id);
    UI.toast(`Продано: ${b.name} за ${price} ₽`,'info'); UI.updateHUD();
  },
  buyCar(car) {
    const price = CarTypes[car.type].price;
    if (!this.canAfford(price)) { UI.toast('Не хватает','error'); return false; }
    this.spend(price); car.owned = true; car.forSale = false;
    this.state.cars.push(car.id); this.state.reputation += 3;
    AudioFX.buy();
    UI.toast(`Куплено авто: ${CarTypes[car.type].name}`,'info'); UI.updateHUD();
    return true;
  },
  tick() {
    let total = 0;
    const bonus = Religion.state.incomeBonus + City.getIncomeBonus() + Country.getIncomeBonus();
    for (const id of this.state.properties) {
      const b = World.buildings.find(x => x.id === id);
      if (b) total += Math.floor(b.income * b.level * (1 + bonus/100));
    }
    if (total > 0) {
      this.state.money += total;
      this.state.totalEarned += total;
      UI.toast(`💰 Доход: +${total} ₽ (бонус +${bonus}%)`,'info');
      UI.updateHUD();
    }
  },
};