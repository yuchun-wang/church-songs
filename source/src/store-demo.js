import {slim} from './pub.js';
// Trial mode: nothing leaves the browser. The songs below were written for this demo.
const T=(title,en,key,bpm,group,album,text)=>({title,en,artist:'試用範例',key,bpm,time:'4/4',group,album,yt:'',text});
const A=[
 {id:'demo-1',unsure:['3:1'],...T('清晨的光','Morning Light','G','72','試用樂團','第一張專輯','#Intro\n| G - - - | C - - - |\n#Verse\n[G]窗外的天色[C]慢慢亮了  [G]我把昨天[D]輕輕放下\n[Em]新的一天[C]從安靜開始  [Am]心裡只有[D]感謝\n#Chorus\n[G]清晨的光[D/F#]照進來  [Em]照在每個[C]角落\n[G]我抬起頭[D]向前走  [C]不再害[D]怕[G]')},
 {id:'demo-2',...T('同坐一桌','One Table','D','96','試用樂團','第一張專輯','#Verse\n[D]遠方來的[A/C#]朋友  [Bm]請進來坐[G]下\n[D]桌上有熱[A]湯  也有[G]說不完的[A]話\n#Chorus\n我們[D]同坐一[F#m]桌  [G]分享一塊[A]餅\n[D]笑聲留在[Bm]屋裡  [Em]彼此[A]記[D]念')}];
const dw=.278*12,doc=(head,rows)=>'<style>.c1{font-weight:700;font-size:12pt;font-family:"Arial"}.c2{font-weight:400;font-size:12.5pt;font-family:"Roboto"}</style>'+head.map(h=>`<p><span>${h}</span></p>`).join('')+rows.map(r=>{
  if(!/\[/.test(r))return `<p><span class="c2">${r}</span></p>`;let x=0,cx=0,c='',t='';for(const m of r.matchAll(/\[([^\]]+)\]|(.)/gu)){if(m[1]){while(cx+dw/2<x){c+=' ';cx+=dw}c+=m[1];cx+=m[1].length*7.4}else{t+=m[2];x+=m[2]==' '?3.1:12.5}}
  return `<p><span class="c1">${c.replace(/ /g,'&nbsp;')}</span></p><p><span class="c2">${t}</span></p>`}).join('');
const FILES={'demo-file-000001':['路的盡頭',doc(['Original Key:E','BPM:68','Time:4/4','路的盡頭 / Where the Road Ends','試用範例'],['Verse','[E]這條路[B]走了很久  [C#m]鞋底沾滿[A]塵土','[E]遠遠看見[B]一盞燈  [A]有人[B]等我','Chorus','[E]路的盡頭[G#m]是家  [A]門一直[B]開著'])],
 'demo-file-000002':['海邊的早晨',doc(['Original Key:70','BPM:C','Time:4/4','海邊的早晨 / By the Sea','試用範例'],['Verse','[C]浪花一層[G]一層  [Am]推向沙[F]灘','[C]我聽見風[G]在說  [F]不要[G]著[C]急'])],
 'demo-file-000003':['還沒有和弦的歌',doc(['Original Key:F','BPM:80','Time:4/4','還沒有和弦的歌','試用範例'],['Verse','這一首只有歌詞','等同工把和弦補上來'])]};
export function demoStore(){let role='admin',user=null,ucb=()=>{};const S={songs:A.map(x=>({...x})),drafts:[],members:[{id:'editor@example.com',name:'範例編輯',role:'editor'}]},L={songs:[],drafts:[],members:[]};
 const fire=c=>L[c].forEach(f=>f(S[c].map(x=>({...x})))),w=c=>cb=>{L[c].push(cb);cb(S[c].map(x=>({...x})));return()=>L[c]=L[c].filter(f=>f!=cb)};
 const put=(c,x)=>{S[c]=[...S[c].filter(y=>y.id!=x.id),{...x,at:Date.now()+Math.random(),by:'demo'}]},del=(c,id)=>{S[c]=S[c].filter(y=>y.id!=id)};
 const login=()=>{user={email:'demo@example.com',name:'試用者',role};ucb(user)};
 return globalThis.__demo={demo:true,S,onUser(cb){ucb=cb;login()},signIn:async()=>login(),signOut:async()=>{user=null;ucb(null)},setRole(r){role=r||'admin';if(r)login();else{user=null;ucb(null)}},
  watchSongs:w('songs'),watchPublic:cb=>w('songs')(l=>cb(l.map(slim))),async rebuild(){return{n:0,songs:S.songs.length}},watchDrafts:w('drafts'),watchMembers:w('members'),
  async saveDraft(d,{base}={}){const o=S.drafts.find(x=>x.id==d.id);if(base!==undefined&&o?.at!==base)throw Object.assign(Error('conflict'),{code:'conflict',by:o?.by});put('drafts',d);const at=S.drafts.find(x=>x.id==d.id).at;fire('drafts');return at},
  async publish(l){for(const {ok,edited,...s} of l){put('songs',s);del('drafts',s.id)}fire('songs');fire('drafts')},
  async unpublish(s){put('drafts',{...s,ok:false,edited:true});del('songs',s.id);fire('songs');fire('drafts')},
  async deleteDraft(id){del('drafts',id);fire('drafts')},
  async setMember(id,role,name){put('members',{id,role,name});fire('members')},async removeMember(id){del('members',id);fire('members')},
  async drive(){return {async list(){return Object.entries(FILES).map(([id,[name]])=>({id,name,path:['譜','海邊樂團','第二張專輯'],doc:true,mod:'1'})).concat({id:'x',name:'掃描檔.pdf',path:[],doc:false})},async html(id){await new Promise(r=>setTimeout(r,250));return FILES[id][1]}}}}}
