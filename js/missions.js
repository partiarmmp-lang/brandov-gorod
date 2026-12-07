const Missions = {
  active: [], completed: [],
  pool: [
    { id:'m1', title:'Первые шаги', desc:'Купите любое здание', check:()=>Economy.state.properties.length>=1, reward:2000 },
    { id:'m2', title:'Автолюбитель', desc:'Купите первую машину', check:()=>Economy.state.cars.length>=1, reward:3000 },
    { id:'m3', title:'Инвестор', desc:'Положите 5000 ₽ на вклад', check:()=>Bank.state.deposit>=5000, reward:1500 },
    { id:'m4', title:'Биржевой игрок', desc:'Купите 10 акций', check:()=>Object.values(Stock.portfolio).reduce((a,b)=>a+b,0)>=10, reward:2500 },
    { id:'m5', title:'Магнат', desc:'Владейте 5 зданиями', check:()=>Economy.state.properties.length>=5, reward:10000 },
    { id:'m6', title:'Строитель', desc:'Постройте здание', check:()=>Construction.plots.some(p=>p.built), reward:4000 },
    { id:'m7', title:'Репутация', desc:'Наберите 50 репутации', check:()=>Economy.state.reputation>=50, reward:5000 },
    { id:'m8', title:'Миллионер', desc:'Накопите 100 000 ₽', check:()=>Economy.state.money>=100000, reward:20000 },
    { id:'m9', title:'Дилер', desc:'Купите 3 машины', check:()=>Economy.state.cars.length>=3, reward:8000 },
    { id:'m10', title:'Верующий', desc:'Купите свечу в церкви', check:()=>Religion.state.candlesBought>=1, reward:1000 },
    { id:'m11', title:'Мэр', desc:'Купите мэрию', check:()=>Economy.state.properties.includes('townhall_main'), reward:30000 },
    { id:'m12', title:'Президент', desc:'Купите парламент', check:()=>Economy.state.properties.includes('parliament_main'), reward:50000 },
    { id:'m13', title:'Праведник', desc:'Пожертвуйте 10000 ₽ церкви', check:()=>Religion.state.totalDonated>=10000, reward:5000 },
  ],
  reset() { this.active = []; this.completed = []; this.pool.forEach(m => this.active.push({...m})); },
  check() {
    for (const m of this.active) {
      if (m.done) continue;
      try { if (m.check()) { m.done = true; this.completed.push(m.id); Economy.state.money += m.reward; Economy.state.reputation += 10; UI.toast(`✅ ${m.title}: +${m.reward} ₽`,'info'); UI.updateHUD(); AudioFX.mission(); } } catch(e) {}
    }
    this.renderList();
  },
  renderList() {
    const el = document.getElementById('mission-list'); if (!el) return;
    el.innerHTML = this.active.map(m => `<div class="mission-item ${m.done?'done':''}"><b>${m.done?'✅':'⏳'} ${m.title}</b><br><small>${m.desc}</small><div style="color:#ffcc00;margin-top:4px">Награда: ${m.reward} ₽</div></div>`).join('');
  },
};