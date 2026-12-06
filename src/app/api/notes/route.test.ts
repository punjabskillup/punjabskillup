import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  getR2Bucket: vi.fn(),
  getR2Client: vi.fn(),
  getNoteFileType: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

vi.mock("@/lib/cloudflare/r2", () => ({
  getR2Bucket: mocks.getR2Bucket,
  getR2Client: mocks.getR2Client,
}));

vi.mock("@/lib/notes/files", () => ({
  MAX_NOTE_FILE_BYTES: 20 * 1024 * 1024,
  getNoteFileType: mocks.getNoteFileType,
  sanitizeNoteFileName: (fileName: string) => fileName,
}));

import { POST } from "./route";

const courseId = "00000000-0000-4000-8000-000000000001";
const userId = "00000000-0000-4000-8000-000000000002";

function setupAccess(role: string | null, isAdmin = false) {
  const membershipQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
  };
  membershipQuery.select.mockReturnValue(membershipQuery);
  membershipQuery.eq.mockReturnValue(membershipQuery);
  membershipQuery.maybeSingle.mockResolvedValue({
    data: role ? { role } : null,
    error: null,
  });

  const courseQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
  };
  courseQuery.select.mockReturnValue(courseQuery);
  courseQuery.eq.mockReturnValue(courseQuery);
  courseQuery.maybeSingle.mockResolvedValue({
    data: { id: courseId },
    error: null,
  });

  const noteInsert = vi.fn().mockReturnValue({
    select: vi.fn().mockReturnValue({
      single: vi.fn().mockResolvedValue({
        data: { id: "00000000-0000-4000-8000-000000000003" },
        error: null,
      }),
    }),
  });
  const notesQuery = { insert: noteInsert };
  const supabase = {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: userId } },
        error: null,
      }),
    },
    rpc: vi.fn().mockResolvedValue({ data: isAdmin, error: null }),
    from: vi.fn((table: string) => {
      if (table === "course_members") return membershipQuery;
      if (table === "courses") return courseQuery;
      if (table === "notes") return notesQuery;
      throw new Error(`Unexpected table: ${table}`);
    }),
  };

  mocks.createClient.mockResolvedValue(supabase);
  const send = vi.fn().mockResolvedValue(undefined);
  mocks.getR2Client.mockReturnValue({ send });
  mocks.getR2Bucket.mockReturnValue("notes");
  mocks.getNoteFileType.mockReturnValue({
    extension: ".pdf",
    contentType: "application/pdf",
  });

  return { supabase, send, noteInsert };
}

function createRequest() {
  const formData = new FormData();
  formData.set("course_id", courseId);
  formData.set("title", "Course material");
  formData.set("is_free", "true");
  formData.set("is_published", "on");
  formData.set("file", new File(["%PDF-1.7"], "material.pdf"));
  return new NextRequest("http://localhost/api/notes", {
    method: "POST",
    body: formData,
  });
}

describe("course material authorization", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("allows an assigned instructor to upload course materials", async () => {
    const { send, noteInsert } = setupAccess("instructor");

    const response = await POST(createRequest());

    expect(response.status).toBe(201);
    expect(send).toHaveBeenCalledOnce();
    expect(noteInsert).toHaveBeenCalledOnce();
  });

  it("rejects assistants before uploading any file", async () => {
    const { send, noteInsert } = setupAccess("assistant");

    const response = await POST(createRequest());

    expect(response.status).toBe(403);
    expect(send).not.toHaveBeenCalled();
    expect(noteInsert).not.toHaveBeenCalled();
  });

  it("rejects instructors who are not assigned to the selected course", async () => {
    const { send, noteInsert } = setupAccess(null);

    const response = await POST(createRequest());

    expect(response.status).toBe(403);
    expect(send).not.toHaveBeenCalled();
    expect(noteInsert).not.toHaveBeenCalled();
  });
});
