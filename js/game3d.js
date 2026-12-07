let scene, camera, renderer, clock;
let player, buildings = [], cars = [], bullets = [], shops = [];
let keys = {}, isPlaying = false;
let joystickVector = { x: 0, y: 0 }, joystickActive = false;

const Game3D = {
  init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB);
    scene.fog = new THREE.Fog(0x87CEEB, 50, 300);

    camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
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

    // Земля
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
    // Генерируем много зданий
    for (let x = -800; x <= 800; x += 100) {
      for (let z = -800; z <= 800; z += 100) {
        if (x % 100 === 0 || z % 100 === 0) continue;
        if (Math.random() > 0.2) {
          const w = 20 + Math.random() * 20, h = 30 + Math.random() * 80, d = 20 + Math.random() * 20;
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
    player.position.set(0, 0, 20);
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
    document.addEventListener('keydown', (e) => keys[e.key.toLowerCase()] = true);
    document.addEventListener('keyup', (e) => keys[e.key.toLowerCase()] = false);

    const stick = document.getElementById('joystick-stick');
    const base = document.querySelector('.joystick-base');
    
    // Джойстик (исправлен для тач-экранов)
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
      base.addEventListener('touchend', (e) => { 
        joystickActive = false; 
        stick.style.transform = `translate(0px, 0px)`; 
        joystickVector = { x: 0, y: 0 }; 
      });
    }

    // Кнопка стрельбы (исправлена для мобилок)
    const shootBtn = document.getElementById('btn-shoot');
    if(shootBtn) {
      shootBtn.addEventListener('touchstart', (e) => { e.preventDefault(); this.shoot(); }, {passive: false});
      shootBtn.addEventListener('click', (e) => { e.preventDefault(); this.shoot(); });
    }
  },

  shoot() {
    if (!isPlaying) return;
    const bullet = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
    bullet.position.copy(player.position);
    bullet.position.y += 2;
    bullet.position.x += Math.sin(player.rotation.y) * 1.5;
    bullet.position.z += Math.cos(player.rotation.y) * 1.5;
    
    const velocity = new THREE.Vector3(Math.sin(player.rotation.y), 0, Math.cos(player.rotation.y)).multiplyScalar(60);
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

    if (joystickActive) {
      moveX = joystickVector.x;
      moveZ = joystickVector.y;
    }

    if (moveX !== 0 || moveZ !== 0) {
      const length = Math.sqrt(moveX * moveX + moveZ * moveZ);
      const normX = moveX / length;
      const normZ = moveZ / length;
      player.rotation.y = Math.atan2(normX, normZ);
      player.position.x += normX * speed * delta;
      player.position.z += normZ * speed * delta;
    }

    // Машины ездят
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
        if (bld.position.distanceTo(b.position) < 15) {
          scene.remove(b);
          bullets = bullets.filter(x => x !== b);
        }
      });

      if (b.userData.life <= 0) {
        scene.remove(b);
        bullets = bullets.filter(x => x !== b);
      }
    }

    // Камера
    const camOffset = new THREE.Vector3(0, 12, 20);
    camOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y);
    camera.position.lerp(player.position.clone().add(camOffset), 0.1);
    camera.lookAt(player.position.x, player.position.y + 2, player.position.z);

    renderer.render(scene, camera);
  }
};

window.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('btn-new');
  if (btn) btn.addEventListener('click', () => Game3D.init());
  if (btn) btn.addEventListener('touchstart', (e) => { e.preventDefault(); Game3D.init(); });
});