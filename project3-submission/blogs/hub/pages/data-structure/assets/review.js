// 使用与题卡相同的 C++ 版本。在注释位置保留换行，以便对应源码行号。
function ojSource(id){
 const alternate={id140:'id140_1',id145_1:'id145'}[id];
 const q=SITE_DATA.problems.find(x=>x.id===(alternate||id));
 const f=q.files.find(f=>f.kind==='fixed')||q.files.find(f=>f.kind==='cpp');
 const lines=f.code.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
   x=>x.startsWith('/')?x.replace(/[^\n]/g,' '):x).split('\n').map(x=>x.trimEnd());
 const items=(OJ_LINES[id]||[]).map(([num,hint,text])=>{
   if(lines[num-1]?.trim()!==text){
     const match=lines.map((x,i)=>x.trim()===text?i+1:0).filter(Boolean);
     if(match.length!==1)return null;
     num=match[0];
   }
   return {num,hint,text};
 }).filter(Boolean);
 return {f,alternate,lines,items};
}
(()=>{
'use strict';
const box=document.querySelector('#review'),bank=REVIEW_BANK,$=s=>box.querySelector(s),all=s=>Array.from(box.querySelectorAll(s));
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const button=(k,v,cls='')=>'<button type="button" data-rv="'+esc(k)+'" class="'+cls+'">'+esc(v)+'</button>';
const options=(a,id)=>a.map(([k,v])=>'<option value="'+esc(k)+'" '+(id===k?'selected':'')+'>'+esc(v)+'</option>').join('');
const sets=[
 ['数组排序','5 2 4 1 3','输入 1–10 个整数。希尔按原题降序，其他升序。',['insert','select','bubble','quick','shell']],
 ['链表逆置','3 5 7 9','按原链次序输入，结点位置固定，上方是指针名，下方变量值为下标。',['reverse']],
 ['二叉树','ABCDEF','按层填入 6 个不同字符，树形固定。',['pre','in','post','height','leaf']],
 ['图算法','2 5 1 4 2 3 1','依次输入 AB、AC、BC、BD、CE、DE、EF 正权。遍历按邻点编号，忽略权值。',['dfs','bfs','prim','kruskal','dijkstra']],
 ['串匹配','abababac abac','英文文本和非空模式，用空格分开。两者均找首次位置。',['bf','kmp']],
 ['查找','1 3 5 7 9 11 13 11','最后一个数是目标，前面的数组自动升序。',['linear','binary']]
];
const get=id=>bank.find(t=>t.id===id);
const name=id=>({in:'中序遍历',post:'后序遍历',kmp:'KMP 首次匹配'}[id]||get(id)?.title);
const tabs={lab:'动态推演',read:'模板库',write:'分级默写',fix:'找错改错',book:'错题本'};
const storage='ds-revision-v2';
let log={},saved=true;
try{log=JSON.parse(localStorage.getItem(storage)||'{}')||{}}catch{saved=false}
// 旧版行号是去掉注释和空行后的下标，旧题只映射到同题的精选行。
for(const [key,x] of Object.entries(log)){
 const [kind,id,lv,at]=key.split(':');
 if(kind!=='oj'||lv==='line'||!OJ_LINES[id])continue;
 const p=SITE_DATA.problems.find(q=>q.id===id);
 if(!p)continue;
 const {lines,items}=ojSource(id);
 if(!items.length)continue;
 const oldLine=lines.map((s,i)=>s.trim()?i+1:0).filter(Boolean)[+at]||1;
 const target=+lv===4?items[0]:items.reduce((a,b)=>Math.abs(a.num-oldLine)<=Math.abs(b.num-oldLine)?a:b);
 const newKey='oj:'+id+':line:'+target.num,prior=log[newKey];
 const entry={...x,title:p.title+' · '+target.hint};
 if(prior){
  for(const k of ['attempts','right','hints','miss'])entry[k]=(prior[k]||0)+(x[k]||0);
  entry.due=prior.due||x.due;entry.time=Math.max(prior.time,x.time);
 }
 log[newKey]=entry;delete log[key];
}
let mode='lab',tid='insert',level=1,group=0,left='insert',right='select',input=sets[0][1],pos=0,timer=null,runs=[],challenging=false,assisted=false;
box.innerHTML='<div class="rv-heading"><div><small>FINAL REVIEW　/　全 9 章</small><h2>期末冲刺</h2></div><span id="rvSummary"></span></div><div class="rv-tabs"></div><div id="rvBody"></div>';
const body=$('#rvBody');
function score(){
 const list=Object.values(log);
 $('#rvSummary').textContent=saved?'已练 '+list.length+' 项　·　待巩固 '+list.filter(x=>x.due).length+' 项':'当前浏览器无法保存，记录仅本页有效';
}
function record(key,title,ok,help=false,detail=''){
 const x=log[key]||{attempts:0,miss:0,right:0,hints:0};
 x.attempts++;x.title=title;x.time=Date.now();x.help=help;
 if(help)x.hints++;
 if(!ok){x.miss++;x.detail=detail;x.due=true}else{x.right++;x.due=!!help}
 log[key]=x;try{localStorage.setItem(storage,JSON.stringify(log))}catch{saved=false}
 score();
}
window.reviewRecord=record;
function stop(){clearInterval(timer);timer=null;if($('[data-rv=play]'))$('[data-rv=play]').textContent='▶ 播放'}
function render(){
 stop();score();assisted=false;
 $('.rv-tabs').innerHTML=Object.entries(tabs).map(([k,v])=>button(k,v,k===mode?'active':'')).join('');
 if(mode==='lab')lab();else if(mode==='book')book();else study();
}
function lab(){
 stop();
 const [title,base,hint,ids]=sets[group],opts=ids.map(id=>[id,name(id)]);
 body.innerHTML='<div class="rv-tools"><select aria-label="实验主题" id="rvGroup">'+options(sets.map((s,i)=>[String(i),s[0]]),String(group))+'</select><select aria-label="算法 A" id="rvLeft">'+options(opts,left)+'</select><select aria-label="对比算法" id="rvRight">'+options([['','单栏推演'],...opts.filter(x=>x[0]!==left)],right)+'</select><input aria-label="实验输入" maxlength="80" id="rvInput" value="'+esc(input)+'">'+button('run','应用输入','active')+'</div><p class="rv-hint">'+hint+'</p><div id="rvError" role="alert"></div><div id="rvView"></div><div class="rv-tools" id="rvControls">'+button('reset','重置')+button('prev','上一步')+button('play','▶ 播放','active')+button('next','下一步')+'<input aria-label="当前步" type="range" id="rvSeek" min="0"><span id="rvCount"></span><select id="rvSpeed" aria-label="播放速度">'+options([['1800','慢速'],['1050','正常'],['520','快速']],'1050')+'</select>'+button('guess','预测下一步')+'</div><div id="rvGuess"></div><p class="rv-hint">蓝色为当前操作，绿色为已标记或已归位。双栏按各自的关键语句同步步进，先结束的一侧保留结果。'+(group===0?' 比较只数关键字，写入只数有效数组写入。':group===3?' 绿色连线为已选边。':'')+'</p>';
 $('#rvSpeed').onchange=()=>{if(timer){stop();$('[data-rv=play]').click()}};
 $('#rvGroup').onchange=e=>{group=+e.target.value;const s=sets[group];input=s[1];left=s[3][0];right=s[3][1]||'';lab()};
 $('#rvLeft').onchange=e=>{if(right===e.target.value)right=left;left=e.target.value;lab()};
 $('#rvRight').onchange=e=>{right=e.target.value;lab()};
 $('#rvInput').onkeydown=e=>{if(e.key==='Enter')run()};
 $('#rvSeek').oninput=e=>{stop();show(+e.target.value)};
 run();
}
function run(){
 stop();const val=$('#rvInput').value;
 try{runs=[left,right].filter(Boolean).map(id=>traceAlgorithms(id,val));input=val;if(get(left))tid=left;$('#rvError').textContent=''}
 catch(e){$('#rvError').textContent=e.message;$('#rvView').innerHTML='';$('#rvControls').hidden=true;$('#rvGuess').innerHTML='';return}
 $('#rvControls').hidden=false;
 $('#rvView').className=right?'rv-pair':'';
 $('#rvView').innerHTML=runs.map((r,k)=>'<div class="rv-panel"><div class="rv-head"><strong>'+esc(r.title)+'</strong><span></span></div><div class="rv-picture"></div><div class="rv-vars"></div><div class="rv-msg"></div><div class="rv-code">'+r.code.map((line,i)=>'<div><i>'+(i+1)+'</i>'+esc(line)+'</div>').join('')+'</div></div>').join('');
 $('#rvSeek').max=Math.max(...runs.map(r=>r.frames.length))-1;show(0)
}
function picture(r,f){
 const cl=i=>f.hot.includes(i)?'hot':f.done.includes(i)?'fixed':f.range&&(i<f.range[0]||i>f.range[1])?'excluded':'';
 let h='';
 if(f.links){
  const dx=58,w=dx*f.a.length+24,X=i=>42+i*dx;
  const link=(x,y,i)=>{
   if(y<0)return '<text x="'+X(i)+'" y="99">∅</text><path d="M '+X(i)+' 64 v 18"/>';
   const sign=y>i?1:-1;
   return '<path class="'+cl(i)+'" d="M '+(x+sign*17)+' 46 H '+(X(y)-sign*21)+'"/>';
  };
  return '<div class="rv-chain"><svg viewBox="0 0 '+w+' 108" style="min-width:'+w+'px" aria-label="链表的 next 指针"><defs><marker id="rvTip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><polygon points="0,0 10,5 0,10" fill="var(--primary)"/></marker></defs>'+
   f.links.map((y,i)=>link(X(i),y,i)).join('')+
   f.a.map((v,i)=>'<g class="'+cl(i)+'"><circle cx="'+X(i)+'" cy="46" r="16"/><text x="'+X(i)+'" y="51">'+v+'</text></g><text x="'+X(i)+'" y="17">'+f.pointers.map((x,k)=>x===i?['pre','cur','next'][k]:'').filter(Boolean).join('/')+'</text>').join('')+'</svg></div>';
 }
 if(r.graph){
  const {pos,edges}=r.graph;
  h='<svg viewBox="0 0 304 170" role="img" aria-label="结点和连接关系">'+edges.map(([u,v,w])=>{
   const [x,y]=pos[u],[X,Y]=pos[v],hot=f.hot.includes(u)&&f.hot.includes(v),used=f.selected.some(e=>e.includes(u)&&e.includes(v));
   return '<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" class="'+(hot?'hot':used?'used':'')+'"/>'+(w?'<text x="'+((x+X)/2)+'" y="'+((y+Y)/2-3)+'">'+w+'</text>':'');
  }).join('')+pos.map(([x,y],i)=>'<g class="'+cl(i)+'"><circle cx="'+x+'" cy="'+y+'" r="16"/><text x="'+x+'" y="'+(y+5)+'">'+esc(f.a[i])+'</text></g>').join('')+'</svg>';
 }else{
  const bars=group===0,scale=Math.max(1,...f.a.map(Math.abs));
  h='<div class="rv-cells">'+f.a.map((v,i)=>'<div class="'+cl(i)+'">'+(bars?'<em style="height:'+Math.round(10+64*Math.abs(v)/scale)+'px"></em>':'')+'<b>'+esc(v??'□')+'</b><small>'+i+'</small>'+(f.links?'<small>↦ '+(f.links[i]<0?'∅':f.links[i])+'</small>':'')+'</div>').join('')+'</div>';
  if(f.pattern){
   const {start,p,j}=f.pattern;
   h+='<div class="rv-cells">'+f.a.map((_,i)=>'<div class="'+(i===start+j?'hot':'')+'">'+(i>=start&&i<start+p.length?'<b>'+esc(p[i-start])+'</b>':'')+'</div>').join('')+'</div>';
  }
 }
 if(f.stack.length||group===2||['快速排序','深度优先 DFS'].includes(r.title))h+='<div class="rv-stack">栈底 '+f.stack.map(x=>'<span>'+esc(x)+'</span>').join('')+(f.stack.length?' 栈顶':' 空')+'</div>';
 return h;
}
function show(n){
 challenging=false;$('#rvGuess').innerHTML='';
 pos=Math.min(Math.max(0,n),+$('#rvSeek').max);$('#rvSeek').value=pos;
 $('#rvCount').textContent=(pos+1)+' / '+(+$('#rvSeek').max+1);
 all('.rv-panel').forEach((panel,k)=>{
  const r=runs[k],i=Math.min(pos,r.frames.length-1),f=r.frames[i],q=s=>panel.querySelector(s);
  q('.rv-head span').textContent=(i+1)+' / '+r.frames.length;
  q('.rv-picture').innerHTML=picture(r,f);
  q('.rv-vars').textContent=[f.vars,...Object.entries(f.stats).map(([k,v])=>k+' '+v),f.out?'结果 '+f.out:''].filter(Boolean).join('　')||'准备就绪';
  q('.rv-msg').textContent=f.msg;
  const code=q('.rv-code');[...code.children].forEach((el,i)=>el.classList.toggle('lit',i===f.line-1));
  const row=code.children[f.line-1];code.scrollTop=row.offsetTop-code.clientHeight/2;
  code.scrollLeft=Math.max(0,(row.textContent.match(/^\d+\s*/)?.[0].length||0)*7-45);
 });
 if(pos===+$('#rvSeek').max)stop();
}
function guess(){
 stop();if(challenging)return;
 if(pos===+$('#rvSeek').max)show(0);
 const k=runs.findIndex(r=>r.frames.length>pos+1),r=runs[k],f=r.frames[pos+1];
 const answers=[f.msg,...[...new Set(r.frames.map(x=>x.msg))].filter(x=>x!==f.msg).slice(0,2)];
 const target=pos,which=k?right:left;
 const offset=Math.floor(Math.random()*answers.length);answers.push(...answers.splice(0,offset));
 const host=$('#rvGuess');challenging=true;
 host.innerHTML='<b>'+esc(r.title)+' · 下一步会发生什么？</b>'+answers.map((x,i)=>button('choice'+i,x)).join('');
 host.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  const ok=answers[i]===f.msg,key='predict:'+which+':'+target+':'+input;
  record(key,r.title+' · 第 '+(target+2)+' 步',ok,false,f.msg);show(target+1);
  host.textContent=(ok?'答对了。':'再看一下高亮行。')+f.msg;
 });
}
function study(){
 const t=get(tid),fix=mode==='fix',write=mode==='write';
 const picker=SITE_DATA.chapters.map(ch=>'<optgroup label="'+esc(ch.short)+'">'+options(bank.filter(b=>b.ch===ch.key).map(b=>[b.id,b.title]),tid)+'</optgroup>').join('');
 const hasLab=sets.some(s=>s[3].includes(tid));
 body.innerHTML='<div class="rv-tools"><select id="rvTemplate" aria-label="选择模板">'+picker+'</select>'+button('backT','上一题')+button('nextT','下一题')+(hasLab?button('see','动态推演'):'')+button('source','看相关题')+'</div><h3>'+esc(t.title)+'</h3><p>'+esc(t.goal)+'</p><p class="rv-hint">时间 · 辅助空间　'+esc(t.cost)+'　/　C++17，默认使用标准库命名空间</p>';
 if(mode==='read'){
  body.innerHTML+='<pre>'+esc(t.code)+'</pre><p class="rv-note">'+esc(t.why)+'</p><div class="rv-tools">'+button('write','开始默写','active')+button('fix','试着改错')+'</div>';
 }else{
  if(write)body.innerHTML+='<div class="rv-tools">'+['关键片段','双空补全','函数体','完整函数'].map((x,i)=>button('lv'+(i+1),(i+1)+' · '+x,level===i+1?'active':'')).join('')+'</div>';
  const lines=t.code.split('\n');
  let task='';
  if(fix){
   const g=t.gaps[(log['fix:'+tid]?.attempts||0)%2];
   const wrong=t.raw.replace(/@([^@~]+)~([^@]+)@/g,(m,ok,bad,at)=>t.raw.slice(0,at).split('\n').length-1===g.line&&bad===g.bad?bad:ok);
   task='<p>这段代码有一处错误。直接修改后核对。</p><textarea aria-label="修改代码" spellcheck="false" rows="'+Math.min(lines.length+1,17)+'">'+esc(wrong)+'</textarea>';
  }else if(level<3){
   let i=0;
   task='<pre>'+esc(t.raw).replace(/@([^@~]+)~([^@]+)@/g,(_,ok)=>++i<=level?'<input aria-label="空 '+i+'" class="rv-gap" size="'+Math.max(6,Math.min(22,ok.length+2))+'" placeholder="空 '+i+'" spellcheck="false">':ok)+'</pre>';
  }else{
   task=(level===3?'<pre>'+esc(lines[0])+'</pre>':'<p>请写完整函数，使用接口 <code>'+esc(lines[0].slice(0,-1))+'</code></p>')+'<textarea aria-label="默写代码" rows="10" spellcheck="false"></textarea>'+(level===3?'<pre>}</pre>':'');
  }
  body.innerHTML+=task+'<p class="rv-hint">按模板逐项核对，忽略排版差异。不会编译代码，其他等价写法可对照答案自行确认。</p><div class="rv-tools">'+button('check','核对答案','active')+button('hint','提示')+button('answer','查看答案')+button('retry','重新练习')+'</div><div id="rvFeedback" aria-live="polite"></div>';
 }
 $('#rvTemplate').onchange=e=>{tid=e.target.value;render()};
}
function tokens(x){return (x.match(/[A-Za-z_]\w*|\d+|==|!=|<=|>=|\+\+|--|->|&&|\|\||<<|>>|\+=|-=|\*=|\/=|\S/g)||[]).join(' ')}
function check(){
 const t=get(tid),write=mode==='write',key=write?'write:'+tid+':'+level:'fix:'+tid;
 let ok,err='';
 if(write&&level<3){
  ok=true;all('.rv-gap').forEach((x,i)=>{let good=tokens(x.value)===tokens(t.gaps[i].ok);x.classList.toggle('bad',!good);if(!good){ok=false;err+='第 '+(i+1)+' 空，参考第 '+(t.gaps[i].line+1)+' 行。'}});
 }else{
  const val=$('textarea').value,src=write&&level===3?t.code.split('\n').slice(1,-1).join('\n'):t.code;
  ok=tokens(val)===tokens(src);
  if(!ok){const a=tokens(val).split(' '),b=tokens(src).split(' ');let i=0;while(i<a.length&&a[i]===b[i])i++;
   err='首处差异在第 '+(i+1)+' 个记号。你的写法为 '+(a[i]||'结束')+'，模板为 '+(b[i]||'结束')+'。'}
 }
 record(key,t.title+(write?' · 默写 '+level:' · 改错'),ok,assisted,err);
 $('#rvFeedback').innerHTML='<p class="rv-note">'+esc(ok?(assisted?'借助提示完成，请再独立练一次。':'与模板一致。'):'与模板不同。'+err)+' '+esc(t.why)+'</p>'+(ok&&write&&level<4?button('lv'+(level+1),'挑战下一级','active'):'');
 $('[data-rv=check]').disabled=true;
 all('textarea,.rv-gap').forEach(x=>x.oninput=()=>{$('[data-rv=check]').disabled=false});
 
}
function book(){
 const entries=Object.entries(log).sort((a,b)=>Number(b[1].due)-Number(a[1].due)||b[1].time-a[1].time);
 body.innerHTML='<h3>优先复习未独立答对的练习</h3><p class="rv-hint">自测、填空、预测、改错和默写自动记录在本浏览器。看过提示后，点重新练习并独立答对即可移出待巩固。仅统计启用后的作答。</p>';
 if(!entries.length){body.innerHTML+='<p>还没有作答记录。先预测一步，或默写一个熟悉的模板。</p>'+button('write','开始练习','active');return}
 const summary={};
 for(const [key,x] of entries){
  const label=({ch:'章节自测',pointer:'指针自测',fill:'代码填空',fix:'改错',write:'默写',predict:'预测',oj:'原题默写',demo:'题目预测'})[key.split(':')[0]]||'其他';
  const s=summary[label]??={n:0,b:0};s.n+=x.attempts;s.b+=x.miss
 }
 body.innerHTML+='<div class="rv-tools">'+Object.entries(summary).map(([k,s])=>'<span class="rv-note">'+k+'　'+Math.round(100*(s.n-s.b)/s.n)+'% · '+s.n+' 次</span>').join('')+'</div>';
 body.innerHTML+=entries.map(([key,x])=>'<div class="rv-record"><div><b>'+esc(x.title)+'</b><p>'+esc(x.due?'待巩固':'已核对')+' · 错 '+x.miss+' / '+x.attempts+' 次 · 借助提示 '+x.hints+' 次 · '+new Date(x.time).toLocaleString()+'</p></div>'+button('redo:'+key,'再练',x.due?'active':'')+'</div>').join('');
}
function redo(key){
 const [kind,id,idx,...tail]=key.split(':');
 if(['fix','write'].includes(kind)){tid=id;level=+idx||1;mode=kind;render();return}
 if(kind==='predict'){group=sets.findIndex(s=>s[3].includes(id));left=id;right='';input=tail.join(':');mode='lab';render();show(+idx);guess();return}
 if(kind==='oj'){openStudyQuestion(id,null,true); startOJ(document.querySelector('[data-pid="'+id+'"]'),+tail[0]);return}
 if(kind==='demo'){window.openStudyQuestion(id,+idx);return}
 const fill=kind==='fill',ptr=kind==='pointer';
 const tab=document.querySelector(fill?'[data-ftab="'+id+'"]':'[data-qtab="'+id+'"]');if(!ptr)tab?.click();
 const q=document.querySelector(ptr?'#ptrQuiz .qz-item[data-i="'+id+'"]':(fill?'[data-fp="'+id+'"] .fill-item':'[data-qp="'+id+'"] .qz-item')+'[data-i="'+idx+'"]');
 if(!q)return;
 if(fill){q.querySelectorAll('input').forEach(i=>{i.value='';i.classList.remove('is-ok','is-bad')});q.querySelector('.fill-result').hidden=true;q.classList.remove('is-answered','is-right','is-wrong','is-assisted')}
 else q.querySelector('.qz-redo').click();
 q.scrollIntoView({block:'center'});
}
box.addEventListener('click',e=>{
 const k=e.target.closest('button')?.dataset.rv;if(!k)return;
 if(k in tabs){if(mode==='lab'&&!get(left))tid=left==='in'||left==='post'?'pre':tid;mode=k;render();return}
 if(k.startsWith('redo:'))return redo(k.slice(5));
 if(k.startsWith('lv')){level=+k.slice(2);render();return}
 if(k==='run')run();
 if(k==='guess')guess();
 if(k==='play'){
  if(timer)return stop();if(pos===+$('#rvSeek').max)show(0);
  e.target.textContent='Ⅱ 暂停';timer=setInterval(()=>show(pos+1),+$('#rvSpeed').value);
 }
 if(['next','prev','reset'].includes(k)){stop();show(k==='reset'?0:pos+(k==='next'?1:-1))}
 if(k==='check')check();
 if(k==='answer'||k==='hint'){assisted=true;$('#rvFeedback').innerHTML='<p>'+esc(get(tid).why)+'</p>'+(k==='answer'?'<pre>'+esc(get(tid).code)+'</pre>':'')}
 if(k==='retry')render();
 if(k==='backT'||k==='nextT'){tid=bank[(bank.findIndex(t=>t.id===tid)+(k==='nextT'?1:-1)+bank.length)%bank.length].id;render()}
 if(k==='source')window.openStudyQuestion(get(tid).pid);
 if(k==='see'){group=sets.findIndex(s=>s[3].includes(tid));left=tid;right='';input=sets[group][1];mode='lab';render()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
render();
})();

// 原题默写优先取修正版。未完成或已知有误的题改用同题的完整解法。
(()=>{
 const source=id=>SITE_DATA.problems.find(x=>x.id===id);
 const esc=x=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const strip=x=>x.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,m=>m.startsWith('/')?' ':m);
 const norm=x=>(strip(x).match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[a-zA-Z_]\w*|\d+|==|!=|>=|<=|->|&&|\|\||<<|>>|\+\+|--|\+=|-=|\*=|\/=|\S/g)||[]).join(' ');
 function start(card,at){
  card.closest('.section')?.classList.add('in');
  const p=source(card.dataset.pid);
  const {f,alternate,lines,items}=ojSource(p.id);
  let el=card.querySelector('.rv-source');
  if(!el){el=document.createElement('section');el.className='rv-source';card.append(el)}
  if(!items.length){el.textContent='源码已变动，暂时没有匹配的关键行。';return}
  const item=items.find(x=>x.num===at)||items[0];
  const {num,hint,text}=item;
  const context=lines.map((s,i)=>({s,i:i+1})).filter(row=>row.s.trim());
  const j=context.findIndex(row=>row.i===num);
  const nearby=context.slice(Math.max(0,j-3),j+4);
  const indent=Math.min(...nearby.map(row=>row.s.search(/\S/)));
  const snippet=nearby.map(({i,s})=>'<div'+(i===num?' class="rv-missing"':'')+'><i>'+i+'</i><code>'+
   (i===num?' '.repeat(s.search(/\S/)-indent)+'【在此补一行】':esc(s.slice(indent)))+'</code></div>').join('');
  let helped=false;
  el.innerHTML='<div class="rv-tools"><strong>原题默写 · 关键算法行</strong><span>'+esc(f.name)+'</span><button data-do="close">收起</button></div>'+
   (alternate?'<p>原稿未完成或有已知问题，这里采用同题完整版本。</p>':'')+
   (items.length>1?'<div class="rv-tools rv-picks">'+items.map((x,i)=>'<button data-line="'+x.num+'" class="'+(x===item?'active':'')+'" aria-pressed="'+(x===item)+'">'+(i+1)+' · '+esc(x.hint)+'</button>').join('')+'</div>':'<p><b>'+esc(hint)+'</b></p>')+
   '<div class="rv-snippet">'+snippet+'</div>'+
   '<textarea aria-label="填写原题代码" spellcheck="false" placeholder="只写第 '+num+' 行，按 Enter 核对" rows="2"></textarea>'+
   '<div class="rv-tools"><button data-do="judge" class="active" disabled>核对答案</button><button data-do="ref">查看这一行</button><button data-do="again">重新练习</button></div><div class="rv-result" aria-live="polite"></div>';
  const area=el.querySelector('textarea'),result=el.querySelector('.rv-result'),judge=el.querySelector('[data-do=judge]');
  const format=x=>norm(x).replace(/\s*[;{]$/,'').trim();
  area.oninput=()=>{judge.disabled=!format(area.value);if(!helped)result.textContent=''};
  area.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();judge.click()}};
  el.onclick=e=>{
   const k=e.target.dataset.do;
   if(e.target.dataset.line)return start(card,+e.target.dataset.line);
   if(k==='close')el.remove();
   if(k==='again')return start(card,num);
   if(k==='ref'){helped=true;result.innerHTML='<pre>'+esc(text)+'</pre>'}
   if(k==='judge'){
    const ok=format(area.value)===format(text);
    reviewRecord('oj:'+p.id+':line:'+num,p.title+' · '+hint,ok,helped);
    result.textContent=ok?(helped?'参考后完成，重新练习可独立核对。':'答对了！'):'和原题这一行不同。请检查变量、下标和运算符，等价写法可对照参考。';
    judge.disabled=true;
   }
  };
  area.focus({preventScroll:true});
  el.scrollIntoView({block:'center'});
 }
 window.startOJ=start;
 document.addEventListener('click',e=>{const b=e.target.closest('[data-oj-write]');if(b)start(b.closest('.p-card'))});
})();
