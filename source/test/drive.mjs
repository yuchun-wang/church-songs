import {google,runImport} from '../src/drive.js';
const D='application/vnd.google-apps.',id=n=>n.padEnd(20,'x');
const N={root:['譜','folder',null],g:['城市團','folder','root'],a:['專輯一','folder','g'],s:['歌','document','a'],lone:['別的資料夾','folder',null],s2:['歌二','document','lone']};
globalThis.fetch=async u=>{u=decodeURIComponent(u);let o;const q=u.match(/'([^']+)' in parents/);const J=k=>({id:id(k),name:N[k][0],mimeType:D+N[k][1],parents:N[k][2]?[id(N[k][2])]:undefined,modifiedTime:'1'});
 const key=x=>Object.keys(N).find(k=>id(k)==x);if(q)o={files:Object.keys(N).filter(k=>N[k][2]==key(q[1])).map(J)};else if(/export/.test(u))return new Response('<p><span>Verse</span></p><p><span>C</span></p><p><span>你好</span></p>');else o=J(key(u.match(/files\/([^?]+)/)[1]));return new Response(JSON.stringify(o))};
for(const k of['root','g','a','s','lone']){const got=[];await runImport({link:'https://x/folders/'+id(k),drive:google('t'),known:()=>null,save:async s=>got.push(s.group+'/'+s.album),progress(){}});console.log(k,got)}
