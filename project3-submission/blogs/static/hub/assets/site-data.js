/* ============================================================
   site-data.js — 站点唯一需要手动维护的文件
   ------------------------------------------------------------
   加一个新网页，只需要：
     1. 把 HTML 文件放进 pages/ 目录
     2. 在下面 pages 数组里加一条记录（复制一条改字段即可）
     3. 提交 / 上传即可，首页自动多一张卡片
   ============================================================ */

window.SITE_DATA = {
  // ---------- 个人信息（改这里就能改首页顶部） ----------
  owner: {
    name: "淀粉",
    eyebrow: "STUDY HUB · 2026",
    title: "课程学习中心",
    desc: "从 C++ 基础到数据结构，配合计算机网络与离散数学手册。按专题查题、推演算法、练习默写，支持离线学习。",
    // 想加联系方式就填，留空则不显示
    links: [
      { label: "项目说明", href: "./pages/about.html" },
      // { label: "GitHub", href: "https://github.com/yourname" },
      // { label: "邮箱", href: "mailto:you@example.com" },
    ],
  },

  // ---------- 已上线的页面 ----------
  // category: course 课程 / project 项目 / tool 工具 / note 笔记
  pages: [
    {
      id: "programming",
      title: "程序设计基础 · C++ 题解站",
      subtitle: "Programming Fundamentals",
      desc: "从数值运算到指针与结构体。逐题查看原稿、推演示例、默写关键行，收藏难题并集中复练。",
      url: "./pages/programming/index.html",
      category: "course",
      tags: ["程序设计基础", "C++", "题解", "默写"],
      meta: "8 专题 · 49 题",
      size: "2.6 MB",
      date: "2026-12",
      accent: "#087b71",
      glyph: "{ }",
    },
    {
      id: "data-structure",
      title: "数据结构 · 题解与学习引擎",
      subtitle: "Data Structures",
      desc: "93 道 OJ 题均有分步演示，覆盖 9 章。期末冲刺提供 36 个 C++ 模板、双栏推演、原题默写、改错和错题复练。",
      url: "./pages/data-structure/index.html",
      category: "course",
      tags: ["数据结构", "C++", "题解", "动画演示"],
      meta: "9 章 · 93 题",
      size: "7.5 MB",
      date: "2026-12",
      accent: "#7a4fd6",
      glyph: "⌘",
    },
    {
      id: "computer-network",
      title: "计算机网络 · 学习手册",
      subtitle: "Computer Networking",
      desc: "自顶向下为主线：从课程导览、网络总览到应用层与运输层。337 个知识点、31 张手绘图解、45 道题。",
      url: "./pages/computer-network.html",
      category: "course",
      tags: ["计算机网络", "协议", "分层模型"],
      meta: "4 模块",
      size: "680 KB",
      date: "2026-10",
      accent: "#0f9d8a",
      glyph: "⇄",
    },
    {
      id: "discrete-math",
      title: "离散数学 · 知识框架与思维导图",
      subtitle: "Discrete Mathematics",
      desc: "10 讲完整框架：命题逻辑、推理规则与证明方法，到集合、函数、数论与习题精解。114 个思维导图分支串起 575 个知识点。",
      url: "./pages/discrete-math.html",
      category: "course",
      tags: ["离散数学", "思维导图", "期末复习"],
      meta: "10 讲",
      size: "550 KB",
      date: "2026-10",
      accent: "#2f6fdb",
      glyph: "∑",
    },
  ],

  // ---------- 规划中（还没做，先占位示意）----------
  // 做好之后把对应条目移到上面的 pages 里即可
  planned: [
    { title: "人工智能导论 · 复习手册", hint: "待创建" },
    { title: "最优化方法 · 算法笔记", hint: "待创建" },
    { title: "概率论 · 公式速查", hint: "待创建" },
  ],

  // ---------- 页脚 ----------
  footer: {
    note: "所有资料均为个人整理，仅供学习参考。",
    updated: "2026-12-23",
  },
};

/* 分类中文名映射 */
window.CATEGORY_LABELS = {
  course: "课程",
  project: "项目",
  tool: "工具",
  note: "笔记",
};
