
(function () {
    'use strict';

    if (window.BrandovChurch) return;

    const STORAGE_KEY = 'brandov_church_v1';

    const CONFIG = {
        seminaryCost: 1500,
        academyCost: 5000,
        plotCost: 7000,
        donationMinimum: 100,
        dailyMaintenance: {
            temple: 180,
            monastery: 300,
            seminary: 350,
            academy: 500,
            diocesanOffice: 450
        }
    };

    const RANKS = {
        lay: 'Мирянин',
        seminarian: 'Семинарист',
        reader: 'Чтец',
        subdeacon: 'Иподиакон',
        deacon: 'Диакон',
        priest: 'Священник',
        monk: 'Монах',
        hierodeacon: 'Иеродиакон',
        hieromonk: 'Иеромонах',
        hegumen: 'Игумен',
        archimandrite: 'Архимандрит',
        bishop: 'Епископ',
        metropolitan: 'Митрополит',
        patriarch: 'Патриарх'
    };

    const INSTITUTIONS = {
        temple: {
            name: 'Храм',
            cost: 18000,
            maintenance: 180
        },
        monastery: {
            name: 'Монастырь',
            cost: 45000,
            maintenance: 300
        },
        seminary: {
            name: 'Духовная семинария',
            cost: 65000,
            maintenance: 350
        },
        academy: {
            name: 'Духовная академия',
            cost: 100000,
            maintenance: 500
        },
        diocesanOffice: {
            name: 'Епархиальное управление',
            cost: 80000,
            maintenance: 450
        }
    };

    let state = {
        player: {
            path: 'undecided',
            rank: 'lay',
            married: false,
            tonsured: false,
            seminary: {
                enrolled: false,
                examsPassed: 0,
                graduated: false
            },
            academy: {
                enrolled: false,
                graduated: false
            },
            experience: 0,
            parishId: null,
            dioceseId: null
        },

        treasury: 100000,

        institutions: [],

        plots: [],

        permits: [],

        dioceses: [
            {
                id: 'central_diocese',
                name: 'Центральная епархия',
                bishop: null,
                funds: 0,
                parishes: []
            }
        ],

        synod: {
            members: [],
            decisions: [],
            pendingAppointments: []
        },

        clergy: [],

        laws: [],

        history: [],

        lastMaintenanceDay: 0,

        nextId: 1
    };

    let panel = null;
    let activeTab = 'profile';
    let installed = false;

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function escapeHTML(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function makeId(prefix) {
        return prefix + '_' + state.nextId++;
    }

    function log(message) {
        state.history.unshift({
            message,
            date: new Date().toISOString()
        });

        state.history = state.history.slice(0, 100);
        save();
    }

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
                    ...saved,
                    player: {
                        ...state.player,
                        ...(saved.player || {})
                    }
                };
            }
        } catch (error) {
            console.warn('Church save error:', error);
        }

        state.institutions = Array.isArray(state.institutions)
            ? state.institutions : [];

        state.plots = Array.isArray(state.plots)
            ? state.plots : [];

        state.permits = Array.isArray(state.permits)
            ? state.permits : [];

        state.dioceses = Array.isArray(state.dioceses)
            ? state.dioceses : [];

        state.clergy = Array.isArray(state.clergy)
            ? state.clergy : [];

        state.history = Array.isArray(state.history)
            ? state.history : [];

        state.synod = state.synod || {
            members: [],
            decisions: [],
            pendingAppointments: []
        };

        state.synod.members = Array.isArray(state.synod.members)
            ? state.synod.members : [];

        state.synod.decisions = Array.isArray(state.synod.decisions)
            ? state.synod.decisions : [];

        state.synod.pendingAppointments =
            Array.isArray(state.synod.pendingAppointments)
                ? state.synod.pendingAppointments : [];
    }

    function save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (error) {
            console.error('Church save failed:', error);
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
        amount = Math.max(0, Number(amount) || 0);

        if (amount === 0) return true;

        if (
            !window.BrandovProfessions ||
            typeof BrandovProfessions.addMoney !== 'function'
        ) {
            notify('Игровой кошелёк персонажа недоступен.');
            return false;
        }

        if (getWallet() < amount) {
            notify('Недостаточно личных средств.');
            return false;
        }

        BrandovProfessions.addMoney(-amount);
        return true;
    }

    function creditPlayer(amount) {
        amount = Math.max(0, Number(amount) || 0);

        if (!amount) return true;

        if (
            !window.BrandovProfessions ||
            typeof BrandovProfessions.addMoney !== 'function'
        ) {
            return false;
        }

        BrandovProfessions.addMoney(amount);
        return true;
    }

    function getPlayerRank() {
        return state.player.rank || 'lay';
    }

    function hasRank(...ranks) {
        return ranks.includes(getPlayerRank());
    }

    function isSeniorClergy() {
        return hasRank(
            'bishop',
            'metropolitan',
            'patriarch'
        );
    }

    function isMonastic() {
        return [
            'monk',
            'hierodeacon',
            'hieromonk',
            'hegumen',
            'archimandrite',
            'bishop',
            'metropolitan',
            'patriarch'
        ].includes(getPlayerRank());
    }

    function addExperience(amount) {
        state.player.experience += Math.max(0, Number(amount) || 0);
        save();
    }

    // --------------------------------------------------
    // ОБРАЗОВАНИЕ
    // --------------------------------------------------

    function enrollSeminary() {
        if (state.player.seminary.enrolled) {
            notify('Вы уже обучаетесь в семинарии.');
            return false;
        }

        if (state.player.seminary.graduated) {
            notify('Семинария уже окончена.');
            return false;
        }

        if (!charge(CONFIG.seminaryCost)) return false;

        state.player.seminary.enrolled = true;
        state.player.rank = 'seminarian';

        log('Персонаж поступил в духовную семинарию.');

        notify('Вы зачислены в духовную семинарию.');

        save();
        render();

        return true;
    }

    function passSeminaryExam() {
        if (!state.player.seminary.enrolled) {
            notify('Сначала необходимо поступить в семинарию.');
            return false;
        }

        if (state.player.seminary.graduated) {
            notify('Все экзамены уже сданы.');
            return false;
        }

        state.player.seminary.examsPassed++;

        addExperience(25);

        if (state.player.seminary.examsPassed >= 5) {
            state.player.seminary.graduated = true;
            state.player.rank = 'reader';

            log('Персонаж окончил духовную семинарию.');

            notify('Поздравляем! Семинария окончена.');
        } else {
            notify(
                'Экзамен сдан. Осталось: ' +
                (5 - state.player.seminary.examsPassed)
            );
        }

        save();
        render();

        return true;
    }

    function enrollAcademy() {
        if (!state.player.seminary.graduated) {
            notify('Для поступления нужна семинария.');
            return false;
        }

        if (state.player.academy.enrolled) {
            notify('Вы уже обучаетесь в академии.');
            return false;
        }

        if (!charge(CONFIG.academyCost)) return false;

        state.player.academy.enrolled = true;

        log('Персонаж поступил в духовную академию.');

        notify('Вы поступили в духовную академию.');

        save();
        render();

        return true;
    }

    function graduateAcademy() {
        if (!state.player.academy.enrolled) {
            notify('Сначала поступите в академию.');
            return false;
        }

        if (state.player.academy.graduated) {
            notify('Академия уже окончена.');
            return false;
        }

        state.player.academy.graduated = true;

        addExperience(100);

        log('Персонаж окончил духовную академию.');

        notify('Вы окончили духовную академию.');

        save();
        render();

        return true;
    }

    // --------------------------------------------------
    // ВЫБОР ДУХОВНОГО ПУТИ
    // --------------------------------------------------

    function choosePath(path) {
        if (!['white', 'black'].includes(path)) {
            return false;
        }

        if (!state.player.seminary.graduated) {
            notify('Сначала необходимо окончить семинарию.');
            return false;
        }

        if (state.player.path !== 'undecided') {
            notify('Духовный путь уже выбран.');
            return false;
        }

        state.player.path = path;

        log(
            path === 'white'
                ? 'Выбран путь белого духовенства.'
                : 'Выбран путь монашества и чёрного духовенства.'
        );

        notify(
            path === 'white'
                ? 'Вы выбрали путь белого духовенства.'
                : 'Вы выбрали монашеский путь.'
        );

        save();
        render();

        return true;
    }

    function marry() {
        if (state.player.path !== 'white') {
            notify('Этот путь доступен белому духовенству.');
            return false;
        }

        if (state.player.married) {
            notify('Брак уже заключён.');
            return false;
        }

        if (!['reader', 'subdeacon'].includes(getPlayerRank())) {
            notify('Брак должен быть заключён до рукоположения в диаконы.');
            return false;
        }

        state.player.married = true;

        log('Персонаж вступил в брак.');

        notify('Брак заключён.');

        save();
        render();

        return true;
    }

    function monasticTonsure() {
        if (state.player.path !== 'black') {
            notify('Для пострига необходимо выбрать монашеский путь.');
            return false;
        }

        if (state.player.tonsured) {
            notify('Монашеский постриг уже совершён.');
            return false;
        }

        state.player.tonsured = true;
        state.player.rank = 'monk';

        log('Персонаж принял монашеский постриг.');

        notify('Вы приняли монашеский постриг.');

        addExperience(50);

        save();
        render();

        return true;
    }

    // --------------------------------------------------
    // РУКОПОЛОЖЕНИЯ И ЦЕРКОВНЫЕ СТЕПЕНИ
    // --------------------------------------------------

    function ordain(rank) {
        if (!state.player.seminary.graduated) {
            notify('Необходимо окончить семинарию.');
            return false;
        }

        const whitePath = state.player.path === 'white';
        const blackPath = state.player.path === 'black';

        if (rank === 'deacon') {
            if (!whitePath || getPlayerRank() !== 'reader') {
                notify('Для рукоположения в диаконы нужен путь белого духовенства.');
                return false;
            }

            state.player.rank = 'deacon';
        } else if (rank === 'priest') {
            if (!whitePath || getPlayerRank() !== 'deacon') {
                notify('Для священства необходимо быть диаконом.');
                return false;
            }

            state.player.rank = 'priest';
        } else if (rank === 'hierodeacon') {
            if (!blackPath || getPlayerRank() !== 'monk') {
                notify('Необходимо быть монахом.');
                return false;
            }

            state.player.rank = 'hierodeacon';
        } else if (rank === 'hieromonk') {
            if (!blackPath || getPlayerRank() !== 'hierodeacon') {
                notify('Необходимо быть иеродиаконом.');
                return false;
            }

            state.player.rank = 'hieromonk';
        } else {
            return false;
        }

        addExperience(40);

        log('Получена новая церковная степень: ' + RANKS[rank]);

        notify('Новая степень: ' + RANKS[rank]);

        save();
        render();

        return true;
    }

    function promoteMonastic(rank) {
        const transitions = {
            hegumen: 'hieromonk',
            archimandrite: 'hegumen'
        };

        if (!transitions[rank]) return false;

        if (getPlayerRank() !== transitions[rank]) {
            notify('Для этой степени необходимо пройти предыдущую ступень.');
            return false;
        }

        if (rank === 'archimandrite' && !state.player.academy.graduated) {
            notify('Для получения степени архимандрита требуется академическое образование.');
            return false;
        }

        state.player.rank = rank;

        addExperience(60);

        log('Получена монашеская степень: ' + RANKS[rank]);

        notify('Получена степень: ' + RANKS[rank]);

        save();
        render();

        return true;
    }

    // --------------------------------------------------
    // ЕПИСКОПАТ И ПАТРИАРШЕСТВО
    // --------------------------------------------------

    function requestAppointment(rank) {
        if (!['bishop', 'metropolitan', 'patriarch'].includes(rank)) {
            return false;
        }

        const current = getPlayerRank();

        const allowed = {
            bishop: current === 'archimandrite',
            metropolitan: current === 'bishop',
            patriarch: current === 'metropolitan'
        };

        if (!allowed[rank]) {
            notify('Вы пока не соответствуете требованиям для назначения.');
            return false;
        }

        if (rank === 'bishop' && !state.player.academy.graduated) {
            notify('Для епископского служения требуется окончить духовную академию.');
            return false;
        }

        const request = {
            id: makeId('appointment'),
            rank,
            status: 'pending',
            date: new Date().toISOString()
        };

        state.synod.pendingAppointments.push(request);

        log('Подано прошение о назначении: ' + RANKS[rank]);

        notify('Прошение передано на рассмотрение синода.');

        save();
        render();

        return request.id;
    }

    function approveAppointment(requestId) {
        if (!isSeniorClergy()) {
            notify('Решение о назначении принимает высшая церковная власть.');
            return false;
        }

        const request = state.synod.pendingAppointments.find(
            item => item.id === requestId
        );

        if (!request || request.status !== 'pending') {
            return false;
        }

        request.status = 'approved';

        state.player.rank = request.rank;

        if (request.rank === 'bishop') {
            const diocese = state.dioceses.find(
                item => !item.bishop
            ) || state.dioceses[0];

            if (diocese) {
                diocese.bishop = 'player';
                state.player.dioceseId = diocese.id;
            }
        }

        if (request.rank === 'metropolitan') {
            state.synod.members.push({
                id: 'player',
                name: 'Игровой персонаж',
                rank: 'metropolitan'
            });
        }

        if (request.rank === 'patriarch') {
            state.synod.members.push({
                id: 'player',
                name: 'Игровой персонаж',
                rank: 'patriarch'
            });
        }

        log('Утверждено назначение: ' + RANKS[request.rank]);

        notify('Назначение утверждено: ' + RANKS[request.rank]);

        save();
        render();

        return true;
    }

    // --------------------------------------------------
    // ЕПАРХИИ И СИНОД
    // --------------------------------------------------

    function createDiocese(name) {
        if (!isSeniorClergy()) {
            notify('Создавать епархии может высшая церковная власть.');
            return false;
        }

        name = String(name || '').trim();

        if (!name) return false;

        const diocese = {
            id: makeId('diocese'),
            name,
            bishop: null,
            funds: 0,
            parishes: []
        };

        state.dioceses.push(diocese);

        log('Создана новая епархия: ' + name);

        save();
        render();

        return diocese.id;
    }

    function appointBishop(dioceseId, clergyId) {
        if (!isSeniorClergy()) {
            notify('Назначение епископов относится к компетенции высшей церковной власти.');
            return false;
        }

        const diocese = state.dioceses.find(
            item => item.id === dioceseId
        );

        const candidate = state.clergy.find(
            item => item.id === clergyId
        );

        if (!diocese || !candidate) return false;

        if (candidate.rank !== 'archimandrite') {
            notify('Кандидат должен иметь степень архимандрита.');
            return false;
        }

        diocese.bishop = candidate.id;

        candidate.rank = 'bishop';
        candidate.dioceseId = diocese.id;

        log('Назначен епископ епархии: ' + diocese.name);

        save();
        render();

        return true;
    }

    function addSynodMember(name, rank) {
        if (!isSeniorClergy()) {
            notify('Формировать синод может высшая церковная власть.');
            return false;
        }

        name = String(name || '').trim();

        if (!name) return false;

        if (!['bishop', 'metropolitan', 'patriarch'].includes(rank)) {
            return false;
        }

        state.synod.members.push({
            id: makeId('synod'),
            name,
            rank
        });

        log('В синод назначен новый участник: ' + name);

        save();
        render();

        return true;
    }

    function passSynodDecision(title, description) {
        if (!isSeniorClergy()) {
            notify('Принимать решения синода может высшая церковная власть.');
            return false;
        }

        title = String(title || '').trim();
        description = String(description || '').trim();

        if (!title) return false;

        const decision = {
            id: makeId('decision'),
            title,
            description,
            date: new Date().toISOString(),
            status: 'Принято'
        };

        state.synod.decisions.unshift(decision);

        log('Решение синода: ' + title);

        save();
        render();

        return decision.id;
    }

    // --------------------------------------------------
    // УЧАСТКИ, РАЗРЕШЕНИЯ И СТРОИТЕЛЬСТВО
    // --------------------------------------------------

    function buyPlot(name) {
        name = String(name || '').trim() || 'Церковный участок';

        if (!charge(CONFIG.plotCost)) return false;

        const plot = {
            id: makeId('church_plot'),
            name,
            purchased: true,
            used: false
        };

        state.plots.push(plot);

        log('Приобретён участок: ' + name);

        notify('Участок приобретён.');

        save();
        render();

        return plot.id;
    }

    function requestPermit(plotId, institutionType) {
        const plot = state.plots.find(
            item => item.id === plotId
        );

        if (!plot || plot.used) {
            notify('Участок недоступен.');
            return false;
        }

        if (!INSTITUTIONS[institutionType]) {
            notify('Неизвестный тип учреждения.');
            return false;
        }

        const existing = state.permits.find(
            item =>
                item.plotId === plotId &&
                item.status === 'pending'
        );

        if (existing) {
            notify('Заявка уже находится на рассмотрении.');
            return false;
        }

        const permit = {
            id: makeId('permit'),
            plotId,
            institutionType,
            status: 'pending',
            date: new Date().toISOString()
        };

        state.permits.push(permit);

        log('Подана заявка на строительство: ' +
            INSTITUTIONS[institutionType].name);

        notify('Заявка направлена церковному управлению.');

        save();
        render();

        return permit.id;
    }

    function approvePermit(permitId) {
        if (!isSeniorClergy()) {
            notify('Разрешение выдаёт епархиальное или высшее церковное управление.');
            return false;
        }

        const permit = state.permits.find(
            item => item.id === permitId
        );

        if (!permit || permit.status !== 'pending') {
            return false;
        }

        permit.status = 'approved';

        log('Выдано разрешение на строительство.');

        notify('Строительство разрешено.');

        save();
        render();

        return true;
    }

    function constructInstitution(permitId, name) {
        const permit = state.permits.find(
            item => item.id === permitId
        );

        if (!permit || permit.status !== 'approved') {
            notify('Сначала необходимо получить разрешение.');
            return false;
        }

        const plot = state.plots.find(
            item => item.id === permit.plotId
        );

        if (!plot || plot.used) {
            notify('Участок недоступен.');
            return false;
        }

        const type = INSTITUTIONS[permit.institutionType];

        if (!type) return false;

        if (!charge(type.cost)) return false;

        const institution = {
            id: makeId('church_building'),
            name: String(name || '').trim() || type.name,
            type: permit.institutionType,
            plotId: plot.id,
            dioceseId: state.player.dioceseId || state.dioceses[0]?.id || null,
            balance: 0,
            dailyDonations: 0,
            clergy: [],
            level: 1,
            active: true,
            createdAt: new Date().toISOString()
        };

        plot.used = true;
        permit.status = 'completed';

        state.institutions.push(institution);

        log('Построено церковное учреждение: ' + institution.name);

        notify('Учреждение построено: ' + institution.name);

        save();
        render();

        return institution.id;
    }

    // --------------------------------------------------
    // ПРИХОДЫ И СЛУЖИТЕЛИ
    // --------------------------------------------------

    function appointClergy(name, rank, institutionId) {
        if (!isSeniorClergy() && !hasRank('priest', 'archimandrite')) {
            notify('Назначать служителей может церковное руководство.');
            return false;
        }

        name = String(name || '').trim();

        if (!name || !RANKS[rank]) return false;

        const institution = state.institutions.find(
            item => item.id === institutionId
        );

        if (!institution || !institution.active) {
            notify('Учреждение не найдено.');
            return false;
        }

        const person = {
            id: makeId('clergy'),
            name,
            rank,
            institutionId,
            dioceseId: institution.dioceseId,
            salary: 0,
            active: true
        };

        state.clergy.push(person);
        institution.clergy.push(person.id);

        if (institution.type === 'temple') {
            const diocese = state.dioceses.find(
                item => item.id === institution.dioceseId
            );

            if (diocese && !diocese.parishes.includes(institution.id)) {
                diocese.parishes.push(institution.id);
            }
        }

        log('Назначен служитель: ' + name + ' — ' + RANKS[rank]);

        save();
        render();

        return person.id;
    }

    function setSalary(clergyId, amount) {
        if (!isSeniorClergy()) {
            notify('Изменять оклады может церковное руководство.');
            return false;
        }

        const person = state.clergy.find(
            item => item.id === clergyId
        );

        if (!person) return false;

        amount = Math.max(0, Math.floor(Number(amount) || 0));

        person.salary = amount;

        log('Изменён оклад служителя: ' + person.name);

        save();
        render();

        return true;
    }

    function paySalary(clergyId) {
        const person = state.clergy.find(
            item => item.id === clergyId
        );

        if (!person || !person.active) return false;

        const institution = state.institutions.find(
            item => item.id === person.institutionId
        );

        if (!institution || institution.balance < person.salary) {
            notify('В учреждении недостаточно средств для выплаты.');
            return false;
        }

        institution.balance -= person.salary;

        if (!creditPlayer(person.salary)) {
            institution.balance += person.salary;
            notify('Не удалось перечислить выплату.');
            return false;
        }

        log('Выплачено вознаграждение служителю: ' + person.name);

        save();
        render();

        return true;
    }

    // --------------------------------------------------
    // ЦЕРКОВНЫЕ ФИНАНСЫ
    // --------------------------------------------------

    function donate(amount, institutionId) {
        amount = Math.floor(Number(amount) || 0);

        if (amount < CONFIG.donationMinimum) {
            notify('Минимальное пожертвование: ' +
                CONFIG.donationMinimum + ' ₽.');
            return false;
        }

        const institution = state.institutions.find(
            item => item.id === institutionId
        );

        if (!institution || !institution.active) {
            notify('Учреждение не найдено.');
            return false;
        }

        if (!charge(amount)) return false;

        institution.balance += amount;
        institution.dailyDonations += amount;

        log('Пожертвование учреждению ' +
            institution.name + ': ' + amount + ' ₽');

        notify('Пожертвование принято. Благодарим!');

        save();
        render();

        return true;
    }

    function collectParishDonations(institutionId, amount) {
        if (!hasRank(
            'priest',
            'archimandrite',
            'bishop',
            'metropolitan',
            'patriarch'
        )) {
            notify('Собирать приходские пожертвования может духовное руководство.');
            return false;
        }

        const institution = state.institutions.find(
            item => item.id === institutionId
        );

        if (!institution || institution.type !== 'temple') {
            notify('Это не приходской храм.');
            return false;
        }

        amount = Math.max(0, Math.floor(Number(amount) || 0));

        if (!amount) return false;

        institution.balance += amount;
        institution.dailyDonations += amount;

        log('Учтены приходские пожертвования: ' + amount + ' ₽');

        save();
        render();

        return true;
    }

    function transferToDiocese(institutionId, amount) {
        if (!isSeniorClergy() && !hasRank('priest')) {
            notify('Перевод средств требует церковных полномочий.');
            return false;
        }

        const institution = state.institutions.find(
            item => item.id === institutionId
        );

        if (!institution) return false;

        const diocese = state.dioceses.find(
            item => item.id === institution.dioceseId
        );

        amount = Math.floor(Number(amount) || 0);

        if (!diocese || amount <= 0 || institution.balance < amount) {
            notify('Недостаточно средств или епархия не найдена.');
            return false;
        }

        institution.balance -= amount;
        diocese.funds += amount;

        log('Перечислено в епархию: ' + amount + ' ₽');

        save();
        render();

        return true;
    }

    function helpInstitution(dioceseId, institutionId, amount) {
        if (!isSeniorClergy()) {
            notify('Распределять епархиальную помощь может высшее духовенство.');
            return false;
        }

        const diocese = state.dioceses.find(
            item => item.id === dioceseId
        );

        const institution = state.institutions.find(
            item => item.id === institutionId
        );

        amount = Math.floor(Number(amount) || 0);

        if (
            !diocese ||
            !institution ||
            amount <= 0 ||
            diocese.funds < amount
        ) {
            notify('Недостаточно средств епархии.');
            return false;
        }

        diocese.funds -= amount;
        institution.balance += amount;

        log('Епархия выделила помощь учреждению: ' + amount + ' ₽');

        save();
        render();

        return true;
    }

    function depositToTreasury(amount) {
        amount = Math.floor(Number(amount) || 0);

        if (amount <= 0 || !charge(amount)) return false;

        state.treasury += amount;

        log('В церковную казну внесено: ' + amount + ' ₽');

        save();
        render();

        return true;
    }

    function payMaintenance() {
        let total = 0;

        state.institutions.forEach(institution => {
            if (!institution.active) return;

            const type = INSTITUTIONS[institution.type];

            if (!type) return;

            const cost = type.maintenance * institution.level;

            if (institution.balance >= cost) {
                institution.balance -= cost;
                total += cost;
            } else {
                institution.active = false;
            }
        });

        if (total > 0) {
            log('Оплачено содержание церковных учреждений: ' + total + ' ₽');
        }

        save();
        render();

        return total;
    }

    function collectDioceseShare(percent = 10) {
        if (!isSeniorClergy()) {
            notify('Распределение церковных поступлений контролирует высшее духовенство.');
            return false;
        }

        percent = Math.max(0, Math.min(50, Number(percent) || 0));

        let total = 0;

        state.institutions.forEach(institution => {
            if (!institution.active || institution.type !== 'temple') {
                return;
            }

            const diocese = state.dioceses.find(
                item => item.id === institution.dioceseId
            );

            if (!diocese) return;

            const amount = Math.floor(
                institution.balance * percent / 100
            );

            if (amount > 0) {
                institution.balance -= amount;
                diocese.funds += amount;
                total += amount;
            }
        });

        log('Епархиальная доля поступлений: ' + total + ' ₽');

        save();
        render();

        return total;
    }

    // --------------------------------------------------
    // УПРАВЛЕНИЕ И ИНФОРМАЦИЯ
    // --------------------------------------------------

    function getPlayerStatus() {
        const player = state.player;

        return {
            path: player.path,
            pathName:
                player.path === 'white' ? 'Белое духовенство' :
                player.path === 'black' ? 'Чёрное духовенство' :
                'Путь не выбран',
            rank: player.rank,
            rankName: RANKS[player.rank] || RANKS.lay,
            married: player.married,
            tonsured: player.tonsured,
            seminary: clone(player.seminary),
            academy: clone(player.academy),
            experience: player.experience
        };
    }

    function getFinancialReport() {
        return {
            centralTreasury: state.treasury,
            dioceses: state.dioceses.map(item => ({
                id: item.id,
                name: item.name,
                funds: item.funds
            })),
            institutions: state.institutions.map(item => ({
                id: item.id,
                name: item.name,
                type: item.type,
                balance: item.balance,
                active: item.active
            }))
        };
    }

    function getState() {
        return clone(state);
    }

    function getCatalog() {
        return clone(INSTITUTIONS);
    }

    // --------------------------------------------------
    // ИНТЕРФЕЙС
    // --------------------------------------------------

    function createPanel() {
        if (panel) return;

        panel = document.createElement('div');
        panel.id = 'brandov-church-panel';

        panel.style.cssText = `
            position:fixed;
            inset:4% 4%;
            z-index:10005;
            display:none;
            overflow:auto;
            padding:20px;
            color:#fff;
            background:rgba(13,19,29,.99);
            border:1px solid #6d7180;
            border-radius:14px;
            font:14px Arial,sans-serif;
            box-shadow:0 15px 50px #000b;
        `;

        document.body.appendChild(panel);
    }

    function button(action, label, extra = '') {
        return `
            <button data-action="${escapeHTML(action)}" ${extra}
                style="padding:10px 12px;margin:4px;
                border:0;border-radius:7px;background:#d6bd82;
                color:#171717;cursor:pointer">
                ${escapeHTML(label)}
            </button>
        `;
    }

    function section(title, content) {
        return `
            <section style="margin:14px 0;padding:14px;
                background:#202d40;border-radius:10px">
                <h3 style="margin:0 0 12px">${title}</h3>
                ${content}
            </section>
        `;
    }

    function renderProfile() {
        const p = state.player;
        const status = getPlayerStatus();

        let content = `
            <div><b>Степень:</b> ${escapeHTML(status.rankName)}</div>
            <div><b>Путь:</b> ${escapeHTML(status.pathName)}</div>
            <div><b>Опыт:</b> ${p.experience}</div>
            <div><b>Семинария:</b> ${
                p.seminary.graduated
                    ? 'Окончена'
                    : p.seminary.enrolled
                        ? 'Экзамены: ' + p.seminary.examsPassed + ' / 5'
                        : 'Не пройдена'
            }</div>
            <div><b>Академия:</b> ${
                p.academy.graduated
                    ? 'Окончена'
                    : p.academy.enrolled
                        ? 'Обучение начато'
                        : 'Не пройдена'
            }</div>
        `;

        if (!p.seminary.enrolled && !p.seminary.graduated) {
            content += button('seminary-enroll', 'Поступить в семинарию — 1 500 ₽');
        }

        if (p.seminary.enrolled && !p.seminary.graduated) {
            content += button('seminary-exam', 'Сдать следующий экзамен');
        }

        if (p.seminary.graduated && !p.academy.enrolled) {
            content += button('academy-enroll', 'Поступить в академию — 5 000 ₽');
        }

        if (p.academy.enrolled && !p.academy.graduated) {
            content += button('academy-graduate', 'Завершить обучение в академии');
        }

        if (p.seminary.graduated && p.path === 'undecided') {
            content += section('Выбор духовного пути', `
                ${button('path-white', 'Белое духовенство')}
                ${button('path-black', 'Чёрное духовенство')}
            `);
        }

        if (p.path === 'white') {
            content += section('Белое духовенство', `
                <div>Брак: ${p.married ? 'Заключён' : 'Не заключён'}</div>
                ${!p.married && ['reader', 'subdeacon'].includes(p.rank)
                    ? button('marry', 'Заключить брак')
                    : ''}
                ${p.rank === 'reader'
                    ? button('ordain-deacon', 'Рукоположение в диаконы')
                    : ''}
                ${p.rank === 'deacon'
                    ? button('ordain-priest', 'Рукоположение в священники')
                    : ''}
                <div style="margin-top:8px;color:#b8c5d5">
                    В рамках игровых правил белое духовенство не переходит в епископат.
                </div>
            `);
        }

        if (p.path === 'black') {
            content += section('Монашеский путь', `
                <div>Постриг: ${p.tonsured ? 'Принят' : 'Не принят'}</div>
                ${!p.tonsured
                    ? button('tonsure', 'Принять монашеский постриг')
                    : ''}
                ${p.rank === 'monk'
                    ? button('ordain-hierodeacon', 'Рукоположение в иеродиаконы')
                    : ''}
                ${p.rank === 'hierodeacon'
                    ? button('ordain-hieromonk', 'Рукоположение в иеромонахи')
                    : ''}
                ${p.rank === 'hieromonk'
                    ? button('promote-hegumen', 'Назначение игуменом')
                    : ''}
                ${p.rank === 'hegumen'
                    ? button('promote-archimandrite', 'Возведение в архимандриты')
                    : ''}
                ${p.rank === 'archimandrite'
                    ? button('request-bishop', 'Подать прошение о епископстве')
                    : ''}
                ${p.rank === 'bishop'
                    ? button('request-metropolitan', 'Подать прошение о митрополичестве')
                    : ''}
                ${p.rank === 'metropolitan'
                    ? button('request-patriarch', 'Подать прошение о патриаршестве')
                    : ''}
            `);
        }

        return section('Личное духовное положение', content);
    }

    function renderInstitutions() {
        let html = '';

        Object.keys(INSTITUTIONS).forEach(type => {
            const item = INSTITUTIONS[type];

            html += `
                <div style="padding:10px;margin:7px 0;background:#172335;border-radius:8px">
                    <b>${escapeHTML(item.name)}</b><br>
                    Строительство: ${item.cost.toLocaleString('ru-RU')} ₽<br>
                    Содержание: ${item.maintenance} ₽ в день
                </div>
            `;
        });

        html += `
            <h4>Участки</h4>
            ${state.plots.map(plot => `
                <div style="padding:8px;margin:5px 0;background:#172335;border-radius:7px">
                    ${escapeHTML(plot.name)}
                    — ${plot.used ? 'Занят' : 'Свободен'}
                    ${!plot.used ? `
                        <select data-plot-type="${plot.id}"
                            style="padding:7px;margin:5px">
                            ${Object.keys(INSTITUTIONS).map(type => `
                                <option value="${type}">
                                    ${escapeHTML(INSTITUTIONS[type].name)}
                                </option>
                            `).join('')}
                        </select>
                        ${button('request-permit', 'Запросить разрешение', `data-plot="${plot.id}"`)}
                    ` : ''}
                </div>
            `).join('') || '<div>Участков пока нет.</div>'}
        `;

        html += button('buy-plot', 'Купить участок — 7 000 ₽');

        html += `
            <h4>Заявки на строительство</h4>
            ${state.permits.map(permit => `
                <div style="padding:8px;margin:5px 0;background:#172335;border-radius:7px">
                    ${escapeHTML(
                        INSTITUTIONS[permit.institutionType]?.name || 'Учреждение'
                    )}
                    — ${escapeHTML(permit.status)}
                    ${permit.status === 'approved'
                        ? button('construct', 'Построить', `data-permit="${permit.id}"`)
                        : ''}
                    ${permit.status === 'pending' && isSeniorClergy()
                        ? button('approve-permit', 'Одобрить', `data-permit="${permit.id}"`)
                        : ''}
                </div>
            `).join('') || '<div>Заявок пока нет.</div>'}
        `;

        html += `
            <h4>Построенные учреждения</h4>
            ${state.institutions.map(item => `
                <div style="padding:10px;margin:7px 0;background:#172335;border-radius:8px">
                    <b>${escapeHTML(item.name)}</b><br>
                    Тип: ${escapeHTML(INSTITUTIONS[item.type]?.name || item.type)}<br>
                    Баланс: ${item.balance.toLocaleString('ru-RU')} ₽<br>
                    Состояние: ${item.active ? 'Работает' : 'Приостановлено'}<br>
                    ${button('donate', 'Пожертвовать 500 ₽', `data-institution="${item.id}"`)}
                    ${button('donation-collect', 'Учесть 500 ₽ пожертвований', `data-institution="${item.id}"`)}
                    ${button('transfer-diocese', 'Перевести 500 ₽ епархии', `data-institution="${item.id}"`)}
                </div>
            `).join('') || '<div>Учреждений пока нет.</div>'}
        `;

        return section('Церковные учреждения', html);
    }

    function renderGovernment() {
        let html = `
            <div><b>Церковная казна:</b> ${
                state.treasury.toLocaleString('ru-RU')
            } ₽</div>
            <div><b>Личный кошелёк:</b> ${
                getWallet().toLocaleString('ru-RU')
            } ₽</div>
            ${button('treasury-deposit', 'Внести в церковную казну 1 000 ₽')}
            ${button('maintenance', 'Оплатить содержание учреждений')}
            ${button('diocese-share', 'Перечислить 10% приходских средств епархиям')}
        `;

        html += '<h4>Епархии</h4>';

        html += state.dioceses.map(diocese => `
            <div style="padding:10px;margin:7px 0;background:#172335;border-radius:8px">
                <b>${escapeHTML(diocese.name)}</b><br>
                Епархиальные средства: ${diocese.funds.toLocaleString('ru-RU')} ₽<br>
                Епископ: ${escapeHTML(diocese.bishop || 'Не назначен')}<br>
                Приходов: ${diocese.parishes.length}
            </div>
        `).join('');

        if (isSeniorClergy()) {
            html += `
                <input id="church-diocese-name"
                    placeholder="Название новой епархии"
                    style="padding:9px;width:70%;margin:5px">
                ${button('create-diocese', 'Создать епархию')}
            `;
        }

        html += '<h4>Синод</h4>';

        html += state.synod.members.map(member => `
            <div style="padding:7px;background:#172335;margin:5px 0;border-radius:7px">
                ${escapeHTML(member.name)} — ${escapeHTML(RANKS[member.rank] || member.rank)}
            </div>
        `).join('') || '<div>Состав синода пока не сформирован.</div>';

        html += state.synod.decisions.map(decision => `
            <div style="padding:8px;background:#172335;margin:5px 0;border-radius:7px">
                <b>${escapeHTML(decision.title)}</b><br>
                ${escapeHTML(decision.description)}
            </div>
        `).join('');

        if (isSeniorClergy()) {
            html += `
                <input id="church-decision-title"
                    placeholder="Название решения синода"
                    style="padding:9px;width:90%;margin:5px">
                <input id="church-decision-description"
                    placeholder="Описание решения"
                    style="padding:9px;width:90%;margin:5px">
                ${button('synod-decision', 'Принять решение синода')}
            `;
        }

        html += '<h4>Прошения о назначении</h4>';

        html += state.synod.pendingAppointments.map(request => `
            <div style="padding:8px;background:#172335;margin:5px 0;border-radius:7px">
                ${escapeHTML(RANKS[request.rank])}
                — ${escapeHTML(request.status)}
                ${request.status === 'pending' && isSeniorClergy()
                    ? button('approve-appointment', 'Утвердить', `data-request="${request.id}"`)
                    : ''}
            </div>
        `).join('') || '<div>Нет ожидающих прошений.</div>';

        return section('Управление и финансы', html);
    }

    function renderClergy() {
        let html = `
            <div>Количество служителей: ${state.clergy.length}</div>
            <div>Количество учреждений: ${state.institutions.length}</div>
        `;

        html += state.clergy.map(person => `
            <div style="padding:10px;margin:7px 0;background:#172335;border-radius:8px">
                <b>${escapeHTML(person.name)}</b><br>
                ${escapeHTML(RANKS[person.rank] || person.rank)}<br>
                Оклад: ${person.salary.toLocaleString('ru-RU')} ₽<br>
                ${button('pay-salary', 'Выплатить оклад', `data-clergy="${person.id}"`)}
                ${isSeniorClergy() ? `
                    <input data-salary="${person.id}"
                        type="number" min="0" placeholder="Новый оклад"
                        style="padding:7px;width:110px">
                    ${button('set-salary', 'Установить оклад', `data-clergy="${person.id}"`)}
                ` : ''}
            </div>
        `).join('') || '<div>Служителей пока нет.</div>';

        if (isSeniorClergy() || hasRank('priest', 'archimandrite')) {
            html += `
                <h4>Назначить служителя</h4>
                <input id="church-clergy-name"
                    placeholder="Имя служителя"
                    style="padding:9px;width:90%;margin:5px">
                <select id="church-clergy-rank" style="padding:9px;margin:5px">
                    <option value="deacon">Диакон</option>
                    <option value="priest">Священник</option>
                    <option value="monk">Монах</option>
                    <option value="hierodeacon">Иеродиакон</option>
                    <option value="hieromonk">Иеромонах</option>
                    <option value="hegumen">Игумен</option>
                    <option value="archimandrite">Архимандрит</option>
                </select>
                <select id="church-clergy-institution"
                    style="padding:9px;margin:5px">
                    ${state.institutions.map(item => `
                        <option value="${item.id}">
                            ${escapeHTML(item.name)}
                        </option>
                    `).join('')}
                </select>
                ${button('appoint-clergy', 'Назначить служителя')}
            `;
        }

        return section('Духовенство', html);
    }

    function renderHistory() {
        return section(
            'История церковной жизни',
            state.history.map(item => `
                <div style="padding:8px;border-bottom:1px solid #405069">
                    ${escapeHTML(item.message)}
                    <div style="font-size:11px;color:#aab7c8">
                        ${escapeHTML(new Date(item.date).toLocaleString('ru-RU'))}
                    </div>
                </div>
            `).join('') || '<div>История пока пуста.</div>'
        );
    }

    function render() {
        if (!panel || panel.style.display === 'none') return;

        const tabs = [
            ['profile', 'Мой путь'],
            ['institutions', 'Учреждения'],
            ['government', 'Управление'],
            ['clergy', 'Духовенство'],
            ['history', 'История']
        ];

        let content = '';

        if (activeTab === 'profile') content = renderProfile();
        if (activeTab === 'institutions') content = renderInstitutions();
        if (activeTab === 'government') content = renderGovernment();
        if (activeTab === 'clergy') content = renderClergy();
        if (activeTab === 'history') content = renderHistory();

        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center">
                <div>
                    <h2 style="margin:0">ЦЕРКОВНОЕ УПРАВЛЕНИЕ</h2>
                    <div style="color:#b8c5d5;margin-top:5px">
                        Иерархия, учреждения и церковная экономика
                    </div>
                </div>
                <button data-action="close"
                    style="padding:9px 13px;border:0;border-radius:7px">
                    Закрыть
                </button>
            </div>

            <div style="display:flex;flex-wrap:wrap;margin:15px 0">
                ${tabs.map(tab => `
                    <button data-tab="${tab[0]}"
                        style="padding:9px 11px;margin:3px;
                        border:0;border-radius:7px;
                        background:${activeTab === tab[0] ? '#d6bd82' : '#34445b'};
                        color:${activeTab === tab[0] ? '#171717' : '#fff'}">
                        ${tab[1]}
                    </button>
                `).join('')}
            </div>

            ${content}
        `;

        panel.querySelectorAll('[data-tab]').forEach(button => {
            button.addEventListener('click', () => {
                activeTab = button.dataset.tab;
                render();
            });
        });

        panel.querySelectorAll('[data-action]').forEach(button => {
            button.addEventListener('click', () => {
                handleAction(button);
            });
        });
    }

    function handleAction(button) {
        const action = button.dataset.action;

        if (action === 'close') return close();

        if (action === 'seminary-enroll') enrollSeminary();
        if (action === 'seminary-exam') passSeminaryExam();
        if (action === 'academy-enroll') enrollAcademy();
        if (action === 'academy-graduate') graduateAcademy();

        if (action === 'path-white') choosePath('white');
        if (action === 'path-black') choosePath('black');

        if (action === 'marry') marry();
        if (action === 'tonsure') monasticTonsure();

        if (action === 'ordain-deacon') ordain('deacon');
        if (action === 'ordain-priest') ordain('priest');
        if (action === 'ordain-hierodeacon') ordain('hierodeacon');
        if (action === 'ordain-hieromonk') ordain('hieromonk');

        if (action === 'promote-hegumen') promoteMonastic('hegumen');
        if (action === 'promote-archimandrite') promoteMonastic('archimandrite');

        if (action === 'request-bishop') requestAppointment('bishop');
        if (action === 'request-metropolitan') requestAppointment('metropolitan');
        if (action === 'request-patriarch') requestAppointment('patriarch');

        if (action === 'approve-appointment') {
            approveAppointment(button.dataset.request);
        }

        if (action === 'buy-plot') buyPlot();

        if (action === 'request-permit') {
            const select = panel.querySelector(
                `[data-plot-type="${button.dataset.plot}"]`
            );

            if (select) {
                requestPermit(button.dataset.plot, select.value);
            }
        }

        if (action === 'approve-permit') {
            approvePermit(button.dataset.permit);
        }

        if (action === 'construct') {
            constructInstitution(button.dataset.permit);
        }

        if (action === 'donate') {
            donate(500, button.dataset.institution);
        }

        if (action === 'donation-collect') {
            collectParishDonations(button.dataset.institution, 500);
        }

        if (action === 'transfer-diocese') {
            transferToDiocese(button.dataset.institution, 500);
        }

        if (action === 'treasury-deposit') {
            depositToTreasury(1000);
        }

        if (action === 'maintenance') {
            const amount = payMaintenance();
            notify('Оплачено содержание на сумму ' + amount + ' ₽.');
        }

        if (action === 'diocese-share') {
            const amount = collectDioceseShare(10);
            if (amount !== false) {
                notify('Епархиям перечислено ' + amount + ' ₽.');
            }
        }

        if (action === 'create-diocese') {
            const input = panel.querySelector('#church-diocese-name');

            if (input) createDiocese(input.value);
        }

        if (action === 'synod-decision') {
            const title = panel.querySelector('#church-decision-title');
            const description = panel.querySelector('#church-decision-description');

            if (title && description) {
                passSynodDecision(title.value, description.value);
            }
        }

        if (action === 'appoint-clergy') {
            const name = panel.querySelector('#church-clergy-name');
            const rank = panel.querySelector('#church-clergy-rank');
            const institution = panel.querySelector('#church-clergy-institution');

            if (name && rank && institution) {
                appointClergy(name.value, rank.value, institution.value);
            }
        }

        if (action === 'pay-salary') {
            paySalary(button.dataset.clergy);
        }

        if (action === 'set-salary') {
            const input = panel.querySelector(
                `[data-salary="${button.dataset.clergy}"]`
            );

            if (input) {
                setSalary(button.dataset.clergy, input.value);
            }
        }

        render();
    }

    function open(tab) {
        createPanel();

        if (tab && [
            'profile',
            'institutions',
            'government',
            'clergy',
            'history'
        ].includes(tab)) {
            activeTab = tab;
        }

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

        console.log('Brandov Church installed');
    }

    window.BrandovChurch = {
        install,
        open,
        close,
        save,
        getState,
        getPlayerStatus,
        getFinancialReport,
        getCatalog,

        enrollSeminary,
        passSeminaryExam,
        enrollAcademy,
        graduateAcademy,

        choosePath,
        marry,
        monasticTonsure,
        ordain,
        promoteMonastic,

        requestAppointment,
        approveAppointment,

        createDiocese,
        appointBishop,
        addSynodMember,
        passSynodDecision,

        buyPlot,
        requestPermit,
        approvePermit,
        constructInstitution,

        appointClergy,
        setSalary,
        paySalary,

        donate,
        collectParishDonations,
        transferToDiocese,
        helpInstitution,
        depositToTreasury,
        payMaintenance,
        collectDioceseShare,

        getRanks: () => ({ ...RANKS }),
        getConfig: () => clone(CONFIG),

        reset: function () {
            localStorage.removeItem(STORAGE_KEY);

            state = {
                player: {
                    path: 'undecided',
                    rank: 'lay',
                    married: false,
                    tonsured: false,
                    seminary: {
                        enrolled: false,
                        examsPassed: 0,
                        graduated: false
                    },
                    academy: {
                        enrolled: false,
                        graduated: false
                    },
                    experience: 0,
                    parishId: null,
                    dioceseId: null
                },
                treasury: 100000,
                institutions: [],
                plots: [],
                permits: [],
                dioceses: [{
                    id: 'central_diocese',
                    name: 'Центральная епархия',
                    bishop: null,
                    funds: 0,
                    parishes: []
                }],
                synod: {
                    members: [],
                    decisions: [],
                    pendingAppointments: []
                },
                clergy: [],
                laws: [],
                history: [],
                lastMaintenanceDay: 0,
                nextId: 1
            };

            save();
            render();
        }
    };

    install();
})();
