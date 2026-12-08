
(() => {
  "use strict";

  if (window.BrandovProperty) return;

  const SAVE_KEY = "brandov_property_v1";

  const PLOTS = [
    { id: "center1", name: "Центр города — участок №1", price: 45000, zone: "Центральная" },
    { id: "center2", name: "Центр города — участок №2", price: 60000, zone: "Центральная" },
    { id: "residential1", name: "Жилой район — участок №1", price: 25000, zone: "Жилая" },
    { id: "residential2", name: "Жилой район — участок №2", price: 30000, zone: "Жилая" },
    { id: "industrial1", name: "Промышленная зона — участок №1", price: 35000, zone: "Промышленная" },
    { id: "suburb1", name: "Пригород — участок №1", price: 18000, zone: "Пригородная" },
    { id: "suburb2", name: "Пригород — участок №2", price: 20000, zone: "Пригородная" },
    { id: "commercial1", name: "Торговый квартал — участок №1", price: 75000, zone: "Торговая" }
  ];

  const BUILDINGS = {
    house: {
      name: "Частный дом",
      cost: 80000,
      rent: 1800,
      resale: 65000,
      zones: ["Центральная", "Жилая", "Пригородная"]
    },
    apartment: {
      name: "Многоквартирный дом",
      cost: 220000,
      rent: 6500,
      resale: 180000,
      zones: ["Центральная", "Жилая"]
    },
    shop: {
      name: "Магазин",
      cost: 120000,
      rent: 4200,
      resale: 95000,
      zones: ["Центральная", "Торговая", "Жилая"]
    },
    cafe: {
      name: "Кафе",
      cost: 150000,
      rent: 5500,
      resale: 120000,
      zones: ["Центральная", "Торговая"]
    },
    office: {
      name: "Офисное здание",
      cost: 260000,
      rent: 9000,
      resale: 210000,
      zones: ["Центральная", "Торговая"]
    },
    warehouse: {
      name: "Склад",
      cost: 100000,
      rent: 3500,
      resale: 80000,
      zones: ["Промышленная", "Пригородная"]
    },
    factory: {
      name: "Небольшое производство",
      cost: 300000,
      rent: 11000,
      resale: 240000,
      zones: ["Промышленная"]
    },
    hotel: {
      name: "Гостиница",
      cost: 450000,
      rent: 18000,
      resale: 360000,
      zones: ["Центральная", "Торговая"]
    }
  };

  const defaults = {
    version: 1,
    wallet: 250000,
    ownedPlots: [],
    properties: [],
    totalRent: 0,
    totalSales: 0,
    totalPurchases: 0,
    history: ["Система недвижимости открыта."]
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return clone(defaults);

      const saved = JSON.parse(raw);

      return {
        ...clone(defaults),
        ...saved,
        ownedPlots: Array.isArray(saved.ownedPlots) ? saved.ownedPlots : [],
        properties: Array.isArray(saved.properties) ? saved.properties : [],
        history: Array.isArray(saved.history) ? saved.history : []
      };
    } catch (error) {
      console.error("Ошибка загрузки недвижимости:", error);
      return clone(defaults);
    }
  }

  const state = load();

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("Ошибка сохранения недвижимости:", error);
      toast("Не удалось сохранить недвижимость.");
      return false;
    }
  }

  function toast(message) {
    let box = document.getElementById("property-toast");

    if (!box) {
      box = document.createElement("div");
      box.id = "property-toast";
      document.body.appendChild(box);
    }

    box.textContent = message;
    box.style.cssText = `
      position:fixed;
      z-index:1000001;
      bottom:24px;
      left:50%;
      transform:translateX(-50%);
      background:#172033;
      color:#fff;
      padding:12px 18px;
      border-radius:9px;
      box-shadow:0 4px 20px #0008;
      font:14px Arial;
      max-width:90%;
      text-align:center;
    `;

    clearTimeout(box._timer);
    box._timer = setTimeout(() => box.remove(), 3000);
  }

  function money(value) {
    return Math.floor(value).toLocaleString("ru-RU") + " ₽";
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[c]);
  }

  function record(message) {
    state.history.unshift(message);
    state.history = state.history.slice(0, 80);
    save();
  }

  /*
   * Денежная интеграция.
   * Если подключён модуль профессий, используется его кошелёк.
   * Иначе применяется собственный резервный кошелёк недвижимости.
   */

  function hasProfessionWallet() {
    return !!(
      window.BrandovProfessions &&
      typeof window.BrandovProfessions.getState === "function" &&
      typeof window.BrandovProfessions.addMoney === "function"
    );
  }

  function getBalance() {
    if (hasProfessionWallet()) {
      return Number(window.BrandovProfessions.getState().wallet) || 0;
    }

    return state.wallet;
  }

  function changeBalance(amount) {
    if (hasProfessionWallet()) {
      return window.BrandovProfessions.addMoney(amount);
    }

    state.wallet += amount;
    save();
    return true;
  }

  function canPay(amount) {
    return getBalance() >= amount;
  }

  function pay(amount) {
    if (!canPay(amount)) {
      toast("Недостаточно личных средств.");
      return false;
    }

    changeBalance(-amount);
    return true;
  }

  function owned(id) {
    return state.ownedPlots.includes(id);
  }

  function propertyOnPlot(id) {
    return state.properties.find(p => p.plotId === id);
  }

  const style = document.createElement("style");

  style.textContent = `
    #property-root {
      display:none;
      position:fixed;
      inset:0;
      z-index:999994;
      overflow:auto;
      background:rgba(5,9,17,.97);
      color:#f1f5fa;
      font-family:Arial,sans-serif;
    }

    #property-root * { box-sizing:border-box; }

    .property-window {
      width:min(1000px,96%);
      margin:18px auto;
      background:#111c2d;
      border:1px solid #354a66;
      border-radius:13px;
      overflow:hidden;
    }

    .property-header {
      padding:17px;
      background:#1b2d47;
      display:flex;
      justify-content:space-between;
      align-items:center;
      gap:10px;
    }

    .property-header h2 {
      margin:0;
      font-size:19px;
    }

    .property-close {
      background:#933c3c;
      color:white;
      border:0;
      border-radius:7px;
      padding:9px 13px;
      cursor:pointer;
    }

    .property-body { padding:18px; }

    .property-nav {
      display:flex;
      flex-wrap:wrap;
      gap:6px;
      margin-bottom:15px;
    }

    .property-nav button,
    .property-button {
      border:0;
      border-radius:7px;
      padding:10px 13px;
      background:#315b8e;
      color:white;
      cursor:pointer;
    }

    .property-nav button.active { background:#28744c; }

    .property-panel {
      background:#1a293e;
      border:1px solid #354a66;
      border-radius:9px;
      padding:15px;
      margin-bottom:13px;
    }

    .property-panel h3 {
      margin:0 0 10px;
      font-size:17px;
    }

    .property-panel p {
      color:#d0d9e6;
      line-height:1.5;
    }

    .property-stats {
      display:grid;
      grid-template-columns:repeat(auto-fit,minmax(145px,1fr));
      gap:10px;
      margin-bottom:15px;
    }

    .property-stat {
      background:#1d2c43;
      border:1px solid #3a506e;
      border-radius:8px;
      padding:13px;
    }

    .property-stat small {
      display:block;
      color:#aabbd1;
      margin-bottom:7px;
    }

    .property-stat strong { font-size:18px; }

    .property-list {
      display:grid;
      grid-template-columns:repeat(auto-fit,minmax(220px,1fr));
      gap:10px;
    }

    .property-item {
      background:#1d2c43;
      border:1px solid #3a506e;
      border-radius:8px;
      padding:13px;
      min-width:0;
    }

    .property-item h4 { margin:0 0 8px; }

    .property-item p {
      font-size:13px;
      color:#b8c6d8;
      line-height:1.5;
    }

    .property-button {
      margin:4px 3px 4px 0;
    }

    .property-button.red { background:#8d3434; }
    .property-button.green { background:#28744c; }

    .property-muted {
      color:#9eafc7;
      font-size:12px;
    }

    @media(max-width:600px) {
      .property-window {
        width:98%;
        margin:5px auto;
      }

      .property-body { padding:11px; }
    }
  `;

  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "property-root";

  root.innerHTML = `
    <div class="property-window">
      <div class="property-header">
        <h2>НЕДВИЖИМОСТЬ И ЗЕМЛЯ</h2>
        <button class="property-close" id="property-close">
          Закрыть
        </button>
      </div>
      <div class="property-body">
        <div class="property-nav">
          <button data-page="overview" class="active">Обзор</button>
          <button data-page="plots">Участки</button>
          <button data-page="build">Строительство</button>
          <button data-page="portfolio">Моя недвижимость</button>
          <button data-page="history">История</button>
        </div>
        <div id="property-content"></div>
      </div>
    </div>
  `;

  document.body.appendChild(root);

  let page = "overview";

  function open() {
    root.style.display = "block";
    render();
  }

  function close() {
    root.style.display = "none";
    save();
  }

  document.getElementById("property-close")
    .addEventListener("click", close);

  function stats() {
    const daily = state.properties
      .filter(p => p.rented)
      .reduce((sum, p) => sum + p.rent, 0);

    return `
      <div class="property-stats">
        <div class="property-stat">
          <small>Личные средства</small>
          <strong>${money(getBalance())}</strong>
        </div>
        <div class="property-stat">
          <small>Участки</small>
          <strong>${state.ownedPlots.length}</strong>
        </div>
        <div class="property-stat">
          <small>Объекты</small>
          <strong>${state.properties.length}</strong>
        </div>
        <div class="property-stat">
          <small>Аренда за день</small>
          <strong>${money(daily)}</strong>
        </div>
      </div>
    `;
  }

  function overview() {
    const rented = state.properties.filter(p => p.rented).length;

    return `
      <h3>Личное имущество</h3>
      ${stats()}

      <div class="property-panel">
        <h3>Ваше владение</h3>
        <p>Земельные участки: <b>${state.ownedPlots.length}</b></p>
        <p>Построенные объекты: <b>${state.properties.length}</b></p>
        <p>Объекты, сдаваемые в аренду: <b>${rented}</b></p>
        <p>Всего получено от аренды: <b>${money(state.totalRent)}</b></p>
        <p>Доход от продажи имущества: <b>${money(state.totalSales)}</b></p>
      </div>

      <div class="property-panel">
        <h3>Управление недвижимостью</h3>
        <p>Покупай землю, строй здания, сдавай их в аренду
        или продавай по рыночной стоимости.</p>
        <button class="property-button" data-page="plots">
          Перейти к участкам
        </button>
        <button class="property-button" data-page="build">
          Построить объект
        </button>
        <button class="property-button" data-page="portfolio">
          Мои владения
        </button>
      </div>

      <div class="property-panel">
        <h3>Получение арендной платы</h3>
        <p>Арендная плата начисляется за один игровой день.
        Пока автоматическая синхронизация игровых дней не подключена,
        её можно получить вручную.</p>
        <button class="property-button green" data-action="collect-rent">
          Собрать арендную плату
        </button>
      </div>
    `;
  }

  function plots() {
    return `
      <h3>Земельные участки Брендова</h3>
      ${stats()}
      <div class="property-list">
        ${PLOTS.map(plot => {
          const isOwned = owned(plot.id);
          const built = propertyOnPlot(plot.id);

          return `
            <div class="property-item">
              <h4>${escapeHTML(plot.name)}</h4>
              <p>Район: ${escapeHTML(plot.zone)}</p>
              <p>Цена: <b>${money(plot.price)}</b></p>
              <p>
                Статус:
                <b>${built ? "Застроен" : isOwned ? "Ваш участок" : "Свободен"}</b>
              </p>
              ${
                !isOwned
                  ? `<button class="property-button"
                      data-action="buy-plot"
                      data-id="${plot.id}">
                      Купить участок
                    </button>`
                  : `<button class="property-button green"
                      data-page="build">
                      Перейти к строительству
                    </button>`
              }
            </div>
          `;
        }).join("")}
      </div>
      <p class="property-muted">
        Список участков является игровым каталогом.
        Физические координаты объектов на 3D-карте будут подключены
        отдельным модулем.
      </p>
    `;
  }

  function build() {
    const available = PLOTS.filter(p =>
      owned(p.id) && !propertyOnPlot(p.id)
    );

    return `
      <h3>Строительство недвижимости</h3>
      ${stats()}

      ${
        available.length
          ? `
            <div class="property-panel">
              <h3>Выбери участок</h3>
              <select id="property-plot" class="property-select">
                ${available.map(p => `
                  <option value="${p.id}">
                    ${escapeHTML(p.name)} (${escapeHTML(p.zone)})
                  </option>
                `).join("")}
              </select>
            </div>

            <div class="property-list">
              ${Object.entries(BUILDINGS).map(([id, building]) => `
                <div class="property-item">
                  <h4>${building.name}</h4>
                  <p>Строительство: <b>${money(building.cost)}</b></p>
                  <p>Аренда за день: ${money(building.rent)}</p>
                  <p>Оценка при продаже здания: ${money(building.resale)}</p>
                  <p class="property-muted">
                    Подходящие районы: ${building.zones.join(", ")}
                  </p>
                  <button class="property-button"
                    data-action="build"
                    data-id="${id}">
                    Построить
                  </button>
                </div>
              `).join("")}
            </div>
          `
          : `
            <div class="property-panel">
              <p>У тебя нет свободных участков.</p>
              <button class="property-button" data-page="plots">
                Сначала купи землю
              </button>
            </div>
          `
      }
    `;
  }

  function portfolio() {
    return `
      <h3>Моя недвижимость</h3>
      ${stats()}

      ${
        state.properties.length
          ? `
            <div class="property-list">
              ${state.properties.map(p => `
                <div class="property-item">
                  <h4>${escapeHTML(p.name)}</h4>
                  <p>${escapeHTML(p.plotName)}</p>
                  <p>Цена строительства: ${money(p.cost)}</p>
                  <p>Аренда за день: ${money(p.rent)}</p>
                  <p>Статус аренды: <b>${p.rented ? "Сдаётся" : "Не сдаётся"}</b></p>
                  <button class="property-button ${
                    p.rented ? "red" : "green"
                  }"
                    data-action="toggle-rent"
                    data-id="${p.id}">
                    ${p.rented ? "Прекратить аренду" : "Сдать в аренду"}
                  </button>
                  <button class="property-button red"
                    data-action="sell"
                    data-id="${p.id}">
                    Продать объект
                  </button>
                </div>
              `).join("")}
            </div>
          `
          : `
            <div class="property-panel">
              <p>У тебя пока нет построенной недвижимости.</p>
            </div>
          `
      }

      ${
        state.ownedPlots.filter(id => !propertyOnPlot(id)).length
          ? `
            <div class="property-panel">
              <h3>Свободные участки</h3>
              ${state.ownedPlots
                .filter(id => !propertyOnPlot(id))
                .map(id => {
                  const plot = PLOTS.find(p => p.id === id);
                  return plot
                    ? `<p>${escapeHTML(plot.name)} — свободен</p>`
                    : "";
                }).join("")}
            </div>
          `
          : ""
      }
    `;
  }

  function history() {
    return `
      <h3>История операций</h3>
      ${stats()}
      <div class="property-panel">
        ${
          state.history.length
            ? state.history.map(item =>
                `<p>${escapeHTML(item)}</p>`
              ).join("")
            : "<p>Операций пока нет.</p>"
        }
      </div>
    `;
  }

  function render() {
    const pages = {
      overview,
      plots,
      build,
      portfolio,
      history
    };

    document.getElementById("property-content").innerHTML =
      (pages[page] || overview)();

    document.querySelectorAll("#property-root [data-page]")
      .forEach(button => {
        button.classList.toggle(
          "active",
          button.dataset.page === page
        );
      });
  }

  function buyPlot(id) {
    const plot = PLOTS.find(p => p.id === id);
    if (!plot) return;

    if (owned(id)) {
      return toast("Этот участок уже принадлежит тебе.");
    }

    if (!pay(plot.price)) return;

    state.ownedPlots.push(id);
    state.totalPurchases += plot.price;

    record(`Приобретён земельный участок: ${plot.name}.`);
    toast("Земельный участок приобретён.");
  }

  function buildProperty(type) {
    const building = BUILDINGS[type];
    const plotId = document.getElementById("property-plot")?.value;

    if (!building || !plotId) {
      return toast("Сначала выбери участок.");
    }

    const plot = PLOTS.find(p => p.id === plotId);

    if (!plot || !owned(plotId)) {
      return toast("Этот участок тебе не принадлежит.");
    }

    if (propertyOnPlot(plotId)) {
      return toast("На этом участке уже есть здание.");
    }

    if (!building.zones.includes(plot.zone)) {
      return toast("Такой объект нельзя построить в этом районе.");
    }

    if (!pay(building.cost)) return;

    state.properties.push({
      id: "property_" + Date.now(),
      plotId,
      plotName: plot.name,
      name: building.name,
      type,
      cost: building.cost,
      rent: building.rent,
      resale: building.resale,
      rented: false
    });

    state.totalPurchases += building.cost;

    record(`Построен объект: ${building.name}. Участок: ${plot.name}.`);
    toast("Строительство завершено.");
  }

  function toggleRent(id) {
    const property = state.properties.find(p => p.id === id);
    if (!property) return;

    property.rented = !property.rented;

    record(
      property.rented
        ? `Объект ${property.name} сдан в аренду.`
        : `Аренда объекта ${property.name} прекращена.`
    );

    toast(
      property.rented
        ? "Объект теперь сдаётся в аренду."
        : "Объект больше не сдаётся."
    );
  }

  function collectRent() {
    const amount = state.properties
      .filter(p => p.rented)
      .reduce((sum, p) => sum + p.rent, 0);

    if (amount <= 0) {
      return toast("Нет объектов, сдаваемых в аренду.");
    }

    changeBalance(amount);
    state.totalRent += amount;

    record(`Получена арендная плата: ${money(amount)}.`);
    toast(`Получено от аренды: ${money(amount)}.`);
  }

  function sellProperty(id) {
    const property = state.properties.find(p => p.id === id);
    if (!property) return;

    const amount = property.resale + 0;

    if (!confirm(
      `Продать ${property.name} за ${money(amount)}?`
    )) return;

    changeBalance(amount);
    state.totalSales += amount;

    const plotId = property.plotId;

    state.properties = state.properties.filter(
      p => p.id !== id
    );

    state.ownedPlots = state.ownedPlots.filter(
      p => p !== plotId
    );

    record(
      `Продан объект ${property.name} вместе с земельным участком за ${money(amount)}.`
    );

    toast("Недвижимость продана.");
  }

  root.addEventListener("click", event => {
    const pageButton = event.target.closest("[data-page]");

    if (pageButton) {
      page = pageButton.dataset.page;
      render();
      return;
    }

    const button = event.target.closest("[data-action]");
    if (!button) return;

    switch (button.dataset.action) {
      case "buy-plot":
        buyPlot(button.dataset.id);
        break;

      case "build":
        buildProperty(button.dataset.id);
        break;

      case "toggle-rent":
        toggleRent(button.dataset.id);
        break;

      case "collect-rent":
        collectRent();
        break;

      case "sell":
        sellProperty(button.dataset.id);
        break;
    }

    save();
    render();
  });

  function addLauncher() {
    if (document.getElementById("property-launcher")) return;

    const button = document.createElement("button");
    button.id = "property-launcher";
    button.textContent = "НЕДВИЖИМОСТЬ";

    button.style.cssText = `
      position:fixed;
      right:15px;
      top:210px;
      z-index:999900;
      background:#75502c;
      color:white;
      border:1px solid #c59a65;
      border-radius:8px;
      padding:12px 15px;
      font-weight:bold;
      cursor:pointer;
      box-shadow:0 3px 12px #0006;
    `;

    button.addEventListener("click", open);
    document.body.appendChild(button);
  }

  window.BrandovProperty = {
    open,
    close,
    save,
    getState() {
      return clone(state);
    },
    collectRent,
    getDailyRent() {
      return state.properties
        .filter(p => p.rented)
        .reduce((sum, p) => sum + p.rent, 0);
    },
    reset() {
      if (!confirm("Удалить только сохранение недвижимости?")) {
        return false;
      }

      localStorage.removeItem(SAVE_KEY);
      location.reload();
      return true;
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", addLauncher);
  } else {
    addLauncher();
  }

  console.log("Брендов Город: система недвижимости загружена.");
})();
