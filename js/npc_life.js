
(function () {
    'use strict';

    if (window.BrandovNPCLife) return;

    const CONFIG = {
        interactionDistance: 8,
        interactionKey: 'g',

        // Полные игровые сутки проходят за 24 реальные минуты.
        dayLengthMinutes: 24,

        activeHoursStart: 6,
        activeHoursEnd: 23,

        scanInterval: 250,
        saveInterval: 30000,
        storageKey: 'brandov_npc_life_v2'
    };

    const ROLE_NAMES = {
        citizen: 'Горожанин',
        worker: 'Рабочий',
        merchant: 'Предприниматель',
        police: 'Полицейский',
        doctor: 'Врач',
        government: 'Государственный служащий',
        teacher: 'Преподаватель',
        priest: 'Священнослужитель',
        soldier: 'Военнослужащий'
    };

    const DIALOGUES = {
        citizen: [
            'Здравствуйте! Хорошего вам дня.',
            'В городе сегодня довольно оживлённо.',
            'Надеюсь, город станет ещё лучше.',
            'На улицах стало больше людей.',
            'Интересно, какие изменения ждут наш город?',
            'Хорошая погода сегодня.'
        ],

        worker: [
            'Сегодня у меня много работы.',
            'Работаю здесь уже несколько игровых дней.',
            'В городе постоянно что-то строят.',
            'Надеюсь, дороги скоро приведут в порядок.',
            'После смены хочу немного отдохнуть.'
        ],

        merchant: [
            'Добро пожаловать! Загляните в наши магазины.',
            'Торговля в городе постепенно развивается.',
            'Покупатели сегодня довольно активны.',
            'Для бизнеса важны хорошие дороги.',
            'Надеюсь, налоги в этом году не вырастут.'
        ],

        police: [
            'Следите за порядком на улицах.',
            'Наша задача — безопасность жителей.',
            'Пожалуйста, соблюдайте правила города.',
            'Мы патрулируем район.',
            'Если возникнет проблема, обращайтесь в отделение.'
        ],

        doctor: [
            'Берегите себя и своё здоровье.',
            'В медицинском центре всегда готовы помочь.',
            'Не забывайте отдыхать.',
            'Сегодня в городе спокойная обстановка.',
            'Здоровье жителей — наша главная забота.'
        ],

        government: [
            'Город развивается благодаря своим жителям.',
            'Вопросы благоустройства сейчас особенно важны.',
            'Государственные учреждения работают ежедневно.',
            'Бюджет города должен расходоваться разумно.',
            'Жители вправе обращаться с предложениями.'
        ],

        teacher: [
            'Образование — основа развития общества.',
            'Сегодня у нас много занятий.',
            'Учёба требует терпения и дисциплины.',
            'В городе нужны хорошие образовательные учреждения.'
        ],

        priest: [
            'Мир вам. Желаю вам помощи Божией.',
            'Храм открыт для всех желающих помолиться.',
            'Доброта и милосердие важны в жизни каждого человека.',
            'Пусть в вашем доме будут мир и благополучие.'
        ],

        soldier: [
            'Несём службу и охраняем безопасность страны.',
            'Военная дисциплина требует ответственности.',
            'Ситуация в стране остаётся под наблюдением.',
            'Каждый военнослужащий отвечает за свой участок.'
        ]
    };

    let installed = false;
    let panel = null;
    let nearestCitizen = null;
    let currentDialogueIndex = 0;
    let lastScan = 0;
    let lastSave = 0;

    // 08:00 в начале новой игровой сессии.
    let gameClock = 8 * 60;

    const citizenStates = new Map();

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
        return citizen && citizen.position
            ? citizen.position
            : null;
    }

    function distanceBetween(a, b) {
        const dx = a.x - b.x;
        const dz = a.z - b.z;

        return Math.sqrt(dx * dx + dz * dz);
    }

    function getRole(citizen) {
        const data = citizen.userData || {};

        const role = String(
            data.role ||
            data.profession ||
            citizen.role ||
            'citizen'
        ).toLowerCase();

        if (role.includes('торг') || role.includes('merchant')) {
            return 'merchant';
        }

        if (role.includes('полиц') || role.includes('police')) {
            return 'police';
        }

        if (role.includes('врач') || role.includes('doctor')) {
            return 'doctor';
        }

        if (
            role.includes('государ') ||
            role.includes('чинов') ||
            role.includes('government')
        ) {
            return 'government';
        }

        if (
            role.includes('рабоч') ||
            role.includes('строител') ||
            role.includes('worker')
        ) {
            return 'worker';
        }

        if (role.includes('учител') || role.includes('teacher')) {
            return 'teacher';
        }

        if (
            role.includes('свящ') ||
            role.includes('священ') ||
            role.includes('priest')
        ) {
            return 'priest';
        }

        if (
            role.includes('военн') ||
            role.includes('солдат') ||
            role.includes('soldier')
        ) {
            return 'soldier';
        }

        return 'citizen';
    }

    function getCitizenName(citizen, index) {
        const data = citizen.userData || {};

        return data.name ||
            citizen.name ||
            'Житель №' + (index + 1);
    }

    function getCitizenId(citizen, index) {
        const data = citizen.userData || {};

        return String(
            data.id ||
            citizen.uuid ||
            citizen.id ||
            getCitizenName(citizen, index)
        );
    }

    function getState(citizen, index) {
        const id = getCitizenId(citizen, index);

        if (!citizenStates.has(id)) {
            citizenStates.set(id, {
                id,
                mood: 70,
                energy: 85,
                hunger: 20,
                social: 60,
                lastInteraction: 0,
                conversations: 0
            });
        }

        return citizenStates.get(id);
    }

    function getMoodLabel(mood) {
        if (mood >= 80) return 'Отличное';
        if (mood >= 60) return 'Хорошее';
        if (mood >= 40) return 'Обычное';
        if (mood >= 20) return 'Плохое';

        return 'Очень плохое';
    }

    function getDialogue(citizen) {
        const role = getRole(citizen);
        const lines = DIALOGUES[role] || DIALOGUES.citizen;

        const index = Math.floor(Math.random() * lines.length);

        return lines[index];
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
            width:min(440px,calc(100% - 30px));
            background:rgba(15,20,29,.97);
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
            <div style="
                display:flex;
                justify-content:space-between;
                gap:12px;
                align-items:flex-start
            ">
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
                    style="
                        border:0;
                        background:#303b4b;
                        color:white;
                        border-radius:8px;
                        padding:5px 10px;
                        cursor:pointer
                    ">✕</button>
            </div>

            <div id="brandov-npc-mood"
                style="font-size:12px;color:#d7ad52;margin-top:12px">
                Настроение: Хорошее
            </div>

            <div id="brandov-npc-text"
                style="font-size:14px;line-height:1.5;margin:14px 0">
                Здравствуйте!
            </div>

            <button id="brandov-npc-next"
                style="
                    width:100%;
                    padding:11px;
                    border:0;
                    border-radius:9px;
                    background:#d7ad52;
                    color:#171717;
                    font-weight:bold;
                    cursor:pointer
                ">Продолжить разговор</button>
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

        createPanel();

        const list = getCitizenList();
        const index = list.indexOf(citizen);
        const safeIndex = Math.max(0, index);

        const name = getCitizenName(citizen, safeIndex);
        const role = getRole(citizen);
        const state = getState(citizen, safeIndex);

        state.conversations++;
        state.lastInteraction = Date.now();
        state.social = Math.min(100, state.social + 5);
        state.mood = Math.min(100, state.mood + 2);

        document.getElementById('brandov-npc-name').textContent = name;

        document.getElementById('brandov-npc-role').textContent =
            ROLE_NAMES[role] || ROLE_NAMES.citizen;

        document.getElementById('brandov-npc-mood').textContent =
            'Настроение: ' + getMoodLabel(state.mood);

        document.getElementById('brandov-npc-text').textContent =
            getDialogue(citizen);

        panel.style.display = 'block';

        saveStates();
    }

    function nextDialogue() {
        if (!nearestCitizen) return;

        const list = getCitizenList();
        const index = list.indexOf(nearestCitizen);

        const state = getState(
            nearestCitizen,
            Math.max(0, index)
        );

        currentDialogueIndex++;

        document.getElementById('brandov-npc-text').textContent =
            getDialogue(nearestCitizen);

        document.getElementById('brandov-npc-mood').textContent =
            'Настроение: ' + getMoodLabel(state.mood);
    }

    function closeDialogue() {
        if (panel) {
            panel.style.display = 'none';
        }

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
        document.body.style.cursor = citizen ? 'pointer' : '';
    }

    function onKeyDown(event) {
        if (
            !event.key ||
            event.target.matches('input,textarea,select') ||
            event.repeat
        ) {
            return;
        }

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
        // 1440 игровых минут за 1440 реальных секунд.
        gameClock += delta;

        if (gameClock >= 24 * 60) {
            gameClock %= 24 * 60;
        }
    }

    function getTimeString() {
        const hours = Math.floor(gameClock / 60) % 24;
        const minutes = Math.floor(gameClock % 60);

        return (
            String(hours).padStart(2, '0') +
            ':' +
            String(minutes).padStart(2, '0')
        );
    }

    function getScheduleState() {
        const hour = Math.floor(gameClock / 60);

        if (hour < 6) return 'sleep';
        if (hour < 9) return 'morning';
        if (hour < 18) return 'work';
        if (hour < 23) return 'rest';

        return 'sleep';
    }

    function getCitizenSchedule(citizen) {
        const role = getRole(citizen);
        const hour = Math.floor(gameClock / 60);

        if (hour < 6 || hour >= 23) {
            return 'sleep';
        }

        if (hour >= 6 && hour < 9) {
            return 'morning';
        }

        if (hour >= 9 && hour < 18) {
            if (role === 'citizen') return 'daily_activity';
            return 'work';
        }

        return 'rest';
    }

    function updateCitizenNeeds(delta) {
        const list = getCitizenList();

        list.forEach((citizen, index) => {
            const state = getState(citizen, index);
            const schedule = getCitizenSchedule(citizen);

            state.hunger = Math.min(
                100,
                state.hunger + delta * 0.015
            );

            if (schedule === 'sleep') {
                state.energy = Math.min(
                    100,
                    state.energy + delta * 0.05
                );
            } else {
                state.energy = Math.max(
                    0,
                    state.energy - delta * 0.008
                );
            }

            if (state.hunger > 80) {
                state.mood = Math.max(
                    0,
                    state.mood - delta * 0.01
                );
            }

            if (state.energy < 15) {
                state.mood = Math.max(
                    0,
                    state.mood - delta * 0.01
                );
            }

            // Данные доступны другим игровым модулям.
            citizen.userData = citizen.userData || {};

            citizen.userData.life = {
                mood: Math.round(state.mood),
                energy: Math.round(state.energy),
                hunger: Math.round(state.hunger),
                social: Math.round(state.social),
                schedule
            };
        });
    }

    function saveStates() {
        try {
            const data = {
                gameClock,
                citizens: Array.from(citizenStates.entries())
            };

            localStorage.setItem(
                CONFIG.storageKey,
                JSON.stringify(data)
            );
        } catch (error) {
            console.warn('NPC Life: не удалось сохранить данные', error);
        }
    }

    function loadStates() {
        try {
            const raw = localStorage.getItem(CONFIG.storageKey);

            if (!raw) return;

            const data = JSON.parse(raw);

            if (typeof data.gameClock === 'number') {
                gameClock = data.gameClock;
            }

            if (Array.isArray(data.citizens)) {
                data.citizens.forEach(entry => {
                    if (
                        Array.isArray(entry) &&
                        entry.length === 2 &&
                        entry[1] &&
                        typeof entry[1] === 'object'
                    ) {
                        citizenStates.set(entry[0], entry[1]);
                    }
                });
            }
        } catch (error) {
            console.warn('NPC Life: ошибка загрузки данных', error);
        }
    }

    function scanNearby() {
        const citizen = findNearestCitizen();

        showInteractionHint(citizen);
    }

    function loop(timestamp) {
        if (!installed) return;

        if (!lastScan) {
            lastScan = timestamp;
        }

        const delta = Math.min(
            (timestamp - lastScan) / 1000,
            0.1
        );

        updateClock(delta);
        updateCitizenNeeds(delta);

        if (timestamp - lastScan >= CONFIG.scanInterval) {
            scanNearby();
            lastScan = timestamp;
        }

        if (timestamp - lastSave >= CONFIG.saveInterval) {
            saveStates();
            lastSave = timestamp;
        }

        requestAnimationFrame(loop);
    }

    function install() {
        if (installed) return;

        installed = true;

        loadStates();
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
        getCitizenSchedule,
        getNearestCitizen: findNearestCitizen,

        getCitizenState: function (citizen) {
            if (!citizen) return null;

            const index = getCitizenList().indexOf(citizen);

            return {
                ...getState(citizen, Math.max(0, index))
            };
        },

        getConfig: function () {
            return { ...CONFIG };
        },

        save: saveStates
    };

    install();
})();
