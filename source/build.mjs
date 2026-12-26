import {build} from 'esbuild';import fs from 'fs';
fs.mkdirSync('dist',{recursive:true});fs.cpSync('public','dist',{recursive:true});
const BUILD=Date.now();fs.writeFileSync('dist/version.json',JSON.stringify({build:BUILD}));fs.writeFileSync('dist/index.html',fs.readFileSync('dist/index.html','utf8').replace('app/app.js','app/app.js?v='+BUILD));
await build({define:{__BUILD__:String(BUILD)},entryPoints:{app:'src/app.js'},bundle:true,splitting:true,format:'esm',minify:true,target:'es2022',outdir:'dist/app',chunkNames:'[name]-[hash]',plugins:[{name:'cfg',setup(b){b.onResolve({filter:/public\/config\.js$/},()=>({path:'../config.js',external:true}))}}]});
