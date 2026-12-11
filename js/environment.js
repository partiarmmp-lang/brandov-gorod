
(function () {
  'use strict';

  if (typeof THREE === 'undefined') {
    console.error('BrandovEnvironment: Three.js не найден.');
    return;
  }

  const STORAGE_KEY = 'brandov_environment_v1';

  const WEATHER = {
    sunny: 'Солнечно',
    cloudy: 'Облачно',
    rain: 'Дождь',
    snow: 'Снег',
    fog: 'Туман'
  };

  const state = {
    weather: 'sunny',
    time: 12,
    cycleEnabled: true,
    cycleSpeed: 0.025,
    wind: 1
  };

  let panel = null;
  let forestGroup = null;
  let precipitation = null;
  let precipitationPositions = null;
  let precipitationGeometry = null;
  let precipitationCount = 0;
  let hemisphereLight = null;
  let environmentSun = null;
  let active = false;

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved) return;

      if (WEATHER[saved.weather]) {
        state.weather = saved.weather;
      }

      if (Number.isFinite(Number(saved.time))) {
        state.time = Math.max(0, Math.min(24, Number(saved.time)));
      }

      state.cycleEnabled = saved.cycleEnabled !== false;
    } catch (error) {
      console.warn('Не удалось загрузить настройки окружения');
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('Не удалось сохранить настройки окружения');
    }
  }

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function makeInstancedObject(geometry, material, count, group, positions) {
    if (!count) return null;

    const mesh = new THREE.InstancedMesh(geometry, material, count);
    const dummy = new THREE.Object3D();

    positions.forEach((item, index) => {
      dummy.position.set(item.x, item.y, item.z);
      dummy.rotation.set(item.rx || 0, item.ry || 0, item.rz || 0);
      dummy.scale.set(item.sx || 1, item.sy || 1, item.sz || 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(mesh);

    return mesh;
  }

  function createForest() {
    if (typeof cityGroup === 'undefined' || !cityGroup) return;

    if (forestGroup && forestGroup.parent) {
      forestGroup.parent.remove(forestGroup);
    }

    forestGroup = new THREE.Group();

    const treePositions = [];
    const bushPositions = [];
    const rockPositions = [];

    function isClear(x, z) {
      if (Math.hypot(x, z) < 280) return false;
      if (Math.hypot(x + 700, z + 700) < 100) return false;

      if (Array.isArray(buildings)) {
        for (const building of buildings) {
          if (!building || !building.position) continue;

          if (
            Math.hypot(
              x - building.position.x,
              z - building.position.z
            ) < 45
          ) {
            return false;
          }
        }
      }

      return true;
    }

    let attempts = 0;

    while (treePositions.length < 260 && attempts < 3000) {
      attempts++;

      const x = random(-1800, 1800);
      const z = random(-1800, 1800);

      if (!isClear(x, z)) continue;

      treePositions.push({
        x,
        y: 5,
        z,
        sx: random(0.8, 1.5),
        sy: random(0.8, 1.8),
        sz: random(0.8, 1.5),
        ry: random(0, Math.PI * 2)
      });
    }

    attempts = 0;

    while (bushPositions.length < 350 && attempts < 4000) {
      attempts++;

      const x = random(-1850, 1850);
      const z = random(-1850, 1850);

      if (!isClear(x, z)) continue;

      bushPositions.push({
        x,
        y: 1,
        z,
        sx: random(0.7, 1.7),
        sy: random(0.7, 1.3),
        sz: random(0.7, 1.7),
        ry: random(0, Math.PI * 2)
      });
    }

    attempts = 0;

    while (rockPositions.length < 120 && attempts < 2000) {
      attempts++;

      const x = random(-1800, 1800);
      const z = random(-1800, 1800);

      if (!isClear(x, z)) continue;

      rockPositions.push({
        x,
        y: 1,
        z,
        sx: random(0.8, 2.3),
        sy: random(0.5, 1.4),
        sz: random(0.8, 2.0),
        rx: random(0, 0.5),
        ry: random(0, Math.PI),
        rz: random(0, 0.5)
      });
    }

    const trunkGeometry = new THREE.CylinderGeometry(0.5, 0.8, 9, 7);
    const trunkMaterial = new THREE.MeshStandardMaterial({
      color: 0x604027,
      roughness: 1
    });

    makeInstancedObject(
      trunkGeometry,
      trunkMaterial,
      treePositions.length,
      forestGroup,
      treePositions.map(item => ({
        ...item,
        y: 4.5
      }))
    );

    const crownGeometry = new THREE.ConeGeometry(5, 13, 8);
    const crownMaterial = new THREE.MeshStandardMaterial({
      color: 0x286a32,
      roughness: 1
    });

    makeInstancedObject(
      crownGeometry,
      crownMaterial,
      treePositions.length,
      forestGroup,
      treePositions.map(item => ({
        x: item.x,
        y: 12,
        z: item.z,
        sx: item.sx,
        sy: item.sy,
        sz: item.sz,
        ry: item.ry
      }))
    );

    const bushGeometry = new THREE.SphereGeometry(2.2, 7, 6);
    const bushMaterial = new THREE.MeshStandardMaterial({
      color: 0x347a38,
      roughness: 1
    });

    makeInstancedObject(
      bushGeometry,
      bushMaterial,
      bushPositions.length,
      forestGroup,
      bushPositions
    );

    const rockGeometry = new THREE.DodecahedronGeometry(2.2, 0);
    const rockMaterial = new THREE.MeshStandardMaterial({
      color: 0x777b79,
      roughness: 1
    });

    makeInstancedObject(
      rockGeometry,
      rockMaterial,
      rockPositions.length,
      forestGroup,
      rockPositions
    );

    cityGroup.add(forestGroup);

    console.log(
      'Природа создана:',
      treePositions.length,
      'деревьев,',
      bushPositions.length,
      'кустов,',
      rockPositions.length,
      'камней'
    );
  }

  function createLighting() {
    if (!scene || hemisphereLight) return;

    hemisphereLight = new THREE.HemisphereLight(
      0xc8e5ff,
      0x405038,
      0.8
    );

    scene.add(hemisphereLight);

    environmentSun = new THREE.DirectionalLight(
      0xffe6bd,
      1.1
    );

    environmentSun.position.set(100, 150, 100);
    environmentSun.castShadow = false;
    scene.add(environmentSun);
  }

  function createPrecipitation() {
    if (!scene) return;

    if (precipitation) {
      scene.remove(precipitation);

      if (precipitation.geometry) {
        precipitation.geometry.dispose();
      }

      if (precipitation.material) {
        precipitation.material.dispose();
      }

      precipitation = null;
    }

    if (state.weather !== 'rain' && state.weather !== 'snow') {
      precipitationPositions = null;
      precipitationGeometry = null;
      precipitationCount = 0;
      return;
    }

    precipitationCount = state.weather === 'rain' ? 1800 : 850;

    precipitationPositions = new Float32Array(
      precipitationCount * 3
    );

    for (let i = 0; i < precipitationCount; i++) {
      precipitationPositions[i * 3] = random(-100, 100);
      precipitationPositions[i * 3 + 1] = random(0, 100);
      precipitationPositions[i * 3 + 2] = random(-100, 100);
    }

    precipitationGeometry = new THREE.BufferGeometry();

    precipitationGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(precipitationPositions, 3)
    );

    const material = new THREE.PointsMaterial({
      color: state.weather === 'rain' ? 0xb9d8ff : 0xffffff,
      size: state.weather === 'rain' ? 0.35 : 0.75,
      transparent: true,
      opacity: state.weather === 'rain' ? 0.65 : 0.9,
      depthWrite: false
    });

    precipitation = new THREE.Points(
      precipitationGeometry,
      material
    );

    scene.add(precipitation);
  }

  function updatePrecipitation(delta) {
    if (!precipitation || !precipitationPositions || !player) return;

    const rain = state.weather === 'rain';
    const fallSpeed = rain ? 55 : 9;
    const wind = state.wind * (rain ? 5 : 2);

    for (let i = 0; i < precipitationCount; i++) {
      const index = i * 3;

      precipitationPositions[index] += wind * delta;
      precipitationPositions[index + 1] -= fallSpeed * delta;

      if (precipitationPositions[index + 1] < 0) {
        precipitationPositions[index] = random(-100, 100);
        precipitationPositions[index + 1] = random(65, 110);
        precipitationPositions[index + 2] = random(-100, 100);
      }
    }

    precipitation.position.set(
      player.position.x,
      0,
      player.position.z
    );

    precipitationGeometry.attributes.position.needsUpdate = true;
  }

  function updateLighting() {
    if (!scene) return;

    const hour = state.time;
    const daylight = Math.max(
      0,
      Math.sin((hour - 6) / 12 * Math.PI)
    );

    const sky = new THREE.Color();
    const fog = new THREE.Color();

    sky.setHSL(0.56, 0.45, 0.12 + daylight * 0.36);
    fog.setHSL(0.56, 0.25, 0.2 + daylight * 0.3);

    if (state.weather === 'cloudy') {
      sky.lerp(new THREE.Color(0x737d89), 0.55);
      fog.lerp(new THREE.Color(0x737d89), 0.5);
    }

    if (state.weather === 'rain') {
      sky.setHex(0x455362);
      fog.setHex(0x596777);
    }

    if (state.weather === 'snow') {
      sky.setHex(0x9baebe);
      fog.setHex(0xa9bac8);
    }

    if (state.weather === 'fog') {
      sky.setHex(0x8c969d);
      fog.setHex(0x9ba3a8);
    }

    scene.background = sky;

    if (scene.fog) {
      scene.fog.color.copy(fog);

      if (state.weather === 'fog') {
        scene.fog.near = 10;
        scene.fog.far = 240;
      } else if (state.weather === 'rain') {
        scene.fog.near = 30;
        scene.fog.far = 400;
      } else {
        scene.fog.near = 70;
        scene.fog.far = 1000;
      }
    } else {
      scene.fog = new THREE.Fog(fog, 70, 1000);
    }

    if (hemisphereLight) {
      hemisphereLight.intensity = 0.25 + daylight * 0.8;
    }

    if (environmentSun) {
      environmentSun.intensity = 0.1 + daylight * 1.15;

      const angle = (hour / 24) * Math.PI * 2;

      environmentSun.position.set(
        Math.cos(angle) * 180,
        Math.max(12, Math.sin(angle) * 180),
        80
      );
    }
  }

  function setWeather(type) {
    if (!WEATHER[type]) return false;

    state.weather = type;
    createPrecipitation();
    updateLighting();
    save();

    if (typeof showToast === 'function') {
      showToast('Погода: ' + WEATHER[type]);
    }

    render();
    return true;
  }

  function setTime(hour) {
    hour = Number(hour);

    if (!Number.isFinite(hour)) return false;

    state.time = Math.max(0, Math.min(24, hour));

    updateLighting();
    save();
    render();

    return true;
  }

  function update(delta) {
    if (!active) return;

    if (state.cycleEnabled) {
      state.time += delta * state.cycleSpeed;

      if (state.time >= 24) {
        state.time -= 24;
      }

      updateLighting();
    }

    updatePrecipitation(delta);
  }

  function createInterface() {
    if (document.getElementById('environment-launcher')) return;

    const launcher = document.createElement('button');

    launcher.id = 'environment-launcher';
    launcher.textContent = '🌦 ПОГОДА';

    launcher.style.cssText = `
      position:fixed;
      right:18px;
      bottom:265px;
      z-index:99990;
      padding:12px 15px;
      background:#26364d;
      color:#f4d47b;
      border:1px solid #d7b765;
      border-radius:10px;
      font-weight:bold;
    `;

    launcher.addEventListener('click', open);

    panel = document.createElement('section');
    panel.id = 'environment-panel';

    panel.style.cssText = `
      display:none;
      position:fixed;
      left:50%;
      top:50%;
      transform:translate(-50%,-50%);
      width:min(440px,92vw);
      max-height:85vh;
      overflow:auto;
      z-index:100100;
      padding:20px;
      color:white;
      background:#182338;
      border:1px solid #687995;
      border-radius:16px;
      font-family:Arial,sans-serif;
      box-shadow:0 12px 50px #000b;
    `;

    document.body.append(launcher, panel);
    render();
  }

  function makeButton(text, callback) {
    const button = document.createElement('button');

    button.textContent = text;

    button.style.cssText = `
      padding:10px 12px;
      margin:4px;
      border:0;
      border-radius:8px;
      background:#d7b765;
      color:#172033;
      font-weight:bold;
      cursor:pointer;
    `;

    button.addEventListener('click', callback);
    return button;
  }

  function render() {
    if (!panel) return;

    panel.replaceChildren();

    const heading = document.createElement('h2');
    heading.textContent = '🌍 ОКРУЖАЮЩИЙ МИР';
    heading.style.marginBottom = '15px';
    panel.appendChild(heading);

    const weatherTitle = document.createElement('h3');
    weatherTitle.textContent = 'Погода';
    panel.appendChild(weatherTitle);

    const weatherBox = document.createElement('div');

    Object.entries(WEATHER).forEach(([key, label]) => {
      weatherBox.appendChild(
        makeButton(label, () => setWeather(key))
      );
    });

    panel.appendChild(weatherBox);

    const timeTitle = document.createElement('h3');
    timeTitle.textContent = 'Время суток';
    timeTitle.style.marginTop = '18px';
    panel.appendChild(timeTitle);

    const timeLabel = document.createElement('p');
    timeLabel.textContent = 'Сейчас: ' + state.time.toFixed(1) + ':00';
    panel.appendChild(timeLabel);

    const timeInput = document.createElement('input');

    timeInput.type = 'range';
    timeInput.min = '0';
    timeInput.max = '24';
    timeInput.step = '0.5';
    timeInput.value = String(state.time);
    timeInput.style.width = '100%';

    timeInput.addEventListener('input', () => {
      setTime(timeInput.value);
    });

    panel.appendChild(timeInput);

    panel.appendChild(
      makeButton(
        state.cycleEnabled
          ? 'Остановить смену времени'
          : 'Включить смену времени',
        () => {
          state.cycleEnabled = !state.cycleEnabled;
          save();
          render();
        }
      )
    );

    panel.appendChild(makeButton('Закрыть', close));
  }

  function open() {
    if (!panel) createInterface();
    render();
    panel.style.display = 'block';
  }

  function close() {
    if (panel) panel.style.display = 'none';
  }

  function setup() {
    if (typeof scene === 'undefined' || !scene) return;
    if (typeof cityGroup === 'undefined' || !cityGroup) return;

    createLighting();
    createForest();
    createPrecipitation();
    updateLighting();

    active = true;
  }

  function install() {
    if (typeof buildCity !== 'function') {
      console.warn('BrandovEnvironment: buildCity пока недоступна');
      return;
    }

    const originalBuildCity = buildCity;

    buildCity = function (cityName) {
      originalBuildCity(cityName);
      setup();
    };

    createInterface();
  }

  load();

  window.BrandovEnvironment = {
    setup,
    update,
    open,
    close,
    setWeather,
    setTime,

    getState: function () {
      return Object.assign({}, state);
    },

    getWeatherList: function () {
      return Object.assign({}, WEATHER);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install);
  } else {
    install();
  }

  console.log('Brandov Environment загружен');
})();
