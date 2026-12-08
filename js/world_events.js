
(function () {
    'use strict';

    if (window.BrandovWorldEvents) return;

    const STORAGE_KEY = 'brandov_world_events_v1';

    const CONFIG = {
        eventInterval: 180000,
        maxActiveEvents: 3,
        eventDuration: 300000
    };

    const CATALOG = [
        {
            id: 'city_festival',
            title: 'Городской праздник',
            description: 'Жители предлагают провести городской праздник.',
            category: 'Общество',
            choices: [
                {
                    id: 'support',
                    title: 'Поддержать праздник',
                    description: 'Внести личные средства на организацию.',
                    cost: 1500,
                    approval: 5,
                    reward: 800
                },
                {
                    id: 'decline',
                    title: 'Отказаться от участия',
                    description: 'Не выделять средства.',
                    cost: 0,
                    approval: -1,
                    reward: 0
                }
            ]
        },
        {
            id: 'road_repair',
            title: 'Ремонт городской дороги',
            description: 'На одном из участков города требуется ремонт.',
            category: 'Инфраструктура',
            choices: [
                {
                    id: 'fund',
                    title: 'Помочь ремонту',
                    description: 'Выделить средства на восстановление дороги.',
                    cost: 2500,
                    approval: 4,
                    reward: 1200
                },
                {
                    id: 'wait',
                    title: 'Отложить ремонт',
                    description: 'Пока не участвовать в финансировании.',
                    cost: 0,
                    approval: -2,
                    reward: 0
                }
            ]
        },
        {
            id: 'charity',
            title: 'Благотворительная инициатива',
            description: 'Общественная организация собирает помощь нуждающимся.',
            category: 'Благотворительность',
            choices: [
                {
                    id: 'donate',
                    title: 'Сделать пожертвование',
                    description: 'Помочь благотворительной организации.',
                    cost: 1000,
                    approval: 3,
                    reward: 500
                },
                {
                    id: 'refuse',
                    title: 'Не участвовать',
                    description: 'Отказаться от пожертвования.',
                    cost: 0,
                    approval: 0,
                    reward: 0
                }
            ]
        },
        {
            id: 'market_day',
            title: 'Ярмарка выходного дня',
            description: 'В городе организуют торговую ярмарку.',
            category: 'Торговля',
            choices: [
                {
                    id: 'organize',
                    title: 'Помочь организаторам',
                    description: 'Поддержать проведение ярмарки.',
                    cost: 1200,
                    approval: 2,
                    reward: 1000
                },
                {
                    id: 'observe',
                    title: 'Только посетить',
                    description: 'Не выделять средства на организацию.',
                    cost: 0,
                    approval: 0,
                    reward: 0
                }
            ]
        },
        {
            id: 'tree_planting',
            title: 'Озеленение города',
            description: 'Жители хотят посадить деревья и благоустроить улицы.',
            category: 'Экология',
            choices: [
                {
                    id: 'plant',
                    title: 'Поддержать озеленение',
                    description: 'Внести вклад в благоустройство.',
                    cost: 1800,
                    approval: 4,
                    reward: 700
                },
                {
                    id: 'skip',
                    title: 'Не участвовать',
                    description: 'Оставить инициативу без поддержки.',
                    cost: 0,
                    approval: 0,
                    reward: 0
                }
            ]
        },
        {
            id: 'seminary_open',
            title: 'День открытых дверей семинарии',
            description: 'Духовное учебное заведение приглашает горожан.',
            category: 'Образование',
            choices: [
                {
                    id: 'attend',
                    title: 'Посетить мероприятие',
                    description: 'Познакомиться с образовательной программой.',
                    cost: 0,
                    approval: 1,
                    reward: 300
                },
                {
                    id: 'skip',
                    title: 'Не посещать',
                    description: 'Пропустить мероприятие.',
                    cost: 0,
                    approval: 0,
                    reward: 0
                }
            ]
        }
    ];

    let state = {
        active: [],
        history: [],
        lastEventTime: 0,
        completed: []
    };

    let panel = null;
    let installed = false;
    let lastLoop = 0;

    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

            if (saved && typeof saved === 'object') {
                state = { ...state, ...saved };
            }
        } catch (error) {
            console.warn('World events save error:', error);
        }

        state.active = Array.isArray(state.active) ? state.active : [];
        state.history = Array.isArray(state.history) ? state.history : [];
        state.completed = Array.isArray(state.completed) ? state.completed : [];
    }

    function save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function notify(message) {
        if (typeof showToast === 'function') {
            showToast(message);
        }
    }

    function getWallet() {
        if (
            window.BrandovProfessions &&
            typeof BrandovProfessions.getState === 'function'
        ) {
            return Number(BrandovProfessions.getState().wallet) || 0;
        }

        return 0;
    }

    function changeMoney(amount) {
        if (!amount) return true;

        if (
            !window.BrandovProfessions ||
            typeof BrandovProfessions.addMoney !== 'function'
        ) {
            return false;
        }

        if (amount < 0 && getWallet() < Math.abs(amount)) {
            return false;
        }

        BrandovProfessions.addMoney(amount);

        return true;
    }

    function changeApproval(value) {
        if (
            window.BrandovGovernment &&
            typeof BrandovGovernment.changeApproval === 'function'
        ) {
            BrandovGovernment.changeApproval(value);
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
            // Если начисление награды невозможно, возвращаем стоимость.
            changeMoney(choice.cost);
            notify('Не удалось начислить награду.');
            return false;
        }

        changeApproval(choice.approval);

        const historyItem = {
            id: activeEvent.id,
            title: template.title,
            choice: choice.title,
            date: new Date().toISOString(),
            cost: choice.cost,
            reward: choice.reward
        };

        state.history.unshift(historyItem);
        state.completed.push(activeEvent.id);
        state.active.splice(index, 1);

        state.history = state.history.slice(0, 100);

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
                choice: 'Время события истекло',
                date: new Date().toISOString(),
                cost: 0,
                reward: 0
            });
        });

        state.active = state.active.filter(
            event => now < event.expiresAt
        );

        if (expired.length) {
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
            inset:6% 6%;
            z-index:10003;
            display:none;
            overflow:auto;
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
                            Расход: ${choice.cost} ₽ |
                            Награда: ${choice.reward} ₽
                        </span>
                    </button>
                `).join('')}
            </div>
        `;
    }

    function render() {
        if (!panel || panel.style.display === 'none') return;

        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center">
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

            <div style="margin:15px 0;padding:12px;background:#243145;border-radius:9px">
                Баланс персонажа: ${getWallet().toLocaleString('ru-RU')} ₽
            </div>

            <h3>Активные события</h3>
            ${state.active.map(renderEvent).join('') ||
                '<div>Сейчас нет активных событий.</div>'}

            <h3>История города</h3>
            ${state.history.slice(0, 12).map(item => `
                <div style="padding:9px;border-bottom:1px solid #435064">
                    <b>${item.title}</b><br>
                    ${item.choice}<br>
                    <span style="font-size:12px;color:#b8c5d5">
                        Расход: ${item.cost} ₽, награда: ${item.reward} ₽
                    </span>
                </div>
            `).join('') || '<div>История пока пуста.</div>'}

            <button id="world-events-test"
                style="margin-top:15px;padding:10px 14px;border:0;border-radius:7px">
                Создать событие
            </button>
        `;

        panel.querySelector('#world-events-close')
            .addEventListener('click', close);

        panel.querySelector('#world-events-test')
            .addEventListener('click', triggerRandomEvent);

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

        if (!lastLoop || timestamp - lastLoop >= 5000) {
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
                completed: []
            };

            save();
            render();
        }
    };

    install();
})();
