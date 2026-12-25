import {runImport} from '../src/drive.js';
// a changed or unknown song must go to manual review; swapped key must not be auto-fixed unless checked
const doc=t=>'<p><span>Original Key:70</span></p><p><span>BPM:C</span></p><p><span>歌</span></p><p><span>Verse</span></p><p><span>C</span></p><p><span>'+t+'</span></p>';const got=[];
const r=await runImport({link:'x',known:()=>null,save:async s=>got.push(s),progress(){},drive:{list:async()=>[{id:'a',name:'歌',path:['譜','團'],doc:true},{id:'b',name:'x',path:['譜','未編排譜'],doc:true}],html:async()=>doc('你好')}});
console.log(got.length==1&&got[0].ok===false&&got[0].key==='70'&&r.skip===1?'PASS':'FAIL',r);
