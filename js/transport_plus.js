
(function () {
    'use strict';

    if (window.BrandovTransportPlus) return;

    const STORAGE_KEY = 'brandov_transport_plus_v1';

    const CONFIG = {
        fuelCapacity: 100,
        fuelConsumption: 0.035,
        serviceInterval: 1000,
        repairCost: 1200,
        fuelPrice: 8,
        ownershipTransferCost: 500,
        maxHistory: 30
    };

    let state = {
        vehicles: {},
        selectedVehicle: null,
        ownership: {},
        ownershipHistory: []
    };

    let panel = null;
    let installed = false;
    let lastPosition = null;
    let lastUpdate = 0;
    let lastFuelWarning = 0;

    function load() {
        try {
            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY)
            );

            if (saved && typeof saved === 'object') {
                state = {
                    ...state,
                    ...saved,
                    vehicles: saved.vehicles || {},
                    ownership: saved.ownership || {},
                    ownershipHistory: Array.isArray(saved.ownershipHistory)
                        ? saved.ownershipHistory
                        : []
                };
            }
        } catch (error) {
            console.warn('Transport save error:', error);
        }
    }

    function save() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(state)
            );

            return true;
        } catch (error) {
            console.warn('Transport save error:', error);
            notify('Не удалось сохранить данные транспорта.');
            return false;
        }
    }

    function notify(message) {
        if (typeof showToast === 'function') {
            showToast(message);
        }
    }

    function moneyFormat(value) {
        return Math.round(value).toLocaleString('ru-RU') + ' ₽';
    }

    function getWallet() {
        if (
            window.BrandovProfessions &&
            typeof window.BrandovProfessions.getState === 'function'
        ) {
            const data = window.BrandovProfessions.getState();
            return Number(data.wallet) || 0;
        }

        return 0;
    }

    function charge(amount) {
        if (
            !window.BrandovProfessions ||
            typeof window.BrandovProfessions.addMoney !== 'function'
        ) {
            notify('Кошелёк персонажа недоступен.');
            return false;
        }

        if (getWallet() < amount) {
            notify('Недостаточно денег.');
            return false;
        }

        window.BrandovProfessions.addMoney(-amount);
        return true;
    }

    function getVehicleList() {
        if (typeof cars !== 'undefined' && Array.isArray(cars)) {
            return cars;
        }

        return [];
    }

    function vehicleKey(vehicle, index) {
        if (!vehicle) return 'unknown_vehicle';

        if (vehicle.uuid) return vehicle.uuid;

        if (vehicle.userData) {
            if (!vehicle.userData.transportId) {
                vehicle.userData.transportId =
                    'world_vehicle_' +
                    Math.random().toString(36).slice(2, 11);
            }

            return String(vehicle.userData.transportId);
        }

        return 'vehicle_' + index;
    }

    function getVehicleData(vehicle, index) {
        const key = vehicleKey(vehicle, index);

        if (!state.vehicles[key]) {
            state.vehicles[key] = {
                fuel: CONFIG.fuelCapacity,
                condition: 100,
                mileage: 0,
                upgrades: [],
                totalDistance: 0
            };
        }

        return state.vehicles[key];
    }

    function getCurrentVehicle() {
        if (
            typeof currentCar !== 'undefined' &&
            currentCar &&
            typeof isInCar !== 'undefined' &&
            isInCar
        ) {
            return currentCar;
        }

        return null;
    }

    function getCurrentVehicleIndex(vehicle) {
        return getVehicleList().indexOf(vehicle);
    }

    function getCurrentVehicleData() {
        const vehicle = getCurrentVehicle();

        if (!vehicle) return null;

        return getVehicleData(
            vehicle,
            Math.max(0, getCurrentVehicleIndex(vehicle))
        );
    }

    function getPlayerName() {
        if (
            window.BrandovProfessions &&
            typeof window.BrandovProfessions.getState === 'function'
        ) {
            const data = window.BrandovProfessions.getState();

            if (data && data.nickname) {
                return String(data.nickname);
            }
        }

        return 'Игрок';
    }

    function getOwnership(vehicle) {
        if (!vehicle) return null;

        const index = getCurrentVehicleIndex(vehicle);
        const key = vehicleKey(vehicle, Math.max(0, index));

        if (!state.ownership[key]) {
            state.ownership[key] = {
                owner: 'Не установлен',
                ownerType: 'unknown',
                registeredAt: null
            };
        }

        return state.ownership[key];
    }

    function addHistory(vehicle, action, oldOwner, newOwner) {
        const index = getCurrentVehicleIndex(vehicle);
        const key = vehicleKey(vehicle, Math.max(0, index));

        state.ownershipHistory.unshift({
            vehicleId: key,
            action,
            oldOwner: oldOwner || 'Не установлен',
            newOwner: newOwner || 'Не установлен',
            date: new Date().toISOString()
        });

        if (state.ownershipHistory.length > CONFIG.maxHistory) {
            state.ownershipHistory.length = CONFIG.maxHistory;
        }
    }

    function registerCurrentVehicle() {
        const vehicle = getCurrentVehicle();

        if (!vehicle) {
            notify('Сначала сядьте в автомобиль.');
            return false;
        }

        const ownership = getOwnership(vehicle);

        if (ownership.owner === getPlayerName()) {
            notify('Этот автомобиль уже зарегистрирован на вас.');
            return false;
        }

        if (
            ownership.owner !== 'Не установлен' &&
            ownership.owner !== 'Игрок'
        ) {
            notify('У автомобиля уже есть владелец.');
            return false;
        }

        const oldOwner = ownership.owner;

        ownership.owner = getPlayerName();
        ownership.ownerType = 'player';
        ownership.registeredAt = new Date().toISOString();

        addHistory(
            vehicle,
            'Регистрация',
            oldOwner,
            ownership.owner
        );

        save();
        render();

        notify('Автомобиль зарегистрирован на ваше имя.');

        return true;
    }

    function transferCurrentVehicle(newOwner) {
        const vehicle = getCurrentVehicle();

        if (!vehicle) {
            notify('Сначала сядьте в автомобиль.');
            return false;
        }

        const name = String(newOwner || '').trim();

        if (!name) {
            notify('Укажите имя нового владельца.');
            return false;
        }

        const ownership = getOwnership(vehicle);

        if (ownership.owner !== getPlayerName()) {
            notify('Вы не являетесь владельцем этого автомобиля.');
            return false;
        }

        if (name === getPlayerName()) {
            notify('Этот автомобиль уже зарегистрирован на вас.');
            return false;
        }

        const oldOwner = ownership.owner;

        ownership.owner = name;
        ownership.ownerType = 'player';
        ownership.registeredAt = new Date().toISOString();

        addHistory(
            vehicle,
            'Передача владельца',
            oldOwner,
            name
        );

        save();
        render();

        notify('Автомобиль передан: ' + name);

        return true;
    }

    function refuel(amount = 25) {
        const data = getCurrentVehicleData();

        if (!data) {
            notify('Сначала сядьте в автомобиль.');
            return false;
        }

        const fuelToAdd = Math.min(
            Math.max(0, Number(amount) || 0),
            CONFIG.fuelCapacity - data.fuel
        );

        if (fuelToAdd <= 0) {
            notify('Бак уже заполнен.');
            return false;
        }

        const cost = Math.ceil(
            fuelToAdd * CONFIG.fuelPrice
        );

        if (!charge(cost)) return false;

        data.fuel += fuelToAdd;

        save();
        render();

        notify('Заправка завершена.');

        return true;
    }

    function repair() {
        const data = getCurrentVehicleData();

        if (!data) {
            notify('Сначала сядьте в автомобиль.');
            return false;
        }

        if (data.condition >= 100) {
            notify('Автомобиль уже исправен.');
            return false;
        }

        const cost = Math.ceil(
            CONFIG.repairCost *
            (100 - data.condition) / 100
        );

        if (!charge(cost)) return false;

        data.condition = 100;

        save();
        render();

        notify('Транспорт отремонтирован.');

        return true;
    }

    function upgrade(type) {
        const data = getCurrentVehicleData();

        if (!data) {
            notify('Сначала сядьте в автомобиль.');
            return false;
        }

        const upgrades = {
            engine: {
                name: 'Улучшенный двигатель',
                cost: 12000
            },
            brakes: {
                name: 'Улучшенные тормоза',
                cost: 7000
            },
            suspension: {
                name: 'Улучшенная подвеска',
                cost: 9000
            }
        };

        const item = upgrades[type];

        if (!item) return false;

        if (data.upgrades.includes(type)) {
            notify('Это улучшение уже установлено.');
            return false;
        }

        if (!charge(item.cost)) return false;

        data.upgrades.push(type);

        if (
            type === 'engine' &&
            typeof BrandovDriving !== 'undefined'
        ) {
            const config = BrandovDriving.getConfig();

            if (
                config &&
                typeof BrandovDriving.setMaxSpeed === 'function'
            ) {
                BrandovDriving.setMaxSpeed(
                    config.maxSpeed * 1.1
                );
            }
        }

        save();
        render();

        notify('Установлено: ' + item.name);

        return true;
    }

    function updateMileage() {
        const vehicle = getCurrentVehicle();

        if (!vehicle || !vehicle.position) {
            lastPosition = null;
            return;
        }

        if (!lastPosition) {
            lastPosition = {
                x: vehicle.position.x,
                z: vehicle.position.z
            };

            return;
        }

        const dx = vehicle.position.x - lastPosition.x;
        const dz = vehicle.position.z - lastPosition.z;

        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance > 100) {
            lastPosition = {
                x: vehicle.position.x,
                z: vehicle.position.z
            };

            return;
        }

        const index = getCurrentVehicleIndex(vehicle);

        const data = getVehicleData(
            vehicle,
            Math.max(0, index)
        );

        data.totalDistance += distance;
        data.mileage += distance;

        if (distance > 0.1) {
            data.fuel = Math.max(
                0,
                data.fuel - distance * CONFIG.fuelConsumption
            );

            if (
                data.fuel <= 0 &&
                performance.now() - lastFuelWarning > 10000
            ) {
                lastFuelWarning = performance.now();
                notify('Топливо закончилось.');
            }
        }

        if (data.mileage >= CONFIG.serviceInterval) {
            data.condition = Math.max(
                10,
                data.condition - 5
            );

            data.mileage = 0;

            notify(
                'Автомобилю требуется техническое обслуживание.'
            );
        }

        lastPosition = {
            x: vehicle.position.x,
            z: vehicle.position.z
        };

        save();
    }

    function getHistoryForCurrentVehicle() {
        const vehicle = getCurrentVehicle();

        if (!vehicle) return [];

        const index = getCurrentVehicleIndex(vehicle);
        const key = vehicleKey(vehicle, Math.max(0, index));

        return state.ownershipHistory.filter(
            item => item.vehicleId === key
        );
    }

    function createPanel() {
        if (panel) return;

        panel = document.createElement('div');
        panel.id = 'brandov-transport-plus';

        panel.style.cssText = `
            position:fixed;
            inset:7% 5%;
            z-index:10002;
            display:none;
            overflow:auto;
            padding:20px;
            box-sizing:border-box;
            color:#fff;
            background:rgba(13,19,29,.98);
            border:1px solid #536174;
            border-radius:14px;
            font:14px Arial,sans-serif;
            box-shadow:0 15px 50px #0009;
        `;

        document.body.appendChild(panel);
    }

    function createButton(id, label) {
        const button = document.createElement('button');

        button.id = id;
        button.type = 'button';
        button.textContent = label;

        button.style.cssText = `
            padding:10px 13px;
            margin:5px 5px 5px 0;
            border:0;
            border-radius:7px;
            background:#d8b45d;
            color:#172033;
            font-weight:bold;
            cursor:pointer;
        `;

        return button;
    }

    function render() {
        if (!panel || panel.style.display === 'none') return;

        panel.replaceChildren();

        const header = document.createElement('div');

        header.style.cssText = `
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:10px;
        `;

        const title = document.createElement('h2');
        title.textContent = 'АВТОСЕРВИС И ТРАНСПОРТ';

        const closeButton = createButton(
            'transport-close',
            'Закрыть'
        );

        closeButton.addEventListener('click', close);

        header.append(title, closeButton);
        panel.appendChild(header);

        const data = getCurrentVehicleData();

        if (!data) {
            const message = document.createElement('div');

            message.style.cssText = `
                padding:20px;
                margin-top:15px;
                background:#243145;
                border-radius:10px;
            `;

            message.textContent =
                'Для обслуживания необходимо находиться в автомобиле.';

            panel.appendChild(message);
            return;
        }

        const vehicle = getCurrentVehicle();
        const ownership = getOwnership(vehicle);

        const details = document.createElement('div');

        details.style.cssText = `
            padding:14px;
            margin:15px 0;
            background:#243145;
            border-radius:10px;
            line-height:1.9;
        `;

        details.innerHTML = `
            <b>Топливо:</b> ${data.fuel.toFixed(1)} / 100
            <br>
            <b>Состояние:</b> ${data.condition.toFixed(0)}%
            <br>
            <b>Пробег:</b> ${Math.floor(data.totalDistance)} м
            <br>
            <b>Владелец:</b>
            ${escapeHTML(ownership.owner)}
            <br>
            <b>Улучшения:</b>
            ${data.upgrades.length
                ? escapeHTML(data.upgrades.join(', '))
                : 'Нет'}
        `;

        panel.appendChild(details);

        const serviceTitle = document.createElement('h3');
        serviceTitle.textContent = 'Обслуживание';

        panel.appendChild(serviceTitle);

        const fuelButton = createButton(
            'transport-fuel',
            'Заправить на 25 л'
        );

        fuelButton.addEventListener(
            'click',
            () => refuel(25)
        );

        const repairButton = createButton(
            'transport-repair',
            'Ремонтировать'
        );

        repairButton.addEventListener('click', repair);

        panel.append(fuelButton, repairButton);

        const upgradeTitle = document.createElement('h3');
        upgradeTitle.textContent = 'Улучшения';

        panel.appendChild(upgradeTitle);

        const engineButton = createButton(
            'transport-engine',
            'Двигатель — 12 000 ₽'
        );

        engineButton.addEventListener(
            'click',
            () => upgrade('engine')
        );

        const brakesButton = createButton(
            'transport-brakes',
            'Тормоза — 7 000 ₽'
        );

        brakesButton.addEventListener(
            'click',
            () => upgrade('brakes')
        );

        const suspensionButton = createButton(
            'transport-suspension',
            'Подвеска — 9 000 ₽'
        );

        suspensionButton.addEventListener(
            'click',
            () => upgrade('suspension')
        );

        panel.append(
            engineButton,
            brakesButton,
            suspensionButton
        );

        const ownershipTitle = document.createElement('h3');
        ownershipTitle.textContent = 'Регистрация и владение';

        panel.appendChild(ownershipTitle);

        if (ownership.owner === 'Не установлен' ||
            ownership.owner === 'Игрок') {

            const registerButton = createButton(
                'transport-register',
                'Зарегистрировать на себя'
            );

            registerButton.addEventListener(
                'click',
                registerCurrentVehicle
            );

            panel.appendChild(registerButton);
        } else if (ownership.owner === getPlayerName()) {
            const transferInput = document.createElement('input');

            transferInput.id = 'transport-new-owner';
            transferInput.placeholder = 'Имя нового владельца';

            transferInput.style.cssText = `
                display:block;
                width:100%;
                max-width:320px;
                box-sizing:border-box;
                padding:11px;
                margin:8px 0;
                border-radius:7px;
                border:1px solid #64748b;
                background:#172033;
                color:white;
            `;

            const transferButton = createButton(
                'transport-transfer',
                'Передать автомобиль'
            );

            transferButton.addEventListener('click', () => {
                const input = panel.querySelector(
                    '#transport-new-owner'
                );

                transferCurrentVehicle(input?.value);
            });

            panel.append(transferInput, transferButton);
        } else {
            const ownerMessage = document.createElement('p');

            ownerMessage.textContent =
                'Автомобиль принадлежит другому владельцу.';

            panel.appendChild(ownerMessage);
        }

        const historyTitle = document.createElement('h3');
        historyTitle.textContent = 'История владельцев';

        panel.appendChild(historyTitle);

        const history = getHistoryForCurrentVehicle();

        const historyBox = document.createElement('div');

        historyBox.style.cssText = `
            padding:12px;
            background:#1b2739;
            border-radius:9px;
            line-height:1.7;
        `;

        if (!history.length) {
            historyBox.textContent =
                'История пока пуста.';

        } else {
            history.slice(0, 10).forEach(item => {
                const row = document.createElement('div');

                const date = new Date(item.date);

                row.textContent =
                    date.toLocaleString('ru-RU') +
                    ' — ' +
                    item.action +
                    ': ' +
                    item.oldOwner +
                    ' → ' +
                    item.newOwner;

                historyBox.appendChild(row);
            });
        }

        panel.appendChild(historyBox);
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => {
            const map = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            };

            return map[character];
        });
    }

    function open() {
        createPanel();

        panel.style.display = 'block';

        render();
    }

    function close() {
        if (panel) {
            panel.style.display = 'none';
        }
    }

    function loop(timestamp) {
        if (!installed) return;

        if (timestamp - lastUpdate > 1000) {
            updateMileage();
            lastUpdate = timestamp;
        }

        requestAnimationFrame(loop);
    }

    function install() {
        if (installed) return;

        installed = true;

        load();
        createPanel();

        requestAnimationFrame(loop);

        console.log('Brandov Transport Plus installed');
    }

    window.BrandovTransportPlus = {
        install,
        open,
        close,

        refuel,
        repair,
        upgrade,

        registerCurrentVehicle,
        transferCurrentVehicle,

        getCurrentVehicleData,
        getOwnership,
        getHistoryForCurrentVehicle,

        getState: () => JSON.parse(JSON.stringify(state)),
        getConfig: () => ({ ...CONFIG })
    };

    install();
})();
