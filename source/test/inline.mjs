import {importHtml} from '../src/convert.js';
const c="_ _ A _ _ _ _ _ _Em _ _ _ _ _Bm _D _ _ _ _ _ _ _ _ Bm D _ _ _ _ _ _F#m E",l="字字字字字字字字字字 _ _ _ _ _ _(字字字字 _ _ _ 字字字字)",n=s=>s.replace(/_/g,'&nbsp;');
const css=importHtml(`<style>.c1{font-size:12pt;font-family:"Arial";font-weight:700}.c2{font-size:12.5pt;font-family:"Roboto"}</style><p><span>Verse</span></p><p><span class="c1">${n(c)}</span></p><p><span class="c2">${n(l)}</span></p>`,'x').text;
for(const q of['&quot;',"'",'&#39;','']){const t=importHtml(`<p><span>Verse</span></p><p><span style="font-size:12pt;font-family:${q}Arial${q};font-weight:700">${n(c)}</span></p><p><span style="color:#000;font-size:12.5pt;font-family:${q}Roboto${q}">${n(l)}</span></p>`,'x').text;console.log(q||'(none)',t===css)}
