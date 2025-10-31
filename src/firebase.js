// firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth"; 

const firebaseConfig = {
  apiKey: "AIzaSyBL8xFH4nJ-jOvgtxQux7VuaIyMGMVptVI",  
  authDomain: "recipeapp-81cab.firebaseapp.com",
  projectId: "recipeapp-81cab", 
  storageBucket: "recipeapp-81cab.appspot.com",
  messagingSenderId: "95568561199",
  appId: "1:95568561199:web:XXXXXXXXXXXX", 
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);
const auth = getAuth(app);


export { db, auth };
