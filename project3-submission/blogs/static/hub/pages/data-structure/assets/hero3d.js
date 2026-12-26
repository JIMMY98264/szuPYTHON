/* ==========================================================
   Hero 3D 动态框
   - three.js r147（本地 UMD，file:// 可用）
   - 自写球体近似物理：鼠标斥力推开 + 等/不等质量弹性碰撞 + 边界弹回
   - 降级：无 THREE / 无 WebGL / 减少动效 → 静态摆放或 CSS 提示
   ========================================================== */
(function () {
  "use strict";

  var canvas = document.getElementById("heroCanvas");
  var fallback = document.getElementById("heroFallback");
  if (!canvas) return;

  function degrade(msg) {
    if (fallback) {
      fallback.hidden = false;
      if (msg) fallback.querySelector("span").textContent = "🌐 " + msg;
    }
    canvas.style.display = "none";
  }

  if (!window.THREE) { degrade("three.js 未加载，3D 动效已降级"); return; }

  // WebGL 可用性
  try {
    var probe = document.createElement("canvas");
    if (!(window.WebGLRenderingContext && (probe.getContext("webgl") || probe.getContext("experimental-webgl")))) {
      degrade("当前环境不支持 WebGL，3D 动效已降级为静态展示");
      return;
    }
  } catch (e) {
    degrade("WebGL 初始化失败，3D 动效已降级");
    return;
  }

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- 渲染器 / 场景 / 相机 ---------------- */
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  } catch (e) {
    degrade("WebGL 上下文创建失败");
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;        // sRGB 输出，色彩校正（不用 tone mapping，颜色直接鲜艳）

  var scene = new THREE.Scene();

  var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 12.5);
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
  var blueKey = new THREE.DirectionalLight(0x174cff, 1.15);
  blueKey.position.set(5, 4, 8);
  scene.add(blueKey);
  var whiteRim = new THREE.DirectionalLight(0xffffff, 0.9);
  whiteRim.position.set(-6, 1, -8);
  scene.add(whiteRim);

  // 经典三灯布光 + 柔和环境光：明亮、干净、轮廓清晰，远离灰暗与金属脏面
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));            // 柔和环境，暗面不死黑
  var key = new THREE.DirectionalLight(0xffffff, 1.4);          // 主光：清晰高光与明暗面
  key.position.set(5, 9, 10);
  scene.add(key);
  var fill = new THREE.DirectionalLight(0xa6b8ff, 0.5);         // 冷调补光：柔化暗面、带蓝意
  fill.position.set(7, -2, 6);
  scene.add(fill);
  var rim = new THREE.DirectionalLight(0xc7d2fe, 0.7);          // 轮廓光：身后打入，勾出亮边与背景分离
  rim.position.set(-3, 5, -8);
  scene.add(rim);
  var fillA = new THREE.PointLight(0x6366f1, 0.35, 46);         // 品牌色点缀
  fillA.position.set(-11, 7, 9);
  scene.add(fillA);
  var fillB = new THREE.PointLight(0x8b5cf6, 0.3, 46);
  fillB.position.set(11, -7, 7);
  scene.add(fillB);

  /* ---------------- 几何体工厂 ---------------- */
  // 精简配色：白 + 宝蓝 + 紫，三色走天下
  var PALETTE = [
    0xf8fafc, // 白
    0x2563eb, // 宝蓝
    0x8b5cf6  // 紫
  ];

  PALETTE[0] = 0xa8c7ff;

  function mat(color, metal) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.3 + Math.random() * 0.25, // 柔和釉面：干净不脏，有质感
      metalness: metal || 0.0                // 非金属：漫反射 + 高光，最稳定不出脏块
    });
  }

  // 十字交叉体（参考图主体造型）：三根圆柱沿 XYZ 交叉
  function makeJack(color) {
    var g = new THREE.Group();
    var m = mat(color, 0.05);
    var arm = new THREE.CylinderGeometry(0.32, 0.32, 2.45, 24);
    var a1 = new THREE.Mesh(arm, m); a1.rotation.z = Math.PI / 2; // X 向
    var a2 = new THREE.Mesh(arm, m);                              // Y 向
    var a3 = new THREE.Mesh(arm, m); a3.rotation.x = Math.PI / 2; // Z 向
    g.add(a1, a2, a3);
    g.userData.radius = 1.38;
    return g;
  }

  var MAKERS = [
    { r: 1.28, make: makeJack },
    {
      r: 0.95, make: function (c) {
        return new THREE.Mesh(new THREE.SphereGeometry(0.95, 30, 20), mat(c, 0.0));
      }
    },
    {
      r: 1.02, make: function (c) {
        return new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), mat(c, 0.05));
      }
    },
    {
      r: 1.02, make: function (c) {
        return new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 0), mat(c, 0.02));
      }
    },
    {
      r: 0.92, make: function (c) {
        return new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.32, 16, 30), mat(c, 0.08));
      }
    },
    {
      r: 1.0, make: function (c) {
        return new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), mat(c, 0.06));
      }
    },
    {
      r: 0.95, make: function (c) {
        return new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.7, 24), mat(c, 0.03));
      }
    },
    {
      r: 0.98, make: function (c) {
        return new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), mat(c, 0.05));
      }
    }
  ];

  /* ---------------- 物理体 ---------------- */
  var BODIES = [];
  var BOUNDS = { x: 12, y: 6, z: 3 };
  // 全局尺寸系数：几何体与碰撞半径同步放大
  var SIZE_SCALE = 1.2;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function addBody(makerIdx, x, y, z) {
    var mk = MAKERS[makerIdx];
    var color = makerIdx === 0 ? (Math.random() < 0.55 ? 0xa8c7ff : 0x073bea) : pick(PALETTE);
    var obj = mk.make(color);
    obj.scale.setScalar(SIZE_SCALE);
    obj.position.set(x, y, z);
    obj.rotation.set(rand(0, 6.28), rand(0, 6.28), rand(0, 6.28));
    scene.add(obj);
    // 初速：沿涡旋切向 + 随机扰动，一开始就整体漂流
    var tangential = new THREE.Vector3(-y, x, 0).multiplyScalar(0.75);
    BODIES.push({
      obj: obj,
      r: mk.r * SIZE_SCALE,
      mass: mk.r * mk.r * SIZE_SCALE * SIZE_SCALE, // 面积近似质量
      vel: tangential.add(new THREE.Vector3(rand(-1.2, 1.2), rand(-0.8, 0.8), rand(-0.5, 0.5))),
      spin: new THREE.Vector3(rand(-0.9, 0.9), rand(-0.9, 0.9), rand(-0.9, 0.9))
    });
  }

  function seedPositions(count) {
    // 随机布点，尽量避免初始重叠
    var pts = [];
    for (var i = 0; i < count; i++) {
      var best = null, bestD = -1;
      for (var t = 0; t < 40; t++) {
        var p = { x: rand(-BOUNDS.x + 2, BOUNDS.x - 2), y: rand(-BOUNDS.y + 1.5, BOUNDS.y - 1.5), z: rand(-BOUNDS.z + 1, BOUNDS.z - 1) };
        var d = Infinity;
        pts.forEach(function (q) {
          d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z));
        });
        if (d > bestD) { bestD = d; best = p; }
      }
      pts.push(best);
    }
    return pts;
  }

  function buildWorld() {
    BODIES.forEach(function (b) { scene.remove(b.obj); });
    BODIES.length = 0;
    var pts = seedPositions(24);
    pts.forEach(function (p, i) {
      // 前 5 个保证是十字体（参考图主体），其余随机
      addBody(i < 19 ? 0 : 1 + Math.floor(Math.random() * (MAKERS.length - 1)), p.x, p.y, p.z);
    });
  }

  /* ---------------- 鼠标交互（滑动即可，无需点击） ---------------- */
  var raycaster = new THREE.Raycaster();
  var ndc = new THREE.Vector2();
  var zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  var mouse3 = new THREE.Vector3(999, 999, 999); // 初始放远处
  var mouseActive = false;
  var MOUSE_RADIUS = 9.5;

  function updateMouse(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    var hit = raycaster.ray.intersectPlane(zPlane, mouse3);
    mouseActive = !!hit;
  }

  canvas.addEventListener("mousemove", function (e) { updateMouse(e.clientX, e.clientY); });
  canvas.addEventListener("mouseleave", function () { mouseActive = false; });
  canvas.addEventListener("touchmove", function (e) {
    if (e.touches && e.touches.length) updateMouse(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  canvas.addEventListener("touchend", function () { mouseActive = false; });

  /* ---------------- 物理步进 ---------------- */
  var tmpV = new THREE.Vector3();
  var relV = new THREE.Vector3();
  var tanV = new THREE.Vector3();
  var stats = { collisions: 0 }; // 碰撞计数（测试/调试用）

  // 涡旋流场强度：整体绕 z 轴缓慢旋转漂流，让物体永远在动、持续互相撞击
  // 终端速度 ≈ SWIRL * r / 阻尼率(0.25)，取 0.12 => 边缘(r≈7)约 3.4 单位/秒
  var SWIRL = 0.12;
  // 能量保底：速度低于该值时持续补充，保证永不静止
  var MIN_SPEED = 1.7;

  function step(dt) {
    var i, j, b, o;

    // 1. 鼠标斥力场 + 轻微切向旋涡
    if (mouseActive) {
      for (i = 0; i < BODIES.length; i++) {
        b = BODIES[i];
        tmpV.copy(b.obj.position).sub(mouse3);
        var dist = tmpV.length();
        if (dist < MOUSE_RADIUS && dist > 0.001) {
          var f = 1 - dist / MOUSE_RADIUS;
          tmpV.normalize();
          b.obj.position.addScaledVector(tmpV, f * 0.08);
          b.vel.addScaledVector(tmpV, f * 42 * dt);            // 径向外推
          tanV.set(-tmpV.z, 0.35, tmpV.x).normalize();
          b.vel.addScaledVector(tanV, f * 9 * dt);             // 旋涡感
        }
      }
    }

    // 2. 积分 + 自旋 + 阻尼 + 涡旋 + 能量保底
    var damp = Math.max(0, 1 - 0.25 * dt); // 接近无阻尼
    for (i = 0; i < BODIES.length; i++) {
      b = BODIES[i];
      var p = b.obj.position;
      // 涡旋流场（切向加速度 ∝ 到中心距离，差速旋转产生剪切碰撞）
      b.vel.x += -p.y * SWIRL * dt;
      b.vel.y += p.x * SWIRL * dt;
      // 能量保底
      var sp = b.vel.length();
      if (sp < MIN_SPEED) {
        var boost = (MIN_SPEED - sp) * 2.2 * dt;
        b.vel.x += rand(-1, 1) * boost;
        b.vel.y += rand(-1, 1) * boost;
        b.vel.z += rand(-1, 1) * boost * 0.5;
      }
      b.vel.multiplyScalar(damp);
      p.addScaledVector(b.vel, dt);
      b.obj.rotation.x += b.spin.x * dt;
      b.obj.rotation.y += b.spin.y * dt;
      b.obj.rotation.z += b.spin.z * dt;
    }

    // 3. 两两弹性碰撞（包围球近似，质量 = r²）
    var RESTITUTION = 0.92;
    for (i = 0; i < BODIES.length; i++) {
      var bi = BODIES[i];
      for (j = i + 1; j < BODIES.length; j++) {
        var bj = BODIES[j];
        tmpV.copy(bj.obj.position).sub(bi.obj.position);
        var d = tmpV.length();
        var minD = bi.r + bj.r;
        if (d > 0.0001 && d < minD) {
          tmpV.divideScalar(d); // 法线 n
          var overlap = minD - d;
          var total = bi.mass + bj.mass;
          // 按质量反比分离，防止重叠粘连
          bi.obj.position.addScaledVector(tmpV, -overlap * (bj.mass / total));
          bj.obj.position.addScaledVector(tmpV, overlap * (bi.mass / total));
          // 法向相对速度（复用向量，避免每帧分配）
          relV.copy(bj.vel).sub(bi.vel);
          var sep = relV.dot(tmpV);
          if (sep < 0) {
            var imp = -(1 + RESTITUTION) * sep / (1 / bi.mass + 1 / bj.mass);
            bi.vel.addScaledVector(tmpV, -imp / bi.mass);
            bj.vel.addScaledVector(tmpV, imp / bj.mass);
            stats.collisions++;
            // 撞击给自旋一点扰动，更生动
            var kick = Math.min(Math.abs(sep) * 0.06, 1.2);
            bi.spin.x += rand(-kick, kick); bi.spin.y += rand(-kick, kick);
            bj.spin.x += rand(-kick, kick); bj.spin.z += rand(-kick, kick);
          }
        }
      }
    }

    // 4. 边界弹回
    for (i = 0; i < BODIES.length; i++) {
      o = BODIES[i];
      var p = o.obj.position, v = o.vel;
      if (p.x > BOUNDS.x - o.r) { p.x = BOUNDS.x - o.r; v.x = -Math.abs(v.x) * 0.85; }
      else if (p.x < -BOUNDS.x + o.r) { p.x = -BOUNDS.x + o.r; v.x = Math.abs(v.x) * 0.85; }
      if (p.y > BOUNDS.y - o.r) { p.y = BOUNDS.y - o.r; v.y = -Math.abs(v.y) * 0.85; }
      else if (p.y < -BOUNDS.y + o.r) { p.y = -BOUNDS.y + o.r; v.y = Math.abs(v.y) * 0.85; }
      if (p.z > BOUNDS.z - o.r) { p.z = BOUNDS.z - o.r; v.z = -Math.abs(v.z) * 0.85; }
      else if (p.z < -BOUNDS.z + o.r) { p.z = -BOUNDS.z + o.r; v.z = Math.abs(v.z) * 0.85; }
    }
  }

  /* ---------------- 尺寸自适应 ---------------- */
  function resize() {
    var w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // 由相机视锥反推世界边界，保证物体始终在框内
    var vh = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    var vw = vh * camera.aspect;
    BOUNDS.x = vw / 2 + 0.9;
    BOUNDS.y = vh / 2 + 0.8;
  }

  /* ---------------- 主循环 ---------------- */
  var clock = new THREE.Clock();
  var running = true;

  function frame() {
    if (!running) return;
    var dt = Math.min(clock.getDelta(), 0.05); // 切后台回来不跳变
    step(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  var inView = true;

  // 页面不可见时暂停，省电
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      running = false;
    } else if (!running && inView) {
      running = true;
      clock.getDelta();
      requestAnimationFrame(frame);
    }
  });

  // 滚出视口就停：整页两万多像素，滚到自测/填空区时 3D 早已看不见，
  // 继续每帧渲染 32 个球会白白吃掉 CPU，滚动手感明显变卡
  if ("IntersectionObserver" in window && canvas.parentNode) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        inView = en.isIntersecting;
        if (inView) {
          if (!running && !document.hidden) {
            running = true;
            clock.getDelta();
            requestAnimationFrame(frame);
          }
        } else {
          running = false;
        }
      });
    }, { threshold: 0 }).observe(canvas.parentNode);
  }

  window.addEventListener("resize", function () {
    resize();
    if (reduceMotion) renderer.render(scene, camera);
  });

  /* ---------------- 启动 ---------------- */
  resize();
  buildWorld();
  if (reduceMotion) {
    // 尊重系统减少动效：只渲染静态一帧
    renderer.render(scene, camera);
  } else {
    requestAnimationFrame(frame);
  }

  // 供调试/测试读取状态
  window.__hero3d = {
    bodies: BODIES,
    bounds: BOUNDS,
    stats: stats,
    poke: function (x, y) { updateMouse(x, y); },
    unpoke: function () { mouseActive = false; },
    step: step,
    render: function () { renderer.render(scene, camera); }
  };
})();
