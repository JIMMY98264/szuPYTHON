/* ==========================================================
   数据结构题解站 · 交互逻辑
   依赖 data.js 中的 SITE_DATA
   ========================================================== */
(function () {
  "use strict";

  // 兼容两种挂载方式：window.SITE_DATA 或全局 var
  var DATA = window.SITE_DATA || (typeof SITE_DATA !== "undefined" ? SITE_DATA : null);
  if (!DATA) {
    document.body.innerHTML =
      '<div style="padding:40px;font-family:sans-serif;color:#c2230f">' +
      "data.js 加载失败：请确认 data.js 与 index.html 在同一目录，且未被浏览器安全策略拦截。</div>";
    return;
  }


  var STATUS = {
    local: {label:"本地题解", cls:"badge-ok"},
    ok:    { label: "✅ 已 AC",      cls: "badge-ok" },
    fixed: { label: "🔧 已修正",     cls: "badge-fixed" },
    bug:   { label: "⚠️ 已知问题",   cls: "badge-bug" },
    wip:   { label: "🚧 未完成",     cls: "badge-wip" }
  };
  var KIND_BADGE = { cpp: "C++", py: "Python", fixed: "修正版" };
  var CH_COLOR = {
    amber:  ["var(--c-amber)", "var(--amber-bg)", "var(--amber-bg)"],
    blue:   ["var(--c-blue)", "var(--blue-bg)", "var(--blue-bg)"],
    green:  ["var(--c-green)", "var(--green-bg)", "var(--green-bg)"],
    violet: ["var(--c-violet)", "var(--violet-bg)", "var(--violet-bg)"],
    red:    ["var(--c-red)", "var(--red-bg)", "var(--red-bg)"],
    teal:   ["var(--c-teal)", "var(--teal-bg)", "var(--teal-bg)"],
    cyan:   ["var(--c-cyan)", "var(--cyan-bg)", "var(--cyan-bg)"],
    pink:   ["var(--c-pink)", "var(--pink-bg)", "var(--pink-bg)"]
  };

  var state = { chapter: "all", lang: "all", status: "all", q: "", onlyTodo: false };

  /* ---------------- 工具 ---------------- */
  function $(s) { return document.querySelector(s); }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function chapterOf(p) {
    for (var i = 0; i < DATA.chapters.length; i++)
      if (DATA.chapters[i].key === p.chapter) return DATA.chapters[i];
    return { key: p.chapter, name: p.chapter, color: "blue", icon: "📘" };
  }
  /* 跳到某个区块：自己算位置，并在平滑滚动不生效时兜底直跳
     （某些环境 / 关闭动画时 scrollIntoView({behavior:"smooth"}) 不会动） */
  function jumpTo(el) {
    if (!el) return;
    el.classList.add("in"); // 防止 reveal 还没触发时目标区块是透明的
    var doc = document.documentElement;
    var startY = window.pageYOffset || doc.scrollTop || 0;
    var y = el.getBoundingClientRect().top + startY - 6;
    if (y < 0) y = 0;
    // 跨越大半页时平滑滚动要滑好几秒，看着像卡死；超过两屏直接到位
    if (Math.abs(y - startY) > window.innerHeight * 2) {
      window.scrollTo({ top: y, behavior: "instant" });
      return;
    }
    try {
      window.scrollTo({ top: y, behavior: "smooth" });
    } catch (e) {
      window.scrollTo(0, y);
      return;
    }
    setTimeout(function () {
      var now = window.pageYOffset || doc.scrollTop || 0;
      // 完全没动过 = 平滑滚动没生效 → 直接跳
      if (Math.abs(now - startY) < 4 && Math.abs(now - y) > 4) {
        window.scrollTo({ top: y, behavior: "instant" });
      }
    }, 400);
  }
  function chStyle(p, idx) {
    var c = CH_COLOR[chapterOf(p).color] || CH_COLOR.blue;
    return 'style="--chapter-c:' + c[0] + ";--chapter-bg:" + c[1] + ";--chapter-bd:" + c[2] +
      ";animation-delay:" + Math.min((idx || 0) * 30, 300) + 'ms"';
  }

  /* 难度标号：A 最难 → E 最易 */
  var LV_DESC = { A: "最难", B: "较难", C: "中等", D: "较易", E: "最易" };

  function lvChip(p, cls) {
    var lv = p.level || "C";
    var d = p.levelDesc || LV_DESC[lv] || "";
    return '<span class="' + (cls || "p-lv") + " lv-" + esc(lv) + '" title="难度 ' + esc(lv) +
      (d ? "（" + esc(d) + "）" : "") + '">' + esc(lv) + "</span>";
  }

  function fullTitle(p) {
    return (p.level ? p.level + " · " : "") + p.title;
  }

  /* ---------------- 语法高亮（按行 + 行间状态） ---------------- */
  var CPP_KW = ("auto bool break case catch char class const constexpr continue default delete do double " +
    "dynamic_cast else enum explicit extern false float for friend goto if inline int long mutable " +
    "namespace new nullptr operator private protected public register reinterpret_cast return short " +
    "signed sizeof static static_cast struct switch template this throw true try typedef typeid " +
    "typename union unsigned using virtual void volatile while string vector queue stack cout cin " +
    "endl include pair map set").split(" ");
  var PY_KW = ("and as assert async await break class continue def del elif else except finally for " +
    "from global if import in is lambda None nonlocal not or pass raise return True False try while " +
    "with yield self print len range int str float list dict set tuple bool input").split(" ");
  var KW = { cpp: new Set(CPP_KW), py: new Set(PY_KW) };

  function findQuote(line, i, q) {
    var j = i + 1;
    while (j < line.length) {
      if (line[j] === "\\") { j += 2; continue; }
      if (line[j] === q) return j + 1;
      j++;
    }
    return line.length;
  }

  function hlLine(line, lang, state) {
    var kw = KW[lang] || KW.cpp;
    var html = "", i = 0, n = line.length;
    function tok(t, s) { return '<span class="tok-' + t + '">' + esc(s) + "</span>"; }

    while (i < n) {
      // 延续块注释
      if (state && state.type === "block") {
        var j = line.indexOf("*/", i);
        if (j < 0) { html += tok("cmt", line.slice(i)); i = n; }
        else { html += tok("cmt", line.slice(i, j + 2)); i = j + 2; state = null; }
        continue;
      }
      // 延续 python 三引号
      if (state && state.type === "triple") {
        var q = state.q, k = line.indexOf(q, i);
        if (k < 0) { html += tok("str", line.slice(i)); i = n; }
        else { html += tok("str", line.slice(i, k + 3)); i = k + 3; state = null; }
        continue;
      }
      var c = line[i];
      // 行注释
      if ((lang === "py" && c === "#") || (lang !== "py" && c === "/" && line[i + 1] === "/")) {
        html += tok("cmt", line.slice(i)); i = n; continue;
      }
      // 块注释开始
      if (lang !== "py" && c === "/" && line[i + 1] === "*") {
        var j2 = line.indexOf("*/", i + 2);
        if (j2 < 0) { html += tok("cmt", line.slice(i)); i = n; state = { type: "block" }; }
        else { html += tok("cmt", line.slice(i, j2 + 2)); i = j2 + 2; }
        continue;
      }
      // python 三引号开始
      if (lang === "py" && (line.startsWith('"""', i) || line.startsWith("'''", i))) {
        var q3 = line.substr(i, 3), k3 = line.indexOf(q3, i + 3);
        if (k3 < 0) { html += tok("str", line.slice(i)); i = n; state = { type: "triple", q: q3 }; }
        else { html += tok("str", line.slice(i, k3 + 3)); i = k3 + 3; }
        continue;
      }
      // 字符串
      if (c === '"') { var e = findQuote(line, i, '"'); html += tok("str", line.slice(i, e)); i = e; continue; }
      if (c === "'" && lang !== "py") { var e2 = findQuote(line, i, "'"); html += tok("str", line.slice(i, e2)); i = e2; continue; }
      // 数字
      if (/[0-9]/.test(c) && !(i > 0 && /[A-Za-z0-9_]/.test(line[i - 1]))) {
        var m = line.slice(i).match(/^(0[xX][0-9a-fA-F]+|\d+\.?\d*(?:[eE][+-]?\d+)?)/);
        if (m) { html += tok("num", m[0]); i += m[0].length; continue; }
      }
      // 标识符 / 关键字 / 函数名
      if (/[A-Za-z_]/.test(c)) {
        var j3 = i;
        while (j3 < n && /[A-Za-z0-9_]/.test(line[j3])) j3++;
        var word = line.slice(i, j3);
        if (kw.has(word)) html += tok("kw", word);
        else if (line[j3] === "(") html += tok("fn", word);
        else html += esc(word);
        i = j3; continue;
      }
      html += esc(c); i++;
    }
    return { html: html, state: state };
  }

  function highlight(code, lang, startAt) {
    var st = null, lines = code.split("\n"), out = [];
    var base = startAt || 1;
    for (var i = 0; i < lines.length; i++) {
      var r = hlLine(lines[i], lang, st);
      st = r.state;
      out.push('<div class="cl"><span class="ln">' + (base + i) + '</span><span class="cc">' +
        (r.html || " ") + "</span></div>");
    }
    return out.join("");
  }

  /* ---------------- 侧边栏章节导航 ---------------- */
  function renderNav() {
    var html = '<button class="nav-item' + (state.chapter === "all" ? " active" : "") +
      '" data-ch="all"><span class="ni-icon">🗂️</span><span class="ni-name">全部题目</span>' +
      '<span class="ni-count">' + DATA.problems.length + "</span></button>";
    DATA.chapters.forEach(function (ch) {
      var cnt = DATA.problems.filter(function (p) { return p.chapter === ch.key; }).length;
      html += '<button class="nav-item' + (state.chapter === ch.key ? " active" : "") +
        '" data-ch="' + ch.key + '"><span class="ni-icon">' + ch.icon + '</span><span class="ni-name">' +
        esc(ch.short) + '</span><span class="ni-count">' + cnt + "</span></button>";
    });
    $("#chapterNav").innerHTML = html;
    Array.prototype.forEach.call(document.querySelectorAll(".nav-item"), function (btn) {
      btn.addEventListener("click", function () {
        state.chapter = btn.getAttribute("data-ch");
        renderAll();
        jumpTo(document.getElementById("problemSection"));
      });
    });
  }

  /* ---------------- 统计卡 ---------------- */
  function renderStats() {
    var s = DATA.stats;
    var cards = [
      { num: s.problems, label: "题目总数", c: "#6366f1" },
      { num: s.ok, label: "✅ 已 AC", c: "#0a8f4d" },
      { num: s.fixed, label: "🔧 修正版", c: "#d97706" },
      { num: s.py, label: "Python 版本", c: "#2563eb" },
      { num: s.cpp, label: "C++ 源码", c: "#7c3aed" }
    ];
    // 掌握度来自 learn.js（localStorage），没加载就显示 0
    var done = window.LEARN ? window.LEARN.countMastered() : 0;
    cards.push({ num: done, label: "🎯 已掌握", c: "#0d9488", id: "statMastered" });

    $("#statsRow").innerHTML = cards.map(function (c) {
      return '<div class="stat-card" style="--sc:' + c.c + '"><div class="stat-num"' +
        (c.id ? ' id="' + c.id + '"' : "") + ">" + c.num +
        '</div><div class="stat-label">' + c.label + "</div></div>";
    }).join("");
  }

  /* ---------------- 知识点 ---------------- */
  function renderKnowledge() {
    var VIZ = window.CH_VIZ || {};
    $("#knowledgeGrid").innerHTML = DATA.chapters.map(function (ch) {
      var c = CH_COLOR[ch.color] || CH_COLOR.blue;
      var viz = VIZ[ch.viz];
      var list = "<ul>" + ch.points.map(function (p) {
        // 先整体转义，再把 `反引号` 包成 <code>（顺序反了会把标签也转义掉），最后处理 **加粗**
        return "<li>" + esc(p)
          .replace(/`([^`]+)`/g, "<code>$1</code>")
          .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>") + "</li>";
      }).join("") + "</ul>";
      var extra = ch.code ? '<pre class="kn-code"><code>' + esc(ch.code) + "</code></pre>" : "";
      var body = viz
        ? '<div class="kn-viz">' + viz + '</div><div class="kn-text">' + list + extra + "</div>"
        : '<div class="kn-text">' + list + extra + "</div>";
      return '<div class="kn-card" style="--kc:' + c[0] + '">' +
        '<div class="kn-head"><span class="kn-icon">' + ch.icon + '</span>' +
        '<span class="kn-title">' + esc(ch.name) + "</span></div>" +
        '<div class="kn-body' + (viz ? "" : " kn-body-plain") + '">' + body + "</div></div>";
    }).join("");

    // 示意图是可交互组件：插入 DOM 之后再绑定事件
    if (window.KVIZ) window.KVIZ.mountAll();
  }

  /* ---------------- 题目卡片 ---------------- */
  /* ---------------- 模糊搜索 ---------------- */

  // 归一化：全角转半角、小写、压缩空白
  function norm(s) {
    return String(s == null ? "" : s)
      .replace(/[\uFF01-\uFF5E]/g, function (c) {
        return String.fromCharCode(c.charCodeAt(0) - 0xFEE0);
      })
      .replace(/\u3000/g, " ")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  // needle 的字符是否按顺序出现在 text 里（跳字容错：
  // 「顺序先序」能命中「顺序存储的二叉树 · 先序遍历」）
  function isSubsequence(needle, text) {
    var i = 0;
    for (var k = 0; k < text.length && i < needle.length; k++) {
      if (text.charAt(k) === needle.charAt(i)) i++;
    }
    return i === needle.length;
  }

  // "id149" → "149"；"id74_1难" → "74_1难"
  function idCore(id) {
    return norm(id).replace(/^id/, "").replace(/\.(cpp|py|png|jpg)$/, "");
  }

  /* 相关度打分，0 表示不匹配。
     优先级：题号整串 > 题号段 > 标题前缀 > 标题包含 > 其他字段 > 跳字容错 */
  function scoreOf(p, qRaw) {
    var q = norm(qRaw);
    if (!q) return 1;

    var title = norm(p.title);
    var idFull = norm(p.id);
    var idNum = idCore(p.id);
    var hay = norm([p.id, p.title, p.summary, (p.tags || []).join(" "), p.chapter].join(" "));

    // ① 整串就是一个题号：154 / id154 / #154 / 154.cpp
    var asId = q.replace(/^#/, "").replace(/^id/, "").replace(/\.(cpp|py)$/, "");
    if (asId === idNum || q === idFull || asId === idFull) return 1000;

    // ①' 输入本身就是题号形态时，只认题号（含前缀），不再走模糊匹配。
    //     否则 "id219" 会靠跳字容错命中标题里恰好有 i/d/2/1/9 的无关题（曾命中 id146）。
    if (/^\d+$/.test(asId)) return idNum.indexOf(asId) === 0 ? 200 : 0;

    // ② 空格分词，每个词都必须命中（AND）
    var words = q.split(" ").filter(Boolean), score = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var wId = w.replace(/^#/, "").replace(/^id/, "");
      var hit = 0;
      if (wId && wId === idNum) hit = 300;
      else if (wId && /^\d+$/.test(wId) && idNum.indexOf(wId) === 0) hit = 200;
      else if (idFull.indexOf(w) >= 0) hit = 140;
      else if (title.indexOf(w) === 0) hit = 90;
      else if (title.indexOf(w) >= 0) hit = 70;
      else if (hay.indexOf(w) >= 0) hit = 30;
      else if (w.length >= 2 && isSubsequence(w, title)) hit = 12;
      else if (w.length >= 2 && isSubsequence(w, hay)) hit = 6;
      if (!hit) return 0;
      score += hit;
    }
    return score;
  }

  // 除「章节」外的筛选条件：搜索时仍保留语言 / 状态 / 只看未掌握
  function passFilter(p) {
    if (state.chapter !== "all" && p.chapter !== state.chapter) return false;
    if (state.status !== "all" && p.status !== state.status) return false;
    if (state.lang !== "all") {
      if (state.lang === "fixed") {
        if (!p.files.some(function (f) { return f.kind === "fixed"; })) return false;
      } else if (!p.files.some(function (f) { return f.kind === state.lang; })) return false;
    }
    if (state.onlyTodo && window.LEARN && window.LEARN.isMastered(p.id)) return false;
    return true;
  }

  function visibleProblems() {
    var q = state.q.trim();
    var hits = [];
    DATA.problems.forEach(function (p, i) {
      if (!passFilter(p)) return;
      var sc = q ? scoreOf(p, q) : 1;
      if (!sc) return;
      hits.push({ p: p, s: sc, i: i });
    });
    // 搜索时按相关度排序；同分保持原有章节顺序（sort 稳定）
    if (q) hits.sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    return hits.map(function (x) { return x.p; });
  }

  // 忽略所有筛选的命中数，用于「别的章节还有几条」的提示
  function globalHitCount(q) {
    if (!q) return 0;
    var n = 0;
    DATA.problems.forEach(function (p) { if (scoreOf(p, q) > 0) n++; });
    return n;
  }

  function renderProblems() {
    // 重画前先卸载还在跑的演示：innerHTML 一覆盖，旧节点上的定时器就没人管了
    Array.prototype.forEach.call(document.querySelectorAll(".p-demo"), function (host) {
      if (host.__dm && window.DEMOS) window.DEMOS.unmount(host);
    });

    var list = visibleProblems();
    var searching = !!state.q.trim();
    $("#problemCount").textContent = searching
      ? "匹配 " + list.length + " 条"
      : "共 " + list.length + " 题";

    // 空态要说清「是被搜索词挡住的」：只写「换个关键词试试」，
    // 用户不会知道其实换个章节 / 清掉筛选就有结果
    var tip = $("#emptyTip");
    tip.hidden = list.length > 0;
    if (!list.length) {
      var pq = state.q.trim();
      var gAll = pq ? globalHitCount(pq) : 0;
      var msg = pq
        ? "没找到「" + esc(pq) + "」" +
          (gAll > 0 ? "：当前筛选下 0 条，去掉章节 / 筛选后共 " + gAll + " 条" : "，换个关键词试试")
        : "没有符合条件的题目，换个关键词或筛选条件试试";
      tip.innerHTML = '<div class="empty-icon">🔍</div><p>' + msg + "</p>";
    }

    $("#problemGrid").innerHTML = list.map(function (p, idx) {
      var st = STATUS[p.status] || STATUS.ok;
      var ch = chapterOf(p);
      var badges = '<span class="badge ' + st.cls + '">' + st.label + "</span>";
      p.files.forEach(function (f) {
        badges += '<span class="badge badge-lang">' + KIND_BADGE[f.kind] + "</span>";
      });

      var html = '<article class="p-card" data-pid="' + esc(p.id) + '" ' + chStyle(p, idx) + ">";
      html += '<div class="p-head"><span class="p-id">' + esc(p.id) + "</span>" +
        lvChip(p) +
        '<span class="p-title">' + esc(p.title) + "</span>" +
        '<span class="p-score">' + esc(ch.icon + " " + ch.short) + "</span></div>";
      html += '<div class="p-meta">' + badges + "</div>";
      html += '<p class="p-summary">' + esc(p.summary) + "</p>";
      if (p.bug) {
        html += '<div class="p-bug"><strong>🐛 ' + (p.status === "fixed" ? "原代码错误（已修正）" : "已知问题") + "</strong>" + esc(p.bug) + "</div>";
      }
      if (p.approach && p.approach.length) {
        html += '<ul class="p-approach">' + p.approach.map(function (a) {
          return "<li>" + mdEsc(a) + "</li>";
        }).join("") + "</ul>";
      }
      if (p.demo) {
        html += '<div class="p-demo-box">' +
          '<button class="btn btn-demo" data-demo="' + esc(p.demo) + '">▶ 动画演示</button>' +
          '<div class="p-demo" hidden></div></div>';
      }
      var imgBtn = (p.images && p.images.length)
        ? '<button class="btn btn-img" data-img="' + esc(p.id) + '">🖼 题目截图' +
          (p.images.length > 1 ? " · " + p.images.length + " 张" : "") + "</button>"
        : "";
      var mastered = window.LEARN && window.LEARN.isMastered(p.id);
      html += '<div class="p-foot">' + imgBtn +
        '<button class="btn btn-primary" data-code="' + esc(p.id) + '">⟨/⟩ 查看代码</button>' +
        '<button class="btn" data-oj-write>原题默写</button>' +
        '<button class="btn btn-master' + (mastered ? " is-on" : "") + '" data-master="' + esc(p.id) + '">' +
        (mastered ? "✓ 已掌握" : "○ 标记掌握") + "</button>" +
        '<span class="file-note">' + p.files.map(function (f) { return esc(f.name); }).join(" · ") + "</span>" +
        "</div></article>";
      return html;
    }).join("");

    Array.prototype.forEach.call(document.querySelectorAll("[data-code]"), function (btn) {
      btn.addEventListener("click", function () { openCode(btn.getAttribute("data-code")); });
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-master]"), function (btn) {
      btn.addEventListener("click", function () {
        if (!window.LEARN) return;
        var on = window.LEARN.toggle(btn.getAttribute("data-master"));
        btn.classList.toggle("is-on", on);
        btn.textContent = on ? "✓ 已掌握" : "○ 标记掌握";
        // 开了「只看未掌握」时，标记完就该从列表里消失
        if (state.onlyTodo) renderProblems();
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-img]"), function (btn) {
      btn.addEventListener("click", function () { openImg(btn.getAttribute("data-img")); });
    });

    // 题目内嵌动画：点开才挂载，收起即卸载（省内存、停定时器）
    Array.prototype.forEach.call(document.querySelectorAll(".p-demo-box"), function (box) {
      var btn = box.querySelector(".btn-demo");
      var host = box.querySelector(".p-demo");
      if (!btn || !host) return;
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-demo");
        if (!host.hidden) {
          host.hidden = true;
          btn.textContent = "▶ 动画演示";
          if (window.DEMOS) window.DEMOS.unmount(host);
          return;
        }
        host.hidden = false;
        btn.textContent = "▼ 收起演示";
        if (window.DEMOS) window.DEMOS.mount(host, key);
      });
    });
  }

  /* ---------------- 筛选 chips ---------------- */
  function bindChips() {
    Array.prototype.forEach.call(document.querySelectorAll("#langChips .chip"), function (chip) {
      chip.addEventListener("click", function () {
        document.querySelectorAll("#langChips .chip").forEach(function (c) { c.classList.remove("active"); });
        chip.classList.add("active");
        state.lang = chip.getAttribute("data-lang");
        renderProblems();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("#statusChips .chip"), function (chip) {
      chip.addEventListener("click", function () {
        document.querySelectorAll("#statusChips .chip").forEach(function (c) { c.classList.remove("active"); });
        chip.classList.add("active");
        state.status = chip.getAttribute("data-status");
        renderProblems();
      });
    });
    bindSearch();
  }

  /* ---------------- 搜索框：模糊建议 + 定位跳转 ---------------- */
  var sug = { list: [], idx: -1 };

  function closeSuggest() {
    var box = $("#searchSuggest");
    if (box) box.hidden = true;
    sug.idx = -1;
  }

  function renderSuggest() {
    var box = $("#searchSuggest");
    if (!box) return;
    var q = state.q.trim();
    if (!q) {
      box.hidden = true;
      box.innerHTML = "";
      sug.list = [];
      sug.idx = -1;
      return;
    }

    var all = visibleProblems();
    var list = all.slice(0, 8);
    sug.list = list;
    sug.idx = list.length ? 0 : -1;

    var html;
    if (!list.length) {
      html = '<div class="sg-empty">没有匹配的题目，试试题号或更短的关键词</div>';
    } else {
      html = list.map(function (p, i) {
        var ch = chapterOf(p);
        return '<div class="sg-item' + (i === 0 ? " is-on" : "") + '" data-sg="' + i + '">' +
          '<span class="sg-id">' + esc(p.id) + "</span>" +
          lvChip(p, "sg-lv") +
          '<span class="sg-title" title="' + esc(fullTitle(p)) + '">' + esc(p.title) + "</span>" +
          '<span class="sg-ch">' + esc(ch.icon + " " + ch.short) + "</span>" +
          '<span class="sg-go">跳转 →</span></div>';
      }).join("");
    }

    // 被「章节」筛选挡掉的那部分，给一条去全部章节找的入口。
    // 列表为空时也要给：否则在某一章里搜别的章的题，只会看到「没有匹配」
    if (state.chapter !== "all") {
      var gAll = globalHitCount(q);
      if (gAll > all.length) {
        var curCh = chapterOf({ chapter: state.chapter });
        var tail = gAll - all.length;
        html += '<div class="sg-more" data-sg-all="1">' +
          (list.length
            ? "「" + esc(curCh.name) + "」之外还有 <b>" + tail + "</b> 条匹配"
            : "「" + esc(curCh.name) + "」里没有，其他章节有 <b>" + tail + "</b> 条匹配") +
          " · 点此在全部章节搜索 →</div>";
      }
    }
    box.innerHTML = html;
    box.hidden = false;

    Array.prototype.forEach.call(box.querySelectorAll("[data-sg]"), function (el) {
      // 用 mousedown：抢在 input 失焦 / 重新渲染之前
      el.addEventListener("mousedown", function (e) {
        e.preventDefault();
        pickSuggest(parseInt(el.getAttribute("data-sg"), 10));
      });
    });

    var more = box.querySelector("[data-sg-all]");
    if (more) {
      more.addEventListener("mousedown", function (e) {
        e.preventDefault();
        state.chapter = "all";
        renderNav();
        renderProblems();
        renderSuggest();
        var inp = $("#searchInput");
        if (inp) inp.focus();
      });
    }
  }

  function pickSuggest(i) {
    var p = sug.list[i];
    if (!p) return;
    if (goToProblem(p.id)) {
      closeSuggest();
      var inp = $("#searchInput");
      if (inp) inp.blur();
    }
  }

  function moveSel(d) {
    var items = document.querySelectorAll("#searchSuggest .sg-item");
    if (!items.length) return;
    sug.idx = (sug.idx + d + items.length) % items.length;
    Array.prototype.forEach.call(items, function (el, i) {
      el.classList.toggle("is-on", i === sug.idx);
      if (i === sug.idx) {
        try { el.scrollIntoView({ block: "nearest" }); } catch (e) { /* 忽略 */ }
      }
    });
  }

  // 滚到某题并打一圈高亮
  window.openStudyQuestion = function(pid, step, cardOnly) {
    const p=DATA.problems.find(q=>q.id===pid);
    if (!p) return;
    if (!document.querySelector('[data-pid="'+pid+'"]')) {
      state.chapter=p.chapter; state.lang=state.status="all"; state.q=""; state.onlyTodo=false;
      $("#searchInput").value="";
      $("#onlyTodo").classList.remove("active");
      document.querySelectorAll("#langChips .chip,#statusChips .chip").forEach(c=>c.classList.toggle("active",c.dataset.lang==="all"||c.dataset.status==="all"));
      renderAll();
    }
    goToProblem(pid);
    if(cardOnly)return;
    const card=document.querySelector('[data-pid="'+pid+'"]');
    const host=card.querySelector(".p-demo");
    if(host.hidden)card.querySelector(".btn-demo").click();
    if(step!=null)host.__dm.predict(step);
    host.scrollIntoView({block:"center"});
  };
  function goToProblem(pid) {
    var card = document.querySelector('.p-card[data-pid="' + String(pid).replace(/"/g, '\\"') + '"]');
    if (!card) return false;
    jumpTo(card);
    card.classList.remove("is-flash");
    void card.offsetWidth; // 强制回流，让动画能重播
    card.classList.add("is-flash");
    setTimeout(function () { card.classList.remove("is-flash"); }, 1700);
    return true;
  }

  function bindSearch() {
    var inp = $("#searchInput");
    var box = $("#searchBox");
    var clr = $("#searchClear");
    if (!inp) return;

    function onInput(v) {
      state.q = v;
      if (clr) clr.hidden = !v;
      renderProblems();
      renderSuggest();
    }

    inp.addEventListener("input", function (e) { onInput(e.target.value); });

    inp.addEventListener("keydown", function (e) {
      var sgBox = $("#searchSuggest");
      var open = sgBox && !sgBox.hidden && sug.list.length;

      if (e.key === "ArrowDown") {
        if (open) { e.preventDefault(); moveSel(1); }
      } else if (e.key === "ArrowUp") {
        if (open) { e.preventDefault(); moveSel(-1); }
      } else if (e.key === "Enter") {
        e.preventDefault();
        // 只在建议真的展开时才跳：Esc 收起后 sug.list 还在，不能借此误跳第一条
        if (open) pickSuggest(sug.idx >= 0 ? sug.idx : 0);
      } else if (e.key === "Escape") {
        if (open) { closeSuggest(); e.stopPropagation(); }
        else if (state.q) { inp.value = ""; onInput(""); }
        else inp.blur();
      }
    });

    if (clr) {
      clr.addEventListener("click", function () {
        inp.value = "";
        onInput("");
        inp.focus();
      });
    }

    // 点空白处收起下拉
    document.addEventListener("click", function (e) {
      if (box && !box.contains(e.target)) closeSuggest();
    });

    // 任意位置按 / 直接聚焦搜索框（弹窗打开时不抢焦点，否则焦点跑到遮罩下面）
    document.addEventListener("keydown", function (e) {
      if (e.key !== "/") return;
      var im = $("#imgModal"), cm = $("#codeModal");
      if ((im && !im.hidden) || (cm && !cm.hidden)) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      inp.focus();
      inp.select();
    });
  }

  /* ---------------- 模态框公共：焦点陷阱 ---------------- */
  // 弹窗打开后 Tab 只能在弹窗内循环，关闭后焦点回到触发按钮，
  // 否则键盘用户会一路 Tab 到被遮住的侧栏和卡片上。
  // 用栈记录：代码弹窗 → 截图弹窗是叠开的，关闭时各自回到自己的触发点。
  var focusStack = [];

  function visibleModal() {
    var im = $("#imgModal"), cm = $("#codeModal");
    if (im && !im.hidden) return im;
    if (cm && !cm.hidden) return cm;
    return null;
  }

  function focusables(box) {
    var sel = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    return Array.prototype.filter.call(box.querySelectorAll(sel), function (el) {
      if (el.disabled || el.hidden) return false;
      return el.getClientRects().length > 0;      // 被 display:none / 折叠的祖先排除掉
    });
  }

  function rememberFocus() {
    var a = document.activeElement;
    focusStack.push(a && a !== document.body ? a : null);
  }

  function restoreFocus() {
    if (!focusStack.length) return;
    var el = focusStack.pop();
    if (!el) return;
    if (document.documentElement.contains(el) && el.getClientRects().length) el.focus();
  }

  /* ---------------- 代码模态框 ---------------- */
  var modalState = { pid: null, fileIdx: 0 };

  function openCode(pid) {
    var p = null;
    for (var i = 0; i < DATA.problems.length; i++)
      if (DATA.problems[i].id === pid) p = DATA.problems[i];
    if (!p) return;
    modalState = { pid: pid, fileIdx: 0 };
    rememberFocus();

    $("#modalId").textContent = p.id;
    $("#modalName").textContent = fullTitle(p);

    // 有截图才显示「题目截图」按钮；边看代码边对题面最省事
    var hasImg = !!(p.images && p.images.length);
    var imgBtn = $("#modalImg");
    imgBtn.hidden = !hasImg;
    imgBtn.title = hasImg
      ? "查看这道题的原始题目截图（共 " + p.images.length + " 张）"
      : "这道题没有截图";

    $("#modalTabs").innerHTML = p.files.map(function (f, i) {
      return '<button class="mtab' + (i === 0 ? " active" : "") + '" data-i="' + i + '">' +
        esc(f.label) + '<span class="mt-kind">' + esc(f.name) + "</span></button>";
    }).join("");
    // 只有一份代码时不必留一条孤零零的标签栏
    $("#modalTabs").hidden = p.files.length <= 1;
    Array.prototype.forEach.call(document.querySelectorAll(".mtab"), function (tab) {
      tab.addEventListener("click", function () { showFile(+tab.getAttribute("data-i")); });
    });

    $("#codeModal").hidden = false;
    document.body.style.overflow = "hidden";
    showFile(0);
    $("#walkView").innerHTML = walkHTML(p);
    setMode("code");

    Array.prototype.forEach.call(document.querySelectorAll("#walkView [data-jump]"), function (b) {
      b.addEventListener("click", function () { jumpToLine(+b.getAttribute("data-jump")); });
    });
    $("#modalClose").focus();
  }

  /* ---------------- 代码讲解（讲解模式） ---------------- */
  function mdEsc(s) {
    return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  }

  function walkHTML(p) {
    var n = p.notes;
    var h = "";
    // 有多份代码（C++ / Python / 修正版）时说明讲解的基准，避免行号对不上
    if (p.files && p.files.length > 1) {
      h += '<div class="cw-tip">讲解以 <b>C++ 原版</b> 为基准，行号对应「C++ 原版」标签页；' +
        "点段落里的行号会自动切回那一页。</div>";
    }
    h += '<div class="cw-goal"><b>这题在考什么</b>' +
      esc(n && n.goal ? n.goal : p.summary) + "</div>";

    if (p.approach && p.approach.length) {
      h += '<div class="cw-sub">解题思路</div><ul class="cw-flow">' +
        p.approach.map(function (a) { return "<li>" + mdEsc(a) + "</li>"; }).join("") + "</ul>";
    }

    if (n && n.flow && n.flow.length) {
      h += '<div class="cw-sub">程序执行流程</div><ul class="cw-flow">' +
        n.flow.map(function (a) { return "<li>" + mdEsc(a) + "</li>"; }).join("") + "</ul>";
      h += '<div class="cw-trace"><b>跟着代码走</b><span>遇到循环时，选一组小输入，记下每轮开始和结束时的下标、计数器或指针指向；例如累加循环每轮都记 i 和 sum。遇到 if，先代入当前值判断走哪条分支。递归题则把每次调用的参数和返回值写成一列，回到上一层时再看结果如何合并。</span></div>';
    }

    if (n && n.segs && n.segs.length) {
      h += '<div class="cw-sub">逐段讲解 · ' + n.segs.length + " 段（点标题展开）</div>";
      n.segs.forEach(function (s, i) {
        h += '<details class="cw-seg"' + (i === 0 ? " open" : "") + ">" +
          '<summary class="cw-seg-head"><span class="cw-seg-no">' + (i + 1) + "</span>" +
          '<span class="cw-seg-title">' + esc(s.title) + "</span>" +
          '<span class="cw-seg-lines">L' + s.start + "–" + s.end + "</span></summary>" +
          '<div class="cw-seg-body">' +
          '<p class="cw-seg-text">' + mdEsc(s.text) + "</p>" +
          (s.code ? '<pre><code>' + highlight(s.code, "cpp", s.start) + "</code></pre>" : "") +
          (s.points && s.points.length
            ? "<ul>" + s.points.map(function (x) { return "<li>" + mdEsc(x) + "</li>"; }).join("") + "</ul>"
            : "") +
          "</div></details>";
      });
    } else {
      h += '<div class="cw-sub">代码地图</div>' +
        '<p class="cw-seg-text">这题暂时没有人工逐段讲解，下面是自动提取的函数结构，点任意一行可直接跳到源码对应位置。</p>';
    }

    if (p.map && p.map.length) {
      h += '<div class="cw-sub">代码地图（自动提取，点击跳转）</div><div class="cw-map">' +
        p.map.map(function (m) {
          return '<button class="cw-map-item" data-jump="' + m.start + '">' +
            "<span>" + esc(m.name) + "</span>" +
            '<span class="cw-ln">L' + m.start + "–" + m.end + "</span>" +
            '<span class="cw-go">跳到源码 →</span></button>';
        }).join("") + "</div>";
    }
    return h;
  }

  function setMode(mode) {
    var isWalk = mode === "walk";
    Array.prototype.forEach.call(document.querySelectorAll("#modeSwitch .ms-btn"), function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-mode") === mode);
    });
    var body = $("#codeBody"), walk = $("#walkView"), tabs = $("#modalTabs");
    if (body) body.hidden = isWalk;
    if (walk) walk.hidden = !isWalk;
    // 讲解模式下没有代码标签；单文件题也不需要一条孤零零的标签栏
    var cur = null;
    for (var k = 0; k < DATA.problems.length; k++)
      if (DATA.problems[k].id === modalState.pid) cur = DATA.problems[k];
    if (tabs) tabs.hidden = isWalk || !(cur && cur.files.length > 1);
  }

  function jumpToLine(n) {
    // 讲解里的行号是 C++ 原版的行号：先切回 C++ 标签页，否则在 Python 页会跳错行
    var p = null;
    for (var k = 0; k < DATA.problems.length; k++)
      if (DATA.problems[k].id === modalState.pid) p = DATA.problems[k];
    if (p && p.files[modalState.fileIdx] && p.files[modalState.fileIdx].kind !== "cpp") {
      for (var k2 = 0; k2 < p.files.length; k2++)
        if (p.files[k2].kind === "cpp") { showFile(k2); break; }
    }
    setMode("code");
    var body = $("#codeBody"), view = $("#codeView");
    if (!body || !view) return;
    var rows = view.querySelectorAll(".cl");
    var row = rows[Math.max(0, n - 1)];
    if (!row) return;
    body.scrollTop = row.offsetTop - body.offsetTop - 16;
    Array.prototype.forEach.call(rows, function (r) { r.classList.remove("is-focus"); });
    row.classList.add("is-focus");
    setTimeout(function () { row.classList.remove("is-focus"); }, 1600);
  }

  function showFile(i) {
    var p = null;
    for (var k = 0; k < DATA.problems.length; k++)
      if (DATA.problems[k].id === modalState.pid) p = DATA.problems[k];
    if (!p || !p.files[i]) return;
    modalState.fileIdx = i;
    var f = p.files[i];
    var lang = f.kind === "py" ? "py" : "cpp";

    Array.prototype.forEach.call(document.querySelectorAll(".mtab"), function (tab, idx) {
      tab.classList.toggle("active", idx === i);
    });
    $("#codeView").innerHTML = highlight(f.code, lang);
    $("#filePath").textContent = (f.sample?"站内参考 / ":"实验oj/") + f.path;
  }

  function copyCode() {
    var p = null;
    for (var k = 0; k < DATA.problems.length; k++)
      if (DATA.problems[k].id === modalState.pid) p = DATA.problems[k];
    if (!p) return;
    var code = p.files[modalState.fileIdx].code;
    var btn = $("#copyBtn");
    function done() { btn.textContent = "✅ 已复制"; setTimeout(function () { btn.textContent = "📋 复制"; }, 1500); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done, function () { fallbackCopy(code); done(); });
    } else { fallbackCopy(code); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* file:// 下可能失败 */ }
    document.body.removeChild(ta);
  }

  function closeModal() {
    var cm = $("#codeModal"), im0 = $("#imgModal");
    if ((cm && cm.hidden) && (!im0 || im0.hidden)) return;   // 本来就没开，别动焦点栈
    $("#codeModal").hidden = true;
    var im = $("#imgModal");
    if (im) {
      im.hidden = true;
      var iv = $("#imgView");
      if (iv) iv.removeAttribute("src");
    }
    document.body.style.overflow = "";
    restoreFocus();
  }

  /* 截图弹窗是从代码弹窗里叠开来的，关它不能把下面那层代码一起关掉 */
  function closeImgModal() {
    var im = $("#imgModal");
    if (!im || im.hidden) return;
    im.hidden = true;
    var iv = $("#imgView");
    if (iv) iv.removeAttribute("src");
    if ($("#codeModal").hidden) document.body.style.overflow = "";
    restoreFocus();
  }

  /* ---------------- 题目截图模态框 ---------------- */
  // scale：当前显示比例（1 = 图片原始像素）
  // fit：整张图塞进窗口的比例（"整图"视图用）
  // mode：width（适应宽度，默认）/ fit（整图）/ actual（原始像素）/ free（手动缩放过）
  var imgState = { pid: null, idx: 0, scale: 1, fit: 1, mode: "width" };

  function openImg(pid) {
    var p = null;
    for (var i = 0; i < DATA.problems.length; i++)
      if (DATA.problems[i].id === pid) p = DATA.problems[i];
    if (!p || !p.images || !p.images.length) return;
    imgState = { pid: pid, idx: 0, scale: 1, fit: 1, mode: "width" };
    rememberFocus();

    $("#imgId").textContent = p.id;
    $("#imgName").textContent = fullTitle(p);

    var tabs = $("#imgTabs");
    if (p.images.length > 1) {
      tabs.hidden = false;
      tabs.innerHTML = p.images.map(function (im, k) {
        return '<button class="mtab' + (k === 0 ? " active" : "") + '" data-i="' + k + '">截图 ' +
          (k + 1) + '<span class="mt-kind">' + esc(im.name) + "</span></button>";
      }).join("");
      Array.prototype.forEach.call(tabs.querySelectorAll(".mtab"), function (t) {
        t.addEventListener("click", function () { showImg(+t.getAttribute("data-i")); });
      });
    } else {
      tabs.hidden = true;
      tabs.innerHTML = "";
    }

    $("#imgModal").hidden = false;
    document.body.style.overflow = "hidden";
    showImg(0);
    $("#imgClose").focus();
  }

  function showImg(k) {
    var p = null;
    for (var i = 0; i < DATA.problems.length; i++)
      if (DATA.problems[i].id === imgState.pid) p = DATA.problems[i];
    if (!p || !p.images[k]) return;
    imgState.idx = k;
    var im = p.images[k];

    var view = $("#imgView");
    view.onload = function () { setZoom(0); };   // 图加载完才知道原始尺寸，此时再算「适应窗口」
    view.src = im.src;
    view.alt = fullTitle(p) + "（题目截图）";
    $("#imgPath").textContent = im.src;
    $("#imgOpen").href = im.src;

    var body = $("#imgBody");
    body.scrollTop = 0;
    body.scrollLeft = 0;
    Array.prototype.forEach.call(document.querySelectorAll("#imgTabs .mtab"), function (t, idx) {
      t.classList.toggle("active", idx === k);
    });
    if (view.complete && view.naturalWidth) setZoom(0);   // 缓存命中时 onload 可能不触发
  }

  // 整图适应：图片完整塞进可视区的最大缩放
  function fitScale() {
    var body = $("#imgBody"), img = $("#imgView");
    if (!img || !img.naturalWidth || !body.clientWidth) return 1;
    var pad = 24;                      // .img-body padding 12 × 2
    return Math.min((body.clientWidth - pad) / img.naturalWidth,
                    (body.clientHeight - pad) / img.naturalHeight);
  }

  // 适应宽度：横向铺满、纵向滚动看。题目截图普遍是竖长的，这一档字最大最实用。
  // 上限 1：小图不放大，免得糊成马赛克。
  function widthScale() {
    var body = $("#imgBody"), img = $("#imgView");
    if (!img || !img.naturalWidth || !body.clientWidth) return 1;
    var pad = 24;
    return Math.min((body.clientWidth - pad) / img.naturalWidth, 1);
  }

  // 默认视图：以「适应宽度」为准，但如果铺满宽度只比整图大一点点（<8%），
  // 不如缩回一点点换「一屏看得全」，省得为了 40px 去滚动。
  function defaultScale() {
    var f = fitScale(), w = widthScale();
    return (w - f) / (w || 1) < 0.08 ? f : w;
  }

  function modeScale(mode) {
    if (mode === "actual") return 1;
    if (mode === "fit") return fitScale();
    return defaultScale();             // width 以及未知值都落到默认视图
  }

  function zoomUI(fit) {
    var z = imgState.scale || fit;
    var pct = $("#imgZoomPct");
    if (pct) pct.textContent = Math.round(z * 100) + "%";
    var fb = $("#imgFit");
    if (!fb) return;
    // 按钮上写「点一下会切到哪一档」，比只写当前档更好猜
    var next = { width: "⤢ 整图", fit: "⤢ 原始", actual: "⤢ 适应宽度" };
    fb.textContent = next[imgState.mode] || "⤢ 适应宽度";
    fb.title = "切换 适应宽度 / 整图 / 原始大小（双击图片也可以）";
  }

  /* z = 0 表示「按当前视图模式重算」；给数值则视为手动缩放（mode 变 free）。
     1 = 100% 原始像素；自动视图内部还会再夹一次上下限。 */
  function setZoom(z) {
    var img = $("#imgView"), body = $("#imgBody");
    if (!img || !img.naturalWidth || !body) return;
    var fit = fitScale();
    if (!z) {
      z = modeScale(imgState.mode);
    } else {
      imgState.mode = "free";
    }
    z = Math.max(0.08, Math.min(4, z));

    // 记下缩放前可视区中心落在图片的相对位置；还停在左上角（或刚从适应状态放大）时
    // 就保持左边对齐，这样连续点「+」不会莫名其妙把题面左边挤出视野
    var wasFit = !body.classList.contains("is-zoomed");
    var atHome = body.scrollLeft < 2 && body.scrollTop < 2;
    var oldW = img.clientWidth || 1, oldH = img.clientHeight || 1;
    var cx = (body.scrollLeft + body.clientWidth / 2) / oldW;
    var cy = (body.scrollTop + body.clientHeight / 2) / oldH;

    imgState.scale = z;
    imgState.fit = fit;
    img.style.width = Math.round(img.naturalWidth * z) + "px";
    img.style.maxWidth = "none";

    var zoomed = z > fit + 0.01;
    body.classList.toggle("is-zoomed", zoomed);
    if (!zoomed || wasFit || atHome) {
      body.scrollLeft = 0;
      body.scrollTop = 0;
    } else {
      body.scrollLeft = cx * img.clientWidth - body.clientWidth / 2;
      body.scrollTop = cy * img.clientHeight - body.clientHeight / 2;
    }
    zoomUI(fit);
  }

  /* 三档视图轮转：适应宽度 → 整图 → 原始像素 → 适应宽度 */
  function cycleView() {
    var order = ["width", "fit", "actual"];
    var k = order.indexOf(imgState.mode);
    imgState.mode = order[(k + 1) % order.length] || "width";
    setZoom(0);
  }

  /* ---------------- 主题 ---------------- */
  function bindTheme() {
    var saved = null;
    try { saved = localStorage.getItem("ds-oj-theme"); } catch (e) { /* file:// 下可能抛错 */ }
    if (saved) document.documentElement.setAttribute("data-theme", saved);
    updateThemeBtn();
    $("#themeToggle").addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme");
      var next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("ds-oj-theme", next); } catch (e) { /* ignore */ }
      updateThemeBtn();
    });
  }
  function updateThemeBtn() {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    $("#themeToggle").innerHTML = dark
      ? '<span class="tt-icon">☀️</span><span class="tt-text">浅色模式</span>'
      : '<span class="tt-icon">🌙</span><span class="tt-text">深色模式</span>';
  }

  /* ---------------- Hero 按钮 + 滚动显现 ---------------- */
  function bindHero() {
    var browse = $("#heroBrowseBtn");
    if (browse) browse.addEventListener("click", function () {
      jumpTo($("#problemSection"));
    });
    var topic = $("#heroTopicBtn");
    if (topic) topic.addEventListener("click", function () {
      jumpTo($("#knowledgeSection"));
    });
    // 滚动显现（只给 section 加，避免与卡片 hover 的 transform 冲突）
    var targets = document.querySelectorAll(".section");
    function showAll() {
      for (var k = 0; k < targets.length; k++) targets[k].classList.add("in");
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
        });
      }, { threshold: 0.06 });
      for (var i = 0; i < targets.length; i++) {
        targets[i].classList.add("reveal");
        io.observe(targets[i]);
      }
      // 兜底 1：首屏内的 section 直接显示（IntersectionObserver 偶发不触发）
      var vh = document.documentElement.clientHeight || 800;
      for (var f = 0; f < targets.length; f++) {
        if (targets[f].getBoundingClientRect().top < vh * 0.92) {
          targets[f].classList.add("in");
          io.unobserve(targets[f]);
        }
      }
      // 兜底 2：2.5s 后无论如何全部显示（安全网）
      setTimeout(showAll, 2500);
    } else {
      showAll();
    }
  }

  /* ---------------- 启动 ---------------- */
  function renderAll() {
    renderNav();
    renderProblems();
  }

  // 首页副标题随数据自动更新，避免改了数据忘了改文案
  var heroSub = $("#heroSub");
  if (heroSub && DATA.stats) {
    heroSub.textContent = DATA.stats.problems + " 道题 · " + DATA.stats.chapters + " 个章节 · C++ " +
      DATA.stats.cpp + " / Python " + DATA.stats.py + " / 修正版 " + DATA.stats.fixed +
      " —— 从指针数组、顺序表链表，到栈队列、KMP、图算法与查找";
  }

  $("#genTime").textContent = "生成于 " + DATA.generated;
  bindTheme();
  bindHero();
  renderStats();
  renderKnowledge();
  renderAll();
  bindChips();

  $("#copyBtn").addEventListener("click", copyCode);

  // learn.js 排在 app.js 之后：它读完 localStorage 才知道哪些题已掌握。
  // 这里先画出的卡片一律显示「未掌握」，等它就绪后重画一次，
  // 否则刷新页面会出现「进度条 1/66、卡片却写 ○ 标记掌握」的矛盾。
  document.addEventListener("learn:ready", function () { renderProblems(); });

  // 代码弹窗里的「题目截图」：直接复用截图弹窗，层级更高，关掉后仍回到讲解/源码
  $("#modalImg").addEventListener("click", function () {
    if (modalState && modalState.pid) openImg(modalState.pid);
  });

  /* ---- 题目截图：缩放（按钮 / 滚轮 / 双击 / 快捷键）与拖动平移 ---- */  if ($("#imgZoomIn")) $("#imgZoomIn").addEventListener("click", function () { setZoom((imgState.scale || 1) * 1.25); });
  if ($("#imgZoomOut")) $("#imgZoomOut").addEventListener("click", function () { setZoom((imgState.scale || 1) / 1.25); });
  // 点百分比 = 回到默认的「适应宽度」
  if ($("#imgZoomPct")) $("#imgZoomPct").addEventListener("click", function () {
    imgState.mode = "width";
    setZoom(0);
  });
  $("#imgFit").addEventListener("click", cycleView);
  $("#imgView").addEventListener("dblclick", cycleView);

  var imgBody = $("#imgBody");
  // Ctrl / ⌘ + 滚轮才缩放；裸滚轮留给滚动 —— 长截图要能顺着往下看
  imgBody.addEventListener("wheel", function (e) {
    if ($("#imgModal").hidden) return;
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    setZoom((imgState.scale || 1) * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
  }, { passive: false });

  // + / - / 0 快捷键：看图时不用去点按钮
  document.addEventListener("keydown", function (e) {
    var im = $("#imgModal");
    if (!im || im.hidden) return;
    var tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "+" || e.key === "=") {
      setZoom((imgState.scale || 1) * 1.25);
      e.preventDefault();
    } else if (e.key === "-" || e.key === "_") {
      setZoom((imgState.scale || 1) / 1.25);
      e.preventDefault();
    } else if (e.key === "0") {
      imgState.mode = "width";
      setZoom(0);
      e.preventDefault();
    }
  });

  // 放大之后按住图片拖动 = 平移（避免在适应状态下误拖整个页面）
  var imgDrag = null;
  imgBody.addEventListener("mousedown", function (e) {
    if (e.button !== 0 || !imgBody.classList.contains("is-zoomed")) return;
    imgDrag = { x: e.clientX, y: e.clientY, l: imgBody.scrollLeft, t: imgBody.scrollTop };
    imgBody.classList.add("is-dragging");
    e.preventDefault();
  });
  window.addEventListener("mousemove", function (e) {
    if (!imgDrag) return;
    imgBody.scrollLeft = imgDrag.l - (e.clientX - imgDrag.x);
    imgBody.scrollTop = imgDrag.t - (e.clientY - imgDrag.y);
  });
  window.addEventListener("mouseup", function () {
    if (!imgDrag) return;
    imgDrag = null;
    imgBody.classList.remove("is-dragging");
  });

  // 窗口尺寸变化时，自动视图（适应宽度 / 整图 / 原始）要重算；手动缩放过的保持不动
  window.addEventListener("resize", function () {
    if ($("#imgModal").hidden) return;
    if (imgState.mode && imgState.mode !== "free") setZoom(0);
  });

  // 源码 / 讲解 切换
  Array.prototype.forEach.call(document.querySelectorAll("#modeSwitch .ms-btn"), function (b) {
    b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); });
  });

  // 复习筛选
  var onlyTodo = $("#onlyTodo");
  if (onlyTodo) onlyTodo.addEventListener("click", function () {
    state.onlyTodo = !state.onlyTodo;
    onlyTodo.classList.toggle("active", state.onlyTodo);
    renderProblems();
  });

  // 侧栏快捷入口：学习中心 / 指针精讲 / 章节自测
  Array.prototype.forEach.call(document.querySelectorAll(".sj-item"), function (b) {
    b.addEventListener("click", function () {
      var t = document.getElementById(b.getAttribute("data-goto"));
      if (t) jumpTo(t);
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (el) {
    el.addEventListener("click", function () {
      var host = el.closest ? el.closest(".modal") : null;
      if (host && host.id === "imgModal") closeImgModal();
      else closeModal();
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var im = $("#imgModal");
    if (im && !im.hidden) closeImgModal();   // 只关最上层那张
    else closeModal();
  });

  // Tab 焦点只在最上层弹窗里循环，避免跳到被遮住的背景元素上
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Tab") return;
    var m = visibleModal();
    if (!m) return;
    var list = focusables(m);
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1], a = document.activeElement;
    if (!m.contains(a)) { e.preventDefault(); first.focus(); return; }
    if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  });
})();

