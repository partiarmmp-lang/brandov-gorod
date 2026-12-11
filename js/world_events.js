
(function () {
    'use strict';

    if (window.BrandovWorldEvents) return;

    const STORAGE_KEY = 'brandov_world_events_v1';

    const CONFIG = {
        eventInterval: 180000,
        maxActiveEvents: 3,
        eventDuration: 300000,
        updateInterval: 5000,
        maxHistory: 100
    };

    const CATALOG = [
        {
            id: 'city_festival',
            title: 'Городской праздник',
            description: 'Жители предлагают провести городской праздник.',
            category: 'Общество',
            choices: [
                { id: 'support', title: 'Поддержать праздник', description: 'Внести средства на организацию.', cost: 1500, approval: 5, reward: 800 },
                { id: 'decline', title: 'Отказаться от участия', description: 'Не выделять средства.', cost: 0, approval: -1, reward: 0 }
            ]
        },
        {
            id: 'road_repair',
            title: 'Ремонт городской дороги',
            description: 'На одном из участков города требуется ремонт.',
            category: 'Инфраструктура',
            choices: [
                { id: 'fund', title: 'Помочь ремонту', description: 'Выделить средства на восстановление дороги.', cost: 2500, approval: 4, reward: 1200 },
                { id: 'wait', title: 'Отложить ремонт', description: 'Пока не участвовать в финансировании.', cost: 0, approval: -2, reward: 0 }
            ]
        },
        {
            id: 'charity',
            title: 'Благотворительная инициатива',
            description: 'Общественная организация собирает помощь нуждающимся.',
            category: 'Благотворительность',
            choices: [
                { id: 'donate', title: 'Сделать пожертвование', description: 'Помочь благотворительной организации.', cost: 1000, approval: 3, reward: 500 },
                { id: 'refuse', title: 'Не участвовать', description: 'Отказаться от пожертвования.', cost: 0, approval: 0, reward: 0 }
            ]
        },
        {
            id: 'market_day',
            title: 'Ярмарка выходного дня',
            description: 'В городе организуют торговую ярмарку.',
            category: 'Торговля',
            choices: [
                { id: 'organize', title: 'Помочь организаторам', description: 'Поддержать проведение ярмарки.', cost: 1200, approval: 2, reward: 1000 },
                { id: 'observe', title: 'Только посетить', description: 'Не выделять средства.', cost: 0, approval: 0, reward: 0 }
            ]
        },
        {
            id: 'tree_planting',
            title: 'Озеленение города',
            description: 'Жители хотят посадить деревья и благоустроить улицы.',
            category: 'Экология',
            choices: [
                { id: 'plant', title: 'Поддержать озеленение', description: 'Внести вклад в благоустройство.', cost: 1800, approval: 4, reward: 700 },
                { id: 'skip', title: 'Не участвовать', description: 'Оставить инициативу без поддержки.', cost: 0, approval: 0, reward: 0 }
            ]
        },
        {
            id: 'seminary_open',
            title: 'День открытых дверей семинарии',
            description: 'Духовное учебное заведение приглашает горожан.',
            category: 'Образование',
            choices: [
                { id: 'attend', title: 'Посетить мероприятие', description: 'Познакомиться с образовательной программой.', cost: 0, approval: 1, reward: 300 },
                { id: 'skip', title: 'Не посещать', description: 'Пропустить мероприятие.', cost: 0, approval: 0, reward: 0 }
            ]
        },

        // Новые общественные события
        {
            id: 'hospital_emergency',
            title: 'Чрезвычайная ситуация в больнице',
            description: 'Больнице необходимы дополнительные медикаменты и оборудование.',
            category: 'Здравоохранение',
            choices: [
                { id: 'help', title: 'Помочь больнице', description: 'Выделить деньги на медицинские нужды.', cost: 3000, approval: 7, reward: 900 },
                { id: 'ignore', title: 'Не вмешиваться', description: 'Не выделять средства.', cost: 0, approval: -5, reward: 0 }
            ]
        },
        {
            id: 'police_recruitment',
            title: 'Набор в полицию',
            description: 'Городская полиция объявила дополнительный набор сотрудников.',
            category: 'Правопорядок',
            choices: [
                { id: 'fund', title: 'Поддержать набор', description: 'Помочь обеспечить подготовку сотрудников.', cost: 2200, approval: 5, reward: 700 },
                { id: 'decline', title: 'Отказаться от финансирования', description: 'Оставить набор без дополнительной поддержки.', cost: 0, approval: -2, reward: 0 }
            ]
        },
        {
            id: 'fire_emergency',
            title: 'Пожарная тревога',
            description: 'Пожарная служба просит помочь с обновлением оборудования.',
            category: 'Безопасность',
            choices: [
                { id: 'equip', title: 'Помочь пожарным', description: 'Выделить средства на оборудование.', cost: 2800, approval: 6, reward: 800 },
                { id: 'refuse', title: 'Отказаться', description: 'Не участвовать в финансировании.', cost: 0, approval: -4, reward: 0 }
            ]
        },
        {
            id: 'church_feast',
            title: 'Престольный праздник',
            description: 'Приход приглашает жителей на праздничное богослужение и общую трапезу.',
            category: 'Церковь',
            choices: [
                { id: 'donate', title: 'Помочь приходу', description: 'Пожертвовать средства на организацию праздника.', cost: 1200, approval: 4, reward: 500 },
                { id: 'visit', title: 'Просто посетить', description: 'Принять участие без пожертвования.', cost: 0, approval: 2, reward: 200 }
            ]
        },
        {
            id: 'school_repair',
            title: 'Ремонт городской школы',
            description: 'Школе требуется обновление классов и учебного оборудования.',
            category: 'Образование',
            choices: [
                { id: 'fund', title: 'Профинансировать ремонт', description: 'Помочь школе.', cost: 2500, approval: 5, reward: 700 },
                { id: 'postpone', title: 'Отложить решение', description: 'Вернуться к вопросу позднее.', cost: 0, approval: -2, reward: 0 }
            ]
        },
        {
            id: 'tax_debate',
            title: 'Общественное обсуждение налогов',
            description: 'Предприниматели предлагают пересмотреть городскую налоговую нагрузку.',
            category: 'Государство',
            choices: [
                { id: 'dialogue', title: 'Провести переговоры', description: 'Организовать встречу с предпринимателями.', cost: 800, approval: 5, reward: 300 },
                { id: 'reject', title: 'Отклонить предложение', description: 'Оставить действующие правила.', cost: 0, approval: -3, reward: 0 }
            ]
        },
        {
            id: 'public_transport',
            title: 'Развитие общественного транспорта',
            description: 'Жители просят улучшить транспортное сообщение между районами.',
            category: 'Инфраструктура',
            choices: [
                { id: 'support', title: 'Поддержать развитие', description: 'Внести вклад в транспортную инфраструктуру.', cost: 3500, approval: 6, reward: 1000 },
                { id: 'decline', title: 'Отложить проект', description: 'Не выделять средства сейчас.', cost: 0, approval: -2, reward: 0 }
            ]
        },
        {
            id: 'military_exercise',
            title: 'Учения городской обороны',
            description: 'Военные службы проводят плановую подготовку и просят поддержки.',
            category: 'Оборона',
            choices: [
                { id: 'support', title: 'Поддержать подготовку', description: 'Помочь с организационными расходами.', cost: 3000, approval: 3, reward: 600 },
                { id: 'decline', title: 'Не участвовать', description: 'Не выделять средства.', cost: 0, approval: -1, reward: 0 }
            ]
        }
    ];

    let state = {
        active: [],
        history: [],
        lastEventTime: 0,
        completed: [],
        statistics: {
            accepted: 0,
            declined: 0,
            moneySpent: 0,
            moneyEarned: 0
        }
    };

    let panel = null;
    let installed = false;
    let lastLoop = 0;

    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

            if (saved && typeof saved === 'object') {
                state = {
                    ...state,
                    ...saved,
                    active: Array.isArray(saved.active) ? saved.active : [],
                    history: Array.isArray(saved.history) ? saved.history : [],
                    completed: Array.isArray(saved.completed) ? saved.completed : [],
                    statistics: {
                        ...state.statistics,
                        ...(saved.statistics || {})
                    }
                };
            }
        } catch (error) {
            console.warn('World events save error:', error);
        }
    }

    function save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            return true;
        } catch (error) {
            console.warn('World events save error:', error);
            notify('Не удалось сохранить события.');
            return false;
        }
    }

    function notify(message) {
        if (typeof showToast === 'function') {
            showToast(message);
        }
    }

    function getWallet() {
        if (
            window.BrandovProfessions &&
            typeof window.BrandovProfessions.getState === 'function'
        ) {
            return Number(window.BrandovProfessions.getState().wallet) || 0;
        }

        return 0;
    }

    function changeMoney(amount) {
        if (!amount) return true;

        if (
            !window.BrandovProfessions ||
            typeof window.BrandovProfessions.addMoney !== 'function'
        ) {
            return false;
        }

        if (amount < 0 && getWallet() < Math.abs(amount)) {
            return false;
        }

        window.BrandovProfessions.addMoney(amount);
        return true;
    }

    function changeApproval(value) {
        if (
            window.BrandovGovernment &&
            typeof window.BrandovGovernment.changeApproval === 'function'
        ) {
            window.BrandovGovernment.changeApproval(value);
        }
    }

    function getEvent(id) {
        return CATALOG.find(item => item.id === id);
    }

    function createEvent(id) {
        const template = getEvent(id);

        if (!template) return null;

        if (state.active.length >= CONFIG.maxActiveEvents) {
            notify('Сейчас в городе уже достаточно активных событий.');
            return null;
        }

        if (state.active.some(event => event.id === id)) {
            return null;
        }

        const event = {
            instanceId: id + '_' + Date.now(),
            id,
            startedAt: Date.now(),
            expiresAt: Date.now() + CONFIG.eventDuration,
            resolved: false
        };

        state.active.push(event);
        state.lastEventTime = Date.now();

        save();
        render();

        notify('Новое городское событие: ' + template.title);

        return event;
    }

    function triggerRandomEvent() {
        const available = CATALOG.filter(template => {
            return !state.active.some(event => event.id === template.id);
        });

        if (!available.length) return null;

        const template = available[
            Math.floor(Math.random() * available.length)
        ];

        return createEvent(template.id);
    }

    function resolve(instanceId, choiceId) {
        const index = state.active.findIndex(
            event => event.instanceId === instanceId
        );

        if (index < 0) return false;

        const activeEvent = state.active[index];
        const template = getEvent(activeEvent.id);

        if (!template) return false;

        const choice = template.choices.find(
            item => item.id === choiceId
        );

        if (!choice) return false;

        if (Date.now() > activeEvent.expiresAt) {
            notify('Время события истекло.');
            expireEvents();
            return false;
        }

        if (!changeMoney(-choice.cost)) {
            notify('Недостаточно денег или кошелёк недоступен.');
            return false;
        }

        if (choice.reward > 0 && !changeMoney(choice.reward)) {
            changeMoney(choice.cost);
            notify('Не удалось начислить награду.');
            return false;
        }

        changeApproval(choice.approval);

        state.statistics.accepted++;
        state.statistics.moneySpent += choice.cost;
        state.statistics.moneyEarned += choice.reward;

        const historyItem = {
            id: activeEvent.id,
            title: template.title,
            category: template.category,
            choice: choice.title,
            date: new Date().toISOString(),
            cost: choice.cost,
            reward: choice.reward,
            approval: choice.approval
        };

        state.history.unshift(historyItem);
        state.completed.push(activeEvent.id);
        state.active.splice(index, 1);

        state.history = state.history.slice(0, CONFIG.maxHistory);

        save();
        render();

        notify('Решение принято: ' + choice.title);

        return true;
    }

    function expireEvents() {
        const now = Date.now();

        const expired = state.active.filter(
            event => now >= event.expiresAt
        );

        expired.forEach(event => {
            const template = getEvent(event.id);

            state.history.unshift({
                id: event.id,
                title: template ? template.title : event.id,
                category: template ? template.category : 'Город',
                choice: 'Время события истекло',
                date: new Date().toISOString(),
                cost: 0,
                reward: 0,
                approval: 0
            });

            state.statistics.declined++;
        });

        state.active = state.active.filter(
            event => now < event.expiresAt
        );

        if (expired.length) {
            state.history = state.history.slice(0, CONFIG.maxHistory);
            save();
            render();
        }
    }

    function createPanel() {
        if (panel) return;

        panel = document.createElement('div');
        panel.id = 'brandov-world-events';

        panel.style.cssText = `
            position:fixed;
            inset:5% 5%;
            z-index:10003;
            display:none;
            overflow:auto;
            box-sizing:border-box;
            padding:20px;
            color:#fff;
            background:rgba(13,19,29,.98);
            border:1px solid #536174;
            border-radius:14px;
            font:14px Arial,sans-serif;
            box-shadow:0 15px 50px #0009;
        `;

        document.body.appendChild(panel);
    }

    function renderEvent(event) {
        const template = getEvent(event.id);

        if (!template) return '';

        const remaining = Math.max(
            0,
            Math.ceil((event.expiresAt - Date.now()) / 1000)
        );

        return `
            <div style="padding:15px;margin:12px 0;background:#243145;border-radius:10px">
                <div style="font-size:11px;color:#d7b96b;margin-bottom:5px">
                    ${template.category}
                </div>
                <h3 style="margin:0 0 7px">${template.title}</h3>
                <div style="color:#b8c5d5;margin-bottom:10px">
                    ${template.description}
                </div>
                <div style="font-size:12px;color:#d7b96b;margin-bottom:10px">
                    Осталось: ${Math.floor(remaining / 60)} мин. ${remaining % 60} сек.
                </div>

                ${template.choices.map(choice => `
                    <button data-event="${event.instanceId}"
                        data-choice="${choice.id}"
                        style="display:block;width:100%;text-align:left;
                        margin:7px 0;padding:10px;border:0;border-radius:7px;
                        background:#d7b96b;color:#171717">
                        <b>${choice.title}</b><br>
                        <span style="font-size:12px">${choice.description}</span>
                        <br>
                        <span style="font-size:12px">
                            Расход: ${choice.cost.toLocaleString('ru-RU')} ₽ |
                            Награда: ${choice.reward.toLocaleString('ru-RU')} ₽
                        </span>
                    </button>
                `).join('')}
            </div>
        `;
    }

    function render() {
        if (!panel || panel.style.display === 'none') return;

        const stats = state.statistics;

        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
                <div>
                    <h2 style="margin:0">СОБЫТИЯ ГОРОДА</h2>
                    <div style="color:#b8c5d5;margin-top:5px">
                        Активные события: ${state.active.length}
                    </div>
                </div>
                <button id="world-events-close"
                    style="padding:9px 13px;border:0;border-radius:7px">
                    Закрыть
                </button>
            </div>

            <div style="margin:15px 0;padding:12px;background:#243145;border-radius:9px;line-height:1.8">
                <b>Баланс:</b> ${getWallet().toLocaleString('ru-RU')} ₽<br>
                <b>Принято решений:</b> ${stats.accepted}<br>
                <b>Истекло событий:</b> ${stats.declined}<br>
                <b>Потрачено:</b> ${stats.moneySpent.toLocaleString('ru-RU')} ₽<br>
                <b>Получено:</b> ${stats.moneyEarned.toLocaleString('ru-RU')} ₽
            </div>

            <h3>Активные события</h3>
            ${state.active.map(renderEvent).join('') ||
                '<div>Сейчас нет активных событий.</div>'}

            <h3>История города</h3>
            ${state.history.slice(0, 15).map(item => `
                <div style="padding:9px;border-bottom:1px solid #435064">
                    <b>${item.title}</b><br>
                    <span style="color:#b8c5d5">${item.category || 'Город'}</span><br>
                    ${item.choice}<br>
                    <span style="font-size:12px;color:#b8c5d5">
                        Расход: ${item.cost} ₽, награда: ${item.reward} ₽
                    </span>
                </div>
            `).join('') || '<div>История пока пуста.</div>'}

            <h3>Дополнительные события</h3>
            <div style="color:#b8c5d5;margin-bottom:8px">
                Можно вручную запустить одно из доступных событий для проверки.
            </div>
            <select id="world-events-select"
                style="width:100%;padding:11px;border-radius:7px;background:#202b3b;color:white">
                ${CATALOG.map(item => `
                    <option value="${item.id}">
                        ${item.category}: ${item.title}
                    </option>
                `).join('')}
            </select>
            <button id="world-events-test"
                style="margin-top:10px;padding:10px 14px;border:0;border-radius:7px">
                Создать выбранное событие
            </button>
        `;

        panel.querySelector('#world-events-close')
            .addEventListener('click', close);

        panel.querySelector('#world-events-test')
            .addEventListener('click', () => {
                const id = panel.querySelector('#world-events-select').value;
                createEvent(id);
            });

        panel.querySelectorAll('[data-event]').forEach(button => {
            button.addEventListener('click', () => {
                resolve(
                    button.dataset.event,
                    button.dataset.choice
                );
            });
        });
    }

    function open() {
        createPanel();
        panel.style.display = 'block';
        render();
    }

    function close() {
        if (panel) panel.style.display = 'none';
    }

    function update() {
        expireEvents();

        const now = Date.now();

        if (
            state.active.length < CONFIG.maxActiveEvents &&
            now - state.lastEventTime >= CONFIG.eventInterval
        ) {
            triggerRandomEvent();
        }
    }

    function loop(timestamp) {
        if (!installed) return;

        if (!lastLoop || timestamp - lastLoop >= CONFIG.updateInterval) {
            update();
            lastLoop = timestamp;
        }

        requestAnimationFrame(loop);
    }

    function install() {
        if (installed) return;

        installed = true;

        load();
        createPanel();

        requestAnimationFrame(loop);

        console.log('Brandov World Events installed');
    }

    window.BrandovWorldEvents = {
        install,
        open,
        close,
        update,
        trigger: createEvent,
        triggerRandom: triggerRandomEvent,
        resolve,

        getCatalog: () => CATALOG.map(item => ({
            ...item,
            choices: item.choices.map(choice => ({ ...choice }))
        })),

        getState: () => JSON.parse(JSON.stringify(state)),
        getConfig: () => ({ ...CONFIG }),

        reset: function () {
            localStorage.removeItem(STORAGE_KEY);

            state = {
                active: [],
                history: [],
                lastEventTime: 0,
                completed: [],
                statistics: {
                    accepted: 0,
                    declined: 0,
                    moneySpent: 0,
                    moneyEarned: 0
                }
            };

            save();
            render();
        }
    };

    install();
})();
