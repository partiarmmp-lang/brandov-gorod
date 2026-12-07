const Religion = {
  state: {
    faith: 0,
    candlesBought: 0,
    totalDonated: 0,
    blessings: 0,
    rank: 'Мирянин',
    incomeBonus: 0,
    tithe: false,
  },

  reset() {
    this.state = {
      faith: 0, candlesBought: 0, totalDonated: 0,
      blessings: 0, rank: 'Мирянин', incomeBonus: 0, tithe: false,
    };
  },

  buyCandle() {
    const cost = 500;
    if (!Economy.canAfford(cost)) { UI.toast('Нужно 500 ₽','error'); return; }
    Economy.spend(cost);
    this.state.candlesBought++;
    this.state.faith += 5;
    AudioFX.bell();
    UI.toast('☦️ Свеча поставлена. +5 веры','info');
    this.checkRank();
    UI.updateHUD();
  },

  donate(amount) {
    if (!Economy.canAfford(amount)) { UI.toast('Не хватает','error'); return; }
    Economy.spend(amount);
    this.state.totalDonated += amount;
    this.state.faith += Math.floor(amount / 100);
    AudioFX.bell();
    UI.toast(`☦️ Пожертвовано ${amount} ₽. +${Math.floor(amount/100)} веры`,'info');
    this.checkRank();
    UI.updateHUD();
  },

  getBlessing() {
    const cost = 50;
    if (this.state.faith < cost) { UI.toast(`Нужно ${cost} веры`,'error'); return; }
    this.state.faith -= cost;
    this.state.blessings++;
    this.state.incomeBonus = Math.min(50, this.state.incomeBonus + 5);
    AudioFX.bell();
    UI.toast('☦️ Благословение получено! +5% к доходу','info');
    this.checkRank();
    UI.updateHUD();
  },

  confess() {
    if (!Economy.canAfford(1000)) { UI.toast('Нужно 1000 ₽','error'); return; }
    Economy.spend(1000);
    Economy.state.reputation += 10;
    this.state.faith += 10;
    AudioFX.bell();
    UI.toast('☦️ Исповедь прошла. +10 репутации','info');
    this.checkRank();
    UI.updateHUD();
  },

  procession() {
    if (!Economy.canAfford(10000)) { UI.toast('Нужно 10 000 ₽','error'); return; }
    Economy.spend(10000);
    this.state.faith += 100;
    this.state.incomeBonus = Math.min(50, this.state.incomeBonus + 10);
    Economy.state.reputation += 30;
    AudioFX.bell();
    UI.toast('☦️ Крестный ход! +100 веры, +10% доход, +30 репутации','info');
    this.checkRank();
    UI.updateHUD();
  },

  toggleTithe() {
    this.state.tithe = !this.state.tithe;
    UI.toast(`Десятина ${this.state.tithe ? 'включена' : 'выключена'}`,'info');
    this.openUI();
  },

  checkRank() {
    const f = this.state.faith;
    let rank = 'Мирянин';
    if (f >= 1000) rank = 'Патриарх';
    else if (f >= 500) rank = 'Митрополит';
    else if (f >= 200) rank = 'Архиепископ';
    else if (f >= 100) rank = 'Епископ';
    else if (f >= 50) rank = 'Иерей';
    else if (f >= 20) rank = 'Диакон';
    else if (f >= 5) rank = 'Послушник';
    if (rank !== this.state.rank) {
      this.state.rank = rank;
      UI.toast(`☦️ Новый сан: ${rank}!`,'info');
    }
  },

  dailyTick() {
    if (this.state.tithe) {
      const tax = Math.floor(Economy.state.money * 0.01);
      if (tax > 0 && Economy.canAfford(tax)) {
        Economy.spend(tax);
        this.state.faith += Math.floor(tax / 100);
      }
    }
  },

  openUI() {
    const s = this.state;
    document.getElementById('panel-title').textContent = '☦️ Церковь';
    document.getElementById('panel-body').innerHTML = `
      <p>🙏 Вера: <b>${s.faith}</b></p>
      <p>📿 Сан: <b>${s.rank}</b></p>
      <p>✨ Благословений: <b>${s.blessings}</b></p>
      <p>📈 Бонус к доходу: <b>+${s.incomeBonus}%</b></p>
      <p>💰 Пожертвовано всего: <b>${s.totalDonated} ₽</b></p>
      <p>🕯️ Свечей куплено: <b>${s.candlesBought}</b></p>
      <hr style="margin:15px 0;border-color:#333">
      <h3 style="color:#ffcc00;margin-bottom:10px">Действия:</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button onclick="Religion.buyCandle();Religion.openUI()">🕯️ Свеча (500 ₽) +5 веры</button>
        <button onclick="Religion.confess();Religion.openUI()">🙏 Исповедь (1000 ₽) +10 реп.</button>
        <button onclick="Religion.getBlessing();Religion.openUI()">✨ Благословение (50 веры) +5% дохода</button>
        <button onclick="Religion.procession();Religion.openUI()">✝️ Крестный ход (10 000 ₽)</button>
      </div>
      <hr style="margin:15px 0;border-color:#333">
      <label>Пожертвовать:</label>
      <input id="donate-amount" type="number" value="1000" style="width:100%">
      <button onclick="Religion.donate(+document.getElementById('donate-amount').value);Religion.openUI()" style="width:100%;margin-top:8px">💰 Пожертвовать</button>
      <hr style="margin:15px 0;border-color:#333">
      <button onclick="Religion.toggleTithe()" style="width:100%;background:${s.tithe?'#4caf50':'#666'}">📜 Десятина (1% дохода ежедневно): ${s.tithe?'ВКЛ':'ВЫКЛ'}</button>
    `;
    UI.openPanel();
  },
};