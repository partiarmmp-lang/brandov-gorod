
(function () {
  'use strict';

  if (typeof THREE === 'undefined') {
    console.error('BrandovNPC: Three.js не найден.');
    return;
  }

  const CONFIG = {
    population: 45,
    walkingSpeedMin: 1.8,
    walkingSpeedMax: 3.8,
    detectionDistance: 14,
    personalSpace: 2.5,
    worldLimit: 950
  };

  const NAMES = [
    'Александр', 'Михаил', 'Сергей', 'Николай',
    'Дмитрий', 'Андрей', 'Иван', 'Павел',
    'Мария', 'Анна', 'Елена', 'Ольга',
    'Екатерина', 'Татьяна', 'Виктория', 'Наталья',
    'Владимир', 'Артём', 'Константин', 'Юрий'
  ];

  const ROLES = [
    { name: 'Гражданин', color: 0x547b9f },
    { name: 'Рабочий', color: 0x9a7548 },
    { name: 'Студент', color: 0x536d9b },
    { name: 'Торговец', color: 0x568b67 },
    { name: 'Врач', color: 0xffffff },
    { name: 'Полицейский', color: 0x273c69 },
    { name: 'Священнослужитель', color: 0x252525 }
  ];

  let population = [];
  let populationGroup = null;
  let installed = false;
  let lastCity = '';

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function choose(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  // Совместимая с Three.js r128 модель жителя.
  function makeCharacter(name, role) {
    const npc = new THREE.Group();

    const clothes = new THREE.MeshStandardMaterial({
      color: role.color,
      roughness: 0.85
    });

    const skin = new THREE.MeshStandardMaterial({
      color: 0xe3b995,
      roughness: 0.9
    });

    // Вместо отсутствующей CapsuleGeometry используем CylinderGeometry.
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.43, 1.35, 8),
      clothes
    );

    body.position.y = 1.1;
    body.castShadow = true;
    npc.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 10),
      skin
    );

    head.position.y = 2.05;
    head.castShadow = true;
    npc.add(head);

    const leftLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.65, 0.24),
      clothes
    );

    leftLeg.position.set(-0.2, 0.38, 0);
    npc.add(leftLeg);

    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.2;
    npc.add(rightLeg);

    const leftArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.7, 0.2),
      clothes
    );

    leftArm.position.set(-0.52, 1.25, 0);
    npc.add(leftArm);

    const rightArm = leftArm.clone();
    rightArm.position.x = 0.52;
    npc.add(rightArm);

    npc.userData = {
      name,
      role: role.name,
      ai: true
    };

    npc.userData.animation = {
      leftLeg,
      rightLeg,
      leftArm,
      rightArm
    };

    return npc;
  }

  function isSafePosition(x, z) {
    if (
      Math.abs(x) > CONFIG.worldLimit ||
      Math.abs(z) > CONFIG.worldLimit
    ) {
      return false;
    }

    if (Array.isArray(buildings)) {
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

        if (
          Math.abs(x - building.position.x) < width / 2 + 5 &&
          Math.abs(z - building.position.z) < depth / 2 + 5
        ) {
          return false;
        }
      }
    }

    return true;
  }

  function findDestination(npc) {
    for (let attempt = 0; attempt < 20; attempt++) {
      const angle = random(0, Math.PI * 2);
      const distance = random(25, 120);

      const x = npc.position.x + Math.cos(angle) * distance;
      const z = npc.position.z + Math.sin(angle) * distance;

      if (isSafePosition(x, z)) {
        return new THREE.Vector3(x, 0, z);
      }
    }

    return new THREE.Vector3(
      random(-250, 250),
      0,
      random(-250, 250)
    );
  }

  function createCitizen(index) {
    const role = choose(ROLES);
    const name = choose(NAMES) + ' — ' + role.name.toLowerCase();

    const npc = makeCharacter(name, role);

    let x = 0;
    let z = 0;

    for (let attempt = 0; attempt < 30; attempt++) {
      x = random(-400, 400);
      z = random(-400, 400);

      if (isSafePosition(x, z)) break;
    }

    npc.position.set(x, 0, z);

    npc.userData.walking = {
      speed: random(
        CONFIG.walkingSpeedMin,
        CONFIG.walkingSpeedMax
      ),
      destination: findDestination(npc),
      pause: random(0, 3),
      phase: random(0, Math.PI * 2),
      state: 'walking',
      index
    };

    populationGroup.add(npc);
    population.push(npc);

    return npc;
  }

  function removePopulation() {
    if (populationGroup && populationGroup.parent) {
      populationGroup.parent.remove(populationGroup);
    }

    population = [];
    populationGroup = null;
  }

  function createPopulation() {
    if (!cityGroup) return;

    try {
      removePopulation();

      populationGroup = new THREE.Group();

      for (let i = 0; i < CONFIG.population; i++) {
        createCitizen(i);
      }

      cityGroup.add(populationGroup);

      lastCity = currentCity || 'unknown';

      console.log(
        'BrandovNPC: создано жителей:',
        population.length,
        'город:',
        lastCity
      );

      updatePopulationPanel();
    } catch (error) {
      console.error(
        'BrandovNPC: ошибка создания жителей. Город продолжает запускаться.',
        error
      );

      removePopulation();
    }
  }

  function avoidOtherPeople(npc, direction) {
    const result = direction.clone();

    for (const other of population) {
      if (other === npc) continue;

      const distance = npc.position.distanceTo(other.position);

      if (
        distance > 0.01 &&
        distance < CONFIG.personalSpace
      ) {
        const away = npc.position.clone().sub(other.position);
        away.y = 0;

        if (away.lengthSq() > 0.001) {
          away.normalize();

          result.add(
            away.multiplyScalar(
              (CONFIG.personalSpace - distance) * 0.5
            )
          );
        }
      }
    }

    if (result.lengthSq() > 0.001) {
      result.normalize();
    }

    return result;
  }

  function updateCitizen(npc, delta) {
    const data = npc.userData.walking;

    if (!data) return;

    data.phase += delta * data.speed * 4;

    const animation = npc.userData.animation;

    if (animation) {
      const swing = Math.sin(data.phase) * 0.45;

      animation.leftLeg.rotation.x = swing;
      animation.rightLeg.rotation.x = -swing;
      animation.leftArm.rotation.x = -swing * 0.7;
      animation.rightArm.rotation.x = swing * 0.7;
    }

    if (data.pause > 0) {
      data.pause -= delta;
      return;
    }

    if (
      typeof player !== 'undefined' &&
      player &&
      !isInsideInterior &&
      !isInCar &&
      !isInPlane
    ) {
      const distance = npc.position.distanceTo(player.position);

      if (distance < CONFIG.detectionDistance) {
        const direction = npc.position.clone().sub(player.position);

        direction.y = 0;

        if (direction.lengthSq() > 0.001) {
          direction.normalize();

          npc.position.add(
            direction.multiplyScalar(data.speed * 1.2 * delta)
          );

          npc.rotation.y = Math.atan2(
            direction.x,
            direction.z
          );

          data.state = 'avoiding';
          return;
        }
      }
    }

    const destination = data.destination;

    const direction = destination.clone().sub(npc.position);
    direction.y = 0;

    const distance = direction.length();

    if (distance < 3) {
      data.destination = findDestination(npc);
      data.pause = random(1, 4);
      data.state = 'resting';
      return;
    }

    direction.normalize();

    const safeDirection = avoidOtherPeople(npc, direction);

    const movement = safeDirection.multiplyScalar(
      data.speed * delta
    );

    const nextX = npc.position.x + movement.x;
    const nextZ = npc.position.z + movement.z;

    if (isSafePosition(nextX, nextZ)) {
      npc.position.x = nextX;
      npc.position.z = nextZ;
    } else {
      data.destination = findDestination(npc);
    }

    npc.rotation.y = Math.atan2(
      movement.x,
      movement.z
    );

    data.state = 'walking';
  }

  function update(delta) {
    if (!population.length || !populationGroup) return;

    for (const npc of population) {
      updateCitizen(npc, delta);
    }
  }

  function createPopulationPanel() {
    if (document.getElementById('brandov-population-panel')) {
      return;
    }

    const panel = document.createElement('div');

    panel.id = 'brandov-population-panel';

    panel.style.cssText = `
      position:fixed;
      left:18px;
      bottom:18px;
      z-index:99970;
      padding:10px 14px;
      color:#fff;
      background:rgba(15,25,38,.85);
      border:1px solid rgba(255,255,255,.2);
      border-radius:10px;
      font:12px Arial,sans-serif;
      pointer-events:none;
    `;

    document.body.appendChild(panel);
    updatePopulationPanel();
  }

  function updatePopulationPanel() {
    const panel = document.getElementById(
      'brandov-population-panel'
    );

    if (!panel) return;

    panel.textContent =
      'Жители города: ' + population.length;
  }

  function install() {
    if (installed) return;

    if (typeof buildCity !== 'function') {
      console.warn('BrandovNPC: buildCity не найдена.');
      return;
    }

    const originalBuildCity = buildCity;

    buildCity = function (cityName) {
      originalBuildCity(cityName);

      try {
        createPopulation();
      } catch (error) {
        console.error('BrandovNPC: ошибка после создания города:', error);
      }

      updatePopulationPanel();
    };

    createPopulationPanel();

    let previous = performance.now();

    function loop(now) {
      requestAnimationFrame(loop);

      const delta = Math.min(
        (now - previous) / 1000,
        0.05
      );

      previous = now;

      try {
        update(delta);
      } catch (error) {
        console.error('BrandovNPC: ошибка обновления жителей:', error);
      }
    }

    requestAnimationFrame(loop);

    installed = true;

    console.log('BrandovNPC: система жителей подключена.');
  }

  window.BrandovNPC = {
    install,

    update,

    rebuild: createPopulation,

    getPopulation: function () {
      return population.length;
    },

    getCitizens: function () {
      return population.map(npc => ({
        name: npc.userData.name,
        role: npc.userData.role,
        x: npc.position.x,
        z: npc.position.z,
        state: npc.userData.walking.state
      }));
    },

    getConfig: function () {
      return Object.assign({}, CONFIG);
    },

    setPopulation: function (amount) {
      amount = Math.floor(Number(amount));

      if (
        !Number.isFinite(amount) ||
        amount < 0 ||
        amount > 200
      ) {
        return false;
      }

      CONFIG.population = amount;

      try {
        createPopulation();
        updatePopulationPanel();
        return true;
      } catch (error) {
        console.error('BrandovNPC: не удалось изменить население:', error);
        return false;
      }
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install);
  } else {
    install();
  }
})();
