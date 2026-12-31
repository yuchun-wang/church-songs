import {splitChords} from './convert.js';
// Two things an import cannot fix by itself and used to pass over in silence. Display only: nothing here is stored or written.
const half=s=>s.replace(/[\uff01-\uff5e]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0)).replace(/\u3000/g,' ');
const chord=t=>!!splitChords(t[0].toUpperCase()+t.slice(1)),EXTRA=/^(\(?[x×*]\d+\)?|\d+[x×]|n\.?c\.?|[-=]*>|[→~～]+|轉調|轉|升|降|反覆)$/i;
// Lines that look like chords but were read as words, because something else stands on the same line (x2, N.C., 轉調, lower case, full width).
export const oddLines=text=>text.split('\n').flatMap((l,i)=>{if(/^\s*[#|]|\[/.test(l)||!l.trim())return[];
  const t=half(l).trim().split(/\s+/),n=t.filter(chord).length;
  return n>1&&n*2>=t.length||n==1&&(t.length==1||t.some(x=>EXTRA.test(x)))&&t.every(x=>/^[A-G]/.test(x)&&chord(x)||EXTRA.test(x))?[i]:[]});
const NAMES={title:'歌名',en:'英文歌名',key:'Key',bpm:'BPM',time:'拍號'};
// A draft made again from a Doc that changed after the song was published: what the shelf has and the draft does not.
// null when the Doc is the same one, so ordinary edits on the site never show this.
export function redone(d,live){if(!live||!d.src||(d.mod||'')===(live.mod||''))return null;
  const fields=Object.keys(NAMES).filter(k=>(d[k]||'')!==(live[k]||'')).map(k=>({name:NAMES[k],was:live[k]||'（空白）'}));
  const have=new Map;for(const l of d.text.split('\n'))have.set(l,(have.get(l)||0)+1);
  const lines=live.text.split('\n').filter(l=>{const n=have.get(l)||0;if(n)have.set(l,n-1);return!n&&l.trim()});
  return fields.length||lines.length?{fields,lines}:null}
