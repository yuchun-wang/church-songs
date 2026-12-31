import {parse,lay,keyOf,tr} from './sheet.js';
// Cut the 7 MB font down to the characters used; pdf-lib's own subsetting drops glyphs.
async function cut(font,text){const r=await fetch('fonts/hb-subset.wasm');if(!r.ok)throw Error('wasm');
 const {instance:{exports:h}}=await WebAssembly.instantiate(await r.arrayBuffer());const p=h.malloc(font.length);new Uint8Array(h.memory.buffer).set(font,p);
 const blob=h.hb_blob_create(p,font.length,2,0,0),face=h.hb_face_create(blob,0),inp=h.hb_subset_input_create_or_fail(),set=h.hb_subset_input_unicode_set(inp);
 for(const c of new Set(text))h.hb_set_add(set,c.codePointAt(0));
 for(const t of ['GSUB','GPOS'])h.hb_set_add(h.hb_subset_input_set(inp,3),[...t].reduce((a,c)=>a*256+c.charCodeAt(0),0));
 const sub=h.hb_subset_or_fail(face,inp);if(!sub)throw Error('subset');const out=h.hb_face_reference_blob(sub),o=h.hb_blob_get_data(out,0),n=h.hb_blob_get_length(out);
 return new Uint8Array(h.memory.buffer).slice(o,o+n)}
// One A4 page per song; the type shrinks until it fits, then flows to a second page.
export async function makePdf(songs,step=0,simp=false){const [{PDFDocument,StandardFonts,rgb},fk]=await Promise.all([import('pdf-lib'),import('@pdf-lib/fontkit')]);
 const d=await PDFDocument.create();d.registerFontkit(fk.default||fk);
 // the small font covers everyday characters; the full one is fetched only when a song needs a rarer one
 const text=songs.map(s=>s.title+(s.en||'')+s.group+s.album+s.time+s.bpm+s.text).join('')+' KeyBPM0123456789/#bm';
 const load=async n=>{const r=await fetch('fonts/'+n+'.ttf');if(!r.ok)throw Error('font');return new Uint8Array(await r.arrayBuffer())};
 const face=simp?'NotoSansSC':'NotoSansTC';let raw=await load(face+'-common');const small=(fk.default||fk).create(raw);
 if([...new Set(text)].some(c=>c.trim()&&!small.hasGlyphForCodePoint(c.codePointAt(0))))raw=await load(face);
 const F=await d.embedFont(await cut(raw,text).catch(e=>(console.warn(e),raw)),{subset:false}),B=await d.embedFont(StandardFonts.HelveticaBold);
 const Lt=t=>t.replace(/♭/g,'b').replace(/♯/g,'#').replace(/[^\x20-\x7e]/g,''),ink=rgb(.1,.1,.1),blue=rgb(.49,.35,.12),soft=rgb(.42,.42,.42);
 const X0=48,WD=595-96,memo={};const fw=t=>memo[t]??=F.widthOfTextAtSize(t,100)/100,bw=t=>B.widthOfTextAtSize(Lt(t),82)/100;
 for(const s of songs){const k=keyOf(s.key,step),secs=parse(s.text);
  const rows=z=>{const R=[];for(const x of secs){if(x.n)R.push({h:z*2.1,n:x.n});for(const l of x.l){
    if(l.b)R.push({h:z*1.5,b:tr('| '+l.b.join(' | ')+' |',step,k)});
    else{const parts=[];let cur={t:'',c:[]},off=0;const max=WD/z;// wrap at phrase gaps
      const o={t:l.t,c:l.c||[]},toks=o.t.split(/(?<= )(?=\S)/);
      for(const t of toks){const len=[...t].length,cs=o.c.filter(c=>c[0]>=off&&(c[0]<off+len||(t===toks.at(-1)&&c[0]>=off+len))).map(c=>[c[0]-off,c[1]]);
       const base=[...cur.t].length,tryL={t:cur.t+t,c:[...cur.c,...cs.map(c=>[c[0]+base,c[1]])]};
       if(cur.t&&lay(tryL,step,k,bw,fw).w>max){parts.push(cur);cur={t,c:cs}}else cur=tryL;off+=len}
      parts.push(cur);for(const p of parts)R.push({h:z*(p.c.length?2.35:1.6),o:p,w:lay(p,step,k,bw,fw)})}}}return R};
  let z=14,R=rows(z);while(z>10&&(R.reduce((a,x)=>a+x.h,0)>842-150||R.some(x=>x.w?.w*z>WD)))R=rows(z-=.5);
  let p=d.addPage([595,842]),y=842-62;p.drawText(s.title,{x:X0,y,size:22,font:F,color:ink});
  // English title on the same line, so the page fits as many lines as before; smaller when it is long
  if(s.en){const x=X0+fw(s.title)*22+12,e=Math.min(13,(X0+WD-x)/fw(s.en));if(e>=8)p.drawText(s.en,{x,y,size:e,font:F,color:soft});else{y-=15;p.drawText(s.en,{x:X0,y,size:Math.min(12,WD/fw(s.en)),font:F,color:soft})}}y-=20;
  p.drawText([s.group,s.album,k&&'Key '+k,s.bpm&&'BPM '+s.bpm,s.time].filter(Boolean).join('   '),{x:X0,y,size:10,font:F,color:soft});y-=8;
  for(const x of R){if(y-x.h<40){p=d.addPage([595,842]);y=842-48}y-=x.h;
   if(x.n)p.drawText(x.n,{x:X0,y:y+z*.25,size:z*.8,font:F,color:soft});
   else if(x.b)p.drawText(Lt(x.b),{x:X0,y:y+z*.3,size:z*.75,font:B,color:blue});
   else for(const g of x.w.g){if(g.ch.trim())p.drawText(g.ch,{x:X0+g.x*z,y:y+z*.3,size:z,font:F,color:ink});
     if(g.c)p.drawText(Lt(g.c),{x:X0+(g.x+g.b/2-g.w/2)*z,y:y+z*1.42,size:z*.82,font:B,color:blue})}}}
 if(songs.length==1)d.setTitle(songs[0].title);return d.save()}
