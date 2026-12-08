import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  getUser: vi.fn(),
  rpc: vi.fn(),
  from: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`Unexpected redirect to ${path}`);
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

import DashboardPage from "./page";

describe("learner dashboard access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({
      data: {
        user: {
          id: "learner-id",
          email: "learner@example.com",
          user_metadata: { full_name: "New Learner" },
        },
      },
      error: null,
    });
    mocks.rpc.mockResolvedValue({ data: ["student"], error: null });
    mocks.from.mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { full_name: "New Learner" },
                error: null,
              }),
            }),
          }),
        };
      }

      return {
        select: () => ({
          eq: async () => ({ data: [], error: null }),
        }),
      };
    });
    mocks.createClient.mockResolvedValue({
      auth: { getUser: mocks.getUser },
      rpc: mocks.rpc,
      from: mocks.from,
    });
  });

  it("renders the dashboard when the learner has not saved a phone number", async () => {
    await expect(DashboardPage()).resolves.toBeDefined();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
