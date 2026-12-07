const Bank = {
  state: { deposit:0, depositRate:0.05, loan:0, loanRate:0.10, creditScore:500 },
  reset() { this.state = { deposit:0, depositRate:0.05, loan:0, loanRate:0.10, creditScore:500 }; },
  depositMoney(a) { if (!Economy.canAfford(a)) { UI.toast('Не хватает','error'); return; } Economy.spend(a); this.state.deposit += a; UI.updateHUD(); },
  withdraw(a) { if (this.state.deposit < a) { UI.toast('Недостаточно на вкладе','error'); return; } this.state.deposit -= a; Economy.state.money += a; UI.updateHUD(); },
  takeLoan(a) {
    if (this.state.creditScore < 300) { UI.toast('Низкий рейтинг','error'); return; }
    if (this.state.loan + a > 100000) { UI.toast('Максимум 100 000 ₽','error'); return; }
    this.state.loan += a; Economy.state.money += a; this.state.creditScore -= 30; UI.updateHUD();
  },
  repayLoan(a) {
    const actual = Math.min(a, this.state.loan);
    if (!Economy.canAfford(actual)) { UI.toast('Не хватает','error'); return; }
    Economy.spend(actual); this.state.loan -= actual;
    this.state.creditScore += this.state.loan === 0 ? 50 : 10;
    UI.updateHUD();
  },
  dailyTick() {
    if (this.state.deposit > 0) { const i = Math.floor(this.state.deposit * this.state.depositRate); this.state.deposit += i; }
    if (this.state.loan > 0) this.state.loan += Math.floor(this.state.loan * this.state.loanRate);
  },
  openUI() {
    const s = this.state;
    document.getElementById('panel-title').textContent = '🏦 Банк';
    document.getElementById('panel-body').innerHTML = `
      <p>💵 Баланс: <b>${Math.floor(Economy.state.money)} ₽</b></p>
      <p>💼 Вклад: <b>${Math.floor(s.deposit)} ₽</b> (${(s.depositRate*100).toFixed(0)}%/день)</p>
      <p>💳 Кредит: <b>${Math.floor(s.loan)} ₽</b> (${(s.loanRate*100).toFixed(0)}%/день)</p>
      <p>📊 Кредитный рейтинг: <b>${s.creditScore}</b></p><hr style="margin:15px 0;border-color:#333">
      <label>Сумма:</label>
      <input id="bank-amount" type="number" value="1000" style="width:100%">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
        <button onclick="Bank.depositMoney(+document.getElementById('bank-amount').value);Bank.openUI()">Внести вклад</button>
        <button onclick="Bank.withdraw(+document.getElementById('bank-amount').value);Bank.openUI()">Снять вклад</button>
        <button onclick="Bank.takeLoan(+document.getElementById('bank-amount').value);Bank.openUI()">Взять кредит</button>
        <button onclick="Bank.repayLoan(+document.getElementById('bank-amount').value);Bank.openUI()">Погасить кредит</button>
      </div>`;
    UI.openPanel();
  },
};