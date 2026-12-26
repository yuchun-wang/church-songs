import {safeStore} from '../src/safe.js';globalThis.navigator??={};
const mk=(build,live={})=>{const w=[],s=[];const st=safeStore({saveDraft:async d=>{w.push(d);live[d.id]=d;return 1},publish:async l=>{w.push(...l)},unpublish:async()=>{}},{build,look:(c,id)=>c=='drafts'?live[id]:null,onStop:x=>s.push(x)});return{st,w,s,live}};
const tr=async p=>{try{await p;return 'ok'}catch(e){return e.code}};const T=(n,v)=>console.log(v?'PASS':'FAIL',n);
{const a=mk(5);for(let i=0;i<791;i++)await a.st.saveDraft({id:'s'+i,text:'x',ok:true});await a.st.publish(Array.from({length:264},(_,i)=>({id:'s'+i,text:'x'})));T('大量匯入加上架不誤觸',!a.s.length&&a.w.length==1055)}
{const a=mk(5);await a.st.saveDraft({id:'a',text:'1'});await a.st.saveDraft({id:'a',text:'1',at:9});T('內容沒變不寫',a.w.length==1)}
{const live={},a=mk(5,live),b=mk(5,live);let n=0;for(;n<100;n++){if(await tr(a.st.saveDraft({id:'a',text:'A'}))!='ok')break;if(await tr(b.st.saveDraft({id:'a',text:'B'}))!='ok')break}T('兩個分頁互蓋會停 ('+(a.w.length+b.w.length)+' 次)',a.s[0]=='loop'&&n<6)}
{const live={},n=mk(9,live),o=mk(5,live);await n.st.saveDraft({id:'a',text:'new'});T('舊分頁不能蓋新版寫的',await tr(o.st.saveDraft({id:'a',text:'old'}))=='stale'&&live.a.text=='new'&&await tr(o.st.saveDraft({id:'z',text:'q'}))=='stale')}
{const a=mk(5);let r='';for(let i=0;i<3100&&!a.s.length;i++)r=await tr(a.st.saveDraft({id:'x'+i,text:'x'}));T('總量上限',r=='many')}
