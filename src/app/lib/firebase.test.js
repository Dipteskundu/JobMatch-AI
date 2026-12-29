// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { currentUser: null },
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
}));

vi.mock("firebase/app", () => ({
  getApps: () => [{}],
  getApp: () => ({}),
  initializeApp: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  GithubAuthProvider: class GithubAuthProvider {},
  GoogleAuthProvider: class GoogleAuthProvider {
    setCustomParameters() {}
  },
  getAuth: () => mocks.auth,
  signInWithPopup: vi.fn(),
  signInWithEmailAndPassword: mocks.signInWithEmailAndPassword,
  createUserWithEmailAndPassword: mocks.createUserWithEmailAndPassword,
  sendPasswordResetEmail: mocks.sendPasswordResetEmail,
  signOut: mocks.signOut,
  updateProfile: mocks.updateProfile,
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.resetModules();
});

describe("Firebase email authentication", () => {
  it("sends password reset mail with a return URL to sign in", async () => {
    window.history.replaceState({}, "", "/signin");
    const { requestPasswordReset } = await import("./firebase.js");

    await requestPasswordReset(" person@example.com ");

    expect(mocks.sendPasswordResetEmail).toHaveBeenCalledWith(
      mocks.auth,
      "person@example.com",
      expect.objectContaining({
        url: `${window.location.origin}/signin`,
        handleCodeInApp: false,
      }),
    );
  });

  it("signs in with Firebase and returns an ID token for backend exchange", async () => {
    const user = { getIdToken: vi.fn().mockResolvedValue("firebase-id-token") };
    mocks.signInWithEmailAndPassword.mockResolvedValue({ user });
    const { passwordSignIn } = await import("./firebase.js");

    await expect(passwordSignIn(" person@example.com ", "pass1234")).resolves.toEqual({
      user,
      idToken: "firebase-id-token",
    });
    expect(mocks.signInWithEmailAndPassword).toHaveBeenCalledWith(
      mocks.auth,
      "person@example.com",
      "pass1234",
    );
  });

  it("maps unknown reset accounts to a non-enumerating message", async () => {
    const { emailAuthErrorMessage } = await import("./firebase.js");
    expect(emailAuthErrorMessage({ code: "auth/user-not-found" }, "reset")).toMatch(
      /If an account exists/,
    );
  });
});
