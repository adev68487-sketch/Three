// Factory function to create the Shine Experience
function createShineExperience() {
  const canvas = document.getElementById("canvas-container");
  const time = { start: Date.now(), current: 0, elapsed: 0, delta: 0 };
  const mouse = { x: 0, y: 0 };
  const config = {
    keyLightIntensity: 1.5,
    ambientIntensity: 0.4,
    roomColor: 0xe8e4d9,
    accentColor: 0x4080ff,
    animSpeed: 1 };


  // Scene objects
  let scene, camera, renderer, cubeCamera;
  let ambientLight, keyLight, fillLight, accentLight1, accentLight2, rimLight;
  let roomGroup, reflectiveSphere;
  let interactiveObjects = [];
  let fpsCounter = { frames: 0, lastTime: performance.now() };
  let controls = {
    isMouseDown: false,
    previousMouse: { x: 0, y: 0 },
    spherical: new THREE.Spherical(15, Math.PI * 0.3, -Math.PI * 0.2) };


  // Scene initialization functions
  const initScene = () => {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0a);
    scene.fog = new THREE.Fog(0x0a0a0a, 20, 80);
  };

  const initCamera = () => {
    camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    0.1,
    1000);

    camera.position.set(8, 6, 12);
    camera.lookAt(0, 0, 0);
  };

  const initRenderer = () => {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance" });

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    canvas.appendChild(renderer.domElement);
  };

  const initLighting = () => {
    // Ambient light
    ambientLight = new THREE.AmbientLight(0xffffff, config.ambientIntensity);
    scene.add(ambientLight);

    // Main key light
    keyLight = new THREE.DirectionalLight(0xffffff, config.keyLightIntensity);
    keyLight.position.set(8, 10, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 50;
    keyLight.shadow.camera.left = -20;
    keyLight.shadow.camera.right = 20;
    keyLight.shadow.camera.top = 20;
    keyLight.shadow.camera.bottom = -20;
    scene.add(keyLight);

    // Fill light
    fillLight = new THREE.DirectionalLight(0xe6f3ff, 0.3);
    fillLight.position.set(-4, 4, -2);
    scene.add(fillLight);

    // Accent colored lights
    accentLight1 = new THREE.PointLight(config.accentColor, 0.8, 15);
    accentLight1.position.set(-6, 3, 4);
    scene.add(accentLight1);

    accentLight2 = new THREE.PointLight(0xff4080, 0.6, 12);
    accentLight2.position.set(4, 2, -6);
    scene.add(accentLight2);

    // Rim light for atmosphere
    rimLight = new THREE.SpotLight(0xffffff, 1.5, 30, Math.PI / 6, 0.3);
    rimLight.position.set(0, 15, 0);
    rimLight.target.position.set(0, 0, 0);
    scene.add(rimLight);
    scene.add(rimLight.target);
  };

  const initRoom = () => {
    roomGroup = new THREE.Group();

    // Floor with interesting pattern
    const floorGeometry = new THREE.PlaneGeometry(30, 30, 10, 10);
    const floorMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(config.roomColor).multiplyScalar(0.7),
      roughness: 0.8,
      metalness: 0.1 });

    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -5;
    floor.receiveShadow = true;
    roomGroup.add(floor);

    // Walls with different materials
    const wallMaterial = new THREE.MeshLambertMaterial({
      color: config.roomColor });


    // Back wall with texture variation
    const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 20),
    wallMaterial);

    backWall.position.z = -15;
    backWall.position.y = 5;
    backWall.receiveShadow = true;
    roomGroup.add(backWall);

    // Side walls
    const leftWall = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 20),
    wallMaterial);

    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.x = -15;
    leftWall.position.y = 5;
    leftWall.receiveShadow = true;
    roomGroup.add(leftWall);

    const rightWall = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 20),
    wallMaterial);

    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.x = 15;
    rightWall.position.y = 5;
    rightWall.receiveShadow = true;
    roomGroup.add(rightWall);

    // Ceiling
    const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.MeshLambertMaterial({ color: 0xffffff }));

    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 15;
    roomGroup.add(ceiling);

    scene.add(roomGroup);
  };

  const initReflectiveSphere = () => {
    // Create environment map
    const cubeRenderTarget = new THREE.WebGLCubeRenderTarget(512, {
      format: THREE.RGBFormat,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter });


    cubeCamera = new THREE.CubeCamera(0.1, 1000, cubeRenderTarget);
    scene.add(cubeCamera);

    // Main reflective sphere
    const sphereGeometry = new THREE.SphereGeometry(1.5, 128, 128);
    const sphereMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 1.0,
      roughness: 0.0,
      reflectivity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.0,
      envMap: cubeRenderTarget.texture,
      envMapIntensity: 2.5 });


    reflectiveSphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
    reflectiveSphere.position.set(0, 1, 0);
    reflectiveSphere.castShadow = true;
    reflectiveSphere.userData = {
      originalY: 1,
      bouncing: false,
      rotationSpeed: 0.005 };

    scene.add(reflectiveSphere);
  };

  const createFurniture = () => {
    // Modern table
    const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(4, 0.1, 2),
    new THREE.MeshPhysicalMaterial({
      color: 0x8b4513,
      roughness: 0.3,
      metalness: 0.1 }));


    tableTop.position.set(-8, -2.95, -8);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    scene.add(tableTop);

    // Table legs
    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 2),
      new THREE.MeshPhysicalMaterial({
        color: 0x333333,
        metalness: 0.8,
        roughness: 0.2 }));


      const x = i % 2 === 0 ? -1.8 : 1.8;
      const z = i < 2 ? -0.8 : 0.8;
      leg.position.set(-8 + x, -4, -8 + z);
      leg.castShadow = true;
      scene.add(leg);
    }

    // Minimalist chair
    const chair = new THREE.Group();
    const seat = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.1, 1),
    new THREE.MeshPhysicalMaterial({ color: 0x666666, roughness: 0.4 }));

    seat.castShadow = true;
    chair.add(seat);

    const backrest = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1.2, 0.1),
    new THREE.MeshPhysicalMaterial({ color: 0x666666, roughness: 0.4 }));

    backrest.position.y = 0.6;
    backrest.position.z = -0.45;
    backrest.castShadow = true;
    chair.add(backrest);

    chair.position.set(8, -1.45, 6);
    scene.add(chair);
  };

  const initInteractiveObjects = () => {
    interactiveObjects = [];

    // Floating geometric shapes with different materials
    const shapes = [
    {
      geo: new THREE.BoxGeometry(0.8, 0.8, 0.8),
      pos: [-6, 2, -4],
      color: 0xff4444,
      roughness: 0.2 },

    {
      geo: new THREE.SphereGeometry(0.5, 16, 16),
      pos: [6, 3, -2],
      color: 0x44ff44,
      roughness: 0.4 },

    {
      geo: new THREE.ConeGeometry(0.5, 1.2, 8),
      pos: [-4, 1.5, 6],
      color: 0x4444ff,
      roughness: 0.1 },

    {
      geo: new THREE.TorusGeometry(0.6, 0.2, 8, 16),
      pos: [4, 2.5, 4],
      color: 0xff8844,
      roughness: 0.3 },

    {
      geo: new THREE.OctahedronGeometry(0.7),
      pos: [-2, 4, -6],
      color: 0x8844ff,
      roughness: 0.15 }];



    shapes.forEach((shape, index) => {
      const material = new THREE.MeshPhysicalMaterial({
        color: shape.color,
        roughness: shape.roughness,
        metalness: 0.1,
        clearcoat: 0.3 });


      const mesh = new THREE.Mesh(shape.geo, material);
      mesh.position.set(...shape.pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = {
        originalY: shape.pos[1],
        floatPhase: index * Math.PI / 3,
        rotationAxis: new THREE.Vector3(
        Math.random() - 0.5,
        Math.random() - 0.5,
        Math.random() - 0.5).
        normalize() };


      interactiveObjects.push(mesh);
      scene.add(mesh);
    });

    // Add some furniture-like objects
    createFurniture();
  };

  // Event handlers
  const onMouseDown = event => {
    controls.isMouseDown = true;
    controls.previousMouse = { x: event.clientX, y: event.clientY };
  };

  const onMouseMove = event => {
    // Update mouse position for lighting
    mouse.x = event.clientX / window.innerWidth * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    // Dynamic key light following mouse
    keyLight.position.x = 8 + mouse.x * 4;
    keyLight.position.y = 10 + mouse.y * 3;

    if (controls.isMouseDown) {
      const deltaX = event.clientX - controls.previousMouse.x;
      const deltaY = event.clientY - controls.previousMouse.y;

      controls.spherical.theta -= deltaX * 0.01;
      controls.spherical.phi += deltaY * 0.01;
      controls.spherical.phi = Math.max(
      0.1,
      Math.min(Math.PI - 0.1, controls.spherical.phi));


      controls.previousMouse = { x: event.clientX, y: event.clientY };
    }
  };

  const onMouseUp = () => {
    controls.isMouseDown = false;
  };

  const onWheel = event => {
    event.preventDefault();
    const zoom = event.deltaY * 0.001;
    controls.spherical.radius += zoom;
    controls.spherical.radius = Math.max(
    5,
    Math.min(25, controls.spherical.radius));

  };

  const onClick = event => {
    const raycaster = new THREE.Raycaster();
    const mouseVector = new THREE.Vector2(
    event.clientX / window.innerWidth * 2 - 1,
    -(event.clientY / window.innerHeight) * 2 + 1);


    raycaster.setFromCamera(mouseVector, camera);
    const intersects = raycaster.intersectObjects([reflectiveSphere]);

    if (intersects.length > 0) {
      triggerSphereAnimation();
    }
  };

  const onWindowResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  // Animation and interaction functions
  const triggerSphereAnimation = () => {
    if (reflectiveSphere.userData.bouncing) return;

    reflectiveSphere.userData.bouncing = true;
    reflectiveSphere.userData.bouncePhase = 0;
    reflectiveSphere.userData.rotationSpeed = 0.02;

    setTimeout(() => {
      reflectiveSphere.userData.bouncing = false;
      reflectiveSphere.userData.rotationSpeed = 0.005;
    }, 3000);
  };

  // Utility functions
  const updateRoomColor = () => {
    roomGroup.children.forEach(child => {
      if (child.material && child !== roomGroup.children[4]) {
        // Don't change ceiling
        child.material.color.setHex(config.roomColor);
      }
    });
  };

  const updateTimeDisplay = () => {
    const now = new Date();
    document.getElementById("currentTime").textContent = now.toLocaleTimeString();
  };

  const updateFPS = () => {
    fpsCounter.frames++;
    const now = performance.now();
    if (now >= fpsCounter.lastTime + 1000) {
      document.getElementById("fps").textContent = `FPS: ${fpsCounter.frames}`;
      fpsCounter.frames = 0;
      fpsCounter.lastTime = now;
    }
  };

  // Controls initialization
  const initControls = () => {
    renderer.domElement.addEventListener("mousedown", onMouseDown);
    renderer.domElement.addEventListener("mousemove", onMouseMove);
    renderer.domElement.addEventListener("mouseup", onMouseUp);
    renderer.domElement.addEventListener("wheel", onWheel);
    renderer.domElement.addEventListener("click", onClick);
    window.addEventListener("resize", onWindowResize);
  };

  // UI initialization
  const initUI = () => {
    // Lighting controls
    document.
    getElementById("keyLightIntensity").
    addEventListener("input", e => {
      config.keyLightIntensity = parseFloat(e.target.value);
      keyLight.intensity = config.keyLightIntensity;
    });

    document.getElementById("ambientIntensity").addEventListener("input", e => {
      config.ambientIntensity = parseFloat(e.target.value);
      ambientLight.intensity = config.ambientIntensity;
    });

    document.getElementById("roomColor").addEventListener("input", e => {
      config.roomColor = new THREE.Color(e.target.value).getHex();
      updateRoomColor();
    });

    document.getElementById("accentColor").addEventListener("input", e => {
      config.accentColor = new THREE.Color(e.target.value).getHex();
      accentLight1.color.setHex(config.accentColor);
    });

    document.getElementById("animSpeed").addEventListener("input", e => {
      config.animSpeed = parseFloat(e.target.value);
    });

    // Time display
    updateTimeDisplay();
    setInterval(updateTimeDisplay, 1000);
  };

  // Main animation loop
  const animate = () => {
    requestAnimationFrame(animate);

    // Update time
    const now = Date.now();
    time.delta = now - time.current;
    time.current = now;
    time.elapsed = now - time.start;

    // Update camera position
    const position = new THREE.Vector3();
    position.setFromSpherical(controls.spherical);
    camera.position.copy(position);
    camera.lookAt(0, 0, 0);

    // Update reflective sphere
    if (reflectiveSphere) {
      // Hide sphere to capture environment
      reflectiveSphere.visible = false;
      cubeCamera.position.copy(reflectiveSphere.position);
      cubeCamera.update(renderer, scene);
      reflectiveSphere.visible = true;

      // Animation
      if (reflectiveSphere.userData.bouncing) {
        reflectiveSphere.userData.bouncePhase += 0.1 * config.animSpeed;
        const bounce =
        Math.abs(Math.sin(reflectiveSphere.userData.bouncePhase)) * 2;
        reflectiveSphere.position.y = reflectiveSphere.userData.originalY + bounce;
      } else {
        reflectiveSphere.position.y =
        reflectiveSphere.userData.originalY +
        Math.sin(time.elapsed * 0.001 * config.animSpeed) * 0.2;
      }

      // Rotation
      reflectiveSphere.rotation.y +=
      reflectiveSphere.userData.rotationSpeed * config.animSpeed;
      reflectiveSphere.rotation.x +=
      reflectiveSphere.userData.rotationSpeed * 0.7 * config.animSpeed;
    }

    // Update interactive objects
    interactiveObjects.forEach(obj => {
      obj.position.y =
      obj.userData.originalY +
      Math.sin(
      time.elapsed * 0.002 * config.animSpeed + obj.userData.floatPhase) *

      0.5;

      obj.rotateOnAxis(obj.userData.rotationAxis, 0.01 * config.animSpeed);
    });

    // Dynamic lighting
    const lightTime = time.elapsed * 0.001;
    accentLight1.intensity = 0.8 + Math.sin(lightTime * 0.7) * 0.2;
    accentLight2.intensity = 0.6 + Math.sin(lightTime * 0.9 + 1) * 0.15;
    rimLight.intensity = 1.5 + Math.sin(lightTime * 0.4) * 0.3;

    updateFPS();
    renderer.render(scene, camera);
  };

  // Initialize everything
  const init = () => {
    initScene();
    initCamera();
    initRenderer();
    initLighting();
    initRoom();
    initReflectiveSphere();
    initInteractiveObjects();
    initControls();
    initUI();

    document.getElementById("loading").style.display = "none";
    animate();
  };

  // Return public interface
  return {
    init,
    triggerSphereAnimation,
    updateRoomColor,
    updateTimeDisplay,
    getConfig: () => ({ ...config }) };

}

// Initialize the experience
window.addEventListener("load", () => {
  const shineExperience = createShineExperience();
  shineExperience.init();
});