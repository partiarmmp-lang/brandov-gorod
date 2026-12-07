let scene, camera, renderer, clock;
let player, buildings = [], cars = [], bullets = [], shops = [];
let keys = {}, isPlaying = false;
let joystickVector = { x: 0, y: 0 }, joystickActive = false;
let isShooting = false;

const Game3D = {
  init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB);
    scene.fog = new THREE.Fog(0x87CEEB, 50, 200);

    camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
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
    const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 64;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#333'; ctx.fillRect(0,0,64,64);
    ctx.fillStyle = '#ffeb3b'; for(let y=8; y<64; y+=16) { for(let x=8; x<64; x+=16) { if(Math.random()>0.3) ctx.fillRect(x, y, 8, 8); } }
    const windowTexture = new THREE.CanvasTexture(canvas);
    windowTexture.wrapS = THREE.RepeatWrapping; windowTexture.wrapT = THREE.RepeatWrapping; windowTexture.repeat.set(4, 8);

    const colors = [0x8b6f47, 0x4a7c59, 0x3d5a80, 0x7c4a4a, 0x5c2d91];

    // Создаем здания (с ними можно взаимодействовать)
    for (let x = -800; x <= 800; x += 100) {
      for (let z = -800; z <= 800; z += 100) {
        if (x % 100 === 0 || z % 100 === 0) continue;
        if (Math.random() > 0.4) {
          const w = 20 + Math.random() * 20, h = 30 + Math.random() * 70, d = 20 + Math.random() * 20;
          const mat = new THREE.MeshLambertMaterial({ color: colors[Math.floor(Math.random() * colors.length)], map: windowTexture });
          const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          b.position.set(x + 40, h / 2, z + 40);
          b.castShadow = true; b.receiveShadow = true;
          
          b.userData = { isBuilding: true, health: 100, price: 50000 };
          scene.add(b);
          buildings.push(b);
        }
      }
    }

    // Добавляем магазины (здания с автосалоном и оружием)
    const shopPositions = [
      { x: 50, z: 50, color: 0x4a7c59, name: 'Магазин оружия' },
      { x: -150, z: -50, color: 0xc0392b, name: 'Автосалон' }
    ];
    shopPositions.forEach((pos, i) => {
      const shop = new THREE.Mesh(new THREE.BoxGeometry(30, 15, 30), new THREE.MeshLambertMaterial({ color: pos.color }));
      shop.position.set(pos.x, 7.5, pos.z);
      shop.castShadow = true;
      shop.userData = { isShop: true, name: pos.name };
      scene.add(shop);
      shops.push(shop);
    });
  },

  createPlayer() {
    player = new THREE.Group();
    
    // Тело
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1.5, 0.5), new THREE.MeshLambertMaterial({ color: 0x2c3e50 }));
    body.position.y = 1.5; body.castShadow = true; player.add(body);
    
    // Голова
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), new THREE.MeshLambertMaterial({ color: 0xf5cba7 }));
    head.position.y = 2.7; head.castShadow = true; player.add(head);

    // Руки
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.2, 0.3), new THREE.MeshLambertMaterial({ color: 0x2c3e50 }));
    arm.position.set(-0.7, 1.7, 0); arm.castShadow = true; player.add(arm);
    const arm2 = arm.clone(); arm2.position.set(0.7, 1.7, 0); player.add(arm2);

    // Ноги
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, 0.4), new THREE.MeshLambertMaterial({ color: 0x1a252f }));
    leg.position.set(-0.25, 0.5, 0); leg.castShadow = true; player.add(leg);
    const leg2 = leg.clone(); leg2.position.set(0.25, 0.5, 0); player.add(leg2);

    player.position.set(0, 0, 20);
    scene.add(player);
  },

  createCars() {
    const carColors = [0xc0392b, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xffffff];
    for (let i = 0; i < 10; i++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 4), new THREE.MeshLambertMaterial({ color: carColors[Math.floor(Math.random()*carColors.length)] }));
      body.position.y = 0.8; body.castShadow = true; car.add(body);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 2), new THREE.MeshLambertMaterial({ color: 0x222222 }));
      roof.position.set(0, 1.5, -0.5); roof.castShadow = true; car.add(roof);

      const z = Math.floor(Math.random() * 16) * 100 - 800;
      car.position.set(Math.random() * 1600 - 800, 0, z);
      car.userData = { isCar: true, speed: (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 20), price: 30000 };
      scene.add(car);
      cars.push(car);
    }
  },

  initControls() {
    document.addEventListener('keydown', (e) => keys[e.key.toLowerCase()] = true);
    document.addEventListener('keyup', (e) => keys[e.key.toLowerCase()] = false);

    const stick = document.getElementById('joystick-stick');
    const base = document.querySelector('.joystick-base');
    
    // Починка джойстика для мобилок
    const handleTouch = (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = base.getBoundingClientRect();
      let dx = touch.clientX - (rect.left + rect.width / 2);
      let dy = touch.clientY - (rect.top + rect.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist > 35) { dx = (dx / dist) * 35; dy = (dy / dist) * 35; }
      stick.style.transform = `translate(${dx}px, ${dy}px)`;
      joystickVector.x = dx / 35;
      joystickVector.y = dy / 35;
    };

    if(base) {
      base.addEventListener('touchstart', (e) => { joystickActive = true; handleTouch(e); });
      base.addEventListener('touchmove', handleTouch);
      base.addEventListener('touchend', () => { joystickActive = false; stick.style.transform = `translate(0px, 0px)`; joystickVector = { x: 0, y: 0 }; });
    }

    // Кнопка стрельбы
    const shootBtn = document.getElementById('btn-shoot');
    if(shootBtn) {
      shootBtn.addEventListener('touchstart', (e) => { e.preventDefault(); this.shoot(); });
      shootBtn.addEventListener('mousedown', (e) => { e.preventDefault(); this.shoot(); });
    }
  },

  shoot() {
    if (!isPlaying) return;
    const bullet = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
    bullet.position.copy(player.position);
    bullet.position.y += 2;
    bullet.position.x += Math.sin(player.rotation.y) * 1.5;
    bullet.position.z += Math.cos(player.rotation.y) * 1.5;
    
    const velocity = new THREE.Vector3(Math.sin(player.rotation.y), 0, Math.cos(player.rotation.y)).multiplyScalar(50);
    bullet.userData = { velocity: velocity, life: 100 };
    
    scene.add(bullet);
    bullets.push(bullet);
  },

  animate() {
    if (!isPlaying) return;
    requestAnimationFrame(() => this.animate());

    const delta = clock.getDelta();
    const speed = 25;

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

    // Пули летят и сталкиваются
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.position.add(b.userData.velocity.clone().multiplyScalar(delta));
      b.userData.life -= delta * 60;
      
      // Проверка попадания в здания
      buildings.forEach(bld => {
        if (bld.position.distanceTo(b.position) < 15) {
          bld.userData.health -= 20;
          bld.material.color.setHex(0xff0000); // Краснеет от урона
          if (bld.userData.health <= 0) {
            scene.remove(bld);
            buildings = buildings.filter(x => x !== bld);
            if(typeof UI !== 'undefined') UI.toast('Здание разрушено!', 'info');
          }
          scene.remove(b);
          bullets = bullets.filter(x => x !== b);
        }
      });

      if (b.userData.life <= 0) {
        scene.remove(b);
        bullets = bullets.filter(x => x !== b);
      }
    }

    // Камера (GTA стиль)
    const camOffset = new THREE.Vector3(0, 8, 15);
    camOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y);
    camera.position.lerp(player.position.clone().add(camOffset), 0.1);
    camera.lookAt(player.position.x, player.position.y + 2, player.position.z);

    renderer.render(scene, camera);
  }
};

window.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('btn-new');
  if (btn) btn.onclick = () => Game3D.init();
});