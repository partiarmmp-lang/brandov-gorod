
(function () {
    'use strict';

    if (window.BrandovTrafficAI) return;

    const CONFIG = {
        speed: 11,
        acceleration: 5,
        roadSpacing: 250,
        roadLimit: 1000,
        laneOffset: 5,
        turnChance: 0.22,
        intersectionStopDistance: 17,
        signalCycle: 24,
        minDistance: 13,
        maxCars: 20
    };

    let installed = false;
    let activeCars = [];
    let lastTime = 0;
    let animationStarted = false;

    const random = (min, max) =>
        min + Math.random() * (max - min);

    function getCars() {
        if (typeof cars !== 'undefined' && Array.isArray(cars)) {
            return cars;
        }

        return [];
    }

    function getCurrentPlayerCar() {
        if (typeof currentCar !== 'undefined') {
            return currentCar;
        }

        return null;
    }

    function isPlayerDriving() {
        return typeof isInCar !== 'undefined' && isInCar;
    }

    function nearestRoad(value) {
        return Math.round(value / CONFIG.roadSpacing) *
            CONFIG.roadSpacing;
    }

    function getRoadDirection(car) {
        const data = car.userData.trafficAI;

        return data.direction;
    }

    function setCarRotation(car, direction) {
        if (direction === 'east') car.rotation.y = Math.PI / 2;
        if (direction === 'west') car.rotation.y = -Math.PI / 2;
        if (direction === 'north') car.rotation.y = 0;
        if (direction === 'south') car.rotation.y = Math.PI;
    }

    function initializeCar(car, index) {
        if (!car || !car.position || !car.userData) return;

        const direction = Math.random() > 0.5
            ? 'east'
            : 'north';

        const roadX = nearestRoad(car.position.x);
        const roadZ = nearestRoad(car.position.z);

        const lane = index % 2 === 0
            ? CONFIG.laneOffset
            : -CONFIG.laneOffset;

        if (direction === 'east') {
            car.position.x = Math.max(
                -CONFIG.roadLimit,
                Math.min(CONFIG.roadLimit, car.position.x)
            );

            car.position.z = roadZ + lane;
        } else {
            car.position.z = Math.max(
                -CONFIG.roadLimit,
                Math.min(CONFIG.roadLimit, car.position.z)
            );

            car.position.x = roadX + lane;
        }

        car.userData.trafficAI = {
            direction,
            speed: random(5, CONFIG.speed),
            targetSpeed: random(8, CONFIG.speed),
            lane,
            stopped: false,
            turnCooldown: random(1, 5),
            lastIntersection: null,
            index
        };

        setCarRotation(car, direction);
    }

    function initializeTraffic() {
        activeCars = [];

        const source = getCars();
        const limit = Math.min(source.length, CONFIG.maxCars);

        for (let i = 0; i < limit; i++) {
            const car = source[i];

            if (!car || !car.position) continue;

            initializeCar(car, i);
            activeCars.push(car);
        }

        console.log(
            'Brandov Traffic AI: vehicles initialized:',
            activeCars.length
        );
    }

    function isNearIntersection(car) {
        const x = car.position.x;
        const z = car.position.z;

        const nearX = Math.abs(
            x - nearestRoad(x)
        ) < CONFIG.intersectionStopDistance;

        const nearZ = Math.abs(
            z - nearestRoad(z)
        ) < CONFIG.intersectionStopDistance;

        return nearX && nearZ;
    }

    function getSignalAllowsPass(car, time) {
        const data = car.userData.trafficAI;

        const cycle = CONFIG.signalCycle;
        const phase = (time + data.index * 3) % cycle;

        // Условный светофор: разные фазы для направлений.
        const horizontal = data.direction === 'east' ||
            data.direction === 'west';

        if (horizontal) {
            return phase < cycle * 0.48;
        }

        return phase >= cycle * 0.52;
    }

    function turnCar(car) {
        const data = car.userData.trafficAI;

        if (Math.random() > CONFIG.turnChance) return;

        const directions = {
            east: ['north', 'south'],
            west: ['north', 'south'],
            north: ['east', 'west'],
            south: ['east', 'west']
        };

        const options = directions[data.direction];
        const next = options[Math.floor(Math.random() * options.length)];

        data.direction = next;
        data.lane = data.lane > 0
            ? CONFIG.laneOffset
            : -CONFIG.laneOffset;

        setCarRotation(car, next);
    }

    function keepOnRoad(car) {
        const data = car.userData.trafficAI;

        if (data.direction === 'east' || data.direction === 'west') {
            car.position.z =
                nearestRoad(car.position.z) + data.lane;
        } else {
            car.position.x =
                nearestRoad(car.position.x) + data.lane;
        }

        car.position.x = Math.max(
            -CONFIG.roadLimit,
            Math.min(CONFIG.roadLimit, car.position.x)
        );

        car.position.z = Math.max(
            -CONFIG.roadLimit,
            Math.min(CONFIG.roadLimit, car.position.z)
        );
    }

    function distanceBetween(a, b) {
        const dx = a.position.x - b.position.x;
        const dz = a.position.z - b.position.z;

        return Math.sqrt(dx * dx + dz * dz);
    }

    function checkVehicleAhead(car) {
        const data = car.userData.trafficAI;

        for (const other of activeCars) {
            if (other === car) continue;
            if (!other.userData.trafficAI) continue;

            const distance = distanceBetween(car, other);

            if (distance > CONFIG.minDistance) continue;

            const sameLane =
                Math.abs(car.position.x - other.position.x) < 3 ||
                Math.abs(car.position.z - other.position.z) < 3;

            if (sameLane) {
                data.targetSpeed = Math.min(data.targetSpeed, 2);
                return true;
            }
        }

        data.targetSpeed = CONFIG.speed;
        return false;
    }

    function updateCar(car, delta, time) {
        if (!car || !car.userData.trafficAI) return;

        const data = car.userData.trafficAI;

        if (car === getCurrentPlayerCar() && isPlayerDriving()) {
            return;
        }

        data.turnCooldown -= delta;

        keepOnRoad(car);

        const atIntersection = isNearIntersection(car);

        if (atIntersection && data.turnCooldown <= 0) {
            if (!getSignalAllowsPass(car, time)) {
                data.targetSpeed = 0;
                data.stopped = true;
            } else {
                data.stopped = false;
                data.targetSpeed = CONFIG.speed;

                const intersectionKey =
                    Math.round(car.position.x / CONFIG.roadSpacing) +
                    ':' +
                    Math.round(car.position.z / CONFIG.roadSpacing);

                if (data.lastIntersection !== intersectionKey) {
                    turnCar(car);
                    data.lastIntersection = intersectionKey;
                    data.turnCooldown = 2.5;
                }
            }
        } else if (!data.stopped) {
            data.targetSpeed = CONFIG.speed;
        }

        if (checkVehicleAhead(car)) {
            data.targetSpeed = Math.min(data.targetSpeed, 2);
        }

        const difference = data.targetSpeed - data.speed;

        data.speed += Math.sign(difference) *
            Math.min(Math.abs(difference), CONFIG.acceleration * delta);

        if (Math.abs(data.speed) < 0.1) {
            data.speed = 0;
        }

        const movement = data.speed * delta;

        switch (data.direction) {
            case 'east':
                car.position.x += movement;
                break;

            case 'west':
                car.position.x -= movement;
                break;

            case 'north':
                car.position.z -= movement;
                break;

            case 'south':
                car.position.z += movement;
                break;
        }

        if (
            Math.abs(car.position.x) >= CONFIG.roadLimit ||
            Math.abs(car.position.z) >= CONFIG.roadLimit
        ) {
            car.position.x = random(-500, 500);
            car.position.z = random(-500, 500);
            data.direction = Math.random() > 0.5 ? 'east' : 'north';
            data.turnCooldown = 2;

            setCarRotation(car, data.direction);
        }
    }

    function update(delta, time) {
        if (!installed) return;

        const safeDelta = Math.min(delta, 0.05);

        activeCars.forEach(car => {
            updateCar(car, safeDelta, time);
        });
    }

    function animateTraffic(timestamp) {
        if (!animationStarted) return;

        const seconds = timestamp / 1000;

        const delta = lastTime
            ? Math.min(seconds - lastTime, 0.05)
            : 0;

        lastTime = seconds;

        update(delta, seconds);

        requestAnimationFrame(animateTraffic);
    }

    function startAnimation() {
        if (animationStarted) return;

        animationStarted = true;
        lastTime = 0;

        requestAnimationFrame(animateTraffic);
    }

    function install() {
        if (installed) return;

        installed = true;

        if (typeof buildCity === 'function') {
            const originalBuildCity = buildCity;

            buildCity = function () {
                const result = originalBuildCity.apply(this, arguments);

                initializeTraffic();

                return result;
            };
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function () {
                initializeTraffic();
                startAnimation();
            });
        } else {
            initializeTraffic();
            startAnimation();
        }

        console.log('Brandov Traffic AI installed');
    }

    window.BrandovTrafficAI = {
        install,
        initialize: initializeTraffic,
        update,
        getVehicles: () => activeCars.slice(),
        getConfig: () => ({ ...CONFIG }),
        setSpeed: function (speed) {
            CONFIG.speed = Math.max(1, Math.min(40, Number(speed) || 11));
        }
    };

    install();
})();
