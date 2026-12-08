
(function () {
    'use strict';

    if (window.BrandovInteraction) return;

    const CONFIG = {
        distance: 9,
        key: 'f',
        scanInterval: 250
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
        if (window.BrandovNPC && typeof BrandovNPC.getCitizens === 'function') {
            return BrandovNPC.getCitizens() || [];
        }

        return typeof npcs !== 'undefined' && Array.isArray(npcs) ? npcs : [];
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
            background:rgba(15,20,29,.94);
            color:white;
            border:1px solid rgba(255,255,255,.2);
            border-radius:10px;
            font:14px Arial,sans-serif;
            text-align:center;
            pointer-events:none;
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

    function findNearest() {
        const p = playerObject();
        const pp = getPosition(p);

        if (!pp) return null;

        let result = null;
        let bestDistance = CONFIG.distance;

        getNPCs().forEach((object, index) => {
            const pos = getPosition(object);
            if (!pos) return;

            const d = distance(pp, pos);

            if (d < bestDistance) {
                bestDistance = d;
                result = {
                    type: 'npc',
                    object,
                    distance: d,
                    name: object.userData?.name || object.name || `Житель ${index + 1}`
                };
            }
        });

        getBuildings().forEach((object, index) => {
            const pos = getPosition(object);
            if (!pos) return;

            const d = distance(pp, pos);

            if (d < bestDistance) {
                bestDistance = d;
                result = {
                    type: 'building',
                    object,
                    distance: d,
                    name: object.userData?.name || object.name || `Здание ${index + 1}`
                };
            }
        });

        if (
            typeof scene !== 'undefined' &&
            scene &&
            typeof THREE !== 'undefined'
        ) {
            scene.traverse(object => {
                if (!object.userData?.interactable) return;
                if (!object.position) return;

                const d = distance(pp, object.getWorldPosition
                    ? object.getWorldPosition(new THREE.Vector3())
                    : object.position);

                if (d < bestDistance) {
                    bestDistance = d;
                    result = {
                        type: 'object',
                        object,
                        distance: d,
                        name: object.userData.interactionName || 'Объект'
                    };
                }
            });
        }

        return result;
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
            typeof BrandovNPCLife.openDialogue === 'function'
        ) {
            BrandovNPCLife.openDialogue(target.object);
            return;
        }

        notify('Житель пока не готов к разговору.');
    }

    function interactWithBuilding(target) {
        const object = target.object;

        if (
            typeof enterBuildingInterior === 'function'
        ) {
            try {
                enterBuildingInterior(object);
                return;
            } catch (error) {
                console.warn('Interior interaction:', error);
            }
        }

        if (typeof interact === 'function') {
            try {
                interact();
                return;
            } catch (error) {
                console.warn('Legacy interaction:', error);
            }
        }

        notify('Вход в это здание пока недоступен.');
    }

    function interactWithObject(target) {
        const object = target.object;
        const action = object.userData.interactionAction;

        if (typeof action === 'function') {
            action(object);
            return;
        }

        notify(object.userData.interactionMessage || 'Вы взаимодействовали с объектом.');
    }

    function interact() {
        if (!nearest) {
            notify('Рядом нет объектов для взаимодействия.');
            return;
        }

        if (nearest.type === 'npc') {
            interactWithNPC(nearest);
        } else if (nearest.type === 'building') {
            interactWithBuilding(nearest);
        } else if (nearest.type === 'object') {
            interactWithObject(nearest);
        }
    }

    function onKeyDown(event) {
        if (event.repeat) return;

        if (
            event.target &&
            event.target.matches &&
            event.target.matches('input, textarea, select')
        ) return;

        if (event.key.toLowerCase() === CONFIG.key) {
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

        requestAnimationFrame(loop);

        console.log('Brandov Interaction installed');
    }

    window.BrandovInteraction = {
        install,
        interact,
        scan,
        getNearest: () => nearest,
        getConfig: () => ({ ...CONFIG })
    };

    install();
})();
