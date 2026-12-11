
(function () {
    'use strict';

    if (window.BrandovPhysics) return;

    const CONFIG = {
        gravity: 24,
        jumpForce: 9,
        playerRadius: 1.1,
        collisionPadding: 0.15,
        maxFallSpeed: 35,
        maxDelta: 0.04,
        worldLimit: 1200,
        groundY: 0
    };

    let installed = false;
    let grounded = true;
    let verticalVelocity = 0;
    let previousPosition = null;
    let jumpRequested = false;
    let lastFrame = 0;
    let playerReference = null;

    function getPlayer() {
        return typeof player !== 'undefined' ? player : null;
    }

    function getBuildings() {
        return typeof buildings !== 'undefined' && Array.isArray(buildings)
            ? buildings
            : [];
    }

    function isDriving() {
        return (
            (typeof isInCar !== 'undefined' && isInCar) ||
            (typeof isInPlane !== 'undefined' && isInPlane)
        );
    }

    function requestJump() {
        jumpRequested = true;
    }

    function getBuildingBounds(building) {
        if (!building || !building.geometry) return null;
        if (typeof THREE === 'undefined') return null;

        building.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(building);

        return bounds.isEmpty() ? null : bounds;
    }

    function collidesAt(x, z, y) {
        const radius = CONFIG.playerRadius;
        const playerBottom = y;
        const playerTop = y + 2.8;

        for (const building of getBuildings()) {
            const bounds = getBuildingBounds(building);
            if (!bounds) continue;

            if (
                playerTop <= bounds.min.y ||
                playerBottom >= bounds.max.y
            ) {
                continue;
            }

            const minX = bounds.min.x - radius;
            const maxX = bounds.max.x + radius;
            const minZ = bounds.min.z - radius;
            const maxZ = bounds.max.z + radius;

            if (
                x > minX &&
                x < maxX &&
                z > minZ &&
                z < maxZ
            ) {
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

        if (!collidesAt(x, z, y)) {
            previousPosition.x = x;
            previousPosition.z = z;
            return;
        }

        const canMoveX = !collidesAt(
            x,
            previousPosition.z,
            y
        );

        const canMoveZ = !collidesAt(
            previousPosition.x,
            z,
            y
        );

        if (canMoveX && canMoveZ) {
            const dx = Math.abs(x - previousPosition.x);
            const dz = Math.abs(z - previousPosition.z);

            if (dx > dz) {
                p.position.x = x;
                p.position.z = previousPosition.z;
            } else {
                p.position.x = previousPosition.x;
                p.position.z = z;
            }
        } else if (canMoveX) {
            p.position.z = previousPosition.z;
        } else if (canMoveZ) {
            p.position.x = previousPosition.x;
        } else {
            p.position.x = previousPosition.x;
            p.position.z = previousPosition.z;
        }
    }

    function jump() {
        if (!grounded || isDriving()) return;

        verticalVelocity = CONFIG.jumpForce;
        grounded = false;
    }

    function update(delta) {
        const p = getPlayer();

        if (!p || !p.position) return;

        if (playerReference !== p) {
            playerReference = p;
            reset();
        }

        if (isDriving()) {
            previousPosition = null;
            verticalVelocity = 0;
            grounded = true;
            return;
        }

        delta = Math.min(
            Math.max(Number(delta) || 0, 0),
            CONFIG.maxDelta
        );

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

        if (!grounded) {
            verticalVelocity -= CONFIG.gravity * delta;
            verticalVelocity = Math.max(
                -CONFIG.maxFallSpeed,
                verticalVelocity
            );

            p.position.y += verticalVelocity * delta;

            if (p.position.y <= CONFIG.groundY) {
                p.position.y = CONFIG.groundY;
                verticalVelocity = 0;
                grounded = true;
            }
        } else {
            p.position.y = CONFIG.groundY;
        }

        resolveHorizontalCollision();

        p.position.x = Math.max(
            -CONFIG.worldLimit,
            Math.min(CONFIG.worldLimit, p.position.x)
        );

        p.position.z = Math.max(
            -CONFIG.worldLimit,
            Math.min(CONFIG.worldLimit, p.position.z)
        );
    }

    function loop(timestamp) {
        if (!installed) return;

        const seconds = timestamp / 1000;

        const delta = lastFrame
            ? Math.min(seconds - lastFrame, CONFIG.maxDelta)
            : 0;

        lastFrame = seconds;

        if (delta > 0) {
            update(delta);
        }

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

    function reset() {
        const p = getPlayer();

        verticalVelocity = 0;
        grounded = true;
        jumpRequested = false;

        if (p && p.position) {
            p.position.y = CONFIG.groundY;

            previousPosition = {
                x: p.position.x,
                z: p.position.z
            };
        } else {
            previousPosition = null;
        }
    }

    function install() {
        if (installed) return;

        installed = true;

        document.addEventListener('keydown', onKeyDown);

        function waitForPlayer() {
            if (!installed) return;

            const p = getPlayer();

            if (p) {
                playerReference = p;
                reset();
                requestAnimationFrame(loop);
            } else {
                setTimeout(waitForPlayer, 300);
            }
        }

        waitForPlayer();

        console.log('Brandov Physics installed');
    }

    window.BrandovPhysics = {
        install,
        update,
        jump: requestJump,
        reset,

        getState: function () {
            return {
                grounded,
                verticalVelocity,
                groundY: CONFIG.groundY
            };
        },

        setGravity: function (value) {
            CONFIG.gravity = Math.max(
                1,
                Math.min(60, Number(value) || 24)
            );
        },

        setJumpForce: function (value) {
            CONFIG.jumpForce = Math.max(
                1,
                Math.min(25, Number(value) || 9)
            );
        },

        setPlayerRadius: function (value) {
            CONFIG.playerRadius = Math.max(
                0.3,
                Math.min(3, Number(value) || 1.1)
            );
        }
    };

    install();
})();
