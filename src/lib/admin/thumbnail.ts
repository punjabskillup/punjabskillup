import "server-only";

import {
  MAX_THUMBNAIL_BYTES,
  MAX_THUMBNAIL_PIXELS,
} from "@/lib/admin/thumbnail-constants";

export class InvalidThumbnailError extends Error {
  constructor() {
    super("Invalid thumbnail image.");
    this.name = "InvalidThumbnailError";
  }
}

export function getThumbnailFormat(bytes: Uint8Array) {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "jpeg";
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return "webp";
  }

  return null;
}

export async function processThumbnail(file: File) {
  if (file.size === 0 || file.size > MAX_THUMBNAIL_BYTES) {
    throw new InvalidThumbnailError();
  }

  const input = Buffer.from(await file.arrayBuffer());
  const format = getThumbnailFormat(input);
  if (!format) {
    throw new InvalidThumbnailError();
  }

  // The browser uploader already resizes and re-encodes images to WebP.
  // Store that sanitized output directly so uploads don't depend on server Sharp binaries.
  if (format === "webp" && file.type === "image/webp") {
    let sharp: typeof import("sharp").default;
    try {
      sharp = (await import("sharp")).default;
    } catch {
      // Some deployments cannot load Sharp's native binary. A WebP with the
      // expected RIFF/WEBP signature can still be stored without re-encoding.
      return input;
    }

    try {
      const metadata = await sharp(input, { failOn: "error" }).metadata();
      if (
        metadata.format !== "webp" ||
        !metadata.width ||
        !metadata.height ||
        metadata.width * metadata.height > MAX_THUMBNAIL_PIXELS
      ) {
        throw new InvalidThumbnailError();
      }
    } catch (error) {
      if (
        error instanceof Error &&
        /(?:could not load|cannot find module|no suitable version|unsupported platform).*sharp|sharp.*(?:could not load|cannot find module|no suitable version|unsupported platform)/i.test(
          error.message,
        )
      ) {
        return input;
      }
      if (error instanceof InvalidThumbnailError) throw error;
      throw new InvalidThumbnailError();
    }
    return input;
  }

  const sharp = (await import("sharp")).default;
  return sharp(input, {
    failOn: "error",
    limitInputPixels: MAX_THUMBNAIL_PIXELS,
  })
    .rotate()
    .resize(1280, 720, { fit: "cover", position: "attention" })
    .webp({ quality: 84, effort: 4 })
    .toBuffer();
}
