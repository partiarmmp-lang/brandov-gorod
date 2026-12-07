const UI = {
  init() {
    this.toastBox = document.getElementById('toast-container');
    document.getElementById('btn-new').onclick = () => {
      if (typeof Game3D !== 'undefined') {
        Game3D.init();
      } else {
        console.error('Game3D не загружен!');
      }
    };
  },
  updateHUD() {
    const moneyEl = document.getElementById('money');
    if (moneyEl && typeof Economy !== 'undefined') moneyEl.textContent = Math.floor(Economy.state.money).toLocaleString('ru-RU');
    
    const repEl = document.getElementById('reputation');
    if (repEl && typeof Economy !== 'undefined') repEl.textContent = Economy.state.reputation;
    
    const cityEl = document.getElementById('cityrank');
    if (cityEl) cityEl.textContent = 'Гражданин';
  },
  toast(msg, type = '') {
    if (!this.toastBox) return;
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    this.toastBox.appendChild(el);
    setTimeout(() => {
      el.style.transition = '0.3s'; el.style.opacity = '0'; el.style.transform = 'translateX(400px)';
      setTimeout(() => el.remove(), 300);
    }, 2500);
  },
  openMenu(title, options) {
    // Заглушка для 3D версии
    console.log('Меню открыто:', title);
  },
  closeMenu() {}
};

window.addEventListener('DOMContentLoaded', () => {
  UI.init();
});