import { initializeApp, getApps } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Separate named Firebase app: keep Doctor Partnership records in the portal's
// existing medical-academic-app project, never in the host application's database.
const APP_NAME = 'doctor-partnership-applicant';
const config = {
  apiKey: 'AIzaSyBn56HOZ5b8-LeY_YgHk8mOHdHeEnumKBY',
  authDomain: 'medical-academic-app.firebaseapp.com',
  projectId: 'medical-academic-app',
  storageBucket: 'medical-academic-app.firebasestorage.app',
  messagingSenderId: '638151576922',
  appId: '1:638151576922:web:e60031c05a92ed897d3763',
};

const app = getApps().find(item => item.name === APP_NAME) || initializeApp(config, APP_NAME);
export const partnershipAuth = getAuth(app);\nconst adminApp = getApps().find(item => item.name === 'doctor-partnership-admin') || initializeApp(config, 'doctor-partnership-admin');\nexport const partnershipAdminAuth = getAuth(adminApp);
export const partnershipDb = getFirestore(app);

// Keep anonymous applicant identity available for same-device status tracking.
export const partnershipAuthReady = setPersistence(partnershipAuth, browserLocalPersistence);\nexport const partnershipAdminAuthReady = setPersistence(partnershipAdminAuth, browserLocalPersistence);
