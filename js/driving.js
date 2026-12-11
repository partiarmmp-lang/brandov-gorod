(function () {
  'use strict';

  if (typeof THREE === 'undefined' || typeof animate !== 'function') {
    console.error('BrandovDriving: не найдена исходная 3D-система.');
    return;
  }

  const CONFIG = {
    acceleration: 34,
    braking: 75,
    friction: 7,
    maxForwardSpeed: 85,
    maxReverseSpeed: 28,
    steeringSpeed: 1.65,
    handbrakeFriction: 35,
    collisionRadius: 2.3,
    worldLimit: 1950,
    personWalkSpeed: 18,
    personTurnSpeed: 1.35,
    personInputSmooth: 8,
    personDeadZone: 0.12
  };

  let speedometer = null;
  let previousAnimate = animate;
  let lastDelta = 0;
  let installed = false;
  let smoothedPersonForward = 0;
  let smoothedPersonTurn = 0;

  function toast(message) {
    if (typeof showToast === 'function') {
      showToast(message);
    } else {
      console.log(message);
    }
  }

  function decorateCar(car, index) {
    if (!car || car.userData.brandovCar) return;

    car.userData.brandovCar = true;
    car.userData.vehiclePhysics = {
      speed: 0,
      wheels: [],
      maxSpeed: CONFIG.maxForwardSpeed
    };

    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: [0x2674c9, 0x9b3535, 0x27865c, 0x333b4a, 0xd3a63c][index % 5],
      roughness: 0.48,
      metalness: 0.35
    });

    const glassMaterial = new THREE.MeshStandardMaterial({
      color: 0x172b3b,
      roughness: 0.18,
      metalness: 0.5
    });

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.75, 2.05),
      bodyMaterial
    );

    roof.position.set(0, 1.55, -0.05);
    roof.castShadow = true;
    car.add(roof);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.55, 0.08),
      glassMaterial
    );

    windshield.position.set(0, 1.58, 0.97);
    car.add(windshield);

    const rearGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.5, 0.08),
      glassMaterial
    );

    rearGlass.position.set(0, 1.58, -1.08);
    car.add(rearGlass);

    const wheelGeometry = new THREE.CylinderGeometry(
      0.43, 0.43, 0.28, 16
    );

    const wheelMaterial = new THREE.MeshStandardMaterial({
      color: 0x171717,
      roughness: 0.9
    });

    const wheelPositions = [
      [-1.05, 0.43, 1.2],
      [1.05, 0.43, 1.2],
      [-1.05, 0.43, -1.2],
      [1.05, 0.43, -1.2]
    ];

    wheelPositions.forEach(position => {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);

      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(...position);
      wheel.castShadow = true;

      car.add(wheel);
      car.userData.vehiclePhysics.wheels.push(wheel);
    });

    const headlightMaterial = new THREE.MeshBasicMaterial({
      color: 0xfff2c4
    });

    [-0.65, 0.65].forEach(x => {
      const light = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.16, 0.08),
        headlightMaterial
      );

      light.position.set(x, 0.85, 2.03);
      car.add(light);
    });

    const rearLightMaterial = new THREE.MeshBasicMaterial({
      color: 0xff2222
    });

    [-0.65, 0.65].forEach(x => {
      const light = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.15, 0.08),
        rearLightMaterial
      );

      light.position.set(x, 0.85, -2.03);
      car.add(light);
    });
  }

  function decorateCars() {
    if (!Array.isArray(cars)) return;

    cars.forEach((car, index) => {
      decorateCar(car, index);
    });
  }

  function createSpeedometer() {
    if (speedometer) return;

    speedometer = document.createElement('div');
    speedometer.id = 'brandov-speedometer';

    speedometer.style.cssText = `
      position:fixed;
      right:22px;
      bottom:24px;
      z-index:99980;
      display:none;
      min-width:125px;
      padding:14px 18px;
      color:#fff;
      background:rgba(10,18,30,.88);
      border:1px solid rgba(255,210,90,.8);
      border-radius:14px;
      text-align:center;
      font-family:Arial,sans-serif;
      box-shadow:0 5px 25px #0008;
      pointer-events:none;
    `;

    speedometer.innerHTML = `
      <div style="font-size:11px;color:#c5cbd4">СКОРОСТЬ</div>
      <div id="brandov-speed-value"
        style="font-size:34px;font-weight:bold;color:#f5cf72">
        0
      </div>
      <div style="font-size:11px;color:#c5cbd4">км/ч</div>
      <div id="brandov-gear"
        style="margin-top:5px;font-size:12px;color:#fff">
        N
      </div>
    `;

    document.body.appendChild(speedometer);
  }

  function updateSpeedometer(speed) {
    if (!speedometer) return;

    const value = speedometer.querySelector('#brandov-speed-value');
    const gear = speedometer.querySelector('#brandov-gear');

    if (!isInCar || !currentCar || isInPlane) {
      speedometer.style.display = 'none';
      return;
    }

    speedometer.style.display = 'block';

    const kmh = Math.round(Math.abs(speed) * 1.25);

    value.textContent = kmh;
    gear.textContent = speed > 1 ? 'D' : speed < -1 ? 'R' : 'N';
  }

  function getDrivingInput() {
    let throttle = 0;
    let steering = 0;

    if (keys['w'] || keys['arrowup']) throttle += 1;
    if (keys['s'] || keys['arrowdown']) throttle -= 1;
    if (keys['a'] || keys['arrowleft']) steering -= 1;
    if (keys['d'] || keys['arrowright']) steering += 1;

    if (joyActive) {
      throttle = -joyVec.y;
      steering = joyVec.x;
    }

    return {
      throttle: Math.max(-1, Math.min(1, throttle)),
      steering: Math.max(-1, Math.min(1, steering)),
      brake: !!keys[' '],
      handbrake: !!keys['shift']
    };
  }

  function collidesAt(position, car) {
    if (Math.abs(position.x) > CONFIG.worldLimit ||
        Math.abs(position.z) > CONFIG.worldLimit) {
      return true;
    }

    if (!Array.isArray(buildings)) return false;

    for (const building of buildings) {
      if (!building || !building.position) continue;
      if (building.userData && building.userData.isPlot) continue;

      const width =
        building.geometry &&
        building.geometry.parameters &&
        building.geometry.parameters.width
          ? building.geometry.parameters.width * building.scale.x
          : 10;

      const depth =
        building.geometry &&
        building.geometry.parameters &&
        building.geometry.parameters.depth
          ? building.geometry.parameters.depth * building.scale.z
          : 10;

      const dx = Math.abs(position.x - building.position.x);
      const dz = Math.abs(position.z - building.position.z);

      if (
        dx < width / 2 + CONFIG.collisionRadius &&
        dz < depth / 2 + CONFIG.collisionRadius
      ) {
        return true;
      }
    }

    return false;
  }

  function updateVehicle(delta) {
    if (!isInCar || !currentCar || isInPlane) return;

    const car = currentCar;

    if (!car.userData.vehiclePhysics) {
      car.userData.vehiclePhysics = {
        speed: 0,
        wheels: [],
        maxSpeed: CONFIG.maxForwardSpeed
      };
    }

    const physics = car.userData.vehiclePhysics;
    const input = getDrivingInput();

    const maxForward = physics.maxSpeed || CONFIG.maxForwardSpeed;

    if (input.throttle > 0) {
      physics.speed += CONFIG.acceleration * input.throttle * delta;
    } else if (input.throttle < 0) {
      if (physics.speed > 2) {
        physics.speed -= CONFIG.braking * Math.abs(input.throttle) * delta;
      } else {
        physics.speed -= CONFIG.acceleration * 0.65 * Math.abs(input.throttle) * delta;
      }
    } else {
      const drag = CONFIG.friction * delta;

      if (physics.speed > 0) {
        physics.speed = Math.max(0, physics.speed - drag);
      } else {
        physics.speed = Math.min(0, physics.speed + drag);
      }
    }

    if (input.brake || input.handbrake) {
      const force = input.handbrake
        ? CONFIG.handbrakeFriction
        : CONFIG.braking;

      if (physics.speed > 0) {
        physics.speed = Math.max(0, physics.speed - force * delta);
      } else {
        physics.speed = Math.min(0, physics.speed + force * delta);
      }
    }

    physics.speed = Math.max(
      -CONFIG.maxReverseSpeed,
      Math.min(maxForward, physics.speed)
    );

    const speedFactor = Math.min(1, Math.abs(physics.speed) / 18);

    if (Math.abs(physics.speed) > 0.5) {
      car.rotation.y +=
        input.steering *
        CONFIG.steeringSpeed *
        speedFactor *
        delta *
        Math.sign(physics.speed);
    }

    const oldPosition = car.position.clone();

    const nextPosition = car.position.clone();

    nextPosition.x += Math.sin(car.rotation.y) * physics.speed * delta;
    nextPosition.z += Math.cos(car.rotation.y) * physics.speed * delta;

    if (collidesAt(nextPosition, car)) {
      physics.speed *= -0.12;
      nextPosition.copy(oldPosition);
    }

    car.position.copy(nextPosition);

    if (player) {
      player.position.copy(car.position);
      player.position.y = car.position.y;
    }

    physics.wheels.forEach(wheel => {
      wheel.rotation.x += physics.speed * delta * 0.65;
    });

    updateSpeedometer(physics.speed);
  }

  function updatePerson(delta) {
    if (!player) return;

    // Vertical joystick axis moves; horizontal axis turns.
    let forwardInput = 0;
    let turnInput = 0;

    if (keys['w'] || keys['arrowup']) forwardInput += 1;
    if (keys['s'] || keys['arrowdown']) forwardInput -= 1;
    if (keys['a'] || keys['arrowleft']) turnInput -= 1;
    if (keys['d'] || keys['arrowright']) turnInput += 1;

    if (joyActive) {
      forwardInput = -joyVec.y;
      turnInput = joyVec.x;
    }

    forwardInput = Math.max(-1, Math.min(1, forwardInput));
    turnInput = Math.max(-1, Math.min(1, turnInput));

    if (Math.abs(forwardInput) < CONFIG.personDeadZone) forwardInput = 0;
    if (Math.abs(turnInput) < CONFIG.personDeadZone) turnInput = 0;

    const blend = 1 - Math.exp(-CONFIG.personInputSmooth * delta);
    smoothedPersonForward +=
      (forwardInput - smoothedPersonForward) * blend;
    smoothedPersonTurn +=
      (turnInput - smoothedPersonTurn) * blend;

    // Turn smoothly without changing the camera's vertical angle.
    player.rotation.y +=
      smoothedPersonTurn * CONFIG.personTurnSpeed * delta;

    // Backward input moves opposite the facing direction without turning.
    const directionX = Math.sin(player.rotation.y);
    const directionZ = Math.cos(player.rotation.y);
    const distance = smoothedPersonForward * CONFIG.personWalkSpeed * delta;

    const next = player.position.clone();
    next.x += directionX * distance;
    next.z += directionZ * distance;

    if (!collidesAt(next, null)) {
      player.position.copy(next);
    }
  }

  function updatePlane(delta) {
    if (!currentCar) return;

    const input = getDrivingInput();

    const speed = 120;

    currentCar.rotation.y += input.steering * 0.8 * delta;

    currentCar.position.x +=
      Math.sin(currentCar.rotation.y) * input.throttle * speed * delta;

    currentCar.position.z +=
      Math.cos(currentCar.rotation.y) * input.throttle * speed * delta;

    currentCar.position.y = Math.max(
      3,
      currentCar.position.y + (keys[' '] ? -8 : 0) * delta
    );

    if (player) {
      player.position.copy(currentCar.position);
    }
  }

  function updateCamera() {
    if (!camera || !player) return;

    // Keep the existing third-person camera while driving or flying.
    if ((isInCar || isInPlane) && currentCar) {
      const target = currentCar;
      const distance = isInPlane ? 55 : 17;
      const height = isInPlane ? 28 : 8;

      const offset = new THREE.Vector3(0, height, distance);
      offset.applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        target.rotation.y
      );

      const desired = target.position.clone().add(offset);
      camera.position.lerp(desired, 0.09);
      camera.lookAt(
        target.position.x,
        target.position.y + 2.5,
        target.position.z
      );
      return;
    }

    // First-person camera: fixed eye height, looking horizontally forward.
    const eyeY = player.position.y + 1.65;
    const yaw = player.rotation.y;
    camera.position.set(player.position.x, eyeY, player.position.z);
    camera.lookAt(
      player.position.x + Math.sin(yaw) * 12,
      eyeY,
      player.position.z + Math.cos(yaw) * 12
    );
  }

  function enhancedAnimate() {
    requestAnimationFrame(animate);

    if (!clock || !scene || !renderer || !camera) return;

    const delta = Math.min(clock.getDelta(), 0.05);
    lastDelta = delta;

    if (isInsideInterior) {
      camera.position.set(0, 15, 20);
      camera.lookAt(0, 0, -10);

      updatePerson(delta);
      renderer.render(scene, camera);
      return;
    }

    if (isInPlane && currentCar) {
      updatePlane(delta);
    } else if (isInCar && currentCar) {
      updateVehicle(delta);
    } else {
      updatePerson(delta);

      if (typeof velY !== 'undefined') {
        velY -= 25 * delta;
        player.position.y += velY * delta;

        if (player.position.y <= 0) {
          player.position.y = 0;
          velY = 0;
          isGrounded = true;
        }
      }
    }

    updateCamera();

    if (window.BrandovEnvironment &&
        typeof window.BrandovEnvironment.update === 'function') {
      window.BrandovEnvironment.update(delta);
    }

    renderer.render(scene, camera);
  }

  function install() {
    if (installed) return;

    createSpeedometer();
    decorateCars();

    if (typeof buildCity === 'function') {
      const originalBuildCity = buildCity;

      buildCity = function (cityName) {
        originalBuildCity(cityName);
        decorateCars();
      };
    }

    animate = enhancedAnimate;
    installed = true;

    console.log('Brandov Driving: система управления подключена');
  }

  window.BrandovDriving = {
    install,
    getSpeed: function () {
      if (!currentCar || !currentCar.userData.vehiclePhysics) return 0;
      return currentCar.userData.vehiclePhysics.speed;
    },
    getConfig: function () {
      return Object.assign({}, CONFIG);
    },
    setMaxSpeed: function (value) {
      value = Number(value);

      if (!Number.isFinite(value) || value < 10 || value > 250) {
        return false;
      }

      CONFIG.maxForwardSpeed = value;
      return true;
    }
  };

  install();
})();