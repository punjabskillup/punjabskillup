const productionSiteUrl = "https://punjabskillup.in";

export function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!configuredUrl) return productionSiteUrl;

  try {
    const parsed = new URL(configuredUrl);
    if (["localhost", "127.0.0.1", "::1"].includes(parsed.hostname) || parsed.hostname.toLowerCase() === "your-domain") {
      return productionSiteUrl;
    }
    parsed.protocol = "https:";
    return parsed.origin;
  } catch {
    return productionSiteUrl;
  }
}
