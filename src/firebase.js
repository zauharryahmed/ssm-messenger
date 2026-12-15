import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  initializeAuth,
  inMemoryPersistence,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

/**
 * Konfigurasi Firebase mandiri untuk SSM (Sapa Sapa Messenger).
 */
const firebaseConfig = {
  apiKey: 'AIzaSyBDlN2RrtGPkbrK3vAshTluKX-9t8yqwAU',
  authDomain: 'ssm-messenger.firebaseapp.com',
  projectId: 'ssm-messenger',
  storageBucket: 'ssm-messenger.firebasestorage.app',
  messagingSenderId: '831982761500',
  appId: '1:831982761500:web:4cd7df075442d25ebf11d9',
  measurementId: 'G-CF1VY5K25P',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith('YOUR_')
);

const app = initializeApp(firebaseConfig);

// Gunakan fallback persistence agar Android WebView (AppMint) tidak mereset sesi saat login
export const auth = initializeAuth(app, {
  persistence: [
    browserLocalPersistence,
    browserSessionPersistence,
    inMemoryPersistence,
  ],
});

export const db = getFirestore(app);