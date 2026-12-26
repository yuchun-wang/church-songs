import cfg from '../public/config.js';
import {E,sheet,keyOf,words,parseLine,joinLine} from './sheet.js';
import {issues,hasChords,splitChords} from './convert.js';
import {demoStore} from './store-demo.js';
import {runImport} from './drive.js';
import {safeStore} from './safe.js';
import {toSimp} from './zh.js';
const BUILD=typeof __BUILD__=='number'?__BUILD__:0;
const $=i=>document.getElementById(i),app=$('app');
const norm=s=>toSimp(s||'').replace(/\s/g,'').replace(/祢|妳/g,'你').replace(/衪|他/g,'祂').toLowerCase();
const cmp=new Intl.Collator('zh-Hant',{numeric:true}).compare;
const ROLE={viewer:'一般成員',editor:'編輯',admin:'管理員'};
let st,me,songs=null,drafts=[],dReady=false,dSub=false,members=[],subs=[],q='',grp='',alb='',fs=19,step=0,hide=false,files=null,view='',scroll=0,work=null,imp=null,filt='',todo=false;
let simp=false;
try{fs=+localStorage.getItem('fs')||19;simp=localStorage.getItem('zh')=='s'}catch(e){}
// 簡體 is only a way of showing: what is stored, imported and edited stays 繁體.
const zh=s=>simp?toSimp(s):s,shown=s=>simp?{...s,title:zh(s.title),group:zh(s.group),album:zh(s.album),text:zh(s.text)}:s;
function script(){document.documentElement.lang=simp?'zh-Hans':'zh-Hant';if(!simp)return;
 if(!$('sc')){const l=document.createElement('link');l.id='sc';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&display=swap';document.head.append(l)}
 const w=document.createTreeWalker($('nav').parentNode,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const e=n.parentElement;if(!e.closest('script,style,textarea,select#as,[data-raw]')&&(!app.contains(n)||!['edit','draft','members'].includes(view))){const v=toSimp(n.data);if(v!=n.data)n.data=v}}
 const i=$('q');if(i)i.placeholder=zh(i.placeholder)}
const look=s=>can('editor')&&s.unsure?.length||0;
const can=r=>me&&(me.role=='admin'||r=='editor'&&me.role=='editor');
const say=t=>{const m=$('toast');m.textContent=zh(t);m.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>m.classList.remove('on'),4200)};
const STOP={stale:'網站已經更新，這個分頁是舊版，已停止儲存。請重新整理。',loop:'同一首歌被反覆改回一樣的內容，可能有別的分頁在互相蓋掉。已停止儲存，請關掉其他分頁再重新整理。',many:'短時間內寫入太多次，已停止儲存。請重新整理，再告訴網站管理的人。'};
const bar=t=>{const b=$('stop');b.hidden=!t;b.firstElementChild.firstElementChild.textContent=zh(t||'')};
const guard=async(f,bad='沒有存成功，請再試一次。')=>{try{return (await f())??true}catch(e){console.error(e);say({'permission-denied':'你的權限不能做這件事。',offline:'現在沒有網路，還沒存到。先不要關掉頁面，連上後再按一次。',unavailable:'現在連不上，還沒存到。先不要關掉頁面，等一下再按一次。',slow:'網路很慢，還不確定有沒有存到。先不要關掉頁面，等一下再按一次。',stale:STOP.stale,loop:STOP.loop,many:STOP.many}[e.code]||bad);if(e.code=='conflict')throw e;return false}};
const sorted=a=>[...a].sort((x,y)=>cmp(x.group,y.group)||cmp(x.album,y.album)||cmp(x.title,y.title));
const ask=(html,init)=>new Promise(y=>{const d=$('dlg');d.innerHTML=`<form method="dialog">${html}</form>`;d.returnValue='';init?.(d);d.onclose=()=>y(d.returnValue?{v:d.returnValue,f:new FormData(d.firstChild)}:null);d.showModal()});
const sure=(t,b)=>ask(`<p>${E(t)}</p><div class="acts"><button value="">取消</button><button class="main" value="y">${E(b)}</button></div>`);

const head=(t,sub='',back='')=>`<header class="top"><div class="in">${back!==''?`<a class="btn ghost" href="${back}">‹ 返回</a>`:''}<h1>${E(t)}</h1><p>${sub}</p></div></header>`;
function shell(){const n=drafts.length;$('nav').innerHTML=`<div class="in"><a class="brand" href="#">${E(cfg.siteName)}</a><span class="sp"></span><button id="zh" data-raw>${simp?'繁體':'简体'}</button>${can('editor')?`<a href="#edit">匯入與編輯${n?`<b>${n}</b>`:''}</a>`:''}${can('admin')?'<a href="#members">成員</a>':''}${st.demo?`<label>試用身分 <select id="as">${Object.entries(ROLE).map(([k,v])=>`<option value="${k}"${me?.role==k?' selected':''}>${v}</option>`).join('')}</select></label>`:me?`<button id="out">登出</button>`:''}</div>`;
 $('zh').onclick=()=>{simp=!simp;try{localStorage.setItem('zh',simp?'s':'t')}catch(e){}if(view=='draft'){shell();script()}else route()};
 if($('as'))$('as').onchange=e=>{st.setRole(e.target.value)};if($('out'))$('out').onclick=()=>st.signOut()}

function home(){const G=[...new Set(songs.map(s=>s.group))].sort(cmp);if(grp&&!G.includes(grp))grp='';
 app.innerHTML=`<header class="top"><div class="in"><h1>${E(cfg.siteName)}</h1><p>${G.length} 個團體，${songs.length} 首詩歌</p>${can('editor')?'<p class="go"><a class="btn" href="#edit">匯入或新增詩歌</a></p>':''}${G.length>1?`<div class="board">${G.map(g=>`<button class="slot" data-g="${E(g)}" aria-pressed="${g==grp}"><b>${songs.filter(s=>s.group==g).length}</b><span>${E(g)}</span></button>`).join('')}</div>`:''}</div></header>
 <main class="in"><div class="find"><input type="search" id="q" value="${E(q)}" aria-label="搜尋歌名、歌詞、團體或專輯" placeholder="歌名、歌詞、團體或專輯"><span id="ab"></span>${songs.some(look)?`<button class="chip" id="td" aria-pressed="${todo}">有和弦要看 ${songs.filter(look).length} 首</button>`:''}</div><div id="list" aria-live="polite"></div></main>`;
 app.querySelectorAll('.slot').forEach(b=>b.onclick=()=>{grp=grp==b.dataset.g?'':b.dataset.g;alb='';app.querySelectorAll('.slot').forEach(x=>x.setAttribute('aria-pressed',x.dataset.g==grp));list()});
 if($('td'))$('td').onclick=()=>{todo=!todo;$('td').setAttribute('aria-pressed',todo);list()};else todo=false;$('q').oninput=e=>{q=e.target.value;list()};list()}
const idx=new WeakMap(),find=s=>{let x=idx.get(s);if(!x)idx.set(s,x=[norm(s.title+s.en),norm(s.group)+'\n'+norm(s.album),norm(words(s.text))]);return x};
function list(){const Q=norm(q),A=grp?[...new Set(songs.filter(s=>s.group==grp).map(s=>s.album))].filter(Boolean).sort(cmp):[];
 $('ab').innerHTML=A.length>1?`<select id="al" aria-label="專輯"><option value="">全部專輯</option>${A.map(a=>`<option${a==alb?' selected':''}>${E(a)}</option>`).join('')}</select>`:'';if($('al'))$('al').onchange=e=>{alb=e.target.value;list()};
 const S=sorted(songs.filter(s=>(!todo||look(s))&&(!grp||s.group==grp)&&(!alb||s.album==alb)&&(!Q||find(s).some(x=>x.includes(Q)))));let h='',last=null;
 for(const s of S){const a=[grp?'':s.group,s.album].filter(Boolean).join('　')||s.group;if(a!==last){h+=(last!==null?'</ul>':'')+`<h2>${E(a)}</h2><ul>`;last=a}
  const hit=Q&&!find(s)[0].includes(Q)&&!find(s)[1].includes(Q)&&words(s.text).split('\n').find(l=>norm(l).includes(Q));
  h+=`<li><a href="#s/${E(s.id)}"><span>${E(s.title)}${hit?`<em>${E(hit)}</em>`:''}</span><span class="tags">${look(s)?`<small class="w">${look(s)} 個要看</small>`:''}<small class="k">${E(keyOf(s.key,0))}</small></span></a></li>`}
 $('list').innerHTML=S.length?h+'</ul>':songs.length?'<p>找不到符合的詩歌，換個關鍵字試試。</p>':`<p>還沒有上架的詩歌。${can('editor')?'<a href="#edit">到編輯頁匯入</a>':''}</p>`;script()}

const album=s=>sorted(songs.filter(x=>x.group==s.group&&x.album==s.album));
function song(id){const s=songs.find(x=>x.id==id);if(!s){app.innerHTML=head('找不到這首歌','可能已經下架。','#');return}
 const L=album(s),i=L.findIndex(x=>x.id==id),p=L[i-1],n=L[i+1],ok=!!keyOf(s.key,0),yt=/^[\w-]{11}$/.test(s.yt)?s.yt:'',v=shown(s);
 app.innerHTML=head(s.title,[s.group,s.album,ok&&'原調 '+keyOf(s.key,0),s.bpm&&'BPM '+s.bpm,s.time].filter(Boolean).map(E).join('　·　')+'<span id="nk"></span>','#')+
 `<div class="bar"><div class="in">${ok?`<span class="grp"><button id="dn" aria-label="降半音">♭</button><output id="ky"></output><button id="up" aria-label="升半音">♯</button><button id="og" class="og">回原調</button></span>`:''}<span class="grp"><button id="sm" aria-label="縮小字">小</button><button id="lg" aria-label="放大字">大</button></span><button id="ch"></button><a class="btn" target="_blank" rel="noopener" href="${yt?'https://www.youtube.com/watch?v='+yt:'https://www.youtube.com/results?search_query='+encodeURIComponent(s.group+' '+s.title)}">${yt?'YouTube 試聽':'在 YouTube 搜尋'}</a><button id="dl" class="main">下載 PDF</button><button id="da">整張專輯 PDF</button><button id="prt">列印</button>${can('editor')?'<button id="ed">修改</button>':''}${can('admin')?'<button id="un">下架</button>':''}</div></div>
 <main class="in">${look(s)?`<p class="note">黃色底的 ${look(s)} 個和弦，原稿剛好放在兩個字中間，請唱唱看位置對不對。要改請按「修改」，看完按「核對完成」再上架，黃色就會消失。這段只有編輯和管理員看得到。</p>`:''}<div id="sheet"></div><div class="nav">${p?`<a class="btn" href="#s/${E(p.id)}">‹ ${E(p.title)}</a>`:'<i></i>'}${n?`<a class="btn" href="#s/${E(n.id)}">${E(n.title)} ›</a>`:''}</div></main>`;
 const draw=()=>{const h=$('sheet');h.innerHTML=sheet(v,step,null,look(s)?new Set(s.unsure):null);h.style.setProperty('--fs',fs+'px');h.className=hide?'nc':'';if(ok){$('ky').textContent=keyOf(s.key,step);$('og').disabled=!step;$('nk').textContent=step%12?zh('　·　現在 ')+keyOf(s.key,step):''}$('ch').textContent=zh(hide?'顯示和弦':'隱藏和弦')};
 const size=d=>{fs=Math.min(34,Math.max(14,fs+d));try{localStorage.setItem('fs',fs)}catch(e){}draw()};
 if(ok){$('dn').onclick=()=>{step--;draw()};$('up').onclick=()=>{step++;draw()};$('og').onclick=()=>{step=0;draw()}}$('prt').onclick=()=>print();$('sm').onclick=()=>size(-2);$('lg').onclick=()=>size(2);$('ch').onclick=()=>{hide=!hide;draw()};
 $('dl').onclick=()=>down([s],s.title+(ok?' - '+keyOf(s.key,step):'')+'.pdf',step);$('da').onclick=()=>down(L,(s.album||s.group)+'.pdf',0);
 if($('ed'))$('ed').onclick=async()=>{await needDrafts();if(drafts.some(d=>d.id==id)||await guard(()=>st.saveDraft({...s,ok:false,edited:true})))location.hash='d/'+id};
 if($('un'))$('un').onclick=async()=>{if(await sure(`把「${s.title}」下架？內容會移到編輯頁，成員就看不到了。`,'下架')&&await guard(()=>st.unpublish(s))){say('已下架');location.hash=''}};draw()}
// Printing shows the sheet as it is on screen (key, chords on or off), sized to fit one A4 page when it can.
const paper=on=>{const r=document.documentElement,h=$('sheet');if(on&&view!='song')return;r.classList.toggle('pr',on);if(!h)return;if(!on){h.style.setProperty('--fs',fs+'px');h.style.width='';return}
 let z=19;h.style.width='182mm';do h.style.setProperty('--fs',z+'px');while(h.offsetHeight>900&&(z-=.5)>=13);h.style.width=''};
addEventListener('beforeprint',()=>paper(true));addEventListener('afterprint',()=>paper(false));
async function down(L,name,n){L=L.map(shown);name=zh(name);say('正在產生 PDF…');try{const {makePdf}=await import('./pdf.js');const b=new Blob([await makePdf(L,n,simp)],{type:'application/pdf'});name=name.replace(/[\\/:*?"<>|#&']/g,' ');
  if(files)await files.save({filename:name,data:b});else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}say('PDF 好了')}catch(e){console.error(e);say('PDF 沒有產生成功，請再按一次。')}}

const live=id=>songs.some(s=>s.id==id);
const dupe=d=>[...songs,...drafts].some(x=>x.id!=d.id&&x.group==d.group&&norm(x.title)==norm(d.title));
const flags=d=>[...issues(d),...(dupe(d)?['歌名重複']:[]),...(d.unsure?.length?[`${d.unsure.length} 個和弦落點要看`]:[])];
const stat=d=>!hasChords(d.text)?'缺和弦':d.ok?'已核對':'待核對';
function edit(){const D=sorted(drafts),N={};D.forEach(d=>N[stat(d)]=(N[stat(d)]||0)+1);if(filt&&!N[filt])filt='';const ready=D.filter(d=>stat(d)=='已核對');
 app.innerHTML=head('編輯',`已上架 ${songs.length} 首，還有 ${D.length} 首沒上架`,'#')+`<main class="in">
 <form id="im" class="card"><label for="lk">從 Google 雲端匯入</label><div class="line"><input id="lk" required placeholder="貼上資料夾或文件的連結"${st.demo?' value="試用模式會匯入三首範例"':''}><button class="main">匯入</button></div><p id="pr" role="status">${imp||'資料夾會連同裡面的子資料夾一起讀，只讀取，不會改到原稿。'}</p></form>
 <div class="find">${['待核對','已核對','缺和弦'].filter(k=>N[k]).map(k=>`<button class="chip" data-f="${k}" aria-pressed="${filt==k}">${k} ${N[k]}</button>`).join('')}<span class="sp"></span><button id="new">手動新增</button>${can('admin')&&ready.length?`<button id="pub" class="main">上架已核對的 ${ready.length} 首</button>`:''}</div>
 <div id="list"><ul class="one">${D.filter(d=>!filt||stat(d)==filt).map(d=>`<li><a href="#d/${E(d.id)}"><span>${E(d.title)}<em>${E([d.group,d.album].filter(Boolean).join('　'))}${live(d.id)?'　（修改中，舊版仍在架上）':''}</em></span><span class="tags">${flags(d).filter(f=>f!='缺和弦').map(f=>`<small class="w">${E(f)}</small>`).join('')}<small>${stat(d)}</small></span></a></li>`).join('')}</ul>${D.length?'':'<p>目前沒有待處理的歌。</p>'}</div></main>`;
 app.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{filt=filt==b.dataset.f?'':b.dataset.f;edit()});
 $('new').onclick=async()=>{const id='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);if(await guard(()=>st.saveDraft({id,title:'新歌',en:'',artist:'',group:grp||'未分類',album:'',key:'C',bpm:'',time:'4/4',yt:'',src:'',mod:'',text:'#Verse\n[C]在這裡輸入歌詞',ok:false,edited:true,unsure:[]})))location.hash='d/'+id};
 if($('pub'))$('pub').onclick=async()=>{if(await sure(`把已核對的 ${ready.length} 首上架？成員會馬上看到。`,'上架')&&await guard(()=>st.publish(ready)))say(`${ready.length} 首已上架`)};
 $('im').onsubmit=async e=>{e.preventDefault();if(runImport.busy)return;runImport.busy=true;const link=$('lk').value;let back='';const pr=t=>{imp=t;if($('pr'))$('pr').innerHTML=t};
  try{const drive=await st.drive();pr('讀取資料夾…');const r=await runImport({drive,link,save:st.saveDraft,known:id=>{const d=drafts.find(x=>x.id==id);return d?{...d,draft:true}:songs.find(x=>x.id==id)},progress:p=>pr(p.stage=='list'?`找到 ${p.n} 個檔案…`:`已讀 ${p.n} / ${p.of} 首`)});
   pr([`新增 ${r.added} 首，更新 ${r.updated} 首，沒有變動 ${r.same} 首。`,r.ready&&`其中 ${r.ready} 首第一次匯入前已經對過原稿，可以直接上架。`,r.nochord&&`其中 ${r.nochord} 首沒有和弦。`,r.kept.length&&`你們改過所以沒有蓋掉：${r.kept.map(E).join('、')}。`,r.skip&&`「未編排譜」裡的 ${r.skip} 個檔案沒有匯入。`,r.other.length&&`不是 Google 文件，沒有匯入：${r.other.map(E).join('、')}。`,r.failed.length&&`沒讀到，再匯入一次就會補上：${r.failed.map(E).join('、')}。`].filter(Boolean).join('<br>'))}
  catch(e){console.error(e);if(e.why=='scope')st.dropToken?.();back=link;pr(e.message=='link'?'看不懂這個連結，請貼 Google 雲端的資料夾或文件連結。':e.message=='account'?'請選同一個 Google 帳號。':e.why=='api'?'Google Drive API 還沒啟用。啟用後等幾分鐘再匯入。':e.why=='scope'?'沒有拿到讀取雲端的權限。請再按一次匯入，並在 Google 視窗勾選「查看雲端硬碟檔案」。':e.why=='share'?`${E(me.email)} 打不開這個連結，請確認資料夾有共用給這個帳號。`:e.status==403?'Google 拒絕讀取這個資料夾（403），請把這個畫面截圖。':/popup/.test(e.code)?'Google 視窗被關掉了，請再按一次匯入。':'匯入沒有完成，請再試一次。')}
  finally{runImport.busy=false;if(view=='edit'){edit();if(back)$('lk').value=back}}}}

function draft(id){if(!work||work.id!=id){const d=drafts.find(x=>x.id==id);if(!d){app.innerHTML=head('找不到這首歌','可能已經上架或刪除。','#edit');return}work={...d,unsure:[...(d.unsure||[])],undo:[],dirty:false,raw:false,pick:null}}
 const w=work,F=[['title','歌名'],['en','英文歌名'],['group','團體'],['album','專輯'],['key','Key'],['bpm','BPM'],['time','拍號'],['yt','YouTube 連結']],swap=()=>issues(w).includes('Key 和 BPM 填反');
 app.innerHTML=head(w.title,'','#edit')+`<div class="bar"><div class="in"><button id="sv">儲存</button><button id="ok" class="main">核對完成</button><button id="ud">復原</button><button id="rw"></button>${w.src&&!st.demo?`<a class="btn" target="_blank" rel="noopener" href="https://docs.google.com/document/d/${E(w.src)}/edit">開啟原稿</a>`:''}<button id="rm">刪除</button><span id="msg" role="status"></span></div></div>
 <main class="in"><p id="fl"></p><div class="fields">${F.map(([k,l])=>`<label>${l}<input data-k="${k}" value="${E(w[k])}"${k=='group'||k=='album'?` list="l-${k}"`:''}></label>`).join('')}${['group','album'].map(k=>`<datalist id="l-${k}">${[...new Set([...songs,...drafts].map(s=>s[k]))].filter(Boolean).map(v=>`<option value="${E(v)}">`).join('')}</datalist>`).join('')}</div>
 <p class="note" id="tip"></p><div id="sheet" class="ed"></div><textarea id="tx" hidden spellcheck="false" aria-label="歌譜文字"></textarea></main>`;
 const push=()=>{w.undo.push([w.text,[...w.unsure]]);w.dirty=true;w.ok=false};
 const draw=()=>{$('sheet').style.setProperty('--fs',fs+'px');$('sheet').hidden=w.raw;$('tx').hidden=!w.raw;if(w.raw&&$('tx').value!=w.text)$('tx').value=w.text;if(!w.raw)$('sheet').innerHTML=sheet(w,0,{unsure:new Set(w.unsure),pick:w.pick});
  $('rw').textContent=w.raw?'回到歌譜':'改文字';$('ud').disabled=!w.undo.length;$('msg').textContent=w.dirty?'有修改還沒儲存':'';
  $('tip').textContent=w.raw?'[C] 放在換和弦的字前面，# 開頭是段落名稱，| 是小節。':w.pick?'點要換和弦的字，和弦就會移過去。再點一次同一個和弦可以改名或刪除。':'點和弦再點字可以移動；直接點字可以加和弦。黃色底是落點剛好在兩個字中間，請對一下原稿。';
  const f=flags({...w,id});$('fl').innerHTML=f.map(x=>`<small class="w">${E(x)}</small>`).join(' ')+(swap()?' <button id="sw">對調 Key 和 BPM</button>':'');if($('sw'))$('sw').onclick=()=>{[w.key,w.bpm]=[w.bpm,w.key];w.dirty=true;w.ok=false;for(const k of['key','bpm'])app.querySelector(`[data-k=${k}]`).value=w[k];draw()}};
 const change=(l,f)=>{const L=w.text.split('\n'),o=parseLine(L[l]);push();f(o);o.c.sort((a,b)=>a[0]-b[0]);L[l]=joinLine(o);w.text=L.join('\n');w.unsure=w.unsure.filter(u=>+u.split(':')[0]!=l);w.pick=null;draw()};
 const name=async old=>{const r=await ask(`<label>和弦<input name="c" value="${E(old||'')}" autocomplete="off" autocapitalize="characters" placeholder="例如 G/B"></label><p class="err" hidden>看不懂這個和弦，請再檢查一次。</p><div class="acts">${old?'<button value="x">刪除</button>':''}<button value="" formnovalidate>取消</button><button class="main" value="y">確定</button></div>`,d=>{const i=d.querySelector('input'),y=d.querySelector('[value=y]');y.onclick=e=>{const v=i.value.trim();if(splitChords(v)?.length!==1){e.preventDefault();d.querySelector('.err').hidden=false}};i.onkeydown=e=>{if(e.key=='Enter'&&!e.isComposing){e.preventDefault();y.click()}};setTimeout(()=>i.focus())});return r&&{del:r.v=='x',c:String(r.f.get('c')).trim()}};
 $('sheet').onclick=async e=>{const c=e.target.closest('.c');if(!c)return;const l=+c.dataset.l,p=+c.dataset.p,i=e.target.closest('i');
  if(i){const id=l+':'+i.dataset.q;if(w.pick!=id){w.pick=id;return draw()}
   const j=+i.dataset.q,r=await name(parseLine(w.text.split('\n')[l]).c[j][1]);if(!r){w.pick=null;return draw()}return change(l,o=>r.del?o.c.splice(j,1):o.c[j][1]=r.c)}
  if(w.pick){const [pl,j]=w.pick.split(':').map(Number);if(pl!=l){say('和弦只能在同一行裡移動。');return}return change(l,o=>{const [x]=o.c.splice(j,1);o.c.push([p,x[1]])})}
  const r=await name();if(r&&r.c)change(l,o=>o.c.push([p,r.c]))};
 $('tx').oninput=e=>{if(!w.typing){w.typing=true;push()}w.text=e.target.value;w.unsure=[];w.dirty=true;w.ok=false;$('msg').textContent='有修改還沒儲存';$('ud').disabled=false};
 $('rw').onclick=()=>{w.raw=!w.raw;w.typing=false;w.pick=null;draw()};$('ud').onclick=()=>{const u=w.undo.pop();if(u){[w.text,w.unsure]=u;w.typing=false;w.dirty=true;w.pick=null;draw()}};
 app.querySelectorAll('[data-k]').forEach(i=>i.oninput=()=>{let v=i.value.trim();if(i.dataset.k=='yt')v=(v.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)||v.match(/^([\w-]{11})$/)||['',''])[1];w[i.dataset.k]=v;w.dirty=true;w.ok=false;draw()});
 const save=async(ok,force)=>{if(!w.title){say('請先填歌名。');return false}const {undo,dirty,raw,pick,typing,...d}=w;let r;try{r=await guard(()=>st.saveDraft({...d,group:d.group||'未分類',ok,edited:w.edited||w.dirty,unsure:ok?[]:d.unsure},force?{}:{base:w.at}))}
   catch(e){const a=await ask(`<p>${e.by?E(e.by):'有人'}在你打開之後改過這首歌。要怎麼處理？</p><div class="acts"><button value="">先不存</button><button value="t">看他的版本</button><button class="main" value="m">用我的蓋掉</button></div>`);if(a?.v=='m')return save(ok,true);if(a?.v=='t'){work=null;route()}return false}
   if(r){w.dirty=false;w.ok=ok;if(r!==true)w.at=r}return r};
 $('sv').onclick=async()=>{if(await save(false)){say('已儲存');draw()}};
 $('ok').onclick=async()=>{const b=issues(w).filter(x=>x=='缺和弦'||x=='Key 和 BPM 填反');if(b.length)return say('要先處理：'+b.join('、'));const L=sorted(drafts),k=L.findIndex(d=>d.id==id),n=[...L.slice(k+1),...L.slice(0,k)].find(d=>stat(d)=='待核對');if(await save(true)){work=null;say(n?'已核對，換下一首':'全部核對完了');location.hash=n?'d/'+n.id:'edit'}};
 $('rm').onclick=async()=>{if(await sure(live(id)?`放棄「${w.title}」的修改？架上的版本不會變。`:`刪除「${w.title}」？刪掉後無法復原，但可以從雲端重新匯入。`,live(id)?'放棄修改':'刪除')&&await guard(()=>st.deleteDraft(id))){work=null;location.hash='edit'}};draw()}

function memberPage(){app.innerHTML=head('成員','一般成員可以看和下載；編輯可以匯入和修改；管理員可以上架和管理成員。','#')+`<main class="in"><form id="add" class="card"><label for="em">加入成員</label><div class="line"><input id="em" type="email" required placeholder="Google 帳號的 Email"><input id="nm" placeholder="姓名" aria-label="姓名"><select id="rl" aria-label="權限">${Object.entries(ROLE).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="main">加入</button></div></form><div id="list"><ul class="one">${[...members].sort((a,b)=>cmp(a.name||a.id,b.name||b.id)).map(m=>`<li><div><span>${E(m.name||m.id)}<em>${E(m.id)}</em></span><span class="tags"><select data-m="${E(m.id)}" aria-label="${E(m.name||m.id)} 的權限"${m.id==me.email?' disabled':''}>${Object.entries(ROLE).map(([k,v])=>`<option value="${k}"${m.role==k?' selected':''}>${v}</option>`).join('')}</select>${m.id==me.email?'':`<button data-x="${E(m.id)}">移除</button>`}</span></div></li>`).join('')}</ul></div></main>`;
 $('add').onsubmit=async e=>{e.preventDefault();const m=$('em').value.trim().toLowerCase();if(await guard(()=>st.setMember(m,$('rl').value,$('nm').value.trim())))say('已加入')};
 app.querySelectorAll('[data-m]').forEach(s=>s.onchange=async()=>{const m=members.find(x=>x.id==s.dataset.m);if(await guard(()=>st.setMember(m.id,s.value,m.name||'')))say('權限已更新');else memberPage()});
 app.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{if(await sure(`移除 ${b.dataset.x}？他就不能再看歌譜了。`,'移除'))guard(()=>st.removeMember(b.dataset.x))})}

// unpublished songs are only read once someone opens the edit page
let dWait=[];const needDrafts=()=>new Promise(y=>{if(dReady)return y();dWait.push(y);if(dSub)return;dSub=true;subs.push(st.watchDrafts(d=>{drafts=d;dReady=true;dWait.splice(0).forEach(f=>f());refresh()},e=>{console.error(e);say('資料沒有載入成功，請重新整理。')}))});
let prev='';
function route(ev){shell();if(!me){view='login';app.innerHTML=head(cfg.siteName,'請用教會登記的 Google 帳號登入。')+'<main class="in"><p><button id="in" class="main">用 Google 登入</button></p></main>';$('in').onclick=()=>guard(st.signIn,'沒有登入成功，請再試一次。');script();return}
 if(!me.role){view='none';app.innerHTML=head(me.error?'連不上資料庫':'還沒有權限',me.error?'請檢查網路後重新整理。':`請管理員把 ${E(me.email)} 加入成員。`);return}
 if(!songs){app.innerHTML=head(cfg.siteName,'載入中…');return}
 const h=decodeURIComponent(location.hash.slice(1)),[a,...r]=h.split('/'),id=r.join('/');
 if(ev=='nav'&&work&&work.dirty&&h!='d/'+work.id){const w=work;history.replaceState(null,'','#d/'+w.id);sure('修改還沒儲存，要離開嗎？','不儲存，離開').then(y=>{if(y){work=null;location.hash=h;if(!h)route('nav')}});return}
 if(a!='d')work=null;if(view=='home'&&a)scroll=scrollY;if(h!=prev)step=0;
 const want=a=='s'?'song':a=='d'&&can('editor')?'draft':a=='edit'&&can('editor')?'edit':a=='members'&&can('admin')?'members':'home';view=want;
 if((want=='edit'||want=='draft')&&!dReady){app.innerHTML=head('編輯','載入中…','#');prev=h;needDrafts();return}
 ({song:()=>song(id),draft:()=>draft(id),edit,members:memberPage,home})[want]();script();
 document.title=zh(want=='song'&&songs.find(s=>s.id==id)?.title||cfg.siteName);if(h!=prev)scrollTo(0,want=='home'?scroll:0);prev=h}
// Live updates must not wipe what someone is typing.
const refresh=()=>{shell();if($('dlg').open)return;if(view=='draft'&&work)return;if(view=='edit'&&(runImport.busy||document.activeElement?.id=='lk'))return;if(view=='members'&&['em','nm'].includes(document.activeElement?.id)&&document.activeElement.value)return;if(view=='home'&&document.activeElement?.id=='q'){list();return}route()};
// A tab left open must not go on with old code: look for a newer version every 10 minutes and when the tab comes back.
async function fresh(){if(!BUILD)return;try{const n=(await (await fetch('version.json?'+Date.now(),{cache:'no-store'})).json()).build;if(!(n>BUILD))return;
  let tried=0;try{tried=+sessionStorage.getItem('rl')}catch(e){}
  if(work?.dirty||runImport.busy||$('dlg').open){bar('網站有新版本。先把手上的存好，再重新整理。');return}
  if(tried==n)return st.stop('stale');try{sessionStorage.setItem('rl',n)}catch(e){return st.stop('stale')}location.reload()}catch(e){}}
setInterval(fresh,6e5);document.addEventListener('visibilitychange',()=>document.hidden||fresh());
addEventListener('offline',()=>bar('現在沒有網路，修改會存不進去。'));addEventListener('online',()=>bar(''));
(async()=>{st=cfg.firebase?(await import('./store-firebase.js')).firebaseStore(cfg.firebase):demoStore();st=safeStore(st,{build:BUILD,look:(c,id)=>(c=='songs'?songs:drafts)?.find(x=>x.id==id),onStop:w=>bar(STOP[w])});$('demo').hidden=!st.demo;
 st.onUser(u=>{subs.forEach(f=>f());subs=[];me=u;songs=null;drafts=[];dReady=dSub=false;members=[];work=null;route();if(!u?.role)return;const err=e=>{console.error(e);say('資料沒有載入成功，請重新整理。')};
  subs.push(st.watchSongs(s=>{songs=s;refresh()},err));if(can('admin'))subs.push(st.watchMembers(m=>{members=m;refresh()},err))});
 addEventListener('hashchange',()=>route('nav'));addEventListener('beforeunload',e=>{if(work?.dirty)e.preventDefault()});
 if(self.claude?.use)claude.use('downloads').then(x=>files=x).catch(()=>{})})();
