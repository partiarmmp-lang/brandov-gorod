
(function () {
    'use strict';

    if (window.BrandovInteraction) return;

    const CONFIG = {
        distance: 9,
        key: 'f',
        scanInterval: 180,
        buildingDistance: 12,
        objectDistance: 9
    };

    let installed = false;
    let nearest = null;
    let hint = null;
    let lastScan = 0;

    function playerObject() {
        return typeof player !== 'undefined' ? player : null;
    }

    function getPosition(object) {
        return object && object.position ? object.position : null;
    }

    function distance(a, b) {
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        return Math.sqrt(dx * dx + dz * dz);
    }

    function getBuildings() {
        return typeof buildings !== 'undefined' && Array.isArray(buildings)
            ? buildings
            : [];
    }

    function getNPCs() {
        if (
            window.BrandovNPC &&
            typeof window.BrandovNPC.getCitizens === 'function'
        ) {
            return window.BrandovNPC.getCitizens() || [];
        }

        return typeof npcs !== 'undefined' && Array.isArray(npcs)
            ? npcs
            : [];
    }

    function getWorldPosition(object) {
        if (
            object &&
            typeof THREE !== 'undefined' &&
            object.getWorldPosition
        ) {
            return object.getWorldPosition(new THREE.Vector3());
        }

        return getPosition(object);
    }

    function getBuildingDistance(building, playerPosition) {
        if (
            !building ||
            !building.geometry ||
            typeof THREE === 'undefined'
        ) {
            const pos = getWorldPosition(building);
            return pos ? distance(playerPosition, pos) : Infinity;
        }

        building.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(building);

        if (bounds.isEmpty()) return Infinity;

        const x = Math.max(
            bounds.min.x,
            Math.min(bounds.max.x, playerPosition.x)
        );

        const z = Math.max(
            bounds.min.z,
            Math.min(bounds.max.z, playerPosition.z)
        );

        return Math.sqrt(
            Math.pow(playerPosition.x - x, 2) +
            Math.pow(playerPosition.z - z, 2)
        );
    }

    function createHint() {
        if (hint) return;

        hint = document.createElement('div');
        hint.id = 'brandov-interaction-hint';

        hint.style.cssText = `
            position:fixed;
            left:50%;
            bottom:100px;
            transform:translateX(-50%);
            z-index:9997;
            display:none;
            padding:11px 18px;
            max-width:90%;
            background:rgba(15,20,29,.95);
            color:white;
            border:1px solid rgba(255,255,255,.2);
            border-radius:10px;
            font:14px Arial,sans-serif;
            text-align:center;
            pointer-events:none;
            box-shadow:0 5px 20px rgba(0,0,0,.3);
        `;

        document.body.appendChild(hint);
    }

    function showHint(text) {
        createHint();
        hint.textContent = text;
        hint.style.display = 'block';
    }

    function hideHint() {
        if (hint) hint.style.display = 'none';
    }

    function addTarget(type, object, name, d, result) {
        if (!object || !Number.isFinite(d)) return result;

        if (d >= result.distance) return result;

        return {
            type,
            object,
            name,
            distance: d
        };
    }

    function findNearest() {
        const p = playerObject();
        const pp = getPosition(p);

        if (!pp) return null;

        let result = {
            type: null,
            object: null,
            name: '',
            distance: CONFIG.distance
        };

        // Жители.
        getNPCs().forEach((object, index) => {
            if (!object || object.visible === false) return;

            const pos = getWorldPosition(object);
            if (!pos) return;

            const d = distance(pp, pos);

            const name =
                object.userData?.name ||
                object.name ||
                `Житель ${index + 1}`;

            result = addTarget(
                'npc',
                object,
                name,
                d,
                result
            );
        });

        // Здания: расстояние считается до ближайшей стены,
        // а не до центральной точки здания.
        getBuildings().forEach((object, index) => {
            if (!object || object.visible === false) return;

            const d = getBuildingDistance(object, pp);

            const name =
                object.userData?.name ||
                object.name ||
                `Здание ${index + 1}`;

            if (d <= CONFIG.buildingDistance) {
                result = addTarget(
                    'building',
                    object,
                    name,
                    d,
                    result
                );
            }
        });

        // Объекты, которым разработчики назначили interactable.
        if (
            typeof scene !== 'undefined' &&
            scene &&
            typeof THREE !== 'undefined'
        ) {
            scene.traverse(object => {
                if (!object.userData?.interactable) return;
                if (object.visible === false) return;

                const pos = getWorldPosition(object);
                if (!pos) return;

                const d = distance(pp, pos);

                const name =
                    object.userData.interactionName ||
                    object.name ||
                    'Объект';

                if (d <= CONFIG.objectDistance) {
                    result = addTarget(
                        'object',
                        object,
                        name,
                        d,
                        result
                    );
                }
            });
        }

        return result.type ? result : null;
    }

    function notify(message) {
        if (typeof showToast === 'function') {
            showToast(message);
            return;
        }

        showHint(message);

        setTimeout(hideHint, 2200);
    }

    function interactWithNPC(target) {
        if (
            window.BrandovNPCLife &&
            typeof window.BrandovNPCLife.openDialogue === 'function'
        ) {
            window.BrandovNPCLife.openDialogue(target.object);
            return;
        }

        notify('Житель пока не готов к разговору.');
    }

    function interactWithBuilding(target) {
        const object = target.object;

        if (typeof enterBuildingInterior === 'function') {
            try {
                enterBuildingInterior(object);
                return;
            } catch (error) {
                console.warn('Brandov: ошибка входа в здание', error);
            }
        }

        if (typeof interact === 'function') {
            try {
                interact();
                return;
            } catch (error) {
                console.warn('Brandov: ошибка старого взаимодействия', error);
            }
        }

        notify('Вход в это здание пока недоступен.');
    }

    function interactWithObject(target) {
        const object = target.object;
        const action = object.userData.interactionAction;

        if (typeof action === 'function') {
            try {
                action(object);
            } catch (error) {
                console.error('Brandov: ошибка действия объекта', error);
                notify('Не удалось выполнить действие.');
            }

            return;
        }

        notify(
            object.userData.interactionMessage ||
            'Вы взаимодействовали с объектом.'
        );
    }

    function interact() {
        // Обновляем цель непосредственно перед действием.
        nearest = findNearest();

        if (!nearest) {
            notify('Рядом нет объектов для взаимодействия.');
            return false;
        }

        if (nearest.type === 'npc') {
            interactWithNPC(nearest);
        } else if (nearest.type === 'building') {
            interactWithBuilding(nearest);
        } else if (nearest.type === 'object') {
            interactWithObject(nearest);
        }

        return true;
    }

    function onKeyDown(event) {
        if (event.repeat) return;

        if (
            event.target &&
            event.target.matches &&
            event.target.matches('input,textarea,select')
        ) {
            return;
        }

        if (
            event.key &&
            event.key.toLowerCase() === CONFIG.key
        ) {
            interact();
        }
    }

    function scan() {
        nearest = findNearest();

        if (!nearest) {
            hideHint();
            return;
        }

        const labels = {
            npc: 'Поговорить',
            building: 'Войти',
            object: 'Взаимодействовать'
        };

        showHint(
            `${labels[nearest.type]}: ${nearest.name} [F]`
        );
    }

    function connectMobileButton() {
        const button = document.getElementById('btn-action');

        if (!button || button.dataset.brandovInteraction === '1') {
            return;
        }

        button.dataset.brandovInteraction = '1';

        button.addEventListener('click', function (event) {
            const target = findNearest();

            // Если рядом есть цель для новой системы,
            // используем её вместо старого обработчика кнопки.
            if (target) {
                event.preventDefault();
                event.stopImmediatePropagation();
                interact();
            }
        }, true);
    }

    function loop(timestamp) {
        if (!installed) return;

        if (timestamp - lastScan >= CONFIG.scanInterval) {
            scan();
            lastScan = timestamp;
        }

        requestAnimationFrame(loop);
    }

    function install() {
        if (installed) return;

        installed = true;

        createHint();

        document.addEventListener('keydown', onKeyDown);

        connectMobileButton();

        requestAnimationFrame(loop);

        console.log('Brandov Interaction installed');
    }

    window.BrandovInteraction = {
        install,
        interact,
        scan,

        getNearest: function () {
            return nearest;
        },

        getConfig: function () {
            return { ...CONFIG };
        },

        setDistance: function (value) {
            CONFIG.distance = Math.max(
                2,
                Math.min(30, Number(value) || 9)
            );
        }
    };

    install();
})();
