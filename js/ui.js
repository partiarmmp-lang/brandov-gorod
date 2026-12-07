const UI = {
  menuOpen: false,
  init() {
    this.moneyEl = document.getElementById('money');
    this.propsEl = document.getElementById('properties');
    this.carsEl = document.getElementById('cars');
    this.repEl = document.getElementById('reputation');
    this.locEl = document.getElementById('location');
    this.bankEl = document.getElementById('bank');
    this.stocksEl = document.getElementById('stocks');
    this.faithEl = document.getElementById('faith');
    this.cityEl = document.getElementById('cityrank');
    this.menu = document.getElementById('interact-menu');
    this.menuTitle = document.getElementById('interact-title');
    this.menuOptions = document.getElementById('interact-options');
    this.mainMenu = document.getElementById('main-menu');
    this.toastBox = document.getElementById('toast-container');
    this.panel = document.getElementById('panel');
    this.panelBody = document.getElementById('panel-body');

    document.getElementById('btn-new').onclick = () => {
      this.mainMenu.classList.add('hidden');
      Save.reset(); Economy.reset(); Player.reset(); Bank.reset(); Stock.reset();
      Religion.reset(); City.reset(); Country.reset(); Skins.reset(); Missions.reset();
      World.init(); Weather.reset();
      this.updateHUD(); Game.start();
    };
    document.getElementById('btn-load').onclick = () => {
      if (!Save.hasSave()) { this.toast('Нет сохранения','error'); return; }
      this.mainMenu.classList.add('hidden'); Save.load(); this.updateHUD(); Game.start();
    };
    document.getElementById('panel-close').onclick = () => this.closePanel();
  },
  updateHUD() {
    this.moneyEl.textContent = Math.floor(Economy.state.money).toLocaleString('ru-RU');
    this.bankEl.textContent = Math.floor(Bank.state.deposit).toLocaleString('ru-RU');
    this.stocksEl.textContent = Stock.portfolioValue().toLocaleString('ru-RU');
    this.propsEl.textContent = Economy.state.properties.length;
    this.carsEl.textContent = Economy.state.cars.length;
    this.repEl.textContent = Economy.state.reputation;
    this.faithEl.textContent = Religion.state.faith;
    let rank = 'Гражданин';
    if (Country.state.isPresident) rank = '🌍 Президент';
    else if (City.state.isMayor) rank = '🏛️ Мэр';
    else if (Religion.state.rank !== 'Мирянин') rank = '☦️ ' + Religion.state.rank;
    this.cityEl.textContent = rank;
  },
  updateLocation() {
    if (Player.inVehicle && Vehicles.playerCar) this.locEl.textContent = `📍 ${CarTypes[Vehicles.playerCar.type].name}`;
    else {
      const b = Buildings.getAt(Player.x, Player.y);
      this.locEl.textContent = b ? `📍 ${b.name}` : '📍 Улица';
    }
  },
  openMenu(title, options) {
    this.menuOpen = true; this.menuTitle.textContent = title;
    this.menuOptions.innerHTML = '';
    options.forEach(opt => {
      const div = document.createElement('div');
      div.className = 'interact-option' + (opt.disabled ? ' disabled' : '');
      let priceHtml = '';
      if (opt.price !== undefined) {
        const ok = Economy.canAfford(opt.price);
        priceHtml = `<span class="price ${ok?'':'no'}">${opt.price.toLocaleString('ru-RU')} ₽</span>`;
      }
      div.innerHTML = opt.text + priceHtml;
      if (!opt.disabled) {
        div.onclick = () => { opt.action(); AudioFX.click(); this.closeMenu(); };
      }
      this.menuOptions.appendChild(div);
    });
    this.menu.classList.remove('hidden');
  },
  closeMenu() { this.menuOpen = false; this.menu.classList.add('hidden'); },
  openPanel() { this.panel.classList.remove('hidden'); },
  closePanel() { this.panel.classList.add('hidden'); },
  toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    this.toastBox.appendChild(el);
    setTimeout(() => {
      el.style.transition = '0.3s'; el.style.opacity = '0'; el.style.transform = 'translateX(400px)';
      setTimeout(() => el.remove(), 300);
    }, 2500);
  },
};