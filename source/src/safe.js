// Guards around every write. Nothing in this site writes by itself; these stop an outdated tab,
// two people on one song, and any future loop.
const HOLD=['at','by','b','ok'];
const key=o=>JSON.stringify(Object.keys(o).filter(k=>!HOLD.includes(k)).sort().map(k=>[k,o[k]]));
const err=(code,more)=>Object.assign(Error(code),{code,...more});
export const same=(a,b)=>!!a&&!!b&&key(a)===key(b)&&!!a.ok===!!b.ok;
export function safeStore(st,{build,look,onStop,wait=15000,now=Date.now}){let stopped='';const seen=new Map,times=[];
 const stop=why=>{if(!stopped){stopped=why;onStop(why)}};
 const allow=(d,live)=>{if(stopped)throw err(stopped);if(live?.b>build){stop('stale');throw err('stale')}
  const t=now(),k=d.id+key(d)+!!d.ok,a=(seen.get(k)||[]).filter(x=>t-x<6e5);a.push(t);seen.set(k,a);if(a.length>4){stop('loop');throw err('loop')}// one record put back to the same content again and again
  while(times.length&&t-times[0]>6e5)times.shift();times.push(t);if(times.length>3000){stop('many');throw err('many')}};
 const net=p=>{if(navigator.onLine===false)throw err('offline');let h;return Promise.race([p(),new Promise((_,n)=>{h=setTimeout(()=>n(err('slow')),wait)})]).finally(()=>clearTimeout(h))};
 const stamp=d=>({...d,b:build});
 return{...st,stop,
  async saveDraft(d,opt){const live=look('drafts',d.id);if(same(live,d))return live.at;allow(d,live);return net(()=>st.saveDraft(stamp(d),opt))},
  async publish(l){l.forEach(d=>allow({...d,ok:'live'},look('songs',d.id)));return net(()=>st.publish(l.map(stamp)))},
  async unpublish(d){allow({...d,ok:'off'},look('songs',d.id));return net(()=>st.unpublish(stamp(d)))},
  rebuild:()=>net(()=>st.rebuild()),
  deleteDraft:id=>net(()=>st.deleteDraft(id)),setMember:(...a)=>net(()=>st.setMember(...a)),removeMember:a=>net(()=>st.removeMember(a))}}
