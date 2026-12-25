import {build} from 'esbuild';import fs from 'fs';
fs.mkdirSync('dist',{recursive:true});fs.cpSync('public','dist',{recursive:true});
await build({entryPoints:{app:'src/app.js'},bundle:true,splitting:true,format:'esm',minify:true,target:'es2022',outdir:'dist/app',chunkNames:'[name]-[hash]',plugins:[{name:'cfg',setup(b){b.onResolve({filter:/public\/config\.js$/},()=>({path:'../config.js',external:true}))}}]});
