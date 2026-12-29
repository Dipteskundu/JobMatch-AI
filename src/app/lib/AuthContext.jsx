"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "./apiClient";
import {
  emailAuthErrorMessage,
  firebaseSignOut,
  passwordSignIn,
  passwordSignUp,
  requestPasswordReset as requestFirebasePasswordReset,
} from "./firebase";

const AuthContext = createContext(null);
const TOKEN_KEY = "jwt_token";
const REFRESH_KEY = "refresh_token";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const res = await api.get("/api/auth/me");
    const profile = res.data?.success ? res.data.data : null;
    setUser(profile);
    if (!profile) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_KEY);
    }
    return profile;
  }, []);

  // Restore the session from the stored token on first load.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setLoading(false);
      return;
    }
    refreshUser()
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_KEY);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [refreshUser]);

  const login = async (email, password) => {
    try {
      const credential = await passwordSignIn(email, password);
      return await loginWithFirebase(credential.idToken);
    } catch (err) {
      return {
        success: false,
        message: emailAuthErrorMessage(err),
      };
    }
  };

  // Firebase verifies the selected social provider; the API then validates
  // the Firebase ID token and issues the same app session as email login.
  const loginWithFirebase = async (idToken, profile = null) => {
    try {
      const res = await api.post("/api/auth/firebase", { idToken, profile });
      if (!res.data?.success || !res.data.token) {
        return { success: false, message: res.data?.message || "Social sign-in failed" };
      }
      localStorage.setItem(TOKEN_KEY, res.data.token);
      if (res.data.refreshToken) localStorage.setItem(REFRESH_KEY, res.data.refreshToken);
      setUser(res.data.user);
      return { success: true, user: res.data.user };
    } catch (err) {
      return {
        success: false,
        message: err?.response?.data?.message || "Cannot reach the server. Please try again.",
      };
    }
  };

  const register = async (email, password, role = "candidate", displayName = "", nationalId = "", businessLicense = "") => {
    try {
      let credential;
      try {
        credential = await passwordSignUp(email, password, displayName);
      } catch (err) {
        // If Firebase account creation succeeded but profile sync failed, let
        // a retry sign in and finish creating the app profile.
        if (err?.code !== "auth/email-already-in-use") throw err;
        credential = await passwordSignIn(email, password);
      }
      return await loginWithFirebase(credential.idToken, {
        role,
        displayName,
        nationalId,
        businessLicense,
      });
    } catch (err) {
      return {
        success: false,
        message: emailAuthErrorMessage(err, "sign-up"),
      };
    }
  };

  const requestPasswordReset = async (email) => {
    try {
      await requestFirebasePasswordReset(email);
      return { success: true };
    } catch (err) {
      if (err?.code === "auth/user-not-found") return { success: true };
      return { success: false, message: emailAuthErrorMessage(err, "reset") };
    }
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (refreshToken) {
      // Best effort: revoke server-side, but never block sign-out.
      api.post("/api/auth/logout", { refreshToken }).catch(() => {});
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    setUser(null);
    await firebaseSignOut().catch(() => {});
  };

  const value = {
    user,
    userProfile: user,
    role: user?.role || null,
    isAuthenticated: Boolean(user),
    loading,
    // Kept for pages that wait on auth before fetching.
    firebaseReady: true,
    login,
    loginWithFirebase,
    logout,
    register,
    requestPasswordReset,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
