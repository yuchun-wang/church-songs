// Where a lyric line too wide for the screen or the page is broken.
// t: the pieces between spaces, in order: {s:text, w:width, n:spaces after it, g:width of those spaces}; a chord with no text has s=''.
// more: one extra line is allowed when that keeps words and phrases whole.
// Returns the pieces that start a new line. Two spaces usually mark the end of a phrase, but some songs also use them inside
// a word to make room for chords, so a gap counts for less when it would leave a one- or two-character scrap.
const len=s=>[...s.replace(/[\s(),.!?，。！？、（）]/g,'')].length,latin=s=>/^[^\u2e80-\uffff]*[A-Za-z][^\u2e80-\uffff]*$/.test(s);
export function breaks(t,max,more=true){const n=t.length,X=[0];t.forEach((p,i)=>X.push(X[i]+p.w+p.g));const all=X[n]-t[n-1]?.g;if(n<2||all<=max)return[];
  const wd=(a,b)=>X[b]-X[a]-t[b-1].g;
  // the gap before piece i, looking past a chord that stands alone
  const gap=i=>Math.max(t[i-1].n,t[i-1].s?0:t[i-2]?.n||0,t[i].s?0:t[i].n);
  // a single character is usually the tail of the word before it, split off to make room for a chord; it leans right only
  // when nothing is on its left (four spaces or more is always the end of a phrase)
  const pull=i=>i<1||i>=n?-1:gap(i)>3?0:gap(i);
  const size=s=>latin(s)?9:len(s)||9,near=(i,d)=>{while(t[i]&&!t[i].s)i+=d;return i};
  const glue=(i,back)=>{const j=near(i,back?1:-1);if(!t[j]||size(t[j].s)>1)return 0;const l=near(j-1,-1)<0?-1:pull(j),r=near(j+1,1)>=n?-1:pull(j+1),me=back?l:r,ot=back?r:l;if(l<0||r<0||l>r||!r)return me>ot?1.5:0;return l==r?.6:back?1:.3};
  let open=0;const cost=t.map((p,i)=>{if(!i)return 0;open+=(t[i-1].s.match(/[(（]/g)||[]).length-(t[i-1].s.match(/[)）]/g)||[]).length;
    const a=t[near(i-1,-1)]?.s||'',b=t[near(i,1)]?.s||'',G=gap(i),wide=(G>1||/^[(（]/.test(b))&&Math.min(size(a),size(b))>2;
    return glue(i-1,false)+glue(i,true)+(wide?0:latin(a)&&latin(b)&&G<2?1.2:.1)+(p.s?0:.1)+(open>0?.2:0)});
  // lines are evened out by their words; chords after the last word do not count
  const Y=[0];t.forEach((p,i)=>Y.push(Y[i]+[...p.s].reduce((x,c)=>x+(c>'\u2e7f'?1:.5),0)));const avg=L=>Y[n]/L||1;
  // B[k][i]: the best way to put the first i pieces on k lines; a piece wider than a line gets one to itself
  let m=1;for(let i=1,a=0;i<n;i++)if(wd(a,i+1)>max){m++;a=i}
  let best=null;for(const L of more?[m,m+1]:[m]){if(L>n)break;const B=[[{c:0,b:[]}]];
    for(let k=1;k<=L;k++){B[k]=[];for(let i=k;i<=n;i++)for(let a=k-1;a<i;a++){const p=B[k-1][a],w=wd(a,i),y=(Y[i]-Y[a])/avg(L)-1;if(!p||w>max&&i-a>1)continue;
      const c=p.c+cost[a]+y*y;if(!(B[k][i]?.c<=c))B[k][i]={c,b:a?[...p.b,a]:p.b}}}
    const r=B[L][n];if(r&&(!best||r.c+.9<best.c))best=r}
  return best?.b||[]}
// The same on screen, for a sheet that is already drawn. Safe to call again after the size changes.
export const unflow=h=>h.querySelectorAll('br.f').forEach(b=>b.remove());
// a chord hanging over the gap after a piece needs its room when the line ends there
const over=(e,r)=>e.lastElementChild?.matches('.g')?Math.max(0,e.lastElementChild.querySelector('i').getBoundingClientRect().right-r):0;
export function flow(h,space,more){unflow(h);const em=parseFloat(getComputedStyle(h).fontSize)||0,todo=[];
  for(const r of h.querySelectorAll('.row')){const u=[...r.querySelectorAll('.u')];if(u.length<2)continue;const max=r.clientWidth+.1;
    const t=u.map((e,k)=>{const c=e.cloneNode(true);c.querySelectorAll('i').forEach(i=>i.remove());const n=e.nextSibling?.data?.length||0;const w=e.getBoundingClientRect(),o=over(e,w.right);return{s:c.textContent.trim(),w:w.width+o,n,g:n*space*em-o+(parseFloat(u[k+1]?.style.marginLeft)||0)*em}});
    todo.push([u,breaks(t,max,more)])}
  for(const [u,b] of todo)for(const i of b){const x=document.createElement('br');x.className='f';u[i].before(x)}}
// Pieces of a line from its layout in ems (see lay), for the PDF; at: where each piece starts in the text.
export function pieces(g,end){const t=[];let on=false;for(const x of g){const sp=!x.c&&!x.ch.trim();
    if(sp){if(t.length)t.at(-1).n+=[...x.ch].length;on=false;continue}
    if(!on){if(t.length)t.at(-1).g=x.x-t.at(-1).e;t.push({s:'',x:x.x,n:0,g:0,at:x.i});on=true}
    const p=t.at(-1);p.s+=x.ch;p.e=x.x+(x.b??0);if(x.h)p.e+=Math.max(0,x.d+(x.w-x.b)/2);if(!x.c)p.e=x.x+end(x.ch)}
  for(const p of t)p.w=p.e-p.x;return t}
