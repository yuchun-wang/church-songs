import {importHtml} from '../src/convert.js';
const L=`Bbmaj7 C/Bb Am7 Dm7 (Gm7 C/Bb Dm7 G/B#)
D A/C# G/B D/A D/f# Gmaj7
A2 E/G# F#m7 Amaj7(B) B (E)
Em C G D Em C G D/F# (Am D G)
E/B F#7/A# Aadd2 E/G# F#m7 A E/G# F#m7-5 A/B Am6/B
G#m7 G7b11 F#m7 A/B Cb/Db7(transpose)
B G#m E B(B/F#) G#m E
Gm F/A Dsus(Tranpose)
Dm9 Bbdd2 Gm7 C9
Bb+ D/A G A F#m BmEm7 E7/G# A
Dm C#+ F/C G/B Gm Bbm C11
Bb A7+5 Dm9 Gm7 Bb C
E C#m F#m D#dim C#+/D C#m
A G#m(b) C#7 F#m7 C#m7
Eb Cm Fsus (Eb Cm Fsus)`.split('\n');
for(const l of L){const t=importHtml(`<p><span>#</span></p><p><span>Verse</span></p><p><span>${l}</span></p><p><span>一二三四五六七八九十一二三四五六七八九十</span></p>`,'x').text.split('\n').at(-1);if((t.match(/\[/g)||[]).length<l.split(/\s+/).length)console.log('MISS',l,'→',t)}
for(const l of ['God is good all the time','Be still','Amen','Come and see','A Day','Get Ready','Emmanuel','Glory']){const t=importHtml(`<p><span>Verse</span></p><p><span>${l}</span></p>`,'x').text;if(t.includes('['))console.log('FALSE',l,t)}
console.log('done');
