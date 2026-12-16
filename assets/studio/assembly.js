window.mountAssembly = function mountAssembly(figure, slider) {
  const host = figure.querySelector("#model");
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-4, 4, 3.55, -3.55, 0.1, 100);
  camera.position.set(7.5, 6.8, 9);
  camera.lookAt(0, 0.35, 0);
  const body = new THREE.Group();
  scene.add(body);
  const light = new THREE.DirectionalLight(0xfff3db, 0.95);
  light.position.set(-4, 10, 5);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, {
    left: -6,
    right: 6,
    top: 6,
    bottom: -6,
  });
  light.shadow.normalBias = 0.025;
  light.shadow.bias = -0.0004;
  scene.add(light, new THREE.HemisphereLight(0xffffee, 0x77705f, 0.8));
  const fill = new THREE.DirectionalLight(0xe2edff, 0.4);
  fill.position.set(4, 1, -4);
  scene.add(fill);
  function material(color, metalness = 0.13, roughness = 0.58) {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).convertSRGBToLinear(),
      metalness,
      roughness,
    });
  }
  const bone = material(0xe1dec9),
    edge = material(0xa3ae96),
    graphite = material(0x28342e),
    green = material(0x436d52),
    copper = material(0xc37846, 0.38),
    gold = material(0xe2b66f, 0.36),
    dark = material(0x151f1c),
    silver = material(0xb4beb5, 0.38),
    orange = material(0xed6c37);
  function mesh(parent, geometry, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geometry, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function box(group, w, h, d, mat, x, y, z) {
    return mesh(group, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  }
  function cylinder(group, r, h, mat, x, y, z) {
    return mesh(group, new THREE.CylinderGeometry(r, r, h, 24), mat, x, y, z);
  }
  function plate(group, w, d, h, r, mat, y) {
    const shape = new THREE.Shape(),
      x = -w / 2,
      z = -d / 2;
    shape.moveTo(x + r, z);
    shape.lineTo(x + w - r, z);
    shape.quadraticCurveTo(x + w, z, x + w, z + r);
    shape.lineTo(x + w, z + d - r);
    shape.quadraticCurveTo(x + w, z + d, x + w - r, z + d);
    shape.lineTo(x + r, z + d);
    shape.quadraticCurveTo(x, z + d, x, z + d - r);
    shape.lineTo(x, z + r);
    shape.quadraticCurveTo(x, z, x + r, z);
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: h,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.036,
      bevelThickness: 0.035,
    });
    geom.rotateX(-Math.PI / 2);
    return mesh(group, geom, mat, 0, y, 0);
  }
  function lettering(group, txt, width, depth, x, y, z, color = "#314139") {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    ctx.font = "bold 100px Arial";
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.fillText(txt, 8, 80);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    const m = mesh(
      group,
      new THREE.PlaneGeometry(width, depth),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      }),
      x,
      y,
      z,
    );
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
  }
  function screw(group, x, y, z) {
    cylinder(group, 0.087, 0.044, silver, x, y, z);
    box(group, 0.095, 0.006, 0.017, dark, x, y + 0.025, z).rotation.y = 0.5;
  }
  const base = new THREE.Group(),
    board = new THREE.Group(),
    lid = new THREE.Group();
  body.add(base, board, lid);
  plate(base, 4.25, 3.3, 0.24, 0.22, graphite, 0);
  plate(base, 4.05, 3.1, 0.09, 0.17, copper, 0.27);
  for (let i = 0; i < 24; i++)
    box(
      base,
      0.073,
      0.29,
      2.46,
      i % 5 === 0 ? gold : copper,
      -1.66 + i * 0.145,
      0.49,
      0,
    );
  for (const x of [-1.83, 1.83])
    for (const z of [-1.31, 1.31]) cylinder(base, 0.12, 0.42, gold, x, 0.53, z);
  plate(board, 4.04, 3.1, 0.075, 0.12, green, 0);
  for (let i = 0; i < 23; i++) {
    const x = -1.56 + i * 0.142;
    box(board, 0.035, 0.01, 0.52, gold, x, 0.121, 1.22);
    box(
      board,
      0.014,
      0.013,
      0.47 + (i % 4) * 0.12,
      copper,
      x,
      0.123,
      0.64 - (i % 4) * 0.06,
    );
  }
  for (const x of [-1, 0.7]) {
    box(board, 0.85, 0.14, 0.77, graphite, x, 0.17, -0.18);
    for (let i = 0; i < 9; i++)
      for (const side of [-1, 1])
        box(
          board,
          0.041,
          0.04,
          0.12,
          silver,
          x - 0.33 + i * 0.082,
          0.12,
          -0.18 + side * 0.42,
        );
  }
  for (let i = 0; i < 8; i++) {
    box(board, 0.14, 0.08, 0.21, bone, -1.44 + i * 0.39, 0.15, -1.03);
    if (i % 2 === 0)
      cylinder(board, 0.09, 0.235, silver, -1.36 + i * 0.39, 0.21, 0.69);
  }
  for (const x of [-1.79, 1.79])
    for (const z of [-1.27, 1.27])
      cylinder(board, 0.11, 0.17, gold, x, 0.16, z);
  // A removable instrument enclosure, with a gasket, vents, stamped label, and visible fasteners.
  plate(lid, 4.35, 3.39, 0.09, 0.24, graphite, -0.12);
  plate(lid, 4.42, 3.46, 0.31, 0.25, bone, 0);
  plate(lid, 4.13, 3.17, 0.035, 0.2, edge, 0.326);
  for (let i = 0; i < 17; i++) {
    const x = -1.56 + i * 0.193;
    box(lid, 0.09, 0.016, 1.32, graphite, x, 0.412, -0.36);
    box(lid, 0.016, 0.012, 1.3, silver, x + 0.049, 0.422, -0.36);
  }
  lettering(lid, "EVOLNEX", 2.7, 0.5, -0.4, 0.41, 0.92);
  box(lid, 0.7, 0.035, 0.31, orange, 1.31, 0.42, 0.9);
  lettering(lid, "EV / 01", 0.48, 0.13, 1.33, 0.444, 0.9, "#322b23");
  for (const x of [-1.94, 1.94])
    for (const z of [-1.39, 1.39]) screw(lid, x, 0.415, z);
  for (let i = 0; i < 4; i++)
    box(lid, 0.22, 0.083, 0.025, graphite, -1.46 + i * 0.31, 0.145, 1.75);
  box(lid, 0.38, 0.064, 0.026, orange, 1.46, 0.14, 1.751);
  const ground = mesh(
    scene,
    new THREE.PlaneGeometry(100, 100),
    new THREE.ShadowMaterial({ opacity: 0.14 }),
    0,
    -1.78,
    0,
  );
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let manual = false,
    angle = -0.17,
    lastX = null,
    visible = true,
    frame = 0;
  function render() {
    frame = 0;
    if (!visible) return;
    const progress = Number(slider.value) / 100;
    base.position.y = -1.37;
    board.position.y = -0.66 + progress * 0.72;
    lid.position.y = -0.32 + progress * 1.94;
    body.rotation.y = angle;
    renderer.render(scene, camera);
  }
  function schedule() {
    if (!frame && visible) frame = requestAnimationFrame(render);
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const half = Math.max(2.85, (3.33 * h) / w);
    Object.assign(camera, {
      top: half,
      bottom: -half,
      left: (-half * w) / h,
      right: (half * w) / h,
    });
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    schedule();
  }
  slider.addEventListener("input", () => {
    manual = true;
    figure.querySelector("#scene-label").textContent =
      Number(slider.value) < 20 ? "Assembled view" : "Exploded view";
    schedule();
  });
  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", (e) => {
    lastX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (lastX === null) return;
    angle += (e.clientX - lastX) * 0.009;
    lastX = e.clientX;
    schedule();
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(event, () => (lastX = null));
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Rotate assembly with left and right arrow keys",
  );
  canvas.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    angle += e.key === "ArrowLeft" ? -0.13 : 0.13;
    schedule();
  });
  addEventListener(
    "scroll",
    () => {
      if (manual || reduced.matches || !visible) return;
      const distance = Math.max(0, -figure.getBoundingClientRect().top);
      slider.value = Math.max(0, 85 - (distance / figure.clientHeight) * 85);
      figure.querySelector("#scene-label").textContent =
        Number(slider.value) < 20 ? "Assembled view" : "Exploded view";
      schedule();
    },
    { passive: true },
  );
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    schedule();
  }).observe(figure);
  new ResizeObserver(resize).observe(host);
  resize();
  render();
  host.querySelector("img").hidden = true;
};
