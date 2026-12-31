// Where long lyric lines break. Pieces: text and the spaces after it; a CJK character is 1 wide, a Latin letter or space .5
import {breaks} from '../src/flow.js';import assert from 'assert';
const wid=s=>[...s].reduce((a,c)=>a+(c>'\u2e7f'?1:.5),0),cut=(l,max)=>{const t=[...l.matchAll(/(\S+)( *)/g)].map(m=>({s:m[1],w:wid(m[1]),n:m[2].length,g:m[2].length*.25}));const b=new Set(breaks(t,max));return t.map((p,i)=>(b.has(i)?'/':'')+p.s).join(' ').replace(/ \//g,'/')};
const is=(l,max,r)=>assert.equal(cut(l,max),r);
is('Hey Ho 領受主恩惠  Hey Ho 我要跳舞  到永遠',18,'Hey Ho 領受主恩惠/Hey Ho 我要跳舞 到永遠');
is('Hey Ho 領受主恩惠  Hey Ho 我要跳舞  到永遠',40,'Hey Ho 領受主恩惠 Hey Ho 我要跳舞 到永遠');
is('謝謝祢 擦乾我的眼   淚  挪去後悔 釋放我的纏累',18,'謝謝祢 擦乾我的眼 淚/挪去後悔 釋放我的纏累');
is('Wey hay yo hay yan  Wey hay yo hay yan  Wey hay yo hay yan',12,'Wey hay yo hay yan/Wey hay yo hay yan/Wey hay yo hay yan');
is('站立 在君王的榮耀裡 祢就在這裡  釋放我的心',18,'站立 在君王的榮耀裡/祢就在這裡 釋放我的心');
console.log('done');
