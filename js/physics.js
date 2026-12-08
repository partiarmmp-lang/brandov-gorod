
(function () {
    'use strict';

    if (window.BrandovPhysics) return;

    const CONFIG = {
        gravity: 24,
        jumpForce: 9,
        groundY: null,
        playerRadius: 1.1,
        collisionPadding: 1.2,
        maxFallSpeed: 35
    };

    let installed = false;
    let grounded = false;
    let verticalVelocity = 0;
    let previousPosition = null;
    let jumpRequested = false;
    let lastFrame = 0;

    function getPlayer() {
        return typeof player !== 'undefined' ? player : null;
    }

    function getBuildings() {
        return typeof buildings !== 'undefined' && Array.isArray(buildings)
            ? buildings
            : [];
    }

    function getGroundHeight() {
        const p = getPlayer();
        if (!p) return 0;

        if (CONFIG.groundY === null) {
            CONFIG.groundY = p.position.y;
        }

        return CONFIG.groundY;
    }

    function requestJump() {
        jumpRequested = true;
    }

    function isNearGround(y, ground) {
        return y <= ground + 0.08;
    }

    function jump() {
        if (!grounded) return;

        verticalVelocity = CONFIG.jumpForce;
        grounded = false;
    }

    function getBuildingBounds(building) {
        if (!building || !building.geometry) return null;

        const T = typeof THREE !== 'undefined' ? THREE : null;
        if (!T) return null;

        building.updateMatrixWorld(true);

        const box = new T.Box3().setFromObject(building);

        if (box.isEmpty()) return null;

        return box;
    }

    function collidesWithBuilding(x, z, y) {
        const T = typeof THREE !== 'undefined' ? THREE : null;
        if (!T) return false;

        const point = new T.Vector3(x, y, z);

        for (const building of getBuildings()) {
            const bounds = getBuildingBounds(building);
            if (!bounds) continue;

            const expanded = bounds.clone();

            expanded.min.x -= CONFIG.playerRadius;
            expanded.max.x += CONFIG.playerRadius;
            expanded.min.z -= CONFIG.playerRadius;
            expanded.max.z += CONFIG.playerRadius;

            // Не считаем столкновением объекты выше головы персонажа.
            if (point.y > bounds.max.y + 2) continue;

            if (expanded.containsPoint(point)) {
                return true;
            }
        }

        return false;
    }

    function resolveHorizontalCollision() {
        const p = getPlayer();
        if (!p || !previousPosition) return;

        const x = p.position.x;
        const z = p.position.z;
        const y = p.position.y;

        if (!collidesWithBuilding(x, z, y)) {
            previousPosition.x = x;
            previousPosition.z = z;
            return;
        }

        // Сначала пробуем сохранить движение по одной оси.
        const canMoveX = !collidesWithBuilding(
            x,
            previousPosition.z,
            y
        );

        const canMoveZ = !collidesWithBuilding(
            previousPosition.x,
            z,
            y
        );

        if (canMoveX) {
            p.position.z = previousPosition.z;
        } else if (canMoveZ) {
            p.position.x = previousPosition.x;
        } else {
            p.position.x = previousPosition.x;
            p.position.z = previousPosition.z;
        }
    }

    function update(delta) {
        const p = getPlayer();
        if (!p || !p.position) return;

        // Не вмешиваемся в движение автомобиля и самолёта.
        if (
            (typeof isInCar !== 'undefined' && isInCar) ||
            (typeof isInPlane !== 'undefined' && isInPlane)
        ) {
            previousPosition = null;
            verticalVelocity = 0;
            return;
        }

        const ground = getGroundHeight();

        if (!previousPosition) {
            previousPosition = {
                x: p.position.x,
                z: p.position.z
            };
        }

        if (jumpRequested) {
            jumpRequested = false;
            jump();
        }

        verticalVelocity -= CONFIG.gravity * delta;
        verticalVelocity = Math.max(
            -CONFIG.maxFallSpeed,
            verticalVelocity
        );

        p.position.y += verticalVelocity * delta;

        if (isNearGround(p.position.y, ground)) {
            p.position.y = ground;
            verticalVelocity = 0;
            grounded = true;
        } else {
            grounded = false;
        }

        resolveHorizontalCollision();
    }

    function loop(timestamp) {
        if (!installed) return;

        const seconds = timestamp / 1000;

        const delta = lastFrame
            ? Math.min(seconds - lastFrame, 0.04)
            : 0;

        lastFrame = seconds;

        if (delta > 0) update(delta);

        requestAnimationFrame(loop);
    }

    function onKeyDown(event) {
        if (
            event.code === 'Space' &&
            !event.repeat &&
            !event.target.matches('input, textarea, select')
        ) {
            event.preventDefault();
            requestJump();
        }
    }

    function resetGround() {
        const p = getPlayer();
        if (!p) return;

        CONFIG.groundY = p.position.y;
        verticalVelocity = 0;
        grounded = true;

        previousPosition = {
            x: p.position.x,
            z: p.position.z
        };
    }

    function install() {
        if (installed) return;

        installed = true;

        document.addEventListener('keydown', onKeyDown);

        // Персонаж может появиться только после запуска игры.
        const waitForPlayer = function () {
            if (getPlayer()) {
                resetGround();
                requestAnimationFrame(loop);
            } else {
                setTimeout(waitForPlayer, 300);
            }
        };

        waitForPlayer();

        console.log('Brandov Physics installed');
    }

    window.BrandovPhysics = {
        install,
        update,
        jump: requestJump,
        reset: resetGround,
        getState: function () {
            return {
                grounded,
                verticalVelocity,
                groundY: CONFIG.groundY
            };
        },
        setGravity: function (value) {
            CONFIG.gravity = Math.max(1, Math.min(60, Number(value) || 24));
        },
        setJumpForce: function (value) {
            CONFIG.jumpForce = Math.max(1, Math.min(25, Number(value) || 9));
        }
    };

    install();
})();
