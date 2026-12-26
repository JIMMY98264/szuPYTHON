// 每个快照绑定模板中的行号（从 1 开始）。演示只读输入，不执行用户代码。
window.traceAlgorithms=function(id,input){
 const t=REVIEW_BANK.find(t=>t.id===id), frames=[], stack=[], done=new Set(), selected=[];
 let code=t?.code.split('\n')||[], title=t?.title, a=[],graph=null,tags=[],stats={},out='';
 const add=(line,msg,hot=[],vars='')=>{
  if(!code[line-1])throw Error('行号错误 '+id+line);
  frames.push({line,msg,hot:[...hot],vars,a:[...a],stack:[...stack],done:[...done],selected:[...selected],out,stats:{...stats}});
 };
 const tree=['pre','in','post','height','leaf'].includes(id);
 if(tree){
  graph={pos:[[150,23],[76,83],[224,83],[39,145],[112,145],[260,145]],edges:[[0,1],[0,2],[1,3],[1,4],[2,5]]};
  a=Array.from(input.trim().toUpperCase());
  if(!/^[A-Z0-9]{6}$/.test(a.join(''))||new Set(a).size!==6)throw Error('请输入 6 个不同的字母或数字，按图中从上到下、从左到右排列。');
  const kids=[[1,2],[3,4],[-1,5],[-1,-1],[-1,-1],[-1,-1]];
  const order={pre:'根左右',in:'左根右',post:'左右根'}[id];
  if(order){
   title={pre:'先序遍历',in:'中序遍历',post:'后序遍历'}[id];
   code=['void visit(Tree* t) {','    if (!t) return;',...[...order].map(v=>'    '+({根:'cout << t->val;',左:'visit(t->left);',右:'visit(t->right);'})[v]),'}'];
  }
  function visit(u){
   const name=a[u]||'∅';
   stack.push(name);
   add(2,u<0?'空指针，立即返回上一层。':'进入 '+name+'，检查是否为空。',u<0?[]:[u],'t = '+name);
   if(u<0){stack.pop();return 0}
   const [l,r]=kids[u];let z=0;
   if(order){
    [...order].forEach((op,k)=>{
     if(op==='根'){out+=name;done.add(u);add(k+3,'访问 '+name+'，追加到输出序列。',[u],'t = '+name)}
     else{add(k+3,'暂停 '+name+'，进入'+op+'子树。',[u],'t = '+name);visit(op==='左'?l:r)}
    });
    add(6,'完成 '+name+'，弹栈后回到'+(stack.at(-2)||'调用者')+'。',[u]);
   }else if(id==='leaf'&&l<0&&r<0){
    z=1;done.add(u);add(3,name+' 没有孩子，贡献 1 个叶子。',[u],'return 1');
   }else{
    add(id==='leaf'?4:3,'递归计算左子树。',[u]);let x=visit(l);
    add(4,'左侧返回 '+x+'，保留它，继续右侧。',[u],'左 = '+x);let y=visit(r);
    z=id==='leaf'?x+y:Math.max(x,y)+1;done.add(u);
    add(id==='leaf'?4:5,'左右都已返回，'+(id==='leaf'?'相加。':'取较大值再加一层。'),[u],'左 = '+x+'   右 = '+y+'   返回 '+z);
   }
   stack.pop();return z;
  }
  const z=visit(0);if(!order)out=String(z);add(frames.at(-1).line,'根调用结束，调用栈清空。');
 }else if(['bfs','dfs','prim','dijkstra','kruskal'].includes(id)){
  const w=input.trim().split(/[ ,，]+/).map(Number);
  if(w.length!==7||w.some(x=>!Number.isInteger(x)||x<1||x>99))throw Error('按 AB、AC、BC、BD、CE、DE、EF 输入 7 个 1 到 99 的整数边权。');
  const edges=[[0,1],[0,2],[1,2],[1,3],[2,4],[3,4],[4,5]].map(([u,v],i)=>[u,v,w[i]]);
  graph={pos:[[26,85],[107,27],[107,143],[206,27],[206,143],[277,85]],edges};
  a=[...'ABCDEF'];const g=a.map(()=>[]);
  for(const [u,v,c] of edges){g[u].push([v,c]);g[v].push([u,c])}
  if(id==='dfs'){
   function go(u){
    stack.push(a[u]);done.add(u);add(2,'先标记 '+a[u]+'，防止环路重复访问。',[u],'u = '+a[u]);
    out+=a[u];add(3,'输出当前点。',[u]);
    for(const [v] of g[u]){
     add(5,done.has(v)?'邻点已经发现，跳过。':'遇到新邻点，递归深入。',[u,v],a[u]+' → '+a[v]);
     if(!done.has(v)){selected.push([u,v]);go(v)}
    }
    stack.pop();add(6,'邻点检查完毕，返回上一层。',[u]);
   }
   go(0);
  }else if(id==='bfs'){
   const q=[0],s=()=> '队头 → '+(q.map(i=>a[i]).join(' ')||'空');
   done.add(0);add(4,'A 入队并标记。',[0],s());
   while(q.length){
    const u=q.shift();add(6,'从队头取出 '+a[u]+'。',[u],s());out+=a[u];add(7,'输出 '+a[u]+'。',[u],s());
    for(const [v] of g[u])if(!done.has(v)){
     selected.push([u,v]);done.add(v);add(9,'发现 '+a[v]+'，先标记。',[u,v],s());q.push(v);add(10,'加入队尾，等待本层处理完。',[v],s());
    }
   }add(5,'队列为空，遍历结束。',[],s());
  }else if(id==='kruskal'){
   let p=a.map(()=>-1),sum=0;
   const root=i=>p[i]<0?i:root(p[i]);
   const table=()=> '根编号 '+a.map((v,i)=>a[root(i)]).join(' ');
   add(3,'按权值从小到大考察边。',[],table());
   for(let [u,v,c] of [...edges].sort((a,b)=>a[2]-b[2]||a[0]-b[0]||a[1]-b[1])){
    const pair=[u,v],e=a[u]+a[v]+' = '+c;u=root(u);v=root(v);
    add(8,u===v?'两端已连通，选它会成环。':'两端属于不同集合，可以选。',pair,e+' · '+table());
    if(u===v)continue;
    if(p[u]>p[v])[u,v]=[v,u];p[u]+=p[v];p[v]=u;sum+=c;selected.push(pair);pair.forEach(i=>done.add(i));
    out='总权 '+sum;add(12,'合并集合并累加边权。',pair,table());
   }
  }else{
   const mst=id==='prim',d=[0,Infinity,Infinity,Infinity,Infinity,Infinity],par=[];
   const table=()=> 'A–F   '+d.map(x=>isFinite(x)?x:'∞').join('  ');
   add(4,mst?'从 A 接入生成树。':'源点 A 到自身距离为 0。',[0],table());
   for(let k=0;k<6;k++){
    let u=-1;
    for(let i=0;i<6;i++)if(!done.has(i)&&(u<0||d[i]<d[u]))u=i;
    if(par[u]!=null)selected.push([par[u],u]);done.add(u);out=mst?'总权 '+[...done].reduce((s,i)=>s+d[i],0):'已确定 '+[...done].map(i=>a[i]).join('');
    add(10,'选定 '+a[u]+(par[u]!=null?'，前驱 '+a[par[u]]:'')+'。',[u],table());
    for(const [v,c] of g[u])if(!done.has(v)){
     const x=mst?c:d[u]+c,ok=x<d[v];if(ok){d[v]=x;par[v]=u}
     add(12,a[u]+'→'+a[v]+'，候选 '+(mst?'边权 '+c:d[u]+' + '+c+' = '+x)+(ok?'，更新。':'，无需改动。'),[u,v],table());
    }
   }add(14,mst?'所有点已经接入，求和得到树权。':'各点距离均已确定。',[],table());
  }
 }else if(['bf','kmp'].includes(id)){
  const [s,p,...rest]=input.trim().split(/[ ,，]+/);
  if(!p||rest.length||!/^\w{1,14}$/.test(s)||!/^\w{1,8}$/.test(p))throw Error('输入英文文本和模式，用空格分开，长度分别不超过 14 和 8。');
  const lps=[0];for(let i=1,j=0;i<p.length;i++){while(j&&p[i]!==p[j])j=lps[j-1];if(p[i]===p[j])j++;lps[i]=j}
  a=[...s];stats.比较=0;
  function show(line,i,j,msg){add(line,msg,[i],'i='+i+'  j='+j+'  模式 '+p);frames.at(-1).pattern={p,start:i-j,j}}
  code=['int i=0,j=0;','while (i<n && j<m) {','    if (s[i]==p[j]) { ++i; ++j; }',id==='bf'?'    else { i=i-j+1; j=0; }':'    else if (j) j=lps[j-1];','    '+(id==='bf'?'// 从新起点再试':'else ++i;'),'}','return j==m ? i-m : -1;'];
  title=id==='bf'?'BF 首次匹配':'KMP 首次匹配';
  let i=0,j=0;show(1,i,j,id==='bf'?'失配就换起点。':'LPS = '+lps.join(' '));
  while(i<s.length&&j<p.length){
   stats.比较++;
   if(s[i]===p[j]){show(3,i,j,'字符相同，文本与模式一起前进。');i++;j++}
   else if(id==='bf'){show(4,i,j,'失配，起点后移一格，模式从头开始。');i=i-j+1;j=0}
   else if(j){show(4,i,j,'失配，文本不退，j 回退到 '+lps[j-1]+'。');j=lps[j-1]}
   else{show(5,i,j,'首字符不同，推进文本。');i++}
  }
  out=j===p.length?'下标 '+(i-j):'未找到';add(7,'返回首次匹配结果。',j===p.length?Array.from({length:j},(_,k)=>i-j+k):[]);
 }else{
  if(!/^-?\d+(?:[ ,，]+-?\d+)*$/.test(input.trim()))throw Error('请用空格或逗号分隔整数。');
  a=input.trim().split(/[ ,，]+/).map(Number);
  if(!input.trim()||a.length>10||a.some(x=>!Number.isInteger(x)||Math.abs(x)>99))throw Error('请输入 1 至 10 个整数，范围 −99 到 99。');
  const n=a.length;
  if(id==='reverse'){
   const next=a.map((_,i)=>i+1<n?i+1:-1);
   const name=i=>i<0?'∅':String(i);
   let cur=0,pre=-1;
   function step(line,msg,tmp=-1){
    add(line,msg,[cur,pre],'pre='+name(pre)+'   cur='+name(cur)+'   next='+name(tmp));
    frames.at(-1).links=next.slice();frames.at(-1).pointers=[pre,cur,tmp];
   }
   step(2,'结点位置固定，观察每条 next 箭头如何反向。');
   while(cur>=0){let x=next[cur];step(4,'先保存原后继，避免断链。',x);next[cur]=pre;step(5,'当前结点指向已逆置的表首。',x);done.add(cur);pre=cur;step(6,'更新新表首。',x);cur=x;step(7,'继续处理原后继。',x)}
   out=[...a].reverse().join(' → ');step(9,'返回 pre，它现在是新表首。');
  }else if(['binary','linear'].includes(id)){
   const x=a.pop();if(!a.length)throw Error('最后一个数是目标值，前面还要输入数组。');a.sort((x,y)=>x-y);
   let l=0,r=a.length-1;stats.比较=0;
   const interval=()=>{frames.at(-1).range=[l,r]};
   while(l<=r){
    let m=id==='binary'?Math.floor((l+r)/2):l;stats.比较++;
    const vars='l='+l+'   r='+r+'   当前='+m+'   目标='+x;
    add(id==='binary'?5:3,'拿 '+a[m]+' 和 '+x+' 比较。',[m],vars);interval();
    if(a[m]===x){out='下标 '+m;done.add(m);break}
    if(id==='linear'||a[m]<x){l=m+1;add(id==='linear'?2:6,'左界移到 '+l+'。',[l],'l='+l+'   r='+r)}
    else{r=m-1;add(7,'右界缩小到 '+r+'。',[r],'l='+l+'   r='+r)}
    interval();
   }
   if(!out)out='未找到';add(out==='未找到'?(id==='linear'?4:9):frames.at(-1).line,out,[]);interval();
  }else{
   stats={比较:0,交换:0,写入:0};
   function swap(i,j){[a[i],a[j]]=[a[j],a[i]];stats.交换++;stats.写入+=2}
   add(1,'从相同输入出发。蓝色为当前操作，绿色为已归位。');
   if(id==='select'||id==='bubble'){
    for(let i=0;i<n-1;i++){
     let m=i,b=id==='bubble';
     for(let j=b?0:i+1;j<(b?n-1-i:n);j++){
      let u=b?j:m,v=b?j+1:j,yes=a[u]>a[v];stats.比较++;
      add(5,yes?(b?'左大右小，需要交换。':'发现更小的候选。'):'保持原状。',[u,v],'i='+i+'   j='+j+(b?'':'   m='+m));
      if(yes&&b){swap(u,v);add(6,'交换相邻两格。',[u,v])}
      else if(yes)m=j;
     }
     if(!b&&m!==i)swap(m,i);
     done.add(b?n-1-i:i);add(b?3:6,'第 '+(i+1)+' 趟结束，一个数已归位。');
    }
   }else if(id==='insert'||id==='shell'){
    let shell=id==='shell';
    for(let g=shell?n>>1:1;g;g>>=1){
     for(let i=g;i<n;i++){
      const key=a[i];let j=i-g;const vars=()=> 'i='+i+'  j='+j+'  key='+key+'  gap='+g;
      a[i]=null;add(shell?4:3,'暂存新数，方框是逻辑空位。',[i],vars());
      while(j>=0){
       stats.比较++;let move=shell?a[j]<key:a[j]>key;
       add(shell?5:4,move?'需要腾位。':'顺序正确，停止。',[j,j+g],vars());
       if(!move)break;
       a[j+g]=a[j];a[j]=null;stats.写入++;add(shell?6:5,'右移 '+g+' 格。',[j,j+g],vars());j-=g;
      }
      a[j+g]=key;stats.写入++;add(shell?9:8,'回填 '+key+'。',[j+g],vars());
     }
    }
   }else if(id==='quick'){
    function quick(l,r){
     stack.push('['+l+','+r+']');
     if(l>=r){if(l===r)done.add(l);add(2,l===r?'单元素已在正确位置。':'空区间直接返回。',[l===r?l:-1]);stack.pop();return}
     let i=l,j=r,p=a[l];const vars=()=> 'i='+i+'  j='+j+'  pivot='+p;
     a[i]=null;add(3,'暂存首元素，先从右边找小数。',[i],vars());
     while(i<j){
      while(i<j){stats.比较++;add(5,a[j]>=p?'继续左移。':'找到小数。',[j],vars());if(a[j]<p)break;j--}
      if(i<j){a[i]=a[j];a[j]=null;stats.写入++;add(6,'小数填左坑。',[i,j],vars())}
      while(i<j){stats.比较++;add(7,a[i]<=p?'继续右移。':'找到大数。',[i],vars());if(a[i]>p)break;i++}
      if(i<j){a[j]=a[i];a[i]=null;stats.写入++;add(8,'大数填右坑。',[i,j],vars())}
     }
     a[i]=p;stats.写入++;done.add(i);add(10,'指针相遇，放回枢轴。',[i],vars());
     add(11,'递归处理左半段。');quick(l,i-1);add(12,'左侧返回，处理右半段。');quick(i+1,r);stack.pop();
    }
    quick(0,n-1);
   }else throw Error('未注册的算法');
   a.forEach((_,i)=>done.add(i));out=a.join(' ');add(code.length,'排序结束。统计关键字比较和实际搬写，交换按两次数组写入计。');
  }
 }
 return {title,code,frames,graph,tags};
};
