
(function () {
  'use strict';

  const STORAGE_KEY = 'brandov_business_v1';

  const CATALOG = [
    { id: 'shop', name: 'Продуктовый магазин', type: 'Торговля', price: 50000, income: 1800, expense: 500, stock: 30 },
    { id: 'cafe', name: 'Кафе', type: 'Общественное питание', price: 85000, income: 2800, expense: 900, stock: 25 },
    { id: 'restaurant', name: 'Ресторан', type: 'Общественное питание', price: 180000, income: 5500, expense: 1900, stock: 45 },
    { id: 'farm', name: 'Ферма', type: 'Производство', price: 120000, income: 3500, expense: 1000, stock: 40 },
    { id: 'factory', name: 'Завод', type: 'Промышленность', price: 450000, income: 12000, expense: 5000, stock: 100 },
    { id: 'hotel', name: 'Гостиница', type: 'Гостиничный бизнес', price: 350000, income: 9500, expense: 3500, stock: 60 },
    { id: 'market', name: 'Торговый центр', type: 'Торговля', price: 700000, income: 18000, expense: 7000, stock: 150 },
    { id: 'company', name: 'Транспортная компания', type: 'Услуги', price: 280000, income: 8000, expense: 2800, stock: 50 }
  ];

  const PRODUCTS = [
    { id: 'food', name: 'Продукты питания', cost: 50, price: 90 },
    { id: 'clothes', name: 'Одежда', cost: 150, price: 260 },
    { id: 'electronics', name: 'Электроника', cost: 500, price: 850 },
    { id: 'materials', name: 'Стройматериалы', cost: 100, price: 175 },
    { id: 'medicine', name: 'Медикаменты', cost: 120, price: 210 },
    { id: 'furniture', name: 'Мебель', cost: 300, price: 520 }
  ];

  const DEFAULT_STATE = {
    businesses: [],
    nextId: 1,
    lastDay: 0
  };

  let state = load();
  let panel = null;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!data || !Array.isArray(data.businesses)) return clone(DEFAULT_STATE);

      return {
        businesses: data.businesses,
        nextId: Number(data.nextId) || 1,
        lastDay: Number(data.lastDay) || 0
      };
    } catch (error) {
      console.error('Business load error:', error);
      return clone(DEFAULT_STATE);
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error('Business save error:', error);
      return false;
    }
  }

  function notify(message) {
    let node = document.getElementById('business-toast');

    if (!node) {
      node = document.createElement('div');
      node.id = 'business-toast';
      document.body.appendChild(node);
    }

    node.textContent = message;
    node.style.cssText =
      'position:fixed;bottom:25px;left:50%;transform:translateX(-50%);' +
      'z-index:100010;background:#172033;color:white;padding:13px 18px;' +
      'border-radius:10px;font:14px Arial;box-shadow:0 4px 20px #0008';

    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => node.remove(), 2500);
  }

  function money(value) {
    return Math.round(value).toLocaleString('ru-RU') + ' ₽';
  }

  function wallet() {
    const p = window.BrandovProfessions;
    if (!p || typeof p.getState !== 'function') return null;

    const data = p.getState();
    return Number.isFinite(Number(data.wallet)) ? Number(data.wallet) : null;
  }

  function transfer(amount) {
    const p = window.BrandovProfessions;

    if (!p || typeof p.addMoney !== 'function') {
      notify('Не подключён модуль профессий');
      return false;
    }

    const balance = wallet();

    if (balance === null || balance + amount < 0) {
      notify('Недостаточно денег');
      return false;
    }

    p.addMoney(amount);
    return true;
  }

  function findBusiness(id) {
    return state.businesses.find(item => item.id === id);
  }

  function findCatalog(id) {
    return CATALOG.find(item => item.id === id);
  }

  function findProduct(id) {
    return PRODUCTS.find(item => item.id === id);
  }

  function buyBusiness(catalogId) {
    const item = findCatalog(catalogId);
    if (!item) return false;

    if (!transfer(-item.price)) return false;

    const business = {
      id: 'business_' + state.nextId++,
      catalogId: item.id,
      name: item.name,
      type: item.type,
      purchasePrice: item.price,
      income: item.income,
      expense: item.expense,
      level: 1,
      employees: 0,
      stockCapacity: item.stock,
      inventory: {},
      prices: {},
      totalRevenue: 0,
      totalExpense: 0,
      active: true
    };

    PRODUCTS.forEach(product => {
      business.inventory[product.id] = 0;
      business.prices[product.id] = product.price;
    });

    state.businesses.push(business);
    save();
    notify('Предприятие приобретено: ' + business.name);
    render();

    return clone(business);
  }

  function buyStock(businessId, productId, quantity) {
    const business = findBusiness(businessId);
    const product = findProduct(productId);
    quantity = Math.floor(Number(quantity));

    if (!business || !product || !Number.isFinite(quantity) || quantity <= 0) {
      notify('Проверьте товар и количество');
      return false;
    }

    const currentTotal = Object.values(business.inventory)
      .reduce((sum, value) => sum + Number(value || 0), 0);

    if (currentTotal + quantity > business.stockCapacity) {
      notify('На складе недостаточно места');
      return false;
    }

    const cost = product.cost * quantity;

    if (!transfer(-cost)) return false;

    business.inventory[productId] += quantity;
    business.totalExpense += cost;

    save();
    notify('Закуплено: ' + quantity + ' — ' + product.name);
    render();

    return true;
  }

  function sellProduct(businessId, productId, quantity) {
    const business = findBusiness(businessId);
    const product = findProduct(productId);
    quantity = Math.floor(Number(quantity));

    if (!business || !product || !Number.isFinite(quantity) || quantity <= 0) {
      return false;
    }

    if ((business.inventory[productId] || 0) < quantity) {
      notify('На складе недостаточно товара');
      return false;
    }

    const price = Number(business.prices[productId]) || product.price;

    if (!Number.isFinite(price) || price <= 0) {
      notify('Некорректная цена товара');
      return false;
    }

    const revenue = price * quantity;

    if (!transfer(revenue)) return false;

    business.inventory[productId] -= quantity;
    business.totalRevenue += revenue;

    save();
    notify('Продано на ' + money(revenue));
    render();

    return revenue;
  }

  function setPrice(businessId, productId, newPrice) {
    const business = findBusiness(businessId);
    const product = findProduct(productId);
    newPrice = Number(newPrice);

    if (!business || !product || !Number.isFinite(newPrice) || newPrice <= 0) {
      return false;
    }

    business.prices[productId] = Math.round(newPrice);
    save();
    render();

    return true;
  }

  function hireEmployee(businessId) {
    const business = findBusiness(businessId);
    if (!business) return false;

    const cost = 1500 + business.employees * 500;

    if (!transfer(-cost)) return false;

    business.employees++;
    business.income += 300;
    business.expense += 150;

    save();
    notify('Сотрудник принят на работу');
    render();

    return true;
  }

  function upgrade(businessId) {
    const business = findBusiness(businessId);
    if (!business) return false;

    const cost = Math.floor(business.purchasePrice * 0.35 * business.level);

    if (!transfer(-cost)) return false;

    business.level++;
    business.income = Math.floor(business.income * 1.3);
    business.stockCapacity = Math.floor(business.stockCapacity * 1.25);

    save();
    notify('Предприятие улучшено до уровня ' + business.level);
    render();

    return true;
  }

  function collectDailyProfit(businessId) {
    const business = findBusiness(businessId);
    if (!business || !business.active) return false;

    const profit = business.income - business.expense;

    if (profit < 0 && !transfer(profit)) {
      business.active = false;
      save();
      notify('Предприятие остановлено: не хватает денег на расходы');
      render();
      return false;
    }

    if (profit > 0 && !transfer(profit)) return false;

    if (profit > 0) business.totalRevenue += profit;
    if (profit < 0) business.totalExpense += Math.abs(profit);

    save();
    render();

    return profit;
  }

  function collectAllDailyProfits() {
    let total = 0;

    state.businesses.slice().forEach(business => {
      const result = collectDailyProfit(business.id);
      if (typeof result === 'number') total += result;
    });

    return total;
  }

  function sellBusiness(id) {
    const index = state.businesses.findIndex(item => item.id === id);
    if (index < 0) return false;

    const business = state.businesses[index];
    const resale = Math.floor(business.purchasePrice * 0.6);

    if (!confirm('Продать предприятие «' + business.name + '» за ' + money(resale) + '?')) {
      return false;
    }

    if (!transfer(resale)) return false;

    state.businesses.splice(index, 1);
    save();
    notify('Предприятие продано');
    render();

    return resale;
  }

  function getState() {
    return {
      businesses: clone(state.businesses),
      wallet: wallet(),
      totalBusinesses: state.businesses.length
    };
  }

  function addStyles() {
    if (document.getElementById('business-style')) return;

    const style = document.createElement('style');
    style.id = 'business-style';
    style.textContent = `
      #business-panel {
        display:none;position:fixed;inset:4%;z-index:100002;
        overflow:auto;background:#182338;color:#fff;padding:20px;
        border:1px solid #687995;border-radius:16px;
        box-shadow:0 10px 50px #000b;font-family:Arial,sans-serif;
      }
      #business-panel *{box-sizing:border-box}
      .business-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
      .business-card{background:#293951;border:1px solid #50627d;border-radius:12px;padding:14px}
      .business-card h3{margin:0 0 10px}
      .business-card p{font-size:13px;color:#cbd5e1}
      .business-btn{padding:9px 12px;border:0;border-radius:7px;background:#d7b765;color:#172033;font-weight:bold;margin:4px;cursor:pointer}
      .business-input{width:75px;padding:7px;border-radius:6px;border:1px solid #8290a7}
      .business-heading{color:#e5ca80;margin-top:24px}
      #business-launcher{position:fixed;right:18px;bottom:150px;z-index:99990;background:#26364d;color:#f4d47b;border:1px solid #d7b765;padding:12px 15px;border-radius:10px;font-weight:bold}
      @media(max-width:600px){#business-panel{inset:2%;padding:12px}.business-grid{grid-template-columns:1fr}}
    `;
    document.head.appendChild(style);
  }

  function createInterface() {
    if (document.getElementById('business-panel')) return;

    addStyles();

    panel = document.createElement('section');
    panel.id = 'business-panel';

    const launcher = document.createElement('button');
    launcher.id = 'business-launcher';
    launcher.textContent = '🏢 БИЗНЕС';
    launcher.addEventListener('click', open);

    document.body.append(panel, launcher);
  }

  function button(label, action) {
    const element = document.createElement('button');
    element.className = 'business-btn';
    element.textContent = label;
    element.addEventListener('click', action);
    return element;
  }

  function renderBusinessDetails(business, card) {
    const details = document.createElement('div');

    const heading = document.createElement('h4');
    heading.textContent = 'Товары и склад';
    details.appendChild(heading);

    PRODUCTS.forEach(product => {
      const row = document.createElement('div');
      row.style.cssText = 'border-top:1px solid #52627a;padding:9px 0';

      const amount = business.inventory[product.id] || 0;
      const label = document.createElement('p');
      label.textContent = product.name + ': ' + amount + ' шт.';

      const price = document.createElement('p');
      price.textContent = 'Цена продажи: ' + money(business.prices[product.id]);

      const quantity = document.createElement('input');
      quantity.className = 'business-input';
      quantity.type = 'number';
      quantity.min = '1';
      quantity.value = '5';

      row.append(label, price, quantity);

      row.appendChild(button('Закупить', () => {
        buyStock(business.id, product.id, quantity.value);
      }));

      row.appendChild(button('Продать', () => {
        sellProduct(business.id, product.id, quantity.value);
      }));

      row.appendChild(button('Цена', () => {
        const value = prompt('Введите новую цену продажи:', business.prices[product.id]);
        if (value !== null) setPrice(business.id, product.id, value);
      }));

      details.appendChild(row);
    });

    card.appendChild(details);
  }

  function render() {
    if (!panel) return;

    panel.replaceChildren();

    const header = document.createElement('div');
    header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px';

    const title = document.createElement('h2');
    title.textContent = '🏢 МОИ ПРЕДПРИЯТИЯ';

    header.appendChild(title);
    header.appendChild(button('Закрыть', close));
    panel.appendChild(header);

    const balance = document.createElement('p');
    const currentWallet = wallet();
    balance.textContent = currentWallet === null
      ? 'Кошелёк недоступен: подключите модуль профессий'
      : 'Баланс: ' + money(currentWallet);

    panel.appendChild(balance);

    panel.appendChild(button('Собрать дневную прибыль со всех предприятий', () => {
      const total = collectAllDailyProfits();
      notify('Итоговый финансовый результат: ' + money(total));
    }));

    const ownedTitle = document.createElement('h3');
    ownedTitle.className = 'business-heading';
    ownedTitle.textContent = 'МОИ ПРЕДПРИЯТИЯ';
    panel.appendChild(ownedTitle);

    const ownedGrid = document.createElement('div');
    ownedGrid.className = 'business-grid';

    if (!state.businesses.length) {
      const empty = document.createElement('p');
      empty.textContent = 'У вас пока нет предприятий.';
      panel.appendChild(empty);
    }

    state.businesses.forEach(business => {
      const card = document.createElement('article');
      card.className = 'business-card';

      const name = document.createElement('h3');
      name.textContent = business.name;

      const info = document.createElement('p');
      info.textContent =
        'Уровень: ' + business.level +
        ' | Сотрудники: ' + business.employees;

      const finance = document.createElement('p');
      finance.textContent =
        'Доход в день: ' + money(business.income) +
        ' | Расходы: ' + money(business.expense);

      const status = document.createElement('p');
      status.textContent = business.active ? 'Статус: работает' : 'Статус: остановлено';

      card.append(name, info, finance, status);

      card.appendChild(button('Нанять сотрудника', () => hireEmployee(business.id)));
      card.appendChild(button('Улучшить', () => upgrade(business.id)));
      card.appendChild(button('Собрать доход', () => {
        const result = collectDailyProfit(business.id);
        if (typeof result === 'number') notify('Результат: ' + money(result));
      }));
      card.appendChild(button('Продать', () => sellBusiness(business.id)));

      renderBusinessDetails(business, card);
      ownedGrid.appendChild(card);
    });

    panel.appendChild(ownedGrid);

    const catalogTitle = document.createElement('h3');
    catalogTitle.className = 'business-heading';
    catalogTitle.textContent = 'КАТАЛОГ ПРЕДПРИЯТИЙ';
    panel.appendChild(catalogTitle);

    const catalogGrid = document.createElement('div');
    catalogGrid.className = 'business-grid';

    CATALOG.forEach(item => {
      const card = document.createElement('article');
      card.className = 'business-card';

      const name = document.createElement('h3');
      name.textContent = item.name;

      const type = document.createElement('p');
      type.textContent = item.type;

      const price = document.createElement('p');
      price.textContent = 'Стоимость: ' + money(item.price);

      const income = document.createElement('p');
      income.textContent = 'Расчётный доход в день: ' + money(item.income - item.expense);

      card.append(name, type, price, income);
      card.appendChild(button('Купить предприятие', () => {
        if (confirm('Купить «' + item.name + '» за ' + money(item.price) + '?')) {
          buyBusiness(item.id);
        }
      }));

      catalogGrid.appendChild(card);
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

  window.BrandovBusiness = {
    open,
    close,
    save,
    buyBusiness,
    buyStock,
    sellProduct,
    setPrice,
    hireEmployee,
    upgrade,
    collectDailyProfit,
    collectAllDailyProfits,
    sellBusiness,
    getState,
    getCatalog: () => clone(CATALOG),
    getProducts: () => clone(PRODUCTS)
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createInterface);
  } else {
    createInterface();
  }

  console.log('Brandov Business загружен');
})();
