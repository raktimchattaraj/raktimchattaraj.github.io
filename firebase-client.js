import {firebaseConfig,ownerUid} from './firebase-config.js';
export const configured=!!(firebaseConfig.apiKey&&firebaseConfig.projectId&&firebaseConfig.appId&&ownerUid);
export async function connect(){
 const v='11.10.0', base='https://www.gstatic.com/firebasejs/'+v+'/';
 const [a,b,c,d]=await Promise.all(['firebase-app.js','firebase-auth.js','firebase-firestore.js','firebase-storage.js'].map(x=>import(base+x)));
 const app=a.initializeApp(firebaseConfig),auth=b.getAuth(app),db=c.getFirestore(app),storage=d.getStorage(app);
 const isOwner=()=>auth.currentUser?.uid===ownerUid;
 const requireOwner=()=>{if(!isOwner())throw Error('Owner authentication required.');};
 const draft=c.doc(db,'portfolio','draft'),published=c.doc(db,'portfolio','published');
 return {
  isOwner, watch:fn=>b.onAuthStateChanged(auth,fn), login:async(email,password)=>{await b.signInWithEmailAndPassword(auth,email,password);if(!isOwner()){await b.signOut(auth);throw Error('This account is not the portfolio owner.');}},logout:()=>b.signOut(auth), reset:email=>b.sendPasswordResetEmail(auth,email),
  read:async()=>{let s=await c.getDoc(published);return s.exists()?s.data().content:null;},
  readDraft:async()=>{requireOwner();let s=await c.getDoc(draft);return s.exists()?s.data().content:null;},
  save:async(content,publish)=>{requireOwner();let batch=c.writeBatch(db);batch.set(draft,{content,updatedAt:c.serverTimestamp()});if(publish)batch.set(published,{content,updatedAt:c.serverTimestamp()});await batch.commit();},
  unpublish:async()=>{requireOwner();await c.setDoc(published,{content:{offline:true},updatedAt:c.serverTimestamp()});},
  upload:async(file)=>{requireOwner();if(file.size>10*1024*1024)throw Error('File must be under 10 MB.');if(!/^image\/(jpeg|png|webp|gif)$|^application\/pdf$/.test(file.type))throw Error('Use JPG, PNG, WebP, GIF or PDF.');let path='portfolio-assets/'+crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');let ref=d.ref(storage,path);await d.uploadBytes(ref,file,{contentType:file.type});return d.getDownloadURL(ref);},
  visit:async()=>{await c.addDoc(c.collection(db,'visits'),{at:c.serverTimestamp()});},
  stats:async()=>{requireOwner();return (await c.getCountFromServer(c.collection(db,'visits'))).data().count;}
 };
}
