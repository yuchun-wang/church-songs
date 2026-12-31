import cfg from '../public/config.js';
import {E,sheet,keyOf,words,parseLine,joinLine,face,space} from './sheet.js';
import {flow,unflow} from './flow.js';
import {issues,hasChords,splitChords} from './convert.js';
import {demoStore} from './store-demo.js';
import {runImport} from './drive.js';
import {safeStore} from './safe.js';
import {toSimp} from './zh.js';
import {oddLines,redone} from './warn.js';
const BUILD=typeof __BUILD__=='number'?__BUILD__:0;
const $=i=>document.getElementById(i),app=$('app');
const norm=s=>toSimp(s||'').replace(/\s/g,'').replace(/祢|妳/g,'你').replace(/衪|他/g,'祂').toLowerCase();
const cmp=new Intl.Collator('zh-Hant',{numeric:true}).compare;
const ROLE={editor:'編輯',admin:'管理員'};
let st,me,songs=null,drafts=[],dReady=false,dSub=false,members=[],subs=[],q='',grp='',alb='',fs=19,step=0,hide=false,files=null,view='',scroll=0,work=null,imp=null,filt='',todo=false;
let simp=false,th='',seen=[],nv={},lastNav='',pz=0,pk='',lock=null,ky='',byName=false,cur='',from='',lightStage=false,sig=[];
try{fs=+localStorage.getItem('fs')||19;simp=localStorage.getItem('zh')=='s';th=localStorage.getItem('th')||'';lightStage=localStorage.getItem('sl')=='1';seen=JSON.parse(localStorage.getItem('seen')||'[]')}catch(e){}
const keep=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},sysDark=matchMedia('(prefers-color-scheme:dark)'),isDark=()=>view=='stage'?!lightStage:th?th=='d':sysDark.matches,paint=()=>{const d=isDark();document.documentElement.dataset.theme=d?'dark':'light';document.querySelector('meta[name=theme-color]').content=d?'#1e2f3a':'#d3c3b6'};
paint();sysDark.addEventListener?.('change',()=>{paint();lastNav='';refresh()});
// 簡體 is only a way of showing: what is stored, imported and edited stays 繁體.
const zh=s=>simp?toSimp(s):s,shown=s=>simp?{...s,title:zh(s.title),en:zh(s.en||''),group:zh(s.group),album:zh(s.album),text:zh(s.text)}:s;
const tongue=()=>{document.documentElement.lang=simp?'zh-Hans':'zh-Hant';face.text=simp?'"Noto Serif SC",serif':'GenWan,"Noto Serif TC",serif'};
function script(){if(!simp)return;
 if(!$('sc')){const l=document.createElement('link');l.id='sc';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500&family=Noto+Serif+SC:wght@500&display=swap';document.head.append(l)}
 const w=document.createTreeWalker($('nav').parentNode,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const e=n.parentElement;if(!e.closest('script,style,textarea,select#as,[data-raw]')&&(!app.contains(n)||!['edit','draft','members'].includes(view))){const v=toSimp(n.data);if(v!=n.data)n.data=v}}
 const i=$('q');if(i)i.placeholder=zh(i.placeholder)}
const look=s=>can('editor')&&s.unsure?.length||0;
const can=r=>me&&(me.role=='admin'||r=='editor'&&me.role=='editor');
const say=t=>{const m=$('toast');m.textContent=zh(t);m.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>m.classList.remove('on'),4200)};
const STOP={stale:'網站已經更新，這個分頁是舊版，已停止儲存。請重新整理。',loop:'同一首歌被反覆改回一樣的內容，可能有別的分頁在互相蓋掉。已停止儲存，請關掉其他分頁再重新整理。',many:'短時間內寫入太多次，已停止儲存。請重新整理，再告訴網站管理的人。'};
const bar=t=>{const b=$('stop');b.hidden=!t;b.firstElementChild.firstElementChild.textContent=zh(t||'')};
const guard=async(f,bad='沒有存成功，請再試一次。')=>{try{return (await f())??true}catch(e){console.error(e);say({'permission-denied':'你的權限不能做這件事。',offline:'現在沒有網路，還沒存到。先不要關掉頁面，連上後再按一次。',unavailable:'現在連不上，還沒存到。先不要關掉頁面，等一下再按一次。',slow:'網路很慢，還不確定有沒有存到。先不要關掉頁面，等一下再按一次。',stale:STOP.stale,loop:STOP.loop,many:STOP.many}[e.code]||bad);if(e.code=='conflict')throw e;return false}};
// 「其他類」 always comes after the real groups
const byGroup=(a,b)=>(a=='其他類')-(b=='其他類')||cmp(a,b);
const sorted=a=>[...a].sort((x,y)=>byGroup(x.group,y.group)||cmp(x.album,y.album)||cmp(x.title,y.title));
const ask=(html,init)=>new Promise(y=>{const d=$('dlg');d.innerHTML=`<form method="dialog">${html}</form>`;d.returnValue='';init?.(d);d.onclose=()=>y(d.returnValue?{v:d.returnValue,f:new FormData(d.firstChild)}:null);d.showModal()});
const sure=(t,b)=>ask(`<p>${E(t)}</p><div class="acts"><button value="">取消</button><button class="main" value="y">${E(b)}</button></div>`);

const I=(p,s=22)=>`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`,
 BACK=I('<path d="M15 5l-7 7 7 7"/>',24),MOON=I('<path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/>'),SUN=I('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>'),PLAY=I('<path d="M8 5l11 7-11 7z"/>',19),LINES=I('<path d="M4 7h16M4 12h16M4 17h10"/>',24),FIND=I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),DOTS='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
const looks=()=>`<button id="zh" class="ic" data-raw aria-label="${simp?'切换成繁體':'切換成簡體'}">${simp?'繁':'简'}</button><button id="th" class="ic" aria-label="${isDark()?'切換成淺色':'切換成深色'}">${isDark()?SUN:MOON}</button>`;
const again=()=>{lastNav='';if(view=='draft'){shell();script()}else route()};
function bindLooks(){$('zh').onclick=()=>{simp=!simp;keep('zh',simp?'s':'t');again()};$('th').onclick=()=>{if(view=='stage'){lightStage=isDark();keep('sl',lightStage?'1':'')}else{th=isDark()?'l':'d';keep('th',th)}paint();again()}}
// little menus: [data-m] opens the element it names, a click elsewhere closes it
document.addEventListener('click',e=>{const b=e.target.closest('[data-m]'),t=b&&$(b.dataset.m);document.querySelectorAll('.pop.open').forEach(x=>{if(x!=t&&!(x.classList.contains('stay')&&x.contains(e.target)))x.classList.remove('open')});if(t)t.classList.toggle('open')});
document.addEventListener('keydown',e=>e.key=='Escape'&&document.querySelectorAll('.pop.open').forEach(x=>x.classList.remove('open')));
const head=(t,sub='',back='')=>{nv={back,title:t,href:back||'#'};return `<header class="top in"><p>${sub}</p></header>`};
const signIn=()=>guard(st.signIn,'沒有登入成功，請再試一次。');
function shell(){const n=drafts.length,links=(can('editor')?`<a href="#edit">匯入與編輯${n?`<b>${n}</b>`:''}</a>`:'')+(can('admin')?'<a href="#members">成員</a>':'')+'<a href="guide/">使用教學</a>'+(st.demo?`<label>試用身分 <select id="as">${[['','訪客'],...Object.entries(ROLE)].map(([k,v])=>`<option value="${k}"${(me?.role||'')==k?' selected':''}>${v}</option>`).join('')}</select></label>`:me?`<button id="out">登出</button>`:me===null?'<button id="in">編輯登入</button>':'');
 const h=view=='stage'?'':`<div class="in">${nv.back!==undefined&&nv.back!==''?`<a class="ic bk" href="${nv.back}" aria-label="返回">${BACK}</a>`:''}${nv.bare?'':`<h1 class="brand"><a href="${nv.href||'#edit'}">${E(nv.title||cfg.siteName)}</a></h1>`}${nv.song?`<h1 class="brand sb">${E(nv.song[0])}</h1><b class="k sb">${E(nv.song[1])}</b>`:''}<span id="qs"></span><div class="tl">${looks()}${nv.extra||''}${links?`<button class="ic ph" data-m="mnu" aria-label="選單">${LINES}</button><div id="mnu" class="pop">${links}</div>`:''}</div></div>`;
 if(h!=lastNav){const f=nv.q?.contains(document.activeElement)&&document.activeElement;lastNav=h;$('nav').innerHTML=h;$('nav').hidden=!h;if(h)bindLooks();
  if($('as'))$('as').onchange=e=>{st.setRole(e.target.value)};if($('out'))$('out').onclick=()=>st.signOut();if($('in'))$('in').onclick=signIn;if(f&&nv.q){$('qs').replaceChildren(nv.q);f.focus()}}
 const s=$('qs');if(s&&s.firstChild!=(nv.q||null))s.replaceChildren(...(nv.q?[nv.q]:[]))}
const el=h=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};

const KEYS=['C','D','E','F','G','A','Bb','B'];
// The list of songs: beside the song on a computer, a screen of its own on a phone. Rebuilt only when what it shows changed.
function browse(){const now=[songs,simp,me?.role];if(app.firstElementChild?.matches('.tri')&&now.every((x,i)=>x===sig[i]))return false;sig=now;
 const L=songs||[],G=[...new Set(L.map(s=>s.group))].sort(byGroup),top=app.querySelector('.mid')?.scrollTop||0;const typing=document.activeElement?.id=='q';if(grp&&!G.includes(grp))grp='';const W=L.filter(look).length;if(!W)todo=false;
 app.innerHTML=`<div class="tri"><aside class="side"><header class="hero"><h1>${E(cfg.siteName).replace(/^教會/,'教會<br>')}</h1></header><div class="gs">${['',...G].map(g=>`<button class="slot" data-g="${E(g)}" aria-pressed="${g==grp}"><span title="${E(g)}">${E(cut(g||'全部')[0])}</span><b>${g?L.filter(s=>s.group==g).length:L.length}</b></button>`).join('')}</div></aside>
 <div class="mid"><div class="tools"><label class="q">${FIND}<input type="search" id="q" value="${E(q)}" aria-label="搜尋歌名、歌詞、團體或專輯" placeholder="歌名、歌詞、團體或專輯"></label><div class="keys" role="group" aria-label="依 Key 篩選">${['',...KEYS,'其他'].map(k=>`<button data-k="${k}" aria-pressed="${k==ky}">${k||'全部'}</button>`).join('')}</div></div>
 <div class="by"><label class="gsel"><select id="gr" aria-label="團體"><option value="">全部團體</option>${G.map(g=>`<option value="${E(g)}"${g==grp?' selected':''}>${E(cut(g)[0])}</option>`).join('')}</select></label><span id="cnt"></span><button id="srt"></button></div>
 ${W?`<button class="td" id="td" aria-pressed="${todo}"><span>和弦要確認</span><b>${W}</b></button>`:''}<span id="ab"></span><div id="list" aria-live="polite"></div></div><main class="pane"></main></div>`;
 const pick=g=>{grp=g;alb='';app.querySelectorAll('.slot').forEach(x=>x.setAttribute('aria-pressed',x.dataset.g==g));$('gr').value=g;list();app.querySelector('.mid').scrollTop=0};
 app.querySelectorAll('.slot').forEach(b=>b.onclick=()=>pick(b.dataset.g));$('gr').onchange=e=>pick(e.target.value);
 app.querySelectorAll('.keys button').forEach(b=>b.onclick=()=>{ky=b.dataset.k;app.querySelectorAll('.keys button').forEach(x=>x.setAttribute('aria-pressed',x==b));list()});
 $('srt').onclick=()=>{byName=!byName;list()};if($('td'))$('td').onclick=()=>{todo=!todo;$('td').setAttribute('aria-pressed',todo);list()};
 $('q').oninput=e=>{q=e.target.value;list()};list();app.querySelector('.mid').scrollTop=top;if(typing){$('q').focus();$('q').setSelectionRange(q.length,q.length)}return true}
const mark=()=>app.querySelectorAll('#list li>a').forEach(a=>a.getAttribute('href')=='#s/'+cur?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
const recent=()=>seen.map(i=>songs?.find(s=>s.id==i)).filter(Boolean);
function home(){nv={bare:true};cur='';shell();if(!browse())list();
 const R=recent().slice(0,6);app.querySelector('.pane').innerHTML=`<div class="none"><p>${songs?'從左邊選一首歌。':'載入中…'}</p>${R.length?`<h2>最近看過</h2><ul>${R.map(s=>`<li><a href="#s/${E(s.id)}">${E(s.title)}<b>${E(keyOf(s.key,0))}</b></a></li>`).join('')}</ul>`:''}</div>`}
// "如同橄欖樹 Like An Olive Tree - 2026" -> the Chinese name, and the rest for small print
const cut=n=>{const m=String(n).match(/^(.*[\u3400-\u9fff][^\sA-Za-z0-9-]*)\s*(.*)$/);return m?[m[1],m[2].replace(/^[-–\s]+/,'')]:[n,'']};
// names stay on one line: a long one is set a little smaller, and only wraps when that is not enough
function oneLine(){const L=[...document.querySelectorAll('#list .t,#list h2 .m,.sg h1,.sh h1,.eh h1,.brand')];for(const e of L){e.style.fontSize='';e.style.whiteSpace=''}
 L.map(e=>[e,e.clientWidth,e.scrollWidth,parseFloat(getComputedStyle(e).fontSize)]).filter(x=>x[1]&&x[2]>x[1]).forEach(([e,w,s,z])=>{const f=Math.floor(z*w/s*10)/10-.2,min=e.matches('h1')?20:14;if(f<min)e.style.whiteSpace='normal';e.style.fontSize=Math.max(f,min)+'px'})}
let olT;addEventListener('resize',()=>{clearTimeout(olT);olT=setTimeout(oneLine,120)});document.fonts?.ready.then(()=>songs&&oneLine());
const idx=new WeakMap(),find=s=>{let x=idx.get(s);if(!x)idx.set(s,x=[norm(s.title+s.en),norm(s.group)+'\n'+norm(s.album),norm(words(s.text))]);return x};
function list(){const box=app.querySelector('.mid'),was=box.scrollTop,Q=norm(q),A=grp&&songs?[...new Set(songs.filter(s=>s.group==grp).map(s=>s.album))].filter(Boolean).sort(cmp):[];
 $('ab').innerHTML=A.length>1?`<select id="al" aria-label="專輯"><option value="">全部專輯</option>${A.map(a=>`<option${a==alb?' selected':''}>${E(a)}</option>`).join('')}</select>`:'';if($('al'))$('al').onchange=e=>{alb=e.target.value;list()};
 let S=sorted((songs||[]).filter(s=>(!todo||look(s))&&(!ky||(k=>ky=='其他'?!KEYS.includes(k):k==ky)(keyOf(s.key,0)))&&(!grp||s.group==grp)&&(!alb||s.album==alb)&&(!Q||find(s).some(x=>x.includes(Q)))));let h='',last=null;
 if(byName)S=S.sort((a,b)=>cmp(a.title,b.title));$('cnt').textContent=S.length+' 首';$('srt').textContent=byName?'依歌名排':'依專輯排';$('srt').setAttribute('aria-label',byName?'目前依歌名排，按一下改成依專輯排':'目前依專輯排，按一下改成依歌名排');
 const item=(s,sub)=>`<li><a href="#s/${E(s.id)}"${s.id==cur?' aria-current="true"':''}><span><span class="t">${E(s.title)}</span>${s.en?`<em class="en">${E(s.en)}</em>`:''}${sub?`<em>${E(sub)}</em>`:''}${look(s)?`<small class="w">${look(s)} 個和弦要確認</small>`:''}</span>${+s.bpm?`<small class="bp">${E(s.bpm)} 拍</small>`:''}<b class="k">${E(keyOf(s.key,0))}</b></a></li>`;
 const old=songs&&!Q&&!grp&&!todo&&!ky?recent().slice(0,3):[];if(old.length)h=`<section class="old"><h2><span class="m">最近看過</span></h2><ul>${old.map(s=>item(s)).join('')}</ul></section>`;
 if(byName&&S.length){h+='<ul>';last=0}
 for(const s of S){const a=byName?0:s.group+'\n'+s.album;if(a!==last){const [m,r]=cut(s.album||s.group),c=S.filter(x=>x.group==s.group&&x.album==s.album).length;h+=(last!==null?'</ul>':'')+`<h2><span class="m">${E(m)}</span>${r?`<small>${E(r)}</small>`:''}<small class="n">${s.album&&!grp?E(cut(s.group)[0])+'，':''}${c} 首</small></h2><ul>`;last=a}
  h+=item(s,byName&&!Q?cut(s.group)[0]:Q&&!find(s)[0].includes(Q)&&!find(s)[1].includes(Q)&&words(s.text).split('\n').find(l=>norm(l).includes(Q)))}
 $('list').innerHTML=S.length?h+'</ul>':!songs?'<p>載入中…</p>':songs.length?'<p>找不到符合的詩歌，換個關鍵字或 Key 試試。</p>':`<p>還沒有上架的詩歌。${can('editor')?'<a href="#edit">到編輯頁匯入</a>':''}</p>`;box.scrollTop=was;script();oneLine()}

const album=s=>sorted(songs.filter(x=>x.group==s.group&&x.album==s.album));
const tempo=s=>[s.bpm&&`${E(s.bpm)} 拍`,s.time&&E(s.time)].filter(Boolean).join('，');
// A song on the shelf with a newer version not published yet. Drafts are not read just for this: it shows once the edit page has loaded them.
const waiting=id=>{const d=can('editor')&&drafts.find(x=>x.id==id);if(!d)return '';const y=stat(d)=='已核對';
 return `<div class="note wt"><p>${y?`這首有改好的新版，還沒上架。下面和大家看到的都是舊版。${can('admin')?'':'請管理員上架。'}`:'這首有修改還沒核對完成。下面和大家看到的都是舊版。'}</p><div><a class="btn" href="#d/${E(id)}">${y?'看新版':'繼續修改'}</a>${y&&can('admin')?'<button id="p1" class="main">上架這首</button>':''}</div></div>`};
function song(id,ev){const s=songs.find(x=>x.id==id);if(!s){view='none';app.innerHTML=head('找不到這首歌','可能已經下架。','#');shell();return}
 if(seen[0]!=id){seen=[id,...seen.filter(x=>x!=id)].slice(0,6);keep('seen',JSON.stringify(seen))}
 const L=album(s),i=L.findIndex(x=>x.id==id),p=L[i-1],n=L[i+1],ok=!!keyOf(s.key,0),yt=/^[\w-]{11}$/.test(s.yt)?s.yt:'',v=shown(s);
 nv={back:'#',bare:true,extra:`<a class="tx lis" target="_blank" rel="noopener" href="${yt?'https://www.youtube.com/watch?v='+yt:'https://www.youtube.com/results?search_query='+encodeURIComponent(s.group+' '+s.title)}">${PLAY}${yt?'聽原曲':'找原曲'}</a>`};shell();cur=id;const fresh=browse();mark();if(fresh||ev=='nav'&&!prev.startsWith('s/'))app.querySelector('#list [aria-current]')?.scrollIntoView({block:'nearest'});
 const P=app.querySelector('.pane');if(ev=='nav')P.scrollTop=0;P.innerHTML=`<header class="sg"><div class="tt"><h1>${E(s.title)}</h1>${s.en?`<div class="en">${E(s.en)}</div>`:''}<i class="rl"></i><p><span>${[E(s.group)+(s.album?`《${E(s.album)}》`:''),tempo(s)&&`<span>${tempo(s)}</span>`].filter(Boolean).join('，')}<span id="nk"></span></span>${nv.extra}</p></div><b class="k" id="k2"></b></header>
 <div class="sm">${waiting(id)}${look(s)?`<p class="note">黃色底的 ${look(s)} 個和弦，原稿剛好放在兩個字中間，請唱唱看位置對不對。要改請到右下角選單按「修改」，看完按「核對完成」再上架，黃色就會消失。這段只有編輯和管理員看得到。</p>`:''}<div id="sheet"></div><div class="nav">${p?`<a href="#s/${E(p.id)}">上一首：${E(p.title)}</a>`:'<i></i>'}${n?`<a href="#s/${E(n.id)}">下一首：${E(n.title)}</a>`:''}</div></div>
 <div class="dock"><div class="in">${ok?`<span class="grp"><button id="dn" class="ic" aria-label="降半音">−</button><output id="ky"></output><button id="up" class="ic" aria-label="升半音">+</button></span><button id="og" class="fl" hidden>回到原調 ${E(keyOf(s.key,0))}</button>`:'<i></i>'}
 <button class="tx" data-m="zm">字級</button><a class="btn main" href="#p/${E(id)}">演奏</a><button class="ic" data-m="mn" aria-label="更多">${DOTS}</button>
 <div id="zm" class="pop stay row2"><button id="sm" aria-label="縮小字">小一點</button><button id="lg" aria-label="放大字">大一點</button></div>
 <div id="mn" class="pop"><button id="dl">下載這首 PDF</button><button id="da">下載整張專輯 PDF</button><button id="prt">列印</button><button id="ch"></button>${can('editor')?'<hr><button id="ed">修改</button>':''}${can('admin')?'<button id="un">下架</button>':''}</div></div></div>`;
 const draw=()=>{const h=$('sheet');h.innerHTML=sheet(v,step,null,look(s)?new Set(s.unsure):null);h.style.setProperty('--fs',fs+'px');h.className=hide?'nc':'';/* a line too wide for the screen: set the song a little smaller */for(let z=fs;z>14&&h.scrollWidth>h.clientWidth+18;)h.style.setProperty('--fs',--z+'px');flow(h,space(),true,true);if(ok){$('ky').textContent=$('k2').textContent=keyOf(s.key,step);$('og').hidden=!(step%12);$('nk').textContent=step%12?zh('　原調 ')+keyOf(s.key,0):''}$('ch').textContent=zh(hide?'顯示和弦':'只看歌詞')};
 const size=d=>{fs=Math.min(34,Math.max(14,fs+d));keep('fs',fs);draw()};
 if(ok){$('dn').onclick=()=>{step--;draw()};$('up').onclick=()=>{step++;draw()};$('og').onclick=()=>{step=0;draw()}}$('prt').onclick=()=>print();$('sm').onclick=()=>size(-2);$('lg').onclick=()=>size(2);$('ch').onclick=()=>{hide=!hide;draw()};
 $('dl').onclick=()=>down([s],s.title+(ok?' - '+keyOf(s.key,step):'')+'.pdf',step);$('da').onclick=()=>down(L,(s.album||s.group)+'.pdf',0);
 if($('ed'))$('ed').onclick=async()=>{await needDrafts();if(drafts.some(d=>d.id==id)||await guard(()=>st.saveDraft({...s,ok:false,edited:true}))){from=id;location.hash='d/'+id}};
 P.querySelectorAll('.wt a').forEach(a=>a.onclick=()=>{from=id});
 if($('p1'))$('p1').onclick=async()=>{const d=drafts.find(x=>x.id==id);if(d&&stat(d)=='已核對'&&await sure(`把「${d.title}」的新版上架？大家會馬上看到。`,'上架')&&await guard(()=>st.publish([d])))say('新版已上架')};
 if($('un'))$('un').onclick=async()=>{if(await sure(`把「${s.title}」下架？內容會移到編輯頁，大家就看不到了。`,'下架')&&await guard(()=>st.unpublish(s))){say('已下架');location.hash=''}};draw()}
// Printing shows the sheet as it is on screen (key, chords on or off), sized to fit one A4 page when it can.
const paper=on=>{const r=document.documentElement,h=$('sheet');if(on&&view!='song')return;r.classList.toggle('pr',on);if(!h)return;if(!on){h.style.setProperty('--fs',fs+'px');h.style.width='';flow(h,space(),true,true);return}unflow(h);
 let z=19;const H=900-(app.querySelector('.sg .en')?.offsetHeight||0);h.style.width='182mm';do h.style.setProperty('--fs',z+'px');while(h.offsetHeight>H&&(z-=.5)>=13);flow(h,space(),false);h.style.width=''};
addEventListener('beforeprint',()=>paper(true));addEventListener('afterprint',()=>paper(false));

// 演奏模式: only the sheet, as large as fits the screen, and the screen stays on
function stage(id){const s=songs.find(x=>x.id==id);if(!s)return song(id);nv={};cur='';shell();const v=shown(s),L=album(s),i=L.findIndex(x=>x.id==id),p=L[i-1],n=L[i+1],ok=!!keyOf(s.key,0);
 app.innerHTML=`<div class="stage"><div class="sh"><div class="st"><b class="k" id="k2">${E(keyOf(s.key,step))}</b><h1>${E(s.title)}</h1></div><div class="tl"><span class="tp">${tempo(s)}</span>${looks()}${ok?'<span class="at"><button class="btn" data-m="tm">移調</button><span id="tm" class="pop stay row2"><button id="dn" aria-label="降半音">−</button><button id="up" aria-label="升半音">+</button></span></span>':''}<span class="at"><button class="btn" data-m="zm">字級</button><span id="zm" class="pop stay row2"><button id="sm">小一點</button><button id="lg">大一點</button></span></span><a class="btn main" href="#s/${E(id)}">結束演奏</a></div></div><div id="sheet"></div><div class="sn">${p?`<a href="#p/${E(p.id)}">上一首：${E(p.title)}</a>`:'<i></i>'}${n?`<a href="#p/${E(n.id)}">下一首：${E(n.title)}</a>`:''}</div></div>`;
 bindLooks();const h=$('sheet');
 const over=()=>h.scrollWidth>h.clientWidth+2||h.scrollHeight>h.clientHeight+2,wraps=z=>[...h.querySelectorAll('.row')].some(r=>r.offsetHeight>z*3.6),set=(z,c)=>{h.classList.toggle('two2',c>1);h.style.setProperty('--fs',z+'px')};
 // one column or two, whichever lets the words be larger; phrases stay on one line while the words are still 24px or more
 const best=c=>{let z=44;set(z,c);while((over()||wraps(z))&&z>24)set(--z,c);while(over()&&z>19)set(--z,c);return over()?0:z};
 const fit=()=>{unflow(h);h.classList.remove('long');const W=h.clientWidth>=820,a=best(1),b=W?best(2):0,c=b>a||!a&&W?2:1,z=pz||Math.max(a,b)||19;set(z,c);if(over())h.classList.add('long');flow(h,space(),false);return z};
 const draw=()=>{h.innerHTML=sheet(v,step);h.className=hide?'nc':'';if(ok)$('k2').textContent=keyOf(s.key,step);stage.z=fit()};stage.fit=()=>{stage.z=fit()};
 const size=d=>{pz=Math.min(72,Math.max(16,(pz||stage.z)+d));draw()};$('sm').onclick=()=>size(-3);$('lg').onclick=()=>size(3);if(ok){$('dn').onclick=()=>{step--;draw()};$('up').onclick=()=>{step++;draw()}}draw();awake()}
addEventListener('resize',()=>{if($('sheet'))view=='stage'?stage.fit?.():view=='song'&&flow($('sheet'),space(),true,true)});
// the lyric font arrives a little after the first view, and its spaces and Latin letters have other widths
document.fonts?.addEventListener?.('loadingdone',()=>{if($('sheet')&&(view=='song'||view=='stage'))flow($('sheet'),space(),view=='song',view=='song')});
async function awake(){try{if(view=='stage'){if(!lock||lock.released)lock=await navigator.wakeLock?.request('screen')}else if(lock){lock.release();lock=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>document.hidden||awake());
async function down(L,name,n){L=L.map(shown);name=zh(name);say('正在產生 PDF…');try{const {makePdf}=await import('./pdf.js');const b=new Blob([await makePdf(L,n,simp)],{type:'application/pdf'});name=name.replace(/[\\/:*?"<>|#&']/g,' ');
  if(files)await files.save({filename:name,data:b});else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}say('PDF 好了')}catch(e){console.error(e);say('PDF 沒有產生成功，請再按一次。')}}

const live=id=>songs.some(s=>s.id==id);
const dupe=d=>[...songs,...drafts].some(x=>x.id!=d.id&&x.group==d.group&&norm(x.title)==norm(d.title));
const redo=d=>redone(d,songs.find(s=>s.id==d.id));
const flags=d=>[...issues(d),...(oddLines(d.text).length?['有和弦行沒讀到']:[]),...(redo(d)?['原稿改過，和架上不同']:[]),...(dupe(d)?['歌名重複']:[]),...(d.unsure?.length?[`${d.unsure.length} 個和弦落點要看`]:[])];
const stat=d=>!hasChords(d.text)?'缺和弦':d.ok?'已核對':'待核對';
const ready=()=>drafts.filter(d=>stat(d)=='已核對');
function left(cur){const D=sorted(drafts),N={};D.forEach(d=>N[stat(d)]=(N[stat(d)]||0)+1);if(filt&&!N[filt])filt='';const r=ready().length;
 return `<p id="pr" role="status"${imp||!cur?'':' hidden'}>${imp||'貼上資料夾連結就會連同子資料夾一起讀。只讀取，不會改到原稿。'}</p>
 <div class="find">${['待核對','已核對','缺和弦'].filter(k=>N[k]).map(k=>`<button class="chip" data-f="${k}" aria-pressed="${filt==k}">${k} ${N[k]}</button>`).join('')}</div>${can('admin')&&r?`<button id="pub" class="main">上架已核對的 ${r} 首</button>`:''}
 <div id="list"><ul class="one">${D.filter(d=>!filt||stat(d)==filt).map(d=>`<li><a href="#d/${E(d.id)}"${d.id==cur?' aria-current="true"':''}><span><span class="t">${E(d.title)}</span><em>${E([d.group,d.album].filter(Boolean).join('，'))}${live(d.id)?stat(d)=='已核對'?'（新版還沒上架，架上是舊版）':'（修改中，架上是舊版）':''}</em></span><span class="tags">${flags(d).filter(f=>f!='缺和弦').map(f=>`<small class="w">${E(f)}</small>`).join('')}<small>${stat(d)}</small></span></a></li>`).join('')}</ul>${D.length?'':'<p>目前沒有待處理的歌。</p>'}</div><button id="new">手動新增一首</button>`}
let lt=0;
function bindLeft(cur){const box=app.querySelector('.lt');box.scrollTop=lt;box.onscroll=()=>{lt=box.scrollTop};
 app.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{filt=filt==b.dataset.f?'':b.dataset.f;lt=0;box.innerHTML=left(cur);bindLeft(cur);oneLine()});
 $('new').onclick=async()=>{const id='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);if(await guard(()=>st.saveDraft({id,title:'新歌',en:'',artist:'',group:grp||'未分類',album:'',key:'C',bpm:'',time:'4/4',yt:'',src:'',mod:'',text:'#Verse\n[C]在這裡輸入歌詞',ok:false,edited:true,unsure:[]})))location.hash='d/'+id};
 if($('pub'))$('pub').onclick=async()=>{const r=ready();if(await ask(`<p>把這 ${r.length} 首上架？大家會馬上看到。</p><ul class="pl">${sorted(r).map(d=>`<li><b>${E(d.title)}</b><small>${E([cut(d.group)[0],live(d.id)?'換掉架上的舊版':'新上架'].join('，'))}</small>${dupe(d)?'<small class="w">歌名重複</small>':''}</li>`).join('')}</ul><div class="acts"><button value="">取消</button><button class="main" value="y">上架</button></div>`)&&await guard(()=>st.publish(r)))say(`${r.length} 首已上架`)}}
// The list beside an open song follows the data too, so its counts are never older than what 上架 would publish.
function relist(){const box=app.querySelector('.lt');if(!box||!['edit','draft'].includes(view)||runImport.busy)return;const c=view=='draft'?work?.id:undefined;box.innerHTML=left(c);bindLeft(c);oneLine()}
function importer(){nv={back:'#',title:'匯入與編輯',q:view==importer.v&&nv.q?.id=='im'?nv.q:el(`<form id="im"><input id="lk" required aria-label="雲端連結" placeholder="貼上 Google 雲端的資料夾或文件連結"${st.demo?' value="試用模式會匯入三首範例"':''}><button class="main">匯入</button></form>`)};importer.v=view;shell();
 $('im').onsubmit=async e=>{e.preventDefault();if(runImport.busy)return;runImport.busy=true;const link=$('lk').value;let back='';const pr=t=>{imp=t;if($('pr')){$('pr').hidden=false;$('pr').innerHTML=t}};
  try{const drive=await st.drive();pr('讀取資料夾…');const r=await runImport({drive,link,save:st.saveDraft,known:id=>{const d=drafts.find(x=>x.id==id);return d?{...d,draft:true}:songs.find(x=>x.id==id)},progress:p=>pr(p.stage=='list'?`找到 ${p.n} 個檔案…`:`已讀 ${p.n} / ${p.of} 首`)});
   pr([`新增 ${r.added} 首，更新 ${r.updated} 首，沒有變動 ${r.same} 首。`,r.ready&&`其中 ${r.ready} 首第一次匯入前已經對過原稿，可以直接上架。`,r.nochord&&`其中 ${r.nochord} 首沒有和弦。`,r.kept.length&&`你們改過所以沒有蓋掉：${r.kept.map(E).join('、')}。`,r.redo.length&&`<b>原稿改過，草稿照原稿重做了：${r.redo.map(E).join('、')}。</b>只在網站上改過的內容不會帶過去，上架前請打開看和架上哪裡不同。`,r.odd.length&&`<b>有和弦行沒讀到，變成歌詞了：${r.odd.map(E).join('、')}。</b>`,r.skip&&`「未編排譜」裡的 ${r.skip} 個檔案沒有匯入。`,r.other.length&&`不是 Google 文件，沒有匯入：${r.other.map(E).join('、')}。`,r.failed.length&&`沒讀到，再匯入一次就會補上：${r.failed.map(E).join('、')}。`].filter(Boolean).join('<br>'))}
  catch(e){console.error(e);if(e.why=='scope')st.dropToken?.();back=link;pr(e.message=='link'?'看不懂這個連結，請貼 Google 雲端的資料夾或文件連結。':e.message=='account'?'請選同一個 Google 帳號。':e.why=='api'?'Google Drive API 還沒啟用。啟用後等幾分鐘再匯入。':e.why=='scope'?'沒有拿到讀取雲端的權限。請再按一次匯入，並在 Google 視窗勾選「查看雲端硬碟檔案」。':e.why=='share'?`${E(me.email)} 打不開這個連結，請確認資料夾有共用給這個帳號。`:e.status==403?'Google 拒絕讀取這個資料夾（403），請把這個畫面截圖。':/popup/.test(e.code)?'Google 視窗被關掉了，請再按一次匯入。':'匯入沒有完成，請再試一次。')}
  finally{runImport.busy=false;if(view=='edit'){edit();if(back)$('lk').value=back}else relist()}}}
function edit(){importer();app.innerHTML=`<main class="in two list"><div class="lt">${left()}</div><div class="rt none"><p>從左邊選一首歌來核對或修改。</p></div></main>`;bindLeft()}

function draft(id){if(!work||work.id!=id){const d=drafts.find(x=>x.id==id);if(!d){app.innerHTML=head('找不到這首歌','可能已經上架或刪除。','#edit');shell();return}work={...d,unsure:[...(d.unsure||[])],undo:[],dirty:false,raw:false,pick:null}}
 const w=work,orig=w.src&&!st.demo?`<a class="tx" target="_blank" rel="noopener" href="https://docs.google.com/document/d/${E(w.src)}/edit">對照原稿</a>`:'',home=live(id)?`<a class="tx" href="#s/${E(id)}">回到歌譜</a>`:'',F=[['title','歌名'],['en','英文歌名'],['group','團體'],['album','專輯'],['key','Key'],['bpm','BPM'],['time','拍號'],['yt','YouTube 連結']],swap=()=>issues(w).includes('Key 和 BPM 填反');
 importer();nv.back=from==id&&live(id)?'#s/'+id:'#edit';nv.song=[w.title,keyOf(w.key,0)];shell();
 app.innerHTML=`<main class="in two"><div class="lt">${left(id)}</div><div class="rt"><div class="eh"><div class="st"><b class="k">${E(keyOf(w.key,0))}</b><h1>${E(w.title)}</h1></div><div class="bar"><span id="msg" role="status"></span>${home}${orig}<button id="rw" class="tx"></button><button id="ud" class="tx">復原</button><button id="rm" class="tx">刪除</button><button id="sv">儲存</button><button id="ok" class="main">核對完成</button></div></div>
 <div class="fr"><p id="fl"></p>${home}${orig}</div><div class="fields">${F.map(([k,l])=>`<label>${l}<input data-k="${k}" value="${E(w[k])}"${k=='group'||k=='album'?` list="l-${k}"`:''}></label>`).join('')}${['group','album'].map(k=>`<datalist id="l-${k}">${[...new Set([...songs,...drafts].map(s=>s[k]))].filter(Boolean).map(v=>`<option value="${E(v)}">`).join('')}</datalist>`).join('')}</div>
 <div id="wn"></div><p class="note" id="tip"></p><div class="paper"><div id="sheet" class="ed"></div><textarea id="tx" hidden spellcheck="false" aria-label="歌譜文字"></textarea></div></div></main>`;bindLeft(id);
 const push=()=>{w.undo.push([w.text,[...w.unsure]]);w.dirty=true;w.ok=false};
 const draw=()=>{$('sheet').style.setProperty('--fs',fs+'px');$('sheet').hidden=w.raw;$('tx').hidden=!w.raw;if(w.raw&&$('tx').value!=w.text)$('tx').value=w.text;if(!w.raw)$('sheet').innerHTML=sheet(w,0,{unsure:new Set(w.unsure),pick:w.pick});
  $('rw').textContent=w.raw?'回到歌譜':'改文字';$('ud').disabled=!w.undo.length;$('msg').textContent=w.dirty?'有修改還沒儲存':'';
  $('tip').textContent=w.raw?'[C] 放在換和弦的字前面，# 開頭是段落名稱，| 是小節。':w.pick?'點要換和弦的字，和弦就會移過去。再點一次同一個和弦可以改名或刪除。':'點和弦再點字可以移動；直接點字可以加和弦。黃色底是落點剛好在兩個字中間，請對一下原稿。'+(innerWidth>=720&&$('sheet').querySelector('.au')?' ↳ 是網站自動分的行，原稿在同一行，不會改到存起來的歌詞。':'');
  warn();
  const f=flags({...w,id});$('fl').innerHTML=f.map(x=>`<small class="w">${E(x)}</small>`).join(' ')+(swap()?' <button id="sw">對調 Key 和 BPM</button>':'');if($('sw'))$('sw').onclick=()=>{[w.key,w.bpm]=[w.bpm,w.key];w.dirty=true;w.ok=false;for(const k of['key','bpm'])app.querySelector(`[data-k=${k}]`).value=w[k];draw()}};
 // what an import could not carry over; it follows the text while someone fixes it
 const warn=()=>{const L=w.text.split('\n'),o=oddLines(w.text),r=redo(w),li=a=>`<ul class="wl">${a.map(x=>`<li>${x}</li>`).join('')}</ul>`,v=r&&[...r.fields.map(f=>`${f.name}：${E(f.was)}`),...r.lines.map(E)];
  const h=(r?`<div class="note"><p><b>原稿改過，這份草稿是照原稿重做的。</b>下面是架上有、這份沒有的內容。如果是之前在網站上改的，請補回來再上架。</p>${li(v.slice(0,6))}${v.length>6?`<details><summary>還有 ${v.length-6} 處</summary>${li(v.slice(6))}</details>`:''}</div>`:'')
   +(o.length?`<div class="note"><p><b>這幾行像是和弦，但被當成歌詞了。</b>和弦行不能有 x2、N.C.、中文、小寫或全形字。請在 Google 文件改好再匯入，或按「改文字」刪掉這行，把和弦寫成 [G] 放在要換的字前面。</p>${li(o.map(i=>E(L[i])))}</div>`:'');if($('wn').dataset.h!=h){$('wn').dataset.h=h;$('wn').innerHTML=h}};
 const change=(l,f)=>{const L=w.text.split('\n'),o=parseLine(L[l]);push();f(o);o.c.sort((a,b)=>a[0]-b[0]);L[l]=joinLine(o);w.text=L.join('\n');w.unsure=w.unsure.filter(u=>+u.split(':')[0]!=l);w.pick=null;draw()};
 const name=async old=>{const r=await ask(`<label>和弦<input name="c" value="${E(old||'')}" autocomplete="off" autocapitalize="characters" placeholder="例如 G/B"></label><p class="err" hidden>看不懂這個和弦，請再檢查一次。</p><div class="acts">${old?'<button value="x">刪除</button>':''}<button value="" formnovalidate>取消</button><button class="main" value="y">確定</button></div>`,d=>{const i=d.querySelector('input'),y=d.querySelector('[value=y]');y.onclick=e=>{const v=i.value.trim();if(splitChords(v)?.length!==1){e.preventDefault();d.querySelector('.err').hidden=false}};i.onkeydown=e=>{if(e.key=='Enter'&&!e.isComposing){e.preventDefault();y.click()}};setTimeout(()=>i.focus())});return r&&{del:r.v=='x',c:String(r.f.get('c')).trim()}};
 $('sheet').onclick=async e=>{const c=e.target.closest('.c');if(!c)return;const l=+c.dataset.l,p=+c.dataset.p,i=e.target.closest('i');
  if(i){const id=l+':'+i.dataset.q;if(w.pick!=id){w.pick=id;return draw()}
   const j=+i.dataset.q,r=await name(parseLine(w.text.split('\n')[l]).c[j][1]);if(!r){w.pick=null;return draw()}return change(l,o=>r.del?o.c.splice(j,1):o.c[j][1]=r.c)}
  if(w.pick){const [pl,j]=w.pick.split(':').map(Number);if(pl!=l){say('和弦只能在同一行裡移動。');return}return change(l,o=>{const [x]=o.c.splice(j,1);o.c.push([p,x[1]])})}
  const r=await name();if(r&&r.c)change(l,o=>o.c.push([p,r.c]))};
 $('tx').oninput=e=>{if(!w.typing){w.typing=true;push()}w.text=e.target.value;w.unsure=[];w.dirty=true;w.ok=false;warn();$('msg').textContent='有修改還沒儲存';$('ud').disabled=false};
 $('rw').onclick=()=>{w.raw=!w.raw;w.typing=false;w.pick=null;draw()};$('ud').onclick=()=>{const u=w.undo.pop();if(u){[w.text,w.unsure]=u;w.typing=false;w.dirty=true;w.pick=null;draw()}};
 app.querySelectorAll('[data-k]').forEach(i=>i.oninput=()=>{let v=i.value.trim();if(i.dataset.k=='yt')v=(v.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)||v.match(/^([\w-]{11})$/)||['',''])[1];w[i.dataset.k]=v;w.dirty=true;w.ok=false;draw()});
 const save=async(ok,force)=>{if(!w.title){say('請先填歌名。');return false}const {undo,dirty,raw,pick,typing,...d}=w;let r;try{r=await guard(()=>st.saveDraft({...d,group:d.group||'未分類',ok,edited:w.edited||w.dirty,unsure:ok?[]:d.unsure},force?{}:{base:w.at}))}
   catch(e){const a=await ask(`<p>${e.by?E(e.by):'有人'}在你打開之後改過這首歌。要怎麼處理？</p><div class="acts"><button value="">先不存</button><button value="t">看他的版本</button><button class="main" value="m">用我的蓋掉</button></div>`);if(a?.v=='m')return save(ok,true);if(a?.v=='t'){work=null;route()}return false}
   if(r){w.dirty=false;w.ok=ok;if(r!==true)w.at=r}return r};
 $('sv').onclick=async()=>{if(await save(false)){say(live(id)?'已儲存，還沒公開。改好後按「核對完成」再上架。':'已儲存');draw()}};
 $('ok').onclick=async()=>{const b=issues(w).filter(x=>x=='缺和弦'||x=='Key 和 BPM 填反');if(b.length)return say('要先處理：'+b.join('、'));const L=sorted(drafts),k=L.findIndex(d=>d.id==id),n=[...L.slice(k+1),...L.slice(0,k)].find(d=>stat(d)=='待核對');if(await save(true)){work=null;if(from==id&&live(id)){say(can('admin')?'已核對，按「上架這首」就會公開':'已核對，等管理員上架');location.hash='s/'+id;return}say(n?'已核對，換下一首':'全部核對完了');location.hash=n?'d/'+n.id:'edit'}};
 $('rm').onclick=async()=>{if(await sure(live(id)?`放棄「${w.title}」的修改？架上的版本不會變。`:`刪除「${w.title}」？刪掉後無法復原，但可以從雲端重新匯入。`,live(id)?'放棄修改':'刪除')&&await guard(()=>st.deleteDraft(id))){const b=from==id&&live(id);work=null;location.hash=b?'s/'+id:'edit'}};draw()}

function memberPage(){const H=head('成員','有連結的人不用登入就能看和下載。編輯可以匯入和修改；管理員還可以上架和管理成員。','#');shell();app.innerHTML=H+`<main class="in"><form id="add" class="card"><h2>加入成員</h2><div class="line"><input id="em" type="email" required aria-label="Google 帳號的 Email" placeholder="Google 帳號的 Email"><input id="nm" placeholder="姓名" aria-label="姓名"><select id="rl" aria-label="權限">${Object.entries(ROLE).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="main">加入</button></div></form><div id="list"><ul class="one">${members.filter(m=>ROLE[m.role]).sort((a,b)=>cmp(a.name||a.id,b.name||b.id)).map(m=>`<li><div><span><span class="t">${E(m.name||m.id)}</span><em>${E(m.id)}</em></span><span class="tags"><select data-m="${E(m.id)}" aria-label="${E(m.name||m.id)} 的權限"${m.id==me.email?' disabled':''}>${Object.entries(ROLE).map(([k,v])=>`<option value="${k}"${m.role==k?' selected':''}>${v}</option>`).join('')}</select>${m.id==me.email?'':`<button data-x="${E(m.id)}">移除</button>`}</span></div></li>`).join('')}</ul></div><p class="note">如果沒登入的人看到的歌跟這裡不一樣，按一下就會重新整理。</p><button id="rb">更新公開歌譜</button></main>`;
 $('rb').onclick=async e=>{e.target.disabled=true;let r;await guard(async()=>r=await st.rebuild());setTimeout(()=>e.target.disabled=false,r?6e4:0);if(r)say(r.n?`公開歌譜更新好了，共 ${r.songs} 首`:`公開歌譜已經是最新的，共 ${r.songs} 首`)};
 $('add').onsubmit=async e=>{e.preventDefault();const m=$('em').value.trim().toLowerCase();if(await guard(()=>st.setMember(m,$('rl').value,$('nm').value.trim())))say('已加入')};
 app.querySelectorAll('[data-m]').forEach(s=>s.onchange=async()=>{const m=members.find(x=>x.id==s.dataset.m);if(await guard(()=>st.setMember(m.id,s.value,m.name||'')))say('權限已更新');else memberPage()});
 app.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{if(await sure(`移除 ${b.dataset.x}？他就不能再編輯了，還是可以看歌譜。`,'移除'))guard(()=>st.removeMember(b.dataset.x))})}

// unpublished songs are only read once someone opens the edit page
let dWait=[];const needDrafts=()=>new Promise(y=>{if(dReady)return y();dWait.push(y);if(dSub)return;dSub=true;subs.push(st.watchDrafts(d=>{drafts=d;dReady=true;dWait.splice(0).forEach(f=>f());refresh()},e=>{console.error(e);say('資料沒有載入成功，請重新整理。')}))});
let prev='';
function route(ev){
 tongue();const h=decodeURIComponent(location.hash.slice(1)),[a,...r]=h.split('/'),id=r.join('/');
 if(!songs){view=a?'none':'home';document.body.dataset.v=view;paint();if(a){app.innerHTML=head(cfg.siteName,'載入中…');shell()}else home();return}
 // only the edit pages ask for an account; everything else is open to anyone with the link
 if(!me?.role&&['edit','d','members'].includes(a)){view='login';document.body.dataset.v=view;paint();app.innerHTML=me?head(me.error?'連不上資料庫':'沒有編輯權限',me.error?'請檢查網路後重新整理。':`請管理員把 ${E(me.email)} 加入成員。看歌譜不用登入。`,'#'):head('編輯登入','編輯和管理員請用登記的 Google 帳號登入。看歌譜不用登入。','#')+'<main class="in"><p><button id="in2" class="main">用 Google 登入</button></p></main>';shell();if($('in2'))$('in2').onclick=signIn;prev=h;script();return}
 if(ev=='nav'&&work&&work.dirty&&h!='d/'+work.id){const w=work;history.replaceState(null,'','#d/'+w.id);sure('修改還沒儲存，要離開嗎？','不儲存，離開').then(y=>{if(y){work=null;location.hash=h;if(!h)route('nav')}});return}
 if(a!='d')work=null;if(h!='d/'+from)from='';if(view=='home'&&a)scroll=scrollY;const key=a=='s'||a=='p'?id:h;if(key!=pk){step=0;pk=key}
 const want=a=='s'?'song':a=='p'?'stage':a=='d'&&can('editor')?'draft':a=='edit'&&can('editor')?'edit':a=='members'&&can('admin')?'members':'home';view=want;document.body.dataset.v=want;paint();
 if((want=='edit'||want=='draft')&&!dReady){app.innerHTML=head('匯入與編輯','載入中…','#');shell();prev=h;needDrafts();return}
 ({song:()=>song(id,ev),stage:()=>stage(id),draft:()=>draft(id),edit,members:memberPage,home})[want]();script();oneLine();
 document.title=zh((want=='song'||want=='stage')&&songs.find(s=>s.id==id)?.title||cfg.siteName);if(h!=prev)scrollTo(0,want=='home'?scroll:0);prev=h;awake()}
// Live updates must not wipe what someone is typing.
const refresh=()=>{shell();if($('dlg').open||view=='draft'&&work||view=='edit'&&document.activeElement?.id=='lk')relist();if($('dlg').open)return;if(view=='draft'&&work)return;if(view=='stage'){return route()}if(view=='edit'&&(runImport.busy||document.activeElement?.id=='lk'))return;if(view=='members'&&['em','nm'].includes(document.activeElement?.id)&&document.activeElement.value)return;if(['home','song'].includes(view)&&document.activeElement?.id=='q'&&songs&&sig[0]){sig[0]=songs;list();return}route()};
// A tab left open must not go on with old code: look for a newer version every 10 minutes and when the tab comes back.
async function fresh(){if(!BUILD)return;try{const n=(await (await fetch('version.json?'+Date.now(),{cache:'no-store'})).json()).build;if(!(n>BUILD))return;
  let tried=0;try{tried=+sessionStorage.getItem('rl')}catch(e){}
  if(work?.dirty||runImport.busy||$('dlg').open){bar('網站有新版本。先把手上的存好，再重新整理。');return}
  if(tried==n)return st.stop('stale');try{sessionStorage.setItem('rl',n)}catch(e){return st.stop('stale')}location.reload()}catch(e){}}
// chord widths are measured, so measure again once the real font is there
Promise.all([document.fonts?.load('500 20px Jost','G'),document.fonts?.load('500 20px GenWan','a')]).then(()=>['song','stage'].includes(view)&&refresh()).catch(()=>{});
setInterval(fresh,6e5);document.addEventListener('visibilitychange',()=>document.hidden||fresh());
addEventListener('offline',()=>bar('現在沒有網路，修改會存不進去。'));addEventListener('online',()=>bar(''));
(async()=>{st=cfg.firebase?(await import('./store-firebase.js')).firebaseStore(cfg.firebase):demoStore();st=safeStore(st,{build:BUILD,look:(c,id)=>(c=='songs'?songs:drafts)?.find(x=>x.id==id),onStop:w=>bar(STOP[w])});$('demo').hidden=!st.demo;
 st.onUser(u=>{subs.forEach(f=>f());subs=[];me=u;songs=null;drafts=[];dReady=dSub=false;members=[];work=null;route();if(u&&!u.role)say(u.error?'連不上資料庫，請檢查網路後重新整理。':'這個帳號沒有編輯權限，可以繼續看歌譜。');const err=e=>{console.error(e);say('資料沒有載入成功，請重新整理。')};
  subs.push((u?.role?st.watchSongs:st.watchPublic)(s=>{songs=s;refresh()},err));if(can('admin'))subs.push(st.watchMembers(m=>{members=m;refresh()},err))});
 addEventListener('hashchange',()=>route('nav'));addEventListener('beforeunload',e=>{if(work?.dirty)e.preventDefault()});
 if(self.claude?.use)claude.use('downloads').then(x=>files=x).catch(()=>{})})();
