/* ==========================================================
   章节知识点 · 可交互示意图
   ----------------------------------------------------------
   每张图 = 内联 SVG（沿用原有坐标，避免文字错位）+ 控制按钮 + 文字反馈。
   CH_VIZ[key] 返回整块 HTML；KVIZ.mountAll() 负责绑定交互。
   颜色全部走 CSS 变量，明暗主题自动适配。
   ========================================================== */
(function () {
  "use strict";

  function marker(id) {
    return '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" ' +
      'markerWidth="7" markerHeight="7" orient="auto">' +
      '<path d="M0,0 L10,5 L0,10 z" style="fill:var(--primary)"/></marker></defs>';
  }

  /* 统一外壳：舞台 + 按钮条 + 反馈行 */
  function shell(key, svg, buttons, cap) {
    return '<div class="kv" data-kv="' + key + '">' +
      '<div class="kv-stage">' + svg + "</div>" +
      (buttons && buttons.length
        ? '<div class="kv-bar">' + buttons.map(function (b) {
            return '<button class="kv-btn" data-act="' + b[0] + '">' + b[1] + "</button>";
          }).join("") + "</div>"
        : "") +
      '<div class="kv-cap">' + cap + "</div></div>";
  }

  var DEFS = {};

  /* =========================================================
     1. 指针：变量 a 与存地址的指针 p
     ========================================================= */
  DEFS.pointer = {
    html: function () {
      var svg = '<svg class="dv" viewBox="0 0 560 180" role="img" aria-label="指针保存的是变量的地址">' +
        marker("kpM1") +
        '<g class="kv-hit" data-node="a">' +
          '<text class="dv-sub" x="95" y="42" text-anchor="middle" font-size="11.5">变量 a（int）</text>' +
          '<rect class="dv-box" x="35" y="54" width="120" height="46" rx="9"/>' +
          '<text class="dv-main" data-val="a" x="95" y="77" text-anchor="middle" dominant-baseline="central" font-size="17" font-weight="700">42</text>' +
          '<text class="dv-sub" x="95" y="121" text-anchor="middle" font-size="10">地址 0x7ffd3a10</text>' +
        "</g>" +
        '<g class="kv-hit" data-node="p">' +
          '<text class="dv-sub" x="425" y="42" text-anchor="middle" font-size="11.5">指针 p（int *）</text>' +
          '<rect class="dv-box" x="340" y="54" width="170" height="46" rx="9"/>' +
          '<text class="dv-acc" x="425" y="77" text-anchor="middle" dominant-baseline="central" font-size="12.5" font-weight="700">0x7ffd3a10</text>' +
          '<text class="dv-sub" x="425" y="121" text-anchor="middle" font-size="10" data-deref>*p 解引用 → 42</text>' +
        "</g>" +
        '<g class="kv-hit" data-arrow="p2a">' +
          '<line class="dv-arrow" x1="336" y1="77" x2="162" y2="77" stroke-width="2" marker-end="url(#kpM1)"/>' +
          '<text class="dv-sub" x="248" y="66" text-anchor="middle" font-size="10">p 里存的是 a 的地址</text>' +
        "</g>" +
        '<text class="dv-main" x="280" y="158" text-anchor="middle" font-size="11.5">指针 = 存「地址」的变量　·　&amp;a 取地址　·　*p 顺着地址取回值</text>' +
        "</svg>";
      return shell("pointer", svg, [
        ["a", "看 a"],
        ["p", "看 p"],
        ["run", "*p = 100"],
        ["reset", "↺"]
      ], "点上面任意一个盒子，或者点按钮看它到底在做什么。");
    },

    mount: function (root) {
      var cap = root.querySelector(".kv-cap");
      var valA = root.querySelector('[data-val="a"]');
      var deref = root.querySelector("[data-deref]");

      function clear() {
        Array.prototype.forEach.call(root.querySelectorAll(".kv-hit"), function (g) {
          g.classList.remove("is-hl", "is-dim");
        });
      }
      function focus(which) {
        clear();
        if (which === "a") {
          root.querySelector('[data-node="a"]').classList.add("is-hl");
          root.querySelector('[data-node="p"]').classList.add("is-dim");
          cap.innerHTML = "a 是普通 int：占 4 字节，值 <b>" + valA.textContent +
            "</b>，地址 0x7ffd3a10。<code>&amp;a</code> 拿到的就是这个地址。";
        } else if (which === "p") {
          root.querySelector('[data-node="p"]').classList.add("is-hl");
          root.querySelector('[data-arrow="p2a"]').classList.add("is-hl");
          cap.innerHTML = "p 是 <code>int*</code>：它自己也占 8 字节，但里面装的不是数字，而是 a 的地址。" +
            "所以「p 指向 a」= <b>p 的值等于 &amp;a</b>。";
        } else if (which === "run") {
          valA.textContent = "100";
          deref.textContent = "*p 解引用 → 100";
          root.querySelector('[data-node="a"]').classList.add("is-hl");
          root.querySelector('[data-arrow="p2a"]').classList.add("is-hl");
          cap.innerHTML = "<code>*p = 100</code> 改的是 <b>p 指向的那个变量（a）</b>，p 自己的值（地址）一点没变。" +
            "如果这时 <code>cout &lt;&lt; a;</code> 会打印 100。";
        } else {
          valA.textContent = "42";
          deref.textContent = "*p 解引用 → 42";
          cap.innerHTML = "复位。<code>a = 42</code>，<code>p = &amp;a</code>。";
        }
      }

      Array.prototype.forEach.call(root.querySelectorAll(".kv-hit"), function (g) {
        g.addEventListener("click", function () {
          var n = g.getAttribute("data-node");
          focus(n || "p");
        });
      });
      Array.prototype.forEach.call(root.querySelectorAll(".kv-btn"), function (b) {
        b.addEventListener("click", function () { focus(b.getAttribute("data-act")); });
      });
    }
  };

  /* =========================================================
     2. 顺序表：插入位置 → 有多少元素要右移
     ========================================================= */
  DEFS.seqlist = {
    html: function () {
      var before = [3, 8, 12, 20, 26];
      var top = "";
      before.forEach(function (v, i) {
        var x = 76 + i * 62;
        top += '<g class="kv-hit" data-pre="' + i + '">' +
          '<rect class="dv-box" x="' + x + '" y="44" width="62" height="36" rx="7"/>' +
          '<text class="dv-main" x="' + (x + 31) + '" y="62" text-anchor="middle" dominant-baseline="central" font-size="13">' + v + "</text>" +
          '<text class="dv-sub" x="' + (x + 31) + '" y="94" text-anchor="middle" font-size="9">' + i + "</text>" +
          "</g>";
      });

      var svg = '<svg class="dv" viewBox="0 0 560 190" role="img" aria-label="顺序表插入需要整体后移">' +
        '<text class="dv-sub" x="62" y="66" text-anchor="end" font-size="10.5">插入前</text>' +
        top +
        '<text class="dv-sub" x="62" y="134" text-anchor="end" font-size="10.5">插入后</text>' +
        '<g data-post-row></g>' +
        '<text class="dv-sub" x="456" y="130" font-size="9.5" fill="currentColor">← 新表长 6</text>' +
        "</svg>";

      var btns = [["1", "位置 1"], ["2", "位置 2"], ["3", "位置 3"], ["4", "位置 4"], ["5", "位置 5"], ["6", "位置 6"]];
      return shell("seqlist", svg, btns, "点上面的位置按钮，看这一次插入要搬动几个元素。");
    },

    mount: function (root) {
      var cap = root.querySelector(".kv-cap");
      var postRow = root.querySelector("[data-post-row]");
      var before = [3, 8, 12, 20, 26];

      function draw(pos) {
        // pos 是 1-based 插入位置：新元素落在下标 pos-1
        var arr = before.slice();
        arr.splice(pos - 1, 0, 15);
        var g = "";
        arr.forEach(function (v, i) {
          var x = 76 + i * 56;
          var isNew = i === pos - 1;
          g += '<g class="kv-cell' + (isNew ? " is-new" : "") + '">' +
            '<rect class="' + (isNew ? "dv-box-acc" : "dv-box") + '" x="' + x + '" y="112" width="56" height="36" rx="7"/>' +
            '<text class="' + (isNew ? "dv-acc" : "dv-main") + '" x="' + (x + 28) + '" y="130" text-anchor="middle" dominant-baseline="central" font-size="13"' +
            (isNew ? ' font-weight="700"' : "") + ">" + v + "</text></g>";
        });
        postRow.innerHTML = g;

        // 上面那一排：从下标 pos-1 起都要右移
        Array.prototype.forEach.call(root.querySelectorAll("[data-pre]"), function (n) {
          var i = +n.getAttribute("data-pre");
          n.classList.toggle("is-move", i >= pos - 1);
        });

        var moves = 6 - pos;
        cap.innerHTML = "在<b>位置 " + pos + "</b>插入 15：新元素落在下标 " + (pos - 1) +
          "，从它开始的 <b>" + moves + "</b> 个元素各右移一格 → 搬移 " + moves +
          " 次。" + (moves === 0 ? "插在表尾，不用搬 —— 最好情况。" : moves >= 4 ? "插在表头，几乎全表都要动 —— 最坏情况 O(n)。" : "");
      }

      Array.prototype.forEach.call(root.querySelectorAll(".kv-btn"), function (b) {
        b.addEventListener("click", function () {
          var act = b.getAttribute("data-act");
          Array.prototype.forEach.call(root.querySelectorAll(".kv-btn"), function (x) {
            x.classList.toggle("is-on", x === b);
          });
          draw(+act);
        });
      });
      draw(3);
      root.querySelector('.kv-btn[data-act="3"]').classList.add("is-on");
    }
  };

  /* =========================================================
     3. 链表：从某个结点出发要走几步
     ========================================================= */
  DEFS.linkedlist = {
    html: function () {
      var vals = [3, 8, 12];
      var nodes = "";
      vals.forEach(function (v, i) {
        var x = 96 + i * 128;
        nodes += '<g class="kv-hit" data-n="' + i + '">' +
          '<rect class="dv-box" x="' + x + '" y="44" width="108" height="38" rx="7"/>' +
          '<line class="dv-line" x1="' + (x + 50) + '" y1="44" x2="' + (x + 50) + '" y2="82"/>' +
          '<text class="dv-main" x="' + (x + 25) + '" y="63" text-anchor="middle" dominant-baseline="central" font-size="13">' + v + "</text>" +
          '<text class="dv-sub" x="' + (x + 79) + '" y="63" text-anchor="middle" dominant-baseline="central" font-size="9">next</text>' +
          "</g>";
      });

      var svg = '<svg class="dv" viewBox="0 0 560 186" role="img" aria-label="链表结点与 next 指针">' +
        marker("kpM2") +
        '<g class="kv-hit" data-n="head">' +
          '<rect class="dv-box-acc" x="14" y="44" width="52" height="38" rx="7"/>' +
          '<text class="dv-acc" x="40" y="63" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700">head</text>' +
        "</g>" + nodes +
        '<g data-a="0"><line class="dv-arrow" x1="66" y1="63" x2="92" y2="63" stroke-width="2" marker-end="url(#kpM2)"/></g>' +
        '<g data-a="1"><line class="dv-arrow" x1="204" y1="63" x2="220" y2="63" stroke-width="2" marker-end="url(#kpM2)"/></g>' +
        '<g data-a="2"><line class="dv-arrow" x1="332" y1="63" x2="348" y2="63" stroke-width="2" marker-end="url(#kpM2)"/></g>' +
        '<g data-a="3"><line class="dv-arrow" x1="460" y1="63" x2="490" y2="63" stroke-width="2" marker-end="url(#kpM2)"/>' +
          '<text class="dv-sub" x="496" y="63" text-anchor="start" dominant-baseline="central" font-size="10">NULL</text></g>' +
        '<text class="dv-main" x="280" y="126" text-anchor="middle" font-size="11.5">插入：① s-&gt;next = p-&gt;next　② p-&gt;next = s</text>' +
        '<text class="dv-sub" x="280" y="152" text-anchor="middle" font-size="10.5">两句顺序不能反，否则 p 后面整条链就丢了</text>' +
        "</svg>";
      return shell("linkedlist", svg, [
        ["walk", "从头走一遍"],
        ["order", "为什么顺序不能反"]
      ], "点任意结点，看从它出发要沿着 next 走几步才到 NULL。");
    },

    mount: function (root) {
      var cap = root.querySelector(".kv-cap");
      var vals = [3, 8, 12];

      function clear() {
        Array.prototype.forEach.call(root.querySelectorAll(".kv-hit"), function (g) {
          g.classList.remove("is-hl", "is-dim");
        });
        Array.prototype.forEach.call(root.querySelectorAll("[data-a]"), function (g) {
          g.classList.remove("is-hl", "is-dim");
        });
      }

      function walk(i) {
        clear();
        var path = [];
        root.querySelectorAll(".kv-hit").forEach(function (g) {
          var n = g.getAttribute("data-n");
          if (n === "head") return;
          var idx = +n;
          if (idx >= i) { g.classList.add("is-hl"); path.push(vals[idx]); }
          else g.classList.add("is-dim");
        });
        Array.prototype.forEach.call(root.querySelectorAll("[data-a]"), function (g) {
          var idx = +g.getAttribute("data-a");
          if (idx >= i) g.classList.add("is-hl");
          else g.classList.add("is-dim");
        });
        cap.innerHTML = "从 <b>" + vals[i] + "</b> 出发：<b>" + path.join(" → ") +
          " → NULL</b>，要走 <b>" + (path.length) + "</b> 步。" +
          "链表不能按下标跳，找第 k 个必须从头一个个走 —— 这就是 O(n)。";
      }

      Array.prototype.forEach.call(root.querySelectorAll('.kv-hit[data-n]'), function (g) {
        g.addEventListener("click", function () {
          var n = g.getAttribute("data-n");
          if (n === "head") {
            walk(0);
            cap.innerHTML = "head 是头结点（哨兵，不存有效数据）。它的 next 指向第一个真正的数据结点 <b>3</b>。";
            return;
          }
          walk(+n);
        });
      });

      Array.prototype.forEach.call(root.querySelectorAll(".kv-btn"), function (b) {
        b.addEventListener("click", function () {
          var act = b.getAttribute("data-act");
          clear();
          if (act === "walk") {
            walk(0);
          } else {
            root.querySelectorAll('[data-n="1"]').forEach(function (g) { g.classList.add("is-hl"); });
            cap.innerHTML = "若先写 <code>p-&gt;next = s;</code>，p 原来指向的后继就<b>没人记着了</b>，" +
              "后半条链直接丢失。所以必须先让新结点接上后半段：<code>s-&gt;next = p-&gt;next;</code>，再改 p。";
          }
        });
      });
    }
  };

  /* =========================================================
     4. 栈与队列：真能 push / pop / enqueue / dequeue
     ========================================================= */
  DEFS.stackqueue = {
    html: function () {
      var svg = '<svg class="dv" viewBox="0 0 560 210" role="img" aria-label="栈与队列的进出方向">' +
        '<text class="dv-main" x="135" y="16" text-anchor="middle" font-size="11.5" font-weight="700">栈 · LIFO</text>' +
        '<g data-st-row></g>' +
        '<text class="dv-sub" x="180" y="44" text-anchor="start" font-size="9.5" data-st-top>← 栈顶</text>' +
        '<text class="dv-sub" x="180" y="176" text-anchor="start" font-size="9.5">← 栈底</text>' +

        '<text class="dv-main" x="425" y="16" text-anchor="middle" font-size="11.5" font-weight="700">队列 · FIFO</text>' +
        '<g data-q-row></g>' +
        '<text class="dv-sub" x="302" y="132" text-anchor="start" font-size="9.5" data-q-head>← 队头（出）</text>' +
        '<text class="dv-sub" x="542" y="132" text-anchor="end" font-size="9.5">队尾（入）→</text>' +
        "</svg>";

      return shell("stackqueue", svg, [
        ["push", "栈 push"],
        ["pop", "栈 pop"],
        ["enq", "队列 enqueue"],
        ["deq", "队列 dequeue"],
        ["reset", "↺"]
      ], "两个结构都是「只能从固定的一端操作」，区别就在进出是不是同一端。");
    },

    mount: function (root) {
      var cap = root.querySelector(".kv-cap");
      var stRow = root.querySelector("[data-st-row]");
      var qRow = root.querySelector("[data-q-row]");
      var stTop = root.querySelector("[data-st-top]");
      var qHead = root.querySelector("[data-q-head]");

      var ST_SLOTS = 5, Q_SLOTS = 5;
      var st, q, stNext, qNext;

      function reset() {
        st = [1, 2, 3];              // 底 → 顶
        q = [1, 2, 3];               // 头 → 尾
        stNext = 4; qNext = 4;
        render();
        cap.innerHTML = "栈里 1/2/3（3 在栈顶），队列里 1/2/3（1 在队头）。点按钮试试。";
      }

      function render() {
        // 栈：底部对齐，元素 0 在最下面一格；空位留在上方
        var g = "";
        for (var s = 0; s < ST_SLOTS; s++) {
          var idx = ST_SLOTS - 1 - s;               // 最下面一格（slot 4）对应元素 0
          var y = 26 + s * 30;
          if (idx < st.length) {
            g += '<g class="kv-cell"><rect class="dv-box" x="97" y="' + y + '" width="76" height="28" rx="6"/>' +
              '<text class="dv-main" x="135" y="' + (y + 14) + '" text-anchor="middle" dominant-baseline="central" font-size="12">' +
              st[idx] + "</text></g>";
          } else {
            g += '<g class="kv-cell is-empty"><rect class="dv-box" x="97" y="' + y +
              '" width="76" height="28" rx="6"/></g>';
          }
        }
        stRow.innerHTML = g;
        // 「栈顶」标签对准最上面那个有元素的格子（空栈时指向最下面一格）
        var topSlot = ST_SLOTS - st.length;
        if (topSlot > ST_SLOTS - 1) topSlot = ST_SLOTS - 1;
        if (topSlot < 0) topSlot = 0;
        stTop.setAttribute("y", 26 + topSlot * 30 + 14);

        // 队列：从左往右填
        var g2 = "";
        for (var k = 0; k < Q_SLOTS; k++) {
          var x = 302 + k * 48;
          if (k < q.length) {
            g2 += '<g class="kv-cell"><rect class="dv-box" x="' + x + '" y="88" width="44" height="28" rx="6"/>' +
              '<text class="dv-main" x="' + (x + 22) + '" y="102" text-anchor="middle" dominant-baseline="central" font-size="12">' +
              q[k] + "</text></g>";
          } else {
            g2 += '<g class="kv-cell is-empty"><rect class="dv-box" x="' + x + '" y="88" width="44" height="28" rx="6" opacity=".28"/></g>';
          }
        }
        qRow.innerHTML = g2;
      }

      function act(a) {
        if (a === "reset") return reset();
        if (a === "push") {
          if (st.length >= ST_SLOTS) { cap.innerHTML = "演示区只有 5 格，已经满了。真实实现里表满要判 <code>overflow</code>。"; return; }
          st.push(stNext++);
          render();
          cap.innerHTML = "<code>push(" + st[st.length - 1] + ")</code>：新元素压到<b>栈顶</b>。栈只在顶端进出，所以最后进来的最先出去。";
          return;
        }
        if (a === "pop") {
          if (!st.length) { cap.innerHTML = "<b>栈空</b>了 —— 真实代码里 pop 之前必须判 <code>isEmpty()</code>，否则取到的是垃圾值。"; return; }
          var v = st.pop();
          render();
          cap.innerHTML = "<code>pop()</code> 弹出栈顶 <b>" + v + "</b>：<b>最后进来的最先出去</b>（LIFO）。注意弹的永远是栈顶那个。";
          return;
        }
        if (a === "enq") {
          if (q.length >= Q_SLOTS) { cap.innerHTML = "队列满。循环队列就是靠 <code>(rear+1)%MAX</code> 来复用空间的。"; return; }
          q.push(qNext++);
          render();
          cap.innerHTML = "<code>enqueue(" + q[q.length - 1] + ")</code>：新元素排到<b>队尾</b>，不影响队头。";
          return;
        }
        if (a === "deq") {
          if (!q.length) { cap.innerHTML = "<b>队空</b>了 —— dequeue 前同样要判空。"; return; }
          var h = q.shift();
          render();
          cap.innerHTML = "<code>dequeue()</code> 队头 <b>" + h + "</b> 出队：<b>最先进来的最先出去</b>（FIFO）。" +
            "注意出的是队头，和栈正好相反。";
        }
      }

      Array.prototype.forEach.call(root.querySelectorAll(".kv-btn"), function (b) {
        b.addEventListener("click", function () { act(b.getAttribute("data-act")); });
      });
      reset();
    }
  };

  /* =========================================================
     5. 树：点结点看 2i / 2i+1 / i/2
     ========================================================= */
  DEFS.tree = {
    html: function () {
      var N = { 1: ["A", 280, 38], 2: ["B", 140, 102], 3: ["C", 420, 102], 4: ["D", 70, 166],
                5: ["E", 210, 166], 6: ["F", 350, 166], 7: ["G", 490, 166] };
      var edges = "";
      [2, 3, 4, 5, 6, 7].forEach(function (i) {
        var p = N[Math.floor(i / 2)], c = N[i];
        edges += '<g data-edge="' + i + '"><line class="dv-line" x1="' + p[1] + '" y1="' + p[2] +
          '" x2="' + c[1] + '" y2="' + c[2] + '"/></g>';
      });
      var nodes = "";
      Object.keys(N).forEach(function (k) {
        var n = N[k];
        var child = (2 * k <= 7) || (2 * k + 1 <= 7);
        nodes += '<g class="kv-hit' + (child ? "" : " kv-leaf") + '" data-i="' + k + '">' +
          '<circle class="dv-box" cx="' + n[1] + '" cy="' + n[2] + '" r="20"/>' +
          '<text class="dv-main" x="' + n[1] + '" y="' + n[2] + '" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="700">' + n[0] + "</text>" +
          '<text class="dv-sub" x="' + n[1] + '" y="' + (n[2] - 27) + '" text-anchor="middle" font-size="9">' + k + "</text>" +
          "</g>";
      });

      var svg = '<svg class="dv" viewBox="0 0 560 200" role="img" aria-label="二叉树的顺序存储下标映射">' +
        edges + nodes +
        "</svg>";
      return shell("tree", svg, [], "点任意结点，看它的孩子、父亲分别落在数组的哪个下标。");
    },

    mount: function (root) {
      var cap = root.querySelector(".kv-cap");
      var NAME = { 1: "A", 2: "B", 3: "C", 4: "D", 5: "E", 6: "F", 7: "G" };

      function clear() {
        Array.prototype.forEach.call(root.querySelectorAll(".kv-hit"), function (g) {
          g.classList.remove("is-hl", "is-dim");
        });
        Array.prototype.forEach.call(root.querySelectorAll("[data-edge]"), function (g) {
          g.classList.remove("is-hl", "is-dim");
        });
      }

      Array.prototype.forEach.call(root.querySelectorAll('[data-i]'), function (g) {
        g.addEventListener("click", function () {
          var i = +g.getAttribute("data-i");
          clear();
          var l = i * 2, r = i * 2 + 1, p = Math.floor(i / 2);
          var rel = [l, r, p].filter(function (x) { return NAME[x]; });
          Array.prototype.forEach.call(root.querySelectorAll("[data-i]"), function (n) {
            var k = +n.getAttribute("data-i");
            if (k === i) n.classList.add("is-hl");
            else if (k === p) n.classList.add("is-parent");
            else if (k === l || k === r) n.classList.add("is-self");
            else n.classList.add("is-dim");
          });
          Array.prototype.forEach.call(root.querySelectorAll("[data-edge]"), function (e) {
            var k = +e.getAttribute("data-edge");
            if (rel.indexOf(k) >= 0) e.classList.add("is-hl");
            else e.classList.add("is-dim");
          });

          var parts = ["结点 <b>" + NAME[i] + "</b>（下标 " + i + "）"];
          if (NAME[l]) parts.push('左孩子 <b class="kv-kid">2×' + i + " = " + l + "</b> → " + NAME[l]);
          else parts.push("左孩子 2×" + i + " = " + l + " 越界 → 空");
          if (NAME[r]) parts.push('右孩子 <b class="kv-kid">2×' + i + "+1 = " + r + "</b> → " + NAME[r]);
          else parts.push("右孩子 2×" + i + "+1 = " + r + " 越界 → 空");
          if (i === 1) parts.push("它没有父亲（是根）");
          else parts.push('父亲 <b class="kv-par">' + i + "/2 = " + p + "</b> → " + NAME[p]);
          cap.innerHTML = parts.join("；") + "。全部是整数运算，不用指针也不用循环。";
        });
      });
    }
  };

  /* =========================================================
     6. KMP：next 数组两套定义对照（右移版 / 课本版）
     ---------------------------------------------------------
     四行同屏：模式串 · lps · next 右移版（next[0]=-1）· next 课本版（next[0]=0）
     点任意一列 → 四行同时高亮，说明里给出两版的取值与换算关系。
     ========================================================= */
  DEFS.kmp = {
    html: function () {
      var s = "ababaca";
      var lps = [0, 0, 1, 2, 3, 0, 1];        // 最长相等前后缀
      var shift = [-1, 0, 0, 1, 2, 3, 0];     // 右移版：next[0]=-1, next[j]=lps[j-1]
      var book = [0, 1, 1, 2, 3, 4, 1];       // 课本版：next[0]=0,  next[j]=lps[j-1]+1

      var X0 = 106, STEP = 60, W = 56;        // X0 + 6*STEP + W = 522，右侧留白 38

      // 生成一行格子；attr 是点击热区标记属性，cls 决定格子配色
      function row(vals, y, h, cls, attr, txtCls, fs, weight) {
        var g = "";
        for (var i = 0; i < s.length; i++) {
          var x = X0 + i * STEP;
          g += '<g class="kv-hit" ' + attr + '="' + i + '">' +
            '<rect class="' + cls + '" x="' + x + '" y="' + y + '" width="' + W + '" height="' + h + '" rx="6"/>' +
            '<text class="' + txtCls + '" x="' + (x + W / 2) + '" y="' + (y + h / 2) + '" text-anchor="middle" ' +
            'dominant-baseline="central" font-size="' + fs + '"' + (weight ? ' font-weight="' + weight + '"' : '') + '>' +
            vals[i] + "</text></g>";
        }
        return g;
      }

      // 行首标签：右对齐到 x=96，避免和格子重叠
      function label(text, y, fs) {
        return '<text class="dv-sub" x="96" y="' + y + '" text-anchor="end" dominant-baseline="central" ' +
          'font-size="' + (fs || 9.5) + '">' + text + "</text>";
      }

      var svg = '<svg class="dv" viewBox="0 0 560 240" role="img" ' +
        'aria-label="next 数组的右移版与课本版对照">' +
        // 1) 模式串
        label("模式串", 40) +
        row(s.split(""), 24, 32, "dv-box", "data-col", "dv-main", 13, 600) +
        // 下标行（不占热区，跟随列高亮）
        (function () {
          var t = "";
          for (var i = 0; i < s.length; i++) {
            t += '<text class="dv-sub kv-idx" data-idx="' + i + '" x="' + (X0 + i * STEP + W / 2) +
              '" y="68" text-anchor="middle" font-size="9">' + i + "</text>";
          }
          return t;
        })() +
        // 2) lps
        label("lps", 94) +
        row(lps, 80, 28, "dv-box-acc", "data-col", "dv-acc", 12, 700) +
        // 3) 右移版
        label("next 右移版", 132) +
        row(shift, 118, 28, "dv-box", "data-col", "dv-main", 12, 600) +
        // 4) 课本版
        label("next 课本版", 170) +
        row(book, 156, 28, "dv-box", "data-col", "dv-main", 12, 600) +
        // 底部两行公式
        '<text class="dv-sub" x="280" y="204" text-anchor="middle" font-size="10">' +
        "右移版：next[0] = -1，next[j] = lps[j-1]（下标 0 起）</text>" +
        '<text class="dv-sub" x="280" y="222" text-anchor="middle" font-size="10">' +
        "课本版：next[0] = 0，next[j] = lps[j-1] + 1（下标 1 起）</text>" +
        "</svg>";

      return shell("kmp", svg,
        [["walk", "▶ 逐位推导"], ["reset", "⟲ 重置"]],
        "点模式串的任意一列：上面四行会一起高亮，下面同时给出 <b>lps</b>、<b>右移版 next</b>、<b>课本版 next</b> 三个值和它们之间的换算。" +
        "点「逐位推导」可以从头到尾自动走一遍。");
    },

    mount: function (root) {
      var cap = root.querySelector(".kv-cap");
      var s = "ababaca";
      var lps = [0, 0, 1, 2, 3, 0, 1];
      var shift = [-1, 0, 0, 1, 2, 3, 0];
      var book = [0, 1, 1, 2, 3, 4, 1];
      var timer = null;

      function clear() {
        Array.prototype.forEach.call(root.querySelectorAll(".kv-hit, [data-idx]"), function (g) {
          g.classList.remove("is-hl", "is-pre", "is-suf", "is-dim");
        });
        Array.prototype.forEach.call(root.querySelectorAll(".kv-btn"), function (b) {
          b.classList.remove("is-on");
        });
      }

      function stop() {
        if (timer) { clearInterval(timer); timer = null; }
      }

      function highlight(j) {
        Array.prototype.forEach.call(root.querySelectorAll("[data-col]"), function (n) {
          if (+n.getAttribute("data-col") === j) n.classList.add("is-hl");
          else n.classList.add("is-dim");
        });
        Array.prototype.forEach.call(root.querySelectorAll("[data-idx]"), function (n) {
          if (+n.getAttribute("data-idx") === j) n.classList.add("is-hl");
          else n.classList.add("is-dim");
        });
      }

      function explain(j) {
        highlight(j);
        var sub = s.slice(0, j + 1);
        var L = lps[j];
        var out = "共 <b>" + (j + 1) + "</b> 个字符 <code>" + sub + "</code>：";

        if (!L) {
          out += "既在开头又在结尾的片段不存在 → <b>lps[" + j + "] = 0</b>。";
        } else {
          var pre = sub.slice(0, L), suf = sub.slice(sub.length - L);
          out += "前缀 <b class=\"kv-pre\">" + pre + "</b> 与后缀 <b class=\"kv-suf\">" + suf +
            "</b> 相同，长度 <b>" + L + "</b> → <b>lps[" + j + "] = " + L + "</b>。";
          if (L * 2 > sub.length) out += "这段前后缀<b>重叠</b>了（同一格上蓝底和绿虚线会叠在一起）。";
        }

        // 右移版：看前一位的 lps
        out += "<br>▸ <b>右移版 next[" + j + "]</b> = ";
        if (j === 0) {
          out += "<b>-1</b>（人工规定的哨兵：让 0 基下标的 <code>j == -1</code> 能当「退无可退」用）。";
        } else {
          out += "lps[" + (j - 1) + "] = <b>" + lps[j - 1] + "</b>，即 <b>" + shift[j] +
            "</b>（取的是前一位的 lps，所以叫「右移」）。";
        }

        // 课本版：右移版 + 1
        out += "<br>▸ <b>课本版 next[" + j + "]</b> = ";
        if (j === 0) {
          out += "<b>0</b>（同样是哨兵，对应右移版 -1 在 1 基下标里的写法）。";
        } else {
          out += "lps[" + (j - 1) + "] + 1 = <b>" + (lps[j - 1] + 1) + "</b>，正好是右移版 <b>" +
            shift[j] + "</b> + 1。";
        }

        // 失配后的落点：强调两版指的是同一个字符
        if (j > 0) {
          var a0 = shift[j], a1 = book[j];
          out += "<br>▸ 在 <b>j = " + j + "</b> 失配：右移版跳 <b>" + a0 + "</b>、" +
            "课本版跳 <b>" + a1 + "</b>。看起来差 1，但 0 基的 " + a0 + " 和 1 基的 " + a1 +
            " 是<b>同一个字符</b>「" + s.charAt(a0) + "」——只是数数从 0 还是从 1 开始。";
        }
        cap.innerHTML = out;
      }

      Array.prototype.forEach.call(root.querySelectorAll("[data-col]"), function (g) {
        g.addEventListener("click", function () {
          stop();
          explain(+g.getAttribute("data-col"));
        });
      });

      Array.prototype.forEach.call(root.querySelectorAll(".kv-btn"), function (b) {
        b.addEventListener("click", function () {
          var act = b.getAttribute("data-act");
          stop();
          clear();
          if (act === "reset") {
            cap.innerHTML = "已重置。点任意一列看两版 next 的取值与换算，或点「逐位推导」自动走一遍。";
            return;
          }
          b.classList.add("is-on");
          var j = 0;
          explain(0);
          timer = setInterval(function () {
            j++;
            if (j >= s.length) {
              stop();
              b.classList.remove("is-on");
              cap.innerHTML = "逐位推导结束。整张表：<br>" +
                "lps = <b>0 0 1 2 3 0 1</b><br>" +
                "右移版 next = <b>-1 0 0 1 2 3 0</b><br>" +
                "课本版 next = <b>0 1 1 2 3 4 1</b>（逐位 = 右移版 + 1）";
              return;
            }
            explain(j);
          }, 1400);
        });
      });
    }
  };

  /* ---------------- 导出 ---------------- */
  /* =========================================================
     6. 图：点顶点看它的邻接行 / 邻接列
     ========================================================= */
  var GV_P = [[135, 58], [52, 140], [218, 140], [135, 218], [258, 58]];
  var GV_L = ["A", "B", "C", "D", "E"];
  var GV_E = [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3]];
  var GV_A = (function () {
    var m = [], i;
    for (i = 0; i < 5; i++) m.push([0, 0, 0, 0, 0]);
    GV_E.forEach(function (e) { m[e[0]][e[1]] = 1; m[e[1]][e[0]] = 1; });
    return m;
  })();

  DEFS.graph = {
    html: function () {
      var P = GV_P, L = GV_L, X0 = 350, Y0 = 104, CS = 28, GAP = 3;
      var edges = "", nodes = "", cells = "", i, j;

      GV_E.forEach(function (e, k) {
        edges += '<g data-e="' + k + '" data-u="' + e[0] + '" data-v="' + e[1] + '">' +
          '<line class="dv-line" x1="' + P[e[0]][0] + '" y1="' + P[e[0]][1] +
          '" x2="' + P[e[1]][0] + '" y2="' + P[e[1]][1] + '"/></g>';
      });

      for (i = 0; i < 5; i++) {
        nodes += '<g class="kv-hit" data-i="' + i + '">' +
          '<circle class="dv-box" cx="' + P[i][0] + '" cy="' + P[i][1] + '" r="19"/>' +
          '<text class="dv-main" x="' + P[i][0] + '" y="' + P[i][1] +
          '" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="700">' + L[i] + "</text></g>";
      }

      for (i = 0; i < 5; i++) {
        cells += '<text class="dv-sub" x="' + (X0 - 14) + '" y="' + (Y0 + i * (CS + GAP) + CS / 2) +
          '" text-anchor="end" dominant-baseline="central" font-size="10">' + L[i] + "</text>";
        cells += '<text class="dv-sub" x="' + (X0 + i * (CS + GAP) + CS / 2) + '" y="' + (Y0 - 12) +
          '" text-anchor="middle" font-size="10">' + L[i] + "</text>";
      }
      for (i = 0; i < 5; i++) {
        for (j = 0; j < 5; j++) {
          var x = X0 + j * (CS + GAP), y = Y0 + i * (CS + GAP);
          cells += '<g data-r="' + i + '" data-c="' + j + '">' +
            '<rect class="dv-box gmx' + (GV_A[i][j] ? " is-one" : "") + '" x="' + x + '" y="' + y +
            '" width="' + CS + '" height="' + CS + '" rx="4"/>' +
            '<text class="dv-main" x="' + (x + CS / 2) + '" y="' + (y + CS / 2) +
            '" text-anchor="middle" dominant-baseline="central" font-size="11">' + GV_A[i][j] + "</text></g>";
        }
      }

      var svg = '<svg class="dv" viewBox="0 0 560 268" role="img" aria-label="图与它的邻接矩阵">' +
        edges + nodes + cells +
        '<text class="dv-sub" x="350" y="' + (Y0 + 5 * (CS + GAP) + 18) + '" font-size="10">行 = 起点，列 = 终点；无向图对称</text>' +
        "</svg>";

      return shell("graph", svg, [], "点左边任意顶点，看它在矩阵里占哪一行、哪一列，度又是从哪读出来的。");
    },

    mount: function (root) {
      var cap = root.querySelector(".kv-cap");
      var L = GV_L;

      function clear() {
        Array.prototype.forEach.call(root.querySelectorAll(".kv-hit"), function (g) {
          g.classList.remove("is-hl");
        });
        Array.prototype.forEach.call(root.querySelectorAll("[data-e]"), function (g) {
          g.classList.remove("is-hl");
        });
        Array.prototype.forEach.call(root.querySelectorAll(".gmx"), function (r) {
          r.classList.remove("is-row", "is-col", "is-hit");
        });
      }

      function pick(v) {
        clear();
        root.querySelector('.kv-hit[data-i="' + v + '"]').classList.add("is-hl");
        GV_E.forEach(function (e, k) {
          if (e[0] === v || e[1] === v) root.querySelector('[data-e="' + k + '"]').classList.add("is-hl");
        });
        Array.prototype.forEach.call(root.querySelectorAll(".gmx"), function (r) {
          var g = r.parentNode, i = +g.getAttribute("data-r"), j = +g.getAttribute("data-c");
          if (i === v || j === v) {
            if (GV_A[i][j]) r.classList.add("is-hit");
            else r.classList.add(i === v ? "is-row" : "is-col");
          }
        });
        var deg = 0, nb = [], k;
        for (k = 0; k < 5; k++) if (GV_A[v][k]) { deg++; nb.push(L[k]); }
        if (!nb.length) {
          cap.innerHTML = "<b>" + L[v] + "</b> 这一行全是 0 → 和谁都不相邻，<b>度 = 0</b>，是个孤立点。";
        } else {
          cap.innerHTML = "<b>" + L[v] + "</b> 的邻居是 <b>" + nb.join("、") + "</b>（第 " + L[v] +
            " 行里所有 1 的位置）。度 = 行和 = <b>" + deg + "</b>；无向图矩阵对称，第 " + L[v] +
            " 列也是同样的 " + deg + " 个 1。";
        }
      }

      Array.prototype.forEach.call(root.querySelectorAll(".kv-hit"), function (g) {
        g.addEventListener("click", function () { pick(+g.getAttribute("data-i")); });
      });

      pick(0);
    }
  };

  /* =========================================================
     8. 折半查找：mid 比较一次，砍掉一半区间
     ========================================================= */
  DEFS.search = {
    html: function () {
      var arr = [11, 12, 33, 44, 55, 66, 77, 88];
      var cells = arr.map(function (v, i) {
        var x = 40 + i * 62;
        return '<g class="kv-hit" data-cell="' + i + '">' +
          '<rect class="dv-box" data-box="' + i + '" x="' + x + '" y="46" width="54" height="38" rx="8"/>' +
          '<text class="dv-main" x="' + (x + 27) + '" y="65" text-anchor="middle" dominant-baseline="central" font-size="14">' + v + "</text>" +
          '<text class="dv-sub" x="' + (x + 27) + '" y="102" text-anchor="middle" font-size="9">' + i + "</text>" +
          "</g>";
      }).join("");

      var svg = '<svg class="dv" viewBox="0 0 560 186" role="img" aria-label="折半查找的区间收缩">' +
        '<text class="dv-sub" x="20" y="22" font-size="10.5" data-line>目标 66 · 区间 [0, 7] · 还没开始比</text>' +
        cells +
        '<g data-ptr></g>' +
        '<text class="dv-sub" x="540" y="178" text-anchor="end" font-size="9">变淡 = 已被排除</text>' +
        "</svg>";

      return shell("search", svg, [["next", "下一步"], ["reset", "↺"]],
        "点「下一步」：先看 mid 指向谁，再决定砍掉左半还是右半。");
    },

    mount: function (root) {
      var arr = [11, 12, 33, 44, 55, 66, 77, 88];
      var key = 66;
      var cap = root.querySelector(".kv-cap");
      var line = root.querySelector("[data-line]");
      var ptr = root.querySelector("[data-ptr]");
      var low = 0, high = arr.length - 1, step = 0, done = false;

      function cell(i) { return root.querySelector('[data-cell="' + i + '"]'); }

      function paintRange() {
        for (var i = 0; i < arr.length; i++) {
          var g = cell(i);
          if (!g) continue;
          g.classList.remove("is-hl");
          g.classList.toggle("is-dim", i < low || i > high);
        }
      }

      function drawPtr(mid) {
        var h = "";
        function tag(i, label, y) {
          if (typeof i !== "number" || i < 0 || i >= arr.length) return "";
          var x = 40 + i * 62 + 27;
          return '<text class="dv-acc" x="' + x + '" y="' + y + '" text-anchor="middle" font-size="9" font-weight="700">' +
            label + "</text>" +
            '<line class="dv-line" x1="' + x + '" y1="108" x2="' + x + '" y2="' + (y - 9) + '" stroke-width="1"/>';
        }
        h += tag(low, "low", 122);
        h += tag(mid, "mid", 136);
        h += tag(high, "high", 150);
        ptr.innerHTML = h;
      }

      function reset() {
        low = 0; high = arr.length - 1; step = 0; done = false;
        for (var i = 0; i < arr.length; i++) cell(i).classList.remove("is-dim", "is-hl");
        line.textContent = "目标 66 · 区间 [0, 7] · 还没开始比";
        drawPtr(null);
        cap.innerHTML = "数组升序，共 8 个元素。折半每次只比中间那个，比完就能砍掉一半——最多 4 次就能判断有没有。";
      }

      function next() {
        if (done) {
          cap.innerHTML = "这一轮已经结束了，点「↺」重新开始。";
          return;
        }
        if (low > high) { done = true; return; }

        var l0 = low, h0 = high;
        var mid = Math.floor((low + high) / 2);
        var v = arr[mid];
        step++;

        // 先把「比较前」的区间画出来，mid 高亮
        paintRange();
        cell(mid).classList.remove("is-dim");
        cell(mid).classList.add("is-hl");
        drawPtr(mid);

        if (v === key) {
          done = true;
          low = mid; high = mid;
          line.textContent = "第 " + step + " 次比较：mid = " + mid + "，arr[" + mid + "] = " + v + " = 目标 → 命中";
          cap.innerHTML = "找到了！位置是 <b>" + (mid + 1) + "</b>（题目位置从 1 开始），一共比较 <b>" + step +
            "</b> 次。折半查找最多 ⌈log₂(n+1)⌉ 次，8 个元素最多 4 次——这就是它比顺序查找快的地方。";
          return;
        }

        if (v < key) {
          low = mid + 1;
          for (var i = l0; i <= mid; i++) cell(i).classList.add("is-dim");
          cell(mid).classList.remove("is-dim");
          cap.innerHTML = "arr[" + mid + "] = " + v + " < " + key + "：目标只可能在<b>右半边</b>，" +
            "<code>low = mid + 1 = " + low + "</code>，区间缩到 [" + low + ", " + h0 + "]，左半边整段排除。";
        } else {
          high = mid - 1;
          for (var j = mid; j <= h0; j++) cell(j).classList.add("is-dim");
          cell(mid).classList.remove("is-dim");
          cap.innerHTML = "arr[" + mid + "] = " + v + " > " + key + "：目标只可能在<b>左半边</b>，" +
            "<code>high = mid - 1 = " + high + "</code>，区间缩到 [" + l0 + ", " + high + "]，右半边整段排除。";
        }
        drawPtr(mid);
        line.textContent = "目标 " + key + " · 区间 [" + Math.max(low, 0) + ", " + Math.max(high, 0) +
          "] · 已比较 " + step + " 次";

        if (low > high) {
          done = true;
          line.textContent = "目标 " + key + " · 区间已空 · 共比较 " + step + " 次";
          cap.innerHTML = "<code>low > high</code>，区间空了：说明 <b>" + key + " 不在表里</b>，查找失败。" +
            "失败时 low 停在第一个比它大的位置，这个位置也正是它应该被插入的地方。";
        }
      }

      Array.prototype.forEach.call(root.querySelectorAll(".kv-btn"), function (b) {
        b.addEventListener("click", function () {
          if (b.getAttribute("data-act") === "reset") reset();
          else next();
        });
      });

      reset();
    }
  };


  // 排序 · 每帧对应一趟或一次划分
function sortPasses(values,kind){
  const a=values.map((v,id)=>({v,id})),n=a.length,frames=[],fixed=new Set();
  const swap=(i,j)=>{[a[i],a[j]]=[a[j],a[i]]};
  const save=(msg,focus=[],group=0)=>{
    const prev=frames.at(-1);
    frames.push({a:a.slice(),msg,focus,group,fixed:[...fixed],moved:a.map((x,i)=>!!prev&&prev.a[i]!==x)});
  };
  const desc=kind==='shell'||kind==='heap'||kind==='merge';
  save((desc?'降序':'升序')+'排列。注意两个 4 的字母标记，观察 4A 和 4B 的先后次序是否改变。');
  if(kind==='select'){
    for(let i=0;i<n-1;i++){
      let m=i;
      for(let j=i+1;j<n;j++)if(a[j].v<a[m].v)m=j;
      swap(i,m);fixed.add(i);
      save('在下标 '+i+' 到 '+(n-1)+' 中找到最小值 '+a[i].v+(m===i?'，它已在位，本趟不用交换。':'，与下标 '+i+' 的元素交换。'),[m]);
    }
  }else if(kind==='bubble'){
    for(let r=n-1;r>0;r--){
      let count=0;
      for(let j=0;j<r;j++)if(a[j].v>a[j+1].v){swap(j,j+1);count++}
      fixed.add(r);save('从左向右交换 '+count+' 次，最大值 '+a[r].v+' 到达未排序区右端。',[r-1]);
    }
  }else if(kind==='insert'||kind==='shell'){
    for(let gap=desc?n>>1:1;gap;gap>>=1){
      for(let i=gap;i<n;i++){
        const x=a[i];let j=i;
        while(j>=gap&&(desc?a[j-gap].v<x.v:a[j-gap].v>x.v)){a[j]=a[j-gap];j-=gap}
        a[j]=x;
        if(!desc)save('取出 '+x.v+'，右移 '+(i-j)+' 个元素。前 '+(i+1)+' 项已有序，之后仍可能移动。',[j],i+1);
      }
      if(desc)save('gap = '+gap+'。相隔 '+gap+' 格的元素做降序插入，所有组处理完才输出。',a.map((_,i)=>i).filter(i=>i%gap===0));
    }
  }else if(kind==='merge'){
    for(let w=1;w<n;w*=2){
      for(let l=0;l<n;l+=2*w){
        const b=a.slice(l,l+w),c=a.slice(l+w,l+2*w);let i=0,j=0;
        for(let k=l;k<l+b.length+c.length;k++)a[k]=j===c.length||(i<b.length&&b[i].v>=c[j].v)?b[i++]:c[j++];
      }
      save('相邻两段合并，段长从 '+w+' 扩大到最多 '+2*w+'。相等时先取左段。',[],2*w);
    }
  }else if(kind==='quick'){
    function partition(l,r){
      if(l>r)return;
      let i=l,j=r;const p=a[l];
      while(i<j){
        while(i<j&&a[j].v>=p.v)j--;a[i]=a[j];
        while(i<j&&a[i].v<=p.v)i++;a[j]=a[i];
      }
      a[i]=p;fixed.add(i);
      save('区间 ['+l+', '+r+'] '+(l===r?'仅有一个数，也要记录。':'以首项 '+p.v+' 为枢轴，先从右向左找小数。')+'第 '+(i+1)+' 位已确定。',[i]);
      partition(l,i-1);partition(i+1,r);
    }
    partition(0,n-1);
  }else if(kind==='heap'){
    function down(i,end){
      while(2*i+1<end){
        let j=2*i+1;
        if(j+1<end&&a[j+1].v<a[j].v)j++;
        if(a[i].v<=a[j].v)break;
        swap(i,j);i=j;
      }
    }
    for(let i=(n>>1)-1;i>=0;i--)down(i,n);
    save('从最后一个非叶结点向上建小顶堆，根结点最小。',[0]);
    for(let r=n-1;r>0;r--){
      swap(0,r);fixed.add(r);down(0,r);
      save('把堆顶 '+a[r].v+' 放到末尾，只对前 '+r+' 项重新筛选。',[0]);
    }
  }
  frames.at(-1).fixed=a.map((_,i)=>i);
  return frames;
}
function mountSortPasses(host){
 const kinds={
  insert:['直接插入','稳定','在已排序的前缀中腾出空位。'],
  select:['简单选择','不稳定','每趟选最小值，与未排序区的第一项交换。'],
  bubble:['冒泡','稳定','只交换相邻逆序对，逐趟固定右端。'],
  shell:['希尔','不稳定','按第 277 题降序，逐轮缩小间隔。'],
  quick:['快速','不稳定','按第 282 题先左后右，单元素区间也记录。'],
  heap:['堆排序','不稳定','按第 279 题用小顶堆生成降序序列。'],
  merge:['二路归并','稳定','按第 283 题降序归并。这里用数字代替字符串，先取较大值。']
 };
 const $=s=>host.querySelector(s);
 let kind='select',values=[4,2,4,1,6,3,5],step=0,frames;
 host.innerHTML='<div class="kv-bar sp-algos">'+Object.entries(kinds).map(([id,v])=>'<button type="button" class="kv-btn" data-kind="'+id+'">'+v[0]+'</button>').join('')+'</div>'+
 '<div class="sp-sub"></div><div class="kv-stage sp-plot"></div>'+
 '<div class="sp-legend">蓝色 · 本趟关注　绿色 · 已归位　↑ · 位置改变</div>'+
 '<div class="kv-cap" aria-live="polite"></div>'+
 '<div class="kv-bar sp-controls"><button type="button" class="kv-btn" data-step="-1">上一趟</button><button type="button" class="kv-btn is-on" data-step="1">下一趟</button><span class="sp-count"></span><button type="button" class="kv-btn" data-action="reset">重置</button><button type="button" class="kv-btn" data-action="new">换一组</button></div>'+
 '<div class="sp-end"></div>';
 const labels=()=>values.map((v,i)=>v===4?(i===values.indexOf(4)?'4A':'4B'):String(v));
 function paint(){
  const frame=frames[step],names=labels(),last=step===frames.length-1;
  const [title,stable,tip]=kinds[kind];
  host.querySelectorAll('[data-kind]').forEach(b=>{
    b.classList.toggle('is-on',b.dataset.kind===kind);
    b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
  });
  $('.sp-sub').textContent=(['shell','heap','merge'].includes(kind)?'降序':'升序')+' · '+stable+'　'+tip;
  $('.sp-plot').innerHTML=frame.a.map((x,i)=>{
   const color=frame.fixed.includes(i)?' fixed':frame.focus.includes(i)?' hot':'';
   const edge=frame.group&&i>0&&(kind==='merge'?i%frame.group===0:i===frame.group);
   return '<div class="sp-col'+color+(edge?' cut':'')+'"><small>'+(frame.moved[i]?'↑':'')+'</small><b>'+names[x.id]+'</b><i style="height:'+x.v*12+'px"></i><small>'+i+'</small></div>';
  }).join('');
  $('.kv-cap').textContent=frame.msg;
  $('.sp-count').textContent=step+' / '+(frames.length-1);
  $('[data-step="-1"]').disabled=!step;
  $('[data-step="1"]').disabled=last;
  const twins=frame.a.filter(x=>x.v===4);
  const changed=twins[0].id>twins[1].id;
  $('.sp-end').textContent='起始序列　'+names.join('  ')+'　·　'+(changed?'两个 4 已交换相对位置。':last&&stable==='不稳定'?'本例中两个 4 的顺序保持不变，换一组再观察。':'4A 仍在 4B 前面。');
 }
 function restart(){step=0;frames=sortPasses(values,kind);paint()}
 host.onclick=e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   if(b.dataset.step){step+=Number(b.dataset.step);paint();return}
   if(b.dataset.kind)kind=b.dataset.kind;
   if(b.dataset.action==='new'){
    const old=values.join();
    for(let i=values.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[values[i],values[j]]=[values[j],values[i]]}
    if(values.join()===old)values.push(values.shift());
   }
   restart();
 };
 restart();
}
  DEFS.sort = {
    html: function () { return '<div class="kv" data-kv="sort"></div>'; },
    mount: mountSortPasses
  };

  window.CH_VIZ = {};
  Object.keys(DEFS).forEach(function (k) { window.CH_VIZ[k] = DEFS[k].html(); });

  window.KVIZ = {
    mountAll: function () {
      Array.prototype.forEach.call(document.querySelectorAll(".kv[data-kv]"), function (el) {
        var key = el.getAttribute("data-kv");
        if (el.dataset.mounted || !DEFS[key]) return;
        try {
          DEFS[key].mount(el);
          el.dataset.mounted = "1";
        } catch (e) {
          el.insertAdjacentHTML("beforeend",
            '<div class="kv-cap kv-err">交互初始化失败：' + String(e.message) + "</div>");
        }
      });
    }
  };
})();
