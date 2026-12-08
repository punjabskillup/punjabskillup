"use client";

import Image from "next/image";
import { useState } from "react";
import { isCloudinaryImageUrl } from "@/lib/images";

function isHttpImageUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function CourseThumbnailUrlField({
  value,
  fallbackImageUrl = null,
}: {
  value: string;
  fallbackImageUrl?: string | null;
}) {
  const [imageUrl, setImageUrl] = useState(value);
  const [imageFailed, setImageFailed] = useState(false);
  const isValidUrl = imageUrl.trim() === "" || isHttpImageUrl(imageUrl.trim());
  const previewUrl = imageUrl.trim()
    ? isHttpImageUrl(imageUrl.trim())
      ? imageUrl.trim()
      : null
    : fallbackImageUrl;

  return (
    <section className="manage-thumbnail-card" aria-labelledby="thumbnail-heading">
      <h2 id="thumbnail-heading">Course thumbnail</h2>
      <div className="manage-thumbnail-preview">
        {previewUrl && !imageFailed ? (
          <Image
            key={previewUrl}
            src={previewUrl}
            alt="Course thumbnail preview"
            fill
            sizes="(max-width: 720px) 100vw, 560px"
            unoptimized={!isCloudinaryImageUrl(previewUrl)}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span>{imageFailed ? "This image URL could not be loaded." : "No thumbnail URL provided"}</span>
        )}
      </div>
      <label className="manage-field">
        Image URL
        <input
          name="thumbnail_url"
          type="url"
          maxLength={2048}
          value={imageUrl}
          placeholder="https://res.cloudinary.com/..."
          onChange={(event) => {
            setImageUrl(event.currentTarget.value);
            setImageFailed(false);
          }}
          aria-invalid={!isValidUrl}
        />
        <span className="manage-field-hint">
          Paste a direct, publicly accessible image URL. Cloudinary image delivery URLs are supported.
        </span>
        {!isValidUrl && (
          <span className="manage-field-hint" role="alert">
            Enter a valid HTTP or HTTPS image URL.
          </span>
        )}
        {imageFailed && imageUrl.trim() && (
          <span className="manage-field-hint" role="alert">
            The image could not be fetched. Check that the URL opens an image and is publicly accessible.
          </span>
        )}
      </label>
    </section>
  );
}
