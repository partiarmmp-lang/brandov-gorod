const Country = {
  state: {
    isPresident: false,
    treasury: 0,
    gdp: 1000000,
    army: 0,
    laws: {
      freeTrade: false,
      universalIncome: false,
      military: false,
      religion: false,
    },
    term: 0,
    wars: 0,
    allies: 0,
  },

  reset() {
    this.state = {
      isPresident: false, treasury: 0, gdp: 1000000, army: 0,
      laws: { freeTrade:false, universalIncome:false, military:false, religion:false },
      term: 0, wars: 0, allies: 0,
    };
  },

  becomePresident() {
    const parl = World.buildings.find(b => b.id === 'parliament_main');
    if (!parl || parl.owner !== 'player') {
      UI.toast('Сначала купите Парламент','error'); return;
    }
    if (Economy.state.reputation < 300) {
      UI.toast('Нужно 300 репутации','error'); return;
    }
    if (!City.state.isMayor) {
      UI.toast('Сначала станьте мэром','error'); return;
    }
    this.state.isPresident = true;
    Economy.state.reputation += 100;
    AudioFX.mission();
    UI.toast('🌍 Вы избраны ПРЕЗИДЕНТОМ Брендовой Страны!','info');
    UI.updateHUD();
    this.openUI();
  },

  toggleLaw(law) {
    const names = {
      freeTrade:'Свободная торговля', universalIncome:'Базовый доход',
      military:'Военная мощь', religion:'Гос. религия'
    };
    const costs = { freeTrade:0, universalIncome:20000, military:50000, religion:10000 };
    if (!this.state.laws[law]) {
      if (costs[law] > 0 && this.state.treasury < costs[law]) {
        UI.toast(`Нужно ${costs[law]} ₽ из казны`,'error'); return;
      }
      this.state.treasury -= costs[law];
      this.state.laws[law] = true;
      if (law === 'freeTrade') this.state.gdp += 100000;
      if (law === 'military') this.state.army += 100;
      if (law === 'religion') Religion.state.faith += 50;
      UI.toast(`✅ Принят закон: ${names[law]}`,'info');
    } else {
      this.state.laws[law] = false;
      UI.toast(`❌ Отменён закон: ${names[law]}`,'info');
    }
    this.openUI();
  },

  fundTreasury(amount) {
    if (!Economy.canAfford(amount)) { UI.toast('Не хватает','error'); return; }
    Economy.spend(amount);
    this.state.treasury += amount;
    UI.toast(`В казну внесено ${amount} ₽`,'info');
    this.openUI();
  },

  startWar() {
    if (!this.state.isPresident) return;
    if (this.state.army < 50) { UI.toast('Мало армии (нужно 50+)','error'); return; }
    if (this.state.treasury < 30000) { UI.toast('Нужно 30 000 ₽','error'); return; }
    this.state.treasury -= 30000;
    this.state.army -= 20;
    this.state.wars++;
    const win = Math.random() < 0.5;
    if (win) {
      this.state.treasury += 80000;
      this.state.gdp += 200000;
      Economy.state.reputation += 30;
      UI.toast('⚔️ Победа! +80 000 ₽ казны, +репутация','info');
    } else {
      this.state.gdp = Math.max(500000, this.state.gdp - 100000);
      this.state.army = Math.max(0, this.state.army - 30);
      UI.toast('💀 Поражение. Потеряно 100 000 ВВП и армия','error');
    }
    this.openUI();
  },

  signAlliance() {
    if (!this.state.isPresident) return;
    if (this.state.treasury < 20000) { UI.toast('Нужно 20 000 ₽','error'); return; }
    this.state.treasury -= 20000;
    this.state.allies++;
    this.state.gdp += 50000;
    UI.toast(`🤝 Союз заключён! Всего союзников: ${this.state.allies}`,'info');
    this.openUI();
  },

  dailyTick() {
    if (!this.state.isPresident) return;
    this.state.term++;
    this.state.gdp += Math.floor(this.state.gdp * 0.001);
    const tax = Math.floor(this.state.gdp * 0.0005);
    this.state.treasury += tax;
    if (this.state.laws.universalIncome) {
      if (this.state.treasury >= 10000) {
        this.state.treasury -= 10000;
        Economy.state.money += 3000;
        UI.toast('🌍 Базовый доход: +3000 ₽','info');
        UI.updateHUD();
      }
    }
    if (this.state.laws.military) this.state.treasury = Math.max(0, this.state.treasury - 10000);
    if (this.state.treasury >= 20000) {
      this.state.treasury -= 20000;
      Economy.state.money += 20000;
      UI.toast('🌍 Зарплата президента: +20 000 ₽','info');
      UI.updateHUD();
    }
    if (this.state.term % 60 === 0 && this.state.gdp < 800000) {
      this.state.isPresident = false;
      UI.toast('❌ Вас сняли с должности президента!','error');
      UI.updateHUD();
    }
  },

  getIncomeBonus() {
    let bonus = 0;
    if (this.state.laws.freeTrade) bonus += 20;
    return bonus;
  },

  openUI() {
    if (!this.state.isPresident) {
      document.getElementById('panel-title').textContent = '🌍 Парламент';
      document.getElementById('panel-body').innerHTML = `
        <p>Вы пока не президент. Требования:</p>
        <ul style="margin:15px 0;padding-left:20px;line-height:1.8">
          <li>✅ Купите здание Парламента (${World.buildings.find(b=>b.id==='parliament_main')?.basePrice.toLocaleString('ru-RU')} ₽)</li>
          <li>✅ Наберите 300 репутации (у вас: ${Economy.state.reputation})</li>
          <li>✅ Станьте мэром города</li>
        </ul>
        <button onclick="Country.becomePresident()" style="width:100%">🌍 Баллотироваться в президенты</button>
      `;
      UI.openPanel();
      return;
    }
    const s = this.state;
    document.getElementById('panel-title').textContent = '🌍 Парламент — Управление страной';
    document.getElementById('panel-body').innerHTML = `
      <p>👤 Статус: <b style="color:#4caf50">ПРЕЗИДЕНТ</b> (срок: ${s.term} дн.)</p>
      <p>💰 Казна: <b>${Math.floor(s.treasury).toLocaleString('ru-RU')} ₽</b></p>
      <p>📊 ВВП: <b>${Math.floor(s.gdp).toLocaleString('ru-RU')} ₽</b></p>
      <p>⚔️ Армия: <b>${s.army}</b></p>
      <p>🤝 Союзников: <b>${s.allies}</b> | Войн: <b>${s.wars}</b></p>
      <p>📈 Бонус к доходу: <b>+${this.getIncomeBonus()}%</b></p>
      <hr style="margin:15px 0;border-color:#333">
      <h3 style="color:#ffcc00;margin-bottom:10px">📜 Законы:</h3>
      <button onclick="Country.toggleLaw('freeTrade')" style="width:100%;background:${s.laws.freeTrade?'#4caf50':'#666'}">🌐 Свободная торговля (+20% доход) ${s.laws.freeTrade?'ВКЛ':'ВЫКЛ'}</button>
      <button onclick="Country.toggleLaw('universalIncome')" style="width:100%;background:${s.laws.universalIncome?'#4caf50':'#666'}">💸 Базовый доход (+3000₽/день) ${s.laws.universalIncome?'ВКЛ':'ВЫКЛ'}</button>
      <button onclick="Country.toggleLaw('military')" style="width:100%;background:${s.laws.military?'#4caf50':'#666'}">⚔️ Военная мощь (+100 армии) ${s.laws.military?'ВКЛ':'ВЫКЛ'}</button>
      <button onclick="Country.toggleLaw('religion')" style="width:100%;background:${s.laws.religion?'#4caf50':'#666'}">☦️ Гос. религия (+50 веры) ${s.laws.religion?'ВКЛ':'ВЫКЛ'}</button>
      <hr style="margin:15px 0;border-color:#333">
      <h3 style="color:#ffcc00;margin-bottom:10px">🌍 Действия:</h3>
      <button onclick="Country.startWar()" style="width:100%;background:#7c1d1d">⚔️ Начать войну (риск!)</button>
      <button onclick="Country.signAlliance()" style="width:100%;background:#4caf50">🤝 Заключить союз (20 000 ₽)</button>
      <hr style="margin:15px 0;border-color:#333">
      <label>Пополнить казну:</label>
      <input id="treasury-amount" type="number" value="50000" style="width:100%">
      <button onclick="Country.fundTreasury(+document.getElementById('treasury-amount').value)" style="width:100%;margin-top:8px">💰 Внести в казну</button>
    `;
    UI.openPanel();
  },
};