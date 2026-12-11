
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

    const ROOM_SIZE = 40;

    let state = {
        rooms: {},
        selectedRoom: null
    };

    let panel = null;
    let installed = false;
    let decoratedRoom = null;

    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

            if (saved && typeof saved === 'object') {
                state = {
                    rooms: saved.rooms || {},
                    selectedRoom: saved.selectedRoom || null
                };
            }
        } catch (error) {
            console.warn('Interior save error:', error);
        }
    }

    function save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            return true;
        } catch (error) {
            console.warn('Interior save error:', error);
            notify('Не удалось сохранить интерьер.');
            return false;
        }
    }

    function notify(message) {
        if (typeof showToast === 'function') {
            showToast(message);
        }
    }

    function wallet() {
        if (
            window.BrandovProfessions &&
            typeof window.BrandovProfessions.getState === 'function'
        ) {
            return Number(
                window.BrandovProfessions.getState().wallet
            ) || 0;
        }

        return 0;
    }

    function transfer(amount) {
        if (
            !window.BrandovProfessions ||
            typeof window.BrandovProfessions.addMoney !== 'function'
        ) {
            notify('Кошелёк профессий не подключён.');
            return false;
        }

        if (wallet() < amount) {
            notify('Недостаточно средств.');
            return false;
        }

        window.BrandovProfessions.addMoney(-amount);
        return true;
    }

    function roomKey(building) {
        if (!building) return 'personal_room';

        if (typeof building === 'string') {
            return building;
        }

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
        key = key || 'personal_room';

        if (!state.rooms[key]) {
            state.rooms[key] = {
                name: key,
                level: 1,
                furniture: [],
                renovation: 0,
                security: false,
                dailyCost: 0
            };
        }

        return state.rooms[key];
    }

    function getFurniture(id) {
        return FURNITURE.find(item => item.id === id);
    }

    function getFurnitureList(room) {
        return (room.furniture || [])
            .map(getFurniture)
            .filter(Boolean);
    }

    function buyFurniture(id) {
        if (!state.selectedRoom) {
            notify('Сначала выберите помещение.');
            return false;
        }

        const item = getFurniture(id);

        if (!item) return false;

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

        if (isInsideInterior()) {
            decorateCurrentInterior(true);
        }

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
        room.renovation++;

        save();
        render();

        if (isInsideInterior()) {
            decorateCurrentInterior(true);
        }

        notify('Уровень помещения повышен.');

        return true;
    }

    function calculateDailyCost(room) {
        return 50 * room.furniture.length + room.level * 30;
    }

    function collectMaintenance() {
        if (!state.selectedRoom) return 0;

        const room = getRoom(state.selectedRoom);
        room.dailyCost = calculateDailyCost(room);

        save();

        return room.dailyCost;
    }

    function isInsideInterior() {
        return (
            typeof isInsideInterior !== 'undefined' &&
            isInsideInterior === true
        );
    }

    function getThree() {
        return typeof THREE !== 'undefined' ? THREE : null;
    }

    function getInteriorGroup() {
        return typeof interiorGroup !== 'undefined'
            ? interiorGroup
            : null;
    }

    function makeMaterial(color, roughness) {
        const T = getThree();

        return new T.MeshStandardMaterial({
            color,
            roughness: roughness === undefined ? 0.8 : roughness
        });
    }

    function addBox(group, x, y, z, sx, sy, sz, color) {
        const T = getThree();

        const mesh = new T.Mesh(
            new T.BoxGeometry(sx, sy, sz),
            makeMaterial(color)
        );

        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        group.add(mesh);

        return mesh;
    }

    function addCylinder(group, x, y, z, radius, height, color) {
        const T = getThree();

        const mesh = new T.Mesh(
            new T.CylinderGeometry(radius, radius, height, 12),
            makeMaterial(color)
        );

        mesh.position.set(x, y, z);
        mesh.castShadow = true;

        group.add(mesh);

        return mesh;
    }

    function addFurniture(group, id, index) {
        const T = getThree();

        const positions = [
            [-12, 0],
            [0, -12],
            [12, 0],
            [0, 12],
            [-12, -12],
            [12, -12],
            [-12, 12],
            [12, 12],
            [0, 0]
        ];

        const pos = positions[index % positions.length];
        const x = pos[0];
        const z = pos[1];

        if (id === 'sofa') {
            addBox(group, x, 1, z, 7, 1.8, 3, 0x73503e);
            addBox(group, x, 2, z - 1.1, 7, 2, 0x805b45);
            addBox(group, x - 2.8, 1.8, z, 1, 1.5, 3, 0x684532);
            addBox(group, x + 2.8, 1.8, z, 1, 1.5, 3, 0x684532);
        }

        if (id === 'table') {
            addBox(group, x, 1.5, z, 5, 0.35, 3, 0x79502c);

            [-2, 2].forEach(dx => {
                [-1, 1].forEach(dz => {
                    addBox(group, x + dx, 0.7, z + dz, 0.25, 1.4, 0.25, 0x55351e);
                });
            });
        }

        if (id === 'bed') {
            addBox(group, x, 0.7, z, 7, 1, 4, 0x68442d);
            addBox(group, x, 1.35, z, 6.7, 0.5, 3.8, 0xe7dfd1);
            addBox(group, x, 1.7, z - 1.25, 2, 0.4, 1, 0xffffff);
        }

        if (id === 'wardrobe') {
            addBox(group, x, 3, z, 3, 6, 2, 0x68442c);
            addBox(group, x - 0.7, 3, z + 1.05, 0.08, 5.5, 0x9b7650);
            addBox(group, x + 0.7, 3, z + 1.05, 0.08, 5.5, 0x9b7650);
        }

        if (id === 'lamp') {
            addCylinder(group, x, 2, z, 0.12, 4, 0x292929);
            addCylinder(group, x, 4.1, z, 0.65, 0.8, 0xffe6a1);
        }

        if (id === 'chandelier') {
            addCylinder(group, x, 7, z, 0.12, 2, 0x6a5631);
            addCylinder(group, x, 6, z, 1.3, 0.3, 0xffd77a);

            for (let i = 0; i < 4; i++) {
                const angle = i * Math.PI / 2;

                addCylinder(
                    group,
                    x + Math.cos(angle) * 1.1,
                    5.7,
                    z + Math.sin(angle) * 1.1,
                    0.2,
                    0.6,
                    0xfff0b5
                );
            }
        }

        if (id === 'plant') {
            addCylinder(group, x, 0.8, z, 0.7, 1.5, 0x80502d);

            const leaves = new T.Group();
            leaves.position.set(x, 2, z);

            for (let i = 0; i < 6; i++) {
                const leaf = new T.Mesh(
                    new T.SphereGeometry(0.8, 8, 8),
                    makeMaterial(0x34834a)
                );

                leaf.position.set(
                    Math.cos(i * Math.PI / 3) * 0.7,
                    Math.sin(i * Math.PI / 3) * 0.4,
                    Math.sin(i * Math.PI / 3) * 0.7
                );

                leaf.scale.set(0.8, 1.5, 0.8);
                leaves.add(leaf);
            }

            group.add(leaves);
        }

        if (id === 'painting') {
            const picture = addBox(
                group,
                x,
                4,
                z,
                3,
                2.2,
                0.2,
                0x8c633e
            );

            picture.rotation.y = Math.PI;
            addBox(group, x, 4, z + 0.13, 2.5, 1.7, 0.08, 0x356b83);
        }

        if (id === 'security') {
            addBox(group, x, 3, z, 0.8, 0.8, 0.8, 0x252a32);

            const light = new T.Mesh(
                new T.SphereGeometry(0.18, 8, 8),
                new T.MeshBasicMaterial({ color: 0xff3333 })
            );

            light.position.set(x, 3.5, z + 0.5);
            group.add(light);
        }
    }

    function clearDecorations(group) {
        const old = group.children.filter(
            object => object.userData &&
                object.userData.brandovFurniture
        );

        old.forEach(object => {
            group.remove(object);

            object.traverse(child => {
                if (child.geometry) child.geometry.dispose();

                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(material => material.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            });
        });
    }

    function decorateCurrentInterior(force) {
        const group = getInteriorGroup();
        const T = getThree();

        if (!group || !T) return false;

        if (
            !force &&
            decoratedRoom === state.selectedRoom
        ) {
            return true;
        }

        clearDecorations(group);

        const room = getRoom(state.selectedRoom);

        const furnitureGroup = new T.Group();
        furnitureGroup.name = 'BrandovRoomFurniture';
        furnitureGroup.userData.brandovFurniture = true;

        room.furniture.forEach((id, index) => {
            addFurniture(furnitureGroup, id, index);
        });

        furnitureGroup.userData.brandovFurniture = true;
        group.add(furnitureGroup);

        decoratedRoom = state.selectedRoom;

        return true;
    }

    function createPanel() {
        if (panel) return;

        panel = document.createElement('div');
        panel.id = 'brandov-interiors-plus';

        panel.style.cssText = `
            position:fixed;
            inset:5% 5%;
            z-index:10000;
            display:none;
            overflow:auto;
            box-sizing:border-box;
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

    function createButton(label, action, disabled) {
        const button = document.createElement('button');

        button.type = 'button';
        button.textContent = label;
        button.disabled = Boolean(disabled);

        button.style.cssText = `
            padding:10px 13px;
            margin:5px 5px 5px 0;
            border:0;
            border-radius:7px;
            background:${disabled ? '#596477' : '#d6b35f'};
            color:#172033;
            font-weight:bold;
            cursor:pointer;
        `;

        if (action && !disabled) {
            button.addEventListener('click', action);
        }

        return button;
    }

    function render() {
        if (!panel || panel.style.display === 'none') return;

        const room = getRoom(state.selectedRoom);
        const owned = getFurnitureList(room);

        panel.replaceChildren();

        const header = document.createElement('div');

        header.style.cssText = `
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:10px;
        `;

        const heading = document.createElement('h2');
        heading.textContent = 'УПРАВЛЕНИЕ ИНТЕРЬЕРОМ';

        const closeButton = createButton('Закрыть', close);

        header.append(heading, closeButton);
        panel.appendChild(header);

        const info = document.createElement('div');

        info.style.cssText = `
            margin:15px 0;
            padding:13px;
            background:#243145;
            border-radius:9px;
            line-height:1.9;
        `;

        info.textContent =
            'Помещение: ' + room.name +
            ' | Уровень: ' + room.level + ' / 5' +
            ' | Баланс: ' + wallet().toLocaleString('ru-RU') + ' ₽' +
            ' | Содержание: ' + calculateDailyCost(room) + ' ₽ за игровой день' +
            ' | Безопасность: ' +
            (room.security ? 'Установлена' : 'Не установлена');

        panel.appendChild(info);

        panel.appendChild(
            createButton(
                'Улучшить помещение — ' +
                (3000 * room.level).toLocaleString('ru-RU') + ' ₽',
                renovate,
                room.level >= 5
            )
        );

        const furnitureHeading = document.createElement('h3');
        furnitureHeading.textContent = 'Мебель и оборудование';

        panel.appendChild(furnitureHeading);

        FURNITURE.forEach(item => {
            const has = room.furniture.includes(item.id);

            const row = document.createElement('div');

            row.style.cssText = `
                display:flex;
                justify-content:space-between;
                align-items:center;
                gap:12px;
                padding:11px;
                margin:7px 0;
                background:#202b3b;
                border-radius:8px;
            `;

            const description = document.createElement('div');

            const name = document.createElement('b');
            name.textContent = item.name;

            const category = document.createElement('div');
            category.style.cssText = 'font-size:12px;color:#b8c5d5';
            category.textContent = item.category;

            description.append(name, category);

            const button = createButton(
                has ? 'Куплено' : item.price.toLocaleString('ru-RU') + ' ₽',
                () => buyFurniture(item.id),
                has
            );

            row.append(description, button);
            panel.appendChild(row);
        });

        const installedHeading = document.createElement('h3');
        installedHeading.textContent = 'Установлено в помещении';

        panel.appendChild(installedHeading);

        if (!owned.length) {
            const empty = document.createElement('div');
            empty.textContent = 'Пока помещение пустое.';
            panel.appendChild(empty);
        } else {
            owned.forEach(item => {
                const row = document.createElement('div');
                row.style.cssText =
                    'padding:8px;border-bottom:1px solid #435064';
                row.textContent = item.name;
                panel.appendChild(row);
            });
        }

        const note = document.createElement('p');

        note.style.cssText = 'color:#aebbd0;font-size:12px';
        note.textContent =
            'Приобретённые предметы размещаются в 3D-интерьере. ' +
            'Покупки сохраняются на этом устройстве.';

        panel.appendChild(note);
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

    function hookBuildingEntry() {
        if (
            typeof window.enterBuildingInterior !== 'function' ||
            window.enterBuildingInterior.__brandovWrapped
        ) {
            return;
        }

        const original = window.enterBuildingInterior;

        function wrapped(name) {
            original.apply(this, arguments);

            state.selectedRoom = roomKey(name);
            getRoom(state.selectedRoom);
            save();

            decoratedRoom = null;
            decorateCurrentInterior(true);
        }

        wrapped.__brandovWrapped = true;
        window.enterBuildingInterior = wrapped;
    }

    function install() {
        if (installed) return;

        installed = true;

        load();
        createPanel();
        hookBuildingEntry();

        console.log('Brandov Interiors Plus installed');
    }

    window.BrandovInteriorsPlus = {
        install,
        open,
        close,
        buyFurniture,
        renovate,
        collectMaintenance,

        decorate: decorateCurrentInterior,

        getRoom: function (key) {
            return JSON.parse(
                JSON.stringify(getRoom(key))
            );
        },

        getState: () => JSON.parse(JSON.stringify(state)),

        getFurniture: () => FURNITURE.map(item => ({ ...item })),

        reset: function () {
            localStorage.removeItem(STORAGE_KEY);

            state = {
                rooms: {},
                selectedRoom: null
            };

            decoratedRoom = null;
            render();
        }
    };

    install();
})();
