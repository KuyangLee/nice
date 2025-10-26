// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCauCykKutgzDi6qi3eRP5QRKjOMmw8nq0",
  authDomain: "customer-feedback-sentim-58ad4.firebaseapp.com",
  projectId: "customer-feedback-sentim-58ad4",
  storageBucket: "customer-feedback-sentim-58ad4.appspot.com", // ✅ fix this
  messagingSenderId: "908303208926",
  appId: "1:908303208926:web:911c358bd49afc32820d4f"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app); // ✅ must be exported
