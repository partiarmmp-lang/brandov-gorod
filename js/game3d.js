// Глобальные переменные
let scene, camera, renderer, clock;
let player, playerGroup;
let buildings = [];
let keys = {};
let isPlaying = false;

// Для мобильного джойстика
let joystickVector = { x: 0, y: 0 };
let joystickActive = false;

const Game3D = {
  init() {
    // 1. Сцена и небо
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB);
    scene.fog = new THREE.Fog(0x87CEEB, 50, 200);

    // 2. Камера
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    
    // 3. Рендерер
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    // 4. Свет
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(50, 100, 50);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.left = -100;
    dirLight.shadow.camera.right = 100;
    dirLight.shadow.camera.top = 100;
    dirLight.shadow.camera.bottom = -100;
    scene.add(dirLight);

    // 5. Земля
    const groundGeo = new THREE.PlaneGeometry(2000, 2000);
    const groundMat = new THREE.MeshLambertMaterial({ color: 0x2d5a27 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // 6. Дороги и Город
    this.createRoads();
    this.createCity();

    // 7. Игрок (группа, чтобы было похоже на человечка)
    playerGroup = new THREE.Group();
    
    // Тело
    const bodyGeo = new THREE.CylinderGeometry(0.8, 0.8, 3, 16);
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x3498db });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.5;
    body.castShadow = true;
    playerGroup.add(body);

    // Голова
    const headGeo = new THREE.SphereGeometry(0.7, 16, 16);
    const headMat = new THREE.MeshLambertMaterial({ color: 0xf5cba7 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 3.4;
    head.castShadow = true;
    playerGroup.add(head);

    playerGroup.position.set(0, 0, 20);
    scene.add(playerGroup);

    // 8. Управление (Клавиатура)
    document.addEventListener('keydown', (e) => keys[e.key.toLowerCase()] = true);
    document.addEventListener('keyup', (e) => keys[e.key.toLowerCase()] = false);

    // 9. Управление (Джойстик на телефоне)
    this.initJoystick();

    // 10. Ресайз окна
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    clock = new THREE.Clock();
    
    // Прячем меню и стартуем
    document.getElementById('main-menu').classList.add('hidden');
    isPlaying = true;
    this.animate();
    
    if(typeof UI !== 'undefined') UI.updateHUD();
  },

  createRoads() {
    const roadMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
    
    // Горизонтальные дороги
    for (let z = -800; z <= 800; z += 100) {
      const roadGeo = new THREE.PlaneGeometry(2000, 20);
      const road = new THREE.Mesh(roadGeo, roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, 0.1, z);
      road.receiveShadow = true;
      scene.add(road);
    }
    
    // Вертикальные дороги
    for (let x = -800; x <= 800; x += 100) {
      const roadGeo = new THREE.PlaneGeometry(20, 2000);
      const road = new THREE.Mesh(roadGeo, roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(x, 0.1, 0);
      road.receiveShadow = true;
      scene.add(road);
    }
  },

  createCity() {
    const colors = [0x8b6f47, 0x4a7c59, 0x3d5a80, 0x7c4a4a, 0x5c2d91];
    
    for (let x = -800; x <= 800; x += 100) {
      for (let z = -800; z <= 800; z += 100) {
        if (x % 100 === 0 || z % 100 === 0) continue;
        if (Math.random() > 0.3) {
          const w = 20 + Math.random() * 20;
          const h = 30 + Math.random() * 70;
          const d = 20 + Math.random() * 20;
          
          const geo = new THREE.BoxGeometry(w, h, d);
          const color = colors[Math.floor(Math.random() * colors.length)];
          const mat = new THREE.MeshLambertMaterial({ color });
          
          const building = new THREE.Mesh(geo, mat);
          building.position.set(x + 40, h / 2, z + 40);
          building.castShadow = true;
          building.receiveShadow = true;
          scene.add(building);
          buildings.push(building);
        }
      }
    }
  },

  initJoystick() {
    const stick = document.getElementById('joystick-stick');
    const base = document.querySelector('.joystick-base');
    if(!stick || !base) return;

    const maxDist = 35; // Максимальное отклонение стика

    const handleTouch = (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = base.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      let dx = touch.clientX - centerX;
      let dy = touch.clientY - centerY;
      
      const dist = Math.hypot(dx, dy);
      if (dist > maxDist) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
      }
      
      stick.style.transform = `translate(${dx}px, ${dy}px)`;
      
      // Нормализуем значения от -1 до 1 для игры
      joystickVector.x = dx / maxDist;
      joystickVector.y = dy / maxDist;
    };

    const resetJoystick = () => {
      stick.style.transform = `translate(0px, 0px)`;
      joystickVector = { x: 0, y: 0 };
    };

    base.addEventListener('touchstart', (e) => { joystickActive = true; handleTouch(e); });
    base.addEventListener('touchmove', handleTouch);
    base.addEventListener('touchend', () => { joystickActive = false; resetJoystick(); });
  },

  animate() {
    if (!isPlaying) return;
    requestAnimationFrame(() => this.animate());

    const delta = clock.getDelta();
    const speed = 25;

    let moveX = 0;
    let moveZ = 0;
    
    // Клавиатура
    if (keys['w'] || keys['arrowup']) moveZ -= 1;
    if (keys['s'] || keys['arrowdown']) moveZ += 1;
    if (keys['a'] || keys['arrowleft']) moveX -= 1;
    if (keys['d'] || keys['arrowright']) moveX += 1;

    // Джойстик
    if (joystickActive) {
      moveX = joystickVector.x;
      moveZ = joystickVector.y;
    }

    if (moveX !== 0 || moveZ !== 0) {
      const length = Math.sqrt(moveX * moveX + moveZ * moveZ);
      const normX = moveX / length;
      const normZ = moveZ / length;

      // Поворот игрока
      const targetAngle = Math.atan2(normX, normZ);
      playerGroup.rotation.y = targetAngle;

      // Движение
      const newX = playerGroup.position.x + normX * speed * delta;
      const newZ = playerGroup.position.z + normZ * speed * delta;
      
      // Ограничение карты
      playerGroup.position.x = Math.max(-950, Math.min(950, newX));
      playerGroup.position.z = Math.max(-950, Math.min(950, newZ));
    }

    // Камера (следует за игроком со смещением назад и вверх)
    const camOffset = new THREE.Vector3(0, 12, 20);
    // Поворачиваем смещение камеры вместе с игроком для GTA-стиля
    camOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), playerGroup.rotation.y);
    
    const targetCamPos = playerGroup.position.clone().add(camOffset);
    camera.position.lerp(targetCamPos, 0.1);
    camera.lookAt(playerGroup.position.x, playerGroup.position.y + 2, playerGroup.position.z);

    renderer.render(scene, camera);
  }
};

window.addEventListener('DOMContentLoaded', () => {
  const btnNew = document.getElementById('btn-new');
  if (btnNew) {
    btnNew.onclick = () => {
      Game3D.init();
    };
  }
});