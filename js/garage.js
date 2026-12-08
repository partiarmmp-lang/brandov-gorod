
(function () {
  'use strict';

  const STORAGE_KEY = 'brandov_garage_v1';

  const CATALOG = [
    {
      id: 'compact',
      name: 'Городской автомобиль',
      type: 'Легковой',
      price: 25000,
      speed: 110,
      durability: 55,
      class: 'Эконом'
    },
    {
      id: 'sedan',
      name: 'Седан',
      type: 'Легковой',
      price: 65000,
      speed: 160,
      durability: 70,
      class: 'Комфорт'
    },
    {
      id: 'sport',
      name: 'Спортивный автомобиль',
      type: 'Спорткар',
      price: 180000,
      speed: 240,
      durability: 50,
      class: 'Спорт'
    },
    {
      id: 'suv',
      name: 'Внедорожник',
      type: 'Внедорожник',
      price: 125000,
      speed: 175,
      durability: 95,
      class: 'Внедорожник'
    },
    {
      id: 'luxury',
      name: 'Представительский автомобиль',
      type: 'Легковой',
      price: 350000,
      speed: 210,
      durability: 85,
      class: 'Премиум'
    },
    {
      id: 'van',
      name: 'Фургон',
      type: 'Коммерческий',
      price: 95000,
      speed: 125,
      durability: 100,
      class: 'Коммерческий'
    },
    {
      id: 'truck',
      name: 'Грузовик',
      type: 'Грузовой',
      price: 240000,
      speed: 105,
      durability: 150,
      class: 'Тяжёлый'
    },
    {
      id: 'bus',
      name: 'Автобус',
      type: 'Общественный',
      price: 310000,
      speed: 115,
      durability: 140,
      class: 'Общественный'
    },
    {
      id: 'police',
      name: 'Полицейский автомобиль',
      type: 'Служебный',
      price: 220000,
      speed: 200,
      durability: 110,
      class: 'Специальный'
    },
    {
      id: 'ambulance',
      name: 'Машина скорой помощи',
      type: 'Служебный',
      price: 230000,
      speed: 175,
      durability: 115,
      class: 'Специальный'
    }
  ];

  const DEFAULT_STATE = {
    owned: [],
    activeId: null,
    nextId: 1
  };

  let state = loadState();
  let panel = null;
  let toastTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredCloneSafe(DEFAULT_STATE);

      const parsed = JSON.parse(raw);

      return {
        owned: Array.isArray(parsed.owned) ? parsed.owned : [],
        activeId: parsed.activeId || null,
        nextId: Number(parsed.nextId) || 1
      };
    } catch (error) {
      console.error('Ошибка загрузки гаража:', error);
      return structuredCloneSafe(DEFAULT_STATE);
    }
  }

  function structuredCloneSafe(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error('Ошибка сохранения гаража:', error);
      notify('Не удалось сохранить гараж');
      return false;
    }
  }

  function moneyFormat(value) {
    return Math.round(value).toLocaleString('ru-RU') + ' ₽';
  }

  function getWallet() {
    const professions = window.BrandovProfessions;

    if (professions && typeof professions.getState === 'function') {
      const data = professions.getState();
      if (data && Number.isFinite(Number(data.wallet))) {
        return Number(data.wallet);
      }
    }

    return null;
  }

  function changeMoney(amount) {
    const professions = window.BrandovProfessions;

    if (!professions || typeof professions.addMoney !== 'function') {
      notify('Сначала подключи модуль профессий для общей оплаты');
      return false;
    }

    const wallet = getWallet();

    if (wallet === null || wallet + amount < 0) {
      notify('Недостаточно денег');
      return false;
    }

    professions.addMoney(amount);
    return true;
  }

  function getCatalogItem(id) {
    return CATALOG.find(item => item.id === id) || null;
  }

  function getOwnedVehicle(id) {
    return state.owned.find(item => item.id === id) || null;
  }

  function buy(id) {
    const item = getCatalogItem(id);

    if (!item) {
      notify('Такого транспорта нет в каталоге');
      return false;
    }

    if (!changeMoney(-item.price)) return false;

    const vehicle = {
      id: 'vehicle_' + state.nextId++,
      catalogId: item.id,
      name: item.name,
      type: item.type,
      price: item.price,
      speed: item.speed,
      durability: item.durability,
      class: item.class,
      purchasedAt: new Date().toISOString()
    };

    state.owned.push(vehicle);

    if (!state.activeId) {
      state.activeId = vehicle.id;
    }

    save();
    notify('Куплен транспорт: ' + vehicle.name);
    render();

    return structuredCloneSafe(vehicle);
  }

  function select(id) {
    const vehicle = getOwnedVehicle(id);

    if (!vehicle) {
      notify('Этот транспорт не найден в гараже');
      return false;
    }

    state.activeId = vehicle.id;
    save();
    notify('Выбран транспорт: ' + vehicle.name);
    render();

    return true;
  }

  function sell(id) {
    const index = state.owned.findIndex(item => item.id === id);

    if (index < 0) {
      notify('Транспорт не найден');
      return false;
    }

    const vehicle = state.owned[index];
    const resalePrice = Math.floor(vehicle.price * 0.65);

    if (!changeMoney(resalePrice)) return false;

    state.owned.splice(index, 1);

    if (state.activeId === id) {
      state.activeId = state.owned.length ? state.owned[0].id : null;
    }

    save();
    notify('Транспорт продан за ' + moneyFormat(resalePrice));
    render();

    return resalePrice;
  }

  function getActiveVehicle() {
    const vehicle = getOwnedVehicle(state.activeId);
    return vehicle ? structuredCloneSafe(vehicle) : null;
  }

  function getOwnedVehicles() {
    return structuredCloneSafe(state.owned);
  }

  function getState() {
    return {
      owned: getOwnedVehicles(),
      activeId: state.activeId,
      activeVehicle: getActiveVehicle(),
      wallet: getWallet()
    };
  }

  function notify(message) {
    let element = document.getElementById('garage-toast');

    if (!element) {
      element = document.createElement('div');
      element.id = 'garage-toast';
      document.body.appendChild(element);
    }

    element.textContent = message;
    element.style.cssText = [
      'position:fixed',
      'left:50%',
      'bottom:28px',
      'transform:translateX(-50%)',
      'z-index:100005',
      'background:#172033',
      'color:white',
      'padding:13px 20px',
      'border-radius:12px',
      'font:14px Arial,sans-serif',
      'box-shadow:0 5px 25px #0007',
      'max-width:90%',
      'text-align:center'
    ].join(';');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      element.remove();
    }, 2600);
  }

  function addStyles() {
    if (document.getElementById('garage-styles')) return;

    const style = document.createElement('style');
    style.id = 'garage-styles';

    style.textContent = `
      #garage-panel {
        position:fixed;
        inset:4% 4%;
        z-index:100001;
        display:none;
        overflow:auto;
        color:#f5f5f5;
        background:linear-gradient(145deg,#172033,#101522);
        border:1px solid #53627a;
        border-radius:18px;
        padding:22px;
        box-sizing:border-box;
        font-family:Arial,sans-serif;
        box-shadow:0 15px 60px #000b;
      }

      #garage-panel * {
        box-sizing:border-box;
      }

      .garage-header {
        display:flex;
        justify-content:space-between;
        align-items:center;
        gap:12px;
        margin-bottom:18px;
      }

      .garage-header h2 {
        margin:0;
        font-size:25px;
      }

      .garage-wallet {
        color:#f4d47b;
        font-weight:bold;
        margin:8px 0 20px;
      }

      .garage-section-title {
        font-size:18px;
        margin:22px 0 12px;
        color:#f0d58b;
      }

      .garage-grid {
        display:grid;
        grid-template-columns:repeat(auto-fill,minmax(210px,1fr));
        gap:12px;
      }

      .garage-card {
        background:#263248;
        border:1px solid #43536c;
        border-radius:13px;
        padding:15px;
      }

      .garage-card h3 {
        margin:0 0 8px;
        font-size:16px;
      }

      .garage-card p {
        margin:5px 0;
        font-size:13px;
        color:#c5ccda;
      }

      .garage-card .garage-price {
        color:#f4d47b;
        font-weight:bold;
        margin:12px 0;
      }

      .garage-btn {
        border:0;
        border-radius:8px;
        padding:10px 13px;
        margin:4px 4px 0 0;
        cursor:pointer;
        background:#d5ae58;
        color:#182033;
        font-weight:bold;
      }

      .garage-btn.secondary {
        background:#53647e;
        color:white;
      }

      .garage-btn.danger {
        background:#a64e4e;
        color:white;
      }

      .garage-btn:disabled {
        opacity:.45;
        cursor:not-allowed;
      }

      .garage-active {
        border:2px solid #e3c36f;
      }

      .garage-close {
        background:#9e4b4b;
        color:white;
        border:0;
        border-radius:8px;
        padding:10px 14px;
        cursor:pointer;
      }

      .garage-empty {
        padding:18px;
        border:1px dashed #64748b;
        border-radius:12px;
        color:#c5ccda;
      }

      #garage-launcher {
        position:fixed;
        right:18px;
        bottom:90px;
        z-index:99990;
        padding:13px 17px;
        border:1px solid #e3c36f;
        border-radius:12px;
        background:#202c40;
        color:#f4d47b;
        font-weight:bold;
        cursor:pointer;
        box-shadow:0 4px 18px #0007;
      }

      @media(max-width:600px) {
        #garage-panel {
          inset:2%;
          padding:14px;
        }

        .garage-header h2 {
          font-size:19px;
        }

        .garage-grid {
          grid-template-columns:1fr;
        }

        #garage-launcher {
          right:10px;
          bottom:80px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function createInterface() {
    if (panel) return;

    addStyles();

    panel = document.createElement('section');
    panel.id = 'garage-panel';
    document.body.appendChild(panel);

    const launcher = document.createElement('button');
    launcher.id = 'garage-launcher';
    launcher.type = 'button';
    launcher.textContent = '🚘 ГАРАЖ';
    launcher.addEventListener('click', open);

    document.body.appendChild(launcher);
  }

  function createVehicleCard(item, owned) {
    const card = document.createElement('article');
    card.className = 'garage-card';

    const title = document.createElement('h3');
    title.textContent = item.name;

    const type = document.createElement('p');
    type.textContent = 'Тип: ' + item.type;

    const speed = document.createElement('p');
    speed.textContent = 'Скорость: ' + item.speed;

    const durability = document.createElement('p');
    durability.textContent = 'Прочность: ' + item.durability;

    const vehicleClass = document.createElement('p');
    vehicleClass.textContent = 'Класс: ' + item.class;

    card.append(title, type, speed, durability, vehicleClass);

    const price = document.createElement('div');
    price.className = 'garage-price';
    price.textContent = moneyFormat(
      owned ? Math.floor(item.price * 0.65) : item.price
    );

    card.appendChild(price);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'garage-btn';

    if (owned) {
      const active = item.id === state.activeId;

      if (active) {
        card.classList.add('garage-active');
        button.textContent = 'Выбран';
        button.disabled = true;
      } else {
        button.textContent = 'Выбрать';
        button.addEventListener('click', () => select(item.id));
      }

      const sellButton = document.createElement('button');
      sellButton.type = 'button';
      sellButton.className = 'garage-btn danger';
      sellButton.textContent = 'Продать';
      sellButton.addEventListener('click', () => {
        if (confirm('Продать ' + item.name + '?')) {
          sell(item.id);
        }
      });

      card.append(button, sellButton);
    } else {
      button.textContent = 'Купить';
      button.addEventListener('click', () => {
        if (confirm('Купить ' + item.name + ' за ' + moneyFormat(item.price) + '?')) {
          buy(item.id);
        }
      });

      card.appendChild(button);
    }

    return card;
  }

  function render() {
    if (!panel) return;

    panel.replaceChildren();

    const header = document.createElement('div');
    header.className = 'garage-header';

    const title = document.createElement('h2');
    title.textContent = '🚘 ЛИЧНЫЙ ГАРАЖ';

    const closeButton = document.createElement('button');
    closeButton.className = 'garage-close';
    closeButton.type = 'button';
    closeButton.textContent = 'Закрыть';
    closeButton.addEventListener('click', close);

    header.append(title, closeButton);
    panel.appendChild(header);

    const wallet = document.createElement('div');
    wallet.className = 'garage-wallet';

    const balance = getWallet();
    wallet.textContent = balance === null
      ? 'Кошелёк: модуль профессий не подключён'
      : 'Ваш баланс: ' + moneyFormat(balance);

    panel.appendChild(wallet);

    const ownedTitle = document.createElement('h3');
    ownedTitle.className = 'garage-section-title';
    ownedTitle.textContent = 'МОЙ ТРАНСПОРТ';
    panel.appendChild(ownedTitle);

    if (state.owned.length) {
      const ownedGrid = document.createElement('div');
      ownedGrid.className = 'garage-grid';

      state.owned.forEach(vehicle => {
        ownedGrid.appendChild(createVehicleCard(vehicle, true));
      });

      panel.appendChild(ownedGrid);
    } else {
      const empty = document.createElement('div');
      empty.className = 'garage-empty';
      empty.textContent = 'В гараже пока нет транспорта. Купите первую машину в каталоге.';
      panel.appendChild(empty);
    }

    const catalogTitle = document.createElement('h3');
    catalogTitle.className = 'garage-section-title';
    catalogTitle.textContent = 'АВТОСАЛОН';
    panel.appendChild(catalogTitle);

    const catalogGrid = document.createElement('div');
    catalogGrid.className = 'garage-grid';

    CATALOG.forEach(item => {
      catalogGrid.appendChild(createVehicleCard(item, false));
    });

    panel.appendChild(catalogGrid);
  }

  function open() {
    createInterface();
    render();
    panel.style.display = 'block';
  }

  function close() {
    if (panel) panel.style.display = 'none';
  }

  function reset() {
    if (!confirm('Удалить весь транспорт из гаража?')) return;

    state = structuredCloneSafe(DEFAULT_STATE);
    save();
    render();
    notify('Гараж очищен');
  }

  window.BrandovGarage = {
    open,
    close,
    save,
    buy,
    sell,
    select,
    getState,
    getActiveVehicle,
    getOwnedVehicles,
    getCatalog: () => structuredCloneSafe(CATALOG),
    reset
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createInterface);
  } else {
    createInterface();
  }

  console.log('Brandov Garage загружен');
})();
