import {phrases,pieces} from './flow.js';
export const E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const SH=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],FL=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'],OD={'E#':5,'B#':0,Cb:11,Fb:4};
const ix=n=>n in OD?OD[n]:Math.max(SH.indexOf(n),FL.indexOf(n)),flat=k=>['F','Bb','Eb','Ab','Db','Dm','Gm','Cm','Fm','Bbm'].includes(k);
const ku=k=>String(k||'').replace(/♭/g,'b').replace(/♯/g,'#').replace(/[Ａ-Ｇ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0)).match(/^([A-G][#b]?)(m?)/);
export const keyOf=(k,n)=>{const m=ku(k);if(!m)return '';if(!(((n%12)+12)%12))return m[0];const i=(ix(m[1])+n+144)%12;return (m[2]?['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B']:['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'])[i]+m[2]};
export const tr=(c,n,k)=>((n%12)+12)%12?c.replace(/[A-G][#b♯♭]?/g,x=>(flat(k)?FL:SH)[(ix(x.replace('♭','b').replace('♯','#'))+n+144)%12]):c;
export const strip=l=>l.replace(/\[[^\]]*\]/g,'');
// "[C]你是" -> {t:'你是', c:[[0,'C']]}
export const parseLine=l=>{const c=[];let t='';for(const m of l.matchAll(/\[([^\]]*)\]|([^\[]+|\[)/g))m[1]!==undefined?c.push([[...t].length,m[1]]):t+=m[2];return{t,c}};
export const joinLine=({t,c})=>{const a=[...t];let s='';for(let i=0;i<=a.length;i++)s+=c.filter(x=>x[0]===i).map(x=>'['+x[1]+']').join('')+(a[i]??'');return s};
export const words=t=>t.split('\n').filter(l=>l[0]!='#'&&l[0]!='|').map(strip).join('\n');
export function parse(text){const S=[{n:'',l:[]}];text.split('\n').forEach((l,i)=>{if(!l.trim())return;
  if(l[0]=='#')S.push({n:l.slice(1).trim().replace(/([a-z])(\d)/i,'$1 $2'),l:[],i});
  else if(l.trim()[0]=='|')S[S.length-1].l.push({i,b:l.split('|').map(x=>x.trim()).filter(Boolean)});
  else S[S.length-1].l.push(/\[/.test(l)?{i,...parseLine(l)}:{i,t:l})});return S.filter(s=>s.n||s.l.length)}
let cx;const W=(t,f)=>{cx??=document.createElement('canvas').getContext('2d');cx.font=f;return cx.measureText(t).width/100};
export const face={text:'GenWan,"Noto Serif TC",serif'};
export const space=()=>W(' ','500 100px '+face.text);
const cw=t=>W(t,'500 82px Jost,Arial,sans-serif'),tw=t=>W(t,'500 100px '+face.text);
// Each chord is centred over its character, like the Doc without its left-aligned look. When two chords would touch, the
// second slides right first, at most until it starts where its character starts (that is where the Doc puts it);
// only then does the character move. A chord in a gap between words is centred over the gap; the gap
// only grows when the chord would cover more than SIDE, or a third of itself, of the characters beside it.
// Room that is still missing is added at the last gap before the character, so a phrase is not pulled apart (lead).
// d: how far the chord's centre is from the centre of what it stands on.
const SIDE=.6;
export function lay(o,n,k,cw,tw,ed){const a=[...o.t],out=[],at=new Set(o.c.map(c=>c[0]));let x=0,end=-1.1;
  const set=(ch,i,c,q,b,mid,most,h)=>{const w=cw(c),want=mid-w/2,free=end+.22,left=Math.max(want,Math.min(free,Math.max(want,most))),pad=Math.max(0,free-left);x+=pad;
   let j=out.length-1,mv=false;while(pad&&ch&&j>=0&&!out[j].c&&out[j].ch.trim())j--;if(pad&&ch&&j>=0&&j<out.length-1&&!out[j].c){mv=true;out[j+1].lead=pad;for(const q of out.slice(j+1))q.x+=pad}
   out.push({ch,i,x,pad:mv?0:pad,c,q,w,b,d:left+pad+w/2-(x+b/2),h});end=left+pad+w;x+=b};
  const put=(ch,i,c,q)=>{if(!c){out.push({ch,i,x,pad:0});x+=tw(ch);return}const b=ch?tw(ch):cw(c);set(ch,i,c,q,b,x+b/2,x)};
  // the gap around position i: from its first space to its last. Several chords in one gap are spread over it.
  const hang=(i,c,q)=>{let s=i,e=i;while(s>0&&!a[s-1].trim())s--;while(e<a.length&&!a[e].trim())e++;
   const L=o.c.filter(z=>z[0]>=s&&z[0]<e).sort((p,r)=>p[0]-r[0]);if(new Set(L.map(z=>z[0])).size<L.length)return put('',i,c,q);
   const W=L.map(z=>cw(tr(z[1],n,k))),m=L.findIndex(z=>z[0]===i),N=L.length,g=tw(a.slice(s,e).join('')),sum=W.reduce((p,r)=>p+r,0)+.22*(N-1),lo=Math.min(SIDE,W[0]/3),hi=Math.min(SIDE,W[N-1]/3),side=s?lo+hi:N>1?hi:9,G=Math.max(g,sum-side);
   const l=x-tw(a.slice(s,i).join(''))-(m?G-g:0),sp=N>1?Math.max(0,G+side-sum)/(N-1):0,first=s?N>1?-lo:(G-W[0])/2:N>1?0:Math.max(0,(G-W[0])/2);
   let at=first;for(let z=0;z<m;z++)at+=W[z]+.22+sp;set('',i,c,q,m?0:G-g,l+at+W[m]/2,l+at,true)};
  for(let i=0;i<=a.length;){const cs=o.c.map((c,q)=>[...c,q]).filter(c=>c[0]===i);
   for(let j=0;j<cs.length-1;j++)put('',i,tr(cs[j][1],n,k),cs[j][2]);
   let ch=a[i]??'';if(cs.length&&ch&&!ed){let j=i+1;if(/[A-Za-z]/.test(ch))while(/[A-Za-z']/.test(a[j]||'')&&!at.has(j))ch+=a[j++]}
   if(cs.length&&!ch.trim()){const c=cs[cs.length-1];(ch&&cs.length==1?hang:(...v)=>put('',...v))(i,tr(c[1],n,k),c[2]);if(ch)put(ch,i)}
   else if(cs.length){const c=cs[cs.length-1];put(ch,i,tr(c[1],n,k),c[2])}
   else if(ch)put(ch,i);
   i+=Math.max(1,[...ch].length)}
  return {g:out,w:Math.max(x,end)}}
// Where the song page puts a phrase on a line of its own (see phrases): the editor shows the same, with a mark, and stores nothing.
const auto=(o,n,k)=>{const t=pieces(lay(o,n,k,cw,tw).g,tw);return new Set(phrases(t).map(i=>t[i].at))};
function row(o,n,k,ed,mark){const {g}=lay(o,n,k,cw,tw,ed),cut=ed?auto(o,n,k):null;let h='',u=false;// a phrase stays together: lines break at the gaps between phrases
  const gap=s=>{if(ed)return;const w=!s.ch&&!s.c||s.ch&&!s.ch.trim();if(w==u)h+=(u=!w)?`<span class="u"${s.lead?` style="margin-left:${s.lead.toFixed(2)}em"`:''}>`:'</span>'};
  for(const s of g){gap(s);if(cut?.delete(s.i))h+='<br class="f"><span class="au" title="網站自動分行，原稿在同一行">↳</span>';const at=ed?` data-l="${o.i}" data-p="${s.i}"`:'';
   if(!s.c){h+=ed&&s.ch.trim()?`<span class="c"${at}${s.lead?` style="margin-left:${s.lead.toFixed(2)}em"`:''}>${E(s.ch)}</span>`:E(s.ch);continue}
   h+=`<span class="c${s.ch?'':s.h?' s g':' s'}"${at} style="margin-left:${s.pad.toFixed(2)}em${s.ch?'':`;width:${s.b.toFixed(2)}em`}"><i${Math.abs(s.d)>.005?` style="left:calc(50% + ${(s.d/.82).toFixed(2)}em)"`:''}${ed?` data-q="${s.q}" class="${ed.unsure.has(o.i+':'+s.q)?'un ':''}${ed.pick==o.i+':'+s.q?'pick':''}"`:mark?.has(o.i+':'+s.q)?' class="un"':''}>${E(s.c)}</i>${s.ch?E(s.ch):'&nbsp;'}</span>`}
  if(u)h+='</span>';
  if(ed)h+=`<span class="c end" data-l="${o.i}" data-p="${[...o.t].length}">＋</span>`;
  return `<div class="row">${h}</div>`}
export function sheet(song,n,ed,mark){const k=keyOf(song.key,n);
  return parse(song.text).map(s=>`<section>${s.n?`<h2>${E(s.n)}</h2>`:''}`+s.l.map(l=>l.b?`<div class="bars">${l.b.map(b=>`<span>${E(tr(b,n,k))}</span>`).join('')}</div>`:l.c||ed?row({c:[],...l},n,k,ed,mark):`<p class="t">${E(l.t)}</p>`).join('')+'</section>').join('')}
