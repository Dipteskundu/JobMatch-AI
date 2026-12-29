// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { push, auth } = vi.hoisted(() => ({
  push: vi.fn(),
  auth: {
    user: { uid: "candidate-1", role: "candidate" },
    role: "candidate",
    isAuthenticated: true,
    loading: false,
  },
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "job-1" }),
  useRouter: () => ({ push }),
}));
vi.mock("../../lib/AuthContext", () => ({
  useAuth: () => auth,
}));
vi.mock("../../lib/apiClient", () => ({
  default: { get: vi.fn(), post: vi.fn() },
  API_BASE: "http://localhost:5001",
}));
vi.mock("../../components/Navbar/Navbar", () => ({ default: () => null }));
vi.mock("../../components/Footer/Footer", () => ({ default: () => null }));

import api from "../../lib/apiClient";
import JobDetailsPage from "./page";

const job = {
  _id: "job-1",
  title: "Frontend Developer",
  company: "Acme",
  location: "Remote",
  employmentType: "Full-time",
  salary: "$80,000",
  status: "approved",
  skills: ["React"],
};

beforeEach(() => {
  vi.clearAllMocks();
  auth.user = { uid: "candidate-1", role: "candidate" };
  auth.role = "candidate";
  api.get.mockResolvedValue({ data: { data: job } });
});

afterEach(cleanup);

describe("JobDetailsPage actions", () => {
  it("shows a share action at the top and one apply action after Required Skills", async () => {
    render(<JobDetailsPage />);

    const requiredSkills = await screen.findByText("Required Skills");
    const shareButton = screen.getByRole("button", {
      name: "Share Frontend Developer",
    });
    const saveButton = screen.getByRole("button", { name: "Save job" });
    const applyButtons = screen.getAllByRole("button", { name: "Apply Now" });

    expect(applyButtons).toHaveLength(1);
    expect(shareButton.parentElement).toBe(saveButton.parentElement);
    expect(shareButton.parentElement).toHaveClass(
      "col-start-2",
      "row-start-1",
      "sm:ml-auto",
    );
    expect(
      screen.getByRole("heading", { name: "Frontend Developer" }).parentElement,
    ).toHaveClass("col-span-2", "row-start-2", "sm:flex-1");
    expect(
      shareButton.compareDocumentPosition(requiredSkills) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      requiredSkills.compareDocumentPosition(applyButtons[0]) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("disables job applications for admins", async () => {
    auth.user = { uid: "admin-1", role: "admin" };
    auth.role = "admin";
    render(<JobDetailsPage />);

    const applyButton = await screen.findByRole("button", { name: "Candidates Only" });
    expect(applyButton).toBeDisabled();
    fireEvent.click(applyButton);
    expect(api.post).not.toHaveBeenCalled();
  });

  it("fails closed when the pre-apply check cannot be reached", async () => {
    api.post.mockRejectedValueOnce(new Error("network unavailable"));
    render(<JobDetailsPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Apply Now" }));
    fireEvent.click(await screen.findByRole("button", { name: "Yes, apply" }));

    expect(await screen.findByText("Could not verify application eligibility. Please retry.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalledWith("/skill-gap-analysis/job-1");
  });
});
