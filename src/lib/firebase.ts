// Firebase configuration and initialization
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getMessaging, getToken } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyDvc2vmG4y2CtYXOo9bUFdksIDmPlXhj_8",
  authDomain: "wallt-1d33f.firebaseapp.com",
  databaseURL: "https://wallt-1d33f-default-rtdb.firebaseio.com",
  projectId: "wallt-1d33f",
  storageBucket: "wallt-1d33f.firebasestorage.app",
  messagingSenderId: "1027961877008",
  appId: "1:1027961877008:web:7fb8827f8f52803cf6d095",
  measurementId: "G-WKTJV2T4B3"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const database = getDatabase(app);

// Messaging for PWA notifications
let messaging: any = null;
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  messaging = getMessaging(app);
}

export { messaging };