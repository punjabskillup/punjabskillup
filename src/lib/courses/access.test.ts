import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

import { requireCourseAccess } from "./access";

function setup({
  role,
  user = { id: "00000000-0000-4000-8000-000000000001" },
  isAdmin = false,
  membershipError = null,
}: {
  role: string | null;
  user?: { id: string } | null;
  isAdmin?: boolean;
  membershipError?: { message: string } | null;
}) {
  const membershipQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
  };
  membershipQuery.select.mockReturnValue(membershipQuery);
  membershipQuery.eq.mockReturnValue(membershipQuery);
  membershipQuery.maybeSingle.mockResolvedValue({
    data: role ? { role } : null,
    error: membershipError,
  });

  const supabase = {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user },
        error: null,
      }),
    },
    rpc: vi.fn().mockResolvedValue({ data: isAdmin, error: null }),
    from: vi.fn().mockReturnValue(membershipQuery),
  };
  mocks.createClient.mockResolvedValue(supabase);
  return { supabase, membershipQuery };
}

describe("course mutation access checks", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("allows an assigned instructor and checks their course membership", async () => {
    const { supabase, membershipQuery } = setup({ role: "instructor" });

    const result = await requireCourseAccess(
      "00000000-0000-4000-8000-000000000002",
      ["owner", "instructor", "admin"],
    );

    expect(result.access?.role).toBe("instructor");
    expect(supabase.auth.getUser).toHaveBeenCalledOnce();
    expect(membershipQuery.eq).toHaveBeenCalledWith(
      "user_id",
      "00000000-0000-4000-8000-000000000001",
    );
  });

  it("denies assistants when the mutation requires an editor", async () => {
    setup({ role: "assistant" });

    const result = await requireCourseAccess(
      "00000000-0000-4000-8000-000000000002",
      ["owner", "instructor", "admin"],
    );

    expect(result.access).toBeNull();
    expect(result.response?.status).toBe(403);
  });

  it("requires a signed-in user before querying course roles", async () => {
    const { supabase } = setup({ role: null, user: null });

    const result = await requireCourseAccess(
      "00000000-0000-4000-8000-000000000002",
      ["owner", "instructor", "admin"],
    );

    expect(result.response?.status).toBe(401);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("fails closed when the membership query cannot be verified", async () => {
    setup({
      role: null,
      membershipError: { message: "database unavailable" },
    });

    const result = await requireCourseAccess(
      "00000000-0000-4000-8000-000000000002",
      ["owner", "instructor", "admin"],
    );

    expect(result.response?.status).toBe(503);
  });
});
