// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  requestPasswordReset: vi.fn(),
  push: vi.fn(),
}));

vi.mock("../lib/AuthContext", () => ({
  useAuth: () => ({ login: mocks.login, requestPasswordReset: mocks.requestPasswordReset }),
}));

vi.mock("../components/common/AuthShell", () => ({
  default: ({ children }) => <div>{children}</div>,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>,
}));

import SignInPage from "./page";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("sign-in password reset", () => {
  it("sends the entered email through Firebase reset handling and shows a generic confirmation", async () => {
    mocks.requestPasswordReset.mockResolvedValue({ success: true });
    render(<SignInPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Forgot password?" }));
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "person@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    await waitFor(() => expect(mocks.requestPasswordReset).toHaveBeenCalledWith("person@example.com"));
    expect((await screen.findByRole("status")).textContent).toMatch(/If an account exists/);
  });

  it("shows Firebase reset errors without closing the form", async () => {
    mocks.requestPasswordReset.mockResolvedValue({ success: false, message: "Too many attempts." });
    render(<SignInPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Forgot password?" }));
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "person@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect((await screen.findByRole("alert")).textContent).toContain("Too many attempts.");
    expect(screen.getByRole("button", { name: "Send reset link" })).toBeTruthy();
  });
});
