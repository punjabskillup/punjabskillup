import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

import { POST } from "./route";

const userId = "00000000-0000-4000-8000-000000000001";

function setup({
  isAdmin = false,
  hasInstructorRole = false,
  isLegacyCourseEditor = false,
}: {
  isAdmin?: boolean;
  hasInstructorRole?: boolean;
  isLegacyCourseEditor?: boolean;
}) {
  const insert = vi.fn().mockReturnValue({
    select: vi.fn().mockReturnValue({
      single: vi.fn().mockResolvedValue({
        data: {
          id: "00000000-0000-4000-8000-000000000002",
          slug: "course-title-12345678",
          title: "Course title",
          description: "",
          thumbnail_url: null,
          price_inr: 0,
          is_published: false,
          workflow_status: "draft",
          created_by: userId,
        },
        error: null,
      }),
    }),
  });
  const supabase = {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: userId } },
        error: null,
      }),
    },
    rpc: vi.fn((name: string) =>
      Promise.resolve({
        data:
          name === "is_admin"
            ? isAdmin
            : name === "has_role"
              ? hasInstructorRole
              : isLegacyCourseEditor,
        error: null,
      }),
    ),
    from: vi.fn((table: string) => {
      if (table !== "courses") throw new Error(`Unexpected table: ${table}`);
      return { insert };
    }),
  };
  mocks.createClient.mockResolvedValue(supabase);
  return { supabase, insert };
}

function createRequest(payload: unknown) {
  return new NextRequest("http://localhost/api/courses", {
    method: "POST",
    headers: {
      origin: "http://localhost",
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

describe("course creation API", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("allows an approved instructor role to create a draft course", async () => {
    const { supabase, insert } = setup({ hasInstructorRole: true });

    const response = await POST(
      createRequest({ title: "  Course title  " }),
    );

    expect(response.status).toBe(201);
    expect(supabase.auth.getUser).toHaveBeenCalledOnce();
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Course title",
        description: "",
        price_inr: 0,
        is_published: false,
        created_by: userId,
      }),
    );
  });

  it("does not create courses for users without instructor or admin access", async () => {
    const { insert } = setup({});

    const response = await POST(createRequest({ title: "Course title" }));

    expect(response.status).toBe(403);
    expect(insert).not.toHaveBeenCalled();
  });
});
