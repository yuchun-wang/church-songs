// A chord belongs to the character whose left edge is nearest. Checked on 11,589 chords: starts cluster at the
// left edge and thin out evenly on both sides, and repeated lines agree best with the split at mid-character.
export const VERSION=5; // raise when a fix changes positions: unedited songs are then read again on the next import
// Turns a Google Docs HTML export into song text. Chords are positioned in the Doc with spaces,
// so each one is matched to a character by measuring both lines with the Doc's own fonts.
const W={RB:'248,258,320,616,562,732,622,175,342,348,431,567,197,276,264,413,562,562,562,562,562,562,562,562,562,562,242,211,508,549,523,473,898,652,623,651,656,568,553,681,713,272,552,627,539,873,713,688,631,688,616,594,597,648,637,887,627,601,599,265,411,265,418,451,309,544,562,523,564,530,348,562,551,243,239,507,243,877,552,570,562,568,339,516,327,551,484,751,496,473,496,338,244,338,680',AR:'278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584',AB:'278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584'};
for(const k in W)W[k]=W[k].split(',').map(n=>Math.round(n*2.048)/2.048); // exact font units
const CJ=/[\u3400-\u9fff]/;
const width=(c,s)=>{const o=c.codePointAt(0),cou=/Courier/.test(s.f),rob=/Roboto/.test(s.f);
 if(/[’‘]/.test(c))return (cou?.6:rob?.2:.25)*s.z;if(/[“”]/.test(c))return .36*s.z;if(c=='–')return .56*s.z;
 if(o<32)return 0;if(o>126)return (o===0xa0?(cou?.6:rob?.248:.278):1)*s.z;if(cou)return .6*s.z;
 return W[rob?'RB':s.b?'AB':'AR'][o-32]/1000*s.z};
const SEC=/^\s*[\[(<]?\s*(Intro|Verse|V\s?\d|Pre[- ]?Chorus|Chorus|C\s?\d|Bridge|B\s?\d|Tag|Outro|Ending|End|Inter|Interlude|Coda|Instrumental|Refrain|Vamp|Turn|Solo|Rap|主歌|副歌|導歌|橋段|前奏|間奏|尾奏)[^\u3400-\u9fff]{0,24}$/i;
const EN={rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”',hellip:'…',ndash:'–',mdash:'—',eacute:'é',middot:'·',bull:'•',nbsp:'\u00a0',lt:'<',gt:'>',quot:'"'};
const ent=s=>s.replace(/<[^>]+>/g,'').replace(/&#(\d+);/g,(m,a)=>String.fromCodePoint(+a)).replace(/&(\w+);/g,(m,a)=>a in EN?EN[a]:m).replace(/&amp;/g,'&').replace(/\u202f/g,' ').replace(/\u3000/g,'  ');
export function readHtml(t){const css={},P=[];for(const m of t.matchAll(/\.(c\d+)\{([^}]*)\}/g))css[m[1]]=m[2];
 for(const m of t.matchAll(/<(p|h\d|li)\b[^>]*>([\s\S]*?)<\/\1>/g)){const cs=[];
  for(const q of m[2].matchAll(/<span([^>]*)>([\s\S]*?)<\/span>/g)){const v=ent(q[2].replace(/<br\s*\/?>/g,'\n'));
   const st=(q[1].match(/class="([^"]*)"/)||['',''])[1].split(' ').map(c=>css[c]||'').join(';')+';'+(q[1].match(/style="([^"]*)"/)||['',''])[1].replace(/&(quot|#34|#39);/g,'');
   const s={z:+(st.match(/font-size:\s*([\d.]+)pt/)||[0,11])[1],f:(st.match(/font-family:\s*["']?([^;"']+)/)||['','Arial'])[1],b:/font-weight:\s*(700|bold)/.test(st)};
   for(const c of v)cs.push([c,s])}
  const L=[[]];for(const x of cs)x[0]=='\n'?L.push([]):L[L.length-1].push(x);P.push(...L)}
 return P}
const CR=/[A-G][#b♯♭]?(?:maj|min|m(?!aj)|M|dim|aug|sus|add|\d|°|\((?:[#b]?\d+|add\d+|sus\d*)\)|[#b](?=\d))*(?:\/[A-G][#b♯♭]?)?/g;
export const splitChords=t=>{const r=t.match(CR);return r&&r.join('')===t?r:null};
// whole-token chords the strict pattern can't split: (Gm7  E(B/F#)  A7+5  F#m7-5  D/f#
const LOOSE=/^\(?[A-G][#b♯♭]?(?:maj|min|dim|aug|sus|add|dd|m|M|[\d#b+\-°])*(?:\/[A-Ga-g][#b♯♭]?\d*)?(?:\([A-Za-z\d#b/+]*\)?)?\)?$/;
const isChords=t=>{if(CJ.test(t)||t.includes('|')||!/[A-G]/.test(t))return false;
 return t.trim().split(/\s+/).every(x=>splitChords(x)||LOOSE.test(x)||/^\d$|^[-–(),]+$/.test(x)||(x[0]=='('&&splitChords(x.replace(/[()]/g,''))))};
// A chord halfway between two characters follows the repeats of that line in the same song, when those are clear.
const split=l=>{const c=[],t=[];for(const m of l.matchAll(/\[([^\]]*)\]|([^\[])/gu))if(m[1]!==undefined)c.push([t.filter(x=>x.trim()).length,m[1],t.length]);else t.push(m[2]);return{c,t,len:t.filter(x=>x.trim()).length,seq:c.map(x=>x[1]).join(' ')}};
// where a character sits in its phrase (lyrics are split into phrases by spaces)
const phrase=(l,n)=>{let k=0,i=0;for(const w of l.t.join('').trim().split(/\s+/)){const z=[...w].length;if(n<k+z)return{i,off:n-k,z};k+=z;i++}return null};
function settle(out,unsure){const L=out.map(l=>l[0]!='|'&&l[0]!='#'&&l.includes('[')?split(l):null),bad=new Set(unsure.map(u=>u.i+':'+u.n)),keep=[],mv=[];
 for(const u of unsure){const me=L[u.i],n=me.c[u.n][0],cand=u.d?[n,n+u.d]:[n],P=cand.map(x=>phrase(me,x)),votes=new Set;
  L.forEach((l,i)=>{if(!l||i==u.i||!l.len||l.seq!==me.seq||bad.has(i+':'+u.n))return;const v=phrase(l,l.c[u.n][0]);if(v)P.forEach((p,j)=>{if(p&&p.i==v.i&&p.z==v.z&&p.off==v.off)votes.add(j)})});
  const free=x=>(me.c[u.n+1]?.[0]??1e9)>=x&&(me.c[u.n-1]?.[0]??-1)<=x,ev=votes.size==1?[...votes][0]:-1;
  if(ev==0)continue;
  if(u.d&&free(n+u.d)&&ev==1){mv.push([u.i,u.n,n+u.d]);continue}
  keep.push(u.i+':'+u.n)}
 for(const [i,q,to] of mv){const {c,t}=L[i];let k=0,p=t.length;for(let j=0;j<t.length;j++)if(t[j].trim()&&k++===to){p=j;break}
  c[q]=[to,c[q][1],p];let r='';for(let j=0;j<=t.length;j++)r+=c.filter(x=>x[2]===j).map(x=>'['+x[1]+']').join('')+(t[j]??'');out[i]=r}
 unsure.splice(0,unsure.length,...keep);unsure.moved=mv.length;return out}
export function toLines(P,unsure=[]){const out=[];let pend=null;const flush=()=>{if(pend)out.push(pend.map(c=>'['+c[1]+']').join(''));pend=null};
 const xs=l=>{let x=0;const X=l.map(c=>{const y=x;x+=width(c[0],c[1]);return y});X.push(x);return X};
 for(const l of P){const t=l.map(x=>x[0]).join('').replace(/\u00a0/g,' ');if(!t.trim())continue;
  if(t.includes('|')&&!CJ.test(t)){flush();out.push(t.trim().replace(/\s+/g,' '));continue}
  if(isChords(t)){flush();pend=[];const X=xs(l);
   for(const m of t.matchAll(/\S+/g)){const w=m[0];if(/^\d$/.test(w)&&pend.length){pend[pend.length-1][1]+=w;continue}if(/^[-–(),]+$/.test(w))continue;
    let o=m.index;for(const c of splitChords(w)||[w]){pend.push([X[o],c,X[o+c.length]-X[o]]);o+=c.length}}continue}
  if(SEC.test(t)&&t.trim().length<30){flush();out.push('#'+t.trim());continue}
  if(!pend){out.push(t.trim().replace(/ {2,}/g,' '));continue}
  const e=Math.max(...l.filter(x=>x[0].trim()).map(x=>x[1].z)),X=xs(l),A=Array.from({length:l.length+1},()=>[]);
  let last=l.length-1;while(last>0&&!l[last][0].trim())last--;
  const cand=[],gap=[];for(let i=0;i<=last;i++)if(l[i][0].trim())cand.push(i);
  for(const m of t.slice(0,last+1).matchAll(/ {3,}/g))for(let i=m.index+1;i<m.index+m[0].length;i++)gap.push(i);
  const near=(a,p,d)=>a.reduce((b,i)=>Math.abs(X[i]+d-p)<Math.abs(X[b]+d-p)?i:b,a[0]);let prev=0,n=-1;
  // A chord that starts on the right part of the last character of a phrase is played after it. It goes to whichever
  // drawing is nearer to the Doc: centred over the character, or right behind it. A wide chord (Em7) switches sooner than G.
  const late=(b,p,cw)=>(b==last||/^\s\s/.test(t.slice(b+1,b+3)))&&p-X[b]>(CJ.test(t[b])?Math.max(.5*e,.75*e-cw/4):b==last?Math.max(.5*e,X[b+1]-X[b]):1e9);
 
  for(const [p,c,cw] of pend){let b;n++;const d=cand.map((i,k)=>[Math.abs(X[i]-p),k,i]).sort((a,b)=>a[0]-b[0]),tie=d[1]&&d[1][0]-d[0][0]<.12*e&&d[1][0]<e;if(p>X[last+1]+.24*e)b=last+1;else{b=near(cand,p,0);
    let g=-1;if(b!=last&&gap.length&&Math.abs(X[b]+.136*e-p)>.72*e){g=near(gap,p,0);if(Math.abs(X[g]-p)>=.4*e)g=-1}
    if(g>=0)b=g;else if(late(b,p,cw))b++}
   b=Math.max(b,prev);prev=b;A[b].push(c);if(tie)unsure.push({i:out.length,n,d:b==d[0][2]?d[1][1]-d[0][1]:0})}
  let s='';for(let i=0;i<=last+1;i++){s+=A[i].map(c=>'['+c+']').join('');if(i<=last)s+=t[i]}
  out.push(s.replace(/ {2,}/g,'  ').trimEnd());pend=null}
 flush();return settle(out,unsure)}
const K=/^[A-G][#b♯♭]?m?([-/→][A-G][#b♯♭]?m?)*$/;
// lines -> {title, en, artist, key, bpm, time, text}
export function toSong(lines,name,unsure=[]){const s={title:name.replace(/\.(docx?|gdoc)$/i,'').trim(),en:'',artist:'',key:'',bpm:'',time:'',text:''};let i=lines.findIndex(l=>l[0]=='#');if(i<0)i=Math.min(lines.length,5);
 const rest=[];for(const l of lines.slice(0,i)){let hit=false;const u=l.replace(/[Ａ-Ｇ：]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0));
  for(const [k,r] of [['key',/Key\s*:\s*([^\s:]*)(?=\s|$)/i],['bpm',/BPM\s*:\s*([^\s:]*)(?=\s|$)/i],['time',/Time\s*:\s*([^\s:]*)(?=\s|$)/i]]){const m=u.match(r);if(m){s[k]=m[1];hit=true}}
  if(!hit)rest.push(l)}
 if(rest[0]){const m=rest[0].split(/\s+\/\s+/);if(CJ.test(m[0])||!CJ.test(s.title))s.title=m[0].trim();s.en=(m[1]||'').trim()}
 s.artist=rest[1]&&rest[1].length<30&&!/\[/.test(rest[1])?rest[1]:'';
 const extra=rest.slice(s.artist?2:1);s.text=[...extra,...lines.slice(i)].join('\n');s.unsure=unsure.map(u=>u.split(':')).filter(u=>+u[0]>=i).map(u=>(u[0]-i+extra.length)+':'+u[1]);return s}
export const hasChords=t=>/^(?!\|).*\[[A-G]/m.test(t);
export function issues(s){const e=[];
 if(!hasChords(s.text))e.push('缺和弦');
 if(/^\d+$/.test(s.key)&&K.test(s.bpm))e.push('Key 和 BPM 填反');
 else{if(!s.key)e.push('沒有 Key');else if(!K.test(s.key))e.push('Key 格式不對');if(!s.bpm)e.push('沒有 BPM');else if(!/\d/.test(s.bpm))e.push('BPM 格式不對')}
 const L=s.text.split('\n');if(L.some((l,j)=>/^(\[[^\]]+\])+$/.test(l)&&!/^#(inter|intro|outro|end|instr|solo|turn|tag|coda)/i.test(L[j-1]||'')))e.push('有和弦沒對到歌詞');
 return e}
export const importHtml=(html,name)=>{const u=[];return toSong(toLines(readHtml(html),u),name,u)};
