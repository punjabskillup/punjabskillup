export const BLOG_SITE_ORIGIN = "https://blogs.punjabskillup.in";

export function blogAbsoluteUrl(path: string) {
  return new URL(path.replace(/^\/+/, ""), `${BLOG_SITE_ORIGIN}/`).toString();
}
