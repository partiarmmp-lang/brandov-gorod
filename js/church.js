
(function () {
    'use strict';

    if (window.BrandovChurchExpansion) return;

    const STORAGE_KEY = 'brandov_church_expansion_v1';

    const POSITIONS = [
        { id: 'parish_priest', name: 'Настоятель прихода', rank: 'priest' },
        { id: 'dean', name: 'Благочинный', rank: 'priest' },
        { id: 'monastery_head', name: 'Игумен монастыря', rank: 'hegumen' },
        { id: 'seminary_rector', name: 'Ректор семинарии', rank: 'archimandrite' },
        { id: 'diocesan_bishop', name: 'Епархиальный архиерей', rank: 'bishop' },
        { id: 'metropolitan', name: 'Митрополит', rank: 'metropolitan' },
        { id: 'synod_member', name: 'Член Священного синода', rank: 'bishop' },
        { id: 'patriarch', name: 'Предстоятель Церкви', rank: 'patriarch' }
    ];

    let state = {
        appointments: [],
        history: [],
        nextId: 1
    };

    let panel = null;
    let installed = false;

    function notify(message) {
        if (typeof showToast === 'function') {
            showToast(message);
        }
    }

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
            console.warn('Church expansion load error:', error);
        }

        if (!Array.isArray(state.appointments)) state.appointments = [];
        if (!Array.isArray(state.history)) state.history = [];
    }

    function save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            return true;
        } catch (error) {
            console.warn('Church expansion save error:', error);
            return false;
        }
    }

    function getChurch() {
        return window.BrandovChurch || null;
    }

    function getChurchState() {
        const church = getChurch();

        if (!church || typeof church.getState !== 'function') {
            return null;
        }

        return church.getState();
    }

    function getPlayerRank() {
        const data = getChurchState();

        if (!data || !data.player) return null;

        return data.player.rank;
    }

    function rankName(rank) {
        const church = getChurch();

        if (church && typeof church.getRanks === 'function') {
            const ranks = church.getRanks();

            if (ranks[rank]) return ranks[rank];
        }

        return rank;
    }

    function isAuthorized(position) {
        const rank = getPlayerRank();

        if (!rank) return false;

        const hierarchy = {
            lay: 0,
            seminarian: 1,
            reader: 2,
            subdeacon: 3,
            deacon: 4,
            priest: 5,
            monk: 5,
            hierodeacon: 6,
            hieromonk: 7,
            hegumen: 8,
            archimandrite: 9,
            bishop: 10,
            metropolitan: 11,
            patriarch: 12
        };

        const required = hierarchy[position.rank];

        return required !== undefined &&
            hierarchy[rank] >= required;
    }

    function makeId() {
        return 'church_position_' + state.nextId++;
    }

    function log(message) {
        state.history.unshift({
            message,
            date: new Date().toISOString()
        });

        state.history = state.history.slice(0, 100);
        save();
    }

    function getPosition(id) {
        return POSITIONS.find(item => item.id === id);
    }

    function appoint(positionId, personName, institution) {
        const position = getPosition(positionId);

        if (!position) return false;

        if (!isAuthorized(position)) {
            notify('У вас недостаточно церковного сана для назначения.');
            return false;
        }

        personName = String(personName || '').trim();
        institution = String(institution || '').trim();

        if (!personName) {
            notify('Укажите имя назначаемого лица.');
            return false;
        }

        const appointment = {
            id: makeId(),
            positionId,
            position: position.name,
            personName,
            institution,
            appointedBy: 'player',
            status: 'active',
            date: new Date().toISOString()
        };

        state.appointments.push(appointment);

        log(
            personName + ' назначен на должность «' +
            position.name + '»' +
            (institution ? ' — ' + institution : '') + '.'
        );

        save();
        render();

        notify('Назначение оформлено.');

        return appointment.id;
    }

    function dismiss(appointmentId) {
        const appointment = state.appointments.find(
            item => item.id === appointmentId
        );

        if (!appointment || appointment.status !== 'active') {
            return false;
        }

        const position = getPosition(appointment.positionId);

        if (!position || !isAuthorized(position)) {
            notify('Недостаточно полномочий для освобождения от должности.');
            return false;
        }

        appointment.status = 'dismissed';
        appointment.dismissedAt = new Date().toISOString();

        log(
            appointment.personName +
            ' освобождён от должности «' +
            appointment.position + '».'
        );

        save();
        render();

        notify('Должность освобождена.');

        return true;
    }

    function transfer(appointmentId, newInstitution) {
        const appointment = state.appointments.find(
            item => item.id === appointmentId
        );

        if (!appointment || appointment.status !== 'active') {
            return false;
        }

        const position = getPosition(appointment.positionId);

        if (!position || !isAuthorized(position)) {
            notify('Недостаточно полномочий.');
            return false;
        }

        newInstitution = String(newInstitution || '').trim();

        if (!newInstitution) return false;

        const oldInstitution = appointment.institution;

        appointment.institution = newInstitution;
        appointment.transferredAt = new Date().toISOString();

        log(
            appointment.personName +
            ' переведён из учреждения «' +
            oldInstitution +
            '» в «' + newInstitution + '».'
        );

        save();
        render();

        notify('Перевод оформлен.');

        return true;
    }

    function getActiveAppointments() {
        return state.appointments.filter(
            item => item.status === 'active'
        );
    }

    function createPanel() {
        if (panel) return;

        panel = document.createElement('div');

        panel.id = 'brandov-church-expansion';

        panel.style.cssText = `
            position:fixed;
            inset:7% 6%;
            z-index:10005;
            display:none;
            overflow:auto;
            box-sizing:border-box;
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

        const active = getActiveAppointments();

        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center">
                <div>
                    <h2 style="margin:0">ЦЕРКОВНЫЕ НАЗНАЧЕНИЯ</h2>
                    <div style="color:#b8c5d5;margin-top:5px">
                        Должности, переводы и история служения
                    </div>
                </div>
                <button data-close
                    style="padding:9px 13px;border:0;border-radius:7px">
                    Закрыть
                </button>
            </div>

            <div style="padding:12px;margin:15px 0;background:#243145;border-radius:9px">
                <b>Ваш сан:</b> ${rankName(getPlayerRank() || 'не определён')}
                <br>
                <b>Действующих назначений:</b> ${active.length}
            </div>

            <h3>Оформить назначение</h3>

            <input id="church-expansion-name"
                placeholder="Имя служителя"
                style="box-sizing:border-box;width:100%;padding:11px;margin:5px 0">

            <input id="church-expansion-institution"
                placeholder="Епархия, приход или учреждение"
                style="box-sizing:border-box;width:100%;padding:11px;margin:5px 0">

            <select id="church-expansion-position"
                style="box-sizing:border-box;width:100%;padding:11px;margin:5px 0">
                ${POSITIONS.map(position => `
                    <option value="${position.id}">
                        ${position.name} — требуется сан: ${rankName(position.rank)}
                    </option>
                `).join('')}
            </select>

            <button data-appoint
                style="padding:11px 15px;margin:7px 0;border:0;border-radius:7px;background:#d6bd82">
                Оформить назначение
            </button>

            <h3>Действующие назначения</h3>

            ${active.map(item => `
                <div style="padding:12px;margin:8px 0;background:#243145;border-radius:8px">
                    <b>${item.personName}</b><br>
                    ${item.position}<br>
                    Учреждение: ${item.institution || 'Не указано'}<br>
                    <span style="font-size:11px;color:#b8c5d5">
                        ${new Date(item.date).toLocaleString('ru-RU')}
                    </span>
                    <br>
                    <button data-dismiss="${item.id}"
                        style="padding:8px;margin-top:8px;border:0;border-radius:6px">
                        Освободить от должности
                    </button>
                    <input data-transfer="${item.id}"
                        placeholder="Новое учреждение"
                        style="padding:8px;margin-top:8px">
                    <button data-move="${item.id}"
                        style="padding:8px;margin-top:8px;border:0;border-radius:6px">
                        Перевести
                    </button>
                </div>
            `).join('') || '<div>Назначений пока нет.</div>'}

            <h3>История церковной администрации</h3>

            ${state.history.slice(0, 20).map(item => `
                <div style="padding:9px;border-bottom:1px solid #435064">
                    ${item.message}
                    <div style="font-size:11px;color:#b8c5d5">
                        ${new Date(item.date).toLocaleString('ru-RU')}
                    </div>
                </div>
            `).join('') || '<div>История пока пуста.</div>'}
        `;

        panel.querySelector('[data-close]').onclick = close;

        panel.querySelector('[data-appoint]').onclick = () => {
            const name = panel.querySelector('#church-expansion-name').value;
            const institution = panel.querySelector('#church-expansion-institution').value;
            const position = panel.querySelector('#church-expansion-position').value;

            appoint(position, name, institution);
        };

        panel.querySelectorAll('[data-dismiss]').forEach(button => {
            button.onclick = () => dismiss(button.dataset.dismiss);
        });

        panel.querySelectorAll('[data-move]').forEach(button => {
            button.onclick = () => {
                const input = panel.querySelector(
                    `[data-transfer="${button.dataset.move}"]`
                );

                if (input) {
                    transfer(button.dataset.move, input.value);
                }
            };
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

    function install() {
        if (installed) return;

        installed = true;
        load();
        createPanel();

        console.log('Brandov Church Expansion installed');
    }

    window.BrandovChurchExpansion = {
        install,
        open,
        close,
        appoint,
        dismiss,
        transfer,
        getPositions: () => POSITIONS.map(item => ({ ...item })),
        getAppointments: () => JSON.parse(JSON.stringify(state.appointments)),
        getHistory: () => JSON.parse(JSON.stringify(state.history)),
        getState: () => JSON.parse(JSON.stringify(state)),
        reset: function () {
            localStorage.removeItem(STORAGE_KEY);

            state = {
                appointments: [],
                history: [],
                nextId: 1
            };

            save();
            render();
        }
    };

    install();
})();
