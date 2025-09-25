import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCauCykKutgzDi6qi3eRP5QRKjOMmw8nq0",
  authDomain: "customer-feedback-sentim-58ad4.firebaseapp.com",
  projectId: "customer-feedback-sentim-58ad4",
  storageBucket: "customer-feedback-sentim-58ad4.firebasestorage.app",
  messagingSenderId: "908303208926",
  appId: "1:908303208926:web:911c358bd49afc32820d4f"
};

const app = initializeApp(firebaseConfig);

// Services
export const auth = getAuth(app);
export const db = getFirestore(app);