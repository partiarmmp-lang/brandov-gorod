
(function () {
    "use strict";

    if (window.BrandovTrafficAI) return;

    /*
     * БРЕНДОВ ГОРОД — TRAFFIC AI V2
     *
     * Интеллект дорожного движения:
     * - движение по полосам;
     * - перекрёстки и светофоры;
     * - повороты;
     * - дистанция между автомобилями;
     * - реакция на автомобиль игрока;
     * - плавное ускорение и торможение;
     * - возвращение автомобилей в дорожную сеть.
     *
     * Работает с существующим массивом cars.
     */

    const CONFIG = {
        speed: 13,
        acceleration: 5,
        braking: 12,

        roadSpacing: 250,
        roadLimit: 1000,
        laneOffset: 5,

        turnChance: 0.25,
        intersectionStopDistance: 17,
        intersectionCrossDistance: 3,

        signalCycle: 24,
        signalOffset: 3,

        minDistance: 16,
        safeDistance: 9,

        maxCars: 20,
        laneCorrection: 5,

        boundaryMargin: 30
    };

    let installed = false;
    let activeCars = [];
    let lastTime = 0;
    let animationStarted = false;
    let paused = false;

    const random = (min, max) =>
        min + Math.random() * (max - min);

    const clamp = (value, min, max) =>
        Math.max(min, Math.min(max, value));

    function getCars() {
        if (typeof cars !== "undefined" &&
            Array.isArray(cars)) {
            return cars;
        }

        return [];
    }

    function getPlayerCar() {
        return typeof currentCar !== "undefined"
            ? currentCar
            : null;
    }

    function isPlayerDriving() {
        return typeof isInCar !== "undefined" && isInCar;
    }

    function nearestRoad(value) {
        return Math.round(value / CONFIG.roadSpacing) *
            CONFIG.roadSpacing;
    }

    function isHorizontal(direction) {
        return direction === "east" ||
            direction === "west";
    }

    function getDirectionVector(direction) {
        switch (direction) {
            case "east":
                return { x: 1, z: 0 };

            case "west":
                return { x: -1, z: 0 };

            case "north":
                return { x: 0, z: -1 };

            case "south":
                return { x: 0, z: 1 };

            default:
                return { x: 0, z: 0 };
        }
    }

    function setCarRotation(car, direction) {
        switch (direction) {
            case "east":
                car.rotation.y = Math.PI / 2;
                break;

            case "west":
                car.rotation.y = -Math.PI / 2;
                break;

            case "north":
                car.rotation.y = 0;
                break;

            case "south":
                car.rotation.y = Math.PI;
                break;
        }
    }

    function chooseInitialDirection() {
        return Math.random() > 0.5
            ? "east"
            : "north";
    }

    function initializeCar(car, index) {
        if (!car || !car.position || !car.userData) {
            return;
        }

        const direction = chooseInitialDirection();

        const lane = index % 2 === 0
            ? CONFIG.laneOffset
            : -CONFIG.laneOffset;

        if (isHorizontal(direction)) {
            car.position.z =
                nearestRoad(car.position.z) + lane;
        } else {
            car.position.x =
                nearestRoad(car.position.x) + lane;
        }

        car.position.x = clamp(
            car.position.x,
            -CONFIG.roadLimit,
            CONFIG.roadLimit
        );

        car.position.z = clamp(
            car.position.z,
            -CONFIG.roadLimit,
            CONFIG.roadLimit
        );

        car.userData.trafficAI = {
            direction: direction,

            speed: random(3, 7),
            targetSpeed: random(8, CONFIG.speed),

            lane: lane,

            stopped: false,
            turnCooldown: random(2, 5),

            lastIntersection: null,
            currentIntersection: null,

            index: index,
            initialized: true
        };

        setCarRotation(car, direction);
    }

    function initializeTraffic() {
        activeCars = [];

        const source = getCars();
        const limit = Math.min(
            source.length,
            CONFIG.maxCars
        );

        for (let i = 0; i < limit; i++) {
            const car = source[i];

            if (!car || !car.position) continue;

            initializeCar(car, i);
            activeCars.push(car);
        }

        console.log(
            "Brandov Traffic AI: машин подключено:",
            activeCars.length
        );
    }

    function getNextIntersection(car) {
        const direction = car.userData.trafficAI.direction;
        const spacing = CONFIG.roadSpacing;

        let coordinate;
        let distance;

        switch (direction) {
            case "east":
                coordinate =
                    (Math.floor(car.position.x / spacing) + 1) *
                    spacing;

                distance = coordinate - car.position.x;
                break;

            case "west":
                coordinate =
                    (Math.ceil(car.position.x / spacing) - 1) *
                    spacing;

                distance = car.position.x - coordinate;
                break;

            case "north":
                coordinate =
                    (Math.ceil(car.position.z / spacing) - 1) *
                    spacing;

                distance = car.position.z - coordinate;
                break;

            case "south":
                coordinate =
                    (Math.floor(car.position.z / spacing) + 1) *
                    spacing;

                distance = coordinate - car.position.z;
                break;
        }

        return {
            coordinate,
            distance: Math.max(0, distance)
        };
    }

    function getIntersectionKey(car) {
        return (
            Math.round(car.position.x / CONFIG.roadSpacing) +
            ":" +
            Math.round(car.position.z / CONFIG.roadSpacing)
        );
    }

    function getSignalAllowsPass(car, time) {
        const data = car.userData.trafficAI;

        const cycle = CONFIG.signalCycle;

        const phase =
            (time + data.index * CONFIG.signalOffset) % cycle;

        const horizontal = isHorizontal(data.direction);

        if (horizontal) {
            return phase < cycle * 0.48;
        }

        return phase >= cycle * 0.52;
    }

    function chooseTurn(direction) {
        const turns = {
            east: ["north", "south"],
            west: ["north", "south"],
            north: ["east", "west"],
            south: ["east", "west"]
        };

        const available = turns[direction];

        return available[
            Math.floor(Math.random() * available.length)
        ];
    }

    function changeDirection(car, nextDirection) {
        const data = car.userData.trafficAI;

        const lane = data.lane >= 0
            ? CONFIG.laneOffset
            : -CONFIG.laneOffset;

        data.direction = nextDirection;
        data.lane = lane;

        if (isHorizontal(nextDirection)) {
            car.position.z =
                nearestRoad(car.position.z) + lane;
        } else {
            car.position.x =
                nearestRoad(car.position.x) + lane;
        }

        setCarRotation(car, nextDirection);
    }

    function processIntersection(car, delta, time) {
        const data = car.userData.trafficAI;
        const intersection = getNextIntersection(car);

        data.turnCooldown -= delta;

        const nearIntersection =
            intersection.distance <=
            CONFIG.intersectionStopDistance;

        if (!nearIntersection) {
            data.stopped = false;
            data.targetSpeed = CONFIG.speed;
            return;
        }

        const signalGreen = getSignalAllowsPass(car, time);

        if (!signalGreen) {
            data.stopped = true;
            data.targetSpeed = 0;
            return;
        }

        data.stopped = false;

        if (
            intersection.distance <=
                CONFIG.intersectionCrossDistance &&
            data.turnCooldown <= 0
        ) {
            const key = getIntersectionKey(car);

            if (data.lastIntersection !== key) {
                if (Math.random() < CONFIG.turnChance) {
                    const nextDirection =
                        chooseTurn(data.direction);

                    changeDirection(car, nextDirection);
                }

                data.lastIntersection = key;
                data.turnCooldown = 3;
            }
        }

        if (data.targetSpeed <= 0) {
            data.targetSpeed = CONFIG.speed;
        }
    }

    function keepOnRoad(car, delta) {
        const data = car.userData.trafficAI;

        const correction = Math.min(
            1,
            CONFIG.laneCorrection * delta
        );

        if (isHorizontal(data.direction)) {
            const targetZ =
                nearestRoad(car.position.z) + data.lane;

            car.position.z +=
                (targetZ - car.position.z) * correction;
        } else {
            const targetX =
                nearestRoad(car.position.x) + data.lane;

            car.position.x +=
                (targetX - car.position.x) * correction;
        }
    }

    function getForwardDistance(car, other) {
        const direction = getDirectionVector(
            car.userData.trafficAI.direction
        );

        const dx = other.position.x - car.position.x;
        const dz = other.position.z - car.position.z;

        return dx * direction.x + dz * direction.z;
    }

    function getSideDistance(car, other) {
        const direction = car.userData.trafficAI.direction;

        if (isHorizontal(direction)) {
            return Math.abs(
                car.position.z - other.position.z
            );
        }

        return Math.abs(
            car.position.x - other.position.x
        );
    }

    function checkVehicleAhead(car) {
        const data = car.userData.trafficAI;

        for (const other of activeCars) {
            if (other === car) continue;
            if (!other || !other.position) continue;

            const otherData =
                other.userData &&
                other.userData.trafficAI;

            if (!otherData) continue;

            const sideDistance =
                getSideDistance(car, other);

            if (sideDistance > 3.5) continue;

            const forwardDistance =
                getForwardDistance(car, other);

            if (
                forwardDistance > 0 &&
                forwardDistance < CONFIG.minDistance
            ) {
                const safeSpeed =
                    forwardDistance < CONFIG.safeDistance
                        ? 0
                        : Math.min(
                            CONFIG.speed,
                            forwardDistance * 0.5
                        );

                data.targetSpeed = Math.min(
                    data.targetSpeed,
                    safeSpeed
                );

                return true;
            }
        }

        const playerCar = getPlayerCar();

        if (
            playerCar &&
            playerCar !== car &&
            playerCar.position &&
            isPlayerDriving()
        ) {
            const sideDistance =
                getSideDistance(car, playerCar);

            const forwardDistance =
                getForwardDistance(car, playerCar);

            if (
                sideDistance < 3.5 &&
                forwardDistance > 0 &&
                forwardDistance < CONFIG.minDistance
            ) {
                data.targetSpeed = Math.min(
                    data.targetSpeed,
                    forwardDistance < CONFIG.safeDistance
                        ? 0
                        : 2
                );

                return true;
            }
        }

        return false;
    }

    function accelerate(car, delta) {
        const data = car.userData.trafficAI;

        const difference =
            data.targetSpeed - data.speed;

        const rate = difference < 0
            ? CONFIG.braking
            : CONFIG.acceleration;

        data.speed +=
            Math.sign(difference) *
            Math.min(
                Math.abs(difference),
                rate * delta
            );

        if (Math.abs(data.speed) < 0.08) {
            data.speed = 0;
        }
    }

    function moveCar(car, delta) {
        const data = car.userData.trafficAI;

        if (data.speed <= 0) return;

        const movement = data.speed * delta;

        switch (data.direction) {
            case "east":
                car.position.x += movement;
                break;

            case "west":
                car.position.x -= movement;
                break;

            case "north":
                car.position.z -= movement;
                break;

            case "south":
                car.position.z += movement;
                break;
        }
    }

    function wrapAtBoundary(car) {
        const data = car.userData.trafficAI;
        const limit = CONFIG.roadLimit +
            CONFIG.boundaryMargin;

        if (data.direction === "east" &&
            car.position.x > limit) {
            car.position.x = -limit;
        }

        if (data.direction === "west" &&
            car.position.x < -limit) {
            car.position.x = limit;
        }

        if (data.direction === "north" &&
            car.position.z < -limit) {
            car.position.z = limit;
        }

        if (data.direction === "south" &&
            car.position.z > limit) {
            car.position.z = -limit;
        }
    }

    function updateCar(car, delta, time) {
        if (!car || !car.userData ||
            !car.userData.trafficAI) {
            return;
        }

        const data = car.userData.trafficAI;

        // Машина игрока не управляется искусственным интеллектом.
        if (
            car === getPlayerCar() &&
            isPlayerDriving()
        ) {
            return;
        }

        processIntersection(car, delta, time);

        keepOnRoad(car, delta);

        checkVehicleAhead(car);

        accelerate(car, delta);

        moveCar(car, delta);

        wrapAtBoundary(car);
    }

    function update(delta, time) {
        if (!installed || paused) return;

        const safeDelta = clamp(delta, 0, 0.05);

        activeCars.forEach(function (car) {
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

    function pause() {
        paused = true;
    }

    function resume() {
        paused = false;
        lastTime = 0;
    }

    function install() {
        if (installed) return;

        installed = true;

        if (typeof buildCity === "function") {
            const originalBuildCity = buildCity;

            buildCity = function () {
                const result =
                    originalBuildCity.apply(this, arguments);

                initializeTraffic();

                return result;
            };
        }

        if (document.readyState === "loading") {
            document.addEventListener(
                "DOMContentLoaded",
                function () {
                    initializeTraffic();
                    startAnimation();
                }
            );
        } else {
            initializeTraffic();
            startAnimation();
        }

        console.log("Brandov Traffic AI V2 installed.");
    }

    window.BrandovTrafficAI = {
        install: install,
        initialize: initializeTraffic,
        update: update,

        pause: pause,
        resume: resume,

        getVehicles: function () {
            return activeCars.slice();
        },

        getConfig: function () {
            return { ...CONFIG };
        },

        setSpeed: function (speed) {
            const value = Number(speed);

            if (!Number.isFinite(value)) return;

            CONFIG.speed = clamp(value, 1, 40);
        },

        setTurnChance: function (chance) {
            const value = Number(chance);

            if (!Number.isFinite(value)) return;

            CONFIG.turnChance = clamp(value, 0, 1);
        }
    };

    install();

})();
