
(() => {
  "use strict";

  /*
   * БРЕНДОВ ГОРОД — EMPIRE SYSTEM
   * Отдельный модуль государственной, экономической,
   * политической и церковной жизни.
   *
   * Не изменяет платёжные системы и старые сохранения.
   * Собственное сохранение: brandov_empire_save_v1
   */

  if (window.BrandovEmpire) return;

  const SAVE_KEY = "brandov_empire_save_v1";

  const defaults = {
    version: 1,
    day: 1,
    treasury: 500000,
    population: 12000,
    stability: 75,
    reputation: 50,
    government: "monarchy",
    ruler: "Правитель Брендова",
    rulerTitle: "Государь",
    laws: [],
    buildings: [],
    businesses: [],
    jobs: [],
    countries: [
      {
        id: "brandov",
        name: "Брендов",
        relation: 100,
        army: 5000,
        atWar: false,
        ally: true
      },
      {
        id: "north",
        name: "Северное государство",
        relation: 20,
        army: 3500,
        atWar: false,
        ally: false
      },
      {
        id: "south",
        name: "Южная республика",
        relation: 45,
        army: 4200,
        atWar: false,
        ally: false
      }
    ],
    church: {
      head: "Предстоятель",
      title: "Митрополит",
      name: "Православная Церковь",
      believers: 7000,
      parishes: 12,
      dioceses: 2,
      authority: 60,
      funds: 100000,
      rank: "Митрополит"
    },
    history: [
      "Основано государственное управление Брендова."
    ]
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
        church: {
          ...clone(defaults.church),
          ...(saved.church || {})
        },
        countries: Array.isArray(saved.countries)
          ? saved.countries
          : clone(defaults.countries),
        buildings: Array.isArray(saved.buildings)
          ? saved.buildings
          : [],
        businesses: Array.isArray(saved.businesses)
          ? saved.businesses
          : [],
        jobs: Array.isArray(saved.jobs)
          ? saved.jobs
          : [],
        laws: Array.isArray(saved.laws)
          ? saved.laws
          : [],
        history: Array.isArray(saved.history)
          ? saved.history
          : []
      };
    } catch (error) {
      console.error("Ошибка загрузки Empire:", error);
      return clone(defaults);
    }
  }

  const state = load();

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("Ошибка сохранения Empire:", error);
      notify("Не удалось сохранить игру.");
      return false;
    }
  }

  function notify(message) {
    if (typeof window.showToast === "function") {
      window.showToast(message);
      return;
    }

    let box = document.getElementById("empire-toast");

    if (!box) {
      box = document.createElement("div");
      box.id = "empire-toast";
      document.body.appendChild(box);
    }

    box.textContent = message;
    box.style.cssText = `
      position:fixed;
      bottom:25px;
      left:50%;
      transform:translateX(-50%);
      z-index:999999;
      background:#172033;
      color:white;
      padding:12px 20px;
      border-radius:10px;
      font:14px Arial;
      box-shadow:0 4px 20px #0008;
      max-width:90%;
      text-align:center;
    `;

    clearTimeout(box._timer);
    box._timer = setTimeout(() => box.remove(), 3000);
  }

  function log(message) {
    state.history.unshift(
      `День ${state.day}: ${message}`
    );

    state.history = state.history.slice(0, 100);
    save();
  }

  function money(value) {
    return Math.floor(value).toLocaleString("ru-RU") + " ₽";
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  const styles = `
    #empire-root {
      position:fixed;
      inset:0;
      z-index:999990;
      display:none;
      background:rgba(5,9,17,.96);
      color:#f2f4f8;
      font-family:Arial,sans-serif;
      overflow:auto;
    }

    #empire-root * { box-sizing:border-box; }

    .empire-window {
      width:min(1100px,96%);
      margin:20px auto;
      background:#111827;
      border:1px solid #354258;
      border-radius:14px;
      overflow:hidden;
      min-height:80vh;
    }

    .empire-header {
      display:flex;
      justify-content:space-between;
      align-items:center;
      padding:17px;
      background:#1b2940;
      border-bottom:1px solid #354258;
      gap:10px;
    }

    .empire-header h2 {
      margin:0;
      font-size:20px;
    }

    .empire-close {
      background:#9b3030;
      color:white;
      border:0;
      border-radius:7px;
      padding:9px 14px;
      cursor:pointer;
    }

    .empire-layout {
      display:grid;
      grid-template-columns:190px 1fr;
      min-height:650px;
    }

    .empire-nav {
      padding:10px;
      background:#0c1422;
      border-right:1px solid #354258;
    }

    .empire-nav button {
      display:block;
      width:100%;
      padding:12px 10px;
      margin-bottom:5px;
      text-align:left;
      background:#1a2639;
      color:#e7edf7;
      border:1px solid #34445c;
      border-radius:7px;
      cursor:pointer;
    }

    .empire-nav button.active,
    .empire-nav button:hover {
      background:#31527e;
    }

    .empire-content {
      padding:20px;
      min-width:0;
    }

    .empire-cards {
      display:grid;
      grid-template-columns:repeat(auto-fit,minmax(150px,1fr));
      gap:10px;
      margin-bottom:18px;
    }

    .empire-card {
      background:#1b2940;
      padding:14px;
      border:1px solid #34445c;
      border-radius:9px;
    }

    .empire-card small {
      color:#9eafc7;
      display:block;
      margin-bottom:7px;
    }

    .empire-card strong {
      font-size:19px;
      overflow-wrap:anywhere;
    }

    .empire-section {
      background:#182438;
      padding:16px;
      margin-bottom:13px;
      border:1px solid #34445c;
      border-radius:9px;
    }

    .empire-section h3 {
      margin:0 0 12px;
      font-size:17px;
    }

    .empire-section p {
      color:#c2ccda;
      line-height:1.5;
    }

    .empire-action {
      background:#315b8e;
      color:white;
      border:0;
      border-radius:7px;
      padding:10px 13px;
      margin:4px;
      cursor:pointer;
    }

    .empire-action:hover { background:#4477b5; }

    .empire-action.danger { background:#8d3434; }
    .empire-action.success { background:#28744c; }

    .empire-input,
    .empire-select {
      display:block;
      width:100%;
      max-width:420px;
      padding:11px;
      margin:8px 0;
      border:1px solid #50627d;
      border-radius:7px;
      background:#0d1728;
      color:white;
    }

    .empire-table {
      width:100%;
      border-collapse:collapse;
      margin-top:10px;
    }

    .empire-table td,
    .empire-table th {
      border-bottom:1px solid #34445c;
      padding:10px 6px;
      text-align:left;
      overflow-wrap:anywhere;
    }

    .empire-muted {
      color:#9eafc7;
      font-size:13px;
    }

    .empire-history {
      max-height:250px;
      overflow:auto;
      line-height:1.6;
    }

    @media(max-width:650px) {
      .empire-layout { grid-template-columns:1fr; }
      .empire-nav {
        display:grid;
        grid-template-columns:repeat(2,minmax(0,1fr));
        border-right:0;
        border-bottom:1px solid #354258;
      }
      .empire-nav button {
        font-size:12px;
        padding:10px 5px;
      }
      .empire-content { padding:12px; }
      .empire-window { margin:5px auto; width:98%; }
    }
  `;

  const style = document.createElement("style");
  style.textContent = styles;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "empire-root";

  root.innerHTML = `
    <div class="empire-window">
      <div class="empire-header">
        <h2>БРЕНДОВ — государственное управление</h2>
        <button class="empire-close" id="empire-close">Закрыть</button>
      </div>
      <div class="empire-layout">
        <nav class="empire-nav" id="empire-nav">
          <button data-page="overview" class="active">Обзор</button>
          <button data-page="government">Государство</button>
          <button data-page="economy">Экономика</button>
          <button data-page="construction">Строительство</button>
          <button data-page="jobs">Профессии</button>
          <button data-page="countries">Дипломатия</button>
          <button data-page="military">Армия и войны</button>
          <button data-page="church">Церковь</button>
          <button data-page="history">История</button>
        </nav>
        <main class="empire-content" id="empire-content"></main>
      </div>
    </div>
  `;

  document.body.appendChild(root);

  let currentPage = "overview";

  function open() {
    root.style.display = "block";
    render();
  }

  function close() {
    root.style.display = "none";
    save();
  }

  document.getElementById("empire-close")
    .addEventListener("click", close);

  document.getElementById("empire-nav")
    .addEventListener("click", event => {
      const button = event.target.closest("button[data-page]");
      if (!button) return;

      currentPage = button.dataset.page;

      document.querySelectorAll("#empire-nav button")
        .forEach(item => item.classList.toggle(
          "active",
          item === button
        ));

      render();
    });

  function cards() {
    return `
      <div class="empire-cards">
        <div class="empire-card">
          <small>Государственная казна</small>
          <strong>${money(state.treasury)}</strong>
        </div>
        <div class="empire-card">
          <small>Население</small>
          <strong>${state.population.toLocaleString("ru-RU")}</strong>
        </div>
        <div class="empire-card">
          <small>Стабильность</small>
          <strong>${state.stability}%</strong>
        </div>
        <div class="empire-card">
          <small>Репутация</small>
          <strong>${state.reputation}%</strong>
        </div>
      </div>
    `;
  }

  function overview() {
    return `
      <h2>Общее положение</h2>
      ${cards()}
      <div class="empire-section">
        <h3>Государство</h3>
        <p>Форма правления: <b>${governmentName()}</b></p>
        <p>Глава государства: <b>${escapeHTML(state.ruler)}</b></p>
        <p>Текущий день: <b>${state.day}</b></p>
      </div>
      <div class="empire-section">
        <h3>Церковь</h3>
        <p>${escapeHTML(state.church.name)}</p>
        <p>Глава: ${escapeHTML(state.church.rank)}</p>
        <p>Приходы: ${state.church.parishes}</p>
        <p>Епархии: ${state.church.dioceses}</p>
      </div>
      <div class="empire-section">
        <h3>Время</h3>
        <p>Каждый игровой день обновляет доходы, расходы,
        население и состояние государства.</p>
        <button class="empire-action success" data-action="next-day">
          Перейти к следующему дню
        </button>
      </div>
    `;
  }

  function governmentName() {
    const names = {
      monarchy: "Монархия",
      republic: "Республика",
      empire: "Империя",
      democracy: "Демократия",
      dictatorship: "Диктатура",
      theocracy: "Теократия"
    };

    return names[state.government] || state.government;
  }

  function government() {
    return `
      <h2>Государственное управление</h2>
      ${cards()}
      <div class="empire-section">
        <h3>Форма правления</h3>
        <p>Смена государственного устройства влияет
        на стабильность и репутацию страны.</p>
        <select class="empire-select" id="government-select">
          <option value="monarchy">Монархия</option>
          <option value="republic">Республика</option>
          <option value="empire">Империя</option>
          <option value="democracy">Демократия</option>
          <option value="dictatorship">Диктатура</option>
          <option value="theocracy">Теократия</option>
        </select>
        <button class="empire-action" data-action="change-government">
          Изменить устройство
        </button>
      </div>
      <div class="empire-section">
        <h3>Глава государства</h3>
        <input class="empire-input" id="ruler-name"
          value="${escapeHTML(state.ruler)}"
          placeholder="Имя главы государства">
        <button class="empire-action" data-action="change-ruler">
          Назначить главу
        </button>
      </div>
      <div class="empire-section">
        <h3>Законы</h3>
        <input class="empire-input" id="law-name"
          placeholder="Название нового закона">
        <button class="empire-action" data-action="add-law">
          Принять закон
        </button>
        ${
          state.laws.length
            ? `<ul>${state.laws.map(x =>
                `<li>${escapeHTML(x)}</li>`
              ).join("")}</ul>`
            : "<p>Законы пока не приняты.</p>"
        }
      </div>
    `;
  }

  function economy() {
    return `
      <h2>Экономика и торговля</h2>
      ${cards()}
      <div class="empire-section">
        <h3>Открытие предприятия</h3>
        <p>Предприятие приносит доход каждый игровой день.</p>
        <select id="business-type" class="empire-select">
          <option value="shop">Магазин — 25 000 ₽</option>
          <option value="factory">Фабрика — 100 000 ₽</option>
          <option value="restaurant">Ресторан — 50 000 ₽</option>
          <option value="bank">Банк — 250 000 ₽</option>
          <option value="farm">Ферма — 35 000 ₽</option>
        </select>
        <input id="business-name" class="empire-input"
          placeholder="Название предприятия">
        <button class="empire-action" data-action="open-business">
          Открыть предприятие
        </button>
      </div>
      <div class="empire-section">
        <h3>Предприятия государства</h3>
        ${
          state.businesses.length
            ? `<table class="empire-table">
              <tr><th>Название</th><th>Тип</th><th>Доход в день</th></tr>
              ${state.businesses.map(b => `
                <tr>
                  <td>${escapeHTML(b.name)}</td>
                  <td>${escapeHTML(b.type)}</td>
                  <td>${money(b.income)}</td>
                </tr>
              `).join("")}
            </table>`
            : "<p>Предприятий пока нет.</p>"
        }
      </div>
    `;
  }

  function construction() {
    return `
      <h2>Строительство и развитие</h2>
      ${cards()}
      <div class="empire-section">
        <h3>Новые объекты</h3>
        <p>Объекты приобретаются за средства государственной казны.</p>
        <select id="building-type" class="empire-select">
          <option value="house">Жилой дом — 80 000 ₽</option>
          <option value="hospital">Больница — 200 000 ₽</option>
          <option value="school">Школа — 120 000 ₽</option>
          <option value="church">Храм — 150 000 ₽</option>
          <option value="police">Полицейский участок — 180 000 ₽</option>
          <option value="factory">Промышленное здание — 250 000 ₽</option>
          <option value="government">Государственное учреждение — 300 000 ₽</option>
        </select>
        <button class="empire-action" data-action="build">
          Построить объект
        </button>
      </div>
      <div class="empire-section">
        <h3>Построенные объекты</h3>
        ${
          state.buildings.length
            ? `<table class="empire-table">
              <tr><th>Объект</th><th>Стоимость</th></tr>
              ${state.buildings.map(b => `
                <tr>
                  <td>${escapeHTML(b.name)}</td>
                  <td>${money(b.cost)}</td>
                </tr>
              `).join("")}
            </table>`
            : "<p>Пока ничего не построено.</p>"
        }
      </div>
    `;
  }

  function jobs() {
    return `
      <h2>Профессии и занятость</h2>
      ${cards()}
      <div class="empire-section">
        <h3>Доступные должности</h3>
        <p>Создавай рабочие места для жителей государства.</p>
        <select id="job-type" class="empire-select">
          <option>Строитель</option>
          <option>Врач</option>
          <option>Учитель</option>
          <option>Полицейский</option>
          <option>Военнослужащий</option>
          <option>Торговец</option>
          <option>Фермер</option>
          <option>Священнослужитель</option>
          <option>Государственный служащий</option>
          <option>Судья</option>
          <option>Дипломат</option>
          <option>Предприниматель</option>
        </select>
        <input id="job-count" class="empire-input"
          type="number" min="1" max="10000" value="10">
        <button class="empire-action" data-action="create-jobs">
          Создать рабочие места
        </button>
      </div>
      <div class="empire-section">
        <h3>Рабочие места</h3>
        ${
          state.jobs.length
            ? `<table class="empire-table">
              <tr><th>Профессия</th><th>Количество</th></tr>
              ${state.jobs.map(j => `
                <tr>
                  <td>${escapeHTML(j.type)}</td>
                  <td>${j.count}</td>
                </tr>
              `).join("")}
            </table>`
            : "<p>Рабочие места ещё не созданы.</p>"
        }
      </div>
    `;
  }

  function countries() {
    return `
      <h2>Международные отношения</h2>
      ${cards()}
      ${state.countries.filter(c => c.id !== "brandov").map(c => `
        <div class="empire-section">
          <h3>${escapeHTML(c.name)}</h3>
          <p>Отношения: ${c.relation}/100</p>
          <p>Армия: ${c.army.toLocaleString("ru-RU")}</p>
          <p>Статус: ${c.atWar ? "В состоянии войны" : "Мир"}</p>
          <button class="empire-action"
            data-action="diplomacy"
            data-id="${c.id}">
            Направить дипломата
          </button>
          <button class="empire-action"
            data-action="alliance"
            data-id="${c.id}">
            Предложить союз
          </button>
        </div>
      `).join("")}
    `;
  }

  function military() {
    const country = state.countries.find(c => c.id === "brandov");

    return `
      <h2>Вооружённые силы</h2>
      ${cards()}
      <div class="empire-section">
        <h3>Армия Брендова</h3>
        <p>Численность: ${country.army.toLocaleString("ru-RU")}</p>
        <button class="empire-action" data-action="recruit">
          Набрать 500 военнослужащих — 50 000 ₽
        </button>
      </div>
      <div class="empire-section">
        <h3>Военные действия</h3>
        <p>Война приводит к потерям населения, расходов
        и изменению международных отношений.</p>
        ${
          state.countries.filter(c => c.id !== "brandov").map(c => `
            <p><b>${escapeHTML(c.name)}</b> — ${
              c.atWar ? "война" : "мир"
            }</p>
            ${
              c.atWar
                ? `<button class="empire-action success"
                    data-action="peace" data-id="${c.id}">
                    Заключить мир
                  </button>`
                : `<button class="empire-action danger"
                    data-action="war" data-id="${c.id}">
                    Объявить войну
                  </button>`
            }
          `).join("")
        }
      </div>
    `;
  }

  function church() {
    const c = state.church;

    return `
      <h2>Церковная жизнь</h2>
      <div class="empire-cards">
        <div class="empire-card">
          <small>Верующие</small>
          <strong>${c.believers.toLocaleString("ru-RU")}</strong>
        </div>
        <div class="empire-card">
          <small>Приходы</small>
          <strong>${c.parishes}</strong>
        </div>
        <div class="empire-card">
          <small>Епархии</small>
          <strong>${c.dioceses}</strong>
        </div>
        <div class="empire-card">
          <small>Авторитет</small>
          <strong>${c.authority}%</strong>
        </div>
      </div>
      <div class="empire-section">
        <h3>${escapeHTML(c.name)}</h3>
        <p>Глава: ${escapeHTML(c.rank)}</p>
        <p>Церковная казна: ${money(c.funds)}</p>
      </div>
      <div class="empire-section">
        <h3>Церковное управление</h3>
        <button class="empire-action" data-action="parish">
          Открыть новый приход — 10 000 ₽
        </button>
        <button class="empire-action" data-action="diocese">
          Учредить епархию — 75 000 ₽
        </button>
        <button class="empire-action" data-action="church-donation">
          Пополнить церковную казну — 25 000 ₽
        </button>
      </div>
      <div class="empire-section">
        <h3>Церковные должности</h3>
        <p>Доступные должности для назначения:</p>
        <ul>
          <li>Мирянин</li>
          <li>Алтарник</li>
          <li>Чтец</li>
          <li>Иподиакон</li>
          <li>Диакон</li>
          <li>Протодиакон</li>
          <li>Священник</li>
          <li>Протоиерей</li>
          <li>Игумен</li>
          <li>Архимандрит</li>
          <li>Епископ</li>
          <li>Архиепископ</li>
          <li>Митрополит</li>
          <li>Патриарх</li>
        </ul>
        <p class="empire-muted">
          Здесь пока отображается перечень должностей;
          система персональных назначений будет отдельным модулем.
        </p>
      </div>
    `;
  }

  function history() {
    return `
      <h2>Летопись государства</h2>
      <div class="empire-section empire-history">
        ${
          state.history.length
            ? state.history.map(x =>
                `<p>${escapeHTML(x)}</p>`
              ).join("")
            : "<p>Записей пока нет.</p>"
        }
      </div>
    `;
  }

  function render() {
    const pages = {
      overview,
      government,
      economy,
      construction,
      jobs,
      countries,
      military,
      church,
      history
    };

    const content = document.getElementById("empire-content");
    content.innerHTML = (pages[currentPage] || overview)();

    const select = document.getElementById("government-select");
    if (select) select.value = state.government;
  }

  function spend(amount) {
    if (state.treasury < amount) {
      notify("В государственной казне недостаточно средств.");
      return false;
    }

    state.treasury -= amount;
    return true;
  }

  function nextDay() {
    state.day++;

    let income = 0;
    let expenses = 0;

    state.businesses.forEach(b => {
      income += b.income;
    });

    state.jobs.forEach(j => {
      expenses += j.count * 30;
    });

    state.treasury += income - expenses;

    state.church.funds += Math.floor(
      state.church.believers * 0.1
    );

    if (state.stability < 100) {
      state.stability += 0.2;
    }

    state.stability = Math.max(
      0,
      Math.min(100, state.stability)
    );

    state.countries.forEach(c => {
      if (!c.atWar || c.id === "brandov") return;

      const home = state.countries.find(x => x.id === "brandov");
      const power = home.army - c.army;

      if (power > 0) {
        c.army = Math.max(0, c.army - 100);
        state.reputation = Math.min(100, state.reputation + 1);
      } else {
        home.army = Math.max(0, home.army - 100);
        state.stability = Math.max(0, state.stability - 2);
      }

      if (c.army <= 0 || home.army <= 0) {
        c.atWar = false;
        log(`Военные действия с государством ${c.name} завершены.`);
      }
    });

    log(
      `Наступил новый день. Доход: ${money(income)}. Расходы: ${money(expenses)}.`
    );

    save();
    render();
    notify("Наступил новый игровой день.");
  }

  function handleAction(action, id) {
    const target = state.countries.find(c => c.id === id);

    switch (action) {
      case "next-day":
        nextDay();
        break;

      case "change-government": {
        const value = document.getElementById("government-select").value;

        if (value === state.government) {
          notify("Эта форма правления уже установлена.");
          return;
        }

        state.government = value;
        state.stability = Math.max(0, state.stability - 5);
        log(`Государственное устройство изменено: ${governmentName()}.`);
        notify("Государственное устройство изменено.");
        break;
      }

      case "change-ruler": {
        const name = document.getElementById("ruler-name").value.trim();
        if (!name) return notify("Укажи имя главы государства.");

        state.ruler = name;
        log(`Назначен новый глава государства: ${name}.`);
        break;
      }

      case "add-law": {
        const name = document.getElementById("law-name").value.trim();
        if (!name) return notify("Введи название закона.");
        if (state.laws.includes(name)) {
          return notify("Такой закон уже существует.");
        }

        state.laws.push(name);
        state.stability = Math.min(100, state.stability + 1);
        log(`Принят закон: ${name}.`);
        break;
      }

      case "open-business": {
        const type = document.getElementById("business-type").value;
        const name = document.getElementById("business-name").value.trim()
          || "Новое предприятие";

        const data = {
          shop: ["Магазин", 25000, 2500],
          factory: ["Фабрика", 100000, 9000],
          restaurant: ["Ресторан", 50000, 5000],
          bank: ["Банк", 250000, 20000],
          farm: ["Ферма", 35000, 3500]
        }[type];

        if (!spend(data[1])) return;

        state.businesses.push({
          id: "business_" + Date.now(),
          name,
          type: data[0],
          cost: data[1],
          income: data[2]
        });

        log(`Открыто предприятие: ${name}.`);
        break;
      }

      case "build": {
        const type = document.getElementById("building-type").value;

        const data = {
          house: ["Жилой дом", 80000],
          hospital: ["Больница", 200000],
          school: ["Школа", 120000],
          church: ["Храм", 150000],
          police: ["Полицейский участок", 180000],
          factory: ["Промышленное здание", 250000],
          government: ["Государственное учреждение", 300000]
        }[type];

        if (!spend(data[1])) return;

        state.buildings.push({
          id: "building_" + Date.now(),
          name: data[0],
          cost: data[1]
        });

        if (type === "house") state.population += 100;
        if (type === "hospital") state.stability += 2;
        if (type === "school") state.stability += 2;
        if (type === "church") state.church.believers += 100;

        log(`Построен объект: ${data[0]}.`);
        break;
      }

      case "create-jobs": {
        const type = document.getElementById("job-type").value;
        const count = Math.floor(
          Number(document.getElementById("job-count").value)
        );

        if (!Number.isFinite(count) || count < 1 || count > 10000) {
          return notify("Укажи количество от 1 до 10 000.");
        }

        const existing = state.jobs.find(j => j.type === type);

        if (existing) existing.count += count;
        else state.jobs.push({ type, count });

        log(`Созданы рабочие места: ${type} — ${count}.`);
        break;
      }

      case "diplomacy":
        if (!target) return;
        target.relation = Math.min(100, target.relation + 15);
        state.treasury -= 5000;
        log(`Дипломатическая миссия направлена в ${target.name}.`);
        break;

      case "alliance":
        if (!target) return;
        if (target.relation < 60) {
          return notify("Сначала необходимо улучшить отношения.");
        }

        target.ally = true;
        log(`Заключён союз с государством ${target.name}.`);
        break;

      case "recruit": {
        if (!spend(50000)) return;

        const home = state.countries.find(c => c.id === "brandov");
        home.army += 500;

        log("В армию набрано 500 военнослужащих.");
        break;
      }

      case "war":
        if (!target) return;
        if (target.ally) {
          return notify("Нельзя объявить войну союзному государству.");
        }

        if (state.countries.find(c => c.id === "brandov").army <= 0) {
          return notify("У государства нет армии.");
        }

        target.atWar = true;
        target.relation = 0;
        state.stability = Math.max(0, state.stability - 5);
        log(`Объявлена война государству ${target.name}.`);
        break;

      case "peace":
        if (!target) return;
        target.atWar = false;
        target.relation = Math.min(40, target.relation + 20);
        log(`Заключён мир с государством ${target.name}.`);
        break;

      case "parish":
        if (!spend(10000)) return;
        state.church.parishes++;
        state.church.authority = Math.min(
          100,
          state.church.authority + 1
        );
        log("Открыт новый церковный приход.");
        break;

      case "diocese":
        if (!spend(75000)) return;
        state.church.dioceses++;
        state.church.authority = Math.min(
          100,
          state.church.authority + 3
        );
        log("Учреждена новая епархия.");
        break;

      case "church-donation":
        if (!spend(25000)) return;
        state.church.funds += 25000;
        log("Государство выделило средства церковной казне.");
        break;
    }

    save();
    render();
  }

  root.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    handleAction(
      button.dataset.action,
      button.dataset.id
    );
  });

  function addLauncher() {
    if (document.getElementById("empire-launcher")) return;

    const button = document.createElement("button");
    button.id = "empire-launcher";
    button.textContent = "ГОСУДАРСТВО";
    button.style.cssText = `
      position:fixed;
      right:15px;
      top:110px;
      z-index:999900;
      background:#263e60;
      color:white;
      border:1px solid #7895bb;
      border-radius:8px;
      padding:12px 15px;
      font-weight:bold;
      cursor:pointer;
      box-shadow:0 3px 12px #0006;
    `;

    button.addEventListener("click", open);
    document.body.appendChild(button);
  }

  window.BrandovEmpire = {
    open,
    close,
    save,
    getState() {
      return clone(state);
    },
    addMoney(amount) {
      const value = Number(amount);
      if (!Number.isFinite(value)) return false;
      state.treasury += value;
      save();
      return true;
    },
    addPopulation(amount) {
      const value = Math.floor(Number(amount));
      if (!Number.isFinite(value)) return false;
      state.population = Math.max(0, state.population + value);
      save();
      return true;
    },
    nextDay,
    reset() {
      if (!confirm("Удалить только сохранение государственной системы?")) {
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

  console.log("Брендов Город: Empire System загружена.");
})();
