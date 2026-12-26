/* =========================================================
   learn.js —— 学习站前端逻辑
   依赖：course.js（COURSE 数据）、data.js（SITE_DATA）
   职责：学习路径、指针精讲（含交互实验室）、自测题、掌握度进度
   ========================================================= */
(function () {
  "use strict";

  var KEY = "ds-study-v1";
  var prog = { mastered: {}, quiz: {}, fill: {} };

  /* ---------------- 存储 ---------------- */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === "object") {
          prog.mastered = o.mastered || {};
          prog.quiz = o.quiz || {};
          prog.fill = o.fill || {};
        }
      }
    } catch (e) { /* file:// 下可能被禁用，忽略即可 */ }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) { /* 忽略 */ }
  }

  /* ---------------- 工具 ---------------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function el(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  }

  /* 极简 C++ 高亮（够用即可，注释/字符串优先，避免把关键字强行塞进字符串里） */
  var KW = ("int char double float void bool long short const unsigned signed struct class "
    + "if else while for return break continue new delete nullptr true false using namespace "
    + "public private vector string stack queue").split(" ");
  var KWSET = {};
  KW.forEach(function (k) { KWSET[k] = 1; });

  function hl(src) {
    var out = "", i = 0, n = src.length;
    while (i < n) {
      var c = src.charAt(i), c2 = src.substr(i, 2);
      if (c2 === "//") {
        var j = src.indexOf("\n", i);
        if (j < 0) j = n;
        out += '<span class="t-cmt">' + esc(src.slice(i, j)) + "</span>";
        i = j;
        continue;
      }
      if (c === '"' || c === "'") {
        var k = i + 1;
        while (k < n && src.charAt(k) !== c) { if (src.charAt(k) === "\\") k++; k++; }
        k = Math.min(k + 1, n);
        out += '<span class="t-str">' + esc(src.slice(i, k)) + "</span>";
        i = k;
        continue;
      }
      if (/[0-9]/.test(c)) {
        var m = /^[0-9][0-9a-fA-FxX.]*/.exec(src.slice(i));
        out += '<span class="t-num">' + esc(m[0]) + "</span>";
        i += m[0].length;
        continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        var w = /^[A-Za-z_]\w*/.exec(src.slice(i))[0];
        out += KWSET[w] ? '<span class="t-kw">' + w + "</span>" : esc(w);
        i += w.length;
        continue;
      }
      out += esc(c);
      i++;
    }
    return out;
  }

  /* =========================================================
     一、学习路径
     ========================================================= */
  function chapterStat(key) {
    var list = (window.SITE_DATA.problems || []).filter(function (p) { return p.chapter === key; });
    var done = list.filter(function (p) { return prog.mastered[p.id]; }).length;
    return { total: list.length, done: done };
  }

  function renderPath() {
    var host = $("#learnPath");
    if (!host || !window.COURSE) return;
    var html = "";

    COURSE.path.forEach(function (c) {
      var st = chapterStat(c.key);
      var pct = st.total ? Math.round(st.done / st.total * 100) : 0;
      html += '<article class="lp-card" data-go="' + c.key + '">' +
        '<div class="lp-top"><span class="lp-no">' + c.no + "</span>" +
        '<span class="lp-title">' + esc(c.title) + "</span>" +
        '<span class="lp-tag">' + esc(c.tag) + "</span></div>" +
        '<p class="lp-goal">' + esc(c.goal) + "</p>" +
        '<div class="lp-must"><b>学完必须会</b><ul>' +
        c.must.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") +
        "</ul></div>" +
        '<div class="lp-check"><b>自查</b>' + esc(c.check) + "</div>" +
        '<div class="lp-prog"><div class="lp-bar"><i style="width:' + pct + '%"></i></div>' +
        '<span class="lp-pct">' + st.done + " / " + st.total + " 题已掌握</span></div>" +
        "</article>";
    });
    host.innerHTML = html;

    $$(".lp-card", host).forEach(function (card) {
      card.addEventListener("click", function (e) {
        if (e.target.closest && e.target.closest("a")) return;
        var key = card.getAttribute("data-go");
        // 复用侧栏导航的筛选 + 滚动逻辑
        var nav = document.querySelector('.nav-item[data-ch="' + key + '"]');
        if (nav) nav.click();
      });
    });
  }

  function refreshPath() {
    var host = $("#learnPath");
    if (!host) return;
    $$(".lp-card", host).forEach(function (card) {
      var key = card.getAttribute("data-go");
      var st = chapterStat(key);
      var pct = st.total ? Math.round(st.done / st.total * 100) : 0;
      var bar = $(".lp-bar i", card);
      var txt = $(".lp-pct", card);
      if (bar) bar.style.width = pct + "%";
      if (txt) txt.textContent = st.done + " / " + st.total + " 题已掌握";
    });
  }

  /* =========================================================
     二、指针精讲
     ========================================================= */
  function renderPointer() {
    var host = $("#pointerRoot");
    if (!host || !COURSE.pointer) return;
    var P = COURSE.pointer;

    var html = '<p class="pt-lead">' + esc(P.lead) + "</p>";

    // 实验室
    html += '<div class="lab">' +
      '<div class="lab-head"><span class="lab-title">🧪 ' + esc(P.lab.title) + "</span>" +
      '<span class="lab-hint">' + esc(P.lab.hint) + "</span></div>" +
      '<div class="lab-body">' +
      '<div class="pl-codes" id="plCodes"></div>' +
      '<div class="pl-mem">' +
      '<div class="pl-mem-cap">栈区 · 局部变量</div>' +
      '<div class="pl-stack" id="plStack"></div>' +
      '<svg class="pl-arrows" id="plArrows"></svg>' +
      "</div></div>" +
      '<div class="pl-ctrl">' +
      '<button class="btn" id="plPrev">← 上一步</button>' +
      '<button class="btn btn-primary" id="plNext">下一步 →</button>' +
      '<button class="btn" id="plReset">↺ 重来</button>' +
      '<span class="pl-step" id="plStep"></span>' +
      "</div>" +
      '<div class="pl-log" id="plLog"></div>' +
      "</div>";

    // 课程
    html += '<div class="pt-lessons">';
    P.lessons.forEach(function (L, i) {
      html += '<details class="ls"' + (i === 0 ? " open" : "") + ">" +
        '<summary class="ls-sum"><span class="ls-no">' + L.no + "</span>" +
        '<span class="ls-title">' + esc(L.title) + "</span>" +
        '<span class="ls-tag">' + esc(L.tag) + "</span></summary>" +
        '<div class="ls-body">' +
        '<p class="ls-lead">' + esc(L.lead) + "</p>" +
        '<ul class="ls-points">' + L.points.map(function (p) {
          return "<li>" + md(esc(p)) + "</li>";
        }).join("") + "</ul>" +
        (L.code ? '<pre class="ls-code"><code>' + hl(L.code.text) + "</code></pre>" : "") +
        (L.tips && L.tips.length ? '<ul class="ls-tips">' + L.tips.map(function (t) {
          return "<li>" + md(esc(t)) + "</li>";
        }).join("") + "</ul>" : "") +
        "</div></details>";
    });
    html += "</div>";

    // 陷阱表
    html += '<div class="traps"><div class="traps-title">💀 十个死亡陷阱（背下来能少调半天）</div>' +
      '<div class="trap-list">' + P.traps.map(function (t) {
        return '<div class="trap"><div class="trap-n">' + t.n + "</div>" +
          '<div class="trap-main"><div class="trap-name">' + esc(t.name) + "</div>" +
          '<div class="trap-code"><span class="bad">✗ ' + esc(t.wrong) + "</span>" +
          '<span class="good">✓ ' + esc(t.right) + "</span></div>" +
          '<div class="trap-why">' + esc(t.why) + "</div></div></div>";
      }).join("") + "</div></div>";

    // 自测
    html += '<div class="qz-block" id="ptrQuiz"><div class="qz-head">🎯 指针自测 · ' +
      P.quiz.length + " 题</div>" + quizHTML("pointer", P.quiz) + "</div>";

    host.innerHTML = html;

    bindLab();
    bindQuiz("pointer", P.quiz, $("#ptrQuiz"));
  }

  /* 把 `反引号` 变成 <code>，**粗体** 变成 <b>（输入已转义） */
  function md(s) {
    return s.replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  }

  /* ---------------- 实验室 ---------------- */
  function bindLab() {
    var steps = COURSE.pointer.lab.steps;
    var cur = -1;

    var codes = $("#plCodes"), stack = $("#plStack"), svg = $("#plArrows");
    var log = $("#plLog"), stepTxt = $("#plStep");
    if (!codes || !stack) return;

    codes.innerHTML = steps.map(function (s, i) {
      return '<button class="pl-line" data-i="' + i + '">' +
        '<span class="pl-n">' + (i + 1) + "</span>" +
        '<code>' + esc(s.code) + "</code></button>";
    }).join("");

    $$(".pl-line", codes).forEach(function (b) {
      b.addEventListener("click", function () { show(+b.getAttribute("data-i")); });
    });

    function drawArrows() {
      if (!svg) return;
      // 必须以「容器」为基准：用 svg 自己的 rect 会自引用，尺寸一旦写死就再也不更新
      var mem = svg.parentNode;
      var W = mem.clientWidth, H = mem.clientHeight;
      if (!W || !H) return;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      var base = mem.getBoundingClientRect();
      var paths = "";
      var lane = 0;
      steps[cur].vars.forEach(function (v) {
        var tgt = v.ptr || v.alias;
        if (!tgt) return;
        var a = stack.querySelector('.pl-box[data-name="' + v.n + '"]');
        var b = stack.querySelector('.pl-box[data-name="' + tgt + '"]');
        if (!a || !b) return;
        var ar = a.getBoundingClientRect(), br = b.getBoundingClientRect();
        var sx = ar.right - base.left, sy = ar.top + ar.height / 2 - base.top;
        var tx = br.right - base.left, ty = br.top + br.height / 2 - base.top;
        // 每条箭头占一条独立「轨道」，避免多条曲线在同一个窄道里绞在一起
        var off = 15 + (lane++) * 13;
        paths += '<path class="pa' + (v.alias ? " pa-alias" : "") + '" d="M' + sx + " " + sy +
          " C" + (sx + off) + " " + sy + "," + (tx + off) + " " + ty + "," + tx + " " + ty + '"/>';
      });
      svg.innerHTML = '<defs><marker id="ah" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">' +
        '<path d="M0 0 L7 3.5 L0 7 z" fill="currentColor"/></marker></defs>' + paths;
    }

    function render() {
      var s = steps[cur];
      $$(".pl-line", codes).forEach(function (b, i) {
        b.classList.toggle("is-cur", i === cur);
        b.classList.toggle("is-done", i < cur);
      });
      stack.innerHTML = s.vars.map(function (v) {
        var cls = "pl-box" + (v.hl ? " is-hl" : "") + (v.ptr === null ? " is-null" : "") +
          (v.alias ? " is-alias" : "");
        var val = v.ptr === null ? "nullptr"
          : v.ptr ? ("→ " + v.ptr)
            : esc(v.v);
        var tail = v.alias ? '<i class="pl-alias">≡ ' + v.alias + "</i>" : "";
        return '<div class="' + cls + '" data-name="' + esc(v.n) + '">' +
          '<span class="pl-bn">' + esc(v.n) + "</span>" +
          '<span class="pl-bt">' + esc(v.t) + "</span>" +
          '<span class="pl-ba">' + esc(v.addr) + "</span>" +
          '<span class="pl-bv">' + val + tail + "</span>" +
          "</div>";
      }).join("");
      log.innerHTML = '<span class="pl-tag">' + esc(s.tag) + "</span>" + md(esc(s.log));
      stepTxt.textContent = "第 " + (cur + 1) + " / " + steps.length + " 步";
      drawArrows();
    }

    function show(i) {
      if (i < 0) i = 0;
      if (i > steps.length - 1) i = steps.length - 1;
      cur = i;
      render();
    }

    $("#plNext").addEventListener("click", function () { show(cur + 1); });
    $("#plPrev").addEventListener("click", function () { show(cur - 1); });
    $("#plReset").addEventListener("click", function () { show(0); });

    // 容器尺寸变化时重绘箭头（箭头是按像素坐标算的）
    window.addEventListener("resize", function () { if (cur >= 0) drawArrows(); });

    show(0);
  }

  /* =========================================================
     三、自测题
     ========================================================= */
  function quizHTML(id, list) {
    return '<div class="qz" data-qz="' + id + '">' + list.map(function (q, i) {
      return '<div class="qz-item" data-i="' + i + '">' +
        '<p class="qz-q"><b>' + (i + 1) + ".</b> " + esc(q.q) + "</p>" +
        '<div class="qz-opts">' + q.opts.map(function (o, k) {
          return '<button class="qz-opt" data-o="' + k + '">' +
            '<span class="qz-key">' + "ABCD".charAt(k) + "</span>" + esc(o) + "</button>";
        }).join("") + "</div>" +
        '<div class="qz-exp" hidden></div>' +
        '<button class="qz-redo" hidden>↻ 重做这道</button>' +
        "</div>";
    }).join("") + '<div class="qz-score"></div></div>';
  }

  function bindQuiz(id, list, root) {
    if (!root) return;
    $$(".qz-item", root).forEach(function (item) {
      var qi = +item.getAttribute("data-i");
      var q = list[qi];
      var exp = $(".qz-exp", item);
      var redo = $(".qz-redo", item);
      var key = id + ":" + qi;

      /* pick = 用户选的选项下标；-1 表示「只回显正确答案」（恢复上次记录时用） */
      function paint(pick) {
        var ok = pick === q.a;
        item.classList.add("is-answered");
        $$(".qz-opt", item).forEach(function (b, k) {
          b.classList.toggle("is-right", k === q.a);
          b.classList.toggle("is-wrong", k === pick && !ok);
        });
        exp.hidden = false;
        exp.innerHTML = '<b>' + (ok ? "✅ 对" : "❌ 错了，正确答案是 " + "ABCD".charAt(q.a)) +
          "</b>" + esc(q.exp);
        if (redo) redo.hidden = false;
        if (pick>=0 && window.reviewRecord) window.reviewRecord(key,q.q,ok,false,q.exp);
        prog.quiz[key] = ok ? 1 : 0;
        save();
        updateScore(root, id, list);
      }

      function reset() {
        item.classList.remove("is-answered");
        $$(".qz-opt", item).forEach(function (b) { b.classList.remove("is-right", "is-wrong"); });
        exp.hidden = true;
        exp.innerHTML = "";
        if (redo) redo.hidden = true;
        delete prog.quiz[key];
        save();
        updateScore(root, id, list);
      }

      $$(".qz-opt", item).forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (item.classList.contains("is-answered")) return;   // 已答锁定，用「重做」再来一次
          paint(+btn.getAttribute("data-o"));
        });
      });
      if (redo) redo.addEventListener("click", reset);

      // 恢复上次记录：答对就标绿它；答错只知道「错了」，所以只标出正确答案
      if (prog.quiz[key] === 1 || prog.quiz[key] === 0) {
        var okSaved = prog.quiz[key] === 1;
        item.classList.add("is-answered");
        $$(".qz-opt", item)[q.a].classList.add("is-right");
        exp.hidden = false;
        exp.innerHTML = '<b>' + (okSaved ? "✅ 对" : "❌ 上次答错了，正确答案是 " + "ABCD".charAt(q.a)) +
          "</b>" + esc(q.exp);
        if (redo) redo.hidden = false;
      }
    });
    updateScore(root, id, list);
  }

  function updateScore(root, id, list) {
    var box = $(".qz-score", root);
    if (!box) return;
    var done = 0, right = 0;
    list.forEach(function (q, i) {
      var v = prog.quiz[id + ":" + i];
      if (v === 1 || v === 0) { done++; if (v === 1) right++; }
    });
    box.innerHTML = done
      ? "已答 <b>" + done + "</b> / " + list.length + " 题，答对 <b>" + right + "</b> 题" +
        (done === list.length && right === list.length ? '<span class="qz-perfect">全对 🎉</span>' : "")
      : '<span class="qz-tip">点选项作答，答完给出解析；想再练一次点「重做这道」</span>';
  }

  /* ---------------- 章节自测板块 ---------------- */
  function renderQuizzes() {
    var host = $("#quizPanels");
    var tabsBox = $("#quizTabs");
    if (!host || !tabsBox || !COURSE.quiz) return;

    var keys = Object.keys(COURSE.quiz);
    var names = {};
    (window.SITE_DATA.chapters || []).forEach(function (c) { names[c.key] = c.icon + " " + c.short; });

    tabsBox.innerHTML = keys.map(function (k, i) {
      return '<button class="chip' + (i === 0 ? " active" : "") + '" data-qtab="' + k + '">' +
        (names[k] || k) + "</button>";
    }).join("");

    host.innerHTML = keys.map(function (k) {
      return '<div class="qz-panel" data-qp="' + k + '"' + (k === keys[0] ? "" : " hidden") + ">" +
        quizHTML("ch:" + k, COURSE.quiz[k]) + "</div>";
    }).join("");

    $$("[data-qtab]", tabsBox).forEach(function (tab) {
      tab.addEventListener("click", function () {
        $$("[data-qtab]", tabsBox).forEach(function (t) { t.classList.remove("active"); });
        tab.classList.add("active");
        var k = tab.getAttribute("data-qtab");
        $$(".qz-panel", host).forEach(function (p) {
          p.hidden = p.getAttribute("data-qp") !== k;
        });
      });
    });

    keys.forEach(function (k) {
      bindQuiz("ch:" + k, COURSE.quiz[k], $('.qz-panel[data-qp="' + k + '"]', host));
    });
  }

  function normAnswer(s) {
    return String(s == null ? "" : s).toLowerCase()
      .replace(/\s/g, "").replace(/;$/, "").replace(/！/g, "!").trim();
  }

  /* 题目背景允许用 `反引号` 标出代码词 */
  function ctxHTML(s) {
    return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  function blanksOf(q) {
    return q.blanks || [q.answers || []];
  }

  function fillHTML(id, list) {
    return '<div class="fill" data-fill="' + id + '">' + list.map(function (q, i) {
      var blanks = blanksOf(q);
      var parts = q.code.split("______");
      var codeHTML = "";
      for (var k = 0; k < parts.length; k++) {
        codeHTML += hl(parts[k]);
        if (k < blanks.length) {
          // 输入框宽度按最长可接受写法的字符数估，短空不至于太窄、长空也不撑爆
          var longest = 0;
          blanks[k].forEach(function (a) { longest = Math.max(longest, String(a).length); });
          var w = Math.max(72, Math.min(300, longest * 7.4 + 24));
          codeHTML += '<input class="fill-input" data-b="' + k + '" style="width:' +
            Math.round(w) + 'px" autocomplete="off" spellcheck="false" placeholder="空 ' + (k + 1) + '">';
        }
      }
      return '<div class="fill-item" data-i="' + i + '">' +
        '<div class="fill-head">' +
          '<span class="fill-no">' + (i + 1) + '</span>' +
          '<span class="fill-title">' + esc(q.title) + '</span>' +
          '<span class="fill-pid">' + esc(q.pid) + '</span>' +
          '<span class="fill-cnt">' + blanks.length + ' 空</span>' +
        '</div>' +
        (q.ctx ? '<div class="fill-ctx">' + ctxHTML(q.ctx) + '</div>' : '') +
        '<pre class="fill-code"><code>' + codeHTML + '</code></pre>' +
        '<div class="fill-tip"><b>提示</b>' + esc(q.tip) + '</div>' +
        '<div class="fill-result" hidden></div>' +
        '<button class="btn fill-check">检查答案</button>' +
        '</div>';
    }).join("") + '<div class="fill-score"></div></div>';
  }

  function showFillResult(item, q, res, blanks) {
    var box = $(".fill-result", item);
    if (!box) return;
    var right = res.filter(function (x) { return x; }).length;
    var allRight = right === blanks.length;
    var html = '<b>' + (allRight ? "全部正确" : "答对 " + right + " / " + blanks.length + " 空") +
      '</b><br>' + esc(q.exp);
    if (!allRight) {
      var miss = [];
      blanks.forEach(function (opts, k) {
        if (!res[k]) miss.push("空 " + (k + 1) + " → " + esc(opts[0]));
      });
      html += '<br><span>参考写法：' + miss.join("；") + '</span>';
    }
    box.hidden = false;
    box.innerHTML = html;
  }

  function bindFill(id, list, root) {
    if (!root) return;
    $$(".fill-item", root).forEach(function (item) {
      var i = +item.getAttribute("data-i"), q = list[i];
      var blanks = blanksOf(q);
      var inputs = $$(".fill-input", item);
      var result = $(".fill-result", item), btn = $(".fill-check", item);

      // 回填上次结果
      var saved = prog.fill[id + ":" + i];
      if (saved && saved.length === blanks.length) {
        inputs.forEach(function (inp, k) {
          inp.classList.add(saved[k] ? "is-ok" : "is-bad");
        });
        item.classList.add("is-answered", saved.every(Boolean) ? "is-right" : "is-wrong");
        showFillResult(item, q, saved, blanks);
      }

      btn.addEventListener("click", function () {
        var res = inputs.map(function (inp, k) {
          var got = normAnswer(inp.value);
          return blanks[k].some(function (a) { return normAnswer(a) === got; }) ? 1 : 0;
        });
        inputs.forEach(function (inp, k) {
          inp.classList.toggle("is-ok", !!res[k]);
          inp.classList.toggle("is-bad", !res[k]);
        });
        var allRight = res.every(function (x) { return x === 1; });
        item.classList.add("is-answered");
        item.classList.toggle("is-right", allRight);
        item.classList.toggle("is-wrong", !allRight);
        if (window.reviewRecord) window.reviewRecord(id+":"+i,q.title+" · 填空",allRight,item.classList.contains("is-assisted"),q.exp);
        if (!allRight) item.classList.add("is-assisted");
        prog.fill[id + ":" + i] = res; save();
        showFillResult(item, q, res, blanks);
        updateFillScore(root, id, list);
      });

      // 回车等于点「检查答案」，连着做十几道时省一次鼠标
      inputs.forEach(function (inp) {
        inp.addEventListener("keydown", function (e) {
          if (e.key === "Enter") { e.preventDefault(); btn.click(); }
        });
      });
    });
    updateFillScore(root, id, list);
  }

  function updateFillScore(root, id, list) {
    var box = $(".fill-score", root), total = 0, right = 0, checked = 0;
    list.forEach(function (q, i) {
      var n = blanksOf(q).length;
      total += n;
      var v = prog.fill[id + ":" + i];
      if (v && v.length) {
        checked += v.length;
        right += v.filter(function (x) { return x; }).length;
      }
    });
    if (box) {
      box.innerHTML = checked
        ? "已检查 <b>" + checked + "</b> / " + total + " 空，答对 <b>" + right + "</b>　·　本章 " + list.length + " 题"
        : "共 " + list.length + " 题 / " + total + " 空，填完点「检查答案」";
    }
  }

  function renderFills() {
    var host = $("#fillPanels"), tabs = $("#fillTabs");
    if (!host || !tabs || !COURSE.fill) return;
    var keys = Object.keys(COURSE.fill), names = {};
    (window.SITE_DATA.chapters || []).forEach(function (c) { names[c.key] = c.icon + " " + c.short; });
    tabs.innerHTML = keys.map(function (k, i) { return '<button class="chip' + (i === 0 ? " active" : "") + '" data-ftab="' + k + '">' + esc(names[k] || k) + '</button>'; }).join("");
    host.innerHTML = keys.map(function (k, i) { return '<div class="fill-panel" data-fp="' + k + '"' + (i ? ' hidden' : '') + '>' + fillHTML('fill:' + k, COURSE.fill[k]) + '</div>'; }).join("");
    $$("[data-ftab]", tabs).forEach(function (tab) { tab.addEventListener("click", function () { var k = tab.getAttribute("data-ftab"); $$("[data-ftab]", tabs).forEach(function (x) { x.classList.toggle("active", x === tab); }); $$(".fill-panel", host).forEach(function (p) { p.hidden = p.getAttribute("data-fp") !== k; }); }); });
    keys.forEach(function (k) { bindFill("fill:" + k, COURSE.fill[k], $('.fill-panel[data-fp="' + k + '"]', host)); });
  }

  /* =========================================================
     四、掌握度
     ========================================================= */
  function isMastered(id) { return !!prog.mastered[id]; }

  function toggle(id) {
    if (prog.mastered[id]) delete prog.mastered[id];
    else prog.mastered[id] = 1;
    save();
    refreshPath();
    refreshProgressBar();
    return isMastered(id);
  }

  function countMastered() {
    return Object.keys(prog.mastered).length;
  }

  function refreshProgressBar() {
    var bar = $("#sideProg i"), txt = $("#sideProgTxt");
    var total = (window.SITE_DATA.problems || []).length;
    var done = countMastered();
    if (bar) bar.style.width = (total ? done / total * 100 : 0) + "%";
    if (txt) txt.textContent = "已掌握 " + done + " / " + total + " 题";
    var num = $("#statMastered");
    if (num) num.textContent = done;
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    load();
    renderPath();
    renderPointer();
    renderQuizzes();
    renderFills();
    refreshProgressBar();
    // 通知 app.js：掌握状态已从 localStorage 读出来了，可以重画卡片按钮了
    document.dispatchEvent(new Event("learn:ready"));
  }

  window.LEARN = {
    isMastered: isMastered,
    toggle: toggle,
    countMastered: countMastered,
    refreshProgressBar: refreshProgressBar,
    refreshPath: refreshPath
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
