
(() => {
  "use strict";

  if (window.BrandovProfessions) return;

  const SAVE_KEY = "brandov_professions_v1";

  const JOBS = {
    builder: {
      name: "Строитель",
      description: "Строительство и ремонт городских объектов.",
      salary: 1800,
      energy: 25,
      xp: 25,
      levels: ["Подсобный рабочий", "Рабочий", "Бригадир", "Мастер", "Прораб"]
    },
    doctor: {
      name: "Врач",
      description: "Лечение жителей и работа в больнице.",
      salary: 2600,
      energy: 20,
      xp: 25,
      levels: ["Интерн", "Врач", "Врач первой категории", "Заведующий отделением", "Главный врач"]
    },
    teacher: {
      name: "Учитель",
      description: "Обучение детей и развитие образования.",
      salary: 1900,
      energy: 18,
      xp: 22,
      levels: ["Стажёр", "Учитель", "Старший учитель", "Завуч", "Директор школы"]
    },
    police: {
      name: "Полицейский",
      description: "Охрана порядка и расследование происшествий.",
      salary: 2200,
      energy: 24,
      xp: 25,
      levels: ["Стажёр", "Полицейский", "Сержант", "Лейтенант", "Капитан"]
    },
    soldier: {
      name: "Военнослужащий",
      description: "Военная служба и защита государства.",
      salary: 2100,
      energy: 28,
      xp: 28,
      levels: ["Рядовой", "Ефрейтор", "Сержант", "Лейтенант", "Капитан"]
    },
    merchant: {
      name: "Торговец",
      description: "Продажа товаров и обслуживание покупателей.",
      salary: 1700,
      energy: 18,
      xp: 20,
      levels: ["Продавец", "Старший продавец", "Управляющий", "Директор магазина", "Владелец сети"]
    },
    farmer: {
      name: "Фермер",
      description: "Выращивание продуктов и развитие хозяйства.",
      salary: 1600,
      energy: 22,
      xp: 23,
      levels: ["Рабочий", "Фермер", "Старший фермер", "Управляющий хозяйством", "Агропредприниматель"]
    },
    priest: {
      name: "Священнослужитель",
      description: "Церковная жизнь и приходская деятельность.",
      salary: 1200,
      energy: 15,
      xp: 20,
      levels: ["Алтарник", "Чтец", "Диакон", "Священник", "Настоятель"]
    },
    official: {
      name: "Государственный служащий",
      description: "Работа в государственных учреждениях.",
      salary: 2400,
      energy: 18,
      xp: 24,
      levels: ["Специалист", "Ведущий специалист", "Начальник отдела", "Заместитель руководителя", "Руководитель учреждения"]
    },
    judge: {
      name: "Судья",
      description: "Рассмотрение дел и обеспечение правосудия.",
      salary: 3200,
      energy: 20,
      xp: 27,
      levels: ["Помощник судьи", "Судья", "Старший судья", "Председатель суда", "Глава судебной коллегии"]
    },
    diplomat: {
      name: "Дипломат",
      description: "Переговоры и международные отношения.",
      salary: 3000,
      energy: 20,
      xp: 28,
      levels: ["Атташе", "Третий секретарь", "Второй секретарь", "Первый секретарь", "Посол"]
    },
    entrepreneur: {
      name: "Предприниматель",
      description: "Управление собственным делом.",
      salary: 0,
      energy: 15,
      xp: 30,
      levels: ["Начинающий предприниматель", "Предприниматель", "Управляющий", "Бизнесмен", "Владелец компании"]
    }
  };

  const initialState = {
    version: 1,
    wallet: 10000,
    energy: 100,
    maxEnergy: 100,
    experience: 0,
    level: 1,
    profession: null,
    rank: "Безработный",
    daysWorked: 0,
    totalEarned: 0,
    day: 1,
    businesses: [],
    history: ["Вы прибыли в город Брендов."]
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return clone(initialState);

      return {
        ...clone(initialState),
        ...JSON.parse(raw)
      };
    } catch (error) {
      console.error("Ошибка загрузки профессий:", error);
      return clone(initialState);
    }
  }

  const state = load();

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("Ошибка сохранения профессий:", error);
      toast("Не удалось сохранить данные профессии.");
      return false;
    }
  }

  function toast(message) {
    let box = document.getElementById("profession-toast");

    if (!box) {
      box = document.createElement("div");
      box.id = "profession-toast";
      document.body.appendChild(box);
    }

    box.textContent = message;
    box.style.cssText = `
      position:fixed;
      z-index:1000000;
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
    state.history.unshift(`День ${state.day}: ${message}`);
    state.history = state.history.slice(0, 60);
    save();
  }

  function requiredXP() {
    return 100 + (state.level - 1) * 75;
  }

  function addXP(amount) {
    state.experience += amount;

    while (state.experience >= requiredXP()) {
      state.experience -= requiredXP();
      state.level++;

      if (state.profession && JOBS[state.profession]) {
        const job = JOBS[state.profession];
        const index = Math.min(
          state.level - 1,
          job.levels.length - 1
        );

        state.rank = job.levels[index];
      }

      record(`Получен новый уровень: ${state.level}.`);
      toast(`Повышение! Новый уровень: ${state.level}`);
    }
  }

  const style = document.createElement("style");

  style.textContent = `
    #profession-root {
      display:none;
      position:fixed;
      inset:0;
      z-index:999995;
      overflow:auto;
      background:rgba(5,9,17,.96);
      color:#f1f5fa;
      font-family:Arial,sans-serif;
    }

    #profession-root * { box-sizing:border-box; }

    .profession-window {
      width:min(950px,96%);
      margin:20px auto;
      background:#111c2d;
      border:1px solid #354a66;
      border-radius:13px;
      overflow:hidden;
    }

    .profession-header {
      padding:17px;
      background:#1b2d47;
      display:flex;
      justify-content:space-between;
      align-items:center;
      gap:10px;
    }

    .profession-header h2 {
      margin:0;
      font-size:19px;
    }

    .profession-close {
      background:#933c3c;
      color:white;
      border:0;
      border-radius:7px;
      padding:9px 13px;
      cursor:pointer;
    }

    .profession-body { padding:18px; }

    .profession-stats {
      display:grid;
      grid-template-columns:repeat(auto-fit,minmax(130px,1fr));
      gap:10px;
      margin-bottom:16px;
    }

    .profession-stat {
      padding:13px;
      background:#1d2c43;
      border:1px solid #3a506e;
      border-radius:8px;
    }

    .profession-stat small {
      display:block;
      color:#aabbd1;
      margin-bottom:7px;
    }

    .profession-stat strong { font-size:19px; }

    .profession-panel {
      background:#1a293e;
      border:1px solid #354a66;
      border-radius:9px;
      padding:15px;
      margin-bottom:13px;
    }

    .profession-panel h3 {
      margin:0 0 12px;
      font-size:17px;
    }

    .profession-panel p {
      line-height:1.5;
      color:#d0d9e6;
    }

    .profession-button {
      border:0;
      border-radius:7px;
      padding:10px 13px;
      margin:4px;
      background:#315b8e;
      color:white;
      cursor:pointer;
    }

    .profession-button:hover { background:#4676ad; }

    .profession-button.green { background:#28744c; }
    .profession-button.red { background:#8d3434; }

    .profession-select {
      display:block;
      width:100%;
      max-width:450px;
      padding:11px;
      margin:8px 0;
      border:1px solid #526782;
      border-radius:7px;
      background:#0d1728;
      color:white;
    }

    .profession-progress {
      height:12px;
      background:#0c1421;
      border-radius:10px;
      overflow:hidden;
      margin:9px 0;
    }

    .profession-progress div {
      height:100%;
      background:#55a5e8;
      width:0%;
    }

    .profession-list {
      display:grid;
      grid-template-columns:repeat(auto-fit,minmax(210px,1fr));
      gap:10px;
    }

    .profession-job {
      background:#1c2b41;
      border:1px solid #3a506e;
      border-radius:8px;
      padding:13px;
    }

    .profession-job h4 { margin:0 0 8px; }

    .profession-job p {
      color:#afbdd0;
      font-size:13px;
      min-height:38px;
    }

    .profession-history {
      max-height:220px;
      overflow:auto;
    }

    @media(max-width:600px) {
      .profession-window {
        width:98%;
        margin:5px auto;
      }
      .profession-body { padding:11px; }
    }
  `;

  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "profession-root";

  root.innerHTML = `
    <div class="profession-window">
      <div class="profession-header">
        <h2>ПРОФЕССИИ И КАРЬЕРА</h2>
        <button class="profession-close" id="profession-close">
          Закрыть
        </button>
      </div>
      <div class="profession-body" id="profession-content"></div>
    </div>
  `;

  document.body.appendChild(root);

  function open() {
    root.style.display = "block";
    render();
  }

  function close() {
    root.style.display = "none";
    save();
  }

  document.getElementById("profession-close")
    .addEventListener("click", close);

  function stats() {
    const xpPercent = Math.min(
      100,
      state.experience / requiredXP() * 100
    );

    return `
      <div class="profession-stats">
        <div class="profession-stat">
          <small>Личные деньги</small>
          <strong>${money(state.wallet)}</strong>
        </div>
        <div class="profession-stat">
          <small>Энергия</small>
          <strong>${state.energy}/${state.maxEnergy}</strong>
        </div>
        <div class="profession-stat">
          <small>Уровень</small>
          <strong>${state.level}</strong>
        </div>
        <div class="profession-stat">
          <small>Рабочих смен</small>
          <strong>${state.daysWorked}</strong>
        </div>
      </div>
      <div class="profession-panel">
        <h3>Опыт персонажа</h3>
        <p>${state.experience} / ${requiredXP()} XP</p>
        <div class="profession-progress">
          <div style="width:${xpPercent}%"></div>
        </div>
        <p class="profession-muted">
          Текущий день: ${state.day}
        </p>
      </div>
    `;
  }

  function dashboard() {
    const job = state.profession ? JOBS[state.profession] : null;

    return `
      <h2>Личный кабинет персонажа</h2>
      ${stats()}
      <div class="profession-panel">
        <h3>Текущая работа</h3>
        ${
          job
            ? `
              <p>Профессия: <b>${job.name}</b></p>
              <p>Должность: <b>${escapeHTML(state.rank)}</b></p>
              <p>Базовая зарплата за смену: <b>${money(job.salary)}</b></p>
              <p>${job.description}</p>
              <button class="profession-button green"
                data-action="work">
                Выйти на рабочую смену
              </button>
              <button class="profession-button red"
                data-action="quit">
                Уволиться
              </button>
            `
            : `
              <p>У персонажа пока нет работы.</p>
              <p>Выбери профессию в разделе трудоустройства.</p>
            `
        }
      </div>
      <div class="profession-panel">
        <h3>Восстановление энергии</h3>
        <p>Отдых позволяет восстановить силы перед следующей сменой.</p>
        <button class="profession-button"
          data-action="rest">
          Отдохнуть — восстановить 40 энергии
        </button>
      </div>
      <div class="profession-panel">
        <h3>Статистика карьеры</h3>
        <p>Всего заработано: <b>${money(state.totalEarned)}</b></p>
        <p>Рабочих смен: <b>${state.daysWorked}</b></p>
        <p>Текущий уровень: <b>${state.level}</b></p>
      </div>
    `;
  }

  function employment() {
    return `
      <h2>Центр трудоустройства</h2>
      ${stats()}
      <div class="profession-panel">
        <h3>Выбери профессию</h3>
        <p>У каждой работы свои требования к энергии,
        зарплата и карьерная лестница.</p>
        <div class="profession-list">
          ${Object.entries(JOBS).map(([id, job]) => `
            <div class="profession-job">
              <h4>${job.name}</h4>
              <p>${job.description}</p>
              <p>Зарплата: <b>${money(job.salary)}</b></p>
              <p>Энергия за смену: ${job.energy}</p>
              <button class="profession-button"
                data-action="apply"
                data-id="${id}">
                ${
                  state.profession === id
                    ? "Текущая работа"
                    : "Устроиться"
                }
              </button>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function businesses() {
    return `
      <h2>Собственное дело</h2>
      ${stats()}
      <div class="profession-panel">
        <h3>Открытие бизнеса</h3>
        <p>Ты можешь стать владельцем собственного предприятия.</p>
        <button class="profession-button"
          data-action="business"
          data-id="small">
          Небольшой магазин — 30 000 ₽
        </button>
        <button class="profession-button"
          data-action="business"
          data-id="medium">
          Кафе — 75 000 ₽
        </button>
        <button class="profession-button"
          data-action="business"
          data-id="large">
          Компания — 200 000 ₽
        </button>
      </div>
      <div class="profession-panel">
        <h3>Мои предприятия</h3>
        ${
          state.businesses.length
            ? state.businesses.map(b => `
              <div class="profession-job">
                <h4>${escapeHTML(b.name)}</h4>
                <p>Тип: ${escapeHTML(b.type)}</p>
                <p>Прибыль за день: ${money(b.income)}</p>
              </div>
            `).join("")
            : "<p>У тебя пока нет собственного бизнеса.</p>"
        }
      </div>
    `;
  }

  function history() {
    return `
      <h2>История карьеры</h2>
      ${stats()}
      <div class="profession-panel profession-history">
        ${
          state.history.map(item =>
            `<p>${escapeHTML(item)}</p>`
          ).join("")
        }
      </div>
    `;
  }

  let page = "dashboard";

  function render() {
    const pages = {
      dashboard,
      employment,
      businesses,
      history
    };

    const content = document.getElementById("profession-content");

    content.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:15px">
        <button class="profession-button" data-page="dashboard">Карьера</button>
        <button class="profession-button" data-page="employment">Работа</button>
        <button class="profession-button" data-page="businesses">Бизнес</button>
        <button class="profession-button" data-page="history">История</button>
      </div>
      ${(pages[page] || dashboard)()}
    `;
  }

  function apply(id) {
    const job = JOBS[id];
    if (!job) return;

    if (state.profession === id) {
      return toast("Ты уже работаешь по этой профессии.");
    }

    state.profession = id;
    state.rank = job.levels[
      Math.min(state.level - 1, job.levels.length - 1)
    ];

    record(`Персонаж устроился на работу: ${job.name}.`);
    toast(`Ты устроился на работу: ${job.name}.`);
  }

  function work() {
    if (!state.profession || !JOBS[state.profession]) {
      return toast("Сначала устройся на работу.");
    }

    const job = JOBS[state.profession];

    if (state.energy < job.energy) {
      return toast("Недостаточно энергии. Необходимо отдохнуть.");
    }

    const salaryMultiplier = 1 + (state.level - 1) * 0.05;
    const salary = Math.floor(job.salary * salaryMultiplier);

    state.energy -= job.energy;
    state.wallet += salary;
    state.totalEarned += salary;
    state.daysWorked++;

    addXP(job.xp);

    record(
      `Отработана смена: ${job.name}. Получено ${money(salary)}.`
    );

    toast(`Смена завершена. Зарплата: ${money(salary)}.`);
  }

  function rest() {
    if (state.energy >= state.maxEnergy) {
      return toast("Ты уже полностью восстановил силы.");
    }

    state.energy = Math.min(
      state.maxEnergy,
      state.energy + 40
    );

    state.day++;
    record("Персонаж отдохнул и восстановил силы.");
    toast("Энергия восстановлена.");
  }

  function quit() {
    if (!state.profession) return;

    const name = JOBS[state.profession].name;

    state.profession = null;
    state.rank = "Безработный";

    record(`Персонаж уволился с работы: ${name}.`);
    toast("Ты уволился с работы.");
  }

  function buyBusiness(type) {
    const offers = {
      small: {
        name: "Магазин",
        cost: 30000,
        income: 1800
      },
      medium: {
        name: "Кафе",
        cost: 75000,
        income: 4200
      },
      large: {
        name: "Компания",
        cost: 200000,
        income: 12000
      }
    };

    const offer = offers[type];
    if (!offer) return;

    if (state.wallet < offer.cost) {
      return toast("Недостаточно личных средств.");
    }

    state.wallet -= offer.cost;

    state.businesses.push({
      id: "personal_" + Date.now(),
      name: offer.name + " №" + (state.businesses.length + 1),
      type: offer.name,
      cost: offer.cost,
      income: offer.income
    });

    record(`Приобретено предприятие: ${offer.name}.`);
    toast("Предприятие приобретено.");
  }

  function nextDay() {
    state.day++;

    let income = 0;

    state.businesses.forEach(b => {
      income += b.income;
    });

    state.wallet += income;

    if (income > 0) {
      record(`Доход личных предприятий: ${money(income)}.`);
    }

    state.energy = Math.min(
      state.maxEnergy,
      state.energy + 10
    );

    save();
    render();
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
      case "apply":
        apply(button.dataset.id);
        break;
      case "work":
        work();
        break;
      case "rest":
        rest();
        break;
      case "quit":
        quit();
        break;
      case "business":
        buyBusiness(button.dataset.id);
        break;
    }

    save();
    render();
  });

  function addLauncher() {
    if (document.getElementById("profession-launcher")) return;

    const button = document.createElement("button");
    button.id = "profession-launcher";
    button.textContent = "ПРОФЕССИЯ";
    button.style.cssText = `
      position:fixed;
      right:15px;
      top:160px;
      z-index:999900;
      background:#28634d;
      color:white;
      border:1px solid #79b99d;
      border-radius:8px;
      padding:12px 15px;
      font-weight:bold;
      cursor:pointer;
      box-shadow:0 3px 12px #0006;
    `;

    button.addEventListener("click", open);
    document.body.appendChild(button);
  }

  window.BrandovProfessions = {
    open,
    close,
    save,
    nextDay,
    getState() {
      return clone(state);
    },
    addMoney(amount) {
      const value = Number(amount);
      if (!Number.isFinite(value)) return false;

      state.wallet += value;
      save();
      return true;
    },
    reset() {
      if (!confirm("Удалить только сохранение профессий?")) {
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

  console.log("Брендов Город: система профессий загружена.");
})();
