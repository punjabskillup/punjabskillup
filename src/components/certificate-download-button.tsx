"use client";

export function CertificateDownloadButton() {
  return (
    <button className="certificate-download-button" onClick={() => window.print()} type="button">
      Download
    </button>
  );
}
