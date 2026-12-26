// What visitors read: a copy of the shelf in 8 records, so opening the site costs 8 reads however many songs there are.
// Only these fields are copied. Who edited a song (an email address) never goes in.
export const PACKS=8,FIELDS=['title','en','artist','group','album','key','bpm','time','yt','text'];
export const packOf=id=>{let h=0;for(const c of id)h=(h*31+c.codePointAt(0))%1000003;return h%PACKS};
export const slim=s=>{const o={id:s.id};for(const k of FIELDS)o[k]=s[k]??'';return o};
export const read=d=>{try{return JSON.parse(d?.j||'[]')}catch(e){return[]}};
// same songs in, same text out, whoever builds it
export const pack=l=>({j:JSON.stringify(l.map(slim).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0))});
// add: songs to put in, drop: ids to take out
export const patch=(d,add,drop=[])=>{const ids=new Set([...add.map(s=>s.id),...drop]);return pack([...read(d).filter(s=>!ids.has(s.id)),...add])};
