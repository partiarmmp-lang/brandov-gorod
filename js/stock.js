const Stock = {
  companies: [
    { ticker:'BURG', name:'БургерКинг', price:100, history:[] },
    { ticker:'TECH', name:'ТехноКорп', price:250, history:[] },
    { ticker:'AUTO', name:'АвтоВАЗ', price:80, history:[] },
    { ticker:'OIL',  name:'НефтьГаз', price:180, history:[] },
    { ticker:'GAME', name:'ГеймДев', price:320, history:[] },
    { ticker:'HOLY', name:'ЦеркАктив', price:150, history:[] },
  ],
  portfolio: {},
  reset() { this.companies.forEach(c => { c.price = 50 + Math.floor(Math.random()*300); c.history = [c.price]; }); this.portfolio = {}; },
  tick() {
    for (const c of this.companies) {
      c.price = Math.max(10, c.price * (1 + (Math.random()-0.5)*0.08));
      c.history.push(c.price);
      if (c.history.length > 50) c.history.shift();
    }
  },
  buy(t, n) {
    const c = this.companies.find(x => x.ticker === t);
    const cost = Math.floor(c.price * n);
    if (!Economy.canAfford(cost)) { UI.toast(`Нужно ${cost} ₽`,'error'); return; }
    Economy.spend(cost); this.portfolio[t] = (this.portfolio[t]||0) + n; UI.updateHUD();
  },
  sell(t, n) {
    const have = this.portfolio[t] || 0;
    if (have < n) { UI.toast('Мало акций','error'); return; }
    const c = this.companies.find(x => x.ticker === t);
    const gain = Math.floor(c.price * n);
    this.portfolio[t] -= n;
    if (this.portfolio[t] === 0) delete this.portfolio[t];
    Economy.state.money += gain; UI.updateHUD();
  },
  portfolioValue() { let v = 0; for (const [t,n] of Object.entries(this.portfolio)) { const c = this.companies.find(x => x.ticker === t); if (c) v += c.price*n; } return Math.floor(v); },
  openUI() {
    let html = `<p>💼 Портфель: <b>${this.portfolioValue()} ₽</b></p><hr style="border-color:#333;margin:10px 0"><table>`;
    html += `<tr><th>Тикер</th><th>Цена</th><th>Δ</th><th>Есть</th><th>Действия</th></tr>`;
    for (const c of this.companies) {
      const prev = c.history[c.history.length-2] || c.price;
      const delta = ((c.price-prev)/prev*100).toFixed(1);
      const color = delta >= 0 ? '#4caf50' : '#f44336';
      const owned = this.portfolio[c.ticker] || 0;
      html += `<tr><td><b>${c.ticker}</b><br><small>${c.name}</small></td><td>${c.price.toFixed(0)} ₽</td><td style="color:${color}">${delta}%</td><td>${owned}</td>
        <td><button onclick="Stock.buy('${c.ticker}',1);Stock.openUI()">+1</button><button onclick="Stock.buy('${c.ticker}',10);Stock.openUI()">+10</button><button onclick="Stock.sell('${c.ticker}',1);Stock.openUI()">-1</button><button onclick="Stock.sell('${c.ticker}',${owned});Stock.openUI()">Всё</button></td></tr>`;
    }
    html += '</table>';
    document.getElementById('panel-title').textContent = '📈 Биржа';
    document.getElementById('panel-body').innerHTML = html;
    UI.openPanel();
  },
};