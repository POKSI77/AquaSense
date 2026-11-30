import { initializeApp, getApps, getApp } from 'firebase/app'
import { getDatabase } from 'firebase/database'

const firebaseConfig = {
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://aquasense-iot-a06db-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'aquasense-iot-a06db',
  ...(import.meta.env.VITE_FIREBASE_API_KEY && {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  }),
  ...(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN && {
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  }),
  ...(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET && {
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  }),
  ...(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID && {
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  }),
  ...(import.meta.env.VITE_FIREBASE_APP_ID && {
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  }),
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)

export const db = getDatabase(app)
export const AQUASENSE_ROOT = 'aquasense'
