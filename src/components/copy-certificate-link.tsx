"use client";

import { useState } from "react";

export function CopyCertificateLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button className="certificate-copy-link" onClick={copyLink} type="button">
      {copied ? "Copied" : "Copy certificate link"}
    </button>
  );
}
