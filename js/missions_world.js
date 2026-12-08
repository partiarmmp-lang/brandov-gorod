
(function () {
    'use strict';

    if (window.BrandovMissions) return;

    const STORAGE_KEY = 'brandov_missions_v1';

    const CATALOG = [
        {
            id: 'first_job',
            title: 'Первый рабочий день',
            description: 'Выполните первую рабочую смену.',
            category: 'Работа',
            target: 1,
            reward: 1200,
            progressType: 'work'
        },
        {
            id: 'work_five',
            title: 'Опытный работник',
            description: 'Выполните пять рабочих смен.',
            category: 'Работа',
            target: 5,
            reward: 5000,
            progressType: 'work'
        },
        {
            id: 'first_property',
            title: 'Собственное имущество',
            description: 'Приобретите первый объект недвижимости.',
            category: 'Недвижимость',
            target: 1,
            reward: 3500,
            progressType: 'property'
        },
        {
            id: 'first_business',
            title: 'Начинающий предприниматель',
            description: 'Откройте первое предприятие.',
            category: 'Бизнес',
            target: 1,
            reward: 5000,
            progressType: 'business'
        },
        {
            id: 'city_builder',
            title: 'Городской строитель',
            description: 'Внесите вклад в развитие строительства.',
            category: 'Город',
            target: 3,
            reward: 6000,
            progressType: 'construction'
        },
        {
            id: 'merchant',
            title: 'Торговый оборот',
            description: 'Совершите пять торговых операций.',
            category: 'Торговля',
            target: 5,
            reward: 4000,
            progressType: 'trade'
        },
        {
            id: 'good_citizen',
            title: 'Активный горожанин',
            description: 'Выполните три общественных поручения.',
            category: 'Общество',
            target: 3,
            reward: 4500,
            progressType: 'public'
        },
        {
            id: 'explorer',
            title: 'Исследователь города',
            description: 'Посетите пять различных объектов.',
            category: 'Исследование',
            target: 5,
            reward: 3000,
            progressType: 'explore'
        }
    ];

    let state = {
        progress: {},
        completed: [],
        claimed: [],
        history: [],
        dailyDate: '',
        daily: []
    };

    let panel = null;
    let installed = false;

    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

            if (saved && typeof saved === 'object') {
                state = {
                    ...state,
                    ...saved
                };
            }
        } catch (error) {
            console.warn('Missions save error:', error);
        }

        refreshDaily();
    }

    function save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function today() {
        const d = new Date();

        return [
            d.getFullYear(),
            String(d.getMonth() + 1).padStart(2, '0'),
            String(d.getDate()).padStart(2, '0')
        ].join('-');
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

    function addReward(amount) {
        if (
            window.BrandovProfessions &&
            typeof BrandovProfessions.addMoney === 'function'
        ) {
            BrandovProfessions.addMoney(amount);
            return true;
        }

        return false;
    }

    function refreshDaily() {
        const date = today();

        if (state.dailyDate === date && state.daily.length) return;

        const dailyPool = [
            { id: 'daily_work', title: 'Отработать смену', type: 'work', target: 1, reward: 700 },
            { id: 'daily_trade', title: 'Совершить две торговые операции', type: 'trade', target: 2, reward: 600 },
            { id: 'daily_explore', title: 'Посетить два объекта', type: 'explore', target: 2, reward: 500 },
            { id: 'daily_public', title: 'Выполнить общественное поручение', type: 'public', target: 1, reward: 700 }
        ];

        state.dailyDate = date;
        state.daily = dailyPool.map(item => ({
            ...item,
            progress: 0,
            claimed: false
        }));

        save();
    }

    function getMission(id) {
        return CATALOG.find(item => item.id === id);
    }

    function getProgress(id) {
        return Math.max(0, Number(state.progress[id]) || 0);
    }

    function isCompleted(id) {
        const mission = getMission(id);

        return mission && getProgress(id) >= mission.target;
    }

    function addProgress(type, amount = 1) {
        const value = Math.max(0, Number(amount) || 0);

        if (!value) return;

        CATALOG.forEach(mission => {
            if (mission.progressType !== type) return;

            state.progress[mission.id] = Math.min(
                mission.target,
                getProgress(mission.id) + value
            );
        });

        state.daily.forEach(task => {
            if (task.type !== type || task.claimed) return;

            task.progress = Math.min(
                task.target,
                task.progress + value
            );
        });

        save();
        render();
    }

    function claim(id) {
        const mission = getMission(id);

        if (!mission) return false;
        if (!isCompleted(id)) return false;
        if (state.claimed.includes(id)) return false;

        if (!addReward(mission.reward)) {
            notify('Кошелёк профессий не подключён.');
            return false;
        }

        state.claimed.push(id);
        state.completed.push(id);

        state.history.unshift({
            title: mission.title,
            reward: mission.reward,
            date: new Date().toISOString()
        });

        save();
        render();
        notify('Награда получена: ' + mission.reward + ' ₽');

        return true;
    }

    function claimDaily(id) {
        const task = state.daily.find(item => item.id === id);

        if (!task || task.claimed || task.progress < task.target) {
            return false;
        }

        if (!addReward(task.reward)) {
            notify('Кошелёк профессий не подключён.');
            return false;
        }

        task.claimed = true;

        state.history.unshift({
            title: task.title,
            reward: task.reward,
            date: new Date().toISOString()
        });

        save();
        render();
        notify('Ежедневная награда получена.');

        return true;
    }

    function notify(message) {
        if (typeof showToast === 'function') {
            showToast(message);
        }
    }

    function createPanel() {
        if (panel) return;

        panel = document.createElement('div');
        panel.id = 'brandov-missions-panel';

        panel.style.cssText = `
            position:fixed;
            inset:5% 5%;
            z-index:10001;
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

    function missionCard(mission) {
        const progress = getProgress(mission.id);
        const done = progress >= mission.target;
        const claimed = state.claimed.includes(mission.id);

        return `
            <div style="padding:14px;margin:10px 0;background:#202b3b;border-radius:10px">
                <b>${mission.title}</b>
                <div style="color:#b8c5d5;margin:6px 0">${mission.description}</div>
                <div>Прогресс: ${progress} / ${mission.target}</div>
                <div>Награда: ${mission.reward.toLocaleString('ru-RU')} ₽</div>
                <button data-claim="${mission.id}"
                    ${!done || claimed ? 'disabled' : ''}
                    style="margin-top:9px;padding:8px 13px;border:0;border-radius:7px;
                    background:${done && !claimed ? '#d9b45f' : '#596477'};
                    color:#111;cursor:pointer">
                    ${claimed ? 'Получено' : done ? 'Забрать награду' : 'Выполняется'}
                </button>
            </div>
        `;
    }

    function dailyCard(task) {
        return `
            <div style="padding:12px;margin:8px 0;background:#263344;border-radius:9px">
                <b>${task.title}</b>
                <div style="margin:5px 0">Прогресс: ${task.progress} / ${task.target}</div>
                <div>Награда: ${task.reward} ₽</div>
                <button data-daily="${task.id}"
                    ${task.progress < task.target || task.claimed ? 'disabled' : ''}
                    style="margin-top:7px;padding:7px 12px;border:0;border-radius:7px">
                    ${task.claimed ? 'Получено' : 'Получить'}
                </button>
            </div>
        `;
    }

    function render() {
        if (!panel || panel.style.display === 'none') return;

        const completedCount = state.claimed.length;

        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center">
                <div>
                    <h2 style="margin:0">ЗАДАНИЯ ГОРОДА</h2>
                    <div style="color:#b8c5d5;margin-top:5px">
                        Выполнено: ${completedCount} / ${CATALOG.length}
                    </div>
                </div>
                <button id="brandov-missions-close"
                    style="padding:9px 13px;border:0;border-radius:7px">Закрыть</button>
            </div>

            <h3>Основные задания</h3>
            ${CATALOG.map(missionCard).join('')}

            <h3>Ежедневные поручения</h3>
            ${state.daily.map(dailyCard).join('')}

            <h3>Последние награды</h3>
            ${state.history.slice(0, 8).map(item => `
                <div style="padding:8px;border-bottom:1px solid #435064">
                    ${item.title} — ${item.reward} ₽
                </div>
            `).join('') || '<div>Пока наград нет.</div>'}
        `;

        panel.querySelector('#brandov-missions-close')
            .addEventListener('click', close);

        panel.querySelectorAll('[data-claim]').forEach(button => {
            button.addEventListener('click', () => claim(button.dataset.claim));
        });

        panel.querySelectorAll('[data-daily]').forEach(button => {
            button.addEventListener('click', () => claimDaily(button.dataset.daily));
        });
    }

    function open() {
        createPanel();
        refreshDaily();
        panel.style.display = 'block';
        render();
    }

    function close() {
        if (panel) panel.style.display = 'none';
    }

    function install() {
        if (installed) return;

        installed = true;
        load();
        createPanel();

        console.log('Brandov Missions installed');
    }

    window.BrandovMissions = {
        install,
        open,
        close,
        addProgress,
        claim,
        claimDaily,
        getCatalog: () => CATALOG.map(item => ({ ...item })),
        getState: () => JSON.parse(JSON.stringify(state)),
        getWallet,
        reset: function () {
            localStorage.removeItem(STORAGE_KEY);
            state = {
                progress: {},
                completed: [],
                claimed: [],
                history: [],
                dailyDate: '',
                daily: []
            };
            refreshDaily();
            render();
        }
    };

    install();
})();
