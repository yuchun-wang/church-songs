import {initializeApp} from 'firebase/app';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from 'firebase/auth';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,getDoc,getDocsFromServer,onSnapshot,setDoc,deleteDoc,writeBatch,runTransaction,query,limit} from 'firebase/firestore';
import {google} from './drive.js';
import {PACKS,packOf,pack,patch,read} from './pub.js';
export function firebaseStore(cfg){const app=initializeApp(cfg),auth=getAuth(app),db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
 const D=(c,id)=>doc(db,c,id);let token=null,until=0;
 const watch=c=>(cb,err)=>onSnapshot(collection(db,c),s=>cb(s.docs.map(d=>({...d.data(),id:d.id}))),err);
 // The shelf and its public copy change together or not at all. A copy that was never built is left for rebuild().
 const both=(add,drop,rest)=>runTransaction(db,async t=>{const n=[...new Set([...add,...drop.map(id=>({id}))].map(s=>packOf(s.id)))],old=await Promise.all(n.map(i=>t.get(D('public',String(i)))));
   n.forEach((i,k)=>{const o=old[k].data();if(o){const v=patch(o,add.filter(s=>packOf(s.id)==i),drop.filter(id=>packOf(id)==i));if(v.j!==o.j)t.set(D('public',String(i)),v)}});rest(t)});
 return {
  onUser(cb){onAuthStateChanged(auth,async u=>{if(!u){token=null;return cb(null)}const email=u.email.toLowerCase();let role=null;
    try{role=(await getDoc(D('members',email))).data()?.role||null;if(role!='editor'&&role!='admin')role=null}catch(e){if(e.code!='permission-denied')return cb({email,name:u.displayName||email,role:null,error:true})}
    // the owner has no member document; only the owner can list drafts without one
    if(!role)role=await new Promise(y=>{const off=onSnapshot(query(collection(db,'drafts'),limit(1)),{includeMetadataChanges:true},s=>{if(!s.metadata.fromCache){y('admin');setTimeout(()=>off())}},()=>y(null))});
    cb({email,name:u.displayName||email,role})})},
  signIn:()=>signInWithPopup(auth,new GoogleAuthProvider()),signOut:()=>signOut(auth),
  watchSongs:watch('songs'),watchPublic:(cb,err)=>onSnapshot(collection(db,'public'),s=>cb(s.docs.flatMap(d=>read(d.data()))),err),
  async rebuild(){const all=(await getDocsFromServer(collection(db,'songs'))).docs.map(d=>({...d.data(),id:d.id})),old=Object.fromEntries((await getDocsFromServer(collection(db,'public'))).docs.map(d=>[d.id,d.data().j])),b=writeBatch(db);let n=0;
   for(let i=0;i<PACKS;i++){const v=pack(all.filter(s=>packOf(s.id)==i));if(v.j!==old[i]){b.set(D('public',String(i)),v);n++}}if(n)await b.commit();return{n,songs:all.length}},
  watchDrafts:watch('drafts'),watchMembers:watch('members'),
  // base: when this person opened the song. If someone saved it since, stop instead of overwriting.
  async saveDraft({id,...s},{base}={}){const at=Date.now(),v={...s,at,by:auth.currentUser.email};if(base===undefined)await setDoc(D('drafts',id),v);
   else await runTransaction(db,async t=>{const o=(await t.get(D('drafts',id))).data();if(o?.at!==base)throw Object.assign(Error('conflict'),{code:'conflict',by:o?.by});t.set(D('drafts',id),v)});return at},
  async publish(list){for(let i=0;i<list.length;i+=200){const l=list.slice(i,i+200);await both(l,[],t=>{for(const {id,ok,edited,...s} of l){t.set(D('songs',id),{...s,at:Date.now(),by:auth.currentUser.email});t.delete(D('drafts',id))}})}},
  async unpublish({id,...s}){await both([],[id],t=>{t.set(D('drafts',id),{...s,ok:false,edited:true,at:Date.now(),by:auth.currentUser.email});t.delete(D('songs',id))})},
  deleteDraft:id=>deleteDoc(D('drafts',id)),
  setMember:(email,role,name)=>setDoc(D('members',email),{role,name}),removeMember:email=>deleteDoc(D('members',email)),
  dropToken(){token=null},
  async drive(){if(!token||Date.now()>until){const p=new GoogleAuthProvider();p.addScope('https://www.googleapis.com/auth/drive.readonly');p.setCustomParameters({login_hint:auth.currentUser.email});
    const who=auth.currentUser.uid,r=await signInWithPopup(auth,p);if(r.user.uid!==who)throw Error('account');token=GoogleAuthProvider.credentialFromResult(r).accessToken;until=Date.now()+50*6e4}
   return google(token)}}}
