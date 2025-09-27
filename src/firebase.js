import { initializeApp } from "firebase/app";
import { getStorage } from "firebase/storage";
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDnkhN4vdjrA6WDQZef0m8nqwe5z-6-gGM",
  authDomain: "capapp-504a8.firebaseapp.com",
  databaseURL: "https://capapp-504a8-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "capapp-504a8",
  storageBucket: "capapp-504a8.appspot.com",
  messagingSenderId: "395473041222",
  appId: "1:395473041222:web:460bc7b7d9ec79242a5747"
};

const app = initializeApp(firebaseConfig);
const storage = getStorage(app);
const auth = getAuth(app);
const db = getFirestore(app);

export { storage, auth, db };