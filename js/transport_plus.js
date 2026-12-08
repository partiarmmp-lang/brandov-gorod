
(function () {
    'use strict';

    if (window.BrandovTransportPlus) return;

    const STORAGE_KEY = 'brandov_transport_plus_v1';

    const CONFIG = {
        fuelCapacity: 100,
        fuelConsumption: 0.035,
        serviceInterval: 1000,
        repairCost: 1200,
        fuelPrice: 8
    };

    let state = {
        vehicles: {},
        selectedVehicle: null
    };

    let panel = null;
    let installed = false;
    let lastPosition = null;
    let lastUpdate = 0;

    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

            if (saved && typeof saved === 'object') {
                state = { ...state, ...saved };
            }
        } catch (error) {
            console.warn('Transport save error:', error);
        }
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

    function charge(amount) {
        if (
            !window.BrandovProfessions ||
            typeof BrandovProfessions.addMoney !== 'function'
        ) {
            notify('Кошелёк персонажа недоступен.');
            return false;
        }

        if (getWallet() < amount) {
            notify('Недостаточно денег.');
            return false;
        }

        BrandovProfessions.addMoney(-amount);
        return true;
    }

    function vehicleKey(vehicle, index) {
        if (vehicle && vehicle.uuid) return vehicle.uuid;

        if (vehicle && vehicle.userData && vehicle.userData.garageId) {
            return String(vehicle.userData.garageId);
        }

        return 'vehicle_' + index;
    }

    function getVehicleList() {
        if (typeof cars !== 'undefined' && Array.isArray(cars)) {
            return cars;
        }

        return [];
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

    function getCurrentVehicleData() {
        const vehicle = getCurrentVehicle();

        if (!vehicle) return null;

        const list = getVehicleList();
        const index = list.indexOf(vehicle);

        return getVehicleData(vehicle, Math.max(0, index));
    }

    function refuel(amount = 25) {
        const data = getCurrentVehicleData();

        if (!data) {
            notify('Сначала сядьте в автомобиль.');
            return false;
        }

        const fuelToAdd = Math.min(
            Math.max(0, amount),
            CONFIG.fuelCapacity - data.fuel
        );

        if (fuelToAdd <= 0) {
            notify('Бак уже заполнен.');
            return false;
        }

        const cost = Math.ceil(fuelToAdd * CONFIG.fuelPrice);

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
            CONFIG.repairCost * (100 - data.condition) / 100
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
            engine: { name: 'Улучшенный двигатель', cost: 12000 },
            brakes: { name: 'Улучшенные тормоза', cost: 7000 },
            suspension: { name: 'Улучшенная подвеска', cost: 9000 }
        };

        const item = upgrades[type];

        if (!item) return false;

        if (data.upgrades.includes(type)) {
            notify('Это улучшение уже установлено.');
            return false;
        }

        if (!charge(item.cost)) return false;

        data.upgrades.push(type);

        if (type === 'engine' && typeof BrandovDriving !== 'undefined') {
            const config = BrandovDriving.getConfig();

            if (config && typeof BrandovDriving.setMaxSpeed === 'function') {
                BrandovDriving.setMaxSpeed(config.maxSpeed * 1.1);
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

        const now = performance.now();

        if (!lastPosition) {
            lastPosition = {
                x: vehicle.position.x,
                z: vehicle.position.z,
                time: now
            };

            return;
        }

        const dx = vehicle.position.x - lastPosition.x;
        const dz = vehicle.position.z - lastPosition.z;

        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance > 100) {
            lastPosition = {
                x: vehicle.position.x,
                z: vehicle.position.z,
                time: now
            };

            return;
        }

        const list = getVehicleList();
        const index = list.indexOf(vehicle);
        const data = getVehicleData(vehicle, Math.max(0, index));

        data.totalDistance += distance;
        data.mileage += distance;

        if (distance > 0.1) {
            data.fuel = Math.max(
                0,
                data.fuel - distance * CONFIG.fuelConsumption
            );

            if (data.fuel <= 0) {
                notify('Топливо закончилось.');
            }
        }

        if (data.mileage >= CONFIG.serviceInterval) {
            data.condition = Math.max(
                10,
                data.condition - 5
            );

            data.mileage = 0;

            notify('Автомобилю требуется техническое обслуживание.');
        }

        lastPosition = {
            x: vehicle.position.x,
            z: vehicle.position.z,
            time: now
        };

        save();
    }

    function createPanel() {
        if (panel) return;

        panel = document.createElement('div');
        panel.id = 'brandov-transport-plus';

        panel.style.cssText = `
            position:fixed;
            inset:10% 7%;
            z-index:10002;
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

    function render() {
        if (!panel || panel.style.display === 'none') return;

        const data = getCurrentVehicleData();

        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center">
                <div>
                    <h2 style="margin:0">АВТОСЕРВИС</h2>
                    <div style="color:#b8c5d5;margin-top:5px">
                        Обслуживание транспорта
                    </div>
                </div>
                <button id="transport-close"
                    style="padding:9px 13px;border:0;border-radius:7px">
                    Закрыть
                </button>
            </div>

            ${data ? `
                <div style="padding:14px;margin:15px 0;background:#243145;border-radius:10px">
                    <b>Топливо:</b> ${data.fuel.toFixed(1)} / 100
                    <br><br>
                    <b>Состояние:</b> ${data.condition.toFixed(0)}%
                    <br><br>
                    <b>Пробег:</b> ${Math.floor(data.totalDistance)} м
                    <br><br>
                    <b>Установленные улучшения:</b>
                    ${data.upgrades.length ? data.upgrades.join(', ') : 'Нет'}
                </div>

                <h3>Обслуживание</h3>

                <button id="transport-fuel"
                    style="padding:10px;margin:5px;border:0;border-radius:7px">
                    Заправить на 25 л
                </button>

                <button id="transport-repair"
                    style="padding:10px;margin:5px;border:0;border-radius:7px">
                    Ремонтировать
                </button>

                <h3>Улучшения</h3>

                <button data-upgrade="engine">Двигатель — 12 000 ₽</button>
                <button data-upgrade="brakes">Тормоза — 7 000 ₽</button>
                <button data-upgrade="suspension">Подвеска — 9 000 ₽</button>
            ` : `
                <div style="padding:20px;background:#243145;border-radius:10px">
                    Для обслуживания необходимо находиться в автомобиле.
                </div>
            `}
        `;

        panel.querySelector('#transport-close')
            .addEventListener('click', close);

        if (!data) return;

        panel.querySelector('#transport-fuel')
            .addEventListener('click', () => refuel(25));

        panel.querySelector('#transport-repair')
            .addEventListener('click', repair);

        panel.querySelectorAll('[data-upgrade]').forEach(button => {
            button.style.cssText =
                'padding:9px;margin:5px;border:0;border-radius:7px';

            button.addEventListener('click', () => {
                upgrade(button.dataset.upgrade);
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
        getCurrentVehicleData,
        getState: () => JSON.parse(JSON.stringify(state)),
        getConfig: () => ({ ...CONFIG })
    };

    install();
})();
