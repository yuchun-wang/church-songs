// Many visitors at once, with a stand-in database that counts billed operations. Prints reads/writes per step.
import {build} from 'esbuild';const f=n=>process.cwd()+'/test/fake/'+n;
await build({entryPoints:['src/store-firebase.js'],bundle:true,format:'esm',outfile:'/tmp/crowd/s.mjs',plugins:[{name:'x',setup(b){b.onResolve({filter:/^firebase\//},a=>({path:f({app:'app.js',auth:'auth.js',firestore:'fs.js'}[a.path.split('/')[1]])}))}}]});
const {firebaseStore}=await import('/tmp/crowd/s.mjs'),w=ms=>new Promise(y=>setTimeout(y,ms));const A=firebaseStore({}),db=globalThis.__db;
const S=n=>({id:'song'+n,title:'歌'+n,text:'[C]一二'.repeat(60),group:'g',album:'a',by:'me@x.com'});for(let i=0;i<527;i++)db.d.songs.set('song'+i,S(i));
const T={};const step=(t,max)=>{const o=[db.r,db.w+db.x];db.r=db.w=db.x=0;console.log(o[0]<=max[0]&&o[1]<=max[1]?'PASS':'FAIL',t,'讀',o[0],'寫',o[1])};
await A.rebuild();step('建公開版',[528,8]);await A.rebuild();step('再按一次，內容沒變',[535,0]);
const got=[];const V=Array.from({length:500},(_,i)=>A.watchPublic(l=>got[i]=l.length,()=>{}));await w(300);step('500 個訪客同時打開 527 首',[4000,0]);
await w(3000);step('500 個訪客放著不動',[0,0]);
await A.publish([{...S(3),title:'改',ok:true,edited:true}]);await w(400);step('有人上架 1 首，500 人都開著',[501,3]);
await A.publish(Array.from({length:80},(_,i)=>({...S(i),title:'新'+i})));await w(600);step('一次上架 80 首，500 人都開著',[4008,168]);
await A.unpublish(S(5));await w(400);step('下架 1 首',[501,3]);console.log('每個訪客看到',new Set(got));
const all=[...db.d.public.values()].map(v=>v.j).join('');console.log(all.includes('@')?'FAIL':'PASS','公開版沒有 Email');
V.forEach(f=>f());await w(50);console.log(db.L.size==0?'PASS':'FAIL','關掉後監聽 0');process.exit()
