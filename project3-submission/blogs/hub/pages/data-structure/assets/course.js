/* =========================================================
   course.js —— 学习站内容数据（纯数据，不含渲染逻辑）
   由 learn.js 消费。改内容只需改这里，不用碰渲染代码。
   ========================================================= */
var COURSE = {

  /* ---------------- 学习路径：每章「学什么 / 必须会什么 / 怎么自查」 ---------------- */
  path: [
    {
      key: "basics", no: 1,
      title: "指针 · 数组 · 结构体",
      tag: "地基，最重要",
      goal: "搞清「变量存在哪、地址是什么、函数怎么改到外面的变量」。后面顺序表、链表全部建立在这一章上。",
      must: [
        "能默写 swap 的指针版，并说清值传递为什么失败",
        "看到 int *p、*p、&a 能分别说出它在干什么",
        "知道 a[i] 与 *(a+i) 是同一件事",
        "new / delete、new[] / delete[] 一一配对",
        "能区分 const 写在 * 左边和右边"
      ],
      check: "合上代码，画出 p 指向 a 时两个盒子的状态；再写一句 *p = 5 并说出改了谁。"
    },
    {
      key: "seq", no: 2,
      title: "顺序表",
      tag: "数组思维",
      goal: "用「数组 + 长度」表示线性表，掌握按位置插入/删除的搬移方向和边界判断。",
      must: [
        "插入从后往前搬、删除从前往后搬，能解释为什么",
        "位置是 1-based，数组下标是 0-based，差一个 1",
        "越界 / 表满要返回 error 且不输出表内容",
        "循环移位用 (i+k)%n 或三次翻转"
      ],
      check: "在纸上对 [1,2,3,4] 做「位置 2 插入 9」，逐格写出搬移过程。"
    },
    {
      key: "list", no: 3,
      title: "链表",
      tag: "指针实战",
      goal: "用 next 指针把结点串起来，掌握插入删除的「先接后断」和边界处理。",
      must: [
        "new 结点后先连 next，再改前驱的 next",
        "删除要先用一个临时指针记住被删结点，再 delete",
        "头结点（哨兵）能省掉大量空表判断",
        "遍历用 while(p)、不要用 p->next 做条件"
      ],
      check: "写出在 p 之后插入 s 的两行代码，并说明顺序反了会怎样。"
    },
    {
      key: "stack", no: 4,
      title: "栈和队列",
      tag: "受限线性表",
      goal: "栈 LIFO、队列 FIFO；重点是「用它们解决什么问题」——括号匹配、数制转换、表达式求值、排队模拟。",
      must: [
        "括号匹配：左括号压栈，右括号弹栈比对",
        "数制转换：取余压栈，最后弹出即逆序",
        "表达式求值：OPTR 运算符栈 + OPND 数栈，按优先级决定压还是算",
        "队列模拟排队：注意多窗口取「编号最小」、VIP 插队条件"
      ],
      check: "手算 3+5*2 的双栈过程，写出每一步两个栈的内容。"
    },
    {
      key: "str", no: 5,
      title: "串 · KMP",
      tag: "最绕但最值",
      goal: "next 数组的本质是「失配时模式串能自己往右滑多少」，用它把匹配降到 O(n+m)。",
      must: [
        "next[j] = 前 j 个字符的最长相等前后缀长度（右移版，next[0]=-1）",
        "匹配失败时 j = next[j]，i 永不回退",
        "可重叠子串：匹配成功后也做 j = next[j]，而不是归零"
      ],
      check: "对 ababaca 手算 next 数组，再模拟一次匹配。"
    },
    {
      key: "tree", no: 6,
      title: "树与二叉树",
      tag: "递归思维",
      goal: "二叉树的所有操作几乎都是递归：先处理根、再递归左右。顺序存储还要会 2i / 2i+1 的下标换算。",
      must: [
        "先序/中序/后序只差「根在第几个访问」",
        "顺序存储：i 的左孩子 2i、右孩子 2i+1、父亲 i/2（0 表示空）",
        "树高 = max(左,右)+1，空树为 0",
        "叶子 = 左右都空；空树返回 0"
      ],
      check: "给一个数组 [0,A,B,C,D,E,0,G]，说出哪些下标是空、先序是什么。"
    }
  ],

  /* =========================================================
     指针精讲
     ========================================================= */
  pointer: {
    lead: "指针难，不是因为语法怪，而是因为它是「间接」的：变量里存的是地址，你要跳一次才拿到值。下面 10 讲按依赖顺序排，每讲都能单独看懂；中间的实验室可以自己点着走。",

    lessons: [
      {
        no: 1, id: "p1", title: "先搞清一件事：函数参数是副本", tag: "值传递",
        lead: "很多人第一次被指针绊倒，是写了一个「交换两个数」的函数却发现没生效。原因不在指针，而在参数传递。",
        points: [
          "C++ 默认「按值传递」：调用时把实参的值复制一份给形参，函数里改的是副本。",
          "函数返回后副本销毁，外面的变量一点没动——这就是 badSwap 无效的原因。",
          "想让函数改到外面，必须把「地址」传进去，让函数顺着地址找到原件。",
          "引用（int &b）是另一条路：它不开副本，直接给原件取了个别名。"
        ],
        code: {
          lang: "cpp",
          text: "void badSwap(int a, int b) { int t = a; a = b; b = t; }   // ❌ 只交换了副本\nvoid goodSwap(int *a, int *b) { int t = *a; *a = *b; *b = t; } // ✅ 顺着地址改原件\n\nint main() {\n    int x = 1, y = 2;\n    badSwap(x, y);        // x=1, y=2  没变\n    goodSwap(&x, &y);     // x=2, y=1  变了\n}"
        },
        tips: [
          "口诀：**想改外面，就得交地址**（或者用引用）。",
          "形参写成 int *a，调用时就要写 &x —— 一个收地址、一个给地址，两边必须对上。"
        ]
      },
      {
        no: 2, id: "p2", title: "内存模型：变量是带门牌的盒子", tag: "地址",
        lead: "把内存想成一条很长的走廊，每个字节一个门牌号（地址）。变量就是放在某个门牌起点的盒子。",
        points: [
          "int 通常占 4 个字节，double 占 8 个；&a 取到的是这块空间的「首字节门牌」。",
          "指针变量自己也是一个盒子，只不过里面装的不是数据，而是别人的门牌号。",
          "所以「指针占 8 字节（64 位机）」——它要装一个地址，跟指向什么类型无关。",
          "同一个变量在两次运行中地址可能不同，但「&a 是 a 的地址」这个关系永远成立。"
        ],
        code: {
          lang: "cpp",
          text: "int  a = 42;      // 盒子 a：门牌 0x7ffd3a10，里面 42\nint *p = &a;      // 盒子 p：门牌 0x7ffd3a18，里面 0x7ffd3a10\n\n// 顺着 p 走一次，就回到 a：\n*p = 100;         // a 变成 100，p 本身没变"
        },
        tips: [
          "「p 指向 a」的准确说法是：p 里存的值 == &a。",
          "打印地址：cout << p; 打印 *p 才是取到 42。"
        ]
      },
      {
        no: 3, id: "p3", title: "三个星号，三种身份", tag: "语法",
        lead: "同一个符号 * 在不同位置干不同的事，这是初学最大的困惑来源。",
        points: [
          "**声明里的 ***：`int *p` 里的 * 是类型的一部分，表示「p 是 int 的指针」。读法：p 是 (int*)。",
          "**表达式里的 ***：`*p` 是解引用（间接访问），意思是「去 p 存的地址那里取值」。",
          "**两个数之间的 ***：`a * b` 才是乘法。",
          "声明可以写成 `int* p` 或 `int *p`，编译器看法一样；但 `int *p, q;` 里只有 p 是指针，q 是普通 int——这就是「* 属于变量」的证据。"
        ],
        code: {
          lang: "cpp",
          text: "int a = 5, b = 3;\nint *p = &a;        // 声明：p 是 int*\ncout << *p;         // 解引用：输出 5\ncout << a * b;      // 乘法：输出 15\n\nint *p1, p2;        // p1 是 int*，p2 是 int （坑！）\n\nint arr[3] = {1,2,3};\nint *q = arr;\n*q++;                // = *(q++)：先取 *q，再让 q 后移一位\n(*q)++;             // 值加一，q 不动"
        },
        tips: [
          "优先级：++ 高于 *，所以 *p++ 是 *(p++)，不是 (*p)++。",
          "拿不准就加括号——括号永远不花钱。"
        ]
      },
      {
        no: 4, id: "p4", title: "指针算术与数组退化", tag: "数组",
        lead: "数组名在大多数场合会「退化」成首元素地址，所以指针和数组才能混着写。",
        points: [
          "a[i] 完全等价于 *(a + i)，也等价于 *(p + i)、p[i]（p = a）。",
          "p + 1 不是「地址加 1 字节」，而是加 sizeof(类型) 字节：int* 加 4，double* 加 8。",
          "数组作为函数参数会退化成指针，函数里 sizeof(num) 得到的是 8（指针大小），不是数组长度——所以必须额外传一个 n。",
          "两个指针相减得到的是「相隔多少个元素」，不是字节数。"
        ],
        code: {
          lang: "cpp",
          text: "void f(int num[], int n) {        // 等价于 int *num\n    cout << sizeof(num);          // 8（指针），不是数组大小！\n    cout << num[2] << *(num + 2); // 两种写法完全一样\n}\n\nint a[5] = {10, 20, 30, 40, 50};\nint *p = a;\ncout << *(p + 1);   // 20\ncout << p[1];       // 20\ncout << (p + 3) - p; // 3"
        },
        tips: [
          "本题集真实案例 id27：`int* arr = new int[n];` 里的 n 用的是外层循环变量（测试用例数），而数组长度其实是刚读入的 num —— 长度用错变量是动态数组最常见的 bug。"
        ]
      },
      {
        no: 5, id: "p5", title: "堆内存：new 与 delete 必须配对", tag: "动态内存",
        lead: "栈上的数组长度必须编译期确定，运行期才知道长度时就得向堆要空间。",
        points: [
          "`new int` 申请一个，配 `delete p`；`new int[n]` 申请一串，配 `delete[] p`。混用是未定义行为。",
          "new 失败会抛异常（默认行为），成功后返回首地址，用指针接住。",
          "二维数组不是「一块内存」：先 new 一个指针数组 int**，再给每一行 new 一个 int 数组。释放顺序相反：先删每行，再删指针数组。",
          "忘记 delete = 内存泄漏；delete 两次 = 重复释放；delete 后继续用 = 悬垂指针。"
        ],
        code: {
          lang: "cpp",
          text: "int n; cin >> n;\nint *a = new int[n];          // 申请 n 个 int\nfor (int i = 0; i < n; i++) cin >> a[i];\ndelete[] a;                   // 必须带 []\n\n// 二维：m 行 n 列\nint **mat = new int*[m];       // 先申请 m 个「行指针」\nfor (int i = 0; i < m; i++)\n    mat[i] = new int[n];       // 每行再申请 n 个 int\n// 使用 mat[i][j] ...\nfor (int i = 0; i < m; i++) delete[] mat[i];\n delete[] mat;                 // 从里往外删"
        },
        tips: [
          "读题先看数据规模：n 是运行期读进来的，就必须 new，不能用 int a[n]（C++ 标准不支持变长数组）。"
        ]
      },
      {
        no: 6, id: "p6", title: "引用 vs 指针：别名不是地址", tag: "引用",
        lead: "引用是 C++ 特有的「别名」，它和指针解决的问题相似，但规则完全不同。",
        points: [
          "引用必须在定义时绑定，之后不能改绑；指针可以先空着、可以换指向。",
          "引用没有「空引用」，所以不需要判空；指针可能是 nullptr，用之前要判。",
          "引用不占独立空间（实现上通常用地址实现，但语言层面你拿不到它的地址所指）。",
          "函数返回引用时，返回的必须是有长久生命周期的变量——不能返回局部变量，否则是悬垂引用。"
        ],
        code: {
          lang: "cpp",
          text: "int a = 1, b = 2;\nint &r = a;      // r 是 a 的别名\nr = 10;          // a 变成 10\n// int &r2;      // ❌ 引用必须初始化\n// &r = b;       // ❌ 不能改绑\n\n// 本题集真实用法 id52：返回引用，让 cin >> put(num,i) 能写进去\nint &put(int *num, int i) {\n    cin >> num[i];\n    return num[i];   // 返回的是数组元素的引用\n}"
        },
        tips: [
          "选型：要「可空 / 要改指向 / 要存起来」用指针；只是「函数要改实参」或「避免拷贝」用引用。"
        ]
      },
      {
        no: 7, id: "p7", title: "const 与指针：三种写法三种含义", tag: "const",
        lead: "const 在 * 左边还是右边，决定了「谁不能改」。这是考试和面试的高频点。",
        points: [
          "`const int *p`（= `int const *p`）：指向的值不能通过 p 改，但 p 可以换指向。",
          "`int * const p`：p 自己的值（指向）不能改，但可以通过 p 改目标。必须初始化。",
          "`const int * const p`：两边都不能改。",
          "记忆：**const 在 * 左边管「值」，在 * 右边管「指针本身」**。",
          "const 引用 `const T&` 常用来做只读传参：既不拷贝，又不许改。"
        ],
        code: {
          lang: "cpp",
          text: "int a = 1, b = 2;\nconst int *p1 = &a;   // *p1 不能改，p1 可以换指向\np1 = &b;              // ✅\n// *p1 = 5;           // ❌\n\nint * const p2 = &a;  // p2 不能换指向，*p2 可以改\n*p2 = 5;              // ✅\n// p2 = &b;           // ❌\n\nconst int * const p3 = &a;  // 都不能改"
        },
        tips: [
          "本题集真实用法 id26：`const double* rate_ptr;` 一个指针轮流指向四个 const 汇率常量——值不许改，指向可以换，正好是 const int* 的语义。"
        ]
      },
      {
        no: 8, id: "p8", title: "结构体指针：-> 与 .", tag: "结构体",
        lead: "结构体指针访问成员必须用 ->，这是编译错误的高发区。",
        points: [
          "`p->next` 是 `(*p).next` 的简写。因为 . 的优先级高于 *，所以 (*p).next 的括号不能省。",
          "变量用 `.`（papers[i].id），指针用 `->`（p->id）。",
          "链表结点的 next 必须是「指向结点的指针」，写成 Node next 会导致结构体无限嵌套、编译不过。",
          "const 结构体指针只能调 const 成员，且不能改成员——传参时常用 `const Paper* p` 表示只读。"
        ],
        code: {
          lang: "cpp",
          text: "struct Node { int data; Node *next; };\n\nNode n1;\nNode *p = &n1;\np->data = 5;      // ✅ 等价于 (*p).data = 5\n// p.data = 5;    // ❌ p 是指针，没有成员 data\n\n// 本题集真实 bug id47：\nint check(const Paper* p1, const Paper* p2) {\n    if (simliar(p1.ans1, p2.ans1)) ...   // ❌ p1 是指针，应该是 p1->ans1\n}"
        },
        tips: [
          "看到编译错误「request for member ... in something not a structure」，先检查是不是把 -> 写成了 ."
        ]
      },
      {
        no: 9, id: "p9", title: "链表里的指针：为什么顺序不能反", tag: "实战",
        lead: "指针题最爱考「这两行能不能交换」。答案几乎总是不能，因为换完就找不到后面的结点了。",
        points: [
          "插入：先让新结点接上后继（s->next = p->next），再让前驱接上新结点（p->next = s）。反过来 p->next 已经被覆盖，s 就接不上原来的后半段。",
          "删除：先记住要删的结点（tmp = p->next），再跨过它（p->next = tmp->next），最后 delete tmp。顺序反了会内存泄漏。",
          "遍历条件写 while (p) 而不是 while (p->next)，否则最后一个结点处理不到（或空表崩）。",
          "头结点（哨兵）能让「在第一个位置插入/删除」和中间位置用同一套代码。"
        ],
        code: {
          lang: "cpp",
          text: "// 在 p 之后插入 s\ns->next = p->next;   // ① 先接后半段\np->next = s;         // ② 再改前驱\n\n// 如果反过来：\n// p->next = s;      // 后半段丢了！\n// s->next = p->next; // 此时 p->next 已经是 s，成了自环\n\n// 删除 p 的后继\nNode *tmp = p->next;\np->next = tmp->next;\ndelete tmp;"
        },
        tips: [
          "做题时在纸上画三个方框两条箭头，按代码顺序擦掉重画——比在脑子里想可靠。"
        ]
      },
      {
        no: 10, id: "p10", title: "指针与函数：三种传参怎么选", tag: "综合",
        lead: "把前面九讲收成一张决策表：什么时候传值、什么时候传指针、什么时候传引用。",
        points: [
          "只是读、且是小对象（int/char）：直接传值。",
          "要改实参：传指针（调用处加 &）或传引用（调用处不变）。",
          "要传大对象但不想拷贝：传 `const T&`（本题集里的 `const SeqList& list`、`const string& a`）。",
          "要「返回多个值」：用指针/引用做输出参数（id65 的 `int& value`、id38 的 `int* nmax`）。",
          "数组一律退化成指针，必须额外传长度。"
        ],
        code: {
          lang: "cpp",
          text: "void readOnly(const SeqList &list);        // 不拷贝、不许改\nvoid modify(SeqList &list);                // 直接改原件\nvoid output(int *num, int n, int *nmax);   // 用指针带回结果\n\nint nmax;\noutput(num, n, &nmax);   // 调用方给地址\ncout << nmax;            // 函数里写 *nmax 已经改到它了"
        },
        tips: [
          "本题集 id38 就是标准范式：input(num,n) 读入，search(num,n,&max,&idx) 带回两个结果。"
        ]
      }
    ],

    /* ---------------- 交互实验室：快照式，每步给出完整内存状态 ---------------- */
    lab: {
      title: "指针实验室",
      hint: "点左边的语句一步步执行，右边的盒子会跟着变；箭头表示「谁存了谁的地址」。",
      steps: [
        {
          code: "int a = 42;",
          vars: [{ n: "a", t: "int", addr: "0x7ffd3a10", v: "42" }],
          log: "在栈上开了一个 4 字节的盒子叫 a，门牌 0x7ffd3a10，里面放 42。",
          tag: "新变量"
        },
        {
          code: "int b = 7;",
          vars: [
            { n: "a", t: "int", addr: "0x7ffd3a10", v: "42" },
            { n: "b", t: "int", addr: "0x7ffd3a14", v: "7" }
          ],
          log: "又开了一个盒子 b。注意地址比 a 大 4 —— 一个 int 正好 4 字节。",
          tag: "新变量"
        },
        {
          code: "int *p = &a;",
          vars: [
            { n: "a", t: "int", addr: "0x7ffd3a10", v: "42" },
            { n: "b", t: "int", addr: "0x7ffd3a14", v: "7" },
            { n: "p", t: "int*", addr: "0x7ffd3a18", ptr: "a" }
          ],
          log: "p 里装的不是 42，而是 a 的门牌号。这就是「p 指向 a」。",
          tag: "建立指向"
        },
        {
          code: "*p = 100;",
          vars: [
            { n: "a", t: "int", addr: "0x7ffd3a10", v: "100", hl: 1 },
            { n: "b", t: "int", addr: "0x7ffd3a14", v: "7" },
            { n: "p", t: "int*", addr: "0x7ffd3a18", ptr: "a" }
          ],
          log: "*p = 100 的意思是：顺着 p 存的地址找到盒子，把里面的值改成 100。变的是 a，p 本身没变。",
          tag: "改目标"
        },
        {
          code: "int *q = nullptr;",
          vars: [
            { n: "a", t: "int", addr: "0x7ffd3a10", v: "100" },
            { n: "b", t: "int", addr: "0x7ffd3a14", v: "7" },
            { n: "p", t: "int*", addr: "0x7ffd3a18", ptr: "a" },
            { n: "q", t: "int*", addr: "0x7ffd3a20", ptr: null }
          ],
          log: "q 暂时谁也不指（nullptr）。空指针不能解引用，*q 会直接崩溃。",
          tag: "空指针"
        },
        {
          code: "q = p;",
          vars: [
            { n: "a", t: "int", addr: "0x7ffd3a10", v: "100" },
            { n: "b", t: "int", addr: "0x7ffd3a14", v: "7" },
            { n: "p", t: "int*", addr: "0x7ffd3a18", ptr: "a" },
            { n: "q", t: "int*", addr: "0x7ffd3a20", ptr: "a", hl: 1 }
          ],
          log: "把 p 里存的地址复制给 q。现在两个指针指向同一个盒子，改 *q 也会改到 a。",
          tag: "复制地址"
        },
        {
          code: "p = &b;",
          vars: [
            { n: "a", t: "int", addr: "0x7ffd3a10", v: "100" },
            { n: "b", t: "int", addr: "0x7ffd3a14", v: "7" },
            { n: "p", t: "int*", addr: "0x7ffd3a18", ptr: "b", hl: 1 },
            { n: "q", t: "int*", addr: "0x7ffd3a20", ptr: "a" }
          ],
          log: "p 换了指向，现在指 b；q 还指着 a。**换指向不影响原来那个变量**。",
          tag: "改指向"
        },
        {
          code: "*q = 200;",
          vars: [
            { n: "a", t: "int", addr: "0x7ffd3a10", v: "200", hl: 1 },
            { n: "b", t: "int", addr: "0x7ffd3a14", v: "7" },
            { n: "p", t: "int*", addr: "0x7ffd3a18", ptr: "b" },
            { n: "q", t: "int*", addr: "0x7ffd3a20", ptr: "a" }
          ],
          log: "通过 q 改到了 a（a 变 200）。虽然 p 已经转去指 b，但 q 还记着 a 的地址。",
          tag: "改目标"
        },
        {
          code: "int &r = a;",
          vars: [
            { n: "a", t: "int", addr: "0x7ffd3a10", v: "200" },
            { n: "b", t: "int", addr: "0x7ffd3a14", v: "7" },
            { n: "p", t: "int*", addr: "0x7ffd3a18", ptr: "b" },
            { n: "q", t: "int*", addr: "0x7ffd3a20", ptr: "a" },
            { n: "r", t: "int&", addr: "—（别名）", v: "200", alias: "a" }
          ],
          log: "r 是 a 的别名，不是新盒子：它没有自己的地址，名字不同、东西是同一个。",
          tag: "引用"
        },
        {
          code: "r = 5;",
          vars: [
            { n: "a", t: "int", addr: "0x7ffd3a10", v: "5", hl: 1 },
            { n: "b", t: "int", addr: "0x7ffd3a14", v: "7" },
            { n: "p", t: "int*", addr: "0x7ffd3a18", ptr: "b" },
            { n: "q", t: "int*", addr: "0x7ffd3a20", ptr: "a" },
            { n: "r", t: "int&", addr: "—（别名）", v: "5", alias: "a" }
          ],
          log: "给 r 赋值就是给 a 赋值。引用不需要 * 也不需要 &，用起来跟普通变量一样。",
          tag: "改目标"
        },
        {
          code: "int **pp = &p;",
          vars: [
            { n: "a", t: "int", addr: "0x7ffd3a10", v: "5" },
            { n: "b", t: "int", addr: "0x7ffd3a14", v: "7" },
            { n: "p", t: "int*", addr: "0x7ffd3a18", ptr: "b" },
            { n: "q", t: "int*", addr: "0x7ffd3a20", ptr: "a" },
            { n: "r", t: "int&", addr: "—（别名）", v: "5", alias: "a" },
            { n: "pp", t: "int**", addr: "0x7ffd3a28", ptr: "p" }
          ],
          log: "二级指针：pp 存的是 p 的地址。*pp 得到 p，**pp 才得到 p 指向的值。",
          tag: "二级指针"
        },
        {
          code: "**pp = 9;",
          vars: [
            { n: "a", t: "int", addr: "0x7ffd3a10", v: "5" },
            { n: "b", t: "int", addr: "0x7ffd3a14", v: "9", hl: 1 },
            { n: "p", t: "int*", addr: "0x7ffd3a18", ptr: "b" },
            { n: "q", t: "int*", addr: "0x7ffd3a20", ptr: "a" },
            { n: "r", t: "int&", addr: "—（别名）", v: "5", alias: "a" },
            { n: "pp", t: "int**", addr: "0x7ffd3a28", ptr: "p" }
          ],
          log: "跳两次：pp → p → b，所以改的是 b。解开一层指针，就接近目标一层。",
          tag: "二级指针"
        }
      ]
    },

    /* ---------------- 死亡陷阱速查 ---------------- */
    traps: [
      { n: 1, name: "野指针", wrong: "int *p; *p = 5;", right: "int *p = nullptr; 或 int *p = &a;", why: "p 没初始化，存的是随机地址，写进去就是踩别人内存。" },
      { n: 2, name: "空指针解引用", wrong: "if (p) 忘了判空就 *p", right: "先 if (p != nullptr) 再用", why: "空指针解引用直接崩，链表遍历里最常见。" },
      { n: 3, name: "delete 忘了 []", wrong: "int *a = new int[10]; delete a;", right: "delete[] a;", why: "数组必须用 delete[]，否则只释放第一个元素（未定义行为）。" },
      { n: 4, name: "内存泄漏", wrong: "new 了但从不 delete", right: "每条 new 都要有对应的 delete", why: "OJ 里不一定报错，但循环里泄漏会吃光内存。" },
      { n: 5, name: "重复释放 / 悬垂指针", wrong: "delete p; delete p;", right: "delete p; p = nullptr;", why: "释放后指针还指着原地址，再用或再删都是未定义行为。" },
      { n: 6, name: "返回局部变量的地址", wrong: "int* f(){ int x=1; return &x; }", right: "返回值，或用 new/传参带出", why: "函数结束栈帧销毁，返回的地址立刻失效。" },
      { n: 7, name: "把 -> 写成 .", wrong: "p.next（p 是指针）", right: "p->next", why: "指针没有成员，编译直接报错（id47 就是这个）。" },
      { n: 8, name: "数组长度用错变量", wrong: "new int[n]（n 是测试用例数）", right: "new int[num]（本次读入的长度）", why: "id27 的真实 bug，数组开小了会越界写。" },
      { n: 9, name: "以为函数能改实参", wrong: "void f(int a){ a=5; }", right: "void f(int *a){ *a=5; }", why: "值传递改的是副本。" },
      { n: 10, name: "sizeof 数组名", wrong: "函数里 sizeof(arr)/sizeof(int)", right: "把长度当参数传进来", why: "数组传参会退化成指针，sizeof 变成 8。" }
    ],

    /* ---------------- 指针自测 ---------------- */
    quiz: [
      {
        q: "执行 int a = 3; int *p = &a; int **pp = &p; 后，表达式 **pp 的值是？",
        opts: ["a 的地址", "p 的地址", "3", "编译错误"],
        a: 2,
        exp: "pp 存的是 p 的地址，*pp 得到 p（一个 int*），**pp 再解一层才得到 a 的值 3。"
      },
      {
        q: "下面哪个写法能让函数真正交换调用方的两个 int？",
        opts: ["void f(int a, int b)", "void f(int *a, int *b)", "void f(int a, int *b)", "都不行"],
        a: 1,
        exp: "只有拿到两个变量的地址，才能改到原件；传值只是交换副本。"
      },
      {
        q: "int *p = new int[5]; 正确的释放语句是？",
        opts: ["delete p;", "delete[] p;", "free(p);", "p = nullptr;"],
        a: 1,
        exp: "new[] 必须配 delete[]。delete p 只析构第一个元素，是未定义行为。free 是 C 的接口，不能和 new 混用。"
      },
      {
        q: "const int *p 表示什么？",
        opts: ["p 的指向不能改，值可以改", "p 指向的值不能通过 p 改，p 可以换指向", "p 和值都不能改", "p 是常量整数"],
        a: 1,
        exp: "const 在 * 左边修饰「被指的值」；p 本身不是 const，所以 p = &b 合法，*p = 5 非法。"
      },
      {
        q: "函数 void f(int arr[]) 里，sizeof(arr) 得到的是？",
        opts: ["数组总字节数", "元素个数", "指针大小（通常 8）", "编译错误"],
        a: 2,
        exp: "数组作参数会退化为指针，sizeof 拿到的是指针大小。所以必须额外传长度。"
      },
      {
        q: "int a[5]; int *p = a; 那么 *(p+2) 等价于？",
        opts: ["a[2] 的地址", "a[2] 的值", "a[0]+2", "p 的地址加 2 字节"],
        a: 1,
        exp: "p+2 按 int 大小前进 2 个元素，*(p+2) 取到该元素的值，等价于 a[2]、p[2]。"
      },
      {
        q: "对 int *p，表达式 *p++ 的含义是？",
        opts: ["取 *p 的值再加 1", "先取 *p，然后 p 后移一位", "p 指向的值加 1", "非法"],
        a: 1,
        exp: "++ 优先级高于 *，所以是 *(p++)：先取值，再把指针后移。要让值加一得写 (*p)++。"
      },
      {
        q: "结构体指针 Node *p，访问成员 data 的正确写法是？",
        opts: ["p.data", "p->data", "(*p.data)", "*p.data"],
        a: 1,
        exp: "p->data 是 (*p).data 的简写。p 是指针没有成员，p.data 编译不过。"
      }
    ]
  },

  /* ---------------- 章节自测 ---------------- */
  fill: {
    /* 每题字段：
       pid    对应题号（能和题解卡片对上）
       title  这一步在做什么
       ctx    题目背景：交代这段代码在整题里的位置，解决「只看一句读不懂」的问题
       code   代码模板，______ 是空位（可以多个）
       blanks 二维数组：第 i 个子数组是第 i 个空的可接受写法
       tip    提示（不给答案）
       exp    检查后给出的解析 */
    basics: [
      {
        pid: "id25", title: "三个数排序 · 交换指针",
        ctx: "读入三个整数，要求从大到小输出。做法不是交换数值，而是交换「指向它们的指针」——最后按 p1、p2、p3 的顺序输出，就等于输出了排好序的三个数。",
        code: [
          "int *p1 = &a, *p2 = &b, *p3 = &c;",
          "if (*p1 < *p2) {",
          "    ______(p1, p2);   // 前面比后面小，就交换两个指针",
          "}",
          "if (*p2 < *p3) { swap(p2, p3); }",
          "if (*p1 < *p2) { swap(p1, p2); }",
          "cout << *p1 << \" \" << *p2 << \" \" << *p3;",
        ].join("\n"),
        blanks: [["swap", "std::swap"]],
        tip: "调用的是 C++ 标准库里的交换函数，名字只有四个字母。",
        exp: "swap(p1, p2) 交换的是两个指针变量本身：数值没动，指向变了。所以之后 *p1 拿到的就是原来 *p2 的值。三轮比较把最大值顶到 p1、次大值顶到 p2，这是典型的「三数排序」写法。"
      },
      {
        pid: "id26", title: "货币兑换 · 指向常量的指针",
        ctx: "每种货币一个汇率常量。程序只声明一个「指向常量的指针」rate_ptr，用 switch 让它轮流指向不同汇率，最后统一用指针算金额。",
        code: [
          "const double USD_RATE = 6.2619;",
          "const double* rate_ptr;      // 能换指向，不能改它指向的值",
          "",
          "switch (currency) {",
          "    case 'D':",
          "        rate_ptr = ______;   // 让指针指向美元汇率",
          "        break;",
          "    // E / Y / H 同理",
          "}",
          "cout << fixed << setprecision(4) << amount * ______ << endl;",
        ].join("\n"),
        blanks: [["&USD_RATE"], ["(*rate_ptr)", "*rate_ptr"]],
        tip: "第一空要的是「常量本身的地址」；第二空是把指针顺着地址取回值，再参与乘法。",
        exp: "&USD_RATE 取出常量地址，赋给 const double* 才合法（不能赋给普通 double*）。*rate_ptr 是解引用，得到汇率值。指针本身可以换目标，所以一个 rate_ptr 就够处理四种货币。"
      },
      {
        pid: "id27", title: "动态数组 · 申请 / 指针遍历 / 释放",
        ctx: "按本组读入的长度在堆上开数组，用指针偏移读写，算完必须释放。注意原 cpp 里 new int[n] 用的是测试组数 n，不是本组长度——这是它的已知 bug。",
        code: [
          "int num;",
          "cin >> type >> num;",
          "",
          "if (type == 'I') {",
          "    int* arr = ______;          // 按本组长度开 num 个 int",
          "    int* p = arr;",
          "    for (int i = 0; i < num; i++) {",
          "        cin >> ______;          // 用指针偏移读入",
          "    }",
          "    // ……求和后输出平均值……",
          "    ______;                     // 归还这块内存",
          "}",
        ].join("\n"),
        blanks: [["new int[num]", "new int[num]()"], ["*(p + i)", "p[i]"], ["delete[] arr"]],
        tip: "长度用刚读进来的那个变量。数组的释放必须和 new[] 配对。",
        exp: "p[i] 与 *(p+i) 完全等价，编译器解释成同一件事。delete[] 少了方括号只会释放第一个元素，属于未定义行为；反过来对 new 出来的单个对象用 delete[] 也是错的。"
      },
      {
        pid: "id34", title: "动态矩阵 · 指针的指针",
        ctx: "m 行 n 列的矩阵。用「指针的指针」动态创建：先开 m 个 int*（每个是一行），再给每一行开 n 个 int。访问时就是 matrix[i][j]。",
        code: [
          "int** matrix = ______;          // 先开 m 个「行指针」",
          "for (int i = 0; i < m; i++) {",
          "    matrix[i] = ______;         // 每一行再开 n 个 int",
          "}",
          "",
          "for (int i = 0; i < m; i++)",
          "    for (int j = 0; j < n; j++)",
          "        cin >> matrix[i][j];",
          "",
          "for (int i = 0; i < m; i++) delete[] matrix[i];",
          "delete[] matrix;",
        ].join("\n"),
        blanks: [["new int*[m]", "new int *[m]"], ["new int[n]"]],
        tip: "第一空申请的是「数组」，元素类型是 int*；第二空元素类型才回到 int。",
        exp: "new int*[m] 返回 int**，每一格存一个行指针；再对每行 new int[n]，行与行之间地址不连续，所以不能像二维数组那样整体 delete。释放顺序与申请相反：先每行、再行指针数组。"
      },
      {
        pid: "id38", title: "函数带回两个结果 · 指针出参",
        ctx: "函数只有一个返回值，但要同时带回「最大值」和「它的下标」，于是用两个指针作出参。调用方传 &nmax、&nmaxindex，函数里解引用写入。",
        code: [
          "void search(int *num, int n, int *nmax, int *nmaxindex) {",
          "    *nmax = num[0];",
          "    *nmaxindex = 0;",
          "    for (int i = 1; i < n; i++) {",
          "        if (*(num + i) > *nmax) {",
          "            ______ = *(num + i);   // 更新最大值",
          "            ______ = i;            // 同时记住下标",
          "        }",
          "    }",
          "}",
        ].join("\n"),
        blanks: [["*nmax"], ["*nmaxindex"]],
        tip: "形参本身是指针。写 nmax 只是改这个本地指针的指向，写 *nmax 才是往调用方那个变量里写。",
        exp: "解引用赋值才会影响到 main 里的 nmax / nmaxindex，这也是调用时必须写 &nmax 的原因。如果函数签名改成 int& nmax，函数体里就直接写 nmax = ...。"
      },
      {
        pid: "id47", title: "结构体指针访问成员",
        ctx: "check 收到两个 Paper 的指针，要比较三道答案。原 cpp 写成 p1.ans1，编译直接失败——指针没有成员，得先解引用或用箭头。",
        code: [
          "struct Paper { int id; string ans1, ans2, ans3; };",
          "",
          "int check(const Paper* p1, const Paper* p2) {",
          "    if (simliar(______, p2->ans1)) return 1;        // 写法一：箭头",
          "    if (simliar(______.ans2, p2->ans2)) return 2;   // 写法二：解引用后打点",
          "    if (simliar(p1->ans3, p2->ans3)) return 3;",
          "    return 0;",
          "}",
        ].join("\n"),
        blanks: [["p1->ans1"], ["(*p1)"]],
        tip: "p1 是 const Paper*。第一空用箭头；第二空先把指针解引用成对象，再用点取成员。",
        exp: "p1->ans1 完全等价于 (*p1).ans1。原 cpp 写的 p1.ans1 编译器会报「p1 不是类类型」——这正是 id47 编译失败的原因。注意括号不能省：*p1.ans1 会被理解成 *(p1.ans1)。"
      }
    ],
    seq: [
      {
        pid: "id65", title: "顺序表插入 · 从后往前搬",
        ctx: "在第 pos 个位置（1-based）插入 value：先把 pos 及之后的元素整体后移一格，再把新值放进 pos-1，长度加一。合法位置是 1 到 length+1。",
        code: [
          "bool insert(SeqList& list, int pos, int value) {",
          "    if (pos < 1 || pos > list.length + 1 || list.length >= MAX_SIZE)",
          "        return false;",
          "",
          "    for (int i = list.length; i >= pos; i--) {",
          "        ______ = list.data[i - 1];   // 从后往前挪一格",
          "    }",
          "    list.data[pos - 1] = value;",
          "    ______;                         // 长度别忘了加一",
          "    return true;",
          "}",
        ].join("\n"),
        blanks: [["list.data[i]"], ["list.length++", "++list.length", "list.length += 1"]],
        tip: "目标是第 i 格，来源是第 i-1 格。为什么循环必须从 length 递减到 pos？想想如果反过来会怎样。",
        exp: "从后往前搬，才不会把还没搬的元素覆盖掉。如果从 pos 开始往后搬，data[pos] 会先被 data[pos+1] 覆盖，接着又拿被覆盖的旧值继续搬，整段数据就毁了。"
      },
      {
        pid: "id65", title: "顺序表删除 · 从前往后搬",
        ctx: "删除第 pos 个元素：把 pos 之后的元素整体前移一格，再把长度减一。搬移方向和插入恰好相反。",
        code: [
          "bool remove(SeqList& list, int pos) {",
          "    if (pos < 1 || pos > list.length) return false;",
          "",
          "    for (int i = pos; i < list.length; i++) {",
          "        ______ = list.data[i];   // 后一个盖住前一个",
          "    }",
          "    ______;",
          "    return true;",
          "}",
        ].join("\n"),
        blanks: [["list.data[i - 1]"], ["list.length--", "--list.length", "list.length -= 1"]],
        tip: "删除时源头在右边、目标在左边，所以从前往后搬不会覆盖未处理的数据。",
        exp: "data[i-1] = data[i] 让每个元素左移一格，最后 length 减一，尾部那份残留值自然被忽略。删除的平均移动次数是 n/2，插入也是，这正是顺序表 O(n) 的代价来源。"
      },
      {
        pid: "id65", title: "按位置取元素 · 引用出参",
        ctx: "查找第 pos 个元素。返回值只表示成功或失败，真正的元素值通过「引用出参」带回去——这样函数就能同时表达「有没有找到」和「找到的是什么」。",
        code: [
          "bool getElem(const SeqList& list, int pos, int& value) {",
          "    if (pos < 1 || pos > list.length) return false;",
          "    ______ = list.data[pos - 1];   // 通过引用把值写回调用方",
          "    return true;",
          "}",
          "",
          "// 调用：",
          "int result;",
          "if (getElem(list, pos, result)) cout << result;   // 成功才用 result",
        ].join("\n"),
        blanks: [["value"]],
        tip: "形参是 int&（引用），直接赋值就是写回调用方的变量，不需要加星号。",
        exp: "引用是别名，value 就是 main 里 result 的另一个名字，写 value 等于写 result。若签名写成 int* value，这里才需要 *value = ...，调用处也要写 &result。这就是「指针 vs 引用」最典型的区别。"
      },
      {
        pid: "id67", title: "两个有序表归并 · 双指针",
        ctx: "两个升序数组归并成一条仍升序的序列。i 指 arr1、j 指 arr2，每次取较小的那个写入结果，谁被取走谁前进；一条走完后把另一条剩下的整段接上。",
        code: [
          "int i = 0, j = 0;",
          "while (i < n && j < m) {",
          "    if (arr1[i] < arr2[j]) {",
          "        list.data[list.length++] = ______;   // 取 arr1 当前元素并让它前进",
          "    } else {",
          "        list.data[list.length++] = arr2[j++];",
          "    }",
          "}",
          "while (i < n) list.data[list.length++] = arr1[i++];",
          "while (j < m) list.data[list.length++] = ______;",
        ].join("\n"),
        blanks: [["arr1[i++]"], ["arr2[j++]"]],
        tip: "后缀自增 i++ 是「先用当前值，再前进」，所以取值和移动能写在同一句里。",
        exp: "arr1[i++] 先取 arr1[i] 再 i 加一，等价于两行代码。两个 while 处理「一条先走完」的收尾——不清空另一条，是因为剩下的本身就有序。"
      },
      {
        pid: "id68", title: "循环左移 · 取模 + 临时数组",
        ctx: "把数组循环左移 k 位：左边 k 个搬到末尾。k 可能大于等于 n，先取模；然后借一个临时数组重排，最后整体拷回。",
        code: [
          "void leftShift(int &n, int k) {",
          "    ______;                 // 防止 k >= n 白转整圈",
          "    if (k == 0) return;",
          "",
          "    int temp[MAXN];",
          "    for (int i = 0; i < n - k; i++) {",
          "        temp[i] = arr[______];      // 后 n-k 个整体前移",
          "    }",
          "    for (int i = 0; i < k; i++) {",
          "        temp[n - k + i] = arr[i];   // 前 k 个补到末尾",
          "    }",
          "    for (int i = 0; i < n; i++) arr[i] = temp[i];",
          "}",
        ].join("\n"),
        blanks: [["k = k % n", "k %= n"], ["k + i"]],
        tip: "第一空让 k 落在 [0, n)。第二空：temp 的第 i 格接的是原数组里「下标从 k 开始」的那个元素。",
        exp: "k %= n 处理 k 超过一圈的情况（左移 n 位等于没动）。temp[i] = arr[k+i] 正是「左移 k 位」的定义：新序列的第 i 个元素就是原来第 i+k 个。右移同理，只是下标换成 n-k+i。"
      },
      {
        pid: "id74_1难", title: "索引数组间接排序",
        ctx: "一堆股票记录要按「open 在前、同类型按日期」排序，但不允许打乱原数组——于是给「下标」排序：p[i] 表示第 i 名应该指向哪条记录。比较和输出都要通过 p 转一次。",
        code: [
          "for (int i = 0; i < n; i++) {",
          "    ______;                 // 初始化：第 i 位先指向第 i 条记录",
          "}",
          "",
          "for (int i = 0; i < n - 1; i++) {",
          "    for (int j = i + 1; j < n; j++) {",
          "        if (______) {       // tag 小的往后排（open = 1 在前）",
          "            temp = p[i]; p[i] = p[j]; p[j] = temp;",
          "        }",
          "    }",
          "}",
          "",
          "// 输出时统一通过 p 取真实记录",
          "cout << a[______].y << \"/\" << a[p[i]].m << \"/\" << a[p[i]].d;",
        ].join("\n"),
        blanks: [["p[i] = i"], ["a[p[i]].tag < a[p[j]].tag"], ["p[i]"]],
        tip: "排序对象是下标数组 p，记录数组 a 一直不动。访问真实记录要转两次：先 p[i] 拿到记录号，再用这个号去 a 里取。",
        exp: "p[i]=i 建立初始映射；比较 a[p[i]] 与 a[p[j]] 的 tag 决定是否交换下标；输出 a[p[i]] 才是排好序后的那条记录。这样做的好处：记录本身可能很大，交换下标比交换记录便宜得多。"
      }
    ],
    list: [
      {
        pid: "id69", title: "尾插法建表",
        ctx: "带虚拟头结点（data 为 -1）的单链表。tail 始终停在最后一个结点，新结点接到它后面，tail 再跟上去。虚拟头结点让「插入到第一个位置」和「插入到中间」不用分开讨论。",
        code: [
          "Node* head = new Node(-1, nullptr);   // 虚拟头结点",
          "Node* tail = head;",
          "for (int i = 0; i < n; i++) {",
          "    int x; cin >> x;",
          "    ______;                 // 新结点挂到尾部",
          "    ______;                 // tail 跟到新的尾结点",
          "}",
        ].join("\n"),
        blanks: [["tail->next = new Node(x)"], ["tail = tail->next"]],
        tip: "先挂再接：新结点先成为 tail 的后继，然后 tail 才移动。两句顺序反了会怎样？",
        exp: "tail->next = new Node(x) 把新结点接在末尾；tail = tail->next 让 tail 停到新末尾。如果先移动 tail，就再也找不到原来的尾结点了，新结点会悬空丢失。"
      },
      {
        pid: "id69", title: "按位置插入结点",
        ctx: "在第 pos 个位置插入（pos 从 1 开始）。先从头结点走 pos-1 步，让 p 停在「插入位置的前一个结点」，然后调整两根指针。",
        code: [
          "Node* p = head;",
          "for (int i = 0; i < pos - 1; i++) p = p->next;   // p 停在前驱",
          "",
          "Node* newnode = new Node(data);",
          "______;                 // 新结点先接住原来的后继",
          "______;                 // 前驱再指向新结点",
        ].join("\n"),
        blanks: [["newnode->next = p->next"], ["p->next = newnode"]],
        tip: "两根指针的修改顺序不能反。如果先让 p->next 指向新结点，原来的后继还在手上吗？",
        exp: "这就是「先接后断」：newnode->next 先把 p 原来的后继保存下来，再让 p->next 指向新结点。反过来写，p->next 被覆盖后原来的后半条链就彻底丢了。"
      },
      {
        pid: "id69", title: "按位置删除结点",
        ctx: "删除第 pos 个结点，并把被删的值带出来。同样先走到前驱 p，要删的结点是 p->next。绕过它之前先把 data 存好，最后别忘了归还内存。",
        code: [
          "Node* p = head;",
          "for (int i = 0; i < pos - 1; i++) p = p->next;",
          "",
          "Node* delnode = p->next;",
          "data = delnode->data;    // 题目要求输出被删除的值",
          "______;                  // 前驱绕过待删结点",
          "______;                  // 归还这块内存",
        ].join("\n"),
        blanks: [["p->next = delnode->next", "p->next = p->next->next"], ["delete delnode"]],
        tip: "绕过 = 让前驱直接指向待删结点的后继。单个结点用 delete，不是 delete[]。",
        exp: "p->next = delnode->next 让链跳过 delnode；delete delnode 归还内存。注意顺序：必须先取 data、先接链，再 delete；先 delete 再访问 delnode->next 就是野指针。"
      },
      {
        pid: "id70", title: "交换两个结点（不是交换值）",
        ctx: "交换第 pa 和第 pb 个结点在链上的位置。prevA/currA 分别是 A 的前驱和本身，B 同理。分两步：先让两个前驱互指对方的结点，再交换两个结点自己的后继。",
        code: [
          "// 第一步：两个前驱各自改指对方的结点",
          "prevA->next = ______;",
          "prevB->next = ______;",
          "",
          "// 第二步：两个结点交换自己的后继",
          "Node* temp = currA->next;",
          "currA->next = ______;",
          "currB->next = temp;",
        ].join("\n"),
        blanks: [["currB"], ["currA"], ["currB->next"]],
        tip: "第一步换「指向」，第二步换「后继」。currA 原来的后继已经存进 temp 了。",
        exp: "prevA->next 改指 currB、prevB->next 改指 currA，位置就换过来了；再交换两者的 next，各自后半段才不会丢。currA->next 要拿 currB 原来的后继，也就是 currB->next（temp 里存的是 currA 的后继）。"
      },
      {
        pid: "id71", title: "合并两条有序链表",
        ctx: "La、Lb 都是带虚拟头结点的升序链表，要合并成一条仍升序的链。pa、pb 是两条链的游标，pc 是结果链的尾指针；最后把没走完的那条整段接上。",
        code: [
          "ListNode *pa = La->next, *pb = Lb->next, *pc = La;",
          "while (pa && pb) {",
          "    if (pa->data <= pb->data) {",
          "        pc->next = pa;",
          "        ______;              // 结果链尾前进",
          "        ______;              // pa 也前进",
          "    } else {",
          "        pc->next = pb; pc = pb; pb = pb->next;",
          "    }",
          "}",
          "______;                      // 一条先走完，把另一条剩下的整段接上",
        ].join("\n"),
        blanks: [["pc = pa"], ["pa = pa->next"], ["pc->next = pa ? pa : pb"]],
        tip: "pc 必须跟着刚接上的结点走。最后一空用三目运算符挑「还非空的那条链」。",
        exp: "pc = pa 让尾指针停在新接的结点；pa = pa->next 取下一个候选。循环结束时 pa、pb 最多一个非空，pc->next = pa ? pa : pb 一句接完，不需要再遍历剩余部分。"
      },
      {
        pid: "id76", title: "约瑟夫环 · 成环与出列",
        ctx: "n 个人围成一圈，从第 s 个人开始报数，数到 k 的人出列，输出出列顺序。环形结构靠「尾结点指回头结点」实现；出列就是标准的「绕过删除」。",
        code: [
          "tail->next = ______;         // 尾指头，形成环",
          "",
          "Node *pre = head;",
          "for (int i = 1; i < s; i++) pre = pre->next;   // pre 停在起始人的前驱",
          "Node *cur = pre->next;",
          "",
          "while (n > 1) {",
          "    for (int i = 1; i < k; i++) {     // 数到 k",
          "        pre = cur; cur = cur->next;",
          "        if (cur == head) { pre = head; cur = head->next; }  // 跳过头结点",
          "    }",
          "    cout << cur->data << \" \";",
          "    ______;                  // 让前驱绕过 cur，完成出列",
          "    Node *tmp = cur;",
          "    cur = cur->next;",
          "    if (cur == head) cur = head->next;",
          "    delete tmp; n--;",
          "}",
        ].join("\n"),
        blanks: [["head"], ["pre->next = cur->next"]],
        tip: "第一空让最后一个结点指回虚拟头结点。第二空就是链表的「绕过删除」。",
        exp: "tail->next = head 成环后，报数才能一直转下去；跳过头结点的判断是必要的，因为虚拟头不存有效数据。pre->next = cur->next 把 cur 从环上摘掉，环依然是闭合的（pre 直接接上 cur 的后继）。"
      }
    ],
    stack: [
      {
        pid: "id105", title: "括号匹配 · 栈的典型用法",
        ctx: "左括号一律入栈，遇到右括号就和栈顶比：类型匹配就弹出，不匹配或栈已空就判非法。全部扫完后栈必须为空，否则说明有左括号没等到配对。",
        code: [
          "for (char c : str) {",
          "    if (c == '(' || c == '[' || c == '{') {",
          "        ______;                  // 左括号入栈",
          "    } else if (c == ')' || c == ']' || c == '}') {",
          "        if (s.empty()) { valid = false; break; }",
          "        char d = ______;         // 看栈顶是哪一种左括号",
          "        if (isMatch(d, c)) ______;   // 配上了就消掉",
          "        else { valid = false; break; }",
          "    }",
          "}",
          "if (valid && ______) cout << \"ok\";",
          "else cout << \"error\";",
        ].join("\n"),
        blanks: [["s.push(c)"], ["s.top()"], ["s.pop()"], ["s.empty()"]],
        tip: "top 只读不删、pop 只删不返回，所以要先 top 拿到值再 pop。最后一空：全部配平之后栈应该是什么状态？",
        exp: "push 入栈、top 读栈顶、pop 出栈。收尾检查 s.empty()：栈里还剩左括号，说明有开没闭，同样非法。栈的后进先出正好对应括号「最近的先配对」这一嵌套规律。"
      },
      {
        pid: "id106_", title: "表达式求值 · 双栈取操作数",
        ctx: "双栈法：OPTR 存运算符、OPND 存数字。当栈顶运算符优先级更高时，就弹出「一个运算符 + 两个操作数」算一次再压回去。取操作数的顺序极易写反。",
        code: [
          "case '>': {",
          "    char theta = OPTR.top(); OPTR.pop();",
          "    double b = OPND.top(); OPND.pop();   // 先弹出的是右操作数",
          "    double a = ______;                   // 再取左操作数",
          "    OPND.push(______);                   // 算完压回栈",
          "    break;",
          "}",
        ].join("\n"),
        blanks: [["OPND.top(); OPND.pop()"], ["Operate(a, theta, b)"]],
        tip: "栈是后进先出，所以先弹出的是右边的数。a 也要「先 top 拿到值，再 pop 删掉」。",
        exp: "先弹出的 b 是右操作数，后取出的 a 才是左操作数。必须调用 Operate(a, theta, b) 保证顺序，否则 3-5 会算成 5-3、3/5 会算成 5/3。这一句写成两行更清楚：a = OPND.top(); OPND.pop();"
      },
      {
        pid: "id109", title: "数制转换 · 整数部分（栈）",
        ctx: "把整数部分不断除以 k，每次的余数就是一位。但余数是从「低位到高位」产生的，而输出要「高位在前」，所以先压栈、最后倒着弹出来。",
        code: [
          "while (integerPart > 0) {",
          "    int rem = ______;            // 取当前最低位",
          "    intStack.push(getChar(rem));",
          "    integerPart /= k;",
          "}",
          "while (!intStack.empty()) {",
          "    cout << ______;              // 栈顶就是最后压进去的高位",
          "    intStack.pop();",
          "}",
        ].join("\n"),
        blanks: [["integerPart % k", "integerPart%k"], ["intStack.top()"]],
        tip: "取最低位用取模。因为低位先进栈，栈顶反而是最后算出的高位。",
        exp: "% 得到余数即当前最低位，/= k 把这一位除掉。低位先进栈 → 栈顶是高位，pop 顺序恰好是「高位到低位」。这就是栈「逆序」特性的经典应用。"
      },
      {
        pid: "id109", title: "数制转换 · 小数部分（队列）",
        ctx: "小数部分方向相反：每次乘 k，取整数位作为一位小数，剩下的小数继续乘，共取 3 位。因为产生顺序就是输出顺序，这里用队列（先进先出）而不是栈。",
        code: [
          "for (int i = 0; i < 3; ++i) {",
          "    ______;                       // 小数部分放大 k 倍",
          "    int digit = (int)decimalPart; // 整数位就是这一位",
          "    decQueue.push(getChar(digit));",
          "    decimalPart -= digit;         // 去掉已经取走的部分",
          "}",
          "while (!decQueue.empty()) {",
          "    cout << decQueue.front();",
          "    decQueue.pop();",
          "}",
        ].join("\n"),
        blanks: [["decimalPart *= k", "decimalPart = decimalPart * k"]],
        tip: "整数用「除 + 栈」，小数用「乘 + 队列」，两者顺序正好相反。",
        exp: "乘 k 后整数位就是这一位数字；减去整数位留下纯小数，继续下一轮。队列先进先出保住了产生顺序，所以直接 front/pop 输出即可，不用像整数部分那样倒序。"
      },
      {
        pid: "id110", title: "组队列 · 主队列 + 辅队列",
        ctx: "元素属于不同组，出队要保证「同组连续」。做法：主队列只存组号，每组一个辅队列存元素。某组第一次出现时把组号压进主队列；该组清空后再把组号弹出。",
        code: [
          "if (cmd == \"ENQUEUE\") {",
          "    int val; cin >> val;",
          "    int g = groupMap[val];              // 元素属于哪一组",
          "    if (groupQueues[g].empty()) ______;  // 该组第一次出现，登记组号",
          "    ______;                              // 元素进它自己的组队列",
          "} else if (cmd == \"DEQUEUE\") {",
          "    if (!mainQueue.empty()) {",
          "        int g = mainQueue.front();",
          "        int val = groupQueues[g].front(); groupQueues[g].pop();",
          "        cout << val << ' ';",
          "        if (groupQueues[g].empty()) ______;   // 该组空了，组号出队",
          "    }",
          "}",
        ].join("\n"),
        blanks: [["mainQueue.push(g)"], ["groupQueues[g].push(val)"], ["mainQueue.pop()"]],
        tip: "主队列里同一个组号只能出现一次，所以只有「组队列为空」时才 push 组号。",
        exp: "主队列决定组的先后，组队列保证同组元素的到达顺序。组空了才 pop 组号——如果提前弹出，后面同组的元素会被插到别的组后面，顺序就乱了。这就是「组队列」题的核心技巧。"
      },
      {
        pid: "id141", title: "行编辑 · 用栈处理退格",
        ctx: "模拟退格键：遇到 '#' 就删掉前一个字符，其他字符正常入栈。最后把栈里的字符倒出来，因为栈顶是最右边的字符，所以要再反转一次。",
        code: [
          "for (char c : str) {",
          "    if (c == '#') {",
          "        if (!s.empty()) ______;    // 退格：删掉上一个字符",
          "    } else {",
          "        ______;                    // 正常字符入栈",
          "    }",
          "}",
          "if (s.empty()) cout << \"NULL\";",
          "else {",
          "    string result;",
          "    while (!s.empty()) { result += s.top(); s.pop(); }",
          "    ______;                        // 栈是倒着的，翻回来",
          "    cout << result;",
          "}",
        ].join("\n"),
        blanks: [["s.pop()"], ["s.push(c)"], ["reverse(result.begin(), result.end())"]],
        tip: "# 只在栈非空时才有东西可删。最后一空要用到 algorithm 里的 reverse。",
        exp: "pop 实现退格；push 正常入栈。边弹边接得到的是倒序字符串，必须 reverse 一次才是原文。栈空时输出 NULL，而不是空行。"
      }
    ],
    str: [
      {
        pid: "id142", title: "求 next 数组 · 递推",
        ctx: "next[i] 表示「模式串前 i 个字符的最长相等前后缀长度」，next[0] 固定为 -1。求法是 i 往前扫、j 表示已匹配的前缀末尾；失配时让 j 沿 next 往回跳，i 不动。",
        code: [
          "int nxt[m]; nxt[0] = -1;",
          "int i = 0, j = -1;              // j = -1 表示还没匹配上前缀",
          "while (i < m - 1) {",
          "    if (j == -1 || p[i] == p[j]) {",
          "        i++; j++;",
          "        ______;                 // 落值：next[i] 就是当前的 j",
          "    } else {",
          "        ______;                 // 失配：j 沿 next 往回跳，i 不动",
          "    }",
          "}",
        ].join("\n"),
        blanks: [["nxt[i] = j"], ["j = nxt[j]"]],
        tip: "「先比较再落值」是这套写法的关键，所以数组天然是右移过的形式。失配时 i 不动、只让 j 后退。",
        exp: "nxt[i]=j 记下右移后的前缀长度；j=nxt[j] 让 j 退到次长的相等前后缀。原 cpp 的 getNext 在 j==-1 分支漏了赋值，next 会退化成 -1,-1,-1，而样例要的是 -1,0,0——这也是 id142 的已知问题之一。"
      },
      {
        pid: "id142_1", title: "先算 lps 再右移",
        ctx: "另一种等价写法：先算标准前缀函数 lps（lps[i] = p[0..i] 的最长相等前后缀长度），再整体右移一位、首位置 -1，就得到题目要的 next。两步分开写，思路更清楚。",
        code: [
          "int lps[m] = {0};",
          "int len = 0;                     // 当前已匹配的前缀长度",
          "for (int i = 1; i < m; i++) {",
          "    while (len > 0 && p[i] != p[len]) {",
          "        ______;                  // 退到次长的相等前后缀",
          "    }",
          "    if (p[i] == p[len]) len++;",
          "    ______;                      // 记下当前位置的最长前后缀长度",
          "}",
          "nxt[0] = -1;",
          "for (int j = 1; j < m; j++) nxt[j] = ______;   // 右移一位",
        ].join("\n"),
        blanks: [["len = lps[len - 1]"], ["lps[i] = len"], ["lps[j - 1]"]],
        tip: "lps 存的是「长度」，最小是 0（不是 -1）。右移的意思是 next[j] 取前 j 个字符的答案。",
        exp: "len 记录当前匹配长度，失配时退到 lps[len-1] 继续试；匹配成功则 len 加一。右移后 next[j] 对应「前 j 个字符」，正好是 lps[j-1]，所以首位 next[0] 补 -1。"
      },
      {
        pid: "id142", title: "KMP 匹配 · 报告位置",
        ctx: "有了 next 就能线性匹配：主串指针 i 只前进不后退，失配时让模式串按 next 右滑。j 指向「已经匹配上的模式串末尾」，所以全匹配时 j 等于 m-1。",
        code: [
          "int j = -1;",
          "for (int i = 0; i < n; i++) {",
          "    while (j >= 0 && text[i] != pattern[j + 1]) {",
          "        j = nxt[j];              // 模式串右滑，i 不动",
          "    }",
          "    if (text[i] == pattern[j + 1]) j++;",
          "    if (______) {                // 整个模式串都匹配上了",
          "        cout << ______ << endl;  // 题目要求 1-based 位置",
          "        break;",
          "    }",
          "}",
        ].join("\n"),
        blanks: [["j == m - 1"], ["i - m + 2", "i - m + 1 + 1"]],
        tip: "j 是「已匹配末尾的下标」，从 -1 开始，所以全匹配时是 m-1。0-based 起点是 i-m+1，题目要 1-based。",
        exp: "j==m-1 说明 m 个字符全对上了。i 指向模式串最后一个字符在主串里的位置，起点 = i-m+1（0-based），转 1-based 再 +1 就是 i-m+2。注意这里不能用 j+1 直接当位置，因为 j 是下标不是起点。"
      },
      {
        pid: "id145", title: "可重叠计数 · 朴素法",
        ctx: "统计模式串 q 在 p 中出现的次数，允许重叠。朴素做法：每个起点都整段比一次，命中后起点只前进一格——正因为只前进一格，aaa 里的 aa 才能被数到 2 次。",
        code: [
          "int count = 0;",
          "for (int i = 0; i <= n - m; ++i) {   // 枚举每个可能的起点",
          "    bool match = true;",
          "    for (int j = 0; j < m; ++j) {",
          "        if (p[i + j] != q[j]) {",
          "            ______;                  // 这一位不对，本起点作废",
          "            break;",
          "        }",
          "    }",
          "    if (match) count++;",
          "}",
        ].join("\n"),
        blanks: [["match = false"]],
        tip: "没配上就把标记改成 false 再 break。外层 i 每次只 +1，这就是「可重叠」的来源。",
        exp: "match=false 让后面的 if 不计数并跳出内层。如果外层改成 i += m（跳过整个匹配），就变成「不可重叠」计数了——这是两种题型最容易混的地方。"
      },
      {
        pid: "id145_1", title: "可重叠计数 · KMP 回退",
        ctx: "用 KMP 做可重叠计数。关键在匹配成功后不能把 j 归零，而要退到 next[j]——这样已经匹配的前缀还能接着用。两处回退写的是同一句，只是触发时机不同。",
        code: [
          "int j = -1, cnt = 0;",
          "for (int i = 0; i < n; i++) {",
          "    while (j >= 0 && text[i] != p[j + 1]) {",
          "        ______;                  // 失配回退",
          "    }",
          "    if (text[i] == p[j + 1]) j++;",
          "    if (j == m - 1) {",
          "        cnt++;",
          "        ______;                  // 匹配成功后也回退，才能继续找重叠的下一处",
          "    }",
          "}",
        ].join("\n"),
        blanks: [["j = nxt[j]"], ["j = nxt[j]"]],
        tip: "两个空其实是同一句代码，区别只在什么时候执行：一次是失配、一次是匹配成功之后。",
        exp: "匹配成功后 j = nxt[j] 退到「最长相等前后缀」，下一轮可以立刻接着比，所以 aaaa 里能数到 2 个 aaa。原 cpp 把 j==-1 写进了 || 条件，导致「j 为 -1 时无条件当成匹配」，aabbcc 找 bb 会数成 2——已修正。"
      },
      {
        pid: "id146", title: "多项式解析 · 按项归类",
        ctx: "解析 ax^2+bx+c，把系数分别累加到 a、b、c。做法：把式子按 +/- 切成一项一项，每项单独判断「有没有 x」「有没有 ^2」。系数可以省略（x 就是 1x，-x 就是 -1x）。",
        code: [
          "for (每个 term) {",
          "    int sign = (term[0] == '-') ? -1 : 1;",
          "    string body = term 去掉开头的 + 或 -;",
          "",
          "    if (body 里有 'x') {",
          "        string coefStr = body 中 'x' 前面的部分;",
          "        int val = sign * (coefStr 为空 ? ______ : stoi(coefStr));",
          "        if (body 里有 \"^2\") a += val;   // 二次项",
          "        else ______;                     // 一次项",
          "    } else {",
          "        c += sign * stoi(body);          // 常数项",
          "    }",
          "}",
        ].join("\n"),
        blanks: [["1"], ["b += val"]],
        tip: "x 前面没数字时系数按 1 算（正负已经由 sign 处理）。剩下那种可能自然是一次项。",
        exp: "系数省略按 1 处理，所以 -x 得到 -1。有 x 但没有 ^2 就是一次项，累加到 b。判断顺序很重要：必须先判 x^2 再判 x，否则 x^2 会被误归到一次项——这是原 cpp 里特意强调的坑。"
      }
    ],
    tree: [
      {
        pid: "id154", title: "顺序存储二叉树 · 先序遍历",
        ctx: "二叉树按完全二叉树的编号存进一维数组（下标从 1 开始，0 表示空结点）。先序 = 根 → 左 → 右。顺序存储的核心关系：左孩子是 2i，右孩子是 2i+1。",
        code: [
          "void preOrder(int index) {",
          "    if (______) return;      // 两种出口：越界，或者这一格是空结点",
          "",
          "    if (printed++ > 0) cout << ' ';",
          "    cout << tree[index];",
          "",
          "    preOrder(______);        // 左孩子",
          "    preOrder(______);        // 右孩子",
          "}",
        ].join("\n"),
        blanks: [["index > n || tree[index] == 0"], ["index * 2", "2 * index", "2*index"], ["index * 2 + 1", "2 * index + 1", "2*index+1"]],
        tip: "出口有两个条件，缺一不可：数组只开到 n，所以要先防越界；0 是空结点标记。",
        exp: "index > n 防越界（否则 tree[index] 会读到数组外），tree[index]==0 判空结点。2i 和 2i+1 来自完全二叉树的编号规则，这也是「顺序存储」比链式省指针的原因。"
      },
      {
        pid: "id155", title: "先序序列还原二叉树",
        ctx: "给一个先序序列，'0' 表示空结点，要还原成链式二叉树。全局游标 pos 沿序列走：读到 '0' 就返回空指针，否则建根、递归建左子树、再递归建右子树。",
        code: [
          "TreeNode* buildTree(const string& s) {",
          "    if (pos >= s.length() || ______) {   // 空结点标记",
          "        ______;                            // 标记也要吃掉一个字符",
          "        return nullptr;",
          "    }",
          "    TreeNode* root = new TreeNode(s[pos]);",
          "    pos++;",
          "    root->left = buildTree(s);",
          "    root->right = ______;",
          "    return root;",
          "}",
        ].join("\n"),
        blanks: [["s[pos] == '0'", "s[pos] == \"0\""], ["pos++", "++pos"], ["buildTree(s)"]],
        tip: "空标记是字符 '0'（不是数字 0）。游标必须前进，否则同一个字符会被反复读，递归停不下来。",
        exp: "s[pos]=='0' 判空；pos++ 消费掉这个标记。左右子树调用同一个函数，靠游标保证顺序。注意这道题的空标记是 '0'，而 id178 用的是 '#'，两者不能混。"
      },
      {
        pid: "id155", title: "层次遍历 · 队列",
        ctx: "用队列逐层遍历：根先入队，然后反复「出队一个 → 打印 → 把它的非空左右孩子入队」，直到队空。队列先进先出，正好保证同层结点连着被处理。",
        code: [
          "queue<TreeNode*> q;",
          "______;                          // 根先入队",
          "",
          "while (!q.empty()) {",
          "    TreeNode* node = ______;     // 取队头（只读，不删）",
          "    q.pop();",
          "    cout << node->val;",
          "    if (node->left) q.push(node->left);",
          "    if (node->right) ______;     // 右孩子也进队",
          "}",
        ].join("\n"),
        blanks: [["q.push(root)"], ["q.front()"], ["q.push(node->right)"]],
        tip: "front 只读、pop 才删，两步要分开。左右孩子按「先左后右」入队，决定了同层的输出顺序。",
        exp: "先 push 根；front 取队头、pop 删掉；左右孩子依次入队。队列的 FIFO 保证第 k 层全部排在 k+1 层之前，这就是「层次遍历」的本质。"
      },
      {
        pid: "id162", title: "求二叉树高度",
        ctx: "树高 = 左右子树高度的较大值 + 1。空树高度为 0，这是递归出口。注意「自己这一层」要加回去，否则会少算一层。",
        code: [
          "int getHeight(TreeNode* root) {",
          "    if (root == nullptr) return ______;   // 空树的高度",
          "",
          "    int leftHeight = getHeight(root->left);",
          "    int rightHeight = getHeight(root->right);",
          "    return ______;                         // 当前结点的高度",
          "}",
        ].join("\n"),
        blanks: [["0"], ["max(leftHeight, rightHeight) + 1"]],
        tip: "空树高度是 0 不是 1。非空结点要在「较高子树」的基础上把自己那一层加上。",
        exp: "空树返回 0 是递归的地基。max(左, 右) 取更高的子树，+1 表示算上根自己这一层。也可以写成 return 1 + max(...)，结果一样。"
      },
      {
        pid: "id178", title: "三种遍历 · 只差一行位置",
        ctx: "同一个递归骨架，只改「访问根」这一句的位置，就得到三种序列：在最前是前序、在中间是中序、在最后是后序。本题的空结点标记是 '#'。",
        code: [
          "void preOrder(TreeNode* root) {",
          "    if (!root) return;",
          "    ______;                  // 前序：根最先",
          "    preOrder(root->left);",
          "    preOrder(root->right);",
          "}",
          "",
          "void inOrder(TreeNode* root) {",
          "    if (!root) return;",
          "    inOrder(root->left);",
          "    ______;                  // 中序：根在中间",
          "    inOrder(root->right);",
          "}",
          "",
          "void postOrder(TreeNode* root) {",
          "    if (!root) return;",
          "    postOrder(root->left);",
          "    postOrder(root->right);",
          "    ______;                  // 后序：根最后",
          "}",
        ].join("\n"),
        blanks: [["cout << root->val"], ["cout << root->val"], ["cout << root->val"]],
        tip: "三个空答案完全一样——位置才是这三种遍历的全部区别。别漏掉 ->val。",
        exp: "三处都是 cout << root->val，唯一区别是它相对两次递归的位置。理解这一点，中序就能还原成「左-根-右」的直观顺序，后序天然适合「先处理孩子再处理自己」的场景（如释放内存）。"
      },
      {
        pid: "id158", title: "哈夫曼树 · 合并与编码",
        ctx: "每次从堆里取权值最小的两棵子树合并成新结点，再压回堆，重复 n-1 次。左孩子取先弹出的那棵（权值较小）。编码 = 从根走到叶子的路径，往左记 0、往右记 1。",
        code: [
          "while (pq.size() > 1) {",
          "    auto x = pq.top(); pq.pop();   // 最小",
          "    auto y = pq.top(); pq.pop();   // 次小",
          "",
          "    int u = ++tot;",
          "    tree[u] = {______, x.second, y.second};   // 新结点权值",
          "    pq.push({tree[u].w, u});",
          "}",
          "int root = pq.top().second;",
          "",
          "void dfs(int u, string s) {",
          "    if (u <= n) { code[u] = s.empty() ? \"0\" : s; return; }",
          "    dfs(tree[u].l, ______);        // 往左走记 0",
          "    dfs(tree[u].r, ______);        // 往右走记 1",
          "}",
        ].join("\n"),
        blanks: [["x.first + y.first"], ["s + \"0\"", "s + '0'"], ["s + \"1\"", "s + '1'"]],
        tip: "pair 的 first 是权值、second 是结点编号。新内部结点的权值就是两棵最小树的权值之和。",
        exp: "x.first + y.first 是合并后的权值，保证权小的叶子离根更远（编码更长），这就是哈夫曼编码总长最短的贪心原理。dfs 一路拼路径：左 0 右 1，到叶子时路径就是编码。"
      }
    ]
  },
  quiz: {
    basics: [
      {
        q: "int *p, q; 声明了几个指针？",
        opts: ["2 个", "1 个（p），q 是 int", "0 个", "编译错误"],
        a: 1,
        exp: "* 只修饰紧跟的变量，所以 p 是 int*，q 是普通 int。要两个指针得写 int *p, *q;"
      },
      {
        q: "关于 new / delete，说法正确的是？",
        opts: ["new 的一定用 delete，new[] 的一定用 delete[]", "都用 delete 就行", "都可以不释放", "delete 后指针自动变 nullptr"],
        a: 0,
        exp: "申请与释放的形式必须匹配；delete 也不会把指针置空，需要自己写 p = nullptr。"
      },
      {
        q: "函数写成 void f(int x) { x = 100; }，调用 f(a) 之后 a 的值是？",
        opts: ["变成 100", "不变，还是原来的值", "不确定", "编译错误"],
        a: 1,
        exp: "形参 x 是实参 a 的副本，改副本不影响 a。要让函数真的改到 a，必须传 int* 或 int&。"
      },
      {
        q: "int a[10]; int *p = a; 执行 p++ 之后，p 相对 a 前进了多少？",
        opts: ["1 个字节", "1 个 int（通常 4 字节）", "10 个字节", "4 个元素"],
        a: 1,
        exp: "指针算术以「所指类型的大小」为单位：p++ 前进 sizeof(int) 字节，此时 p 指向 a[1]。这就是数组名退化成指针后还能用 p[i] 的原因。"
      },
      {
        q: "执行 delete p; 之后，指针 p 本身处于什么状态？",
        opts: ["自动变成 nullptr", "仍指向原地址，成为悬空指针", "指向 0 号地址", "所指内存被清零"],
        a: 1,
        exp: "delete 只把内存还给系统，不会改指针变量的值。此时再访问就是未定义行为，标准做法是 delete 之后立刻 p = nullptr;"
      }
    ],
    seq: [
      {
        q: "顺序表在位置 pos 插入元素，元素搬移的方向是？",
        opts: ["从前往后", "从后往前", "随意", "不需要搬移"],
        a: 1,
        exp: "必须从最后一个元素开始往后挪一格，否则前面的值会覆盖后面还没搬的元素。删除则相反，从前往后搬。"
      },
      {
        q: "顺序表长度为 len，合法插入位置 pos 的范围是？",
        opts: ["1 ~ len", "1 ~ len+1", "0 ~ len-1", "0 ~ len"],
        a: 1,
        exp: "可以插在最后一个元素之后，所以上界是 len+1；位置是 1-based，下界是 1。"
      },
      {
        q: "长度为 n 的顺序表，删除第 i 个元素（1-based），要移动多少个元素？",
        opts: ["i 个", "n - i 个", "n - i + 1 个", "n 个"],
        a: 1,
        exp: "第 i 个后面还有 n-i 个元素，全部要往前挪一格。代进去验：删第 1 个要移 n-1 个，删最后一个移 0 个。"
      },
      {
        q: "长度为 n 的顺序表，等概率在任意合法位置插入，平均移动次数约为？",
        opts: ["n/2", "n", "n-1", "0"],
        a: 0,
        exp: "插入位置有 n+1 个，对应移动次数 0..n，平均 (0+1+…+n)/(n+1) = n/2。删除的平均移动次数是 (n-1)/2，比插入略小。"
      },
      {
        q: "两个长度分别为 n、m 的有序顺序表合并，最优时间复杂度是？",
        opts: ["O(n×m)", "O(n+m)", "O((n+m)log(n+m))", "O(1)"],
        a: 1,
        exp: "双指针归并：两个指针各扫一表，谁小取谁，每个元素只被访问一次，所以 O(n+m)。先拼起来再排序要 O((n+m)log(n+m))，更慢。"
      }
    ],
    list: [
      {
        q: "在 p 结点之后插入 s，正确的顺序是？",
        opts: ["p->next = s; s->next = p->next;", "s->next = p->next; p->next = s;", "两种都对", "两种都错"],
        a: 1,
        exp: "必须先让 s 接上后半段，再让 p 指向 s。先改 p->next 会丢掉原来的后继链，s->next 就指回自己了。"
      },
      {
        q: "遍历单链表时，循环条件通常写？",
        opts: ["while (p->next)", "while (p)", "while (p != head)", "只能用 for 循环"],
        a: 1,
        exp: "while (p) 才能处理到最后一个结点；while (p->next) 会漏掉尾结点，空表时还会直接崩溃。"
      },
      {
        q: "已知 p 指向某结点，要删除 p 的后继结点，正确的操作是？",
        opts: ["先用临时指针存住 p->next，再让 p 跨过它，最后释放", "直接 delete p->next", "p = p->next", "p->next = nullptr"],
        a: 0,
        exp: "标准写法：Node *tmp = p->next; p->next = tmp->next; delete tmp; 必须先存住 tmp，跨过之后再释放；顺序反了就拿不到 tmp->next，后半段链表会断掉。"
      },
      {
        q: "一趟扫描找出单链表倒数第 k 个结点，正确做法是？",
        opts: ["先求长度再从头走", "快慢双指针，快的先走 k 步，再同步前进", "用栈把结点倒着存", "一趟扫描做不到"],
        a: 1,
        exp: "快指针先走 k 步，然后两指针一起走；快指针到尾时，慢指针正好落在倒数第 k 个。整体只扫一遍。"
      },
      {
        q: "在循环单链表（尾结点 next 指回头结点）中，判断 p 是尾结点的条件是？",
        opts: ["p->next == nullptr", "p == head", "p->next == head", "p->data == -1"],
        a: 2,
        exp: "循环链表里没有空指针，尾结点的 next 指回头结点，所以用 p->next == head 判断。想停在尾结点就写 while (p->next != head)。"
      }
    ],
    stack: [
      {
        q: "判断括号串是否匹配，核心依据是？",
        opts: ["左右括号数量相等", "遇左压栈、遇右弹栈并比对类型，最后栈为空", "字符串长度是偶数", "用队列逐个出队"],
        a: 1,
        exp: "数量相等只是必要条件。([)] 数量相等但不匹配，必须靠栈的「后进先出」保证嵌套顺序。"
      },
      {
        q: "把十进制 13 转成二进制，用栈的正确流程是？",
        opts: ["先压高位，最后弹出", "不断取余压栈，除到 0 后依次弹出", "直接输出余数", "用队列先进先出"],
        a: 1,
        exp: "第一次得到的余数是最低位，压栈后最后弹出，正好实现逆序。13 的过程是 1、0、1、1，弹出得到 1101。"
      },
      {
        q: "表达式求值里 OPTR 和 OPND 两个栈分别存什么？",
        opts: ["两个都存运算符", "OPTR 存运算符，OPND 存操作数", "OPTR 存操作数，OPND 存运算符", "两个都存操作数"],
        a: 1,
        exp: "OPTR（operator）存运算符，OPND（operand）存操作数。遇到新运算符要和 OPTR 栈顶比优先级，决定是直接压栈还是先弹出算一次。"
      },
      {
        q: "循环队列牺牲一个空位来区分队空与队满，队满条件是？",
        opts: ["rear == front", "(rear + 1) % MAX == front", "rear == MAX", "front == 0"],
        a: 1,
        exp: "队空是 rear == front，队满是 (rear+1) % MAX == front。正因为两个条件必须能区分开，才故意浪费一个单元。"
      },
      {
        q: "二叉树的层次遍历应该用什么结构辅助？",
        opts: ["栈", "队列", "优先队列", "哈希表"],
        a: 1,
        exp: "层次遍历要「先来先访问」，所以用队列：出队一个结点，就把它左右孩子依次入队。栈对应的深度优先，是先序/中序/后序的非递归写法。"
      }
    ],
    str: [
      {
        q: "KMP 中 next 数组记录的是？",
        opts: ["已匹配的字符数", "模式串前缀的最长相等前后缀长度", "文本串的滑动距离", "失配位置"],
        a: 1,
        exp: "lps[j] 表示前 j+1 个字符的最长相等前后缀长度；失配时 j = next[j] 就相当于把模式串右滑到还能利用已匹配前缀的位置。"
      },
      {
        q: "KMP 相比朴素匹配，时间复杂度提升的关键是？",
        opts: ["预处理更快", "主串指针 i 永不回退", "模式串更短", "使用了哈希"],
        a: 1,
        exp: "i 只前进不后退，j 靠 next 跳转，总复杂度 O(n+m)。朴素算法每个位置都要重比，最坏 O(nm)。"
      },
      {
        q: "同一个模式串，课本版 next 与右移版 next 的关系是？",
        opts: ["两版完全相同", "课本版 next[j+1] = 右移版 next[j] + 1", "课本版 = 右移版 - 1", "课本版只是多存了一个元素"],
        a: 1,
        exp: "课本版下标从 1 开始、next[1]=0；右移版从 0 开始、next[0]=-1。逐位看就是右移版 +1。以 ababaca 为例：右移版 -1 0 0 1 2 3 0，课本版 0 1 1 2 3 4 1。"
      },
      {
        q: "模式串 ababaca 的 lps 数组（最长相等前后缀）中，下标 4 处的值是多少？",
        opts: ["2", "3", "4", "0"],
        a: 1,
        exp: "下标 4 对应前 5 个字符 ababa，最长相等前后缀是 aba，长度 3。注意前后缀在这里重叠了（共用中间的 a），依然合法，lps 允许重叠。"
      },
      {
        q: "匹配成功后为什么写 j = next[j] 而不是把 j 归零？",
        opts: ["让代码更短", "为了能数出可重叠的子串，复用已匹配的前缀", "为了跳过重复字符", "两种写法没有区别"],
        a: 1,
        exp: "归零会漏掉重叠的匹配：在 aaa 里找 aa 只能得到 1 个，正确是 2 个。j = next[j] 保留了「上次匹配的末尾还能当下一段的前缀」这个信息。题目要求不重叠时，才归零并把 i 往后挪。"
      }
    ],
    tree: [
      {
        q: "顺序存储的二叉树中，下标 i 的右孩子是？",
        opts: ["i+1", "2i", "2i+1", "i/2"],
        a: 2,
        exp: "左孩子 2i、右孩子 2i+1、父亲 i/2（整数除法）。下标 0 通常不用，值 0 表示空结点。"
      },
      {
        q: "三种遍历中，最后访问根结点的是？",
        opts: ["先序", "中序", "后序", "都一样"],
        a: 2,
        exp: "先序：根左右；中序：左根右；后序：左右根。所以后序最后访问根，这也是后序常用来先释放子树的原因。"
      },
      {
        q: "n 个结点的二叉链表（left / right 两个指针域）中，空指针域有多少个？",
        opts: ["n", "n-1", "n+1", "2n"],
        a: 2,
        exp: "共 2n 个指针域；除根以外每个结点都被一个指针指向，用掉 n-1 个；所以空的 = 2n-(n-1) = n+1。"
      },
      {
        q: "已知先序序列和中序序列，能否唯一确定一棵二叉树？",
        opts: ["能", "不能，可能有多棵", "还要再加后序", "只能确定树高"],
        a: 0,
        exp: "先序第一个是根，在中序里找到它就能分出左右子树，递归下去唯一。先序+后序则不行，分不清单个孩子是左还是右。"
      },
      {
        q: "一棵完全二叉树有 100 个结点，叶子结点有多少个？",
        opts: ["49", "50", "51", "不确定"],
        a: 1,
        exp: "完全二叉树满足 n0 = ⌈n/2⌉，n=100 时叶子 50 个。也可用 n0 = n2 + 1 推：n0+n1+n2 = 100，n1 只能是 0 或 1，得 n1=1、n0=50、n2=49。"
      }
    ]
  }
};
