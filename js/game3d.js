let scene, camera, renderer, clock;
let player, buildings = [], cars = [];
let keys = {};
let isPlaying = false;
let joystickVector = { x: 0, y: 0 };
let joystickActive = false;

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

    // Свет
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xffffff, 0.8);
    sun.position.set(50, 100, 50);
    sun.castShadow = true;
    sun.shadow.camera.left = -100;
    sun.shadow.camera.right = 100;
    sun.shadow.camera.top = 100;
    sun.shadow.camera.bottom = -100;
    scene.add(sun);

    // Земля
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(2000, 2000),
      new THREE.MeshLambertMaterial({ color: 0x2d5a27 })
    );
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
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });

    for (let z = -800; z <= 800; z += 100) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(2000, 30), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, 0.1, z);
      road.receiveShadow = true;
      scene.add(road);
      
      const line = new THREE.Mesh(new THREE.PlaneGeometry(2000, 1), lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.2, z);
      scene.add(line);
    }
    for (let x = -800; x <= 800; x += 100) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(30, 2000), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(x, 0.1, 0);
      road.receiveShadow = true;
      scene.add(road);

      const line = new THREE.Mesh(new THREE.PlaneGeometry(1, 2000), lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(x, 0.2, 0);
      scene.add(line);
    }
  },

  createCity() {
    // Создаем текстуру для окон
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#333';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#ffeb3b';
    for(let y=8; y<64; y+=16) {
      for(let x=8; x<64; x+=16) {
        if(Math.random()>0.3) ctx.fillRect(x, y, 8, 8);
      }
    }
    const windowTexture = new THREE.CanvasTexture(canvas);
    windowTexture.wrapS = THREE.RepeatWrapping;
    windowTexture.wrapT = THREE.RepeatWrapping;
    windowTexture.repeat.set(4, 8);

    const colors = [0x8b6f47, 0x4a7c59, 0x3d5a80, 0x7c4a4a, 0x5c2d91];

    for (let x = -800; x <= 800; x += 100) {
      for (let z = -800; z <= 800; z += 100) {
        if (x % 100 === 0 || z % 100 === 0) continue;
        if (Math.random() > 0.3) {
          const w = 20 + Math.random() * 20;
          const h = 30 + Math.random() * 70;
          const d = 20 + Math.random() * 20;

          const mat = new THREE.MeshLambertMaterial({ 
            color: colors[Math.floor(Math.random() * colors.length)],
            map: windowTexture 
          });
          
          const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          b.position.set(x + 40, h / 2, z + 40);
          b.castShadow = true;
          b.receiveShadow = true;
          scene.add(b);

          // Крыша
          const roof = new THREE.Mesh(
            new THREE.BoxGeometry(w+2, 2, d+2),
            new THREE.MeshLambertMaterial({ color: 0x111111 })
          );
          roof.position.set(x + 40, h+1, z + 40);
          roof.castShadow = true;
          scene.add(roof);
        }
      }
    }
  },

  createPlayer() {
    player = new THREE.Group();
    
    // Тело (куртка)
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 1.8, 0.6),
      new THREE.MeshLambertMaterial({ color: 0x2c3e50 })
    );
    body.position.y = 1.8;
    body.castShadow = true;
    player.add(body);

    // Голова
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 16, 16),
      new THREE.MeshLambertMaterial({ color: 0xf5cba7 })
    );
    head.position.y = 3.1;
    head.castShadow = true;
    player.add(head);

    // Руки
    const armGeo = new THREE.BoxGeometry(0.4, 1.4, 0.4);
    const armMat = new THREE.MeshLambertMaterial({ color: 0x2c3e50 });
    const leftArm = new THREE.Mesh(armGeo, armMat);
    leftArm.position.set(-0.8, 1.9, 0);
    leftArm.castShadow = true;
    player.add(leftArm);
    const rightArm = new THREE.Mesh(armGeo, armMat);
    rightArm.position.set(0.8, 1.9, 0);
    rightArm.castShadow = true;
    player.add(rightArm);

    // Ноги
    const legGeo = new THREE.BoxGeometry(0.5, 1.2, 0.5);
    const legMat = new THREE.MeshLambertMaterial({ color: 0x1a252f });
    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.position.set(-0.3, 0.6, 0);
    leftLeg.castShadow = true;
    player.add(leftLeg);
    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.3, 0.6, 0);
    rightLeg.castShadow = true;
    player.add(rightLeg);

    player.position.set(0, 0, 20);
    scene.add(player);
  },

  createCars() {
    const carColors = [0xc0392b, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xffffff];
    for (let i = 0; i < 15; i++) {
      const car = new THREE.Group();
      
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2, 1, 4),
        new THREE.MeshLambertMaterial({ color: carColors[Math.floor(Math.random()*carColors.length)] })
      );
      body.position.y = 0.8;
      body.castShadow = true;
      car.add(body);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.8, 2),
        new THREE.MeshLambertMaterial({ color: 0x222222 })
      );
      roof.position.set(0, 1.5, -0.5);
      roof.castShadow = true;
      car.add(roof);

      // Расставляем машины на горизонтальных дорогах
      const z = Math.floor(Math.random() * 16) * 100 - 800;
      car.position.set(Math.random() * 1600 - 800, 0, z);
      car.userData.speed = (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 20);
      
      scene.add(car);
      cars.push(car);
    }
  },

  initControls() {
    document.addEventListener('keydown', (e) => keys[e.key.toLowerCase()] = true);
    document.addEventListener('keyup', (e) => keys[e.key.toLowerCase()] = false);

    const stick = document.getElementById('joystick-stick');
    const base = document.querySelector('.joystick-base');
    if(!stick || !base) return;

    let maxDist = 35;

    const handleTouch = (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = base.getBoundingClientRect();
      let dx = touch.clientX - (rect.left + rect.width / 2);
      let dy = touch.clientY - (rect.top + rect.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist > maxDist) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
      }
      stick.style.transform = `translate(${dx}px, ${dy}px)`;
      joystickVector.x = dx / maxDist;
      joystickVector.y = dy / maxDist;
    };

    base.addEventListener('touchstart', (e) => { joystickActive = true; handleTouch(e); });
    base.addEventListener('touchmove', handleTouch);
    base.addEventListener('touchend', () => { 
      joystickActive = false; 
      stick.style.transform = `translate(0px, 0px)`;
      joystickVector = { x: 0, y: 0 };
    });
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

      const targetAngle = Math.atan2(normX, normZ);
      player.rotation.y = targetAngle;

      player.position.x += normX * speed * delta;
      player.position.z += normZ * speed * delta;
    }

    // Двигаем машины
    cars.forEach(car => {
      car.position.x += car.userData.speed * delta;
      if (car.position.x > 800) car.position.x = -800;
      if (car.position.x < -800) car.position.x = 800;
    });

    // Камера (вид от третьего лица, как в GTA)
    const camOffset = new THREE.Vector3(0, 15, 30); // Высота и дистанция
    camOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y);
    
    const targetCamPos = player.position.clone().add(camOffset);
    camera.position.lerp(targetCamPos, 0.1);
    
    camera.lookAt(
      player.position.x + Math.sin(player.rotation.y) * 10, 
      player.position.y + 3, 
      player.position.z + Math.cos(player.rotation.y) * 10
    );

    renderer.render(scene, camera);
  }
};

window.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('btn-new');
  if (btn) btn.onclick = () => Game3D.init();
});