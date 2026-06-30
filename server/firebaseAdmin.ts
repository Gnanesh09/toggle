import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

if (!getApps().length) {
  try {
    // Uses GOOGLE_APPLICATION_CREDENTIALS if set, otherwise falls back to metadata server in GCF/Cloud Run
    initializeApp();
    console.log("Firebase Admin initialized");
  } catch (error) {
    console.error("Firebase Admin initialization failed", error);
  }
}

export const adminDb: any = null;
