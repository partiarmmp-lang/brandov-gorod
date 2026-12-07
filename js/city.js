const City = {
  state: {
    isMayor: false,
    budget: 0,
    taxRate: 5,
    popularity: 50,
    laws: {
      business: false,
      welfare: false,
      police: false,
      culture: false,
    },
    term: 0,
  },

  reset() {
    this.state = {
      isMayor: false, budget: 0, taxRate: 5, popularity: 50,
      laws: { business:false, welfare:false, police:false, culture:false },
      term: 0,
    };
  },

  becomeMayor() {
    const townhall = World.buildings.find(b => b.id === 'townhall_main');
    if (!townhall || townhall.owner !== 'player') {
      UI.toast('Сначала купите здание Мэрии','error'); return;
    }
    if (Economy.state.reputation < 100) {
      UI.toast('Нужно 100 репутации','error'); return;
    }
    this.state.isMayor = true;
    Economy.state.reputation += 50;
    AudioFX.mission();
    UI.toast('🏛️ Вы избраны Мэром Брендова Города!','info');
    UI.updateHUD();
    this.openUI();
  },

  setTax(rate) {
    rate = Math.max(0, Math.min(30, rate));
    this.state.taxRate = rate;
    UI.toast(`Налог установлен: ${rate}%`,'info');
    this.openUI();
  },

  toggleLaw(law) {
    const names = { business:'Поддержка бизнеса', welfare:'Соцвыплаты', police:'Полиция', culture:'Культура' };
    const costs = { business:0, welfare:5000, police:8000, culture:3000 };
    if (!this.state.laws[law]) {
      if (costs[law] > 0 && this.state.budget < costs[law]) {
        UI.toast(`Нужно ${costs[law]} ₽ из бюджета`,'error'); return;
      }
      this.state.budget -= costs[law];
      this.state.laws[law] = true;
      if (law === 'business') this.state.taxRate = Math.max(0, this.state.taxRate - 5);
      if (law === 'welfare' || law === 'culture') this.state.popularity = Math.min(100, this.state.popularity + 10);
      if (law === 'police') this.state.popularity = Math.min(100, this.state.popularity + 5);
      UI.toast(`✅ Принят закон: ${names[law]}`,'info');
    } else {
      this.state.laws[law] = false;
      UI.toast(`❌ Отменён закон: ${names[law]}`,'info');
    }
    this.openUI();
  },

  fundBudget(amount) {
    if (!Economy.canAfford(amount)) { UI.toast('Не хватает','error'); return; }
    Economy.spend(amount);
    this.state.budget += amount;
    UI.toast(`В бюджет внесено ${amount} ₽`,'info');
    this.openUI();
  },

  dailyTick() {
    if (!this.state.isMayor) return;
    this.state.term++;
    let tax = 0;
    for (const id of Economy.state.properties) {
      const b = World.buildings.find(x => x.id === id);
      if (b) tax += Math.floor(b.income * b.level * (this.state.taxRate/100));
    }
    this.state.budget += tax;
    if (this.state.laws.welfare) {
      const cost = 3000;
      if (this.state.budget >= cost) {
        this.state.budget -= cost;
        this.state.popularity = Math.min(100, this.state.popularity + 2);
      } else this.state.popularity = Math.max(0, this.state.popularity - 3);
    }
    if (this.state.laws.police) this.state.budget = Math.max(0, this.state.budget - 8000);
    if (this.state.laws.culture) this.state.budget = Math.max(0, this.state.budget - 3000);
    if (this.state.budget >= 5000) {
      this.state.budget -= 5000;
      Economy.state.money += 5000;
      UI.toast('🏛️ Зарплата мэра: +5000 ₽','info');
      UI.updateHUD();
    }
    if (this.state.term % 30 === 0 && this.state.popularity < 30) {
      this.state.isMayor = false;
      UI.toast('❌ Вас сняли с должности мэра!','error');
      UI.updateHUD();
    }
  },

  getIncomeBonus() {
    let bonus = 0;
    if (this.state.laws.business) bonus += 15;
    if (this.state.laws.culture) bonus += 10;
    return bonus;
  },

  openUI() {
    if (!this.state.isMayor) {
      document.getElementById('panel-title').textContent = '🏛️ Мэрия';
      document.getElementById('panel-body').innerHTML = `
        <p>Вы пока не мэр. Чтобы стать мэром:</p>
        <ul style="margin:15px 0;padding-left:20px;line-height:1.8">
          <li>✅ Купите здание Мэрии (${World.buildings.find(b=>b.id==='townhall_main')?.basePrice.toLocaleString('ru-RU')} ₽)</li>
          <li>✅ Наберите 100 репутации (у вас: ${Economy.state.reputation})</li>
          <li>✅ Нажмите кнопку ниже</li>
        </ul>
        <button onclick="City.becomeMayor()" style="width:100%">🏛️ Баллотироваться в мэры</button>
        <p style="margin-top:15px;color:#888;font-size:12px">Мэр управляет налогами и законами города, получает зарплату и влияет на доход бизнеса.</p>
      `;
      UI.openPanel();
      return;
    }
    const s = this.state;
    document.getElementById('panel-title').textContent = '🏛️ Мэрия — Управление городом';
    document.getElementById('panel-body').innerHTML = `
      <p>👤 Статус: <b style="color:#4caf50">МЭР</b> (срок: ${s.term} дн.)</p>
      <p>💰 Бюджет: <b>${Math.floor(s.budget).toLocaleString('ru-RU')} ₽</b></p>
      <p>📊 Популярность: <b>${s.popularity}/100</b> ${s.popularity < 30 ? '(риск снятия!)' : ''}</p>
      <p>💸 Налог: <b>${s.taxRate}%</b></p>
      <p>📈 Бонус к доходу бизнеса: <b>+${this.getIncomeBonus()}%</b></p>
      <hr style="margin:15px 0;border-color:#333">
      <label>Налоговая ставка (0-30%):</label>
      <input id="tax-input" type="number" value="${s.taxRate}" min="0" max="30" style="width:100%">
      <button onclick="City.setTax(+document.getElementById('tax-input').value)" style="width:100%;margin-top:8px">Установить налог</button>
      <hr style="margin:15px 0;border-color:#333">
      <h3 style="color:#ffcc00;margin-bottom:10px">📜 Законы:</h3>
      <button onclick="City.toggleLaw('business')" style="width:100%;background:${s.laws.business?'#4caf50':'#666'}">💼 Поддержка бизнеса (-5% налог, +15% доход) ${s.laws.business?'ВКЛ':'ВЫКЛ'}</button>
      <button onclick="City.toggleLaw('welfare')" style="width:100%;background:${s.laws.welfare?'#4caf50':'#666'}">🏥 Соцвыплаты (-5000₽/день, +популярность) ${s.laws.welfare?'ВКЛ':'ВЫКЛ'}</button>
      <button onclick="City.toggleLaw('police')" style="width:100%;background:${s.laws.police?'#4caf50':'#666'}">👮 Полиция (-8000₽/день, +популярность) ${s.laws.police?'ВКЛ':'ВЫКЛ'}</button>
      <button onclick="City.toggleLaw('culture')" style="width:100%;background:${s.laws.culture?'#4caf50':'#666'}">🎭 Культура (-3000₽/день, +10% доход) ${s.laws.culture?'ВКЛ':'ВЫКЛ'}</button>
      <hr style="margin:15px 0;border-color:#333">
      <label>Пополнить бюджет:</label>
      <input id="budget-amount" type="number" value="10000" style="width:100%">
      <button onclick="City.fundBudget(+document.getElementById('budget-amount').value)" style="width:100%;margin-top:8px">💰 Внести в бюджет</button>
    `;
    UI.openPanel();
  },
};