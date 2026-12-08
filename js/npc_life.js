
(function () {
    'use strict';

    if (window.BrandovNPCLife) return;

    const CONFIG = {
        interactionDistance: 8,
        interactionKey: 'g',
        dayLengthMinutes: 24,
        activeHoursStart: 6,
        activeHoursEnd: 23
    };

    const DIALOGUES = {
        citizen: [
            'Здравствуйте! Хорошего вам дня.',
            'В городе сегодня довольно оживлённо.',
            'Вы давно здесь живёте?',
            'Надеюсь, город станет ещё лучше.'
        ],
        worker: [
            'Сегодня у меня много работы.',
            'Работаю здесь уже несколько игровых дней.',
            'В городе постоянно что-то строят.'
        ],
        merchant: [
            'Добро пожаловать! Загляните в наши магазины.',
            'Торговля в городе постепенно развивается.',
            'Если ищете товары, посмотрите на местном рынке.'
        ],
        police: [
            'Следите за порядком на улицах.',
            'Наша задача — безопасность жителей.',
            'Пожалуйста, соблюдайте правила города.'
        ],
        doctor: [
            'Берегите себя и своё здоровье.',
            'В медицинском центре всегда готовы помочь.',
            'Сегодня в городе спокойная обстановка.'
        ],
        government: [
            'Город развивается благодаря своим жителям.',
            'Вопросы благоустройства сейчас особенно важны.',
            'Государственные учреждения работают ежедневно.'
        ]
    };

    let installed = false;
    let panel = null;
    let nearestCitizen = null;
    let currentDialogueIndex = 0;
    let citizens = [];
    let lastScan = 0;
    let gameClock = 8 * 60;

    function getPlayer() {
        return typeof player !== 'undefined' ? player : null;
    }

    function getCitizenList() {
        if (
            window.BrandovNPC &&
            typeof window.BrandovNPC.getCitizens === 'function'
        ) {
            return window.BrandovNPC.getCitizens() || [];
        }

        if (typeof npcs !== 'undefined' && Array.isArray(npcs)) {
            return npcs;
        }

        return [];
    }

    function getCitizenPosition(citizen) {
        if (!citizen || !citizen.position) return null;
        return citizen.position;
    }

    function distanceBetween(a, b) {
        const dx = a.x - b.x;
        const dz = a.z - b.z;

        return Math.sqrt(dx * dx + dz * dz);
    }

    function getCitizenRole(citizen) {
        const data = citizen.userData || {};
        const role = String(
            data.role ||
            data.profession ||
            citizen.role ||
            'citizen'
        ).toLowerCase();

        if (role.includes('торг') || role.includes('merchant')) return 'merchant';
        if (role.includes('полиц') || role.includes('police')) return 'police';
        if (role.includes('врач') || role.includes('doctor')) return 'doctor';
        if (
            role.includes('государ') ||
            role.includes('чинов') ||
            role.includes('government')
        ) return 'government';

        if (
            role.includes('рабоч') ||
            role.includes('строител') ||
            role.includes('worker')
        ) return 'worker';

        return 'citizen';
    }

    function getCitizenName(citizen, index) {
        const data = citizen.userData || {};

        return data.name ||
            citizen.name ||
            'Житель №' + (index + 1);
    }

    function getDialogue(citizen) {
        const role = getCitizenRole(citizen);
        const lines = DIALOGUES[role] || DIALOGUES.citizen;

        const line = lines[
            Math.floor(Math.random() * lines.length)
        ];

        return line;
    }

    function createPanel() {
        if (panel) return;

        panel = document.createElement('div');

        panel.id = 'brandov-npc-dialogue';

        panel.style.cssText = `
            position:fixed;
            left:50%;
            bottom:25px;
            transform:translateX(-50%);
            width:min(440px, calc(100% - 30px));
            background:rgba(15,20,29,.96);
            color:#fff;
            border:1px solid rgba(255,255,255,.2);
            border-radius:14px;
            padding:16px;
            z-index:9998;
            display:none;
            box-shadow:0 12px 40px rgba(0,0,0,.4);
            font-family:Arial,sans-serif;
        `;

        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;gap:12px">
                <div>
                    <div id="brandov-npc-name"
                        style="font-size:17px;font-weight:bold">
                        Житель
                    </div>
                    <div id="brandov-npc-role"
                        style="font-size:12px;color:#aab7ca;margin-top:4px">
                        Горожанин
                    </div>
                </div>
                <button id="brandov-npc-close"
                    style="border:0;background:#303b4b;color:white;
                    border-radius:8px;padding:5px 10px;cursor:pointer">
                    ✕
                </button>
            </div>

            <div id="brandov-npc-text"
                style="font-size:14px;line-height:1.5;margin:16px 0">
                Здравствуйте!
            </div>

            <button id="brandov-npc-next"
                style="width:100%;padding:11px;border:0;
                border-radius:9px;background:#d7ad52;
                color:#171717;font-weight:bold;cursor:pointer">
                Продолжить разговор
            </button>
        `;

        document.body.appendChild(panel);

        document.getElementById('brandov-npc-close')
            .addEventListener('click', closeDialogue);

        document.getElementById('brandov-npc-next')
            .addEventListener('click', nextDialogue);
    }

    function openDialogue(citizen) {
        if (!citizen) return;

        nearestCitizen = citizen;
        currentDialogueIndex = 0;

        createPanel();

        const citizensNow = getCitizenList();
        const index = citizensNow.indexOf(citizen);

        const name = getCitizenName(citizen, Math.max(0, index));
        const role = getCitizenRole(citizen);

        document.getElementById('brandov-npc-name').textContent = name;
        document.getElementById('brandov-npc-role').textContent =
            role.toUpperCase();

        document.getElementById('brandov-npc-text').textContent =
            getDialogue(citizen);

        panel.style.display = 'block';
    }

    function nextDialogue() {
        if (!nearestCitizen) return;

        currentDialogueIndex++;

        const text = getDialogue(nearestCitizen);

        document.getElementById('brandov-npc-text').textContent = text;
    }

    function closeDialogue() {
        if (panel) panel.style.display = 'none';
        nearestCitizen = null;
    }

    function findNearestCitizen() {
        const p = getPlayer();
        if (!p || !p.position) return null;

        const list = getCitizenList();

        let nearest = null;
        let nearestDistance = CONFIG.interactionDistance;

        list.forEach(citizen => {
            const pos = getCitizenPosition(citizen);
            if (!pos) return;

            const distance = distanceBetween(p.position, pos);

            if (distance < nearestDistance) {
                nearest = citizen;
                nearestDistance = distance;
            }
        });

        return nearest;
    }

    function showInteractionHint(citizen) {
        if (!citizen) {
            document.body.style.cursor = '';
            return;
        }

        document.body.style.cursor = 'pointer';
    }

    function onKeyDown(event) {
        if (
            event.target.matches('input, textarea, select') ||
            event.repeat
        ) return;

        if (event.key.toLowerCase() !== CONFIG.interactionKey) {
            return;
        }

        if (panel && panel.style.display === 'block') {
            nextDialogue();
            return;
        }

        const citizen = findNearestCitizen();

        if (citizen) {
            openDialogue(citizen);
        }
    }

    function updateClock(delta) {
        // Один игровой час проходит примерно за одну реальную минуту.
        gameClock += delta;

        if (gameClock >= 24 * 60) {
            gameClock = 0;
        }
    }

    function getTimeString() {
        const hours = Math.floor(gameClock / 60) % 24;
        const minutes = Math.floor(gameClock % 60);

        return String(hours).padStart(2, '0') +
            ':' +
            String(minutes).padStart(2, '0');
    }

    function getScheduleState() {
        const hour = Math.floor(gameClock / 60);

        if (hour < CONFIG.activeHoursStart) return 'sleep';
        if (hour >= CONFIG.activeHoursEnd) return 'rest';

        return 'active';
    }

    function scanNearby() {
        const citizen = findNearestCitizen();

        showInteractionHint(citizen);
    }

    function loop(timestamp) {
        if (!installed) return;

        if (!lastScan) lastScan = timestamp;

        const delta = Math.min(
            (timestamp - lastScan) / 1000,
            0.1
        );

        updateClock(delta);

        if (timestamp - lastScan > 250) {
            scanNearby();
            lastScan = timestamp;
        }

        requestAnimationFrame(loop);
    }

    function install() {
        if (installed) return;

        installed = true;

        createPanel();

        document.addEventListener('keydown', onKeyDown);

        requestAnimationFrame(loop);

        console.log('Brandov NPC Life installed');
    }

    window.BrandovNPCLife = {
        install,
        openDialogue,
        closeDialogue,
        getTime: getTimeString,
        getScheduleState,
        getNearestCitizen: findNearestCitizen,
        getConfig: () => ({ ...CONFIG })
    };

    install();
})();
