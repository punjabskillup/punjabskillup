import type { createClient } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

export type PublishedCourseCatalogEntry = {
  id: string;
  slug: string;
  title: string;
  description: string;
  price_inr: number;
  duration_label: string | null;
  medium: string | null;
  batch_start_date: string | null;
  thumbnail_path: string | null;
  created_at: string;
};

export type PublishedFreeLectureEntry = {
  id: string;
  title: string;
  duration_seconds: number | null;
  created_at: string;
  course_id: string;
  course_slug: string;
  course_title: string;
  thumbnail_path: string | null;
};

export async function createSignedThumbnailUrls(
  supabase: ServerClient,
  paths: readonly (string | null)[],
) {
  const isR2Path = (path: string) => path.startsWith("r2/courses/");
  const supabasePaths = [...new Set(
    paths.filter(
      (path): path is string => path !== null && path.length > 0 && !isR2Path(path),
    ),
  )];
  const signedUrls = new Map<string, string | null>();
  const pathErrors = new Map<string, string>();

  if (supabasePaths.length > 0) {
    const { data, error } = await supabase.storage
      .from("course-thumbnails")
      .createSignedUrls(supabasePaths, 3600);

    if (error) {
      return { urls: paths.map(() => null), error: error.message };
    }
    for (const { path, signedUrl, error: pathError } of data) {
      if (path) {
        signedUrls.set(path, signedUrl ?? null);
        if (pathError) pathErrors.set(path, pathError);
      }
    }
  }

  if (paths.every((path) => !path)) {
    return { urls: paths.map(() => null), error: null };
  }
  const urls = paths.map((path) => {
    if (!path) return null;
    if (isR2Path(path)) {
      return `/api/course-thumbnails/${path
        .split("/")
        .map(encodeURIComponent)
        .join("/")}`;
    }
    return signedUrls.get(path) ?? null;
  });

  return {
    urls,
    error: [...pathErrors.values()][0] ?? null,
  };
}
