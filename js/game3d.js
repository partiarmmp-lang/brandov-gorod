let scene, camera, renderer, clock;
let player, buildings = [], cars = [], bullets = [], npcs = [], river, airport;
let keys = {}, isPlaying = false;
let joystickVector = { x: 0, y: 0 }, joystickActive = false;
let velocityY = 0, isGrounded = true;
const gravity = -50, jumpForce = 20;
let isInCar = false, currentCar = null;

// Оружие
let currentWeapon = 0;
const weapons = [
  { name: 'Пистолет', color: 0xff0000, speed: 60, size: 0.3, cooldown: 300, lastShot: 0 },
  { name: 'Автомат', color: 0xffff00, speed: 80, size: 0.2, cooldown: 100, lastShot: 0 }
];

// Данные сохранения
let money = 10000;

const Game3D = {
  init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB);
    scene.fog = new THREE.Fog(0x87CEEB, 50, 400);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xffffff, 0.8);
    sun.position.set(50, 100, 50);
    sun.castShadow = true;
    scene.add(sun);

    // Земля (зеленая)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshLambertMaterial({ color: 0x2d5a27 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // РЕКА (Вода)
    const waterGeo = new THREE.PlaneGeometry(2000, 100);
    const waterMat = new THREE.MeshLambertMaterial({ color: 0x0055ff, transparent: true, opacity: 0.8 });
    river = new THREE.Mesh(waterGeo, waterMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, 0.05, 0); // Река по центру
    scene.add(river);

    this.createRoads();
    this.createCity();
    this.createCars();
    this.createNPCs();
    this.createAirport();
    this.createPlayer();
    this.initControls();
    this.loadGame(); // Загружаем прогресс при старте

    clock = new THREE.Clock();
    document.getElementById('main-menu').classList.add('hidden');
    isPlaying = true;
    this.animate();
  },

  createRoads() {
    const roadMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
    // Мосты через реку
    for (let x = -800; x <= 800; x += 200) {
      const bridge = new THREE.Mesh(new THREE.PlaneGeometry(30, 120), roadMat);
      bridge.rotation.x = -Math.PI / 2; bridge.position.set(x, 0.2, 0); scene.add(bridge);
    }
    // Дороги вдоль
    for (let z = -800; z <= 800; z += 100) {
      if (Math.abs(z) < 60) continue; // Пропускаем реку
      const road = new THREE.Mesh(new THREE.PlaneGeometry(2000, 30), roadMat);
      road.rotation.x = -Math.PI / 2; road.position.set(0, 0.1, z); scene.add(road);
    }
  },

  createCity() {
    const colors = [0x8b6f47, 0x4a7c59, 0x3d5a80, 0x7c4a4a, 0x5c2d91];
    for (let x = -800; x <= 800; x += 100) {
      for (let z = -800; z <= 800; z += 100) {
        if (x % 100 === 0 || z % 100 === 0) continue;
        if (Math.abs(z) < 80) continue; // Не строим на реке
        if (Math.random() > 0.1) {
          const w = 25 + Math.random() * 20, h = 40 + Math.random() * 80, d = 25 + Math.random() * 20;
          const mat = new THREE.MeshLambertMaterial({ color: colors[Math.floor(Math.random() * colors.length)] });
          const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          b.position.set(x + 40, h / 2, z + 40);
          b.castShadow = true; b.receiveShadow = true;
          scene.add(b);
          buildings.push(b);
        }
      }
    }
  },

  createAirport() {
    const asphaltMat = new THREE.MeshLambertMaterial({ color: 0x444444 });
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(100, 600), asphaltMat);
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(700, 0.1, 500);
    scene.add(runway);
    // Самолет
    const plane = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 20, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    body.rotation.z = Math.PI / 2;
    body.position.y = 3;
    plane.add(body);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 4), new THREE.MeshLambertMaterial({ color: 0xdddddd }));
    plane.add(wing);
    plane.position.set(700, 0, 500);
    scene.add(plane);
    airport = plane;
  },

  createPlayer() {
    player = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1.5, 0.5), new THREE.MeshLambertMaterial({ color: 0x2c3e50 }));
    body.position.y = 1.5; body.castShadow = true; player.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), new THREE.MeshLambertMaterial({ color: 0xf5cba7 }));
    head.position.y = 2.7; head.castShadow = true; player.add(head);
    
    player.position.set(10, 0, 80);
    scene.add(player);
  },

  createCars() {
    const carColors = [0xc0392b, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xffffff];
    for (let i = 0; i < 20; i++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 4), new THREE.MeshLambertMaterial({ color: carColors[Math.floor(Math.random()*carColors.length)] }));
      body.position.y = 0.8; body.castShadow = true; car.add(body);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 2), new THREE.MeshLambertMaterial({ color: 0x222222 }));
      roof.position.set(0, 1.5, -0.5); roof.castShadow = true; car.add(roof);
      
      // Ставим машины вдоль дорог (не на реке)
      const z = Math.floor(Math.random() * 16) * 100 - 800;
      if (Math.abs(z) < 80) continue; 
      
      car.position.set(Math.random() * 1600 - 800, 0, z + 20);
      car.userData = { speed: (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 20), isCar: true };
      scene.add(car);
      cars.push(car);
    }
  },

  createNPCs() {
    for (let i = 0; i < 30; i++) {
      const npc = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.4), new THREE.MeshLambertMaterial({ color: Math.random() * 0xffffff }));
      body.position.y = 1.2; body.castShadow = true; npc.add(body);
      
      let nx = Math.random() * 1600 - 800;
      let nz = Math.random() * 1600 - 800;
      if (Math.abs(nz) < 80) nz = 100; // Не спавним в воде
      
      npc.position.set(nx, 0, nz);
      scene.add(npc);
      npcs.push(npc);
    }
  },

  initControls() {
    document.addEventListener('keydown', (e) => {
      keys[e.key.toLowerCase()] = true;
      if (e.key === ' ') this.jump();
      if (e.key === 'q') this.switchWeapon();
      if (e.key === 'e') this.interact();
    });
    document.addEventListener('keyup', (e) => keys[e.key.toLowerCase()] = false);

    const stick = document.getElementById('joystick-stick');
    const base = document.querySelector('.joystick-base');
    
    if(base && stick) {
      const handleMove = (e) => {
        if(!joystickActive) return;
        e.preventDefault();
        const touch = e.touches ? e.touches[0] : e;
        const rect = base.getBoundingClientRect();
        let dx = touch.clientX - (rect.left + rect.width / 2);
        let dy = touch.clientY - (rect.top + rect.height / 2);
        const dist = Math.hypot(dx, dy);
        if (dist > 45) { dx = (dx / dist) * 45; dy = (dy / dist) * 45; }
        stick.style.transform = `translate(${dx}px, ${dy}px)`;
        joystickVector.x = dx / 45; 
        joystickVector.y = dy / 45; 
      };

      base.addEventListener('touchstart', (e) => { joystickActive = true; handleMove(e); }, {passive: false});
      base.addEventListener('touchmove', handleMove, {passive: false});
      base.addEventListener('touchend', () => { 
        joystickActive = false; 
        stick.style.transform = `translate(0px, 0px)`; 
        joystickVector = { x: 0, y: 0 }; 
      });
    }

    const bindBtn = (id, action) => {
      const btn = document.getElementById(id);
      if(btn) {
        btn.addEventListener('touchstart', (e) => { e.preventDefault(); action(); }, {passive: false});
        btn.addEventListener('click', (e) => { e.preventDefault(); action(); });
      }
    };

    bindBtn('btn-action', () => this.interact());
    bindBtn('btn-shoot', () => this.shoot());
    bindBtn('btn-switch', () => this.switchWeapon());
    bindBtn('btn-jump', () => this.jump());
  },

  interact() {
    if (isInCar) {
      // Выход из машины
      isInCar = false;
      player.position.copy(currentCar.position);
      player.position.y = 0; // На землю
      player.visible = true;
      currentCar = null;
      document.getElementById('location').textContent = '📍 Улица';
      return;
    }

    // Проверка ближайшей машины
    let nearestCar = null;
    let minDist = 10;
    cars.forEach(car => {
      const dist = player.position.distanceTo(car.position);
      if (dist < minDist) { minDist = dist; nearestCar = car; }
    });

    if (nearestCar) {
      isInCar = true;
      currentCar = nearestCar;
      player.visible = false; // Скрываем игрока
      document.getElementById('location').textContent = '📍 В машине';
      return;
    }

    // Проверка аэропорта
    if (player.position.distanceTo(airport.position) < 50) {
      this.saveGame();
      document.getElementById('interact-title').textContent = '✈️ Аэропорт';
      document.getElementById('interact-options').innerHTML = `
        <div class="interact-option" onclick="alert('Вы улетели в другой город! (Игра перезагрузится)')">Улететь в другой город</div>
        <div class="interact-option" onclick="Game3D.closeMenu()">Отмена</div>
      `;
      document.getElementById('interact-menu').classList.remove('hidden');
    }
  },

  closeMenu() {
    document.getElementById('interact-menu').classList.add('hidden');
  },

  switchWeapon() {
    currentWeapon = (currentWeapon + 1) % weapons.length;
    document.getElementById('weapon-hud').textContent = '🔫 ' + weapons[currentWeapon].name;
  },

  jump() {
    if (isGrounded && !isInCar) {
      velocityY = jumpForce;
      isGrounded = false;
    }
  },

  shoot() {
    if (!isPlaying || isInCar) return;
    const w = weapons[currentWeapon];
    const now = Date.now();
    if (now - w.lastShot < w.cooldown) return;
    w.lastShot = now;

    const bullet = new THREE.Mesh(new THREE.SphereGeometry(w.size, 8, 8), new THREE.MeshBasicMaterial({ color: w.color }));
    bullet.position.copy(player.position);
    bullet.position.y += 2;
    
    const dirX = Math.sin(player.rotation.y);
    const dirZ = Math.cos(player.rotation.y);
    
    bullet.position.x += dirX * 2;
    bullet.position.z += dirZ * 2;
    
    const velocity = new THREE.Vector3(dirX, 0, dirZ).multiplyScalar(w.speed);
    bullet.userData = { velocity: velocity, life: 100 };
    
    scene.add(bullet);
    bullets.push(bullet);
  },

  saveGame() {
    const data = {
      money: money,
      playerPos: { x: player.position.x, y: player.position.y, z: player.position.z }
    };
    localStorage.setItem('brandov_gorod_3d_save', JSON.stringify(data));
    if(typeof UI !== 'undefined') UI.toast('💾 Игра сохранена!', 'info');
    else alert('Игра сохранена!');
  },

  loadGame() {
    const saved = localStorage.getItem('brandov_gorod_3d_save');
    if (saved) {
      const data = JSON.parse(saved);
      money = data.money;
      player.position.set(data.playerPos.x, data.playerPos.y, data.playerPos.z);
      if(typeof UI !== 'undefined') UI.toast('📂 Игра загружена!', 'info');
      else alert('Игра загружена!');
    }
  },

  animate() {
    if (!isPlaying) return;
    requestAnimationFrame(() => this.animate());

    const delta = clock.getDelta();
    const speed = isInCar ? 60 : 30; // В машине быстрее

    let moveX = 0, moveZ = 0;
    if (keys['w'] || keys['arrowup']) moveZ -= 1;
    if (keys['s'] || keys['arrowdown']) moveZ += 1;
    if (keys['a'] || keys['arrowleft']) moveX -= 1;
    if (keys['d'] || keys['arrowright']) moveX += 1;

    if (joystickActive) {
      moveX = joystickVector.x;
      moveZ = joystickVector.y;
    }

    if (moveX !== 0 || moveZ !== 0) {
      const length = Math.sqrt(moveX * moveX + moveZ * moveZ);
      const normX = moveX / length;
      const normZ = moveZ / length;
      
      const targetAngle = Math.atan2(normX, normZ);
      
      if (isInCar && currentCar) {
        currentCar.rotation.y = targetAngle;
        currentCar.position.x += normX * speed * delta;
        currentCar.position.z += normZ * speed * delta;
        player.position.copy(currentCar.position); // Игрок едет вместе с машиной
      } else {
        player.rotation.y = targetAngle;
        player.position.x += normX * speed * delta;
        player.position.z += normZ * speed * delta;
      }
    }

    // Физика прыжка (только если не в машине)
    if (!isInCar) {
      velocityY += gravity * delta;
      player.position.y += velocityY * delta;
      if (player.position.y <= 0) {
        player.position.y = 0;
        velocityY = 0;
        isGrounded = true;
      }
    }

    // Машины (если это не наша машина)
    cars.forEach(car => {
      if (car !== currentCar) {
        car.position.x += car.userData.speed * delta;
        if (car.position.x > 800) car.position.x = -800;
        if (car.position.x < -800) car.position.x = 800;
      }
    });

    // NPC ходят
    npcs.forEach(npc => {
      npc.position.x += Math.sin(Date.now() * 0.001 + npc.position.z) * 5 * delta;
      npc.position.z += Math.cos(Date.now() * 0.001 + npc.position.x) * 5 * delta;
    });

    // Пули
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.position.add(b.userData.velocity.clone().multiplyScalar(delta));
      b.userData.life -= delta * 60;
      
      buildings.forEach(bld => {
        if (bld.position.distanceTo(b.position) < 20) {
          scene.remove(b);
          bullets = bullets.filter(x => x !== b);
        }
      });

      if (b.userData.life <= 0) {
        scene.remove(b);
        bullets = bullets.filter(x => x !== b);
      }
    }

    // КАМЕРА
    const camOffset = new THREE.Vector3(0, isInCar ? 12 : 8, isInCar ? 25 : 18);
    camOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), isInCar && currentCar ? currentCar.rotation.y : player.rotation.y);
    
    const targetPos = isInCar && currentCar ? currentCar.position : player.position;
    const targetCamPos = targetPos.clone().add(camOffset);
    camera.position.lerp(targetCamPos, 0.1);
    camera.lookAt(targetPos.x, targetPos.y + 3, targetPos.z);

    renderer.render(scene, camera);
  }
};

window.addEventListener('DOMContentLoaded', () => {
  const btnNew = document.getElementById('btn-new');
  if (btnNew) btnNew.addEventListener('click', (e) => { 
    e.preventDefault(); 
    localStorage.removeItem('brandov_gorod_3d_save'); 
    Game3D.init(); 
  });

  const btnLoad = document.getElementById('btn-load');
  if (btnLoad) btnLoad.addEventListener('click', (e) => { 
    e.preventDefault(); 
    Game3D.init(); 
  });
});