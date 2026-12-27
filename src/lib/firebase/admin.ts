// Firebase Admin SDK — server-only.
// NEVER import this in client components or pages marked 'use client'.
// Used for: Firestore writes/reads with elevated access, setting custom claims,
// and all GitHub Actions background workers.

import type { App } from 'firebase-admin/app';
import type { Firestore } from 'firebase-admin/firestore';
import type { Auth } from 'firebase-admin/auth';

let adminApp: App | null = null;

function getAdminApp(): App | null {
  if (adminApp) return adminApp;

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim().replace(/^["']|["']$/g, '');
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim().replace(/^["']|["']$/g, '');
  const privateKey = process.env.FIREBASE_PRIVATE_KEY
    ?.trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    // Admin credentials not configured – return null so callers can fall back.
    console.warn('[firebase/admin] Missing FIREBASE_* env vars – admin SDK disabled.');
    return null;
  }

  try {
    // Lazy-require so a packaging/runtime issue in serverless never crashes module load
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { initializeApp, getApps, cert } = require('firebase-admin/app') as typeof import('firebase-admin/app');

    // Already initialised (e.g. hot-reload in dev)
    const existing = getApps();
    if (existing.length > 0) {
      adminApp = existing[0];
      return adminApp;
    }

    adminApp = initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
    });
    return adminApp;
  } catch (err) {
    console.error('[firebase/admin] initializeApp error:', err);
    return null;
  }
}

export function getAdminFirestore(): Firestore | null {
  const app = getAdminApp();
  if (!app) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getFirestore } = require('firebase-admin/firestore') as typeof import('firebase-admin/firestore');
    return getFirestore(app);
  } catch (err) {
    console.error('[firebase/admin] getFirestore error:', err);
    return null;
  }
}

export function getAdminAuth(): Auth {
  const app = getAdminApp();
  if (!app) {
    throw new Error('Firebase Admin SDK is not initialized.');
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getAuth } = require('firebase-admin/auth') as typeof import('firebase-admin/auth');
  return getAuth(app);
}
