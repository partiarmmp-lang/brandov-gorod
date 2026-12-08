
(function () {
  'use strict';

  if (window.__brandovRecoveryInstalled) return;
  window.__brandovRecoveryInstalled = true;

  let lastFrame = 0;
  let loopStarted = false;

  function showError(error) {
    let panel = document.getElementById('brandov-boot-error');

    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'brandov-boot-error';
      panel.style.cssText =
        'position:fixed;left:10px;right:10px;top:100px;' +
        'z-index:999999;background:#260d0d;color:#fff;' +
        'padding:14px;border:2px solid #f44;border-radius:10px;' +
        'font:13px Arial;white-space:pre-wrap;max-height:45vh;' +
        'overflow:auto;';

      document.body.appendChild(panel);
    }

    panel.textContent =
      'ОШИБКА ЗАПУСКА 3D-МИРА\n\n' +
      String(error && (error.stack || error.message) || error);
  }

  function addBox(parent, w, h, d, x, y, z, color) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: color })
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    return mesh;
  }

  function startFallback(originalError) {
    try {
      // Останавливаем старый цикл, если он успел запуститься.
      animate = function () {};

      if (renderer) {
        try { renderer.dispose(); } catch (_) {}
      }

      const container = document.getElementById('canvas-container');
      container.innerHTML = '';

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x91c9ed);
      scene.fog = new THREE.Fog(0x91c9ed, 180, 1800);

      camera = new THREE.PerspectiveCamera(
        65,
        window.innerWidth / window.innerHeight,
        0.1,
        3000
      );

      renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'low-power'
      });

      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 1.5)
      );

      renderer.setSize(window.innerWidth, window.innerHeight);
      container.appendChild(renderer.domElement);

      renderer.shadowMap.enabled = false;

      scene.add(new THREE.HemisphereLight(0xffffff, 0x53634b, 1.5));

      const sun = new THREE.DirectionalLight(0xffffff, 1.2);
      sun.position.set(-100, 200, 100);
      scene.add(sun);

      cityGroup = new THREE.Group();
      scene.add(cityGroup);

      interiorGroup = new THREE.Group();
      interiorGroup.visible = false;
      scene.add(interiorGroup);

      buildings = [];
      cars = [];
      npcs = [];
      isInCar = false;
      isInPlane = false;
      isInsideInterior = false;
      currentCar = null;

      // Земля.
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(4000, 4000),
        new THREE.MeshStandardMaterial({ color: 0x568b48 })
      );

      ground.rotation.x = -Math.PI / 2;
      cityGroup.add(ground);

      // Главные дороги.
      addBox(cityGroup, 28, 0.15, 2200, 0, 0.08, 0, 0x30343a);
      addBox(cityGroup, 2200, 0.15, 28, 0, 0.09, 0, 0x30343a);

      // Разметка.
      for (let i = -1000; i <= 1000; i += 35) {
        addBox(cityGroup, 0.5, 0.04, 12, 0, 0.18, i, 0xffffff);
        addBox(cityGroup, 12, 0.04, 0.5, i, 0.18, 0, 0xffffff);
      }

      // Здания.
      function building(name, x, z, color, w, h, d) {
        const b = addBox(
          cityGroup, w, h, d,
          x, h / 2, z, color
        );

        b.userData = { name: name, health: 100 };
        buildings.push(b);
      }

      building('Мэрия', -75, 90, 0x31558b, 45, 28, 40);
      building('Семинария', 75, 90, 0xd8d4c6, 42, 24, 38);
      building('Церковь', -75, -100, 0xe7e1d3, 42, 35, 42);
      building('Бизнес-центр', 80, -100, 0x697b91, 48, 42, 42);
      building('Магазин', 150, 100, 0xb47c42, 30, 18, 28);
      building('Жилой дом', -160, -100, 0x9b9b9b, 38, 48, 38);

      // Персонаж.
      player = new THREE.Group();

      const body = addBox(
        player, 1.2, 1.7, 0.7,
        0, 1.2, 0, 0x263e60
      );

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0xe5bd9b })
      );

      head.position.y = 2.35;
      player.add(head);

      player.position.set(0, 0, 35);
      scene.add(player);

      airplane = new THREE.Group();
      airplane.position.set(-700, 0, -700);
      cityGroup.add(airplane);

      if (typeof setupControls === 'function') {
        try { setupControls(); } catch (_) {}
      }

      const jumpButton = document.getElementById('btn-jump');

      if (jumpButton) {
        jumpButton.onclick = function () {
          if (window.BrandovPhysics) {
            window.BrandovPhysics.jump();
          } else {
            velY = 9;
          }
        };
      }

      document.getElementById('main-menu').classList.add('hidden');

      camera.position.set(0, 9, 55);
      camera.lookAt(0, 2, 35);

      if (!window.__brandovResizeInstalled) {
        window.__brandovResizeInstalled = true;

        window.addEventListener('resize', function () {
          if (!camera || !renderer) return;

          camera.aspect = window.innerWidth / window.innerHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(window.innerWidth, window.innerHeight);
        });
      }

      loopStarted = false;
      lastFrame = 0;

      function frame(time) {
        if (!loopStarted) return;

        requestAnimationFrame(frame);

        const delta = lastFrame
          ? Math.min((time - lastFrame) / 1000, 0.05)
          : 0;

        lastFrame = time;

        let forward = 0;
        let sideways = 0;

        if (keys['w'] || keys['arrowup']) forward += 1;
        if (keys['s'] || keys['arrowdown']) forward -= 1;
        if (keys['a'] || keys['arrowleft']) sideways -= 1;
        if (keys['d'] || keys['arrowright']) sideways += 1;

        if (joyActive) {
          forward = -joyVec.y;
          sideways = joyVec.x;
        }

        player.rotation.y -= sideways * 2.2 * delta;

        player.position.x +=
          Math.sin(player.rotation.y) * forward * 20 * delta;

        player.position.z +=
          Math.cos(player.rotation.y) * forward * 20 * delta;

        const desired = new THREE.Vector3(
          player.position.x,
          player.position.y + 9,
          player.position.z + 20
        );

        camera.position.lerp(desired, 0.12);

        camera.lookAt(
          player.position.x,
          player.position.y + 2,
          player.position.z
        );

        renderer.render(scene, camera);
      }

      loopStarted = true;
      requestAnimationFrame(frame);

      console.error(
        'Brandov: включена запасная карта. Исходная ошибка:',
        originalError
      );

      showError(
        'Запасная карта запущена.\n' +
        'Ошибка исходного запуска:\n' +
        String(originalError && (
          originalError.stack || originalError.message
        ) || originalError)
      );

    } catch (fallbackError) {
      showError(
        'Не удалось создать даже запасную карту.\n\n' +
        String(fallbackError.stack || fallbackError.message)
      );
    }
  }

  function safeStart() {
    try {
      if (typeof THREE === 'undefined') {
        throw new Error('Three.js не загрузился.');
      }

      startGame();

      if (!scene || !camera || !renderer || !player) {
        throw new Error(
          'Запуск завершился без создания сцены, камеры или персонажа.'
        );
      }

    } catch (error) {
      console.error('Brandov start error:', error);
      startFallback(error);
    }
  }

  const button = document.getElementById('btn-new');

  if (button) {
    button.onclick = safeStart;
  }

  window.addEventListener('error', function (event) {
    if (window.__brandovBootStarted) {
      showError(event.error || event.message);
    }
  });

  window.addEventListener('unhandledrejection', function (event) {
    if (window.__brandovBootStarted) {
      showError(event.reason);
    }
  });

  const originalSafeStart = safeStart;

  if (button) {
    button.onclick = function () {
      window.__brandovBootStarted = true;
      originalSafeStart();
    };
  }
})();
