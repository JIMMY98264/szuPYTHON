// @正确片段~典型错误@ 同时用于挖空与改错。模板使用 C++17。
window.REVIEW_BANK=[];
(function(){
function add(id,ch,pid,title,cost,goal,why,raw){
  const gaps=[];
  const code=raw.replace(/@([^@~]+)~([^@]+)@/g,(_,ok,bad,at)=>{
    gaps.push({ok,bad,line:raw.slice(0,at).split('\n').length-1});return ok;
  });
  REVIEW_BANK.push({id,ch,pid:'id'+pid,title,cost,goal,why,code,gaps,raw});
}
add('ref','basics',51,'引用交换','O(1) · O(1)','交换调用者的两个整数。','引用直接绑定实参。先存旧 a，第二次赋值才能找回它。',`void exchange2(int @&a~a@, int &b) {
    int t = a;
    a = b;
    b = @t~a@;
}`);
add('max','basics',38,'首次最大值','O(n) · O(1)','非空数组中返回最大值首次出现的下标。','m 存下标。相等时不更新，才能保留第一个最大值。',`int firstMax(int a[], int n) {
    int m = 0;
    for (int i=1; i<n; ++i)
        if (a[i] @>~>=@ a[m]) m = @i~a[i]@;
    return m;
}`);
add('ins','seq',65,'顺序表插入','O(n) · O(1)','给定有空余容量的数组，在合法下标 p 插入 x，更新长度。','逆向移动防止覆盖未搬走的数据。p 本身由 x 填入。',`void insertAt(int a[], int &n, int p, int x) {
    for (int i=n; @i>p~i>=p@; --i)
        a[i] = @a[i-1]~a[i+1]@;
    a[p] = x;
    ++n;
}`);
add('del','seq',66,'顺序表删除','O(n) · O(1)','删除合法下标 p 的元素，保持其他元素顺序。','最后一次读 a[n-1]，写 a[n-2]，循环必须提前一格停止。',`void eraseAt(int a[], int &n, int p) {
    for (int i=p; @i<n-1~i<n@; ++i)
        a[i] = @a[i+1]~a[i-1]@;
    --n;
}`);
add('merge','seq',67,'两路归并','O(n+m) · O(1) 不计输出','把两个升序数组合到独立数组 c。','两边都有数时比较表头，任何一边耗尽后复制另一边。相等先取左边。',`void merge2(int a[], int n, int b[], int m, int c[]) {
    int i=0,j=0,k=0;
    while (@i<n && j<m~i<n || j<m@)
        c[k++] = a[i]<=b[j] ? a[i++] : @b[j++]~b[i++]@;
    while (i<n) c[k++]=a[i++];
    while (j<m) c[k++]=b[j++];
}`);
add('link','list',69,'链表后插','O(1) · O(1)','把独立结点 x 接到非空结点 p 之后。Node 有 next 指针。','先保存后继再改前驱。反过来写会让 x 指向自身。',`void after(Node* p, Node* x) {
    x->next = @p->next~p@;
    p->next = @x~x->next@;
}`);
add('unlink','list',69,'链表删除','O(1) · O(1)','删除 p 后面由 new 创建的结点，p 和后继均存在。','先保存待删结点，绕过去后释放它。释放 p 会破坏前驱。',`void removeNext(Node* p) {
    Node* q = @p->next~p@;
    p->next = @q->next~q@;
    delete q;
}`);
add('reverse','list',70,'单链表逆置','O(n) · O(1)','逆置无头结点的单链表，返回新表首。','断链前保存 next。pre 是已逆置部分的表首，cur 是待处理部分。',`Node* reverseList(Node* cur) {
    Node* pre = nullptr;
    while (cur) {
        Node* next = @cur->next~pre@;
        cur->next = pre;
        pre = cur;
        cur = @next~cur->next@;
    }
    return pre;
}`);
add('bracket','stack',105,'圆括号匹配','O(n) · O(n)','只含左右圆括号，判断是否匹配。','右括号出现时立即检查是否有左括号，结束时还要排除多余左括号。',`bool valid(string s) {
    stack<char> st;
    for (char c:s) {
        if (c=='(') st.push(c);
        else if (@st.empty()~!st.empty()@) return false;
        else st.pop();
    }
    return @st.empty()~true@;
}`);
add('queue','stack',108,'循环队列入队','O(1) · O(1)','容量 N，空一格判满。f 指队头，r 指下一个写入位。','取模让尾指针绕回 0。若下一格是队头就不能再写。',`bool pushQ(int q[],int N,int f,int &r,int x) {
    if (@(r+1)%N~r+1@ == f) return false;
    q[r] = x;
    r = @(r+1)%N~r-1@;
    return true;
}`);
add('bf','str',142,'朴素匹配 BF','O(nm) · O(1)','在文本 s 中找非空模式 p 的首次下标，失败返回 -1。','最后合法起点是 n-m，每次换起点都从模式首字符重新比较。',`int bf(const string& s,const string& p) {
    int n=s.size(),m=p.size();
    for (int i=0;@i<=n-m~i<n-m@;++i) {
        int j=0;
        while (j<m && @s[i+j]~s[j]@==p[j]) ++j;
        if (j==m) return i;
    }
    return -1;
}`);
add('lps','str','142_1','前缀表 LPS','O(m) · O(m)','生成每个前缀的最长相等真前后缀长度。','j 是已匹配长度，缩短到此前前缀的最长边界。不要混用以 -1 开头的 next。',`vector<int> prefix(const string& p) {
    vector<int> lps(p.size());
    for (int i=1,j=0;i<(int)p.size();++i) {
        while (j && p[i]!=p[j]) j=@lps[j-1]~lps[j]@;
        if (p[i]==p[j]) ++j;
        lps[i]=@j~i@;
    }
    return lps;
}`);
add('kmp','str',145,'KMP 重叠计数','O(n) · O(1) 已有前缀表','输入文本、非空模式和 LPS 表，统计可重叠匹配次数。','失配时文本字符不动。完整命中后保留可复用的后缀，例如 aaa 在 aaaa 中出现两次。',`int countKMP(const string& s,const string& p,const vector<int>& lps) {
    int j=0,cnt=0;
    for (char c:s) {
        while (j && c!=p[j]) j=@lps[j-1]~j-1@;
        if (c==p[j]) ++j;
        if (j==(int)p.size()) {
            ++cnt;
            j=@lps[j-1]~0@;
        }
    }
    return cnt;
}`);
add('pre','tree',178,'先序遍历','O(n) · O(h)','Tree 结点含 val、left、right。打印根、左、右。','空指针直接返回。打印移到两次递归之间就是中序，移到最后就是后序。',`void preorder(Tree* t) {
    if (@!t~t@) return;
    cout << t->val;
    preorder(@t->left~t->right@);
    preorder(t->right);
}`);
add('height','tree',162,'递归树高','O(n) · O(h)','空树高为 0，按结点层数计算非空树高。','左右子树先返回结果，较高的一边再加当前根所在的一层。',`int height(Tree* t) {
    if (!t) return @0~1@;
    int l=height(t->left);
    int r=height(t->right);
    return @max(l,r)~l+r@ + 1;
}`);
add('level','tree',155,'层序遍历','O(n) · O(最大层宽)','逐层从左向右打印非空结点。','先进先出。先把左孩子放入队尾，再放右孩子。',`void level(Tree* t) {
    if (!t) return;
    queue<Tree*> q;
    q.push(t);
    while (@!q.empty()~q.empty()@) {
        Tree* u=q.@front()~back()@;
        q.pop();
        cout << u->val;
        if (u->left) q.push(u->left);
        if (u->right) q.push(u->right);
    }
}`);
add('leaf','tree',179,'叶子计数','O(n) · O(h)','统计没有孩子的结点数量。','只有一个孩子的结点不是叶子。左右子树叶子数应相加。',`int leaves(Tree* t) {
    if (!t) return 0;
    if (@!t->left && !t->right~!t->left || !t->right@) return 1;
    return leaves(t->left) @+~-@ leaves(t->right);
}`);
add('dfs','graph',203,'深度优先 DFS','O(V+E) · O(V)','邻接表 g，从 u 出发遍历可达点，seen 初始为 0。','递归前先标记，遇到环才不会反复进入同一顶点。',`void dfs(int u,const vector<vector<int>>& g,vector<int>& seen) {
    seen[u]=@1~0@;
    cout << u;
    for (int v:g[u])
        if (@!seen[v]~seen[v]@) dfs(v,g,seen);
}`);
add('bfs','graph',204,'广度优先 BFS','O(V+E) · O(V)','从 s 开始按邻接表顺序分层访问可达顶点。','入队时就标记，避免不同前驱重复放入同一个顶点。队头出，队尾进。',`void bfs(int s,const vector<vector<int>>& g) {
    vector<int> seen(g.size());
    queue<int> q;
    seen[s]=1; q.push(s);
    while (!q.empty()) {
        int u=q.@front()~back()@; q.pop();
        cout << u;
        for (int v:g[u]) if (!seen[v]) {
            @seen[v]=1~seen[u]=1@;
            q.push(v);
        }
    }
}`);
add('topo','graph',207,'拓扑排序','O(V+E) · O(V)','输入邻接表与入度副本。输出拓扑序，返回能否排完。','删去出边使后继入度减一，变为零时入队。有环就不能取完。',`bool topo(const vector<vector<int>>& g,vector<int> deg) {
    queue<int> q;
    int n=g.size(),k=0;
    for (int i=0;i<n;++i) if (!deg[i]) q.push(i);
    while (!q.empty()) {
        int u=q.front(); q.pop();
        cout << u; ++k;
        for (int v:g[u]) if (@--deg[v]~deg[v]--@==0) q.push(v);
    }
    return @k==n~k>0@;
}`);
for(const mst of [false,true]){
add(mst?'prim':'dijkstra','graph',mst?216:211,mst?'Prim 最小生成树':'Dijkstra 最短路','O(V²) · O(V)',
'非空'+(mst?'连通无向':'非负权')+'图，邻接矩阵 w，缺边 INF=1e9，权重绝对值及有限路径总长小于 INF。从 0 返回'+(mst?'各点接入树时的边权。':'各点最短距离。'),
mst?'只比较接入树的一条边，不加此前路径。把最终数组求和即树的总权。':'距离表示从源点出发的累计代价。选出未确定的最小值，才可以定点。',
`vector<int> ${mst?'prim':'dijkstra'}(const vector<vector<int>>& w) {
    int n=w.size(),INF=1000000000;
    vector<int> d(n,INF),vis(n);
    d[0]=0;
    for (int k=0;k<n;++k) {
        int u=-1;
        for (int i=0;i<n;++i)
            if (!vis[i] && (u<0 || @d[i]<d[u]~d[i]>d[u]@)) u=i;
        if (u<0 || d[u]==INF) break;
        vis[u]=1;
        for (int v=0;v<n;++v) if (!vis[v] && w[u][v]<INF)
            d[v]=min(d[v],@${mst?'w[u][v]~d[u]+w[u][v]':'d[u]+w[u][v]~w[u][v]'}@);
    }
    return d;
}`);
}
add('kruskal','graph',217,'Kruskal 选边','O(E log E + V + E log V) · O(V) 不计边表','无向图边为 (权,u,v)，顶点编号从 0 开始。用按大小合并的并查集输出森林总权。','两个端点的根相同就会形成环。小树挂在大树下面，控制查找深度。',`long long forest(int n,vector<tuple<int,int,int>>& edges) {
    vector<int> p(n,-1);
    sort(edges.begin(),edges.end());
    long long sum=0;
    for (auto [w,u,v]:edges) {
        while (p[u]>=0) u=p[u];
        while (p[v]>=0) v=p[v];
        if (@u==v~u!=v@) continue;
        if (p[u]>p[v]) swap(u,v);
        p[u]+=p[v];
        @p[v]=u~p[u]=v@;
        sum+=w;
    }
    return sum;
}`);
add('linear','search',246,'顺序查找','O(n) · O(1)','返回 x 首次出现的下标；找不到返回 -1。','从左到右。失败要等所有候选都排除后才能返回。',`int linear(int a[], int n, int x) {
    for (int i=0;@i<n~i<=n@;++i)
        if (a[i]==x) return @i~a[i]@;
    return -1;
}`);
add('binary','search',247,'折半查找','O(log n) · O(1)','升序数组，返回任意一个 x 的下标，失败返回 -1。','闭区间只剩一个数时仍要比较。排除 mid 才能保证区间缩小。',`int binary(int a[], int n, int x) {
    int l=0,r=n-1;
    while (@l<=r~l<r@) {
        int m=l+(r-l)/2;
        if (a[m]==x) return m;
        if (a[m]<x) l=@m+1~m@;
        else r=m-1;
    }
    return -1;
}`);
add('bst','search',250,'BST 查找','O(h) · O(1)','左小右大，返回键为 x 的结点或空指针。','当前键比目标大时向左走，每次只访问一棵子树。',`Tree* findKey(Tree* t,int x) {
    while (@t && t->val!=x~t || t->val!=x@)
        t=x<t->val ? @t->left~t->right@ : t->right;
    return t;
}`);
add('bstIns','search',249,'BST 插入','O(h) · O(h)','返回插入 x 后的树根，重复值放右侧。Tree 字段依次为 val、left、right。','递归返回的是新子树根，要接回父结点。空指针处才创建结点。',`Tree* put(Tree* t,int x) {
    if (!t) return new Tree{x,nullptr,nullptr};
    if (@x<t->val~x<=t->val@) t->left=put(t->left,x);
    else t->right=put(@t->right~t->left@,x);
    return t;
}`);
add('hash','search',254,'线性探测','最坏 O(m) · O(1)','表长 m>0，非负键，-1 为空，无删除。返回键所在下标或 -1。','发生冲突就向后一格并取模。最多探测 m 次，防止满表死循环。',`int probe(int a[],int m,int x) {
    int i=x%m;
    for (int k=0;@k<m~k<m-1@;++k) {
        if (a[i]==x) return i;
        if (a[i]==-1) break;
        i=@(i+1)%m~i+1@;
    }
    return -1;
}`);
add('sqrt','search',257,'整数平方根','O(log x) · O(1)','非负 int 范围内，返回平方不超过 x 的最大整数。','用除法避免乘法溢出。满足条件就记录候选，继续向右找。',`int rootFloor(int x) {
    int l=1,r=x,ans=0;
    while (l<=r) {
        int m=l+(r-l)/2;
        if (@m<=x/m~m<x/m@) { ans=m; l=m+1; }
        else @r=m-1~r=m@;
    }
    return ans;
}`);
add('insert','sort',280,'直接插入','O(n²) · O(1)','升序，稳定。把新数插入左侧有序区。','右移结束后 j 在空位左边。先判断 j 合法，再访问数组。',`void insertion(int a[],int n) {
    for (int i=1;i<n;++i) {
        int key=a[i],j=i-1;
        while (j>=0 && @a[j]>key~a[j]<key@) {
            a[j+1]=a[j];
            --j;
        }
        a[@j+1~j@]=key;
    }
}`);
add('shell','sort',277,'希尔排序','折半增量最坏 O(n²) · O(1)','按题目要求降序，每组做跨步插入。','小于 key 的元素向右移 gap 格，最后一轮 gap=1。',`void shell(int a[],int n) {
    for (int g=n/2;g>0;g/=2)
        for (int i=g;i<n;++i) {
            int key=a[i],j=i-g;
            while (j>=0 && @a[j]<key~a[j]>key@) {
                a[j+g]=a[j];
                @j-=g~--j@;
            }
            a[j+g]=key;
        }
}`);
add('select','sort',275,'简单选择','O(n²) · O(1)','每趟选最小值，升序排列。','m 只保存候选下标。整趟扫描完成后才交换。',`void selection(int a[],int n) {
    for (int i=0;i<n-1;++i) {
        int m=@i~0@;
        for (int j=i+1;j<n;++j)
            if (a[j]<a[m]) m=j;
        if (m!=i) swap(a[i],@a[m]~a[i+1]@);
    }
}`);
add('bubble','sort',281,'冒泡计数','O(n²) · O(1)','升序排列，返回交换次数。','右端 i 个数已就位。只在严格逆序时交换，相等时保留顺序。',`long long bubble(int a[],int n) {
    long long cnt=0;
    for (int i=0;i<n-1;++i)
        for (int j=0;@j<n-1-i~j<n-i@;++j)
            if (@a[j]>a[j+1]~a[j]>=a[j+1]@) {
                swap(a[j],a[j+1]);
                ++cnt;
            }
    return cnt;
}`);
add('quick','sort',282,'快速排序','平均 O(n log n) · 栈最坏 O(n)','把闭区间 [l,r] 升序排列，用首元素作枢轴。','左端先空，先从右找小数。递归范围排除已归位的枢轴。原题还要记录单元素区间。',`void quick(int a[],int l,int r) {
    if (l>=r) return;
    int i=l,j=r,p=a[l];
    while (i<j) {
        while (i<j && @a[j]>=p~a[j]<=p@) --j;
        a[i]=a[j];
        while (i<j && a[i]<=p) ++i;
        a[j]=a[i];
    }
    a[i]=p;
    quick(a,l,@i-1~i@);
    quick(a,i+1,r);
}`);
add('heap','sort',279,'大根堆排序','O(n log n) · O(1)','从最后一个非叶子开始建堆，不断把最大值送到末尾。','下标从 0 开始，左孩子为 2i+1。选较大孩子上移，已排好的尾部不再入堆。',`void heapSort(int a[],int n) {
    auto down=[&](int i,int size){
        while (@2*i+1~2*i@ < size) {
            int j=2*i+1;
            if (j+1<size && @a[j+1]>a[j]~a[j+1]<a[j]@) ++j;
            if (a[i]>=a[j]) break;
            swap(a[i],a[j]); i=j;
        }
    };
    for (int i=n/2-1;i>=0;--i) down(i,n);
    for (int i=n-1;i>0;--i) { swap(a[0],a[i]); down(0,i); }
}`);
add('ms','sort',283,'归并排序','O(n log n) · O(n)','半开区间 [l,r)，临时数组 b 与 a 等长。稳定升序。','两边递归完成后取较小者。相等先取左边，归并后写回原区间。',`void ms(int a[],int b[],int l,int r) {
    if (@r-l<=1~r==l@) return;
    int m=l+(r-l)/2,i=l,j=m,k=l;
    ms(a,b,l,m); ms(a,b,m,r);
    while (i<m && j<r)
        b[k++]=a[i]<=a[j]?a[i++]:a[j++];
    while (i<m) b[k++]=a[i++];
    while (j<r) b[k++]=a[j++];
    for (int t=l;@t<r~t<=r@;++t) a[t]=b[t];
}`);
const units=[
['graph','图','建模与遍历','先画图，再标出每步可用的边。',['DFS 递归深入，BFS 用队列逐层扩展','Prim 看接入边，Dijkstra 看累计距离','拓扑排序看入度，Kruskal 用并查集判环'],'能否解释生成树与最短路径树的差别？',[
['无权图求最少边数，优先用哪个算法？','DFS|BFS|Prim|拓扑排序',1,'BFS 按距离分层，第一次到达就是最少边数。'],
['BFS 在何时标记可避免重复入队？','入队时|出队后|遍历结束|队空时',0,'多个前驱可能同时发现同一邻点。'],
['拓扑排序只取出了 5 个顶点中的 4 个，说明什么？','图一定不连通|存在负权|有向图有环|恰好一条边',2,'剩余顶点均有入边，沿前驱追溯必遇环。'],
['已知 d[u]=4，边权 3，d[v]=9。Dijkstra 松弛后 d[v] 是？','3|4|9|7',3,'取 min(9,4+3)。'],
['Kruskal 遇到端点已连通的边时应如何做？','保留|跳过|清空树|加倍边权',1,'已有路径，再加这条边就会成环。']]],
['search','查找','边界与比较','每次比较后，说出仍可能包含答案的范围。',['闭区间 l<=r，排除 mid','BST 中序有序，性能取决于树高','散列冲突要有探测上限'],'能否手算一次失败查找的比较次数？',[
['闭区间 [4,4] 还有几个候选？','0|2|1|4',2,'端点相同仍有一个元素。'],
['折半查找要求数组满足什么条件？','有序|没有重复|长度为偶数|从 1 编号',0,'有序才能排除一半。'],
['向空 BST 依次插入 1、2、3、4，高度按层数计为？','1|2|3|4',3,'每次向右，形成单链。'],
['线性探测表长 7，下标 6 冲突后探测哪里？','7|0|5|1',1,'(6+1)%7=0。'],
['升序 [1,3,5,7,9] 搜索 4，向下取中点，依次比较什么？','5、3|5、7|5、1、3|1、3、5',2,'先比较下标 2，再在 [0,1] 中取 0，最后取 1。']]],
['sort','排序','逐趟推演','区分已有序、已归位和仍待处理的区间。',['插入腾位置，选择记最小下标','冒泡的交换数等于逆序对数','快排左右扫描，归并先分后合'],'能否从第二趟结果反推可能的排序方法？',[
['直接插入升序，遇到相等元素时如何保持稳定？','继续右移|停止移动|交换首尾|删掉重复值',1,'仅移动严格更大的数。'],
['简单选择排序对 5 个数总共比较几次？','4|5|8|10',3,'4+3+2+1=10，与初始排列无关。'],
['[3,1,2] 升序冒泡要交换几次？','2|1|3|0',0,'3 分别与 1、2 构成逆序。'],
['首元素为枢轴，首位先空，哪边先找？','左找小|左找大|右找小|右找大',2,'小数填左坑，随后大数填右坑。'],
['希尔排序保证全数组有序的最后增量是？','0|1|2|n',1,'增量 1 使所有元素属于同一组。']]]];
for(const [key,title,tag,goal,must,check,qs] of units){
 COURSE.path.push({key,title,tag,goal,must,check,no:COURSE.path.length+1});
 COURSE.quiz[key]=qs.map(([q,opts,a,exp])=>({q,opts:opts.split('|'),a,exp}));
 COURSE.fill[key]=REVIEW_BANK.filter(t=>t.ch===key).slice(0,6).map(t=>({
  pid:t.pid,title:t.title,ctx:t.goal,code:t.raw.replace(/@[^@]+@/g,'______'),blanks:t.gaps.map(g=>[g.ok]),tip:t.why.split('。')[0],exp:t.why
 }));
}
// 新题追加到原练习后面，保留已有本地答题记录的索引。
for(const [q,opts,a,exp] of [
 ['按小顶堆原地排序，交换堆顶和堆尾后应如何调整？','在整个数组重建堆|缩小有效堆后从根下筛|从堆尾上浮|直接结束',1,'尾部最小值已经归位，不能再纳入调整范围。'],
 ['二路归并 5 个字符串，段长依次为 1、2、4，整趟输出几次？','2|4|5|3',3,'每趟输出一次。最后一个单独的字符串也要复制。'],
 ['冒泡排序中，交换一对相邻逆序元素后，逆序对数如何变化？','减 1|减 2|不变|取决于距离',0,'两元素相邻，其他元素相对它们的先后顺序都没改变。'],
 ['奥运排行榜中，某队四项名次为 3、2、2、4，应输出什么？','3:1|2:3|2:2|4:4',2,'名次 2 最好，方式 2 和 3 并列时选较小的 2。'],
 ['排列 [0,2,1] 只能与 0 交换，最少交换几次？','1|3|2|0',1,'非平凡环 (1,2) 不含 0，需要借入和归还 0，合计 2+1 次。']
])COURSE.quiz.sort.push({q,opts:opts.split('|'),a,exp});
function fillSort(pid,title,ctx,code,answers,tip,exp){
 COURSE.fill.sort.push({pid:'id'+pid,title,ctx,code,blanks:answers.map(x=>x.split('|')),tip,exp});
}
fillSort(279,'小顶堆降序 · 缩小有效区','下标从 1 开始，size 是交换前堆的元素个数。','swap(a[1], a[size]);\nsift(a, 1, ______);\nprintLine(a, ______);',['size-1','n'],'有效堆与打印范围不同。','归位的最小值不再参与筛选，输出仍包含全部 n 个数。');
fillSort(283,'二路归并 · 降序比较','两个有序段为 [l,mid)、[mid,r)，相等时优先选左段。','while (i < ______ && j < r) {\n    if (src[i] ______ src[j]) dst[k++] = src[i++];\n    else dst[k++] = src[j++];\n}',['mid','>='],'两段的右端点均不包含在内。','左段在 mid 前结束。用 >= 保证字典序降序且相等时稳定。');
fillSort(285,'大数据量冒泡 · 逆序计数','从左向右升序冒泡，外层 i 从 0 开始，cnt 初值 0。','for (int j=0; j<______; ++j) {\n    if (a[j] > a[j+1]) {\n        swap(a[j],a[j+1]);\n        ______;\n    }\n}',['n-1-i|n-i-1','++cnt|cnt++|cnt+=1|cnt=cnt+1'],'最右边 i 个数已经归位。','相邻比较会读 j+1，且只在交换时累加。');
fillSort(287,'奥运排行榜 · 比例与并列','xa/pa 与 xb/pb 的分母都为正。按方式编号从小到大遍历。','bool better = xa * pb ______ xb * pa;\nif (rk[id][k] ______ bestRank) {\n    bestRank = rk[id][k];\n    bestWay = k+1;\n}',['>','<'],'成绩越大越好，名次越小越好。','只有成绩严格更好才排在前面。相同名次保留先出现的方式。');
fillSort(294,'与零交换 · 环分解','base 为所有非平凡环的长度减一之和，cycles 为非平凡环数。','int freeCycles = (a[0] != 0) ? ______ : 0;\nlong long ans = base + 2LL * (______);',['1','cycles-freeCycles'],'0 最多属于一个非平凡环。','含 0 的环不必借还 0，其他非平凡环各加 2。');
})();
