
(function () {
    'use strict';

    if (window.BrandovGraphics) return;

    const CONFIG = {
        windowsPerFloor: 3,
        maxWindowFloors: 7,
        addFacadeDetails: true,
        shadows: true,
        softLighting: true,
        mobilePixelRatio: 1.5
    };

    let installed = false;
    let graphicsGroup = null;

    function getThree() {
        return typeof THREE !== 'undefined' ? THREE : null;
    }

    function createMaterial(color, options = {}) {
        const T = getThree();
        if (!T) return null;

        return new T.MeshStandardMaterial({
            color: color,
            roughness: options.roughness ?? 0.75,
            metalness: options.metalness ?? 0.05,
            emissive: options.emissive ?? 0x000000,
            emissiveIntensity: options.emissiveIntensity ?? 0
        });
    }

    function addBox(parent, width, height, depth, x, y, z, material) {
        const T = getThree();
        if (!T || !parent) return null;

        const mesh = new T.Mesh(
            new T.BoxGeometry(width, height, depth),
            material
        );

        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);

        return mesh;
    }

    function decorateBuilding(building) {
        const T = getThree();

        if (!T || !building || building.userData.graphicsDecorated) {
            return;
        }

        if (!building.geometry || !building.geometry.parameters) {
            return;
        }

        const params = building.geometry.parameters;
        const width = params.width;
        const height = params.height;
        const depth = params.depth;

        if (!width || !height || !depth) return;

        building.userData.graphicsDecorated = true;

        const details = new T.Group();
        details.name = 'building_facade_details';

        const facadeMaterial = createMaterial(0x303744, {
            roughness: 0.8
        });

        const glassMaterial = createMaterial(0x79b9dc, {
            roughness: 0.2,
            metalness: 0.35,
            emissive: 0x142a3a,
            emissiveIntensity: 0.25
        });

        const darkGlass = createMaterial(0x182b3d, {
            roughness: 0.15,
            metalness: 0.45
        });

        const doorMaterial = createMaterial(0x49352b, {
            roughness: 0.8
        });

        const roofMaterial = createMaterial(0x414852, {
            roughness: 0.85
        });

        const trimMaterial = createMaterial(0xd0d0d0, {
            roughness: 0.65,
            metalness: 0.12
        });

        const floors = Math.min(
            CONFIG.maxWindowFloors,
            Math.max(1, Math.floor(height / 5))
        );

        const columns = Math.min(
            CONFIG.windowsPerFloor,
            Math.max(1, Math.floor(width / 4))
        );

        const windowWidth = Math.min(1.7, width / (columns * 2.2));
        const windowHeight = Math.min(1.8, height / (floors * 2.4));

        const frontZ = depth / 2 + 0.035;

        if (CONFIG.addFacadeDetails) {
            // Окна главного фасада.
            for (let floor = 0; floor < floors; floor++) {
                for (let col = 0; col < columns; col++) {
                    const x = -width / 2 +
                        (width / (columns + 1)) * (col + 1);

                    const y = -height / 2 +
                        (height / (floors + 1)) * (floor + 1);

                    addBox(
                        details,
                        windowWidth + 0.14,
                        windowHeight + 0.14,
                        0.09,
                        x,
                        y,
                        frontZ,
                        facadeMaterial
                    );

                    addBox(
                        details,
                        windowWidth,
                        windowHeight,
                        0.11,
                        x,
                        y,
                        frontZ + 0.055,
                        glassMaterial
                    );

                    addBox(
                        details,
                        0.045,
                        windowHeight,
                        0.025,
                        x,
                        y,
                        frontZ + 0.12,
                        trimMaterial
                    );

                    addBox(
                        details,
                        windowWidth,
                        0.045,
                        0.025,
                        x,
                        y,
                        frontZ + 0.12,
                        trimMaterial
                    );
                }
            }

            // Входная дверь.
            const doorWidth = Math.min(2.1, width * 0.24);
            const doorHeight = Math.min(3.1, height * 0.32);

            addBox(
                details,
                doorWidth + 0.25,
                doorHeight + 0.2,
                0.13,
                0,
                -height / 2 + doorHeight / 2,
                frontZ + 0.04,
                facadeMaterial
            );

            addBox(
                details,
                doorWidth,
                doorHeight,
                0.15,
                0,
                -height / 2 + doorHeight / 2,
                frontZ + 0.12,
                doorMaterial
            );

            // Козырёк над входом.
            addBox(
                details,
                doorWidth + 1.1,
                0.16,
                0.9,
                0,
                -height / 2 + doorHeight + 0.3,
                frontZ + 0.38,
                roofMaterial
            );

            // Кровельный карниз.
            addBox(
                details,
                width + 0.4,
                0.35,
                depth + 0.4,
                0,
                height / 2 + 0.12,
                0,
                roofMaterial
            );

            // Вертикальные декоративные элементы.
            if (width > 8) {
                for (let side = -1; side <= 1; side += 2) {
                    addBox(
                        details,
                        0.22,
                        height,
                        0.18,
                        side * (width / 2 - 0.35),
                        0,
                        frontZ,
                        trimMaterial
                    );
                }
            }

            // Окна на боковой стене.
            if (depth > 8) {
                const sideX = width / 2 + 0.035;

                for (let floor = 0; floor < floors; floor++) {
                    const y = -height / 2 +
                        (height / (floors + 1)) * (floor + 1);

                    for (let col = 0; col < 2; col++) {
                        const z = -depth / 4 + col * (depth / 2);

                        addBox(
                            details,
                            0.1,
                            windowHeight,
                            Math.min(1.5, depth / 5),
                            sideX,
                            y,
                            z,
                            glassMaterial
                        );
                    }
                }
            }
        }

        building.add(details);
        building.userData.graphicsDetails = details;
    }

    function improveRenderer() {
        const T = getThree();

        if (!T || typeof renderer === 'undefined' || !renderer) {
            return;
        }

        try {
            renderer.shadowMap.enabled = CONFIG.shadows;
            renderer.shadowMap.type = T.PCFSoftShadowMap;

            if ('outputEncoding' in renderer && T.sRGBEncoding !== undefined) {
                renderer.outputEncoding = T.sRGBEncoding;
            }

            if (T.ACESFilmicToneMapping !== undefined) {
                renderer.toneMapping = T.ACESFilmicToneMapping;
                renderer.toneMappingExposure = 1.05;
            }

            const pixelRatio = Math.min(
                window.devicePixelRatio || 1,
                CONFIG.mobilePixelRatio
            );

            renderer.setPixelRatio(pixelRatio);
        } catch (error) {
            console.warn('Graphics renderer setup:', error);
        }
    }

    function improveLights() {
        const T = getThree();

        if (!T || typeof scene === 'undefined' || !scene) {
            return;
        }

        if (scene.userData.brandovLighting) return;

        const ambient = new T.HemisphereLight(
            0xc8dcff,
            0x44404a,
            0.48
        );

        ambient.name = 'brandov_hemisphere_light';
        scene.add(ambient);

        const sun = new T.DirectionalLight(0xffedcf, 1.15);

        sun.name = 'brandov_sun_light';
        sun.position.set(-350, 600, 250);
        sun.castShadow = CONFIG.shadows;

        if (sun.shadow) {
            sun.shadow.mapSize.width = 1024;
            sun.shadow.mapSize.height = 1024;
            sun.shadow.camera.near = 1;
            sun.shadow.camera.far = 1600;
            sun.shadow.camera.left = -700;
            sun.shadow.camera.right = 700;
            sun.shadow.camera.top = 700;
            sun.shadow.camera.bottom = -700;
            sun.shadow.bias = -0.0002;
        }

        scene.add(sun);
        scene.userData.brandovLighting = true;
    }

    function enableObjectShadows() {
        if (typeof scene === 'undefined' || !scene) return;

        scene.traverse(function (object) {
            if (!object.isMesh) return;

            object.castShadow = true;
            object.receiveShadow = true;
        });
    }

    function refreshGraphics() {
        improveRenderer();
        improveLights();
        enableObjectShadows();
    }

    function decorateAllBuildings() {
        if (typeof buildings === 'undefined' || !Array.isArray(buildings)) {
            return;
        }

        buildings.forEach(decorateBuilding);
    }

    function install() {
        if (installed) return;
        installed = true;

        if (typeof createBuilding === 'function') {
            const originalCreateBuilding = createBuilding;

            createBuilding = function () {
                const result = originalCreateBuilding.apply(this, arguments);

                if (typeof buildings !== 'undefined' && buildings.length) {
                    decorateBuilding(buildings[buildings.length - 1]);
                }

                return result;
            };
        }

        if (typeof buildCity === 'function') {
            const originalBuildCity = buildCity;

            buildCity = function () {
                const result = originalBuildCity.apply(this, arguments);

                decorateAllBuildings();
                refreshGraphics();

                return result;
            };
        }

        if (typeof startGame === 'function') {
            const originalStartGame = startGame;

            startGame = function () {
                const result = originalStartGame.apply(this, arguments);

                setTimeout(function () {
                    decorateAllBuildings();
                    refreshGraphics();
                }, 100);

                return result;
            };
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', refreshGraphics);
        } else {
            refreshGraphics();
        }

        console.log('Brandov Graphics installed');
    }

    window.BrandovGraphics = {
        install,
        refresh: refreshGraphics,
        decorateAllBuildings,
        getConfig: () => ({ ...CONFIG })
    };

    install();
})();
