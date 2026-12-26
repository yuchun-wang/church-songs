import {runImport} from '../src/drive.js';import {importHtml} from '../src/convert.js';import {importHtml as v2} from '../src/convert-v2.js';
const sp=k=>'&nbsp;'.repeat(k),doc=(k)=>`<style>.c1{font-size:12pt;font-family:"Arial";font-weight:700}.c2{font-size:12.5pt;font-family:"Roboto"}</style><p><span>Original Key:C</span></p><p><span>歌</span></p><p><span>Verse</span></p><p><span class="c1">A${sp(k)}C#m</span></p><p><span class="c2">一二三四五六七八</span></p>`;
const run=async(old,k)=>{let out=null;const r=await runImport({link:'x',known:()=>old,save:async s=>out=s,progress(){},drive:{list:async()=>[{id:'a',name:'歌',path:['譜','團'],doc:true,mod:'1'}],html:async()=>doc(k)}});return[r,out]};
let k=8;while(v2(doc(k),'歌').text===importHtml(doc(k),'歌').text)k++;console.log(k,v2(doc(k),'歌').text.split('\n').at(-1),'→',importHtml(doc(k),'歌').text.split('\n').at(-1));
const o={...v2(doc(k),'歌'),mod:'1',v:2,group:'g',album:'a',bpm:'88'};
let [r,s]=await run(o,k);console.log('untouched → updated, bpm kept',r.updated==1&&s.bpm=='88'&&s.text!==o.text);
[r,s]=await run({...o,text:o.text.replace('[C#m]','')+'[C#m]'},k);console.log('hand-moved → kept',r.kept.length==1&&!s);
[r,s]=await run({...importHtml(doc(k),'歌'),mod:'1',v:5},k);console.log('current → same',r.same==1&&!s);
[r,s]=await run({...o,mod:'0'},k);console.log('doc changed → review',r.updated==1&&s.ok===false);

import {importHtml as v4} from '../src/convert-v4.js';
// phrase end: A, then a chord starting on the right part of the last character, and one behind it
const d2=`<style>.c1{font-size:12pt;font-family:"Arial";font-weight:700}.c2{font-size:12.5pt;font-family:"Roboto"}</style><p><span>Verse</span></p><p><span class="c1">A${sp(26)}Em7 A7</span></p><p><span class="c2">一二三四五六七八</span></p><p><span class="c1">G</span></p><p><span class="c2">一二</span></p>`;
const run2=async old=>{let out=null;const r=await runImport({link:'x',known:()=>old,save:async s=>out=s,progress(){},drive:{list:async()=>[{id:'a',name:'歌',path:['譜','團'],doc:true,mod:'1'}],html:async()=>d2}});return[r,out]};
const w=v4(d2,'歌');console.log(w.text.split('\n')[1],'→',importHtml(d2,'歌').text.split('\n')[1]);
[r,s]=await run2({...w,mod:'1',v:4,group:'g',album:'a',unsure:[],text:w.text.replace('[G]一二','一[G]二')});
console.log('v4 shelf song: end chord moved, hand edit kept, stays approved',s.ok===true&&s.text.includes('一[G]二')&&s.text!==w.text&&s.text.includes('八[Em7]'),JSON.stringify(r));
