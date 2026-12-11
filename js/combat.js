
(function () {
    'use strict';

    if (window.BrandovCombat) return;

    const CONFIG = {
        maxHealth: 100,
        maxStamina: 100,

        attackDamage: 25,
        attackDistance: 4,
        attackAngle: Math.PI * 0.65,
        attackCooldown: 0.75,

        blockDamageMultiplier: 0.25,
        staminaRecovery: 18,
        attackStaminaCost: 15,
        blockStaminaCost: 8,

        respawnDelay: 4000,
        defeatedOpacity: 0.45
    };

    let installed = false;
    let health = CONFIG.maxHealth;
    let stamina = CONFIG.maxStamina;
    let blocking = false;
    let lastAttack = 0;
    let defeatedNPCs = 0;
    let hud = null;
    let lastTime = 0;
    let respawnTimer = null;

    function getPlayer() {
        return typeof player !== 'undefined' ? player : null;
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

    function getDistance(a, b) {
        const dx = a.x - b.x;
        const dz = a.z - b.z;

        return Math.sqrt(dx * dx + dz * dz);
    }

    function notify(message) {
        if (typeof showToast === 'function') {
            showToast(message);
        }
    }

    function createHUD() {
        if (hud) return;

        hud = document.createElement('div');
        hud.id = 'brandov-combat-hud';

        hud.style.cssText = `
            position:fixed;
            left:16px;
            bottom:18px;
            z-index:9996;
            width:190px;
            padding:12px;
            border-radius:10px;
            background:rgba(10,15,22,.88);
            color:white;
            font:12px Arial,sans-serif;
            pointer-events:none;
            box-shadow:0 5px 20px rgba(0,0,0,.25);
        `;

        hud.innerHTML = `
            <div style="margin-bottom:9px">
                Здоровье
                <div style="
                    height:8px;
                    background:#4b2222;
                    border-radius:5px;
                    margin-top:4px;
                    overflow:hidden
                ">
                    <div id="brandov-health-fill"
                        style="
                            height:100%;
                            width:100%;
                            background:#e05252;
                            border-radius:5px
                        "></div>
                </div>
            </div>

            <div>
                Выносливость
                <div style="
                    height:8px;
                    background:#25412c;
                    border-radius:5px;
                    margin-top:4px;
                    overflow:hidden
                ">
                    <div id="brandov-stamina-fill"
                        style="
                            height:100%;
                            width:100%;
                            background:#54bd75;
                            border-radius:5px
                        "></div>
                </div>
            </div>

            <div id="brandov-combat-status"
                style="margin-top:8px;color:#c5cfdd">
                Готов
            </div>
        `;

        document.body.appendChild(hud);
    }

    function renderHUD() {
        createHUD();

        const healthFill =
            document.getElementById('brandov-health-fill');

        const staminaFill =
            document.getElementById('brandov-stamina-fill');

        const status =
            document.getElementById('brandov-combat-status');

        if (healthFill) {
            healthFill.style.width =
                Math.max(0, health) + '%';
        }

        if (staminaFill) {
            staminaFill.style.width =
                Math.max(0, stamina) + '%';
        }

        if (status) {
            status.textContent = blocking
                ? 'Блокирование'
                : health <= 0
                    ? 'Персонаж без сознания'
                    : 'Готов';
        }
    }

    function isInVehicle() {
        return (
            (typeof isInCar !== 'undefined' && isInCar) ||
            (typeof isInPlane !== 'undefined' && isInPlane)
        );
    }

    function isDefeated(npc) {
        return Boolean(npc?.userData?.defeated);
    }

    function isInFrontOfPlayer(npc) {
        const p = getPlayer();

        if (!p || !npc || !npc.position) return false;

        const dx = npc.position.x - p.position.x;
        const dz = npc.position.z - p.position.z;

        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance < 0.001) return true;

        // В этой игре направление вперёд задаётся rotation.y.
        const forwardX = Math.sin(p.rotation.y);
        const forwardZ = Math.cos(p.rotation.y);

        const dot = (
            dx / distance * forwardX +
            dz / distance * forwardZ
        );

        return dot >= Math.cos(CONFIG.attackAngle / 2);
    }

    function findTarget() {
        const p = getPlayer();

        if (!p || !p.position) return null;

        let target = null;
        let bestDistance = CONFIG.attackDistance;

        getNPCs().forEach(npc => {
            if (!npc || !npc.position || !npc.userData) return;
            if (isDefeated(npc)) return;

            const d = getDistance(p.position, npc.position);

            if (
                d < bestDistance &&
                isInFrontOfPlayer(npc)
            ) {
                bestDistance = d;
                target = npc;
            }
        });

        return target;
    }

    function markDefeated(target) {
        if (!target || !target.userData) return;

        if (target.userData.defeated) return;

        target.userData.health = 0;
        target.userData.defeated = true;
        target.userData.trafficAI = null;

        defeatedNPCs++;

        if (target.traverse) {
            target.traverse(object => {
                if (!object.isMesh || !object.material) return;

                if (Array.isArray(object.material)) {
                    object.material = object.material.map(material => {
                        const copy = material.clone();
                        copy.transparent = true;
                        copy.opacity = CONFIG.defeatedOpacity;
                        return copy;
                    });
                } else {
                    object.material = object.material.clone();
                    object.material.transparent = true;
                    object.material.opacity = CONFIG.defeatedOpacity;
                }
            });
        }
    }

    function attack() {
        const now = performance.now() / 1000;

        if (health <= 0 || isInVehicle()) return false;

        if (now - lastAttack < CONFIG.attackCooldown) {
            return false;
        }

        if (stamina < CONFIG.attackStaminaCost) {
            notify('Недостаточно выносливости.');
            return false;
        }

        lastAttack = now;
        stamina -= CONFIG.attackStaminaCost;

        const target = findTarget();

        if (!target) {
            notify('Перед вами нет противника в радиусе удара.');
            renderHUD();
            return false;
        }

        const data = target.userData;

        if (typeof data.health !== 'number') {
            data.health = 100;
        }

        data.health = Math.max(
            0,
            data.health - CONFIG.attackDamage
        );

        if (data.health <= 0) {
            markDefeated(target);
            notify('Противник побеждён.');
        } else {
            notify(
                'Удар нанесён. Осталось здоровья: ' +
                data.health
            );
        }

        renderHUD();

        return true;
    }

    function setBlocking(value) {
        if (health <= 0 || isInVehicle()) {
            blocking = false;
            renderHUD();
            return;
        }

        blocking = Boolean(value) && stamina > 0;

        renderHUD();
    }

    function takeDamage(amount) {
        if (health <= 0) return 0;

        let damage = Math.max(
            0,
            Number(amount) || 0
        );

        if (blocking) {
            damage *= CONFIG.blockDamageMultiplier;

            stamina = Math.max(
                0,
                stamina - CONFIG.blockStaminaCost
            );

            if (stamina <= 0) {
                blocking = false;
            }
        }

        health = Math.max(0, health - damage);

        if (health <= 0) {
            blocking = false;
            notify('Персонаж потерял сознание.');

            scheduleRespawn();
        }

        renderHUD();

        return damage;
    }

    function heal(amount) {
        health = Math.min(
            CONFIG.maxHealth,
            health + Math.max(0, Number(amount) || 0)
        );

        if (health > 0 && respawnTimer !== null) {
            clearTimeout(respawnTimer);
            respawnTimer = null;
        }

        renderHUD();

        return health;
    }

    function recoverStamina(delta) {
        if (!blocking && health > 0) {
            stamina = Math.min(
                CONFIG.maxStamina,
                stamina + CONFIG.staminaRecovery * delta
            );
        }
    }

    function scheduleRespawn() {
        if (respawnTimer !== null) return;

        respawnTimer = setTimeout(() => {
            respawnTimer = null;

            if (health <= 0) {
                respawn();
            }
        }, CONFIG.respawnDelay);
    }

    function respawn() {
        if (respawnTimer !== null) {
            clearTimeout(respawnTimer);
            respawnTimer = null;
        }

        health = CONFIG.maxHealth;
        stamina = CONFIG.maxStamina;
        blocking = false;

        const p = getPlayer();

        if (p && p.position) {
            p.position.set(0, 0, 20);

            if (typeof BrandovPhysics !== 'undefined') {
                BrandovPhysics.reset();
            }
        }

        notify('Персонаж восстановился.');
        renderHUD();
    }

    function onKeyDown(event) {
        if (event.repeat) return;

        if (
            event.target &&
            event.target.matches &&
            event.target.matches('input, textarea, select')
        ) {
            return;
        }

        const key = event.key.toLowerCase();

        if (key === 'j') attack();
        if (key === 'k') setBlocking(true);
    }

    function onKeyUp(event) {
        if (event.key.toLowerCase() === 'k') {
            setBlocking(false);
        }
    }

    function connectMobileButtons() {
        const attackButton = document.getElementById('btn-shoot');

        if (
            attackButton &&
            attackButton.dataset.brandovCombat !== '1'
        ) {
            attackButton.dataset.brandovCombat = '1';

            attackButton.addEventListener('click', attack);
        }
    }

    function update(delta) {
        recoverStamina(delta);
        renderHUD();
    }

    function loop(timestamp) {
        if (!installed) return;

        const seconds = timestamp / 1000;

        const delta = lastTime
            ? Math.min(seconds - lastTime, 0.05)
            : 0;

        lastTime = seconds;

        update(delta);

        connectMobileButtons();

        requestAnimationFrame(loop);
    }

    function install() {
        if (installed) return;

        installed = true;

        createHUD();

        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('keyup', onKeyUp);

        connectMobileButtons();

        requestAnimationFrame(loop);

        console.log('Brandov Combat installed');
    }

    window.BrandovCombat = {
        install,
        attack,
        takeDamage,
        heal,
        respawn,
        setBlocking,

        getTarget: findTarget,

        getState: function () {
            return {
                health,
                stamina,
                blocking,
                defeatedNPCs,
                unconscious: health <= 0
            };
        },

        getConfig: function () {
            return { ...CONFIG };
        },

        setAttackDamage: function (value) {
            CONFIG.attackDamage = Math.max(
                1,
                Math.min(100, Number(value) || 25)
            );
        }
    };

    install();
})();
