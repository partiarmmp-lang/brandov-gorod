
(function () {
    'use strict';

    if (window.BrandovCombat) return;

    const CONFIG = {
        maxHealth: 100,
        maxStamina: 100,
        attackDamage: 25,
        attackDistance: 4,
        attackCooldown: 0.75,
        blockDamageMultiplier: 0.25,
        staminaRecovery: 18,
        attackStaminaCost: 15,
        blockStaminaCost: 8
    };

    let installed = false;
    let health = CONFIG.maxHealth;
    let stamina = CONFIG.maxStamina;
    let blocking = false;
    let lastAttack = 0;
    let defeatedNPCs = 0;
    let hud = null;
    let lastTime = 0;

    function getPlayer() {
        return typeof player !== 'undefined' ? player : null;
    }

    function getNPCs() {
        if (
            window.BrandovNPC &&
            typeof BrandovNPC.getCitizens === 'function'
        ) {
            return BrandovNPC.getCitizens() || [];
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
            background:rgba(10,15,22,.86);
            color:white;
            font:12px Arial,sans-serif;
            pointer-events:none;
        `;

        hud.innerHTML = `
            <div style="margin-bottom:9px">
                Здоровье
                <div style="height:8px;background:#4b2222;border-radius:5px;margin-top:4px">
                    <div id="brandov-health-fill"
                        style="height:100%;width:100%;background:#e05252;border-radius:5px"></div>
                </div>
            </div>
            <div>
                Выносливость
                <div style="height:8px;background:#25412c;border-radius:5px;margin-top:4px">
                    <div id="brandov-stamina-fill"
                        style="height:100%;width:100%;background:#54bd75;border-radius:5px"></div>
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

        const healthFill = document.getElementById('brandov-health-fill');
        const staminaFill = document.getElementById('brandov-stamina-fill');
        const status = document.getElementById('brandov-combat-status');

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
                    ? 'Вы потеряли сознание'
                    : 'Готов';
        }
    }

    function isInVehicle() {
        return (
            (typeof isInCar !== 'undefined' && isInCar) ||
            (typeof isInPlane !== 'undefined' && isInPlane)
        );
    }

    function findTarget() {
        const p = getPlayer();

        if (!p || !p.position) return null;

        let target = null;
        let bestDistance = CONFIG.attackDistance;

        getNPCs().forEach(npc => {
            if (!npc || !npc.position || !npc.userData) return;
            if (npc.userData.defeated) return;

            const d = getDistance(p.position, npc.position);

            if (d < bestDistance) {
                bestDistance = d;
                target = npc;
            }
        });

        return target;
    }

    function attack() {
        const now = performance.now() / 1000;

        if (health <= 0 || isInVehicle()) return;

        if (now - lastAttack < CONFIG.attackCooldown) return;

        if (stamina < CONFIG.attackStaminaCost) {
            notify('Недостаточно выносливости.');
            return;
        }

        lastAttack = now;
        stamina -= CONFIG.attackStaminaCost;

        const target = findTarget();

        if (!target) {
            notify('Никого нет в радиусе удара.');
            renderHUD();
            return;
        }

        const data = target.userData;

        if (typeof data.health !== 'number') {
            data.health = 100;
        }

        data.health -= CONFIG.attackDamage;

        if (data.health <= 0) {
            data.health = 0;
            data.defeated = true;
            defeatedNPCs++;

            target.userData.trafficAI = null;

            target.traverse?.(object => {
                if (object.isMesh && object.material) {
                    object.material = object.material.clone();
                    object.material.transparent = true;
                    object.material.opacity = 0.45;
                }
            });

            notify('Противник побеждён.');
        } else {
            notify('Удар нанесён. Осталось здоровья: ' + data.health);
        }

        renderHUD();
    }

    function setBlocking(value) {
        if (health <= 0 || isInVehicle()) {
            blocking = false;
            renderHUD();
            return;
        }

        blocking = Boolean(value);

        renderHUD();
    }

    function takeDamage(amount) {
        if (health <= 0) return 0;

        let damage = Math.max(0, Number(amount) || 0);

        if (blocking) {
            damage *= CONFIG.blockDamageMultiplier;

            stamina = Math.max(
                0,
                stamina - CONFIG.blockStaminaCost
            );

            if (stamina <= 0) blocking = false;
        }

        health = Math.max(0, health - damage);

        if (health <= 0) {
            notify('Персонаж потерял сознание.');
        }

        renderHUD();

        return damage;
    }

    function heal(amount) {
        health = Math.min(
            CONFIG.maxHealth,
            health + Math.max(0, Number(amount) || 0)
        );

        renderHUD();

        return health;
    }

    function recoverStamina(delta) {
        if (!blocking) {
            stamina = Math.min(
                CONFIG.maxStamina,
                stamina + CONFIG.staminaRecovery * delta
            );
        }

        renderHUD();
    }

    function respawn() {
        health = CONFIG.maxHealth;
        stamina = CONFIG.maxStamina;
        blocking = false;

        const p = getPlayer();

        if (p && p.position) {
            p.position.y = 0;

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
        ) return;

        const key = event.key.toLowerCase();

        if (key === 'j') attack();
        if (key === 'k') setBlocking(true);
    }

    function onKeyUp(event) {
        if (event.key.toLowerCase() === 'k') {
            setBlocking(false);
        }
    }

    function update(delta) {
        if (health <= 0) return;

        recoverStamina(delta);
    }

    function loop(timestamp) {
        if (!installed) return;

        const seconds = timestamp / 1000;

        const delta = lastTime
            ? Math.min(seconds - lastTime, 0.05)
            : 0;

        lastTime = seconds;

        update(delta);

        requestAnimationFrame(loop);
    }

    function install() {
        if (installed) return;

        installed = true;

        createHUD();

        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('keyup', onKeyUp);

        requestAnimationFrame(loop);

        console.log('Brandov Combat installed');
    }

    window.BrandovCombat = {
        install,
        attack,
        takeDamage,
        heal,
        respawn,
        getState: function () {
            return {
                health,
                stamina,
                blocking,
                defeatedNPCs
            };
        },
        getConfig: () => ({ ...CONFIG })
    };

    install();
})();
