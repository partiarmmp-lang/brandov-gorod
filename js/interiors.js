const Interiors = {
  current: null,
  enter(b) {
    this.current = b;
    const o = document.getElementById('interior-overlay');
    o.classList.remove('hidden');
    o.innerHTML = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#1a1a2e,#16213e)">
      <div style="text-align:center;color:#fff;padding:20px">
        <div style="font-size:120px">${b.icon}</div>
        <h1 style="color:#ffcc00;font-size:36px">${b.name}</h1>
        <p style="color:#aaa;margin:20px 0">Вы внутри здания</p>
        <p style="font-size:18px">Уровень: <b>${b.level}</b> • Доход: <b>${b.income*b.level} ₽/день</b></p>
        <button onclick="Interiors.exit()" style="margin-top:30px;padding:14px 40px;background:#ffcc00;border:none;border-radius:8px;font-size:16px;font-weight:bold;cursor:pointer">Выйти на улицу</button>
      </div></div>`;
  },
  exit() { this.current = null; document.getElementById('interior-overlay').classList.add('hidden'); },
};