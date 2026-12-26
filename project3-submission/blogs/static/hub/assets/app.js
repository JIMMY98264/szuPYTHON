/* ============================================================
   app.js — 渲染首页：卡片、筛选、搜索、主题切换
   一般不需要改这个文件，改内容请去 site-data.js
   ============================================================ */

(function () {
  "use strict";

  /* 标记 JS 可用，样式里的"待入场隐藏"只在此时生效 */
  document.documentElement.classList.add("js");

  var DATA = window.SITE_DATA || {};
  var LABELS = window.CATEGORY_LABELS || {};
  var PAGES = (DATA.pages || []).slice();
  var PLANNED = DATA.planned || [];
  var OWNER = DATA.owner || {};
  var FOOTER = DATA.footer || {};

  var state = { cat: "all", kw: "" };

  function $(sel) { return document.querySelector(sel); }

  /* 十六进制转 rgba，用于卡片光晕 */
  function rgba(hex, alpha) {
    if (!hex) return "transparent";
    var h = String(hex).replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    var r = parseInt(h.slice(0, 2), 16);
    var g = parseInt(h.slice(2, 4), 16);
    var b = parseInt(h.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return "transparent";
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  /* ---------------- 主题 ---------------- */
  var root = document.documentElement;
  var themeBtn = $("#themeBtn");

  var ICON_MOON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var ICON_SUN =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

  function setTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    var dark = theme === "dark";
    if (themeBtn) {
      themeBtn.innerHTML = dark ? ICON_SUN : ICON_MOON;
      themeBtn.setAttribute("aria-label", dark ? "切换到浅色模式" : "切换到深色模式");
      themeBtn.setAttribute("title", dark ? "切换到浅色模式" : "切换到深色模式");
    }
    if (persist) {
      try { localStorage.setItem("site-theme", theme); } catch (e) {}
    }
  }

  function initTheme() {
    /* 支持用 #dark / #light 直接指定（方便分享和截图） */
    var hash = (window.location.hash || "").slice(1).toLowerCase();
    if (hash === "dark" || hash === "light") {
      setTheme(hash, false);
      return;
    }
    var saved = null;
    try { saved = localStorage.getItem("site-theme"); } catch (e) {}
    var prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(saved || (prefersDark ? "dark" : "light"), false);
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      if (document.startViewTransition && !prefersReducedMotion()) {
        document.startViewTransition(function () {
          setTheme(next, true);
        });
      } else {
        setTheme(next, true);
      }
    });
  }
  initTheme();

  /* ---------------- 顶部信息 ---------------- */
  function renderOwner() {
    var nameEl = $("#heroName");
    var titleEl = $("#heroTitle");
    var descEl = $("#heroDesc");
    var eyebrowEl = $("#heroEyebrow");

    if (nameEl) nameEl.textContent = OWNER.name || "我的";
    if (titleEl) titleEl.textContent = OWNER.title || "学习资料库";
    if (descEl) descEl.textContent = OWNER.desc || "";
    if (eyebrowEl) eyebrowEl.textContent = OWNER.eyebrow || "STUDY ARCHIVE";
    document.title = (OWNER.name || "我") + " · " + (OWNER.title || "学习资料库");

    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && OWNER.desc) metaDesc.setAttribute("content", OWNER.desc);

    /* 顶栏 logo 首字 */
    var mark = $("#brandMark");
    if (mark) mark.textContent = (OWNER.name || "S").trim().charAt(0);

    /* 统计 */
    var statsEl = $("#heroStats");
    if (statsEl) {
      var courseCount = PAGES.filter(function (p) { return p.category === "course"; }).length;
      var dates = PAGES.map(function (p) { return p.date || ""; }).filter(Boolean).sort();
      var latest = dates.length ? dates[dates.length - 1] : FOOTER.updated || "—";

      statsEl.innerHTML = [
        { n: PAGES.length, l: "个页面" },
        { n: courseCount, l: "门课程" },
        { n: latest, l: "最近更新", small: true },
      ]
        .map(function (s) {
          var isNum = typeof s.n === "number";
          return (
            '<div class="stat"><div class="stat-num"' +
            (s.small ? ' style="font-size:20px;letter-spacing:-0.01em"' : "") +
            (isNum ? ' data-count="' + s.n + '"' : "") +
            ">" +
            (isNum ? "0" : s.n) +
            '</div><div class="stat-label">' +
            s.l +
            "</div></div>"
          );
        })
        .join("");
    }

    /* 联系方式（有才显示） */
    var linksEl = $("#heroLinks");
    if (linksEl && OWNER.links && OWNER.links.length) {
      linksEl.innerHTML = OWNER.links
        .map(function (l) {
          /* 站内链接原地跳转，外链才开新窗口 */
          var ext = /^https?:/i.test(l.href);
          return (
            '<a class="chip" href="' + l.href + '"' +
            (ext ? ' target="_blank" rel="noopener"' : "") +
            ">" + l.label + "</a>"
          );
        })
        .join("");
      linksEl.style.display = "flex";
    }
  }

  /* ---------------- 分类筛选 ---------------- */
  function renderFilters() {
    var filtersEl = $("#filters");
    if (!filtersEl) return;

    var cats = [];
    PAGES.forEach(function (p) {
      if (p.category && cats.indexOf(p.category) === -1) cats.push(p.category);
    });

    var items = [{ key: "all", label: "全部" }];
    cats.forEach(function (c) {
      items.push({ key: c, label: LABELS[c] || c });
    });

    filtersEl.innerHTML = items
      .map(function (it, i) {
        return (
          '<button class="chip' +
          (i === 0 ? " is-active" : "") +
          '" data-cat="' +
          it.key +
          '">' +
          it.label +
          "</button>"
        );
      })
      .join("");

    filtersEl.addEventListener("click", function (e) {
      var btn = e.target.closest(".chip");
      if (!btn) return;
      state.cat = btn.getAttribute("data-cat");
      filtersEl.querySelectorAll(".chip").forEach(function (c) {
        c.classList.toggle("is-active", c === btn);
      });
      renderCards();
    });
  }

  /* ---------------- 卡片 ---------------- */
  var ARROW =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>';

  function cardHTML(p, index) {
    var accent = p.accent || "#2f6fdb";
    var tags = (p.tags || [])
      .map(function (t) { return '<span class="tag">' + t + "</span>"; })
      .join("");

    return (
      '<a class="card" href="' + p.url + '" ' +
      'style="--card-accent:' + accent + ";--card-glow:" + rgba(accent, 0.1) + ";animation-delay:" +
      Math.min(index * 60, 360) + 'ms">' +
        '<div class="card-head">' +
          '<div class="card-badge">' + (p.glyph || "·") + "</div>" +
          '<span class="card-arrow">' + ARROW + "</span>" +
        "</div>" +
        '<h3 class="card-title">' + p.title + "</h3>" +
        (p.subtitle ? '<div class="card-sub">' + p.subtitle + "</div>" : "") +
        '<p class="card-desc">' + (p.desc || "") + "</p>" +
        (tags ? '<div class="card-tags">' + tags + "</div>" : "") +
        '<div class="card-foot"><span>' + (p.meta || "") + "</span><span>" +
        (p.size || "") + "</span></div>" +
      "</a>"
    );
  }

  function currentList() {
    var kw = state.kw.trim().toLowerCase();
    return PAGES.filter(function (p) {
      if (state.cat !== "all" && p.category !== state.cat) return false;
      if (!kw) return true;
      var hay = [p.title, p.subtitle, p.desc, (p.tags || []).join(" ")]
        .join(" ")
        .toLowerCase();
      return hay.indexOf(kw) !== -1;
    });
  }

  function renderCards() {
    var grid = $("#grid");
    if (!grid) return;

    var list = currentList();

    if (!list.length) {
      grid.innerHTML =
        '<div class="empty"><strong>没有匹配的页面</strong>' +
        "换个关键词，或者点「全部」看看。</div>";
      return;
    }

    grid.innerHTML = list.map(cardHTML).join("");
  }

  /* ---------------- 搜索 ---------------- */
  function initSearch() {
    var input = $("#searchInput");
    if (!input) return;

    input.addEventListener("input", function () {
      state.kw = input.value;
      renderCards();
    });

    document.addEventListener("keydown", function (e) {
      var typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        input.focus();
      }
      if (e.key === "Escape" && document.activeElement === input) {
        input.value = "";
        state.kw = "";
        renderCards();
        input.blur();
      }
    });
  }

  /* ---------------- 规划中 ---------------- */
  function renderPlanned() {
    var wrap = $("#plannedSection");
    var grid = $("#plannedGrid");
    if (!wrap || !grid) return;

    if (!PLANNED.length) {
      wrap.style.display = "none";
      return;
    }

    grid.innerHTML = PLANNED.map(function (p, i) {
      return (
        '<div class="plan-card reveal" style="transition-delay:' + i * 70 + 'ms">' +
        '<div class="plan-title">' + p.title + "</div>" +
        '<div class="plan-hint">' + (p.hint || "待创建") + "</div>" +
        "</div>"
      );
    }).join("");
  }

  /* ---------------- 页脚 ---------------- */
  function renderFooter() {
    var noteEl = $("#footerNote");
    var updEl = $("#footerUpdated");
    if (noteEl) noteEl.textContent = FOOTER.note || "";
    if (updEl) updEl.textContent = "最后更新：" + (FOOTER.updated || "—");
  }

  /* ==================== 动效 ==================== */

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  /* 数字滚动计数 */
  var countUpStarted = false;
  function startCountUp() {
    if (countUpStarted) return;
    countUpStarted = true;

    var els = document.querySelectorAll(".stat-num[data-count]");
    Array.prototype.forEach.call(els, function (el) {
      var target = parseInt(el.getAttribute("data-count"), 10) || 0;
      if (!target || prefersReducedMotion()) {
        el.textContent = target;
        return;
      }
      var dur = 850;
      var t0 = performance.now();
      function tick(now) {
        var p = Math.min(1, (now - t0) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  /* 加载遮罩 */
  function initPreloader() {
    var pre = document.getElementById("preloader");
    var visited = false;
    try {
      visited = sessionStorage.getItem("site-visited") === "1";
    } catch (e) {}

    /* 同一标签页内返回首页时不再走一遍加载动画 */
    if (!pre || visited) {
      if (pre && pre.parentNode) pre.parentNode.removeChild(pre);
      document.body.classList.remove("is-loading");
      /* 返回访客：跳过启动屏，改用更短的转场 */
      if (visited) document.body.classList.add("is-returning");
      startCountUp();
      return;
    }

    var startAt = Date.now();
    var MIN_MS = 520;
    var done = false;

    function reveal() {
      if (done) return;
      done = true;
      var wait = Math.max(0, MIN_MS - (Date.now() - startAt));
      setTimeout(function () {
        pre.classList.add("is-hidden");
        document.body.classList.remove("is-loading");
        startCountUp();
        try {
          sessionStorage.setItem("site-visited", "1");
        } catch (e) {}
        setTimeout(function () {
          if (pre.parentNode) pre.parentNode.removeChild(pre);
        }, 650);
      }, wait);
    }

    if (document.readyState === "complete") reveal();
    else window.addEventListener("load", reveal, { once: true });

    /* 兜底：资源卡住也不让遮罩一直挡着 */
    setTimeout(reveal, 1600);
  }

  /* 顶部滚动进度条 */
  function initScrollProgress() {
    var bar = document.getElementById("scrollProgress");
    if (!bar) return;
    var ticking = false;

    function update() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? window.scrollY / max : 0;
      bar.style.transform = "scaleX(" + Math.min(1, Math.max(0, p)).toFixed(4) + ")";
      document.body.classList.toggle("is-scrolled", window.scrollY > 40);
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", update);
    update();
  }

  /* 卡片：光标跟随光晕 + 轻微 3D 倾斜 */
  function initCardFX() {
    var grid = $("#grid");
    if (!grid || prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia("(hover: none)").matches) return;

    grid.addEventListener("mousemove", function (e) {
      var card = e.target.closest(".card");
      if (!card) return;
      var r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;

      var px = (e.clientX - r.left) / r.width;
      var py = (e.clientY - r.top) / r.height;

      card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      card.style.setProperty("--rx", ((0.5 - py) * 5).toFixed(2) + "deg");
      card.style.setProperty("--ry", ((px - 0.5) * 5).toFixed(2) + "deg");
    });

    grid.addEventListener("mouseout", function (e) {
      var card = e.target.closest(".card");
      if (card && !card.contains(e.relatedTarget)) {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      }
    });
  }

  /* 点击卡片：从点击处圆形扩散后跳转 */
  function initPageTransition() {
    var veil = document.getElementById("pageVeil");
    if (!veil) return;

    document.addEventListener("click", function (e) {
      var card = e.target.closest(".card");
      if (!card) return;
      /* 按住修饰键时保留浏览器默认行为（新标签打开等） */
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      var href = card.getAttribute("href");
      if (!href) return;
      if (prefersReducedMotion()) return;

      e.preventDefault();
      var r = card.getBoundingClientRect();
      veil.style.setProperty("--ox", r.left + r.width / 2 + "px");
      veil.style.setProperty("--oy", r.top + r.height / 2 + "px");

      /* 转场色取自被点卡片的主色，视觉上像是从卡片里扩散出来 */
      var accent = "#2f6fdb";
      try {
        accent =
          getComputedStyle(card).getPropertyValue("--card-accent").trim() || accent;
      } catch (err) {}
      veil.style.setProperty("--veil-tint", rgba(accent, 0.16));

      veil.classList.add("is-active");

      setTimeout(function () {
        window.location.href = href;
      }, 400);
    });
  }

  /* 滚动进入视口 */
  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    function showAll() {
      Array.prototype.forEach.call(items, function (el) {
        el.classList.add("is-visible");
      });
    }

    if (!("IntersectionObserver" in window) || prefersReducedMotion()) {
      showAll();
      return;
    }

    var vh = window.innerHeight || document.documentElement.clientHeight || 0;

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -50px 0px" }
    );

    Array.prototype.forEach.call(items, function (el) {
      /* 已在首屏内的直接显示，避免观察器未触发时内容一直透明 */
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.95) {
        el.classList.add("is-visible");
      } else {
        io.observe(el);
      }
    });

    /* 安全网：无论如何 2.5 秒后都显示，绝不让内容永久隐身 */
    setTimeout(showAll, 2500);
  }

  /* 背景柔光跟随鼠标：用 CSS transition 插值，不额外占用 raf */
  function initBgCursor() {
    var el = document.getElementById("bgCursor");
    if (!el) return;
    if (prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia("(hover: none)").matches) return;

    var shown = false;

    window.addEventListener(
      "mousemove",
      function (e) {
        el.style.transform =
          "translate3d(" + e.clientX + "px," + e.clientY + "px,0)";
        if (!shown) {
          shown = true;
          el.style.opacity = "1";
        }
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", function () {
      el.style.opacity = "0";
      shown = false;
    });
  }

  /* ---------------- 启动 ---------------- */
  renderOwner();
  renderFilters();
  renderCards();
  renderPlanned();
  renderFooter();
  initSearch();

  initPreloader();
  initScrollProgress();
  initCardFX();
  initPageTransition();
  initReveal();
  initBgCursor();
})();
