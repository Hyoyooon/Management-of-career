import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

/**
 * Firebase 연동 설정
 * 1) 프로젝트 루트에 `.env` 파일을 만들고 `.env.example`의 키를 채우거나,
 * 2) 아래 fallback 객체에 직접 Firebase 콘솔에서 발급받은 값을 입력해 주세요.
 */
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAD4wobuvZB45Sw6PK6MO74LEef-N44hL4',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'management-of-career.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'management-of-career',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'management-of-career.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '102698976034',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:102698976034:web:7dacd9db28c1b9c1f8db7b',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== 'YOUR_API_KEY' &&
    firebaseConfig.apiKey !== 'your-api-key-here' &&
    firebaseConfig.projectId &&
    firebaseConfig.projectId !== 'YOUR_PROJECT_ID' &&
    firebaseConfig.projectId !== 'your-project-id'
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { app, auth, db, googleProvider };
