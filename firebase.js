// 記録の保存先（Firestore）とログインの処理
import { firebaseConfig } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, deleteDoc, getDocs, onSnapshot } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const $ = id => document.getElementById(id);
const NAMES = ["machines", "records"];

if (Object.values(firebaseConfig).some(v => v.includes("置きかえる"))) {
  $("msg").firstElementChild.textContent = "firebase-config.js に、Firebaseの設定を貼り付けてください。";
} else {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  // 電波が切れても端末に保存し、つながったときに送る
  const fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  let uid = null;

  const note = t => { $("toolMsg").textContent = t; };
  // 圏外では送信の完了を待ち続けるため、2秒で「端末に保存済み」とみなす
  const send = job => Promise.race([
    job.catch(e => { note("保存できなかった記録があります（" + e.code + "）。"); throw e; }),
    new Promise(ok => setTimeout(ok, 2000))
  ]);
  const col = name => collection(fs, "users", uid, name);
  const ref = d => ({ id: d.id, set: data => send(setDoc(d, data)), delete: () => send(deleteDoc(d)) });
  const db = {
    doc: path => { const [name, id] = path.split("/"); return ref(doc(col(name), id)); },
    collection: name => ({
      doc: () => ref(doc(col(name))),
      onSnapshot: (next, error) => onSnapshot(col(name), { includeMetadataChanges: true }, next, error)
    })
  };

  onAuthStateChanged(auth, user => {
    if (uid && user?.uid !== uid) { location.reload(); return; }
    $("login").hidden = !!user;
    $("msg").hidden = !user;
    $("tools").hidden = !user;
    if (user && !uid) { uid = user.uid; $("who").textContent = user.email + " でログイン中"; window.setDb(db); }
  });

  $("loginB").onclick = async () => {
    try { await signInWithPopup(auth, new GoogleAuthProvider()); }
    catch (e) {
      $("loginMsg").textContent = e.code === "auth/unauthorized-domain"
        ? "このサイトの住所（" + location.hostname + "）を、Firebaseの「承認済みドメイン」に追加してください。"
        : "ログインできませんでした（" + e.code + "）。もう一度押してください。";
    }
  };
  $("outB").onclick = () => signOut(auth);

  $("expB").onclick = async () => {
    try {
      const out = {};
      for (const n of NAMES) out[n] = (await getDocs(col(n))).docs.map(d => ({ id: d.id, data: d.data() }));
      const a = document.createElement("a"), t = new Date();
      a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
      a.download = "nouki-backup-" + [t.getFullYear(), t.getMonth() + 1, t.getDate()].map(n => String(n).padStart(2, "0")).join("") + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      note("バックアップを保存しました。");
    } catch (e) { note("バックアップを作れませんでした。"); }
  };

  let waiting = null;
  $("impB").onclick = async () => {
    if (!waiting) { $("impF").click(); return; }
    const list = waiting;
    waiting = null;
    $("impB").textContent = "バックアップを読み込む";
    try {
      await Promise.all(list.map(x => send(setDoc(doc(col(x.name), x.id), x.data))));
      note(list.length + "件を読み込みました。");
    } catch (e) { note("読み込めませんでした（" + e.code + "）。"); }
  };
  $("impF").onchange = async e => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      const list = NAMES.flatMap(name => json[name].map(x => ({ name, id: x.id, data: x.data })));
      if (!list.length || list.some(x => typeof x.id !== "string" || !x.id || x.id.includes("/") || !x.data || typeof x.data !== "object")) throw 0;
      waiting = list;
      $("impB").textContent = list.length + "件を読み込む";
      note("同じ記録がある場合は、ファイルの内容で上書きします。よければ、もう一度ボタンを押してください。");
    } catch { note("このファイルはバックアップとして読めませんでした。"); }
  };
}
