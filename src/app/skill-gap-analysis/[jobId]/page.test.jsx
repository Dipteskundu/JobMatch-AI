// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { auth, push, replace } = vi.hoisted(() => ({
  auth: {
    user: { uid: "candidate-1", email: "candidate@example.test", role: "candidate" },
    isAuthenticated: true,
    loading: false,
  },
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace, back: vi.fn() }),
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
import SkillGapAnalysisPage from "./page";

beforeEach(() => {
  vi.clearAllMocks();
  auth.user = {
    uid: "candidate-1",
    email: "candidate@example.test",
    role: "candidate",
  };
  auth.isAuthenticated = true;
  auth.loading = false;
  api.get.mockImplementation((path) => {
    if (path === "/api/jobs/job-1") {
      return Promise.resolve({
        status: 200,
        data: { data: { title: "Frontend Developer", company: "Acme" } },
      });
    }
    if (path === "/api/skill-gap/job-1/candidate-1") {
      return Promise.resolve({
        data: {
          success: true,
          data: {
            matchScore: 100,
            matchedSkills: ["React"],
            missingSkills: [],
            suggestions: [],
          },
        },
      });
    }
    throw new Error(`Unexpected GET request: ${path}`);
  });
  api.post.mockResolvedValue({ status: 201, data: { success: true } });
});

afterEach(cleanup);

describe("SkillGapAnalysisPage", () => {
  it("submits a skill-verified candidate application using the Axios response", async () => {
    render(<SkillGapAnalysisPage params={{ jobId: "job-1" }} />);

    fireEvent.click(await screen.findByRole("button", { name: "Submit Application" }));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/applications");
    });
    expect(api.post).toHaveBeenCalledWith("/api/jobs/job-1/apply", {
      jobTitle: "Frontend Developer",
      company: "Acme",
      location: "",
    });
  });

  it("redirects non-candidates away from the application analysis", async () => {
    auth.user = { uid: "admin-1", role: "admin" };
    render(<SkillGapAnalysisPage params={{ jobId: "job-1" }} />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/jobs");
    });
    expect(api.post).not.toHaveBeenCalled();
  });
});
