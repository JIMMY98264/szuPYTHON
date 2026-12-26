const $=i=>document.getElementById(i),V=$('view'),C=$('chapter'),F=$('filter'),S=$('search'),chs=[...new Set(bank.map(p=>p.ch))],esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let db={},q,a=[],tab=0,n=0,timer
try{db=JSON.parse(localStorage.cppStudy1||'{}')}catch{}
const st=p=>db[p.i]??={},done=b=>b.filter(p=>st(p).done).length
chs.forEach(c=>C.add(new Option(c,c)))
function save(){try{localStorage.cppStudy1=JSON.stringify(db)}catch{}listQ()}
function listQ(){
 let f=F.value,s=S.value.trim().replace(/^#|^id(?=\d)/i,'').toLowerCase()
 a=bank.filter(p=>(!C.value||p.ch===C.value)&&(!f||(f==='todo'?!st(p).done:st(p)[f]))&&[p.i,p.t,p.ch,p.tip,p.code].join(' ').toLowerCase().includes(s))
 $('bar').value=done(bank);$('count').textContent='已掌握　'+done(bank)+' / 49'
 $('num').textContent=a.length+' 道题'
 $('list').innerHTML=a.map(p=>`<button class="${q===p?'on':''}" onclick="go(${p.i})">${st(p).star?'★ ':''}${st(p).wrong?'! ':st(p).done?'✓ ':''}${p.i}　${p.t}</button>`).join('')||'没有匹配题目'
}
function reset(c='',f=''){C.value=c;F.value=f;S.value='';listQ()}
function randomQ(){let b=a.filter(p=>p!==q);if(!b.length)b=a;if(b.length)go(b[Math.floor(Math.random()*b.length)].i,2);else alert('当前筛选没有题目')}
function home(){queueMicrotask(()=>{if($("lab"))lab(0)});window.scrollTo(0,0);
 clearInterval(timer);q=null;history.replaceState(null,'','#');reset()
 V.innerHTML=`<small>C++　/　08 个专题　·　49 道练习</small><h1>程序设计基础</h1>
 <button class="on" onclick="go(${db.last||16})">${db.last?'继续上次学习':'从第一题开始'}</button> <button onclick="reset('','wrong');if(a.length)go(a[0].i,2);else alert('暂无错题')">错题复练 · ${bank.filter(p=>st(p).wrong).length}</button>
 <p class="muted">先推演示例，再默写高亮的一行。进度与笔记保存在当前浏览器。</p>
 <details class="card"><summary>专题实验室 · 自定义输入</summary><select aria-label="实验" onchange="lab(+this.value)">${chs.map((x,i)=>`<option value="${i}">${x}</option>`).join("")}</select><div id="lab"></div></details><div class="grid">${chs.map((c,i)=>{let b=bank.filter(p=>p.ch===c);return `<div class="card"><b>0${i+1}　${c}</b>　${done(b)} / ${b.length}<progress max="${b.length}" value="${done(b)}"></progress><p>${['注意整数除法与取余的区别，先确认结果类型。','把每轮更新和结束条件分开写，检查首尾两次。','先画出元素移动方向，再确定内层循环上界。','标出行列下标，分别测试角落、边缘和中心。','区分按词和按行读取，检查空格与字母边界。','写出最小规模的答案，再考虑如何缩小问题。','区分地址与值，记录首地址和最后一个合法位置。','先确定比较字段，交换时移动整条记录。'][i]}</p><button onclick="reset(chs[${i}]);go(${(b.find(p=>!st(p).done)||b[0]).i})">进入专题 →</button> <button onclick="reset(chs[${i}]);randomQ()">抽题</button></div>`}).join('')}</div>`
}
function go(i,t=0){
 q=bank.find(p=>p.i===i);db.last=i;history.replaceState(null,'','#'+i);save();render(t)
 $('list').querySelector('.on')?.scrollIntoView({block:'nearest'})
 if(innerWidth<=800)V.scrollIntoView({block:'start'});else window.scrollTo(0,0)
}
function move(d){let b=a.length?a:bank,j=b.indexOf(q);go(b[j<0?0:(j+d+b.length)%b.length].i,tab)}
function toggle(k){let s=st(q);s[k]=!s[k];if(s[k]&&k!=='star')s[k==='done'?'wrong':'done']=false;save();marks()}
function marks(){$('marks').innerHTML=['star','wrong','done'].map((k,i)=>`<button class="${st(q)[k]?'on':''}" onclick="toggle('${k}')">${['★ 收藏','错题','✓ 掌握'][i]}</button>`).join('')}
function code(s,hide=false){return '<pre>'+s.split('\n').map((l,i)=>`<span class="${i===q.key?'focus':''}"><i>${i+1}</i>${hide&&i===q.key?'　__________':esc(l)}</span>`).join('')+'</pre>'}
function answer(){return q.code.split('\n')[q.key].split('//')[0].trim()}
function render(t){
 clearInterval(timer);timer=null;n=0;tab=t
 V.innerHTML=`<small>${q.ch}　/　#${q.i}　·　${q.extra?'按题图补写':q.orig?'含修正版':'个人源码'}${q.img?'':'　·　题意据源码归纳'}</small><h1>${q.t}</h1><div class="row" id="marks"></div>
 <nav>${['题解与推演','C++ 源码','关键行默写','笔记'].map((x,i)=>`<button class="${t===i?'on':''}" onclick="render(${i})">${x}</button>`).join('')}</nav>
 <section id="body"></section><footer class="row"><button onclick="move(-1)">← 上一题</button><button onclick="move(1)">下一题 →</button><button onclick="home()">学习中心</button></footer>`
 marks()
 $('body').innerHTML=[
 `${q.img?`<details><summary>查看原题与样例</summary><a href="img/${q.img}" target="_blank"><img alt="原题 ${q.i}" src="img/${q.img}"></a></details>`:''}
 <h3>解题思路</h3>${q.tip}
 <div class="stage"><div id="frame"></div><input type="range" aria-label="步骤" min="0" max="${q.steps.length-1}" value="0" oninput="halt();step(+this.value)" id="slider">
 <div class="row"><button onclick="halt();step(n-1)" id="prev">上一步</button><button onclick="play()" id="play">播放</button><button onclick="halt();step(n+1)" id="next">下一步</button></div></div>
 <h3>关键行 · L${q.key+1}</h3><pre><span class="focus">${esc(answer())}</span></pre><button onclick="render(1)">查看完整代码</button> <button onclick="render(2)">试着默写</button>`,
 `<button onclick="copyQ(this)">复制代码</button> <button onclick="downloadQ()">下载 .cpp</button>${q.orig?`<p>${({8:'移除循环内的提前退出。',16:'用 double 计算半周长和面积。',177:'补上新元素比首元素小的分支。',239:'负奇数的余数也可能为 −1。',205:'避免试除条件乘法溢出，扩大累加类型。'})[q.i]}</p><details><summary>对照原稿</summary>${code(q.orig)}</details>`:''}${code(q.code)}`,
 `<p>补全第 ${q.key+1} 行，按源码核对，省略注释。答错自动加入错题。</p><textarea id="guess" placeholder="输入关键行" spellcheck="false"></textarea><div class="row"><button class="on" onclick="judge()">核对</button><button onclick="$('msg').textContent=q.tip">提示</button><button onclick="$('msg').textContent=answer()">看答案</button></div><p id="msg"></p>${code(q.code,true)}`,
 `<textarea style="min-height:250px" placeholder="记录易错点、样例或自己的解法…" oninput="st(q).note=this.value;save()">${esc(st(q).note||'')}</textarea><small>自动保存到本机浏览器</small>`][t]
 if(!t)step(0)
}
function halt(){clearInterval(timer);timer=null;$('play').textContent='播放'}
function step(j){n=j;$('slider').value=n;$('prev').disabled=!n;$('next').disabled=n===q.steps.length-1
 $('frame').innerHTML=`示例推演　${n+1} / ${q.steps.length}<p>${q.steps[n].split(' ').map(x=>`<strong>${esc(x)}</strong>`).join('')}</p>${n?'上一步　'+esc(q.steps[n-1]):'点击播放或拖动滑块'}`
 if($('next').disabled)halt()}
function play(){if(timer)return halt();if($('next').disabled)step(0);$('play').textContent='暂停';timer=setInterval(()=>step(n+1),1550)}
function judge(){let norm=s=>s.trim().replace(/\s+/g,' '),ok=norm($('guess').value)===norm(answer());st(q).wrong=!ok;st(q).done=ok;save();marks();$('msg').textContent=ok?'正确，已标记掌握。':'与参考行不一致，请检查运算符、空格和边界。'}
async function copyQ(b){try{await navigator.clipboard.writeText(q.code);b.textContent='已复制'}catch{let x=document.createElement('textarea');x.value=q.code;V.append(x);x.select();b.textContent=document.execCommand('copy')?'已复制':'请手动复制';x.remove()}}
function downloadQ(){let x=document.createElement('a');x.href=URL.createObjectURL(new Blob([q.code]));x.download='id'+q.i+'.cpp';x.click();setTimeout(()=>URL.revokeObjectURL(x.href),1000)}
const labs=[
 ['四位数拆分','5027','输入四位数字',s=>{if(!/^\d{4}$/.test(s))return;return [...s].map((v,i)=>['千','百','十','个'][i]+'位 '+v)}],
 ['真因子求和','28','输入 2 到 500 的整数',s=>{let m=+s;if(!Number.isInteger(m)||m<2||m>500)return;let sum=0,r=[];for(let i=1;i<m;i++)if(m%i===0)r.push('加入 '+i+' → 和为 '+(sum+=i));return [...r,sum===m?'是完数':'不是完数']}],
 ['冒泡排序','5 2 4 1','用空格分隔 2 至 8 个整数',s=>{let v=s.split(/\s+/).map(Number);if(v.length<2||v.length>8||!v.every(Number.isSafeInteger))return;let r=['初始 '+v.join(' ')];for(let i=v.length-1;i>0;i--){for(let j=0;j<i;j++)if(v[j]>v[j+1]){[v[j],v[j+1]]=[v[j+1],v[j]];r.push('交换 '+v.join(' '))}r.push('本趟结束 '+v.join(' '))}return r}],
 ['顺时针旋转','abc def','输入两行等长字符，用空格隔开',s=>{let v=s.split(/\s+/);if(v.length!==2||v[0].length!==v[1].length||v[0].length>10)return;return [...v[0]].map((x,i)=>'新行 '+(i+1)+'　'+v[1][i]+' '+x)}],
 ['删除空格','a b c','输入含空格的短句',s=>{let z='';return [...s].map(c=>(c===' '?'跳过空格':'追加 '+c)+' → '+(z+=c===' '?'':c))}],
 ['递归逆序','hello','输入待逆序的字符串',s=>{let z='';return [...s].reverse().map(c=>'返回并输出 '+c+' → '+(z+=c))}],
 ['中点偏移','2 4 6 8 10','输入奇数个元素，用空格隔开',s=>{let v=s.split(/\s+/),m=v.length>>1;if(!m||v.length%2===0)return;return v.map((x,i)=>'偏移 '+(i-m)+' → '+x)}],
 ['最佳成绩','甲 86 乙 92 丙 92','姓名与分数交替输入，空格分隔',s=>{let v=s.split(/\s+/),best=-Infinity,name,r=[];if(v.length%2)return;for(let i=0;i<v.length;i+=2){let x=Number(v[i+1]);if(!Number.isFinite(x))return;if(x>best){best=x;name=v[i]}r.push('读入 '+v[i]+' → 当前第一 '+name+' '+best)}return r}]
]
function lab(i){
 let [title,val,hint]=labs[i]
 $('lab').innerHTML='<h3>'+title+'</h3><label>'+hint+'<input maxlength="36" id="testval" value="'+val+'"></label><button onclick="runLab('+i+')">推演</button><div id="result"></div>'
 runLab(i)
}
function runLab(i){
 let s=$('testval').value.trim(),r=s&&labs[i][3](s)
 $('result').innerHTML=r?'<ol>'+r.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>':'请按上方格式输入'
}

let id=Number(location.hash.slice(1));if(bank.some(p=>p.i===id))go(id);else home()

