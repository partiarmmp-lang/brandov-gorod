
(function () {
  'use strict';

  const STORAGE_KEY = 'brandov_government_v1';

  const REGIMES = [
    'Монархия',
    'Президентская республика',
    'Парламентская республика',
    'Федерация',
    'Империя',
    'Демократическая республика'
  ];

  const LAWS = [
    { id: 'education', name: 'Закон о бесплатном образовании', description: 'Государство финансирует школы и университеты.', cost: 50000 },
    { id: 'medicine', name: 'Закон о доступной медицине', description: 'Расширение медицинской помощи.', cost: 70000 },
    { id: 'business', name: 'Закон о поддержке бизнеса', description: 'Снижение административных барьеров.', cost: 40000 },
    { id: 'security', name: 'Закон об общественной безопасности', description: 'Дополнительное финансирование полиции.', cost: 60000 },
    { id: 'roads', name: 'Закон о развитии дорог', description: 'Строительство и ремонт дорог.', cost: 90000 },
    { id: 'social', name: 'Закон о социальной поддержке', description: 'Помощь нуждающимся гражданам.', cost: 80000 },
    { id: 'industry', name: 'Закон о промышленном развитии', description: 'Поддержка заводов и производства.', cost: 120000 },
    { id: 'environment', name: 'Закон об охране окружающей среды', description: 'Защита природы и городских территорий.', cost: 65000 }
  ];

  const DEFAULT_STATE = {
    countryName: 'Брендовская держава',
    regime: 'Президентская республика',
    leader: 'Глава государства',
    governmentName: 'Правительство',
    treasury: 1000000,
    tax: {
      income: 10,
      business: 12,
      property: 5,
      sales: 8
    },
    publicSpending: 30,
    approval: 65,
    laws: [],
    history: [],
    electionNumber: 1
  };

  let state = load();
  let panel = null;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!data) return clone(DEFAULT_STATE);

      return {
        ...clone(DEFAULT_STATE),
        ...data,
        tax: { ...DEFAULT_STATE.tax, ...(data.tax || {}) },
        laws: Array.isArray(data.laws) ? data.laws : [],
        history: Array.isArray(data.history) ? data.history : []
      };
    } catch (error) {
      console.error('Government load error:', error);
      return clone(DEFAULT_STATE);
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error('Government save error:', error);
      return false;
    }
  }

  function money(value) {
    return Math.round(value).toLocaleString('ru-RU') + ' ₽';
  }

  function notify(message) {
    let node = document.getElementById('government-toast');

    if (!node) {
      node = document.createElement('div');
      node.id = 'government-toast';
      document.body.appendChild(node);
    }

    node.textContent = message;
    node.style.cssText =
      'position:fixed;bottom:25px;left:50%;transform:translateX(-50%);' +
      'z-index:100020;background:#172033;color:white;padding:13px 18px;' +
      'border-radius:10px;font:14px Arial;box-shadow:0 4px 20px #0008';

    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => node.remove(), 2500);
  }

  function record(message) {
    state.history.unshift({
      message,
      date: new Date().toISOString()
    });

    state.history = state.history.slice(0, 100);
    save();
  }

  function setCountryName(name) {
    name = String(name || '').trim();

    if (!name || name.length > 60) {
      notify('Название должно содержать от 1 до 60 символов');
      return false;
    }

    state.countryName = name;
    record('Название государства изменено: ' + name);
    render();
    return true;
  }

  function setRegime(regime) {
    if (!REGIMES.includes(regime)) return false;
    if (state.regime === regime) return false;

    const previous = state.regime;
    state.regime = regime;
    state.approval = Math.max(0, state.approval - 5);

    record('Форма правления изменена: ' + previous + ' → ' + regime);
    notify('Новая форма правления: ' + regime);
    render();

    return true;
  }

  function appointLeader(name) {
    name = String(name || '').trim();

    if (!name || name.length > 60) {
      notify('Введите корректное имя главы государства');
      return false;
    }

    state.leader = name;
    record('Назначен новый глава государства: ' + name);
    render();

    return true;
  }

  function setGovernmentName(name) {
    name = String(name || '').trim();

    if (!name || name.length > 60) return false;

    state.governmentName = name;
    record('Изменено название правительства: ' + name);
    render();

    return true;
  }

  function setTax(type, value) {
    if (!(type in state.tax)) return false;

    value = Number(value);

    if (!Number.isFinite(value) || value < 0 || value > 60) {
      notify('Налог должен быть от 0 до 60 процентов');
      return false;
    }

    state.tax[type] = Math.round(value * 10) / 10;
    record('Изменена налоговая ставка ' + type + ': ' + state.tax[type] + '%');
    render();

    return true;
  }

  function setPublicSpending(value) {
    value = Number(value);

    if (!Number.isFinite(value) || value < 0 || value > 100) {
      notify('Расходы должны быть от 0 до 100 процентов');
      return false;
    }

    state.publicSpending = Math.round(value);
    record('Уровень государственных расходов изменён: ' + value + '%');
    render();

    return true;
  }

  function deposit(amount) {
    amount = Number(amount);

    if (!Number.isFinite(amount) || amount <= 0) return false;

    state.treasury += Math.floor(amount);
    record('В государственную казну внесено ' + money(amount));
    render();

    return true;
  }

  function spend(amount, reason) {
    amount = Math.floor(Number(amount));

    if (!Number.isFinite(amount) || amount <= 0) return false;

    if (state.treasury < amount) {
      notify('В государственной казне недостаточно средств');
      return false;
    }

    state.treasury -= amount;
    record('Государственные расходы: ' + money(amount) + '. ' + (reason || ''));
    render();

    return true;
  }

  function passLaw(lawId) {
    const law = LAWS.find(item => item.id === lawId);
    if (!law) return false;

    if (state.laws.includes(lawId)) {
      notify('Этот закон уже принят');
      return false;
    }

    if (!spend(law.cost, 'Принят закон: ' + law.name)) return false;

    state.laws.push(lawId);
    state.approval = Math.min(100, state.approval + 3);

    record('Принят закон: ' + law.name);
    notify('Закон принят');
    render();

    return true;
  }

  function repealLaw(lawId) {
    const index = state.laws.indexOf(lawId);
    if (index < 0) return false;

    const law = LAWS.find(item => item.id === lawId);
    state.laws.splice(index, 1);
    state.approval = Math.max(0, state.approval - 3);

    record('Отменён закон: ' + (law ? law.name : lawId));
    render();

    return true;
  }

  function holdElection(candidateName) {
    candidateName = String(candidateName || '').trim();

    if (!candidateName || candidateName.length > 60) {
      notify('Укажите имя кандидата');
      return false;
    }

    const oldLeader = state.leader;
    state.leader = candidateName;
    state.electionNumber++;
    state.approval = Math.min(100, Math.max(35, state.approval + 5));

    record(
      'Проведены выборы №' + state.electionNumber +
      '. Новый глава: ' + candidateName +
      '. Предыдущий глава: ' + oldLeader
    );

    notify('Выборы завершены');
    render();

    return true;
  }

  function changeApproval(amount) {
    amount = Number(amount);

    if (!Number.isFinite(amount)) return false;

    state.approval = Math.max(0, Math.min(100, state.approval + amount));
    record('Изменён рейтинг одобрения на ' + amount);
    render();

    return state.approval;
  }

  function getState() {
    return clone(state);
  }

  function addStyles() {
    if (document.getElementById('government-style')) return;

    const style = document.createElement('style');
    style.id = 'government-style';
    style.textContent = `
      #government-panel{
        display:none;position:fixed;inset:4%;z-index:100003;overflow:auto;
        padding:20px;background:#172338;color:#fff;border:1px solid #687995;
        border-radius:16px;box-shadow:0 10px 50px #000b;font-family:Arial,sans-serif
      }
      #government-panel *{box-sizing:border-box}
      .gov-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
      .gov-card{background:#293951;border:1px solid #50627d;border-radius:12px;padding:14px}
      .gov-card h3{margin:0 0 10px}
      .gov-card p{font-size:13px;color:#cbd5e1}
      .gov-heading{color:#e5ca80;margin-top:24px}
      .gov-btn{padding:9px 12px;border:0;border-radius:7px;background:#d7b765;color:#172033;font-weight:bold;margin:4px;cursor:pointer}
      .gov-input{max-width:100%;padding:8px;border-radius:6px;border:1px solid #8290a7;margin:4px}
      #government-launcher{position:fixed;right:18px;bottom:205px;z-index:99990;background:#26364d;color:#f4d47b;border:1px solid #d7b765;padding:12px 15px;border-radius:10px;font-weight:bold}
      @media(max-width:600px){#government-panel{inset:2%;padding:12px}.gov-grid{grid-template-columns:1fr}}
    `;
    document.head.appendChild(style);
  }

  function createInterface() {
    if (document.getElementById('government-panel')) return;

    addStyles();

    panel = document.createElement('section');
    panel.id = 'government-panel';

    const launcher = document.createElement('button');
    launcher.id = 'government-launcher';
    launcher.textContent = '🏛 ГОСУДАРСТВО';
    launcher.addEventListener('click', open);

    document.body.append(panel, launcher);
  }

  function makeButton(label, action) {
    const button = document.createElement('button');
    button.className = 'gov-btn';
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', action);
    return button;
  }

  function makeInput(value, placeholder) {
    const input = document.createElement('input');
    input.className = 'gov-input';
    input.value = value;
    input.placeholder = placeholder || '';
    return input;
  }

  function addSection(title, content) {
    const heading = document.createElement('h3');
    heading.className = 'gov-heading';
    heading.textContent = title;
    panel.appendChild(heading);
    panel.appendChild(content);
  }

  function render() {
    if (!panel) return;

    panel.replaceChildren();

    const header = document.createElement('div');
    header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px';

    const title = document.createElement('h2');
    title.textContent = '🏛 УПРАВЛЕНИЕ ГОСУДАРСТВОМ';

    header.append(title, makeButton('Закрыть', close));
    panel.appendChild(header);

    const overview = document.createElement('div');
    overview.className = 'gov-card';

    const info = document.createElement('p');
    info.textContent = 'Государство: ' + state.countryName;

    const regime = document.createElement('p');
    regime.textContent = 'Форма правления: ' + state.regime;

    const leader = document.createElement('p');
    leader.textContent = 'Глава государства: ' + state.leader;

    const treasury = document.createElement('p');
    treasury.textContent = 'Государственная казна: ' + money(state.treasury);

    const approval = document.createElement('p');
    approval.textContent = 'Одобрение населения: ' + state.approval + '%';

    overview.append(info, regime, leader, treasury, approval);
    panel.appendChild(overview);

    const countryBox = document.createElement('div');
    countryBox.className = 'gov-card';

    const countryInput = makeInput(state.countryName, 'Название государства');
    countryBox.append(countryInput, makeButton('Изменить название', () => {
      setCountryName(countryInput.value);
    }));

    const leaderInput = makeInput(state.leader, 'Имя главы государства');
    countryBox.append(leaderInput, makeButton('Назначить главу', () => {
      appointLeader(leaderInput.value);
    }));

    const governmentInput = makeInput(state.governmentName, 'Название правительства');
    countryBox.append(governmentInput, makeButton('Изменить правительство', () => {
      setGovernmentName(governmentInput.value);
    }));

    addSection('ГОСУДАРСТВЕННЫЕ РУКОВОДИТЕЛИ', countryBox);

    const regimeBox = document.createElement('div');
    regimeBox.className = 'gov-card';

    const regimeSelect = document.createElement('select');
    regimeSelect.className = 'gov-input';

    REGIMES.forEach(item => {
      const option = document.createElement('option');
      option.value = item;
      option.textContent = item;
      option.selected = item === state.regime;
      regimeSelect.appendChild(option);
    });

    regimeBox.append(
      regimeSelect,
      makeButton('Установить форму правления', () => setRegime(regimeSelect.value))
    );

    const candidate = makeInput('', 'Имя кандидата');
    regimeBox.append(
      candidate,
      makeButton('Провести выборы', () => holdElection(candidate.value))
    );

    addSection('ФОРМА ПРАВЛЕНИЯ И ВЫБОРЫ', regimeBox);

    const taxBox = document.createElement('div');
    taxBox.className = 'gov-grid';

    const taxNames = {
      income: 'Налог на доходы',
      business: 'Налог на бизнес',
      property: 'Налог на недвижимость',
      sales: 'Налог с продаж'
    };

    Object.keys(taxNames).forEach(key => {
      const card = document.createElement('div');
      card.className = 'gov-card';

      const label = document.createElement('p');
      label.textContent = taxNames[key] + ': ' + state.tax[key] + '%';

      const input = makeInput(state.tax[key], 'Процент');
      input.type = 'number';
      input.min = '0';
      input.max = '60';

      card.append(
        label,
        input,
        makeButton('Сохранить ставку', () => setTax(key, input.value))
      );

      taxBox.appendChild(card);
    });

    addSection('НАЛОГОВАЯ ПОЛИТИКА', taxBox);

    const spendingBox = document.createElement('div');
    spendingBox.className = 'gov-card';

    const spendingInput = makeInput(state.publicSpending, '0–100');
    spendingInput.type = 'number';
    spendingInput.min = '0';
    spendingInput.max = '100';

    spendingBox.append(
      document.createTextNode('Доля государственных расходов, %: '),
      spendingInput,
      makeButton('Сохранить расходы', () => setPublicSpending(spendingInput.value))
    );

    addSection('ГОСУДАРСТВЕННЫЕ РАСХОДЫ', spendingBox);

    const treasuryBox = document.createElement('div');
    treasuryBox.className = 'gov-card';

    const amountInput = makeInput('10000', 'Сумма');
    amountInput.type = 'number';
    amountInput.min = '1';

    treasuryBox.append(
      amountInput,
      makeButton('Внести в казну', () => {
        deposit(amountInput.value);
      }),
      makeButton('Потратить из казны', () => {
        const amount = Number(amountInput.value);
        const reason = prompt('На что потратить государственные средства?') || 'Государственные расходы';
        spend(amount, reason);
      })
    );

    addSection('ГОСУДАРСТВЕННЫЙ БЮДЖЕТ', treasuryBox);

    const lawsGrid = document.createElement('div');
    lawsGrid.className = 'gov-grid';

    LAWS.forEach(law => {
      const card = document.createElement('div');
      card.className = 'gov-card';

      const name = document.createElement('h3');
      name.textContent = law.name;

      const description = document.createElement('p');
      description.textContent = law.description;

      const cost = document.createElement('p');
      cost.textContent = 'Бюджетные расходы: ' + money(law.cost);

      card.append(name, description, cost);

      if (state.laws.includes(law.id)) {
        card.appendChild(makeButton('Отменить закон', () => repealLaw(law.id)));
      } else {
        card.appendChild(makeButton('Принять закон', () => passLaw(law.id)));
      }

      lawsGrid.appendChild(card);
    });

    addSection('ЗАКОНОДАТЕЛЬСТВО', lawsGrid);

    const historyBox = document.createElement('div');
    historyBox.className = 'gov-card';

    if (!state.history.length) {
      historyBox.textContent = 'История государственных решений пока пуста.';
    } else {
      state.history.slice(0, 20).forEach(entry => {
        const line = document.createElement('p');
        line.textContent = new Date(entry.date).toLocaleString('ru-RU') + ' — ' + entry.message;
        historyBox.appendChild(line);
      });
    }

    addSection('ИСТОРИЯ ГОСУДАРСТВА', historyBox);
  }

  function open() {
    createInterface();
    render();
    panel.style.display = 'block';
  }

  function close() {
    if (panel) panel.style.display = 'none';
  }

  window.BrandovGovernment = {
    open,
    close,
    save,
    getState,
    setCountryName,
    setRegime,
    appointLeader,
    setGovernmentName,
    setTax,
    setPublicSpending,
    deposit,
    spend,
    passLaw,
    repealLaw,
    holdElection,
    changeApproval,
    getRegimes: () => clone(REGIMES),
    getLaws: () => clone(LAWS)
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createInterface);
  } else {
    createInterface();
  }

  console.log('Brandov Government загружен');
})();
