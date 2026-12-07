let scene, camera, renderer, clock;
let player, buildings = [], cars = [], bullets = [];
let keys = {}, isPlaying = false;
let joystickVector = { x: 0, y: 0 }, joystickActive = false;
let velocityY = 0, isGrounded = true;
const gravity = -50, jumpForce = 20;

// Оружие
let currentWeapon = 0;
const weapons = [
  { name: 'Пистолет', color: 0xff0000, speed: 60, size: 0.3, cooldown: 300, lastShot: 0 },
  { name: 'Автомат', color: 0xffff00, speed: 80, size: 0.2, cooldown: 100, lastShot: 0 },
  { name: 'Граната', color: 0x00ff00, speed: 30, size: 0.5, cooldown: 1000, lastShot: 0 }
];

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

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshLambertMaterial({ color: 0x2d5a27 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    this.createRoads();
    this.createCity();
    this.createCars();
    this.createPlayer();
    this.initControls();

    clock = new THREE.Clock();
    document.getElementById('main-menu').classList.add('hidden');
    isPlaying = true;
    this.animate();
  },

  createRoads() {
    const roadMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
    for (let z = -800; z <= 800; z += 100) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(2000, 30), roadMat);
      road.rotation.x = -Math.PI / 2; road.position.set(0, 0.1, z); scene.add(road);
    }
    for (let x = -800; x <= 800; x += 100) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(30, 2000), roadMat);
      road.rotation.x = -Math.PI / 2; road.position.set(x, 0.1, 0); scene.add(road);
    }
  },

  createCity() {
    const colors = [0x8b6f47, 0x4a7c59, 0x3d5a80, 0x7c4a4a, 0x5c2d91];
    // Генерируем густой город
    for (let x = -800; x <= 800; x += 100) {
      for (let z = -800; z <= 800; z += 100) {
        if (x % 100 === 0 || z % 100 === 0) continue;
        if (Math.random() > 0.1) { // 90% шанс, что тут будет здание
          const w = 25 + Math.random() * 20, h = 40 + Math.random() * 80, d = 25 + Math.random() * 20;
          const mat = new THREE.MeshLambertMaterial({ color: colors[Math.floor(Math.random() * colors.length)] });
          const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          b.position.set(x + 40, h / 2, z + 40);
          b.castShadow = true; b.receiveShadow = true;
          b.userData = { isBuilding: true, health: 100 };
          scene.add(b);
          buildings.push(b);
        }
      }
    }
  },

  createPlayer() {
    player = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1.5, 0.5), new THREE.MeshLambertMaterial({ color: 0x2c3e50 }));
    body.position.y = 1.5; body.castShadow = true; player.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), new THREE.MeshLambertMaterial({ color: 0xf5cba7 }));
    head.position.y = 2.7; head.castShadow = true; player.add(head);
    
    // Ставим игрока так, чтобы он смотрел прямо на дома
    player.position.set(10, 0, 80);
    player.rotation.y = Math.PI; // Смотрит вперед (в город)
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
      const z = Math.floor(Math.random() * 16) * 100 - 800;
      car.position.set(Math.random() * 1600 - 800, 0, z);
      car.userData = { speed: (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 20) };
      scene.add(car);
      cars.push(car);
    }
  },

  initControls() {
    document.addEventListener('keydown', (e) => {
      keys[e.key.toLowerCase()] = true;
      if (e.key === ' ') this.jump();
      if (e.key === 'q') this.switchWeapon();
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
        
        // ИСПРАВЛЕНИЕ: X вправо, Y вверх (вперед)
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

    bindBtn('btn-action', () => this.jump());
    bindBtn('btn-shoot', () => this.shoot());
    bindBtn('btn-switch', () => this.switchWeapon());
  },

  switchWeapon() {
    currentWeapon = (currentWeapon + 1) % weapons.length;
    document.getElementById('weapon-hud').textContent = '🔫 ' + weapons[currentWeapon].name;
  },

  jump() {
    if (isGrounded) {
      velocityY = jumpForce;
      isGrounded = false;
    }
  },

  shoot() {
    if (!isPlaying) return;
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

  animate() {
    if (!isPlaying) return;
    requestAnimationFrame(() => this.animate());

    const delta = clock.getDelta();
    const speed = 30;

    let moveX = 0, moveZ = 0;
    if (keys['w'] || keys['arrowup']) moveZ -= 1;
    if (keys['s'] || keys['arrowdown']) moveZ += 1;
    if (keys['a'] || keys['arrowleft']) moveX -= 1;
    if (keys['d'] || keys['arrowright']) moveX += 1;

    // ИСПРАВЛЕНИЕ ДЖОЙСТИКА
    if (joystickActive) {
      moveX = joystickVector.x;
      moveZ = joystickVector.y; // Вперед = вверх по джойстику
    }

    if (moveX !== 0 || moveZ !== 0) {
      const length = Math.sqrt(moveX * moveX + moveZ * moveZ);
      const normX = moveX / length;
      const normZ = moveZ / length;
      
      // Поворот модели
      player.rotation.y = Math.atan2(normX, normZ);
      
      // Движение
      player.position.x += normX * speed * delta;
      player.position.z += normZ * speed * delta;
    }

    // Физика прыжка
    velocityY += gravity * delta;
    player.position.y += velocityY * delta;
    if (player.position.y <= 0) {
      player.position.y = 0;
      velocityY = 0;
      isGrounded = true;
    }

    // Машины
    cars.forEach(car => {
      car.position.x += car.userData.speed * delta;
      if (car.position.x > 800) car.position.x = -800;
      if (car.position.x < -800) car.position.x = 800;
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

    // КАМЕРА ОТ ТРЕТЬЕГО ЛИЦА (КАК В GTA)
    const camOffset = new THREE.Vector3(0, 8, 18); // Высота и дистанция
    camOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y); // Вращается вместе с игроком
    
    // Плавное движение камеры
    const targetCamPos = player.position.clone().add(camOffset);
    camera.position.lerp(targetCamPos, 0.1);
    
    // Смотрим чуть выше игрока
    camera.lookAt(player.position.x, player.position.y + 3, player.position.z);

    renderer.render(scene, camera);
  }
};

window.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('btn-new');
  if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); Game3D.init(); });
});