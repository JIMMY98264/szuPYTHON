/* ==========================================================
   Hero 3D 背景
   ------------------------------------------------------------
   - three.js（本地 UMD，file:// 可用）
   - 几何体漂浮 + 鼠标斥力 + 滚动联动（旋转 / 平移）
   - 定位：hero 区域的低对比度装饰层，左侧遮罩渐隐，不抢正文
   - 降级：无 THREE / 无 WebGL / 减少动效 / 窄屏 → 静默退出
   ========================================================== */
(function () {
  "use strict";

  var canvas = document.getElementById("heroCanvas");
  if (!canvas || !window.THREE) return;

  /* WebGL 可用性探测 */
  try {
    var probe = document.createElement("canvas");
    var gl = probe.getContext("webgl") || probe.getContext("experimental-webgl");
    if (!window.WebGLRenderingContext || !gl) return;
  } catch (e) {
    return;
  }

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 窄屏不跑 3D：省电、省算力，也不干扰窄屏阅读 */
  if (window.innerWidth < 720) {
    canvas.style.display = "none";
    return;
  }

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: "low-power"
    });
  } catch (e) {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 19);

  /* 灯光：环境 + 主方向 + 两个品牌色补光 */
  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  var key = new THREE.DirectionalLight(0xffffff, 0.85);
  key.position.set(5, 9, 8);
  scene.add(key);
  var fillA = new THREE.PointLight(0x2f6fdb, 0.8, 54);
  fillA.position.set(-11, 6, 8);
  scene.add(fillA);
  var fillB = new THREE.PointLight(0x0f9d8a, 0.7, 54);
  fillB.position.set(11, -6, 6);
  scene.add(fillB);

  var root = new THREE.Group();
  scene.add(root);

  /* ---------------- 几何体 ---------------- */
  var PALETTE = [0x2f6fdb, 0x0f9d8a, 0x7a4fd6, 0x2f86ff, 0xf2f6ff];

  function mat(color) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.45 + Math.random() * 0.22,
      metalness: 0.1,
      transparent: true,
      opacity: 0.8
    });
  }

  var MAKERS = [
    function (c) { return new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), mat(c)); },
    function (c) { return new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), mat(c)); },
    function (c) { return new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 1.45), mat(c)); },
    function (c) { return new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.28, 14, 30), mat(c)); },
    function (c) { return new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), mat(c)); },
    function (c) { return new THREE.Mesh(new THREE.SphereGeometry(0.86, 26, 18), mat(c)); }
  ];

  var BODIES = [];
  var BOUNDS = { x: 10, y: 4.5, z: 1.8 };

  function rand(a, b) { return a + Math.random() * (b - a); }

  function build() {
    for (var i = 0; i < 9; i++) {
      var mk = MAKERS[i % MAKERS.length];
      var obj = mk(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
      obj.position.set(
        rand(-BOUNDS.x + 1.5, BOUNDS.x - 1.5),
        rand(-BOUNDS.y + 1, BOUNDS.y - 1),
        rand(-BOUNDS.z, BOUNDS.z)
      );
      obj.rotation.set(rand(0, 6.28), rand(0, 6.28), rand(0, 6.28));
      root.add(obj);
      BODIES.push({
        obj: obj,
        r: 1.15,
        vel: new THREE.Vector3(rand(-1.5, 1.5), rand(-1.0, 1.0), rand(-0.35, 0.35)),
        spin: new THREE.Vector3(rand(-0.3, 0.3), rand(-0.3, 0.3), rand(-0.22, 0.22))
      });
    }
  }

  /* ---------------- 鼠标：滑动即推开，无需点击 ---------------- */
  var raycaster = new THREE.Raycaster();
  var ndc = new THREE.Vector2();
  var zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  var mouse3 = new THREE.Vector3(999, 999, 999);
  var mouseActive = false;
  var MOUSE_RADIUS = 6.2;

  function updateMouse(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    if (
      clientX < rect.left || clientX > rect.right ||
      clientY < rect.top || clientY > rect.bottom
    ) {
      mouseActive = false;
      return;
    }

    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    var hit = raycaster.ray.intersectPlane(zPlane, mouse3);
    mouseActive = !!hit;
  }

  window.addEventListener("mousemove", function (e) {
    updateMouse(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener("scroll", function () {
    updateScroll();
  }, { passive: true });

  /* ---------------- 物理步进 ---------------- */
  var tmpV = new THREE.Vector3();

  function step(dt) {
    var i, b;

    /* 1. 鼠标斥力 */
    if (mouseActive) {
      for (i = 0; i < BODIES.length; i++) {
        b = BODIES[i];
        tmpV.copy(b.obj.position).sub(mouse3);
        var d = tmpV.length();
        if (d < MOUSE_RADIUS && d > 0.001) {
          var f = 1 - d / MOUSE_RADIUS;
          tmpV.normalize();
          b.vel.addScaledVector(tmpV, f * 17 * dt);
        }
      }
    }

    /* 2. 积分 + 自旋 + 阻尼 + 边界弹回 */
    var damp = Math.max(0, 1 - 1.9 * dt);
    for (i = 0; i < BODIES.length; i++) {
      b = BODIES[i];
      b.vel.multiplyScalar(damp);
      b.obj.position.addScaledVector(b.vel, dt);

      b.obj.rotation.x += b.spin.x * dt;
      b.obj.rotation.y += b.spin.y * dt;
      b.obj.rotation.z += b.spin.z * dt;

      var p = b.obj.position, v = b.vel;
      var bx = BOUNDS.x - b.r, by = BOUNDS.y - b.r, bz = BOUNDS.z;

      if (p.x > bx) { p.x = bx; v.x = -Math.abs(v.x) * 0.86; }
      else if (p.x < -bx) { p.x = -bx; v.x = Math.abs(v.x) * 0.86; }

      if (p.y > by) { p.y = by; v.y = -Math.abs(v.y) * 0.86; }
      else if (p.y < -by) { p.y = -by; v.y = Math.abs(v.y) * 0.86; }

      if (p.z > bz) { p.z = bz; v.z = -Math.abs(v.z) * 0.86; }
      else if (p.z < -bz) { p.z = -bz; v.z = Math.abs(v.z) * 0.86; }
    }
  }

  /* ---------------- 滚动联动（scroll-linked） ---------------- */
  var scrollP = 0;

  function updateScroll() {
    var h = window.innerHeight || 800;
    scrollP = Math.min(1, Math.max(0, window.scrollY / (h * 0.8)));
  }

  /* ---------------- 尺寸自适应 ---------------- */
  function resize() {
    var w = canvas.clientWidth || 1;
    var h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    var vh = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    var vw = vh * camera.aspect;
    /* 留足余量：靠前的物体会因透视放大，贴边会被裁切 */
    BOUNDS.x = vw / 2 - 2.2;
    BOUNDS.y = vh / 2 - 1.7;
  }

  /* ---------------- 主循环 ---------------- */
  var clock = new THREE.Clock();
  var running = false;
  var lastRender = 0;

  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);

    /* 限到约 30fps：装饰层不需要 60fps，省电也少抢主线程 */
    var now = performance.now();
    if (now - lastRender < 33) return;
    lastRender = now;

    var dt = Math.min(clock.getDelta(), 0.05);

    step(dt);

    /* 滚动时整体轻微俯仰 + 横向转开，配合页面下滚 */
    root.rotation.x = scrollP * 0.2;
    root.rotation.y = scrollP * -0.4;
    root.position.y = scrollP * 1.4;

    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    clock.getDelta();
    lastRender = performance.now();
    requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
  }

  /* ---------------- 启动 ---------------- */
  resize();
  build();
  updateScroll();

  if (reduceMotion) {
    /* 尊重"减少动效"：只渲染静态一帧 */
    renderer.render(scene, camera);
    return;
  }

  var heroEl = canvas.parentNode;
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) start();
          else stop();
        });
      },
      { threshold: 0 }
    );
    io.observe(heroEl);
  } else {
    start();
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
  });

  window.addEventListener("resize", function () {
    resize();
    if (!running) renderer.render(scene, camera);
  });
})();
