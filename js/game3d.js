// Глобальные переменные для 3D
let scene, camera, renderer, player, clock;
let buildings = [];
let keys = {};
let playerPos = new THREE.Vector3(0, 2, 20);
let playerVelocity = new THREE.Vector3();
let isPlaying = false;

const Game3D = {
  init() {
    // 1. Создаем сцену
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB); // Небо
    scene.fog = new THREE.Fog(0x87CEEB, 50, 150); // Туман на горизонте

    // 2. Создаем камеру (от 3-го лица)
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 10, 20);

    // 3. Создаем рендерер
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    // 4. Освещение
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

    // 5. Земля (трава)
    const groundGeo = new THREE.PlaneGeometry(2000, 2000);
    const groundMat = new THREE.MeshLambertMaterial({ color: 0x2d5a27 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // 6. Дороги (перекрестки)
    this.createRoads();

    // 7. Город (здания)
    this.createCity();

    // 8. Игрок
    const playerGeo = new THREE.CylinderGeometry(1, 1, 3, 16);
    const playerMat = new THREE.MeshLambertMaterial({ color: 0x3498db });
    player = new THREE.Mesh(playerGeo, playerMat);
    player.castShadow = true;
    player.position.copy(playerPos);
    scene.add(player);

    // 9. Обработка клавиш
    document.addEventListener('keydown', (e) => keys[e.key.toLowerCase()] = true);
    document.addEventListener('keyup', (e) => keys[e.key.toLowerCase()] = false);

    // 10. Обработка ресайза экрана
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    clock = new THREE.Clock();
    
    // Прячем меню и запускаем игру
    document.getElementById('main-menu').classList.add('hidden');
    isPlaying = true;
    this.animate();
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
        // Пропускаем перекрестки
        if (x % 100 === 0 || z % 100 === 0) continue;
        
        // Случайно ставим здания (не на каждом квадрате)
        if (Math.random() > 0.3) {
          const w = 15 + Math.random() * 20;
          const h = 20 + Math.random() * 60;
          const d = 15 + Math.random() * 20;
          
          const geo = new THREE.BoxGeometry(w, h, d);
          const color = colors[Math.floor(Math.random() * colors.length)];
          const mat = new THREE.MeshLambertMaterial({ color });
          
          const building = new THREE.Mesh(geo, mat);
          building.position.set(x + 40, h / 2, z + 40);
          building.castShadow = true;
          building.receiveShadow = true;
          
          // Добавляем крышу (чтобы не выглядело как коробка)
          const roofGeo = new THREE.ConeGeometry(w * 0.8, 10, 4);
          const roofMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
          const roof = new THREE.Mesh(roofGeo, roofMat);
          roof.position.y = h / 2 + 5;
          roof.rotation.y = Math.PI / 4;
          building.add(roof);

          scene.add(building);
          buildings.push({ mesh: building, x: x + 40, z: z + 40 });
        }
      }
    }
  },

  animate() {
    if (!isPlaying) return;
    requestAnimationFrame(() => this.animate());

    const delta = clock.getDelta();
    const speed = 30;

    // Движение игрока
    let moveX = 0;
    let moveZ = 0;
    
    if (keys['w'] || keys['arrowup']) moveZ -= 1;
    if (keys['s'] || keys['arrowdown']) moveZ += 1;
    if (keys['a'] || keys['arrowleft']) moveX -= 1;
    if (keys['d'] || keys['arrowright']) moveX += 1;

    if (moveX !== 0 || moveZ !== 0) {
      // Нормализуем вектор, чтобы скорость по диагонали была такой же
      const length = Math.sqrt(moveX * moveX + moveZ * moveZ);
      moveX /= length;
      moveZ /= length;

      // Поворачиваем игрока в сторону движения
      const targetAngle = Math.atan2(moveX, moveZ);
      player.rotation.y = targetAngle;

      // Двигаем
      player.position.x += moveX * speed * delta;
      player.position.z += moveZ * speed * delta;
    }

    // Камера следует за игроком (плавно)
    const camOffset = new THREE.Vector3(0, 15, 25);
    const targetCamPos = player.position.clone().add(camOffset);
    
    camera.position.lerp(targetCamPos, 0.1);
    camera.lookAt(player.position.x, player.position.y + 2, player.position.z);

    renderer.render(scene, camera);
  }
};

// Запуск при нажатии на кнопку "Новая игра"
window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-new').onclick = () => {
    Game3D.init();
  };
});