
(function () {
  'use strict';

  if (typeof THREE === 'undefined') {
    console.error('BrandovInfrastructure: Three.js не найден.');
    return;
  }

  const SETTINGS = {
    roadWidth: 20,
    sidewalkWidth: 4,
    blockSize: 250,
    roadLength: 2200,
    trafficCount: 12,
    lampSpacing: 100
  };

  let infrastructureGroup = null;
  let trafficGroup = null;
  let trafficCars = [];
  let lastCity = '';

  const materials = {
    road: new THREE.MeshStandardMaterial({
      color: 0x292d32,
      roughness: 0.96
    }),
    sidewalk: new THREE.MeshStandardMaterial({
      color: 0x9a9b98,
      roughness: 0.9
    }),
    line: new THREE.MeshBasicMaterial({
      color: 0xf1e8c7
    }),
    yellowLine: new THREE.MeshBasicMaterial({
      color: 0xe9bd45
    }),
    lamp: new THREE.MeshStandardMaterial({
      color: 0x30353b,
      metalness: 0.65,
      roughness: 0.4
    }),
    lampLight: new THREE.MeshBasicMaterial({
      color: 0xffe6a1
    })
  };

  function addBox(parent, width, height, depth, material, x, y, z) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
  }

  function addRoad(x, z, horizontal) {
    const length = SETTINGS.roadLength;
    const width = SETTINGS.roadWidth;

    if (horizontal) {
      addBox(
        infrastructureGroup,
        length,
        0.12,
        width,
        materials.road,
        x,
        0.07,
        z
      );

      addBox(
        infrastructureGroup,
        length,
        0.13,
        SETTINGS.sidewalkWidth,
        materials.sidewalk,
        x,
        0.1,
        z - width / 2 - SETTINGS.sidewalkWidth / 2
      );

      addBox(
        infrastructureGroup,
        length,
        0.13,
        SETTINGS.sidewalkWidth,
        materials.sidewalk,
        x,
        0.1,
        z + width / 2 + SETTINGS.sidewalkWidth / 2
      );

      for (let offset = -length / 2 + 20; offset < length / 2; offset += 24) {
        addBox(
          infrastructureGroup,
          11,
          0.025,
          0.25,
          materials.line,
          x + offset,
          0.145,
          z
        );
      }

      addBox(
        infrastructureGroup,
        length,
        0.025,
        0.2,
        materials.yellowLine,
        x,
        0.15,
        z - 1
      );

      addBox(
        infrastructureGroup,
        length,
        0.025,
        0.2,
        materials.yellowLine,
        x,
        0.15,
        z + 1
      );
    } else {
      addBox(
        infrastructureGroup,
        width,
        0.12,
        length,
        materials.road,
        x,
        0.07,
        z
      );

      addBox(
        infrastructureGroup,
        SETTINGS.sidewalkWidth,
        0.13,
        length,
        materials.sidewalk,
        x - width / 2 - SETTINGS.sidewalkWidth / 2,
        0.1,
        z
      );

      addBox(
        infrastructureGroup,
        SETTINGS.sidewalkWidth,
        0.13,
        length,
        materials.sidewalk,
        x + width / 2 + SETTINGS.sidewalkWidth / 2,
        0.1,
        z
      );

      for (let offset = -length / 2 + 20; offset < length / 2; offset += 24) {
        addBox(
          infrastructureGroup,
          0.25,
          0.025,
          11,
          materials.line,
          x,
          0.145,
          z + offset
        );
      }

      addBox(
        infrastructureGroup,
        0.2,
        0.025,
        length,
        materials.yellowLine,
        x - 1,
        0.15,
        z
      );

      addBox(
        infrastructureGroup,
        0.2,
        0.025,
        length,
        materials.yellowLine,
        x + 1,
        0.15,
        z
      );
    }
  }

  function addCrosswalk(x, z, horizontal) {
    for (let i = -4; i <= 4; i++) {
      if (horizontal) {
        addBox(
          infrastructureGroup,
          2.2,
          0.035,
          0.9,
          materials.line,
          x + i * 2.6,
          0.17,
          z
        );
      } else {
        addBox(
          infrastructureGroup,
          0.9,
          0.035,
          2.2,
          materials.line,
          x,
          0.17,
          z + i * 2.6
        );
      }
    }
  }

  function addStreetLamp(x, z, rotation) {
    const pole = new THREE.Group();

    const vertical = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.23, 9, 8),
      materials.lamp
    );

    vertical.position.y = 4.5;
    pole.add(vertical);

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.16, 0.16),
      materials.lamp
    );

    arm.position.set(1, 8.5, 0);
    pole.add(arm);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 10, 8),
      materials.lampLight
    );

    bulb.position.set(2.1, 8.2, 0);
    pole.add(bulb);

    pole.position.set(x, 0, z);
    pole.rotation.y = rotation || 0;

    infrastructureGroup.add(pole);
  }

  function addTrafficLight(x, z, rotation) {
    const lightGroup = new THREE.Group();

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.15, 5, 8),
      materials.lamp
    );

    pole.position.y = 2.5;
    lightGroup.add(pole);

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 2.1, 0.55),
      new THREE.MeshStandardMaterial({
        color: 0x202326,
        roughness: 0.6
      })
    );

    box.position.set(0, 5.2, 0);
    lightGroup.add(box);

    const colors = [0xff3333, 0xffc533, 0x39d66b];

    colors.forEach((color, index) => {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8),
        new THREE.MeshBasicMaterial({ color })
      );

      bulb.position.set(0, 5.85 - index * 0.65, 0.3);
      lightGroup.add(bulb);
    });

    lightGroup.position.set(x, 0, z);
    lightGroup.rotation.y = rotation || 0;

    infrastructureGroup.add(lightGroup);
  }

  function createRoadNetwork() {
    if (!cityGroup) return;

    if (infrastructureGroup && infrastructureGroup.parent) {
      infrastructureGroup.parent.remove(infrastructureGroup);
    }

    infrastructureGroup = new THREE.Group();

    for (let position = -1000; position <= 1000; position += SETTINGS.blockSize) {
      addRoad(0, position, true);
      addRoad(position, 0, false);
    }

    for (let position = -1000; position <= 1000; position += SETTINGS.blockSize) {
      addCrosswalk(position, 0, true);
      addCrosswalk(0, position, false);
    }

    for (let position = -1000; position <= 1000; position += SETTINGS.lampSpacing) {
      if (Math.abs(position) < 30) continue;

      addStreetLamp(position, -16, 0);
      addStreetLamp(position, 16, Math.PI);
      addStreetLamp(-16, position, Math.PI / 2);
      addStreetLamp(16, position, -Math.PI / 2);
    }

    addTrafficLight(15, 15, 0);
    addTrafficLight(-15, -15, Math.PI);
    addTrafficLight(15, -15, Math.PI / 2);
    addTrafficLight(-15, 15, -Math.PI / 2);

    cityGroup.add(infrastructureGroup);

    createTraffic();
    lastCity = currentCity || 'unknown';

    console.log('Городская инфраструктура создана:', lastCity);
  }

  function createTrafficCar(color, x, z, direction) {
    const car = new THREE.Group();

    const bodyMaterial = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.3,
      roughness: 0.55
    });

    const glassMaterial = new THREE.MeshStandardMaterial({
      color: 0x20364a,
      metalness: 0.3,
      roughness: 0.2
    });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2, 0.85, 4.2),
      bodyMaterial
    );

    body.position.y = 0.85;
    body.castShadow = true;
    car.add(body);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.65, 2),
      bodyMaterial
    );

    roof.position.set(0, 1.55, -0.15);
    car.add(roof);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.5, 1.8),
      glassMaterial
    );

    glass.position.set(0, 1.58, -0.15);
    car.add(glass);

    const wheelMaterial = new THREE.MeshStandardMaterial({
      color: 0x151515
    });

    const wheels = [];

    for (const wx of [-1, 1]) {
      for (const wz of [-1.35, 1.35]) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.38, 0.38, 0.25, 12),
          wheelMaterial
        );

        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.4, wz);

        car.add(wheel);
        wheels.push(wheel);
      }
    }

    car.position.set(x, 0, z);
    car.rotation.y = direction === 'horizontal' ? Math.PI / 2 : 0;

    trafficGroup.add(car);

    trafficCars.push({
      mesh: car,
      direction,
      speed: 9 + Math.random() * 8,
      lane: direction === 'horizontal' ? z : x,
      position: direction === 'horizontal' ? x : z,
      wheels
    });
  }

  function createTraffic() {
    if (!cityGroup) return;

    if (trafficGroup && trafficGroup.parent) {
      trafficGroup.parent.remove(trafficGroup);
    }

    trafficGroup = new THREE.Group();
    trafficCars = [];

    const colors = [
      0x2874c8,
      0xb93c36,
      0xe0e0df,
      0x242a34,
      0xdaa93c,
      0x39845c
    ];

    for (let i = 0; i < SETTINGS.trafficCount; i++) {
      const horizontal = i % 2 === 0;
      const laneOffset = i % 4 < 2 ? -4 : 4;
      const lane = Math.floor(i / 4) * 250 - 250;

      const x = horizontal ? -1000 + Math.random() * 2000 : lane + laneOffset;
      const z = horizontal ? lane + laneOffset : -1000 + Math.random() * 2000;

      createTrafficCar(
        colors[i % colors.length],
        x,
        z,
        horizontal ? 'horizontal' : 'vertical'
      );
    }

    cityGroup.add(trafficGroup);
  }

  function updateTraffic(delta) {
    if (!trafficCars.length) return;

    for (const item of trafficCars) {
      item.position += item.speed * delta;

      if (item.position > 1100) {
        item.position = -1100;
      }

      if (item.direction === 'horizontal') {
        item.mesh.position.x = item.position;
      } else {
        item.mesh.position.z = item.position;
      }

      item.wheels.forEach(wheel => {
        wheel.rotation.x += item.speed * delta;
      });
    }
  }

  function install() {
    if (typeof buildCity !== 'function') {
      console.warn('BrandovInfrastructure: buildCity не найдена.');
      return;
    }

    const originalBuildCity = buildCity;

    buildCity = function (cityName) {
      originalBuildCity(cityName);
      createRoadNetwork();
    };

    let previousTime = performance.now();

    function loop(now) {
      requestAnimationFrame(loop);

      const delta = Math.min((now - previousTime) / 1000, 0.05);
      previousTime = now;

      updateTraffic(delta);
    }

    requestAnimationFrame(loop);
  }

  window.BrandovInfrastructure = {
    install,
    rebuild: createRoadNetwork,
    updateTraffic,
    getTrafficCount: function () {
      return trafficCars.length;
    },
    getSettings: function () {
      return Object.assign({}, SETTINGS);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install);
  } else {
    install();
  }
})();
