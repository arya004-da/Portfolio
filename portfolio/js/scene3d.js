(async () => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touchMode = window.matchMedia("(pointer: coarse)").matches;
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const lowPower = reducedMotion || touchMode || navigator.hardwareConcurrency <= 4 || (navigator.deviceMemory && navigator.deviceMemory <= 4) || Boolean(connection && connection.saveData);

  const heroCanvas = document.getElementById("hero-model");
  const heroWrap = document.getElementById("hero-scene-wrap");
  const fallbackMain = document.getElementById("model-fallback");
  const contactCanvas = document.getElementById("contact-model");
  const contactWrap = document.getElementById("contact-scene-wrap");
  const fallbackContact = document.getElementById("contact-model-fallback");

  function showFallback() {
    document.body.classList.add("is-static");
    if (fallbackMain) fallbackMain.removeAttribute("aria-hidden");
    if (fallbackContact) fallbackContact.removeAttribute("aria-hidden");
  }

  if (lowPower || !heroCanvas || !contactCanvas || !("WebGLRenderingContext" in window)) {
    showFallback();
    return;
  }

  let THREE;
  try {
    THREE = await import("https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js");
  } catch (error) {
    console.warn("Three.js could not be loaded; using the lightweight illustration.", error);
    showFallback();
    return;
  }

  const palette = {
    blue: 0x4f8cff,
    mint: 0x3ddbb0,
    coral: 0xff8a7a,
    lavender: 0xa78bfa,
    yellow: 0xffd166,
    white: 0xffffff,
    slate: 0x25354b
  };
  const mat = (color, roughness = .42, extra = {}) => new THREE.MeshPhysicalMaterial({
    color, roughness, metalness: .02, clearcoat: .3, clearcoatRoughness: .4, ...extra
  });

  function createRenderer(canvas, wrapper, antialias) {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(Math.max(1, wrapper.clientWidth), Math.max(1, wrapper.clientHeight), false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    wrapper.classList.add("webgl-ready");
    return renderer;
  }

  function roundedShape(width, height, radius) {
    const x = -width / 2;
    const y = -height / 2;
    const shape = new THREE.Shape();
    shape.moveTo(x + radius, y);
    shape.lineTo(x + width - radius, y);
    shape.quadraticCurveTo(x + width, y, x + width, y + radius);
    shape.lineTo(x + width, y + height - radius);
    shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    shape.lineTo(x + radius, y + height);
    shape.quadraticCurveTo(x, y + height, x, y + height - radius);
    shape.lineTo(x, y + radius);
    shape.quadraticCurveTo(x, y, x + radius, y);
    return shape;
  }

  function extrudedRounded(width, height, radius, depth, bevel = .04) {
    const geometry = new THREE.ExtrudeGeometry(roundedShape(width, height, radius), {
      depth, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: bevel, bevelThickness: bevel, curveSegments: 6
    });
    geometry.translate(0, 0, -depth / 2);
    return geometry;
  }

  function makeMesh(geometry, material, parent, position = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function braceShape(direction = 1) {
    const shape = new THREE.Shape();
    const points = [
      [-.1, .84], [.25, .84], [.25, .63], [.08, .5], [.25, .37],
      [.25, .16], [-.1, .16], [-.1, .34], [.04, .5], [-.1, .66]
    ];
    points.forEach(([x, y], index) => {
      const px = x * direction;
      if (index === 0) shape.moveTo(px, y);
      else shape.lineTo(px, y);
    });
    shape.closePath();
    return shape;
  }

  let mainRenderer;
  let contactRenderer;
  try {
    mainRenderer = createRenderer(heroCanvas, heroWrap, true);
    contactRenderer = createRenderer(contactCanvas, contactWrap, false);
  } catch (error) {
    console.warn("WebGL is unavailable; using the lightweight illustration.", error);
    showFallback();
    if (mainRenderer) mainRenderer.dispose();
    return;
  }

  /* Hero scene: a procedural pastel laptop and its tiny data universe. */
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, heroWrap.clientWidth / heroWrap.clientHeight, .1, 100);
  camera.position.set(0, .05, 10.7);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9e5ff, 2.15);
  scene.add(hemi);
  const warmKey = new THREE.DirectionalLight(0xffe6c6, 3.2);
  warmKey.position.set(-4, 7, 7);
  warmKey.castShadow = true;
  warmKey.shadow.mapSize.set(1024, 1024);
  warmKey.shadow.camera.left = -8;
  warmKey.shadow.camera.right = 8;
  warmKey.shadow.camera.top = 8;
  warmKey.shadow.camera.bottom = -8;
  scene.add(warmKey);
  const coolRim = new THREE.DirectionalLight(0xa6c8ff, 2.6);
  coolRim.position.set(5, 2, -5);
  scene.add(coolRim);
  const modelRoot = new THREE.Group();
  scene.add(modelRoot);

  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 512;
  screenCanvas.height = 320;
  const screenContext = screenCanvas.getContext("2d");
  const screenTexture = new THREE.CanvasTexture(screenCanvas);
  screenTexture.colorSpace = THREE.SRGBColorSpace;
  const dashboardScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(3.62, 2.16),
    new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false })
  );
  dashboardScreen.position.set(0, .26, .24);
  const laptop = new THREE.Group();
  modelRoot.add(laptop);
  const frame = makeMesh(extrudedRounded(4.05, 2.55, .22, .2, .055), mat(palette.blue), laptop, [0, .28, 0]);
  const lowerBezel = makeMesh(new THREE.BoxGeometry(3.72, .12, .07), mat(0xe4ecff), laptop, [0, -.87, .1]);
  laptop.add(dashboardScreen);
  const cameraDot = makeMesh(new THREE.SphereGeometry(.035, 12, 10), mat(palette.slate), laptop, [0, 1.48, .13]);
  const hinge = makeMesh(new THREE.CylinderGeometry(.075, .075, 3.7, 20), mat(0xa8bbdf), laptop, [0, -1.02, -.03]);
  hinge.rotation.z = Math.PI / 2;

  const laptopDeck = makeMesh(extrudedRounded(4.35, 2.75, .24, .16, .055), mat(0xfafcff), laptop, [0, -1.19, .23]);
  laptopDeck.rotation.x = -Math.PI / 2;
  const keyboardPlate = makeMesh(new THREE.BoxGeometry(2.62, .035, .66), mat(0xe9effb), laptop, [0, -1.085, .06]);
  keyboardPlate.rotation.x = -Math.PI / 2;
  const keyMaterial = mat(0xb8c9e6, .65);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 11; col += 1) {
      makeMesh(new THREE.BoxGeometry(.14, .025, .09), keyMaterial, laptop, [-1.17 + col * .23, -1.05, .28 - row * .17]).rotation.x = -Math.PI / 2;
    }
  }
  const trackpad = makeMesh(extrudedRounded(.83, .46, .08, .025, .01), mat(0xd5e1f4, .55), laptop, [0, -1.09, -.61]);
  trackpad.rotation.x = -Math.PI / 2;
  const laptopMeshes = [frame, dashboardScreen, lowerBezel, cameraDot, hinge, laptopDeck, keyboardPlate, trackpad];
  laptop.traverse((child) => { if (child.isMesh) laptopMeshes.push(child); });
  laptop.position.y = -.16;
  laptop.scale.setScalar(1.05);

  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), new THREE.ShadowMaterial({ opacity: .14 }));
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -2.63;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  function drawDashboard(time, helloUntil) {
    const ctx = screenContext;
    const w = screenCanvas.width;
    const h = screenCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#f8faff";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e8efff";
    ctx.beginPath();
    ctx.roundRect(24, 21, 464, 278, 18);
    ctx.fill();
    ctx.fillStyle = "#4f8cff";
    ctx.font = "600 16px Arial";
    ctx.fillText("tiny insights", 48, 54);
    ctx.fillStyle = "#92a2bc";
    ctx.font = "11px Arial";
    ctx.fillText("monthly revenue · sample", 48, 73);
    ctx.strokeStyle = "#dce5f6";
    ctx.lineWidth = 1;
    [107, 145, 183, 221, 259].forEach((y) => {
      ctx.beginPath(); ctx.moveTo(51, y); ctx.lineTo(332, y); ctx.stroke();
    });
    const values = [52, 94, 72, 131, 109, 163];
    values.forEach((value, index) => {
      const growth = Math.min(1, Math.max(0, time * 1.6 - index * .12));
      const height = value * growth;
      const colors = ["#4f8cff", "#3ddbb0", "#ff8a7a", "#a78bfa", "#ffd166", "#4f8cff"];
      ctx.fillStyle = colors[index];
      ctx.beginPath();
      ctx.roundRect(62 + index * 44, 259 - height, 25, height, 6);
      ctx.fill();
      ctx.fillStyle = "#7c8ca5";
      ctx.font = "10px Arial";
      ctx.fillText(["J", "F", "M", "A", "M", "J"][index], 70 + index * 44, 278);
    });
    ctx.beginPath();
    ctx.strokeStyle = "#ff8a7a";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    const linePoints = [[63, 209], [107, 187], [151, 199], [195, 158], [239, 167], [283, 125], [327, 137]];
    const lineProgress = Math.min(linePoints.length - 1, Math.max(0, time * 2.2));
    const fullSegments = Math.floor(lineProgress);
    linePoints.slice(0, fullSegments + 1).forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    if (fullSegments < linePoints.length - 1) {
      const current = linePoints[fullSegments];
      const next = linePoints[fullSegments + 1];
      const partial = lineProgress - fullSegments;
      ctx.lineTo(current[0] + (next[0] - current[0]) * partial, current[1] + (next[1] - current[1]) * partial);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = "#a78bfa";
    ctx.arc(405, 151, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = "#3ddbb0";
    ctx.arc(405, 151, 38, time * .8, time * .8 + Math.PI * 1.2);
    ctx.strokeStyle = "#3ddbb0";
    ctx.lineWidth = 15;
    ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = "#f8faff";
    ctx.arc(405, 151, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5b6b85";
    ctx.font = "600 11px Arial";
    ctx.textAlign = "center";
    ctx.fillText("DATA", 405, 155);
    ctx.textAlign = "left";
    if (performance.now() < helloUntil) {
      ctx.fillStyle = "rgba(255,255,255,.92)";
      ctx.fillRect(24, 21, 464, 278);
      ctx.fillStyle = "#4f8cff";
      ctx.textAlign = "center";
      ctx.font = "bold 35px Arial";
      ctx.fillText("Hello World!", 256, 169);
      ctx.textAlign = "left";
    }
    screenTexture.needsUpdate = true;
  }

  /* Floating toy-like data objects are all generated from Three.js primitives. */
  const floaters = [];
  function addFloater(group, position, orbitRadius, phase, speed = .45) {
    group.position.set(...position);
    group.userData.floatConfig = { base: new THREE.Vector3(...position), orbitRadius, phase, speed };
    floaters.push(group);
    modelRoot.add(group);
    return group;
  }
  function makeBars() {
    const group = new THREE.Group();
    const bars = [1.05, 1.55, .82, 1.88];
    const colors = [palette.blue, palette.mint, palette.coral, palette.yellow];
    bars.forEach((height, index) => {
      makeMesh(new THREE.BoxGeometry(.24, height, .24), mat(colors[index]), group, [index * .34, height / 2, 0]);
    });
    return group;
  }
  const barTower = addFloater(makeBars(), [-2.95, .15, .12], .12, .3, .56);

  const floatingDonut = new THREE.Group();
  makeMesh(new THREE.TorusGeometry(.56, .19, 16, 48), mat(palette.coral, .29), floatingDonut);
  addFloater(floatingDonut, [2.85, 1.25, .15], .18, 2.1, .42);

  const database = new THREE.Group();
  const dbBody = makeMesh(new THREE.CylinderGeometry(.46, .46, .83, 32, 1, false), mat(palette.mint), database, [0, 0, 0]);
  const rimMaterial = mat(0x9af0d3, .34);
  [-.35, -.08, .2, .4].forEach((y) => {
    const rim = makeMesh(new THREE.TorusGeometry(.46, .035, 8, 32), rimMaterial, database, [0, y, 0]);
    rim.rotation.x = Math.PI / 2;
  });
  addFloater(database, [2.78, -.92, .4], .2, 4.1, .35);

  const magnifier = new THREE.Group();
  const lens = makeMesh(new THREE.TorusGeometry(.39, .075, 14, 36), mat(palette.lavender, .27), magnifier, [0, .15, 0]);
  const glass = makeMesh(new THREE.CircleGeometry(.33, 32), new THREE.MeshPhysicalMaterial({ color: 0xc3b2ff, roughness: .18, transparent: true, opacity: .48, clearcoat: 1 }), magnifier, [0, .15, -.025]);
  const handle = makeMesh(new THREE.CylinderGeometry(.07, .09, .58, 16), mat(palette.yellow), magnifier, [.36, -.31, 0]);
  handle.rotation.z = -.72;
  addFloater(magnifier, [-2.82, -1.04, .38], .24, 1.4, .5);

  const brackets = new THREE.Group();
  const braceGeometry = new THREE.ExtrudeGeometry(braceShape(1), { depth: .14, bevelEnabled: true, bevelSegments: 2, bevelSize: .025, bevelThickness: .025 });
  const leftBrace = makeMesh(braceGeometry, mat(palette.blue), brackets, [-.23, 0, 0]);
  const rightGeometry = new THREE.ExtrudeGeometry(braceShape(-1), { depth: .14, bevelEnabled: true, bevelSegments: 2, bevelSize: .025, bevelThickness: .025 });
  makeMesh(rightGeometry, mat(palette.lavender), brackets, [.23, 0, 0]);
  addFloater(brackets, [-2.4, 1.35, -.15], .16, 3.3, .4);

  const accents = [
    { geometry: new THREE.IcosahedronGeometry(.2, 0), color: palette.yellow, position: [2.5, .15, .65], phase: .8 },
    { geometry: new THREE.SphereGeometry(.14, 16, 12), color: palette.coral, position: [-2.15, -.15, .95], phase: 2.7 },
    { geometry: new THREE.BoxGeometry(.28, .28, .28), color: palette.mint, position: [1.9, 1.9, -.1], phase: 5.2 },
    { geometry: new THREE.TorusGeometry(.23, .065, 12, 28), color: palette.yellow, position: [-1.7, 1.85, .3], phase: 4.4 }
  ];
  accents.forEach((item, index) => {
    const group = new THREE.Group();
    makeMesh(item.geometry, mat(item.color), group);
    addFloater(group, item.position, .12 + index * .025, item.phase, .35 + index * .05);
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-2, -2);
  const pointerNdc = new THREE.Vector2(-2, -2);
  let hoveredFloater = null;
  let helloUntil = 0;
  let sceneVisible = true;
  let scrollBlend = 0;
  let elapsed = 0;
  let lastDashboardDraw = 0;
  let mainFrame = 0;
  const tilt = { x: 0, y: 0, targetX: 0, targetY: 0 };
  const clock = new THREE.Clock();

  function updatePointer(event) {
    const rect = heroCanvas.getBoundingClientRect();
    pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    tilt.targetY = pointerNdc.x * .25;
    tilt.targetX = pointerNdc.y * -.13;
  }
  heroCanvas.addEventListener("pointermove", updatePointer, { passive: true });
  heroCanvas.addEventListener("pointerleave", () => {
    pointerNdc.set(-2, -2);
    tilt.targetX = 0;
    tilt.targetY = 0;
    hoveredFloater = null;
  });

  function burstConfetti(origin = [0, .3, 0]) {
    const colors = [palette.blue, palette.mint, palette.coral, palette.lavender, palette.yellow];
    for (let index = 0; index < 48; index += 1) {
      const geometry = index % 2 ? new THREE.BoxGeometry(.07, .07, .07) : new THREE.SphereGeometry(.055, 8, 7);
      const particle = makeMesh(geometry, new THREE.MeshStandardMaterial({ color: colors[index % colors.length], roughness: .35 }), scene, origin);
      particle.userData.velocity = new THREE.Vector3((Math.random() - .5) * 4, Math.random() * 3.4 + .7, (Math.random() - .5) * 2.3);
      particle.userData.life = 1.35 + Math.random() * .65;
      particle.userData.age = 0;
      confetti.push(particle);
    }
    if (window.gsap) {
      window.gsap.fromTo(laptop.scale, { x: 1.05, y: 1.05, z: 1.05 }, {
        x: 1.18, y: .9, z: 1.18, duration: .18, yoyo: true, repeat: 1, ease: "power2.out",
        onComplete: () => laptop.scale.setScalar(1.05)
      });
    }
    helloUntil = performance.now() + 1250;
  }
  const confetti = [];
  heroCanvas.addEventListener("click", (event) => {
    updatePointer(event);
    raycaster.setFromCamera(pointerNdc, camera);
    if (raycaster.intersectObjects(laptopMeshes, false).length) {
      burstConfetti([0, .3, .2]);
    }
  });
  document.addEventListener("portfolio:confetti", () => burstConfetti([0, -1.4, .5]));

  function resizeMain() {
    const width = Math.max(1, heroWrap.clientWidth);
    const height = Math.max(1, heroWrap.clientHeight);
    mainRenderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resizeMain);
  resizeObserver.observe(heroWrap);

  function mainTick() {
    if (!sceneVisible) return;
    mainFrame = window.requestAnimationFrame(mainTick);
    const delta = Math.min(clock.getDelta(), .04);
    elapsed += delta;
    tilt.x += (tilt.targetX - tilt.x) * .045;
    tilt.y += (tilt.targetY - tilt.y) * .045;
    modelRoot.rotation.x = tilt.x + scrollBlend * .17 + Math.sin(elapsed * .34) * .025;
    modelRoot.rotation.y = tilt.y + elapsed * .035 + scrollBlend * .8;
    modelRoot.position.y = Math.sin(elapsed * .65) * .07 - scrollBlend * .12;
    modelRoot.scale.setScalar(1.05 - scrollBlend * .12);

    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(floaters, true);
    hoveredFloater = hits.length ? hits[0].object : null;
    floaters.forEach((group) => {
      const config = group.userData.floatConfig;
      const isHovered = hoveredFloater && group.children.some((child) => child === hoveredFloater || child.getObjectById(hoveredFloater.id));
      const pulse = Math.sin(elapsed * config.speed + config.phase);
      const push = isHovered ? .16 : 0;
      group.position.x += (config.base.x + Math.cos(elapsed * config.speed + config.phase) * config.orbitRadius - group.position.x) * .04;
      group.position.y += (config.base.y + pulse * .12 + push - group.position.y) * .07;
      group.position.z += (config.base.z - group.position.z) * .05;
      group.rotation.y += delta * config.speed * .34;
      group.rotation.z = Math.sin(elapsed * config.speed + config.phase) * .08;
    });
    if (performance.now() - lastDashboardDraw > 42) {
      drawDashboard(elapsed, helloUntil);
      lastDashboardDraw = performance.now();
    }
    for (let index = confetti.length - 1; index >= 0; index -= 1) {
      const particle = confetti[index];
      particle.userData.age += delta;
      particle.userData.velocity.y -= delta * 4.2;
      particle.position.addScaledVector(particle.userData.velocity, delta);
      particle.rotation.x += delta * 4;
      particle.rotation.y += delta * 5;
      particle.scale.multiplyScalar(.992);
      if (particle.userData.age > particle.userData.life) {
        scene.remove(particle);
        particle.geometry.dispose();
        particle.material.dispose();
        confetti.splice(index, 1);
      }
    }
    mainRenderer.render(scene, camera);
  }

  function moveSceneToSkills(toSkills) {
    if (modelDocked === toSkills) return;
    const target = document.getElementById(toSkills ? "skills-scene-slot" : "home");
    if (!target) return;
    modelDocked = toSkills;
    const before = heroWrap.getBoundingClientRect();
    if (toSkills) {
      target.classList.add("has-model");
      target.appendChild(heroWrap);
    } else {
      const heroVisual = document.querySelector(".hero-visual");
      heroVisual.insertBefore(heroWrap, heroVisual.querySelector(".floating-note"));
      target.classList.remove("has-model");
    }
    resizeMain();
    if (window.gsap && !reducedMotion) {
      const after = heroWrap.getBoundingClientRect();
      window.gsap.fromTo(heroWrap, {
        x: before.left - after.left, y: before.top - after.top, scale: toSkills ? 1.08 : .92, autoAlpha: .65
      }, { x: 0, y: 0, scale: 1, autoAlpha: 1, duration: .7, ease: "power2.out", clearProps: "transform,opacity,visibility" });
    }
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  let modelDocked = false;
  const skillsSection = document.getElementById("skills");
  let dockCheckQueued = false;
  function checkSkillsDock() {
    dockCheckQueued = false;
    const shouldDock = skillsSection.getBoundingClientRect().top < window.innerHeight * .68;
    if (shouldDock !== modelDocked) moveSceneToSkills(shouldDock);
  }
  window.addEventListener("scroll", () => {
    if (!dockCheckQueued) {
      dockCheckQueued = true;
      window.requestAnimationFrame(checkSkillsDock);
    }
  }, { passive: true });

  if (window.gsap && window.ScrollTrigger && !reducedMotion) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.create({
      trigger: "#skills",
      start: "top 68%",
      end: "bottom 40%",
      onUpdate: (self) => { scrollBlend = self.progress; }
    });
  }

  let mainVisible = true;
  const mainVisibilityObserver = new IntersectionObserver((entries) => {
    mainVisible = entries[0].isIntersecting;
    if (mainVisible && !sceneVisible) {
      sceneVisible = true;
      clock.start();
      mainTick();
    } else if (!mainVisible) {
      sceneVisible = false;
      window.cancelAnimationFrame(mainFrame);
    }
  }, { threshold: 0 });
  mainVisibilityObserver.observe(heroWrap);
  window.addEventListener("resize", resizeMain, { passive: true });
  window.addEventListener("resize", checkSkillsDock, { passive: true });
  checkSkillsDock();
  drawDashboard(0, 0);
  mainTick();

  /* Contact scene: a small procedural envelope, independently paused off-screen. */
  const contactScene = new THREE.Scene();
  const contactCamera = new THREE.PerspectiveCamera(38, contactWrap.clientWidth / contactWrap.clientHeight, .1, 50);
  contactCamera.position.set(0, 0, 5);
  contactScene.add(new THREE.HemisphereLight(0xffffff, 0xe7edff, 2.4));
  const contactKey = new THREE.DirectionalLight(0xffe8ce, 2.8);
  contactKey.position.set(-3, 5, 5);
  contactScene.add(contactKey);
  const envelope = new THREE.Group();
  contactScene.add(envelope);
  makeMesh(extrudedRounded(1.8, 1.18, .16, .16, .035), mat(0xffffff), envelope);
  const envelopeFront = new THREE.Shape();
  envelopeFront.moveTo(-.85, .48); envelopeFront.lineTo(0, -.18); envelopeFront.lineTo(.85, .48); envelopeFront.lineTo(.85, -.46); envelopeFront.lineTo(-.85, -.46); envelopeFront.closePath();
  const frontMesh = makeMesh(new THREE.ShapeGeometry(envelopeFront), mat(0x9bbaff), envelope, [0, -.03, .11]);
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-.85, .48); flapShape.lineTo(0, -.18); flapShape.lineTo(.85, .48); flapShape.closePath();
  makeMesh(new THREE.ShapeGeometry(flapShape), mat(palette.coral), envelope, [0, 0, .13]);
  envelope.rotation.z = -.08;
  let contactVisible = false;
  let contactFrame = 0;
  let contactTime = 0;
  function resizeContact() {
    const width = Math.max(1, contactWrap.clientWidth);
    const height = Math.max(1, contactWrap.clientHeight);
    contactRenderer.setSize(width, height, false);
    contactCamera.aspect = width / height;
    contactCamera.updateProjectionMatrix();
  }
  const contactResizeObserver = new ResizeObserver(resizeContact);
  contactResizeObserver.observe(contactWrap);
  function contactTick() {
    if (!contactVisible) return;
    contactFrame = window.requestAnimationFrame(contactTick);
    contactTime += .016;
    envelope.rotation.y = Math.sin(contactTime * .55) * .23;
    envelope.position.y = Math.sin(contactTime * 1.4) * .08;
    contactRenderer.render(contactScene, contactCamera);
  }
  const contactObserver = new IntersectionObserver((entries) => {
    contactVisible = entries[0].isIntersecting;
    if (contactVisible) contactTick();
    else window.cancelAnimationFrame(contactFrame);
  }, { threshold: 0 });
  contactObserver.observe(contactWrap);
  window.addEventListener("resize", resizeContact, { passive: true });
  resizeContact();

  /*
   * EDIT: To load a custom model, dynamically import the matching Three.js GLTFLoader:
   * const { GLTFLoader } = await import("https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/loaders/GLTFLoader.js");
   * new GLTFLoader().load("../assets/my-laptop.glb", (gltf) => modelRoot.add(gltf.scene));
   */
})();
