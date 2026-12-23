import { db, auth, googleProvider } from "./firebase";
import {
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  collection,
  doc,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";
export const session = (fn) => auth.onAuthStateChanged(fn);
export const logout = () => auth.signOut();
export const login = (email, password, register) =>
  email
    ? (register ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(
        auth,
        email,
        password
      )
    : signInWithPopup(auth, googleProvider);
const col = (uid, key) => collection(db, "users", uid, key);
export const subscribe = (uid, key, next, fail) =>
  onSnapshot(
    col(uid, key),
    (snap) => next(snap.docs.map((d) => ({ ...d.data(), id: d.id }))),
    fail
  );
export async function save(uid, key, data, id) {
  const c = col(uid, key);
  if (!id)
    return addDoc(c, {
      ...data,
      createdAt: serverTimestamp(),
      ...(key === "transactions" ? { updatedAt: serverTimestamp() } : {}),
    });
  if (key === "bills")
    return runTransaction(db, async (tx) => {
      const ref = doc(c, id);
      if (!(await tx.get(ref)).exists()) throw Error("Conta já processada");
      if (data) tx.update(ref, { ...data, updatedAt: serverTimestamp() });
      else tx.delete(ref);
    });
  return data
    ? updateDoc(
        doc(c, id),
        key === "categories" ? data : { ...data, updatedAt: serverTimestamp() }
      )
    : deleteDoc(doc(c, id));
}
export const settle = (uid, id, date) =>
  runTransaction(db, async (tx) => {
    const ref = doc(col(uid, "bills"), id),
      snap = await tx.get(ref);
    if (!snap.exists()) throw Error("Conta já processada");
    const { type, value, title, notes, categoryId } = snap.data();
    tx.set(doc(col(uid, "transactions")), {
      type,
      value,
      title,
      notes,
      categoryId,
      date,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    tx.delete(ref);
  });
