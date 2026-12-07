const Save = {
  KEY: 'brandov_gorod_save_v1',
  hasSave() { return !!localStorage.getItem(this.KEY); },
  save() {
    const data = {
      economy: Economy.state, bank: Bank.state, stock: Stock.portfolio,
      religion: Religion.state, city: City.state, country: Country.state,
      skins: { owned:Skins.owned, current:Skins.current },
      missions: { active: Missions.active.map(m => ({ id:m.id, done:m.done })) },
      player: { x:Player.x, y:Player.y, inVehicle:Player.inVehicle },
      playerCarId: Vehicles.playerCar ? Vehicles.playerCar.id : null,
      weather: { time: Weather.time, type: Weather.weatherType },
      buildings: World.buildings.map(b => ({ id:b.id, owner:b.owner, level:b.level, forSale:b.forSale })),
      cars: World.cars.map(c => ({ id:c.id, owned:c.owned, forSale:c.forSale })),
      plots: Construction.plots.map(p => ({ x:p.x, y:p.y, built:p.built })),
    };
    localStorage.setItem(this.KEY, JSON.stringify(data));
  },
  load() {
    const data = JSON.parse(localStorage.getItem(this.KEY));
    if (!data) return;
    World.init(); Player.reset();
    Economy.state = data.economy; Bank.state = data.bank;
    Religion.state = data.religion; City.state = data.city; Country.state = data.country;
    Skins.owned = data.skins.owned; Skins.current = data.skins.current;
    Missions.reset();
    data.missions.active.forEach(s => { const m = Missions.active.find(x => x.id === s.id); if (m) m.done = s.done; });
    Stock.portfolio = data.stock || {};
    Weather.time = data.weather.time; Weather.weatherType = data.weather.type;
    for (const s of data.buildings) { const b = World.buildings.find(x => x.id === s.id); if (b) { b.owner = s.owner; b.level = s.level; b.forSale = s.forSale; } }
    for (const s of data.cars) { const c = World.cars.find(x => x.id === s.id); if (c) { c.owned = s.owned; c.forSale = s.forSale; } }
    for (const s of data.plots) { const p = Construction.plots.find(x => x.x === s.x && x.y === s.y); if (p) p.built = s.built; }
    Player.x = data.player.x; Player.y = data.player.y;
    if (data.player.inVehicle && data.playerCarId) {
      const car = World.cars.find(c => c.id === data.playerCarId);
      if (car) { Vehicles.playerCar = car; Player.inVehicle = true; }
    }
    UI.toast('Игра загружена','info');
  },
  reset() { localStorage.removeItem(this.KEY); },
};