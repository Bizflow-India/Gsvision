import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  projectId: "gsvision-120e5",
  authDomain: "gsvision-120e5.firebaseapp.com",
  apiKey: "AIzaSyDummyKeyForAuthExchangeClientInit001", // Client SDK auth initialization
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export default app;
