"use client";

/**
 * Firebase client setup for Google and GitHub sign-in.
 *
 * All configuration is read from the frontend .env file by name —
 * NEXT_PUBLIC_FIREBASE_* — and is never hardcoded here. The app's identity
 * system remains the backend JWT (see lib/AuthContext.jsx); Firebase only
 * performs the Google account chooser and issues the short-lived ID token
 * that the backend verifies before issuing the app session.
 */
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail as firebaseSendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  GithubAuthProvider,
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

/** Initialize Firebase exactly once per page load. */
export function getFirebaseApp() {
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

/** Lazily get the Firebase Auth instance (client-side only). */
export function getFirebaseAuth() {
  return getAuth(getFirebaseApp());
}

export async function passwordSignIn(email, password) {
  const credential = await signInWithEmailAndPassword(
    getFirebaseAuth(),
    email.trim(),
    password,
  );
  return { user: credential.user, idToken: await credential.user.getIdToken() };
}

export async function passwordSignUp(email, password, displayName = "") {
  const credential = await createUserWithEmailAndPassword(
    getFirebaseAuth(),
    email.trim(),
    password,
  );
  if (displayName.trim()) {
    await updateProfile(credential.user, { displayName: displayName.trim() });
  }
  return { user: credential.user, idToken: await credential.user.getIdToken() };
}

export function requestPasswordReset(email) {
  return firebaseSendPasswordResetEmail(getFirebaseAuth(), email.trim(), {
    url: `${window.location.origin}/signin`,
    handleCodeInApp: false,
  });
}

export function firebaseSignOut() {
  return signOut(getFirebaseAuth());
}

export function emailAuthErrorMessage(error, action = "sign-in") {
  switch (error?.code) {
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/weak-password":
      return "Choose a password with at least 6 characters.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Invalid email or password.";
    case "auth/user-not-found":
      return action === "reset"
        ? "If an account exists for this email, a reset link is on the way."
        : "Invalid email or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a little and try again.";
    case "auth/network-request-failed":
      return "Network problem. Check your connection and try again.";
    case "auth/operation-not-allowed":
      return "Email and password sign-in is not enabled for this Firebase project.";
    case "auth/unauthorized-continue-uri":
    case "auth/unauthorized-domain":
      return "This domain is not authorized in the Firebase console.";
    default:
      return action === "reset"
        ? "We couldn't send the reset email. Please try again."
        : "Sign-in failed. Please try again.";
  }
}

/**
 * Opens the selected social provider popup.
 * Resolves with the Firebase ID token (which the backend verifies) plus the
 * basic Google profile for the UI. Rejects if the user closes the popup.
 */
export async function socialSignIn(providerName) {
  const auth = getFirebaseAuth();
  let provider;
  if (providerName === "google") {
    provider = new GoogleAuthProvider();
    // Always show the account chooser so users can switch Google accounts.
    provider.setCustomParameters({ prompt: "select_account" });
  } else if (providerName === "github") {
    provider = new GithubAuthProvider();
    provider.addScope("read:user");
    provider.addScope("user:email");
  } else {
    throw new Error("Unsupported sign-in provider.");
  }

  const result = await signInWithPopup(auth, provider);
  const idToken = await result.user.getIdToken();

  return {
    idToken,
    profile: {
      email: result.user.email,
      displayName: result.user.displayName,
      photoURL: result.user.photoURL,
    },
  };
}

/** Map common Firebase auth errors to short, user-friendly messages. */
export function socialSignInErrorMessage(error, providerName = "social") {
  const providerLabel = providerName === "github" ? "GitHub" : "Google";
  switch (error?.code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return `${providerLabel} sign-in window was closed before finishing.`;
    case "auth/popup-blocked":
      return `Your browser blocked the ${providerLabel} sign-in window. Allow popups and try again.`;
    case "auth/account-exists-with-different-credential":
      return "This email is already used with a different sign-in method.";
    case "auth/network-request-failed":
      return `Network problem during ${providerLabel} sign-in. Check your connection and try again.`;
    case "auth/operation-not-allowed":
      return `${providerLabel} sign-in is not enabled yet for this Firebase project.`;
    case "auth/unauthorized-domain":
      return "This domain is not authorized for sign-in in the Firebase console.";
    case "auth/configuration-not-found":
      return "Firebase authentication is not configured for this project yet.";
    default:
      return `${providerLabel} sign-in failed. Please try again.`;
  }
}
