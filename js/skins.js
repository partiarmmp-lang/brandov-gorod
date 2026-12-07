const Skins = {
  available: [
    { id:'default', name:'Обычный', color:'#3498db', price:0 },
    { id:'business', name:'Бизнесмен', color:'#2c3e50', price:5000 },
    { id:'rich', name:'Богач', color:'#d4af37', price:20000 },
    { id:'hacker', name:'Хакер', color:'#00ff88', price:15000 },
    { id:'ninja', name:'Ниндзя', color:'#1a1a1a', price:12000 },
    { id:'king', name:'Король', color:'#8b0000', price:50000 },
    { id:'priest', name:'Священник', color:'#2a2a2a', price:30000 },
    { id:'mayor', name:'Мэр', color:'#1e3a8a', price:40000 },
    { id:'president', name:'Президент', color:'#7c1d1d', price:100000 },
  ],
  owned: ['default'], current: 'default',
  reset() { this.owned = ['default']; this.current = 'default'; },
  getCurrentColor() { return this.available.find(s => s.id === this.current).color; },
  buy(id) {
    const s = this.available.find(x => x.id === id);
    if (this.owned.includes(id)) { UI.toast('Уже есть','error'); return; }
    if (!Economy.canAfford(s.price)) { UI.toast('Не хватает денег','error'); return; }
    Economy.spend(s.price); this.owned.push(id); this.current = id;
    UI.toast(`Скин "${s.name}" куплен!`,'info'); UI.updateHUD(); this.openUI();
  },
  equip(id) { if (!this.owned.includes(id)) return; this.current = id; this.openUI(); },
  openUI() {
    let html = '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px">';
    for (const s of this.available) {
      const owned = this.owned.includes(s.id);
      html += `<div style="background:#2a2a2a;padding:10px;border-radius:6px;text-align:center">
        <div style="width:40px;height:40px;border-radius:50%;background:${s.color};margin:0 auto 8px"></div>
        <b style="font-size:12px">${s.name}</b><br>
        <small>${owned ? 'Куплен' : s.price + ' ₽'}</small><br>
        <button onclick="Skins.${owned ? 'equip' : 'buy'}('${s.id}')" style="margin-top:6px;padding:4px 8px;font-size:11px">
          ${owned ? (this.current === s.id ? 'Надет' : 'Надеть') : 'Купить'}
        </button>
      </div>`;
    }
    html += '</div>';
    document.getElementById('panel-title').textContent = '👕 Гардероб';
    document.getElementById('panel-body').innerHTML = html;
    UI.openPanel();
  },
};