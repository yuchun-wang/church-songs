import {importHtml,issues,VERSION} from './convert.js';
import {checked,untouched} from './checked.js';
import {ask} from './reviewed.js';
import {oddLines,redone} from './warn.js';
import {importHtml as importV2} from './convert-v2.js';
import {importHtml as importV4} from './convert-v4.js';
const ROOT='譜',SKIP=/未編排/;
const API='https://www.googleapis.com/drive/v3/files',ALL='supportsAllDrives=true&includeItemsFromAllDrives=true';
export const idOf=u=>(u.match(/\/(?:folders|d)\/([\w-]{15,})/)||u.match(/[?&]id=([\w-]{15,})/)||u.match(/^([\w-]{15,})$/)||[])[1];
const call=async(url,tok)=>{for(let a=0;;a++){const r=await fetch(url,{headers:{Authorization:'Bearer '+tok}});if(r.ok)return r;
  if((r.status==429||r.status>=500||r.status==403&&/rate/i.test(await r.clone().text()))&&a<5){await new Promise(y=>setTimeout(y,800*2**a));continue}
  const b=await r.text();
  throw Object.assign(Error('drive '+r.status+' '+b.slice(0,300)),{status:r.status,why:/accessNotConfigured|SERVICE_DISABLED|has not been used in project/.test(b)?'api':/insufficient|SCOPE/i.test(b)||r.status==401?'scope':r.status==404?'share':''})}};
export const google=tok=>({
 async list(link,note){const root=idOf(link);if(!root)throw Error('link');const F='id,name,mimeType,modifiedTime,shortcutDetails,parents';
  const top=await (await call(`${API}/${root}?fields=${F}&supportsAllDrives=true`,tok)).json(),out=[],seen=new Set;
  const walk=async(f,path)=>{let id=f.id,mt=f.mimeType;if(f.shortcutDetails){id=f.shortcutDetails.targetId;mt=f.shortcutDetails.targetMimeType}
   if(seen.has(id))return;seen.add(id);
   if(mt!='application/vnd.google-apps.folder'){out.push({id,name:f.name,path,doc:mt=='application/vnd.google-apps.document',mod:f.modifiedTime});note?.(out.length);return}
   let pg='';const kids=[];do{const j=await (await call(`${API}?q=${encodeURIComponent(`'${id}' in parents and trashed=false`)}&fields=nextPageToken,files(${F})&pageSize=1000&orderBy=name_natural&${ALL}${pg&&'&pageToken='+pg}`,tok)).json();kids.push(...j.files);pg=j.nextPageToken||''}while(pg);
   for(const c of kids)await walk(c,[...path,f.name])};
  // a link to one album still gets its 團體: climb to the 譜 folder when it is reachable
  let up=[],cur=top;for(let i=0;i<4&&cur.name!=ROOT&&cur.parents?.[0];i++){try{cur=await (await call(`${API}/${cur.parents[0]}?fields=id,name,parents&supportsAllDrives=true`,tok)).json()}catch(e){break}up.unshift(cur.name)}
  await walk(top,cur.name==ROOT?up:[]);return out},
 async html(id){return (await call(`${API}/${id}/export?mimeType=text/html`,tok)).text()}});
// Folder names under the pasted folder become 團體 and 專輯.
const place=p=>p.length>1?{group:p[1],album:p.slice(2).join(' / ')}:{group:p[0]||'未分類',album:''};
export async function runImport({drive,link,known,save,progress}){
 const files=await drive.list(link,n=>progress({stage:'list',n})),R={added:0,updated:0,same:0,ready:0,skip:0,kept:[],nochord:0,redo:[],odd:[],failed:[],other:[]};let i=0,done=0;
 const docs=files.filter(f=>f.path.some(p=>SKIP.test(p))?(R.skip++,false):f.doc||(R.other.push(f.name),false));
 const work=async()=>{while(i<docs.length){const f=docs[i++],old=known(f.id);
   if(old&&old.mod===f.mod&&old.v===VERSION)R.same++;else if(old?.edited&&old.draft)R.kept.push(old.title);
   else try{const html=await drive.html(f.id),s=importHtml(html,f.name),was=importV2(html,f.name).text,sameDoc=old&&old.mod===f.mod;
     // Same Doc, read before by version 4: only the lines nobody touched take the new positions; marks and approval stay.
     if(sameDoc&&old.v===4){const a=importV4(html,f.name).text.split('\n'),b=s.text.split('\n'),o=old.text.split('\n');
       if(o.length!==a.length||a.length!==b.length){R.kept.push(old.title);continue}
       const text=o.map((l,k)=>l===a[k]?b[k]:l).join('\n');if(text===old.text){R.same++;continue}
       const {draft,...rest}=old,ok=draft?!!old.ok:true;if(ok)R.ready++;
       await save({...rest,text,v:VERSION,edited:!!old.edited,ok});R.updated++;continue}
     if(untouched(was))s.unsure=ask(f.name,s.unsure);
     if(sameDoc&&old.v>=3&&old.text===s.text)s.unsure=s.unsure.filter(u=>old.unsure?.includes(u));// already confirmed on the site
     if(sameDoc&&old.text!==was&&old.text!==s.text&&!untouched(old.text)){R.kept.push(old.title);continue}// changed by hand on the site
     if(sameDoc&&old.text===s.text&&String(old.unsure||'')===String(s.unsure)){R.same++;continue}
     const has=/\[[A-G]/.test(s.text),ok=has&&checked(was);if(!has)R.nochord++;
     if(ok){R.ready++;if(issues(s).includes('Key 和 BPM 填反'))[s.key,s.bpm]=[s.bpm,s.key]}
     // the Doc did not change, so names, key and BPM corrected on the site stay
     if(sameDoc)for(const k of['title','en','artist','key','bpm','time'])s[k]=old[k]??s[k];
     const d={...s,...(old?{group:old.group,album:old.album,yt:old.yt||''}:{...place(f.path),yt:''}),id:f.id,src:f.id,mod:f.mod||'',v:VERSION,edited:false,ok};await save(d);old?R.updated++:R.added++;
     if(old&&!old.draft&&redone(d,old))R.redo.push(d.title);if(oddLines(d.text).length)R.odd.push(d.title)}
    catch(e){R.failed.push(f.name)}
   finally{progress({stage:'read',n:++done,of:docs.length})}}};
 await Promise.all([work(),work(),work()]);return R}
