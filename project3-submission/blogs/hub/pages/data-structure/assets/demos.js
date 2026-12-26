/* ==========================================================
   题目内嵌动画演示
   - 统一模型：每个 demo 先算出一组「帧」，播放器逐帧渲染
   - 帧字段（都可选）：
       row   : 一行字符/数字格子 { items:[{id,v,mark}], label }
       lanes : 若干栈 / 队列 { type:'stack'|'queue', label, items:[{id,v,mark}] }
       grid  : 迷宫网格 { n, walls:[], path:[], cur, start, end }
       tree  : 数组存储的树 { arr:[], cur, visited:[] }
       msg   : 当前这一步在做什么（允许 HTML）
       out   : 已经得到的结果
   - 渲染用 keyed 复用：同一 id 的方块只改位置/样式，才有平滑进出场
   ========================================================== */
(function () {
  "use strict";

  var STACK_STEP = 34;
  var QUEUE_STEP = 48;

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function mk(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }
  function after(fn) { setTimeout(fn, 20); }   // rAF 在后台会被节流，用定时器更稳

  // 空结点既可能写成数字 0，也可能写成字符 "0"
  function isEmptyCell(v) { return v === 0 || v === "0"; }

  /* ================= 帧渲染 ================= */

  function syncRow(box, row) {
    if (!row) { box.hidden = true; return; }
    box.hidden = false;
    var html = row.label ? '<span class="dm-row-label">' + esc(row.label) + "</span>" : "";
    (row.items || []).forEach(function (it) {
      html += '<span class="dm-cell' + (it.sub ? " has-sub" : "") + (it.mark ? " m-" + it.mark : "") + '">' +
        esc(it.v) + (it.sub ? '<span class="dm-sub">' + esc(it.sub) + "</span>" : "") + "</span>";
    });
    box.innerHTML = html;
  }

  function syncLane(lane, spec) {
    if (!spec) { lane.box.hidden = true; return; }
    lane.box.hidden = false;
    lane.label.textContent = spec.label || "";
    var kind = spec.type === "stack" ? "is-stack" : "is-queue";
    if (lane.body.className !== "dm-lane-body " + kind) {
      lane.body.className = "dm-lane-body " + kind;
    }
    var items = spec.items || [];
    var seen = {};
    items.forEach(function (it, idx) {
      var node = lane.map[it.id];
      if (!node) {
        node = mk("div", "dm-el", it.v);
        node.style.opacity = "0";
        lane.body.appendChild(node);
        lane.map[it.id] = node;
        // 先落初始位置，再淡入，避免从 (0,0) 飞过来
        if (spec.type === "stack") node.style.bottom = (idx * STACK_STEP) + "px";
        else node.style.transform = "translateX(" + (idx * QUEUE_STEP) + "px)";
        after(function () { node.style.opacity = "1"; });
      }
      node.textContent = it.v;
      node.className = "dm-el" + (it.mark ? " m-" + it.mark : "");
      if (spec.type === "stack") node.style.bottom = (idx * STACK_STEP) + "px";
      else node.style.transform = "translateX(" + (idx * QUEUE_STEP) + "px)";
      seen[it.id] = 1;
    });
    Object.keys(lane.map).forEach(function (id) {
      if (seen[id]) return;
      var n = lane.map[id];
      delete lane.map[id];
      n.style.opacity = "0";
      n.style.transform = (spec.type === "stack" ? "translateY(-36px)" : "translateX(-46px)");
      setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 320);
    });
  }

  function syncGrid(box, g) {
    if (!g) { box.hidden = true; return; }
    box.hidden = false;
    var n = g.n, total = n * n;
    if (box.children.length !== total) {
      box.innerHTML = "";
      box.style.gridTemplateColumns = "repeat(" + n + ", 34px)";
      for (var i = 0; i < total; i++) box.appendChild(mk("div", "dm-gcell"));
    }
    var path = g.path || [];
    for (var k = 0; k < total; k++) {
      var c = box.children[k];
      c.className = "dm-gcell" +
        (g.walls[k] ? " is-wall" : "") +
        (path.indexOf(k) >= 0 ? " is-path" : "") +
        (k === g.cur ? " is-cur" : "");
      c.textContent = k === g.start ? "S" : (k === g.end ? "E" : "");
    }
  }

  function treeSVG(arr, zeroBased) {
    var N = arr.length - 1, i, c, p;
    function pos(idx) {
      var d = Math.floor(Math.log(idx) / Math.LN2);
      var cnt = Math.pow(2, d), off = idx - cnt;
      return { x: (off + 0.5) * (540 / cnt) + 10, y: 40 + d * 62 };
    }
    var s = '<svg class="dv" viewBox="0 0 560 210" role="img" aria-label="数组存储的二叉树">';
    for (i = 2; i <= N; i++) {
      if (isEmptyCell(arr[i])) continue;
      c = pos(i); p = pos(Math.floor(i / 2));
      s += '<line class="dv-line" x1="' + p.x + '" y1="' + p.y + '" x2="' + c.x + '" y2="' + c.y + '"/>';
    }
    for (i = 1; i <= N; i++) {
      if (isEmptyCell(arr[i])) continue;
      c = pos(i);
      s += '<g class="tnode" data-i="' + i + '">' +
        '<circle class="dv-box" cx="' + c.x + '" cy="' + c.y + '" r="19"/>' +
        '<text class="v" x="' + c.x + '" y="' + c.y + '" text-anchor="middle" dominant-baseline="central" font-size="13">' + arr[i] + "</text>" +
        '<text class="idx" x="' + c.x + '" y="' + (c.y - 26) + '" text-anchor="middle" font-size="9">' + (zeroBased ? i-1 : i) + "</text></g>";
    }
    return s + "</svg>";
  }

  function syncTree(box, t) {
    if (!t) { box.hidden = true; return; }
    box.hidden = false;
    const signature = JSON.stringify([t.arr, t.zeroBased]);
    if (box.dataset.tree !== signature) {
      box.innerHTML = treeSVG(t.arr, t.zeroBased);
      box.dataset.tree = signature;
    }
    var nodes = box.querySelectorAll(".tnode");
    for (var i = 0; i < nodes.length; i++) {
      var idx = parseInt(nodes[i].getAttribute("data-i"), 10);
      nodes[i].classList.toggle("is-on", idx === t.cur);
      nodes[i].classList.toggle("is-done", (t.visited || []).indexOf(idx) >= 0 && idx !== t.cur);
    }
  }

  /* ---- 图：顶点 + 边 + 邻接矩阵 ---- */
  function syncGraph(box, g) {
    if (!g) { box.hidden = true; return; }
    box.hidden = false;
    var n = g.n, i, j;
    var labels = g.labels || null;

    if (box.getAttribute("data-n") !== String(n) || box.getAttribute("data-lb") !== String(labels) ||
        box.getAttribute("data-wt") !== (g.weights ? "1" : "")) {
      var pos = g.pos, svg = '<svg class="dv" viewBox="0 0 300 250" role="img" aria-label="图的结构">';
      (g.edges || []).forEach(function (e, k) {
        var x1 = pos[e[0]][0], y1 = pos[e[0]][1], x2 = pos[e[1]][0], y2 = pos[e[1]][1];
        if (!g.dir) {
          svg += '<line class="gedge" data-e="' + k + '" x1="' + x1 + '" y1="' + y1 +
            '" x2="' + x2 + '" y2="' + y2 + '"/>';
          return;
        }
        // 有向图：线缩短到结点外缘，末端画实心三角箭头
        var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy) || 1;
        var ux = dx / L, uy = dy / L, R = 16, A = 5.5, GAP = 11;
        var apx = x2 - ux * R, apy = y2 - uy * R;
        var bx = x2 - ux * (R + GAP), by = y2 - uy * (R + GAP);
        var px = -uy, py = ux;
        svg += '<line class="gedge" data-e="' + k + '" x1="' + (x1 + ux * R).toFixed(1) + '" y1="' +
          (y1 + uy * R).toFixed(1) + '" x2="' + bx.toFixed(1) + '" y2="' + by.toFixed(1) + '"/>' +
          '<polygon class="ghead" data-e="' + k + '" points="' +
          apx.toFixed(1) + ',' + apy.toFixed(1) + ' ' +
          (bx + px * A).toFixed(1) + ',' + (by + py * A).toFixed(1) + ' ' +
          (bx - px * A).toFixed(1) + ',' + (by - py * A).toFixed(1) + '"/>';
      });
      if (g.weights) {
        g.edges.forEach(function (e, k) {
          var mx = (pos[e[0]][0] + pos[e[1]][0]) / 2;
          var my = (pos[e[0]][1] + pos[e[1]][1]) / 2;
          svg += '<text class="gwt" data-wt="' + k + '" x="' + mx + '" y="' + my +
            '" text-anchor="middle" dominant-baseline="central">' + g.weights[k] + "</text>";
        });
      }
      for (i = 0; i < n; i++) {
        svg += '<g class="gnode" data-v="' + i + '">' +
          '<circle cx="' + pos[i][0] + '" cy="' + pos[i][1] + '" r="16"/>' +
          '<text x="' + pos[i][0] + '" y="' + pos[i][1] + '" text-anchor="middle" dominant-baseline="central">' +
          esc(labels ? labels[i] : i) + "</text></g>";
      }
      var table = "<table><thead><tr><th></th>";
      for (j = 0; j < n; j++) table += "<th>" + esc(labels ? labels[j] : j) + "</th>";
      table += "</tr></thead><tbody>";
      for (i = 0; i < n; i++) {
        table += "<tr><th>" + esc(labels ? labels[i] : i) + "</th>";
        for (j = 0; j < n; j++) table += '<td data-r="' + i + '" data-c="' + j + '">0</td>';
        table += "</tr>";
      }
      table += "</tbody></table>";
      box.innerHTML = svg + (g.hideMatrix ? "" : '<div class="dm-gmat">' + table + "</div>");
      box.setAttribute("data-n", String(n));
      box.setAttribute("data-lb", String(labels));
      box.setAttribute("data-wt", g.weights ? "1" : "");
    }

    var adj = g.adj || [];
    var visited = g.visited || [];
    var cur = (g.cur === undefined) ? -1 : g.cur;

    Array.prototype.forEach.call(box.querySelectorAll(".gnode"), function (el) {
      var v = parseInt(el.getAttribute("data-v"), 10);
      el.classList.toggle("is-cur", v === cur);
      el.classList.toggle("is-done", visited.indexOf(v) >= 0 && v !== cur);
    });

    Array.prototype.forEach.call(box.querySelectorAll(".gedge,.ghead"), function (el) {
      var k = parseInt(el.getAttribute("data-e"), 10);
      var e = g.edges[k];
      var has = g.onEdges
        ? g.onEdges.indexOf(k) >= 0
        : (adj.length && ((adj[e[0]] && adj[e[0]][e[1]]) || (adj[e[1]] && adj[e[1]][e[0]])));
      el.classList.toggle("is-on", !!has);
      el.classList.toggle("is-cur", g.curEdge === k);
      el.classList.toggle("is-bad", !!(g.badEdges && g.badEdges.indexOf(k) >= 0));
    });

    Array.prototype.forEach.call(box.querySelectorAll(".dm-gmat td"), function (td) {
      var r = parseInt(td.getAttribute("data-r"), 10), c = parseInt(td.getAttribute("data-c"), 10);
      var one = adj.length && adj[r] && adj[r][c];
      td.textContent = one ? "1" : "0";
      td.className = (one ? "is-one" : "") +
        (r === cur ? " is-row" : "") + (c === cur ? " is-col" : "") +
        (r === cur && one ? " is-cur" : "");
    });
  }

  /* ---- 哈夫曼树渲染 ----
     和「数组存储的树」不同：哈夫曼树不是完全二叉树，位置不能由下标算。
     布局规则（保证构建过程中叶子不跳动）：
       · 叶子按输入顺序占固定槽位，x = PAD + (i-1)*COL
       · 内部结点 x = 左右孩子 x 的中点
       · y 由「到最深叶子的距离」height 决定：叶子在最底，每上一层减 GAP
     于是每次合并只是在上面「长」出一个新结点，已有结点一动不动。 */
  var HUF_PAD = 54, HUF_COL = 108, HUF_GAP = 62;

  function syncHuf(box, h) {
    if (!h) { box.hidden = true; return; }
    box.hidden = false;

    var nodes = h.nodes, n = h.n, last = nodes.length - 1;
    var baseH = Math.max(1, h.baseH || 1);
    var slot = h.slot || {};       // 叶子槽位：按最终树的中序给，保证「逻辑左 = 视觉左」
    var hc = {}, xc = {}, k, nd;

    function H(u) {
      if (hc[u] !== undefined) return hc[u];
      var d = nodes[u];
      if (!d) return (hc[u] = -1);
      if (u <= n) return (hc[u] = 0);
      return (hc[u] = Math.max(H(d.l), H(d.r)) + 1);
    }
    function X(u) {
      if (xc[u] !== undefined) return xc[u];
      if (u <= n) {
        var s0 = (slot[u] !== undefined) ? slot[u] : (u - 1);
        return (xc[u] = HUF_PAD + s0 * HUF_COL);
      }
      var d = nodes[u];
      if (!d) return (xc[u] = HUF_PAD + (u - 1) * HUF_COL);
      return (xc[u] = (X(d.l) + X(d.r)) / 2);
    }
    for (k = 1; k <= last; k++) if (nodes[k]) X(k);

    var baseY = 26 + (baseH + 1) * HUF_GAP;
    var W = HUF_PAD * 2 + (n - 1) * HUF_COL;
    var Hg = baseY + 62;
    function Y(u) { return baseY - H(u) * HUF_GAP; }

    var path = h.path || [], onPath = {};
    for (k = 0; k < path.length; k++) onPath[path[k]] = 1;
    var curIdx = h.cur ? path.indexOf(h.cur) : -1;

    var svg = '<svg class="dv" viewBox="0 0 ' + W + " " + Hg +
      '" role="img" aria-label="哈夫曼树">';

    // 边（顺带标 0 / 1）
    for (k = 1; k <= last; k++) {
      nd = nodes[k];
      if (!nd || k <= n) continue;
      var px = X(k), py = Y(k);
      var kids = [[nd.l, "0"], [nd.r, "1"]];
      for (var e = 0; e < 2; e++) {
        var cid = kids[e][0];
        if (!cid || !nodes[cid]) continue;
        var qx = X(cid), qy = Y(cid);
        var on = curIdx >= 0 && path[curIdx - 1] === k && path[curIdx] === cid;
        svg += '<line class="hedge' + (on ? " is-on" : "") + '" x1="' + px + '" y1="' + py +
          '" x2="' + qx + '" y2="' + qy + '"/>';
        svg += '<text class="hbit" x="' + ((px + qx) / 2 + 7) + '" y="' + ((py + qy) / 2 - 5) +
          '" text-anchor="middle">' + kids[e][1] + "</text>";
      }
    }

    // 结点
    for (k = 1; k <= last; k++) {
      nd = nodes[k];
      if (!nd) continue;
      var leaf = k <= n;
      var x = X(k), y = Y(k);
      var cls = "hnode " + (leaf ? "is-leaf" : "is-in") +
        (k === h.cur ? " is-cur" : "") + (onPath[k] ? " is-path" : "");
      svg += '<g class="' + cls + '">' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + (leaf ? 17 : 15) + '"/>' +
        '<text class="hw" x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central">' +
        nd.w + "</text>";
      if (leaf && nd.ch) {
        svg += '<text class="hch" x="' + x + '" y="' + (y + 30) + '" text-anchor="middle">' + nd.ch + "</text>";
      }
      if (leaf && h.codes && h.codes[k]) {
        svg += '<text class="hcode" x="' + x + '" y="' + (y + 46) + '" text-anchor="middle">' +
          h.codes[k] + "</text>";
      }
      svg += "</g>";
    }

    box.innerHTML = svg + "</svg>";
  }

  /* ================= 播放器 ================= */

  var BUILDERS = {};
  window.installStories(BUILDERS);

  // id76 的关键代码（下方动画每一步会高亮对应行）
  var JOSEPH_CODE = [
    "Node *head = new Node(-1);            // 带头结点",
    "Node *tail = head;",
    "for (int i = 1; i <= n; i++) {",
    "    tail->next = new Node(i);         // 尾插建表",
    "    tail = tail->next;",
    "}",
    "tail->next = head;                    // 尾指针回头结点 → 成环",
    "",
    "Node *cur = pre->next;                // 从第 S 个人开始",
    "while (n > 1) {",
    "    for (int i = 1; i < k; i++) {     // 报数：再走 k-1 步",
    "        pre = cur; cur = cur->next;",
    "    }",
    "    cout << cur->data << \" \";        // 数到 K → 出列",
    "    pre->next = cur->next;            // 绕过 cur 完成删除",
    "    cur = cur->next; n--;             // 下一个人重新报数",
    "}",
    "cout << cur->data;                    // 最后剩下的幸存者"
  ];

  function mount(host, key) {
    unmount(host);
    var build = BUILDERS[key];
    if (!build) { host.innerHTML = '<div class="dm-msg">这个演示还在制作中。</div>'; return; }
    var demo = build();
    var frames = demo.frames;
    var i = 0, timer = null;

    host.innerHTML =
      '<div class="dm-title">' + esc(demo.title) + "</div>" +
      '<div class="dm-row"></div>' +
      '<div class="dm-body' + (demo.layout === "column" ? " is-col" : "") + '">' +
        '<div class="dm-lanes"></div>' +
        '<div class="dm-grid" hidden></div>' +
        '<div class="dm-tree" hidden></div>' +
        '<div class="dm-graph" hidden></div>' +
        '<div class="dm-huf" hidden></div>' +
      "</div>" +
      '<div class="dm-out"></div>' +
      '<div class="dm-code" hidden></div>' +
      '<div class="dm-msg"></div>' +
      '<div class="dm-ctrl">' +
        '<button class="vbtn vbtn-primary" data-act="play">▶ 播放</button>' +
        '<button class="vbtn" data-act="prev">上一步</button>' +
        '<button class="vbtn" data-act="next">下一步</button>' +
        '<button class="vbtn" data-act="reset">重置</button>' +
        '<span class="dm-prog">1 / ' + frames.length + "</span>" +
      "</div>";

    var rowBox = host.querySelector(".dm-row");
    var lanesBox = host.querySelector(".dm-lanes");
    var gridBox = host.querySelector(".dm-grid");
    var treeBox = host.querySelector(".dm-tree");
    var graphBox = host.querySelector(".dm-graph");
    graphBox.classList.toggle("is-wide", !!demo.wide);
    var hufBox = host.querySelector(".dm-huf");
    var msgBox = host.querySelector(".dm-msg");
    var codeBox = host.querySelector(".dm-code");
    var outBox = host.querySelector(".dm-out");
    var progBox = host.querySelector(".dm-prog");
    var playBtn = host.querySelector('[data-act="play"]');

    var laneCount = 0;
    frames.forEach(function (f) { if (f.lanes) laneCount = Math.max(laneCount, f.lanes.length); });
    var lanes = [];
    for (var k = 0; k < laneCount; k++) {
      var box = mk("div", "dm-lane");
      box.appendChild(mk("div", "dm-lane-label"));
      box.appendChild(mk("div", "dm-lane-body"));
      lanesBox.appendChild(box);
      lanes.push({
        box: box,
        label: box.querySelector(".dm-lane-label"),
        body: box.querySelector(".dm-lane-body"),
        map: {}
      });
    }

    // 关键代码面板（带行号，随步骤高亮）
    if (demo.code && demo.code.length) {
      codeBox.hidden = false;
      codeBox.innerHTML = demo.code.map(function (line, k) {
        return '<div class="dm-cl" data-ln="' + k + '"><span class="dm-ln">' + (k + 1) +
          "</span><code>" + esc(line || " ") + "</code></div>";
      }).join("");
    } else {
      codeBox.hidden = true;
    }

    const challenge=document.createElement("div");
    challenge.className="dm-predict";
    host.append(challenge);
    const ask=document.createElement("button");
    ask.className="vbtn"; ask.textContent="预测下一步"; ask.dataset.act="predict";
    host.querySelector(".dm-ctrl").insertBefore(ask,progBox);
    const plain=f=>{const el=document.createElement("div");el.innerHTML=f.msg||"";return el.textContent.trim()};
    function predict(at){
      stop();show(at>=frames.length-1?0:at);
      const current=i,correct=plain(frames[i+1]);
      const opts=[correct,...[...new Set(frames.map(plain))].filter(s=>s&&s!==correct).slice(0,2)];
      opts.push(...opts.splice(0,Math.floor(Math.random()*opts.length)));
      challenge.textContent="下一步将发生什么？";
      opts.forEach(text=>{
        const b=document.createElement("button"); b.className="vbtn";b.textContent=text;
        b.onclick=()=>{
          const ok=text===correct,p=SITE_DATA.problems.find(q=>q.id===host.closest(".p-card")?.dataset.pid);
          if(p&&window.reviewRecord)window.reviewRecord("demo:"+p.id+":"+current,p.title+" · 预测第 "+(current+2)+" 步",ok,false,correct);
          stop();show(current+1);challenge.textContent=ok?"答对了，观察这一帧的变化。":"看看这一帧的变化和解释，再试一次。";
        };
        challenge.append(b);
      });
    }
    ask.onclick=()=>predict(i);
    function show(n) {
      challenge.replaceChildren();
      if (n < 0) n = 0;
      if (n > frames.length - 1) n = frames.length - 1;
      i = n;
      var f = frames[i];
      syncRow(rowBox, f.row);
      syncGrid(gridBox, f.grid);
      syncTree(treeBox, f.tree);
      syncGraph(graphBox, f.graph);
      syncHuf(hufBox, f.huf);
      for (var j = 0; j < lanes.length; j++) {
        syncLane(lanes[j], f.lanes ? f.lanes[j] : null);
      }
      if (demo.code && demo.code.length) {
        var hl = f.hl || [];
        var rows = codeBox.children;
        for (var c = 0; c < rows.length; c++) {
          rows[c].classList.toggle("is-hl", hl.indexOf(c) >= 0);
        }
      }
      msgBox.innerHTML = f.msg || "";
      outBox.innerHTML = f.out ? "结果：<b>" + esc(f.out) + "</b>" : "";
      progBox.textContent = (i + 1) + " / " + frames.length;
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      playBtn.textContent = "▶ 播放";
    }

    function play() {
      if (timer) { stop(); return; }
      if (i >= frames.length - 1) show(0);
      playBtn.textContent = "❚❚ 暂停";
      timer = setInterval(function () {
        if (i >= frames.length - 1) { stop(); return; }
        show(i + 1);
      }, 950);
    }

    host.querySelector('[data-act="play"]').addEventListener("click", play);
    host.querySelector('[data-act="next"]').addEventListener("click", function () { stop(); show(i + 1); });
    host.querySelector('[data-act="prev"]').addEventListener("click", function () { stop(); show(i - 1); });
    host.querySelector('[data-act="reset"]').addEventListener("click", function () {
      stop();
      host.__dm = null;
      mount(host, key);   // 重建，保证方块状态干净
    });

    show(0);
    host.__dm = { stop: stop, predict: predict };
  }

  function unmount(host) {
    if (host.__dm && host.__dm.stop) host.__dm.stop();
    host.__dm = null;
    host.innerHTML = "";
  }

  /* ================= 各题演示 ================= */

  /* 1. 括号匹配（id105） */
  BUILDERS.bracket = function () {
    var str = "([{}])", s = str.split(""), frames = [];
    var stack = [], uid = 0;
    function row(cur, markIdx, mark) {
      return {
        label: "表达式",
        items: s.map(function (v, j) {
          return { id: "c" + j, v: v, mark: (markIdx === j ? mark : (j === cur ? "cur" : (j < cur ? "dim" : ""))) };
        })
      };
    }
    function lane() { return [{ type: "stack", label: "栈", items: stack.slice() }]; }

    frames.push({ row: row(-1), lanes: lane(), msg: "从左往右扫描表达式，左括号压栈、右括号弹栈比对。" });
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if ("([{".indexOf(ch) >= 0) {
        stack.push({ id: "e" + (uid++), v: ch });
        frames.push({ row: row(i), lanes: lane(), msg: "遇到左括号 <b>" + ch + "</b> → 压栈" });
      } else {
        var top = stack.pop();
        var ok = (ch === ")" && top && top.v === "(") || (ch === "]" && top && top.v === "[") || (ch === "}" && top && top.v === "{");
        frames.push({
          row: row(i, i, ok ? "ok" : "bad"), lanes: lane(),
          msg: ok ? ("遇到 <b>" + ch + "</b> → 弹出栈顶 <b>" + top.v + "</b>，类型匹配 ✓")
                  : ("遇到 <b>" + ch + "</b>，但栈顶是 <b>" + (top ? top.v : "空") + "</b> ✗")
        });
      }
    }
    frames.push({ row: row(s.length), lanes: lane(), msg: "扫描结束且栈为空 → 匹配成功，输出 <b>ok</b>", out: "ok" });
    return { title: "括号匹配：遇左压栈，遇右弹栈比对", frames: frames };
  };

  /* 2. 数制转换（id109）：整数用栈，小数用队列 */
  BUILDERS.radix = function () {
    var n = 13, frames = [], stack = [], uid = 0;
    function lane() { return [{ type: "stack", label: "余数栈（低位→高位）", items: stack.slice() }]; }
    frames.push({ lanes: lane(), msg: "把十进制 <b>13</b> 转成二进制：不断除 2，余数压栈。" });
    var cur = n;
    while (cur > 0) {
      var q = Math.floor(cur / 2), r = cur % 2;
      stack.push({ id: "r" + (uid++), v: String(r) });
      frames.push({ lanes: lane(), msg: "<b>" + cur + " ÷ 2 = " + q + "</b> 余 <b>" + r + "</b> → 余数压栈" });
      cur = q;
    }
    var out = "";
    while (stack.length) {
      var top = stack.pop();
      out += top.v;
      frames.push({ lanes: lane(), msg: "商已为 0 → 开始弹出：栈顶 <b>" + top.v + "</b> 接到结果末尾", out: out });
    }
    frames.push({ lanes: lane(), msg: "栈空 → 结果 <b>" + out + "</b>。低位先进栈，弹出时正好高位在前。", out: out });
    return { title: "数制转换：整数部分用栈（逆序取余）", frames: frames };
  };

  /* 3. 表达式求值（id106_）：OPTR / OPND 双栈 */
  BUILDERS.expr = function () {
    var frames = [], optr = [], opnd = [], uid = 0;
    function snap() {
      return [
        { type: "stack", label: "OPND 操作数栈", items: opnd.slice() },
        { type: "stack", label: "OPTR 运算符栈", items: optr.slice() }
      ];
    }
    function push(arr, v) { arr.push({ id: "x" + (uid++), v: String(v) }); }

    frames.push({ lanes: snap(), msg: "求 <b>3 + 5 × 2</b>：数字进 OPND，运算符进 OPTR，按优先级决定是否先算。" });
    push(opnd, 3);
    frames.push({ lanes: snap(), msg: "读入数字 <b>3</b> → 压入 OPND" });
    push(optr, "+");
    frames.push({ lanes: snap(), msg: "读入 <b>+</b>，OPTR 为空 → 直接压栈" });
    push(opnd, 5);
    frames.push({ lanes: snap(), msg: "读入数字 <b>5</b> → 压入 OPND" });
    push(optr, "*");
    frames.push({ lanes: snap(), msg: "读入 <b>*</b>，与栈顶 <b>+</b> 比较：乘法优先级更高 → 压栈，先不算" });
    push(opnd, 2);
    frames.push({ lanes: snap(), msg: "读入数字 <b>2</b> → 压入 OPND" });
    optr.pop(); opnd.pop(); opnd.pop();
    push(opnd, 10);
    frames.push({ lanes: snap(), msg: "表达式结束 → 弹 <b>*</b>，弹出 5 和 2，算 <b>5 × 2 = 10</b> 压回 OPND" });
    optr.pop(); opnd.pop(); opnd.pop();
    push(opnd, 13);
    frames.push({ lanes: snap(), msg: "继续弹 <b>+</b>，算 <b>3 + 10 = 13</b> 压回 OPND" });
    frames.push({ lanes: snap(), msg: "OPTR 空、OPND 只剩一个数 → 表达式的值就是它", out: "13" });
    return { title: "表达式求值：运算符栈 + 操作数栈", frames: frames };
  };

  /* 4. 组队列（id110） */
  BUILDERS.group = function () {
    var frames = [], uid = 0;
    var main = [];          // 主队列：只存组号
    var g = { 1: [], 2: [], 3: [] };
    var seq = [
      { v: "101", grp: 1 }, { v: "201", grp: 2 }, { v: "102", grp: 1 },
      { v: "301", grp: 3 }, { v: "202", grp: 2 }
    ];
    function snap() {
      return [
        { type: "queue", label: "主队列（组号）", items: main.slice() },
        { type: "queue", label: "第 1 组", items: g[1].slice() },
        { type: "queue", label: "第 2 组", items: g[2].slice() },
        { type: "queue", label: "第 3 组", items: g[3].slice() }
      ];
    }
    frames.push({ lanes: snap(), msg: "组队列：主队列只记「组的出现顺序」，真正的元素放在各组的辅队列里。" });

    seq.forEach(function (it) {
      var exists = g[it.grp].length > 0;
      g[it.grp].push({ id: "e" + (uid++), v: it.v });
      var note = "";
      if (!exists) {
        main.push({ id: "m" + it.grp, v: "G" + it.grp });
        note = "组 G" + it.grp + " 是第一次出现 → 组号也进主队列。";
      } else {
        note = "组 G" + it.grp + " 已经在主队列里 → 直接排到本组队尾。";
      }
      frames.push({ lanes: snap(), msg: "<b>ENQUEUE " + it.v + "</b>（属于 G" + it.grp + "）：" + note });
    });

    var out = [];
    for (var step = 0; step < 5; step++) {
      var headId = parseInt(String(main[0].v).replace("G", ""), 10);
      var gone = g[headId].shift();
      out.push(gone.v);
      var extra = "";
      if (!g[headId].length) {
        main.shift();
        extra = " G" + headId + " 已空 → 组号从主队列移除。";
      }
      frames.push({
        lanes: snap(),
        msg: "<b>DEQUEUE</b>：主队头是 G" + headId + "，取它的队头 <b>" + gone.v + "</b> 出队。" + extra,
        out: out.join(" ")
      });
    }
    frames.push({ lanes: snap(), msg: "全部出队完成。同一组的元素始终连在一起，组之间按首次出现顺序。", out: out.join(" ") });
    return { title: "组队列：主队列记顺序 + 每组一个辅队列", frames: frames, layout: "column" };
  };

  /* 5. 银行排队 VIP（id136） */
  BUILDERS.bank = function () {
    var frames = [], uid = 0;
    var q = [
      { id: "c" + (uid++), v: "A" },
      { id: "c" + (uid++), v: "B" },
      { id: "c" + (uid++), v: "C" },
      { id: "c" + (uid++), v: "D" }
    ];
    var w = { 1: [], 2: [], 3: [] };
    function snap() {
      return [
        { type: "queue", label: "等待队列", items: q.slice() },
        { type: "queue", label: "窗口 W1", items: w[1].slice() },
        { type: "queue", label: "窗口 W2", items: w[2].slice() },
        { type: "queue", label: "窗口 W3（VIP）", items: w[3].slice() }
      ];
    }
    function take(idx) { return q.splice(idx, 1)[0]; }

    frames.push({ lanes: snap(), msg: "4 位客户排队：A、B、C 是普通客户，D 是 VIP；3 个窗口空闲，W3 是 VIP 窗口。" });

    var b = take(1); w[3] = [b];
    frames.push({ lanes: snap(), msg: "队列里有 VIP <b>B</b> 且 VIP 窗口空闲 → <b>B 直接插队</b>进 W3（办理 5 分钟）" });

    var a = take(0); w[1] = [a];
    frames.push({ lanes: snap(), msg: "W1 接队头 <b>A</b>（3 分钟）" });

    var c = take(0); w[2] = [c];
    frames.push({ lanes: snap(), msg: "W2 接队头 <b>C</b>（2 分钟）" });

    w[2] = [];
    frames.push({ lanes: snap(), msg: "t = 2：<b>C</b> 办完，W2 空闲" });

    w[1] = [];
    frames.push({ lanes: snap(), msg: "t = 3：<b>A</b> 办完，W1 空闲" });

    var d = take(0); w[3] = [d];
    frames.push({ lanes: snap(), msg: "t = 5：<b>B</b> 办完 → 剩 VIP <b>D</b> 进 W3（1 分钟）" });

    w[3] = [];
    frames.push({ lanes: snap(), msg: "t = 6：<b>D</b> 办完，所有人处理完毕，最后完成时间 6 分钟", out: "6 分钟" });

    frames.push({ lanes: snap(), msg: "这题的关键：多窗口要取编号最小的空闲窗口；VIP 窗口空闲且队列里有 VIP 时才允许插队。", out: "6 分钟" });
    return { title: "银行排队：单队列 + 多窗口 + VIP 插队", frames: frames, layout: "column" };
  };

  /* 6. 迷宫求解（id140_1）：栈模拟 DFS */
  BUILDERS.maze = function () {
    var n = 5;
    var walls = [
      0, 0, 0, 0, 0,
      0, 1, 1, 0, 1,
      0, 0, 0, 0, 0,
      1, 1, 1, 1, 0,
      0, 0, 0, 0, 0
    ];
    var dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // 右下左上
    var frames = [], path = [0], visited = { 0: 1 }, uid = 0;
    var stackItems = [{ id: "p0", v: "(0,0)" }];

    function snap(cur) {
      return {
        grid: { n: n, walls: walls, path: path.slice(), cur: cur, start: 0, end: n * n - 1 },
        lanes: [{ type: "stack", label: "路径栈", items: stackItems.slice(-5) }]
      };
    }
    frames.push({
      grid: snap(0).grid, lanes: snap(0).lanes,
      msg: "起点 (0,0)，终点 (4,4)。用栈保存路径：能走就压栈，走不通就弹栈回溯。"
    });

    var guard = 0;
    while (path.length && guard++ < 60) {
      var cur = path[path.length - 1];
      if (cur === n * n - 1) break;
      var r = Math.floor(cur / n), c = cur % n, moved = false;
      for (var d = 0; d < 4; d++) {
        var nr = r + dirs[d][0], nc = c + dirs[d][1];
        if (nr < 0 || nc < 0 || nr >= n || nc >= n) continue;
        var ni = nr * n + nc;
        if (walls[ni] || visited[ni]) continue;
        visited[ni] = 1;
        path.push(ni);
        stackItems.push({ id: "p" + (uid++), v: "(" + nr + "," + nc + ")" });
        var s1 = snap(ni);
        frames.push({ grid: s1.grid, lanes: s1.lanes, msg: "向前走到 <b>(" + nr + "," + nc + ")</b> → 坐标压栈" });
        moved = true;
        break;
      }
      if (!moved) {
        path.pop(); stackItems.pop();
        var s2 = snap(path.length ? path[path.length - 1] : cur);
        frames.push({ grid: s2.grid, lanes: s2.lanes, msg: "<b>(" + r + "," + c + ")</b> 四个方向都不通 → 弹栈，回溯" });
      }
    }
    var s3 = snap(n * n - 1);
    frames.push({ grid: s3.grid, lanes: s3.lanes, msg: "栈顶到达终点 (4,4) → 找到一条路径，栈里就是从起点到终点的路线。", out: "找到路径" });
    return { title: "迷宫求解：栈模拟 DFS，走不通就回溯", frames: frames };
  };

  /* 7. 约瑟夫环（id76）：循环链表 / 队列模拟 */
  BUILDERS.joseph = function () {
    var n = 6, k = 3, frames = [], uid = 0;
    var q = [];
    for (var i = 1; i <= n; i++) q.push({ id: "j" + (uid++), v: String(i) });
    function snap() { return [{ type: "queue", label: "队列（队头在左，等价于环上的顺序）", items: q.slice() }]; }
    var out = [];

    frames.push({
      lanes: snap(), hl: [0, 1, 2, 3, 4, 5, 6],
      msg: "建环：head 是头结点，循环结束后 <b>tail->next = head</b> 让尾指针指回头结点。下面用队列模拟这个环（S=1，从 1 号开始报数，K=3），出队再入队就等于在环上往后走一步。"
    });

    var guard = 0;
    while (q.length > 1 && guard++ < 40) {
      for (var s = 1; s < k; s++) {
        var moved = q.shift();
        q.push(moved);
        frames.push({
          lanes: snap(), hl: [10, 11],
          msg: "报数 <b>" + s + "</b>：<b>" + moved.v + "</b> 出队再接回队尾 —— 对应 <b>pre = cur; cur = cur->next;</b> 往后走一个结点"
        });
      }
      var gone = q.shift();
      out.push(gone.v);
      frames.push({
        lanes: snap(), hl: [13, 14, 15],
        msg: "报到 <b>" + k + "</b> → <b>" + gone.v + "</b> 出列：先输出它，再用 <b>pre->next = cur->next</b> 绕过它，最后 delete 释放",
        out: out.join(" → ")
      });
    }

    frames.push({
      lanes: snap(), hl: [17],
      msg: "只剩 1 人 → 跳出 <b>while (n > 1)</b>，单独输出幸存者 <b>" + (q[0] ? q[0].v : "?") + "</b>，不用再删。",
      out: out.join(" → ")
    });
    return { title: "约瑟夫环：循环链表（下方用队列模拟同一过程）", frames: frames, code: JOSEPH_CODE };
  };

  /* 8. 数组存储的二叉树（id154） */
  BUILDERS.tree = function () {
    var arr = [0, "A", "B", "C", "D", "E", 0, "G"]; // 下标 0 不用，0 表示空
    var N = arr.length - 1, order = [];
    (function walk(i) {
      if (i > N || isEmptyCell(arr[i])) return;
      order.push(i);
      walk(i * 2);
      walk(i * 2 + 1);
    })(1);

    // 数组行：值 + 下标
    function rowItems(cur) {
      var items = [];
      for (var i = 1; i <= N; i++) {
        items.push({
          id: "a" + i,
          v: isEmptyCell(arr[i]) ? "0" : arr[i],
          sub: String(i),
          mark: i === cur ? "cur" : (isEmptyCell(arr[i]) ? "dim" : "")
        });
      }
      return { label: "数组", items: items };
    }

    var frames = [], visited = [], out = "";
    frames.push({
      tree: { arr: arr, cur: -1, visited: [] }, row: rowItems(-1),
      msg: "数组存二叉树：下标 <b>1</b> 是根，<b>i</b> 的左孩子 <b>2i</b>、右孩子 <b>2i+1</b>，值为 0 表示空。"
    });
    order.forEach(function (i) {
      visited.push(i);
      // 和 C++ 的 if (printed++ > 0) 同构：不是第一个才补空格
      out += (out ? " " : "") + arr[i];
      frames.push({
        tree: { arr: arr, cur: i, visited: visited.slice() }, row: rowItems(i),
        msg: "先访问下标 <b>" + i + "</b> 的结点 <b>" + arr[i] + "</b> → 再走左孩子 2×" + i + "=" + (i * 2) + "，最后走右孩子 2×" + i + "+1=" + (i * 2 + 1),
        out: out
      });
    });
    frames.push({
      tree: { arr: arr, cur: -1, visited: visited.slice() }, row: rowItems(-1),
      msg: "先序遍历结束（根 → 左 → 右）。", out: out
    });
    return { title: "数组存储的二叉树：先序遍历", frames: frames };
  };

  /* 9. 哈夫曼树：构建与编码（id158 / id159） */
  BUILDERS.huffman = function () {
    var W = [15, 4, 4, 3, 2], CH = ["A", "B", "C", "D", "E"];
    var n = W.length, N = 2 * n - 1, k, j;

    // 先空跑一遍建出最终树：拿到最终树高（所有帧共用同一个坐标基准，
    // 树才会「往上长」而不会整体缩放），同时按中序给叶子分配槽位
    // —— 这样「逻辑上的左孩子」在画面上也在左边，0/1 标记才不会看着反
    var baseH = 0, leafSlot = {};
    (function () {
      var nd = [], a = [], t = n, i;
      for (i = 0; i <= 2 * n; i++) nd[i] = null;
      for (i = 1; i <= n; i++) { nd[i] = { w: W[i - 1], l: 0, r: 0 }; a.push(i); }
      while (a.length > 1) {
        a.sort(function (x, y) { return nd[x].w !== nd[y].w ? nd[x].w - nd[y].w : x - y; });
        var p = a[0], q = a[1], u = ++t;
        nd[u] = { w: nd[p].w + nd[q].w, l: p, r: q };
        a.splice(0, 2);
        a.push(u);
      }
      var slotN = 0;
      (function walk(u) {
        if (u <= n) { leafSlot[u] = slotN++; return 0; }
        var h = Math.max(walk(nd[u].l), walk(nd[u].r)) + 1;
        return h;
      })(a[0]);
      baseH = (function hh(u) {
        if (u <= n) return 0;
        return Math.max(hh(nd[u].l), hh(nd[u].r)) + 1;
      })(a[0]);
    })();

    var nodes = [], cand = [];
    for (k = 0; k <= N; k++) nodes[k] = null;
    for (k = 1; k <= n; k++) {
      nodes[k] = { w: W[k - 1], leaf: true, ch: CH[k - 1] };
      cand.push(k);
    }

    function cmp(a, b) { return nodes[a].w !== nodes[b].w ? nodes[a].w - nodes[b].w : a - b; }
    function snap() {
      var o = [null];
      for (var q = 1; q <= N; q++) {
        var d = nodes[q];
        o[q] = d ? { w: d.w, leaf: !!d.leaf, ch: d.ch, l: d.l, r: d.r } : null;
      }
      return o;
    }
    function candRow(hot) {
      return {
        label: "待合并",
        items: cand.slice().sort(cmp).map(function (u) {
          return { id: "c" + u, v: String(nodes[u].w), mark: hot && hot.indexOf(u) >= 0 ? "ok" : "" };
        })
      };
    }

    var frames = [];
    frames.push({
      huf: { nodes: snap(), n: n, baseH: baseH, slot: leafSlot }, row: candRow(null),
      msg: "把每个权值看成一棵只有根结点的树（它们都是叶子）。规则：每次挑<b>权值最小的两棵</b>合并成一棵新的。"
    });

    var tot = n, gi = 0;
    while (cand.length > 1) {
      cand.sort(cmp);
      var x = cand[0], y = cand[1];
      var u = ++tot;
      nodes[u] = { w: nodes[x].w + nodes[y].w, l: x, r: y };
      cand.splice(0, 2);
      cand.push(u);
      gi++;
      frames.push({
        huf: { nodes: snap(), n: n, baseH: baseH, slot: leafSlot, cur: u }, row: candRow([x, y]),
        msg: "第 " + gi + " 次合并：最小的 <b>" + nodes[x].w + "</b> 与 <b>" + nodes[y].w +
          "</b> → 新结点 <b>" + nodes[u].w + "</b>（两者之和）。权值小的那个当左孩子，所以左孩子一定 ≤ 右孩子。"
      });
    }

    var root = cand[0];

    // 求编码：根到叶子的路径，左 0 右 1
    var codes = {};
    (function walk(u, s) {
      if (u <= n) { codes[u] = s || "0"; return; }
      walk(nodes[u].l, s + "0");
      walk(nodes[u].r, s + "1");
    })(root, "");

    frames.push({
      huf: { nodes: snap(), n: n, baseH: baseH, slot: leafSlot, cur: root, codes: codes }, row: null,
      msg: "候选只剩一个，它就是根——哈夫曼树建好了。接下来求编码：<b>从根往叶子走，左转记 0、右转记 1</b>，走出的 01 串就是编码。"
    });

    function pathTo(target) {
      var res = null;
      (function go(u, acc, bits) {
        if (res) return;
        acc = acc.concat([u]);
        if (u === target) { res = { path: acc, bits: bits }; return; }
        if (u <= n) return;
        go(nodes[u].l, acc, bits + "0");
        go(nodes[u].r, acc, bits + "1");
      })(root, [], "");
      return res || { path: [], bits: "" };
    }

    for (k = 1; k <= n; k++) {
      var pr = pathTo(k);
      frames.push({
        huf: { nodes: snap(), n: n, baseH: baseH, slot: leafSlot, cur: k, path: pr.path, codes: k === n ? codes : null },
        msg: "字符 <b>" + CH[k - 1] + "</b>（权值 " + W[k - 1] + "）：沿路径走 " +
          (pr.bits || "（空）") + " → 编码 <b>" + codes[k] + "</b>"
      });
    }

    frames.push({
      huf: { nodes: snap(), n: n, baseH: baseH, slot: leafSlot, codes: codes }, row: null,
      msg: "全部编码完成。注意权值 <b>15</b> 只需要 1 位，而权值 <b>2</b> 要 3 位——用得越多编码越短，这正是哈夫曼编码能压缩的原因。",
      out: "15-1   4-010   4-011   3-001   2-000"
    });

    return { title: "哈夫曼树：每次合并最小的两棵子树", frames: frames };
  };

  /* 10. 哈夫曼解码（id159）：逐位走树 */
  function buildHuffFinal(W, CH) {
    var n = W.length, N = 2 * n - 1, k;
    var nodes = [], cand = [];
    for (k = 0; k <= N; k++) nodes[k] = null;
    for (k = 1; k <= n; k++) {
      nodes[k] = { w: W[k - 1], leaf: true, ch: CH[k - 1] };
      cand.push(k);
    }
    var tot = n;
    while (cand.length > 1) {
      cand.sort(function (a, b) { return nodes[a].w !== nodes[b].w ? nodes[a].w - nodes[b].w : a - b; });
      var x = cand[0], y = cand[1], u = ++tot;
      nodes[u] = { w: nodes[x].w + nodes[y].w, l: x, r: y };
      cand.splice(0, 2);
      cand.push(u);
    }
    var root = cand[0], hc = {};
    (function H(u) {
      if (hc[u] !== undefined) return hc[u];
      if (u <= n) return (hc[u] = 0);
      return (hc[u] = Math.max(H(nodes[u].l), H(nodes[u].r)) + 1);
    })(root);
    // 叶子按中序分配槽位：逻辑左 = 视觉左
    var slot = {}, sn = 0;
    (function S(u) {
      if (u <= n) { slot[u] = sn++; return; }
      S(nodes[u].l);
      S(nodes[u].r);
    })(root);
    return { nodes: nodes, root: root, n: n, baseH: hc[root], slot: slot };
  }

  BUILDERS.huffdec = function () {
    var W = [15, 4, 4, 3, 2], CH = ["A", "B", "C", "D", "E"];
    var m = buildHuffFinal(W, CH);
    var nodes = m.nodes, root = m.root, n = m.n;
    var S = "10100001001";
    var frames = [], ans = "";

    function strRow(cur) {
      return {
        label: "编码串",
        items: S.split("").map(function (v, j) {
          return { id: "s" + j, v: v, mark: j === cur ? "cur" : (j < cur ? "dim" : "") };
        })
      };
    }
    function tree(cur, path) {
      return { nodes: nodes, n: n, baseH: m.baseH, slot: m.slot, cur: cur, path: path || [] };
    }

    frames.push({
      huf: tree(root, [root]), row: strRow(-1),
      msg: "解码是编码的逆过程：<b>指针从根出发</b>，读 0 走左、读 1 走右。一旦踩到叶子，就输出那个字符，然后把指针拨回根，接着读下一位。"
    });

    var p = root, curPath = [root];
    for (var i = 0; i < S.length; i++) {
      var c = S[i];
      p = (c === "0") ? nodes[p].l : nodes[p].r;
      curPath = curPath.concat([p]);
      var isLeaf = p <= n;
      if (isLeaf) {
        ans += CH[p - 1];
        frames.push({
          huf: tree(p, curPath), row: strRow(i),
          msg: "第 " + (i + 1) + " 位是 <b>" + c + "</b> → 走到叶子 <b>" + CH[p - 1] +
            "</b>，输出字符，指针立即回根。",
          out: ans
        });
        p = root;
        curPath = [root];
      } else {
        frames.push({
          huf: tree(p, curPath), row: strRow(i),
          msg: "第 " + (i + 1) + " 位是 <b>" + c + "</b> → 沿边往下走一层，还没到叶子（当前结点权值 " +
            nodes[p].w + "），继续读下一位。",
          out: ans
        });
      }
    }

    frames.push({
      huf: tree(root, [root]), row: strRow(S.length), out: ans,
      msg: "读完 11 位、指针刚好回到根 → 解码成功，结果 <b>" + ans + "</b>。如果最后指针停在半路上，就说明编码不完整，要输出 <b>error</b>。"
    });

    // 非法编码的三种情况
    var bad = [
      ["2", "出现非 0/1 的字符", "第 1 位是 2，既不是 0 也不是 1 → 直接报错"],
      ["00000101100", "这条能走到一半，但结尾停在内部结点", "前半段解出 ED，但最后几位只走了半条路径，没落在叶子上 → 编码不完整"],
      ["0", "只读了一位就走完", "0 从根走到内部结点就结束了，没到叶子 → 不能当编码用"]
    ];
    bad.forEach(function (b, idx) {
      frames.push({
        huf: tree(root, [root]), row: {
          label: "非法编码",
          items: b[0].split("").map(function (v, j) { return { id: "b" + idx + "_" + j, v: v }; })
        },
        msg: "<b>" + b[0] + "</b>：" + b[2] + " → 输出 <b>error</b>（已经解出的字符也要丢弃，不能只输出一半）",
        out: "error"
      });
    });

    return { title: "哈夫曼解码：指针在树上逐位下走", frames: frames };
  };

  /* 11. 建邻接矩阵 + 度数（id209） */
  BUILDERS.graphbuild = function () {
    var n = 5;
    var pos = [[150, 46], [56, 118], [244, 118], [150, 192], [258, 226]];
    var labels = ["A", "B", "C", "D", "E"];
    var edges = [[0, 1], [0, 2], [1, 3], [2, 3], [0, 3]];
    var names = ["A-B", "A-C", "B-D", "C-D", "A-D"];

    function zero() {
      var m = [], i, j;
      for (i = 0; i < n; i++) { m.push([]); for (j = 0; j < n; j++) m[i].push(0); }
      return m;
    }
    var adj = zero();
    var frames = [];

    function push(opt) {
      var m = [], i;
      for (i = 0; i < n; i++) m.push(adj[i].slice());
      frames.push({
        graph: {
          n: n, pos: pos, labels: labels, edges: edges, adj: m,
          cur: opt.cur === undefined ? -1 : opt.cur,
          curEdge: opt.curEdge === undefined ? -1 : opt.curEdge
        },
        msg: opt.msg,
        out: opt.out || "",
        hl: opt.hl
      });
    }

    push({ msg: "5 个顶点 <b>A~E</b>，先把矩阵 5×5 全部清 0。多组数据最容易漏这一步，上一组的 1 会留下来。" });

    edges.forEach(function (e, k) {
      adj[e[0]][e[1]] = 1;
      adj[e[1]][e[0]] = 1;   // 无向图必须对称
      push({
        curEdge: k, cur: -1, hl: [0, 1],
        msg: "读入边 <b>" + names[k] + "</b> → 无向图要写<b>两格</b>：<code>adj[" + labels[e[0]] + "][" +
          labels[e[1]] + "]</code> 和 <code>adj[" + labels[e[1]] + "][" + labels[e[0]] + "]</code> 都置 1。",
        out: "已读 " + (k + 1) + " / " + edges.length + " 条边"
      });
    });

    push({
      msg: "5 条边读完。检查办法：<b>无向图的矩阵一定沿主对角线对称</b>；如果不对称，说明有一条边只写了一格。",
      out: "矩阵构建完成"
    });

    push({
      msg: "行和就是度：A 这一行有 3 个 1 → 度 3；B、C 各 2；D 是 3。E 这一行全 0 → 度 0。",
      out: "A:3  B:2  C:2  D:3  E:0"
    });

    push({
      cur: 4,
      msg: "E 的度是 0 → <b>孤立点</b>：它没有任何边，题目要求单独列出来，而且<b>不输出度数那一行</b>。",
      out: "孤立点：E"
    });

    return {
      title: "邻接矩阵：一条边点亮两格，行和读度",
      frames: frames,
      code: [
        "memset(adj, 0, sizeof(adj));        // 先清 0",
        "cin >> u >> v;                      // 读一条边",
        "adj[u][v] = 1;",
        "if (type == 'U') adj[v][u] = 1;     // 无向图对称写两格",
        "deg[i] = Σ adj[i][j];               // 行和 = 度"
      ]
    };
  };

  /* 12. DFS 遍历（id203） */
  BUILDERS.graphdfs = function () {
    var n = 6;
    var pos = [[150, 40], [52, 108], [248, 108], [58, 186], [242, 186], [150, 228]];
    var edges = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [3, 5]];

    var adj = [], i, j;
    for (i = 0; i < n; i++) { adj.push([]); for (j = 0; j < n; j++) adj[i].push(0); }
    edges.forEach(function (e) { adj[e[0]][e[1]] = 1; adj[e[1]][e[0]] = 1; });

    var frames = [];
    var visited = [];
    var stack = [];
    var walked = [];

    function push(opt) {
      var m = [], k;
      for (k = 0; k < n; k++) m.push(adj[k].slice());
      frames.push({
        graph: {
          n: n, pos: pos, edges: edges, adj: m,
          cur: opt.cur === undefined ? -1 : opt.cur,
          curEdge: opt.curEdge === undefined ? -1 : opt.curEdge,
          onEdges: walked.slice(),
          visited: visited.slice()
        },
        lanes: [{
          type: "stack", label: "递归栈（系统栈）",
          items: stack.map(function (v) { return { id: "g" + v, v: v, mark: v === opt.cur ? "cur" : "ok" }; })
        }],
        msg: opt.msg,
        out: visited.length ? visited.join(" ") : "",
        hl: opt.hl
      });
    }

    push({
      msg: "6 个顶点，题面规定<b>从 0 号出发</b>。矩阵第 0 行里为 1 的列，就是 0 的邻居——扫这一行就知道下一步能去哪。",
      hl: [3, 4]
    });

    visited.push(0); stack.push(0);
    push({ cur: 0, hl: [0, 1, 2], msg: "进入 <code>dfs(0)</code>：<b>先标记</b> vis[0]，再输出 0。标记是为了防止绕回来又走一遍。" });

    visited.push(1); stack.push(1); walked.push(0);
    push({ cur: 1, curEdge: 0, hl: [3, 4, 5], msg: "扫第 0 行：1 没访问过 → 递归 <code>dfs(1)</code>。" });

    visited.push(3); stack.push(3); walked.push(2);
    push({ cur: 3, curEdge: 2, hl: [3, 4, 5], msg: "扫第 1 行：0 访问过了、3 没访问 → <code>dfs(3)</code>。" });

    visited.push(4); stack.push(4); walked.push(4);
    push({ cur: 4, curEdge: 4, hl: [3, 4, 5], msg: "扫第 3 行：1 跳过，4 没访问 → <code>dfs(4)</code>。" });

    visited.push(2); stack.push(2); walked.push(3);
    push({ cur: 2, curEdge: 3, hl: [3, 4, 5], msg: "扫第 4 行：2 没访问 → <code>dfs(2)</code>。到这里已经走到最深处了。" });

    stack.pop();
    push({ cur: 4, hl: [6], msg: "扫第 2 行：0 和 4 都访问过了，<b>没有路可走</b> → 函数返回，栈顶弹出 2，回到 4。" });

    stack.pop();
    push({ cur: 3, hl: [6], msg: "回到 4：它的邻居 2、3 都访问过 → 继续返回，栈顶弹出 4，回到 3。" });

    visited.push(5); stack.push(5); walked.push(5);
    push({ cur: 5, curEdge: 5, hl: [3, 4, 5], msg: "回到 3：刚才还有 5 没访问 → <code>dfs(5)</code>。" });

    stack.pop(); stack.pop(); stack.pop();
    push({ cur: -1, hl: [6], msg: "5 的邻居 3 已访问 → 返回；3、1、0 依次检查完，栈清空，遍历结束。" });

    push({
      cur: -1, hl: [],
      msg: "最终序列 <b>0 1 3 4 2 5</b>。DFS 就是「<b>一条路走到黑，撞墙再回头</b>」；橙色边是真正走过的树枝边。"
    });

    return {
      title: "DFS：从 0 出发，一路到底再回退",
      frames: frames,
      code: [
        "void dfs(int u) {",
        "    vis[u] = true;              // 先标记，防止绕圈",
        "    cout << u << ' ';",
        "    for (int v = 0; v < n; ++v) // 扫矩阵第 u 行",
        "        if (g[u][v] && !vis[v])",
        "            dfs(v);             // 有路就往下走",
        "}                               // 没路了才返回上一层"
      ]
    };
  };

  /* 13. Prim 最小生成树（id216） */
  var MST_L = ["v1", "v2", "v3", "v4", "v5", "v6"];
  var MST_P = [[150, 42], [58, 110], [242, 110], [242, 186], [58, 186], [150, 232]];
  var MST_E = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 4], [2, 3], [2, 4], [2, 5], [3, 5], [4, 5]];
  var MST_W = [6, 1, 5, 5, 3, 5, 6, 4, 2, 6];

  function mstAdj() {
    var INF = 1e9, m = [], i, j;
    for (i = 0; i < 6; i++) { m.push([]); for (j = 0; j < 6; j++) m[i].push(i === j ? 0 : INF); }
    MST_E.forEach(function (e, k) {
      if (MST_W[k] < m[e[0]][e[1]]) { m[e[0]][e[1]] = MST_W[k]; m[e[1]][e[0]] = MST_W[k]; }
    });
    return m;
  }
  function mstEdgeIdx(u, v) {
    for (var k = 0; k < MST_E.length; k++)
      if ((MST_E[k][0] === u && MST_E[k][1] === v) || (MST_E[k][0] === v && MST_E[k][1] === u)) return k;
    return -1;
  }

  BUILDERS.graphprim = function () {
    var INF = 1e9, n = 6;
    var adj = mstAdj();
    var inTree = [], low = adj[0].slice(), pv = [], treeEdges = [], sum = 0, k;
    for (k = 0; k < n; k++) { inTree.push(false); pv.push(0); }
    inTree[0] = true; low[0] = 0;

    var frames = [];
    function push(opt) {
      var vis = [];
      for (var t = 0; t < n; t++) if (inTree[t]) vis.push(t);
      frames.push({
        graph: {
          n: n, pos: MST_P, labels: MST_L, edges: MST_E, weights: MST_W, hideMatrix: true,
          visited: vis, cur: opt.cur === undefined ? -1 : opt.cur,
          curEdge: opt.curEdge === undefined ? -1 : opt.curEdge,
          onEdges: treeEdges.slice()
        },
        row: {
          label: "lowcost",
          items: MST_L.map(function (ch, i2) {
            var val = inTree[i2] ? "—" : (low[i2] >= INF / 2 ? "∞" : String(low[i2]));
            return {
              id: "lc" + i2, v: val,
              sub: inTree[i2] ? "已入树" : MST_L[pv[i2]],
              mark: i2 === opt.cur ? "cur" : (inTree[i2] ? "ok" : "")
            };
          })
        },
        msg: opt.msg, out: "sum = " + sum, hl: opt.hl
      });
    }

    push({ cur: -1, hl: [0, 1], msg: "从 <b>v1</b> 出发：集合里只有 v1，lowcost 就是 v1 到各点的边权，没有边记 <b>∞</b>。" });

    for (var step = 0; step < n - 1; step++) {
      var pick = -1, best = INF;
      for (k = 0; k < n; k++) if (!inTree[k] && low[k] < best) { best = low[k]; pick = k; }
      if (pick < 0) break;
      var ei = mstEdgeIdx(pv[pick], pick);
      treeEdges.push(ei); sum += best;
      inTree[pick] = true; low[pick] = 0;
      push({
        cur: pick, curEdge: ei, hl: [2, 3],
        msg: "挑 lowcost 最小的 <b>" + MST_L[pick] + "</b>（" + best + "），把边 <b>" +
          MST_L[pv[pick]] + "-" + MST_L[pick] + "</b> 收进生成树。"
      });

      var changed = [];
      for (k = 0; k < n; k++) {
        if (!inTree[k] && adj[pick][k] < low[k]) { low[k] = adj[pick][k]; pv[k] = pick; changed.push(MST_L[k]); }
      }
      if (step < n - 2) {
        push({
          cur: -1, hl: [4, 5],
          msg: changed.length
            ? "用新入树的 <b>" + MST_L[pick] + "</b> 更新集合外各点：" + changed.join("、") +
              " 找到了更短的接边，lowcost 和父亲都改掉。"
            : "用 <b>" + MST_L[pick] + "</b> 更新：没有更短的边。<b>相等也不更新</b>——所以 v4 的父结点先保持 v1，等 v6 进来才被换成 v6。"
        });
      }
    }

    push({
      cur: -1, hl: [],
      msg: "6 个点各入树一次，共 <b>n-1 = 5</b> 条边，总权值 <b>" + sum + "</b>。Prim 是「从一个点开始，每次拉最近的一个点进来」。"
    });

    return {
      title: "Prim：每次拉最近的一个点进树",
      frames: frames,
      code: [
        "for (cnt = 1; cnt < n; ++cnt) {",
        "    k = argmin{ lowcost[j] : j 不在树里 };   // 挑最近的",
        "    sum += lowcost[k]; inTree[k] = true;    // 收进树",
        "    for (j) if (adj[k][j] < lowcost[j]) {   // 用新点更新",
        "        lowcost[j] = adj[k][j]; adjvex[j] = k;",
        "    }",
        "}"
      ]
    };
  };

  /* 14. Kruskal 最小生成树（id217） */
  BUILDERS.graphkruskal = function () {
    var n = 6;
    var order = [];
    for (var k = 0; k < MST_E.length; k++) order.push(k);
    order.sort(function (a, b) { return MST_W[a] !== MST_W[b] ? MST_W[a] - MST_W[b] : a - b; });

    var par = [], i;
    for (i = 0; i < n; i++) par.push(i);
    function find(x) { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }

    var chosen = [], bad = [], sum = 0, seen = [];
    var frames = [];

    function push(opt) {
      var items = order.map(function (e, pos) {
        var mark = "";
        if (chosen.indexOf(e) >= 0) mark = "ok";
        else if (bad.indexOf(e) >= 0) mark = "bad";
        else if (pos === opt.pointer) mark = "cur";
        return {
          id: "se" + e,
          v: MST_L[MST_E[e][0]] + "-" + MST_L[MST_E[e][1]],
          sub: String(MST_W[e]),
          mark: mark
        };
      });
      frames.push({
        graph: {
          n: n, pos: MST_P, labels: MST_L, edges: MST_E, weights: MST_W, hideMatrix: true,
          cur: -1, curEdge: opt.curEdge === undefined ? -1 : opt.curEdge,
          onEdges: chosen.slice(), badEdges: bad.slice()
        },
        row: { label: "所有边按权值排序", items: items },
        msg: opt.msg, out: "sum = " + sum + "  已选 " + chosen.length + "/5"
      });
    }

    push({
      msg: "先把 10 条边按权值<b>从小到大</b>排好（同权按输入先后）。Kruskal 只做一件事：从头往下试，<b>不成环就要</b>。",
      pointer: -1
    });

    for (var t = 0; t < order.length; t++) {
      var e = order[t], u = MST_E[e][0], v = MST_E[e][1], w = MST_W[e];
      var ru = find(u), rv = find(v);
      if (ru !== rv) {
        par[ru] = rv; chosen.push(e); sum += w;
        push({
          curEdge: e, pointer: t,
          msg: "边 <b>" + MST_L[u] + "-" + MST_L[v] + "</b>（" + w + "）：两端还不在同一个集合 → <b>选中</b>，并查集合并。"
        });
      } else {
        bad.push(e);
        push({
          curEdge: e, pointer: t,
          msg: "边 <b>" + MST_L[u] + "-" + MST_L[v] + "</b>（" + w + "）：两端已经连通，<b>选它必然成环</b> → 直接丢弃。"
        });
      }
      if (chosen.length === n - 1) break;
    }

    push({
      curEdge: -1, pointer: -1,
      msg: "已经选够 <b>n-1 = 5</b> 条边，后面不用再看了。总权值 <b>" + sum + "</b>。Kruskal 是「从小到大挑边，只要不成环就收」。"
    });

    return {
      title: "Kruskal：从小到大挑边，不成环就收",
      frames: frames,
      code: [
        "sort(edges by w);                    // 按权值升序",
        "for (i = 0; i < n; ++i) pa[i] = i;    // 并查集初始化",
        "for (auto &e : edges) {",
        "    ru = find(e.u); rv = find(e.v);",
        "    if (ru == rv) continue;           // 已连通 → 会成环，跳过",
        "    pa[ru] = rv; sum += e.w;          // 选中并合并",
        "    if (++cnt == n - 1) break;",
        "}"
      ]
    };
  };

  /* 15. Dijkstra 单源最短路径（id218） */
  var DIJ_L = ["v1", "v2", "v3", "v4", "v5"];
  var DIJ_P = [[150, 40], [248, 108], [102, 108], [248, 202], [102, 202]];
  var DIJ_E = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [3, 4]];
  var DIJ_W = [7, 1, 2, 3, 9, 1];

  function dijEdgeIdx(u, v) {
    for (var k = 0; k < DIJ_E.length; k++)
      if ((DIJ_E[k][0] === u && DIJ_E[k][1] === v) || (DIJ_E[k][0] === v && DIJ_E[k][1] === u)) return k;
    return -1;
  }
  function dijW(u, v) {
    var k = dijEdgeIdx(u, v);
    return k < 0 ? -1 : DIJ_W[k];
  }

  BUILDERS.graphdijkstra = function () {
    var INF = 1e9, n = 5;
    var dist = [], prev = [], done = [], k;
    for (k = 0; k < n; k++) { dist.push(INF); prev.push(-1); done.push(false); }
    dist[0] = 0;
    for (k = 1; k < n; k++) {
      var w0 = dijW(0, k);
      if (w0 >= 0) { dist[k] = w0; prev[k] = 0; }
    }
    done[0] = true;

    var frames = [], order = [0];
    function push(opt) {
      var vis = [], treeE = [], i;
      for (i = 0; i < n; i++) if (done[i]) vis.push(i);
      for (i = 0; i < n; i++) if (done[i] && prev[i] >= 0) treeE.push(dijEdgeIdx(prev[i], i));
      frames.push({
        graph: {
          n: n, pos: DIJ_P, labels: DIJ_L, edges: DIJ_E, weights: DIJ_W, hideMatrix: true,
          visited: vis, cur: opt.cur === undefined ? -1 : opt.cur,
          curEdge: opt.curEdge === undefined ? -1 : opt.curEdge,
          onEdges: treeE
        },
        row: {
          label: "dist",
          items: DIJ_L.map(function (ch, i2) {
            return {
              id: "dj" + i2,
              v: dist[i2] >= INF / 2 ? "∞" : String(dist[i2]),
              sub: done[i2] ? "已确定" : (prev[i2] < 0 ? "—" : "←" + DIJ_L[prev[i2]]),
              mark: i2 === opt.cur ? "cur" : (done[i2] ? "ok" : "")
            };
          })
        },
        msg: opt.msg,
        out: "确定顺序：" + order.map(function (x) { return DIJ_L[x]; }).join(" → "),
        hl: opt.hl
      });
    }

    push({
      cur: -1, hl: [3, 4],
      msg: "起点 <b>v1</b>：dist 先填直接邻居——v3 是 1、v2 是 7；v4、v5 没有直达边，先记 <b>∞</b>。"
    });

    for (var step = 0; step < n - 1; step++) {
      var pick = -1, best = INF;
      for (k = 0; k < n; k++) if (!done[k] && dist[k] < best) { best = dist[k]; pick = k; }
      if (pick < 0) break;
      done[pick] = true; order.push(pick);
      push({
        cur: pick, hl: [2, 3],
        msg: "未确定的点里 dist 最小的是 <b>" + DIJ_L[pick] + "</b>（" + best +
          "）→ 直接定它：所有边非负，再绕路只会更长，不可能被改小。"
      });

      var changed = [], ei = -1;
      for (k = 0; k < n; k++) {
        var w = dijW(pick, k);
        if (w < 0 || done[k]) continue;
        if (dist[pick] + w < dist[k]) {
          dist[k] = dist[pick] + w; prev[k] = pick;
          changed.push(DIJ_L[k] + " " + dist[k]); ei = dijEdgeIdx(pick, k);
        }
      }
      if (step < n - 2) {
        push({
          cur: -1, curEdge: ei, hl: [4, 5],
          msg: changed.length
            ? "用 <b>" + DIJ_L[pick] + "</b> 松弛邻居：<b>" + changed.join("、") + "</b>。算的是 <code>dist[" +
              DIJ_L[pick] + "] + w</code>，即「到 " + DIJ_L[pick] + " 的路 + 最后一段」，不是那段边的长度。"
            : "用 <b>" + DIJ_L[pick] + "</b> 尝试松弛：没有更短的路，dist 保持不动。"
        });
      }
    }

    push({
      cur: -1, hl: [],
      msg: "全部确定：v1 0、v3 1、v2 3、v4 6、v5 7。注意 <b>v2 一开始是 7（直达），被 v3 松弛成 3</b> —— 绕行反而更短，这正是 Dijkstra 要反复松弛的原因。"
    });

    return {
      title: "Dijkstra：按距离从小到大，一圈圈确定",
      frames: frames,
      code: [
        "dist[s] = 0; done[s] = true;",
        "for (cnt = 1; cnt < n; ++cnt) {",
        "    u = argmin{ dist[j] : !done[j] };   // 挑最近的",
        "    done[u] = true;                     // 它的距离已最终",
        "    for (v) if (!done[v] && dist[u] + w < dist[v])",
        "        dist[v] = dist[u] + w;          // 累加，不是 w",
        "}"
      ]
    };
  };

  /* 17. 距离向量路由（id219，课程拓扑 0~8） */
  var DV_L = ["0", "1", "2", "3", "4", "5", "6", "7", "8"];
  var DV_P = [[26, 130], [78, 54], [150, 54], [222, 54], [274, 130],
              [222, 206], [150, 206], [78, 206], [150, 130]];
  var DV_E = [[0, 1], [0, 7], [1, 2], [1, 7], [2, 3], [2, 5], [2, 8],
              [3, 4], [3, 5], [4, 5], [5, 6], [6, 7], [6, 8], [7, 8]];
  var DV_W = [4, 8, 8, 11, 7, 4, 2, 9, 14, 10, 2, 1, 6, 7];

  function dvEdge(u, v) {
    for (var k = 0; k < DV_E.length; k++)
      if ((DV_E[k][0] === u && DV_E[k][1] === v) ||
          (DV_E[k][0] === v && DV_E[k][1] === u)) return k;
    return -1;
  }

  BUILDERS.graphdv = function () {
    var INF = 1e9;
    var frames = [];
    // 0 号节点距离向量的真实演化（同步 DV 跑出来的值）
    var D = [0, 4, INF, INF, INF, INF, INF, 8, INF];

    function push(opt) {
      var items = [];
      for (var y = 0; y < 9; y++) {
        items.push({
          id: "dv" + y,
          v: D[y] >= INF / 2 ? "∞" : String(D[y]),
          mark: opt.hit && opt.hit.indexOf(y) >= 0 ? "cur" : ""
        });
      }
      frames.push({
        graph: {
          n: 9, pos: DV_P, labels: DV_L, edges: DV_E, weights: DV_W, hideMatrix: true,
          cur: opt.cur === undefined ? -1 : opt.cur,
          curEdge: opt.curEdge === undefined ? -1 : opt.curEdge,
          onEdges: opt.onEdges || []
        },
        row: { label: "D[0]", items: items },
        msg: opt.msg,
        hl: opt.hl
      });
    }

    push({
      onEdges: [0, 1], hl: [0],
      msg: "第 0 轮：节点 <b>0</b> 只知道直连——到 <b>1</b> 是 4、到 <b>7</b> 是 8，其余全是 <b>∞</b>。注意这只是一个节点的表，9 个节点各有一张。"
    });

    D[2] = 12;
    push({
      cur: 1, curEdge: 0, onEdges: [0], hit: [2], hl: [1, 2, 3],
      msg: "第 1 轮：0 收到邻居 <b>1</b> 发来的向量。1 说「我到 2 要 8」，于是 0 算 <code>4 + 8 = 12</code> —— 第一次出现「两跳」的距离。"
    });

    D[6] = 9; D[8] = 15;
    push({
      cur: 7, curEdge: 1, onEdges: [1], hit: [6, 8], hl: [2, 3],
      msg: "再问邻居 <b>7</b>：7 说到 <b>6</b> 要 1、到 <b>8</b> 要 7，于是 <code>8+1=9</code>、<code>8+7=15</code>。第 1 轮结束，表里已经覆盖 4 个目的地。"
    });

    D[3] = 19; D[8] = 14;
    push({
      cur: 1, curEdge: 0, onEdges: [0], hit: [3, 8], hl: [2, 3],
      msg: "第 2 轮：1 自己也在长本事——它现在知道「到 3 要 15」（也是两跳），0 得到 <code>4+15=19</code>；同时 1 说到 8 只要 10，比原来的 15 更短，<b>改成 14</b>。"
    });

    D[5] = 11;
    push({
      cur: 7, curEdge: 1, onEdges: [1], hit: [5], hl: [2, 3],
      msg: "7 说「到 5 要 3」（7→6→5），0 得 <code>8+3=11</code>。第 2 轮结束，只剩 <b>4</b> 还是 ∞。"
    });

    D[4] = 21;
    push({
      cur: 7, curEdge: 1, onEdges: [1], hit: [4], hl: [2, 3],
      msg: "第 3 轮：7 已经知道「到 4 要 13」，0 得 <code>8+13=21</code>。9 个目的地全部有了距离，<b>0→4 走的是 0-7-6-5-4</b>，不是看起来更直的 0-1-2-3-4（那是 28）。"
    });

    push({
      onEdges: [], hl: [4],
      msg: "第 4 轮：全网再交换一遍，<b>没有任何一条记录变短</b> → 收敛，共 3 轮。每个节点都得到这样一张表，任意两点都能查距离和路径。"
    });

    return {
      title: "距离向量：每个节点只问邻居，几轮就收敛",
      wide: true,   // 9 个节点，270px 的默认上限太挤
      frames: frames,
      code: [
        "for (round = 1; ; ++round) {",
        "    nd = D;                                  // ① 快照：整轮用旧表",
        "    for (x) for (y) for (v 是 x 的邻居)        // ② 问邻居",
        "        nd[x][y] = min(nd[x][y], cost[x][v] + D[v][y]);",
        "    if (nd 与 D 完全相同) break;               // ③ 没变化 = 收敛",
        "    D = nd;",
        "}"
      ]
    };
  };

  /* 16. 拓扑排序（id207，顶点编号 0~4） */
  var TOPO_L = ["0", "1", "2", "3", "4"];
  var TOPO_P = [[46, 118], [124, 52], [124, 188], [204, 52], [272, 120]];
  var TOPO_E = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4]];

  BUILDERS.graphtopo = function () {
    var n = 5, k;
    var indeg = [0, 0, 0, 0, 0], done = [false, false, false, false, false];
    var q = [], order = [];
    TOPO_E.forEach(function (e) { indeg[e[1]]++; });
    for (k = 0; k < n; k++) if (indeg[k] === 0) q.push(k);

    var frames = [];
    function push(opt) {
      frames.push({
        graph: {
          n: n, pos: TOPO_P, labels: TOPO_L, edges: TOPO_E, hideMatrix: true, dir: true,
          cur: opt.cur === undefined ? -1 : opt.cur,
          curEdge: -1,
          visited: opt.cut || [],
          onEdges: opt.onEdges || []
        },
        row: {
          label: "入度",
          items: TOPO_L.map(function (ch, i) {
            return {
              id: "tp" + i,
              v: done[i] ? "—" : String(indeg[i]),
              sub: done[i] ? "已输出" : (indeg[i] === 0 ? "可做" : ""),
              mark: i === opt.cur ? "cur" : (done[i] ? "ok" : "")
            };
          })
        },
        msg: opt.msg,
        out: "拓扑序：" + order.map(function (x) { return TOPO_L[x]; }).join(" ")
      });
    }

    push({
      msg: "先算入度：<b>0 号入度 = 0</b>，没有前置；4 号有两个前置。入度 0 的点现在就能做。"
    });

    while (q.length) {
      var u = q.shift();
      order.push(u);
      done[u] = true;
      push({ cur: u, cut: order.slice(), msg: "挑出 <b>" + TOPO_L[u] + "</b>（入度 0 且编号最小），输出。" });

      var outs = [];
      for (k = 0; k < TOPO_E.length; k++) {
        if (TOPO_E[k][0] !== u) continue;
        var v = TOPO_E[k][1];
        outs.push(k);
        if (--indeg[v] === 0) q.push(v);
      }
      if (outs.length) {
        push({
          cur: -1, cut: order.slice(), onEdges: outs,
          msg: "<b>" + TOPO_L[u] + "</b> 做完了，删掉它的 " + outs.length + " 条出边：后继入度各减 1，减到 0 的入队。"
        });
      }
    }

    push({
      cur: -1, cut: order.slice(),
      msg: "队列空、5 个点全部输出 → 图无环。拓扑序 <b>" +
        order.map(function (x) { return TOPO_L[x]; }).join(" → ") + "</b>。若有环，这里只会输出不到 5 个点，就要报 -1。"
    });

    return {
      title: "拓扑排序：入度 0 的先做，做完清掉它的出边",
      frames: frames,
      code: [
        "for (step = 0; step < n; ++step) {",
        "    // ① 扫列找「未输出 且 第 j 列和为 0」的最小 j",
        "    v = first j with (vis[j] == false && 列和 == 0);",
        "    if (v < 0) break;              // 有环",
        "    cout << v << ' ';              // ② 输出",
        "    vis[v] = true;",
        "    for (j) g[v][j] = 0;           // ③ 清行 = 删掉出边",
        "}"
      ]
    };
  };

  /* 17. 关键路径（id220） */
  var AOE_L = ["v1", "v2", "v3", "v4", "v5", "v6"];
  var AOE_P = [[40, 120], [112, 50], [112, 190], [190, 122], [256, 56], [278, 190]];
  var AOE_E = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 5]];
  var AOE_W = [3, 2, 2, 4, 3, 2, 1];

  BUILDERS.graphcritical = function () {
    var n = 6, k, x, y;
    var ve = [0, 0, 0, 0, 0, 0], vl = [0, 0, 0, 0, 0, 0], vlKnown = false, T = 0;
    var indeg = [0, 0, 0, 0, 0, 0], q = [], order = [];
    AOE_E.forEach(function (e) { indeg[e[1]]++; });
    for (k = 0; k < n; k++) if (indeg[k] === 0) q.push(k);

    var frames = [];
    function push(opt) {
      frames.push({
        graph: {
          n: n, pos: AOE_P, labels: AOE_L, edges: AOE_E, weights: AOE_W, hideMatrix: true, dir: true,
          cur: opt.cur === undefined ? -1 : opt.cur,
          curEdge: -1,
          onEdges: opt.onEdges || [],
          visited: opt.mark || []
        },
        row: {
          label: "ve / vl",
          items: AOE_L.map(function (ch, i) {
            return {
              id: "cp" + i,
              v: vlKnown ? ve[i] + " / " + vl[i] : String(ve[i]),
              sub: vlKnown ? (ve[i] === vl[i] ? "关键" : "余量 " + (vl[i] - ve[i])) : "ve",
              mark: i === opt.cur ? "cur" : ""
            };
          })
        },
        msg: opt.msg,
        out: "工期 T = " + T
      });
    }

    push({ msg: "六个事件的 ve 先全记 0。按拓扑序正推：<code>ve[v] = max(ve[v], ve[u] + w)</code>，取 <b>max</b> 因为要等最慢的前驱。" });

    while (q.length) {
      var u = q.shift();
      order.push(u);
      var outs = [];
      for (k = 0; k < AOE_E.length; k++) {
        if (AOE_E[k][0] !== u) continue;
        var v = AOE_E[k][1], w = AOE_W[k];
        outs.push(k);
        if (ve[u] + w > ve[v]) ve[v] = ve[u] + w;
        if (--indeg[v] === 0) q.push(v);
      }
      push({
        cur: u, onEdges: outs,
        msg: "<b>" + AOE_L[u] + "</b> 的 ve = " + ve[u] + " 已确定，用它更新 " + outs.length + " 个后继。"
      });
    }

    T = Math.max.apply(null, ve);
    vlKnown = true;
    for (k = 0; k < n; k++) vl[k] = T;
    push({ msg: "工期 <b>T = ve 的最大值 = " + T + "</b>。逆推起点：所有 vl 先设成 T，再按<b>逆拓扑序</b>往前推 <code>vl[u] = min(vl[u], vl[v] - w)</code>。" });

    for (var idx = n - 1; idx >= 0; idx--) {
      x = order[idx];
      var ins = [];
      for (k = 0; k < AOE_E.length; k++) {
        if (AOE_E[k][0] !== x) continue;
        y = AOE_E[k][1];
        ins.push(k);
        if (vl[y] - AOE_W[k] < vl[x]) vl[x] = vl[y] - AOE_W[k];
      }
      push({
        cur: x, onEdges: ins,
        msg: "倒着看 <b>" + AOE_L[x] + "</b>：它必须在后继最早要开工之前完成 → vl = " + vl[x] + "。"
      });
    }

    var crit = [];
    AOE_E.forEach(function (e, i) { if (ve[e[0]] === vl[e[1]] - AOE_W[i]) crit.push(i); });
    push({
      onEdges: crit, mark: [0, 2, 3, 4, 5],
      msg: "逐条算活动的 e = ve[起点]、l = vl[终点] - w，<b>e == l 的 " + crit.length +
        " 条就是关键活动</b>（余量 0）。串起来 v1→v3→v4→v5→v6，长度 " + T + " = 工期。"
    });

    return {
      title: "关键路径：正推 ve，逆推 vl，余量 0 就是关键",
      frames: frames,
      code: [
        "// ① 拓扑序正推 ve（取 max，等最慢前驱）",
        "for (u in 拓扑序)",
        "    for (u->v) ve[v] = max(ve[v], ve[u] + w);",
        "// ② 逆拓扑序倒推 vl（取 min，别拖累后继）",
        "for (u in 逆拓扑序)",
        "    for (u->v) vl[u] = min(vl[u], vl[v] - w);",
        "// ③ e = ve[u]，l = vl[v] - w，e == l 即关键活动"
      ]
    };
  };

  // 第七章：每帧复制当前状态，支持任意回退。代码栏为精简逻辑。
  function searchDemo(id, title, lines, run) {
    BUILDERS["search" + id] = function () {
      const frames = [];
      function step(line, msg, label, values, cur, out, opts = {}) {
        const items = values.map((v, i) => ({
          v, sub: opts.sub ? opts.sub[i] : String(i),
          mark: i === cur ? (opts.hit ? "ok" : "cur") :
            opts.dim && opts.dim(i) ? "dim" : ""
        }));
        frames.push({row:{label, items}, msg, hl:[line], out,
          tree:opts.tree && {zeroBased:true,arr:[0,...opts.tree],cur:cur+1,visited:[]}});
      }
      run(step);
      return {title:title+" · 关键伪代码", frames, code:lines.match(/(?:[^|]|\|\|)+/g)};
    };
  }

  searchDemo(246,"顺序查找 · 重复值与未命中","for (int j=0; j<n; ++j)|  if (arr[j]==searchKey) { cout << j+1; break; }|  else if (j==n-1) cout << \"error\";", s=>{
    const a=[8,3,5,3];
    for(const x of [3,7]){
      for(let j=0;j<a.length;j++){
        const hit=a[j]===x, end=j===a.length-1;
        s(hit?1:end?2:0,hit?"立即退出内层循环，保留第一次命中的位置。":end?"最后一项仍不相等，查找失败。":"当前值 "+a[j]+" 与目标不同，继续向右。","查 "+x,a,j,hit?String(j+1):end?"error":"",{hit,dim:i=>i<j});
        if(hit) break;
      }
    }
  });
  searchDemo(247,"折半查找 · 下标从 0 开始","while (low <= high) mid = low + (high-low)/2;|if (arr[mid]==key) return mid+1;|if (arr[mid]<key) low=mid+1;|else high=mid-1;|// low > high：error",s=>{
    const a=[2,5,8,11,14,17,20];
    for(const x of [14,13]){
      let l=0,r=a.length-1;
      const draw=(k,msg,m,out)=>s(k,msg,"查 "+x+" · ["+l+", "+r+"]",a,m,out,{hit:k===1,dim:i=>i<l||i>r});
      while(l<=r){
        const m=(l+r)>>1;
        draw(0,"取中点 mid = "+m+"，读到 "+a[m]+"。",m);
        if(a[m]===x){draw(1,"命中，位置等于下标加一。",m,m+1);break;}
        if(a[m]<x){l=m+1;draw(2,"中点偏小，排除它及左侧所有数。",-1);}
        else {r=m-1;draw(3,"中点偏大，排除它及右侧所有数。",-1);}
      }
      if(l>r)draw(4,"左右边界交错，候选区间为空。",-1,"error");
    }
  });
  searchDemo(248,"分块查找 · 目标 7，每块 3 项","++searchCount; if (indexTable[i]>=target) break;|startPos=blockIdx*blockSize+1;|++searchCount; if (mainTable[i]==target) foundPos=i;|cout << foundPos << '-' << searchCount;",s=>{
    const a=[3,1,4,9,7,6,12,10,11], opts={sub:a.map((_,i)=>i+1),dim:i=>i<3||i>5};
    s(0,"第一块最大值 4 小于 7，整块跳过。","块最大值",[4,9,12],0,"比较 1 次");
    s(0,"9 ≥ 7，锁定块号 1。","块最大值",[4,9,12],1,"比较 2 次");
    s(1,"主表从 1 编号，范围是 1×3+1 到 2×3。","主表",a,-1,"比较 2 次",opts);
    s(2,"块内无序，即使 9 大于 7 也要继续。","主表",a,3,"比较 3 次",opts);
    s(2,"位置 5 命中，块内又比较了两次。","主表",a,4,"比较 4 次",{...opts,hit:true});
    s(3,"按位置、总比较次数的顺序输出。","主表",a,4,"5-4",{...opts,hit:true});
  });

  // 图上的编号是层序数组下标；空槽只在数组中显示。
  function branch(s,a){
    return (line,msg,i,out,label="层序")=>s(line,msg,label,a.map(v=>v||"·"),i,out,{tree:a,dim:j=>!a[j]});
  }
  searchDemo(249,"BST 插入 · 依次读入 8、4、12，再插入 6","if (!root) return new TreeNode(x);|if (x < root->val) root->left=insert(root->left,x);|else root->right=insert(root->right,x);|preorder(root);",s=>{
    const a=[], draw=branch(s,a);
    for(const x of [8,4,12,6]){
      let i=0;
      while(a[i]){
        const left=x<a[i];
        draw(left?1:2,x+(left?" 小于 ":" 大于 ")+a[i]+(left?"，转左。":"，转右。"),i);
        i=2*i+(left?1:2);
      }
      while(a.length<i)a.push(0);
      a[i]=x;draw(0,"遇到空指针，挂上新结点 "+x+"。",i);
      if(x===12||x===6)draw(3,"根、左、右依次输出，注意 12 在左子树之后。",0,x===12?"8 4 12":"8 4 6 12");
    }
  });
  searchDemo(250,"BST 查找 · 中序为 4 6 8 12","if (!root) return -1;|if (root->val==x) return count+1;|return search(x<root->val ? root->left : root->right,x,count+1);",s=>{
    const a=[8,4,12,0,6],draw=branch(s,a);
    for(const x of [6,5]){
      let i=0,c=0;
      while(a[i]){
        c++;
        const hit=x===a[i],left=x<a[i];
        draw(hit?1:2,"第 "+c+" 次比较，"+(hit?"相等，返回次数。":left?"目标更小，向左。":"目标更大，向右。"),i,hit?String(c):"","查 "+x);
        if(hit) break;
        i=2*i+(left?1:2);
      }
      if(!a[i])draw(0,"6 的左孩子为空，空指针不参与比较。",-1,"-1","查 "+x);
    }
  });
  searchDemo(251,"BST 删除 · 用中序后继替换 8","succ=root->right;|while (succ->left) { parent=succ; succ=succ->left; }|root->val=succ->val;|parent->left=succ->right; delete succ;|midorder(root);",s=>{
    const a=[8,4,12,0,6,10,14],d=branch(s,a);
    d(0,"8 有两个孩子，从右子树根 12 出发。",2);
    d(1,"向左走到 10，它是大于 8 的最小值。",5);
    a[0]=10;d(2,"只复制值，暂时有两个 10。",0);
    a[5]=0;d(3,"后继的父结点是 12。把它的左指针接到后继的右孩子（此处为空），再释放旧后继。",2);
    d(4,"中序仍然递增。原版另有传参问题，删除叶子或单孩子结点时应使用指针引用。",0,"4 6 10 12 14");
  });

  for(const head of [true,false]){
    searchDemo(head?252:253,(head?"头插":"尾插")+" · 12、23、34 对 11 取余均为 1",
      "h=key%11;|"+(head?"p->next=hashTable[h]; hashTable[h]=p;":"// 空桶直接挂入，否则 tail->next=p;")+"|++count; if (curr->data==key) return h;|curr=curr->next;|// 失败：输出 error 并补插",s=>{
      const a=[];
      const draw=(k,msg,i,out)=>s(k,msg,"桶 1 →",[...a,"∅"],i,out,{sub:[...a.map((_,j)=>j+1),"空"],hit:!!out&&k===2});
      function add(x){
        if(head)a.unshift(x);else a.push(x);
        draw(1,x+" 成为链"+(head?"首":"尾")+"，下方数字为链内位置。",head?0:a.length-1);
      }
      draw(0,"12 % 11 = 1，桶内还没有结点。",0);
      add(12);add(23);
      for(const x of [34,34]){
        let i=0;
        for(;i<a.length;i++){
          const hit=a[i]===x;
          draw(2,"查 34，第 "+(i+1)+" 次比较"+(hit?"命中。输出桶号和次数。":"未命中。"),i,hit?"1 "+(i+1):"");
          if(hit)break;
          draw(3,"沿 next 移到下一个位置。",i+1);
        }
        if(i===a.length){draw(4,"走到空指针，本次查询失败，随后插入 34。",i,"error");add(x);}
      }
    });
  }
  for(const quad of [false,true]){
    searchDemo(quad?258:254,(quad?"二次":"线性")+"探测 · 表长 11，依次插入 10、21、32",
      "base = key % 11;|"+(quad?"pos = (base ± j*j + m) % m;":"pos = (base+c) % m;")+"|// 插入遇空：写入 key|// 查询相等：输出 1、次数、pos+1|// 查询遇空：输出 0、次数",s=>{
      const a=Array(11).fill("·");
      for(const [x,insert] of [[10,true],[21,true],[32,true],[32,false],[43,false]]){
        const label=(insert?"插入 ":"查找 ")+x;
        for(let c=0;c<a.length;c++){
          const j=Math.ceil(c/2), delta=quad?(c%2?1:-1)*j*j:c;
          const i=((x%11+delta)%11+11)%11;
          const draw=(k,msg,out)=>s(k,msg,label,a,i,out,{hit:k===2||k===3});
          draw(c?1:0,"第 "+(c+1)+" 次探测，从基址 10 偏移 "+delta+"，落在槽 "+i+"。"+(a[i]!=="·"&&a[i]!==x?"发生冲突，继续探测。":""));
          if(a[i]===x){draw(3,"命中，输出位置要加 1。","1 "+(c+1)+" "+(i+1));break;}
          if(a[i]==="·"){
            if(insert){a[i]=x;draw(2,"把 "+x+" 写入空槽 "+i+"。");}
            else draw(4,"空槽也算一次比较，到此停止。","0 "+(c+1));
            break;
          }
        }
      }
    });
  }
  searchDemo(255,"平衡因子 · 后序回传高度","if (idx>=n || tree[idx]=='0') return 0;|lh=postOrder(2*idx+1);|rh=postOrder(2*idx+2);|bf=lh-rh;|return max(lh,rh)+1;",s=>{
    const a=["A","B","C",0,"D"],d=branch(s,a),out=[];
    function visit(i){
      if(!a[i])return 0;
      d(1,"进入 "+a[i]+"，先求左子树高度。",i,out.join(" · "));
      const l=visit(2*i+1);
      d(2,"左高为 "+l+"，再求右高。",i,out.join(" · "));
      const r=visit(2*i+2),h=Math.max(l,r)+1;
      out.push(a[i]+" "+(l-r));
      d(3,"平衡因子 = "+l+" − "+r+" = "+(l-r)+"。",i,out.join(" · "));
      d(4,"向上返回高度 "+h+"，父结点用这个值继续计算。",i,out.join(" · "));
      return h;
    }
    d(0,"空槽和越界位置高度都是 0。",3);visit(0);
  });
  searchDemo(256,"Trie · 插入 a、an、as，查询前缀 a","if (nxt[c]==-1) createNode(ch);|cur=nxt[c];|tr[cur].isEnd=true;|levelOrder();|st.push_back(cur);|if (tr[id].isEnd) ++cnt;",s=>{
    const a=["根"], draw=branch(s,a);
    for(const [i,ch] of [[1,"a"],[3,"n"],[4,"s"]]){
      if(i>1)draw(1,"插入 a"+ch+"，已有的 a 可以复用。",1);
      while(a.length<i)a.push(0);
      a[i]=ch;draw(0,"新增字符 "+ch+"。图中连线表示前缀关系。",i);
      a[i]+="*";draw(2,"星号表示完整单词的结尾。",i);
    }
    draw(3,"按层、按字母顺序输出，跳过虚根。",0,"ans");
    draw(4,"沿 a 到达前缀末端，把该结点本身压栈。",1);
    [1,4,3].forEach((i,j)=>draw(5,["a 本身就是单词。依次压入 n 和 s。","栈后进先出，先取 s，得到 as。","再取 n，得到 an。栈已空。"][j],i,String(j+1)));
  });
  searchDemo(257,"二分求 √2 · 显示值经过舍入","++count; mid=(left+right)/2.0;|diff=mid*mid-y;|if (fabs(diff)<0.00001) break;|if (diff<0) left=mid;|else right=mid;",s=>{
    let l=0,r=2;
    for(let n=1;n<=60;n++){
      const m=(l+r)/2,d=m*m-2,ok=Math.abs(d)<1e-5;
      s(ok?2:d<0?3:4,"mid² − 2 = "+d.toPrecision(5)+"，"+(ok?"绝对误差达标，保留三位小数。":d<0?"平方偏小，下轮左端取 mid。":"平方偏大，下轮右端取 mid。"),"第 "+n+" 次",[l,m,r].map(v=>v.toFixed(7)),1,ok?n+" "+m.toFixed(3):"",{sub:["left","mid","right"],hit:ok});
      if(ok)break;
      if(d<0)l=m;else r=m;
    }
  });
  searchDemo(265,"先序判断 · 普通 BST 失败后尝试镜像","while (i<=r && pre[i]<root) ++i;|if (j!=r+1) return false;|isMirror=true; post.clear();|while (i<=r && pre[i]>=root) ++i;|build(l+1,i-1); build(i,r);|post.push_back(root);",s=>{
    const a=[8,10,9,5],d=(k,msg,i,out)=>s(k,msg,"先序",a,i,out);
    d(0,"根为 8，10 已经大于根，普通 BST 的左段为空。",1);
    d(1,"右段 10、9、5 中混入了 5，普通规则失败。",3);
    d(2,"清空后序结果，改用镜像规则。",0);
    d(3,"10、9 均 ≥ 8，归入左段。5 单独在右段。",3);
    d(4,"递归处理 10、9。9 小于 10，是镜像树的右孩子。",2,"9");
    d(5,"子树结束，追加根 10。",1,"9 10");
    d(4,"右段只有叶子 5。",3,"9 10 5");
    d(5,"两段都合法，最后追加整棵树的根。",0,"YES · 9 10 5 8");
  });
  searchDemo(271,"逆散列 · 灰色为尚未插入的目标槽","h=v%n;|while (occupied[land]) land=(land+1)%n;|if (land==i) pick=minCandidate(pick,v);|occupied[land]=true; ans.push_back(pick);",s=>{
    const a=[10,5,2,7,"·"],used=new Set(),ans=[];
    while(ans.length<4){
      let pick=-1;
      const draw=(k,msg,i)=>s(k,msg,"最终槽表",a,i,ans.join(" "),{dim:j=>!used.has(j),hit:k===3});
      for(let i=0;i<4;i++){
        if(used.has(i))continue;
        let j=a[i]%5;
        draw(0,"尝试 "+a[i]+"，起点为槽 "+j+"。",i);
        while(used.has(j))j=(j+1)%5;
        if(i!==j){draw(1,"会提前落入槽 "+j+"，暂时不能放到槽 "+i+"。",j);continue;}
        if(pick<0||a[i]<a[pick])pick=i;
        draw(2,"落点正确，当前最小可选值为 "+a[pick]+"。",i);
      }
      if(pick<0)break;
      used.add(pick);ans.push(a[pick]);draw(3,"本轮选取 "+a[pick]+"，固定槽 "+pick+"。",pick);
    }
  });
  searchDemo(272,"最近公共祖先 · 先序 8 4 2 6 12","exist.count(u); exist.count(v);|isAncestor(0,n-1,u,v);|isAncestor(0,n-1,v,u);|if (v<root) return findLCA(l+1,i-1,u,v);|if (u<root && root<v) return root;",s=>{
    const d=branch(s,[8,4,12,2,6]);
    d(0,"查询 2 和 6，两个值都在集合中。",0);
    d(1,"在 4 处分叉，2 的子树不含 6。",1);
    d(2,"交换参数检查，6 也不是 2 的祖先。",1);
    d(3,"从根 8 重新出发，两个值均小于 8，只保留先序段 [4,2,6]。",0);
    d(4,"2 < 4 < 6，第一次分叉的结点就是答案。",1,"LCA of 2 and 6 is 4.");
    d(1,"换查 4 和 6，二者都存在，沿共同路径先遇到 4。",1,"4 is an ancestor of 6.");
    d(0,"换查 2 和 9，集合中没有 9，直接结束。",-1,"ERROR: 9 is not found.");
  });
  searchDemo(274,"有序链表 · 依次插入 4、2、6、3","while (cur && cur->val<=val) advance();|if (pre->next) ++changeCount;|newNode->next=cur;|pre->next=newNode;|while (temp && currPos<pos) advance();|// temp 为空输出 error，否则输出值",s=>{
    const a=[];let count=0;
    const d=(k,msg,i,out)=>s(k,msg,"next →",["H",...a,"∅"],i+1,out??("改写 "+count+" 次"),{sub:["头",...a.map((_,j)=>j+1),"空"]});
    for(const x of [4,2,6,3]){
      let i=0;
      while(i<a.length&&a[i]<=x){d(0,"插入 "+x+"，跳过不大于它的 "+a[i]+"。",i);i++;}
      if(i<a.length)count++;
      d(1,"插入 "+x+"，原后继"+(i<a.length?"非空，计一次。":"为空，不计。"),i);
      d(2,"新结点 "+x+" 先指向 "+(a[i]??"空指针")+"。",i);
      a.splice(i,0,x);d(3,"前驱改指向 "+x+"，链表保持有序。",i);
    }
    for(const pos of [3,5]){
      for(let i=0;i<pos-1;i++)d(4,"查第 "+pos+" 项，当前第 "+(i+1)+" 项，再走一步。",i);
      d(5,pos>a.length?"到达空指针，位置越界。":"到达目标位置，读出结点值。",pos-1,a[pos-1]??"error");
    }
  });


  // 第九章 · 排序。每一步保存独立快照以支持回放。
  function sortDemo(id,title,input,code,run){
    BUILDERS["sort"+id]=()=>{
      const frames=[], a=input.slice(), fixed=new Set();
      function step(line,msg,label,active=[],out=""){
        const items=a.map((v,i)=>({v:v===null?"□":String(v),sub:String(i),
          mark:active.includes(i)?"cur":fixed.has(i)?"ok":""}));
        frames.push({row:{label,items},msg,out,hl:[line]});
      }
      run(a,step,fixed);
      return {title,frames,code:code.split("|")};
    };
  }
  sortDemo(275,"简单选择 · 每趟只选一个最小值",[4,2,1,3],
    "min_idx = i|if (a[j] < a[min_idx]) min_idx = j|if (min_idx != i) swap(a[i], a[min_idx])|输出整行",(a,s,done)=>{
    for(let i=0;i<a.length-1;i++){
      let m=i, t="第 "+(i+1)+" 趟";
      s(0,"先假设 "+a[i]+" 最小。绿色位置之后不再参与比较。",t,[i]);
      for(let j=i+1;j<a.length;j++){
        const old=m;
        if(a[j]<a[m])m=j;
        s(1,"比较 "+a[old]+" 和 "+a[j]+"，目前最小的是 "+a[m]+"。先记下标 "+m+"。",t,[old,j]);
      }
      [a[i],a[m]]=[a[m],a[i]];
      s(2,m===i?"最小值已经在位，不交换。":"交换下标 "+i+" 和 "+m+" 的数。",t,[i,m]);
      done.add(i);
      if(i===a.length-2)done.add(i+1);
      s(3,"这一趟结束，打印整行。",t,[],a.join(" "));
    }
  });
  for(const shell of [false,true]){
    sortDemo(shell?277:280,shell?"希尔 · 跨格降序插入":"直接插入 · 向右腾位",
      shell?[2,5,6,3,4,1]:[3,5,2,4],
      (shell?"gap = n/2; 每轮 gap /= 2":"gap = 1")+
      "|key = a[i]; j = i-gap|while (j>=0 && a[j] "+(shell?"<":">")+" key) 右移 gap 格|a[j+gap] = key|"+(shell?"完成全部分组后打印":"每插入一次就打印"),(a,s)=>{
      for(let g=shell?a.length>>1:1;g;g>>=1){
        const t="gap = "+g;
        s(0,shell?"同组元素相隔 "+g+" 格。大数向左，小数向右。":"左边第一个数已经有序，从第二个数开始插入。",t,[0,g]);
        for(let i=g;i<a.length;i++){
          const key=a[i], k="key = "+key;
          let j=i-g;
          a[i]=null;
          s(1,"暂存 "+key+"，方框代表空位。向左看 "+g+" 格。",k,[i,j]);
          while(j>=0 && (shell?a[j]<key:a[j]>key)){
            a[j+g]=a[j];a[j]=null;
            s(2,a[j+g]+(shell?" 小于 ":" 大于 ")+key+"，右移 "+g+" 格。",k,[j,j+g]);
            j-=g;
          }
          a[j+g]=key;
          s(3,(j<0?"已到组首":"左侧的 "+a[j]+" 不需要移动")+"，把 "+key+" 放到下标 "+(j+g)+"。",k,[j+g]);
          if(!shell||i===a.length-1)s(4,shell?"当前间隔的所有组都已排完。":"前 "+(i+1)+" 个数已有序。",t,[],a.join(" "));
        }
      }
    });
  }
  for(const big of [false,true]){
    sortDemo(big?285:281,big?"冒泡 · 逆序对如何消失":"冒泡 · 比较与交换",big?[3,1,2,0]:[2,0,3,1],
      "cnt = 0|比较 a[j] 与 a[j+1]|若左大右小：交换，cnt++|缩短右边界|输出 cnt",(a,s,done)=>{
      let n=0;
      const label=()=>big?"剩余逆序对 "+(5-n):"交换 "+n+" 次";
      s(0,big?"3 的右侧有 3 个更小的数，1 和 2 右侧各有 1 个，共 5 对。":"只统计发生交换的次数。",label());
      for(let i=a.length-1;i>0;i--){
        for(let j=0;j<i;j++){
          let x=a[j],y=a[j+1];
          s(1,x+(x>y?" ＞ ":" ≤ ")+y+(x>y?"，需要交换。":"，跳过，计数不变。"),label(),[j,j+1]);
          if(x>y){
            [a[j],a[j+1]]=[y,x];n++;
            s(2,big?"消去逆序对（"+x+"，"+y+"），其余数对的相对顺序不变。":"两数换位，计数加一。",label(),[j,j+1],"cnt = "+n);
          }
        }
        done.add(i);
        s(3,a[i]+" 已经归位，下一趟不再碰它。",label());
      }
      done.add(0);s(4,big?"逆序对清零，交换总数等于最初的 5 对。":"排序结束，输出实际交换次数。",label(),[],String(n));
    });
  }
  sortDemo(282,"快速排序 · 挖坑与回填",[4,6,1,5,2],
    "pivot = a[L]|从右跳过 ≥ pivot 的数，小数填左坑|从左跳过 ≤ pivot 的数，大数填右坑|a[i] = pivot|记录 (值, 下标+1)，单元素也记录|先排左边，再排右边",(a,s,done)=>{
    const ans=[];
    function q(l,r){
      if(l>r)return;
      let i=l,j=r,p=a[l],t="枢轴 "+p;
      function show(h,m){s(h,m,t,[i,j],ans.join(" → "));}
      if(l<r){
        a[i]=null;
        show(0,"处理下标 ["+l+", "+r+"]，暂存首元素。方框是空位。");
        while(i<j){
          while(i<j&&a[j]>=p)j--;
          if(i<j){a[i]=a[j];a[j]=null;show(1,"从右找到 "+a[i]+" 填入左坑，空位移到右侧。");}
          while(i<j&&a[i]<=p)i++;
          if(i<j){a[j]=a[i];a[i]=null;show(2,"从左找到 "+a[j]+" 填入右坑，空位回到左侧。");}
        }
        a[i]=p;show(3,"指针在下标 "+i+" 相遇，放回 "+p+"。");
      }
      done.add(i);ans.push(p+" "+(i+1));
      show(4,(l===r?"单元素也要记录。":"")+"下标 "+i+" 对应第 "+(i+1)+" 位。");
      if(l<r){s(5,"枢轴已固定，先处理左边，再处理右边，跳过空区间。",t,[],ans.join(" → "));q(l,i-1);q(i+1,r);}
    }
    q(0,a.length-1);s(4,"每一对是值和位置，按记录顺序逐行输出。","完成",[],ans.join(" → "));
  });

  window.DEMOS = { mount: mount, unmount: unmount, has: function (k) { return !!BUILDERS[k]; } };
})();
