import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBDlN2RrtGPkbrK3vAshTluKX-9t8yqwAU',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'ssm-messenger.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'ssm-messenger',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'ssm-messenger.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '831982761500',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:831982761500:web:4cd7df075442d25ebf11d9',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-CF1VY5K25P',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith('YOUR_')
);

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);