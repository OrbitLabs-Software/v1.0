import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

// 1) Bestehendes OrbitLabs-Projekt: nur für die Anmeldung
const loginConfig = {
  apiKey: "AIzaSyAlOjxvjZvwmjQ0o1aKfRb9AF05ORVFiNk",
  authDomain: "orbitlabs-12650.firebaseapp.com",
  projectId: "orbitlabs-12650",
  appId: "1:725034844631:web:dae075dfdd21b72b5a0b92"
};
// 2) Eigenes Projekt: nur für die Produktkeys
const keyConfig = {
  apiKey: "AIzaSyBRhn1IflPfQTsLkcGFG4gxK69SqkENspM",
  projectId: "zos-key",
  appId: "1:792514406051:web:579ba03817cbbea27dc116"
};

const auth = getAuth(initializeApp(loginConfig));
const db = getFirestore(initializeApp(keyConfig, "keys"));
const $ = id => document.getElementById(id);
const say = text => $("msg").textContent = text;

function show(view) {
  for (const id of ["loginView", "keyView", "downloadView"]) $(id).hidden = id !== view;
  $("logout").hidden = view === "loginView";
}

onAuthStateChanged(auth, user => {
  say("");
  $("download").removeAttribute("href");
  $("key").value = "";
  show(user ? "keyView" : "loginView");
});

async function run(action, errorText) {
  say("");
  document.querySelectorAll("button").forEach(b => b.disabled = true);
  try { await action(); }
  catch (e) { say(errorText + " (" + e.code + ")"); }
  finally { document.querySelectorAll("button").forEach(b => b.disabled = false); }
}

$("loginView").onsubmit = e => {
  e.preventDefault();
  run(() => signInWithEmailAndPassword(auth, $("email").value, $("password").value),
      "Anmeldung fehlgeschlagen. Prüfe E-Mail und Passwort.");
};
$("reset").onclick = () => {
  if (!$("email").value) return say("Gib zuerst deine E-Mail ein.");
  run(async () => {
    await sendPasswordResetEmail(auth, $("email").value);
    say("Falls das Konto existiert, wurde eine E-Mail gesendet.");
  }, "E-Mail konnte nicht gesendet werden.");
};
$("logout").onclick = () => signOut(auth);

$("keyView").onsubmit = e => {
  e.preventDefault();
  const key = $("key").value.trim().toUpperCase();
  if (!/^[A-Z0-9-]{8,40}$/.test(key)) return say("So sieht kein gültiger Key aus.");
  run(async () => {
    const uid = auth.currentUser.uid;
    const ref = doc(db, "keys", key);
    const snap = await getDoc(ref);
    if (!snap.exists()) return say("Diesen Key gibt es nicht.");
    const { usedBy, url } = snap.data();
    if (usedBy === "") await updateDoc(ref, { usedBy: uid });
    else if (usedBy !== uid) return say("Dieser Key gehört zu einem anderen Account.");
    $("download").href = url;
    show("downloadView");
  }, "Key konnte nicht geprüft werden.");
};
