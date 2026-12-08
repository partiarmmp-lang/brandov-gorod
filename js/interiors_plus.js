
(function () {
    'use strict';

    if (window.BrandovInteriorsPlus) return;

    const STORAGE_KEY = 'brandov_interiors_plus_v1';

    const FURNITURE = [
        { id: 'sofa', name: 'Диван', price: 1800, category: 'Мебель' },
        { id: 'table', name: 'Стол', price: 900, category: 'Мебель' },
        { id: 'bed', name: 'Кровать', price: 2400, category: 'Мебель' },
        { id: 'wardrobe', name: 'Шкаф', price: 1600, category: 'Мебель' },
        { id: 'lamp', name: 'Напольная лампа', price: 700, category: 'Освещение' },
        { id: 'chandelier', name: 'Люстра', price: 1400, category: 'Освещение' },
        { id: 'plant', name: 'Комнатное растение', price: 500, category: 'Декор' },
        { id: 'painting', name: 'Картина', price: 800, category: 'Декор' },
        { id: 'security', name: 'Система безопасности', price: 4500, category: 'Безопасность' }
    ];

    let state = {
        rooms: {},
        selectedRoom: null
    };

    let panel = null;
    let installed = false;

    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

            if (saved && typeof saved === 'object') {
                state = { ...state, ...saved };
            }
        } catch (error) {
            console.warn('Interior save error:', error);
        }
    }

    function save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function wallet() {
        if (
            window.BrandovProfessions &&
            typeof BrandovProfessions.getState === 'function'
        ) {
            return Number(BrandovProfessions.getState().wallet) || 0;
        }

        return 0;
    }

    function transfer(amount) {
        if (
            !window.BrandovProfessions ||
            typeof BrandovProfessions.addMoney !== 'function'
        ) {
            notify('Кошелёк профессий не подключён.');
            return false;
        }

        if (wallet() < amount) {
            notify('Недостаточно средств.');
            return false;
        }

        BrandovProfessions.addMoney(-amount);
        return true;
    }

    function notify(message) {
        if (typeof showToast === 'function') {
            showToast(message);
        }
    }

    function roomKey(building) {
        if (!building) return 'personal_room';

        if (building.uuid) return building.uuid;

        if (building.position) {
            return [
                building.position.x.toFixed(1),
                building.position.y.toFixed(1),
                building.position.z.toFixed(1)
            ].join('_');
        }

        return building.name || 'personal_room';
    }

    function getRoom(key) {
        if (!state.rooms[key]) {
            state.rooms[key] = {
                name: 'Новое помещение',
                level: 1,
                furniture: [],
                renovation: 0,
                security: false,
                dailyCost: 0
            };
        }

        return state.rooms[key];
    }

    function createPanel() {
        if (panel) return;

        panel = document.createElement('div');
        panel.id = 'brandov-interiors-plus';

        panel.style.cssText = `
            position:fixed;
            inset:7% 6%;
            z-index:10000;
            display:none;
            overflow:auto;
            padding:20px;
            background:rgba(15,21,31,.98);
            color:#fff;
            border:1px solid #536174;
            border-radius:14px;
            font:14px Arial,sans-serif;
            box-shadow:0 15px 50px #0009;
        `;

        document.body.appendChild(panel);
    }

    function buyFurniture(id) {
        const item = FURNITURE.find(entry => entry.id === id);
        if (!item || !state.selectedRoom) return false;

        const room = getRoom(state.selectedRoom);

        if (room.furniture.includes(id)) {
            notify('Этот предмет уже приобретён.');
            return false;
        }

        if (!transfer(item.price)) return false;

        room.furniture.push(id);

        if (id === 'security') {
            room.security = true;
        }

        save();
        render();

        notify('Приобретено: ' + item.name);

        return true;
    }

    function renovate() {
        if (!state.selectedRoom) return false;

        const room = getRoom(state.selectedRoom);
        const cost = 3000 * room.level;

        if (room.level >= 5) {
            notify('Достигнут максимальный уровень ремонта.');
            return false;
        }

        if (!transfer(cost)) return false;

        room.level++;
        room.renovation += 1;

        save();
        render();

        notify('Уровень помещения повышен.');

        return true;
    }

    function calculateDailyCost(room) {
        const furnitureCount = room.furniture.length;

        return 50 * furnitureCount + room.level * 30;
    }

    function collectMaintenance() {
        if (!state.selectedRoom) return 0;

        const room = getRoom(state.selectedRoom);
        room.dailyCost = calculateDailyCost(room);

        save();

        return room.dailyCost;
    }

    function getFurnitureList(room) {
        return room.furniture.map(id => {
            return FURNITURE.find(item => item.id === id);
        }).filter(Boolean);
    }

    function render() {
        if (!panel || panel.style.display === 'none') return;

        const room = getRoom(state.selectedRoom);
        const owned = getFurnitureList(room);

        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center">
                <div>
                    <h2 style="margin:0">УПРАВЛЕНИЕ ИНТЕРЬЕРОМ</h2>
                    <div style="color:#b8c5d5;margin-top:5px">
                        Уровень помещения: ${room.level} / 5
                    </div>
                </div>
                <button id="interior-close"
                    style="padding:9px 13px;border:0;border-radius:7px">Закрыть</button>
            </div>

            <div style="margin:15px 0;padding:13px;background:#243145;border-radius:9px">
                <b>Баланс:</b> ${wallet().toLocaleString('ru-RU')} ₽
                <br>
                <b>Расходы на содержание:</b> ${calculateDailyCost(room)} ₽ за игровой день
                <br>
                <b>Безопасность:</b> ${room.security ? 'Установлена' : 'Не установлена'}
            </div>

            <button id="interior-renovate"
                style="padding:10px 14px;border:0;border-radius:8px;background:#d6b35f">
                Улучшить помещение — ${(3000 * room.level).toLocaleString('ru-RU')} ₽
            </button>

            <h3>Мебель и оборудование</h3>

            ${FURNITURE.map(item => {
                const has = room.furniture.includes(item.id);

                return `
                    <div style="display:flex;justify-content:space-between;gap:12px;
                        align-items:center;padding:11px;margin:7px 0;
                        background:#202b3b;border-radius:8px">
                        <div>
                            <b>${item.name}</b>
                            <div style="font-size:12px;color:#b8c5d5">${item.category}</div>
                        </div>
                        <button data-furniture="${item.id}"
                            ${has ? 'disabled' : ''}
                            style="padding:8px 11px;border:0;border-radius:7px">
                            ${has ? 'Куплено' : item.price.toLocaleString('ru-RU') + ' ₽'}
                        </button>
                    </div>
                `;
            }).join('')}

            <h3>Установлено</h3>
            ${owned.map(item => `
                <div style="padding:7px;border-bottom:1px solid #435064">
                    ${item.name}
                </div>
            `).join('') || '<div>Пока помещение пустое.</div>'}
        `;

        panel.querySelector('#interior-close')
            .addEventListener('click', close);

        panel.querySelector('#interior-renovate')
            .addEventListener('click', renovate);

        panel.querySelectorAll('[data-furniture]').forEach(button => {
            button.addEventListener('click', () => {
                buyFurniture(button.dataset.furniture);
            });
        });
    }

    function open(building) {
        createPanel();

        state.selectedRoom = roomKey(building);
        getRoom(state.selectedRoom);

        save();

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

        console.log('Brandov Interiors Plus installed');
    }

    window.BrandovInteriorsPlus = {
        install,
        open,
        close,
        buyFurniture,
        renovate,
        collectMaintenance,
        getRoom: function (key) {
            return JSON.parse(JSON.stringify(getRoom(key)));
        },
        getState: () => JSON.parse(JSON.stringify(state)),
        getFurniture: () => FURNITURE.map(item => ({ ...item })),
        reset: function () {
            localStorage.removeItem(STORAGE_KEY);
            state = { rooms: {}, selectedRoom: null };
            render();
        }
    };

    install();
})();
