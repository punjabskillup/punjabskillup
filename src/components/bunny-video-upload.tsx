"use client";

import { useState } from "react";
import { CloudUpload } from "lucide-react";

type UploadSetup = {
  videoId: string;
  libraryId: string;
  signature: string;
  expires: number;
  endpoint: string;
  fileType: string;
  fileName: string;
};

type SavedUpload = {
  videoId: string;
  location: string;
  fileName: string;
  fileSize: number;
  lastModified: number;
};

function inferVideoType(file: File) {
  if (["video/mp4", "video/webm", "video/quicktime", "video/x-matroska"].includes(file.type)) {
    return file.type;
  }
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "mp4" || extension === "m4v") return "video/mp4";
  if (extension === "webm") return "video/webm";
  if (extension === "mov") return "video/quicktime";
  if (extension === "mkv") return "video/x-matroska";
  return null;
}

function encodeMetadata(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function createTusResource(file: File, setup: UploadSetup) {
  return new Promise<string>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", setup.endpoint);
    request.setRequestHeader("Tus-Resumable", "1.0.0");
    request.setRequestHeader("Upload-Length", String(file.size));
    request.setRequestHeader(
      "Upload-Metadata",
      `filetype ${encodeMetadata(setup.fileType)},title ${encodeMetadata(setup.fileName)}`,
    );
    request.setRequestHeader("AuthorizationSignature", setup.signature);
    request.setRequestHeader("AuthorizationExpire", String(setup.expires));
    request.setRequestHeader("LibraryId", setup.libraryId);
    request.setRequestHeader("VideoId", setup.videoId);
    request.onload = () => {
      const location = request.getResponseHeader("Location");
      if (request.status !== 201 || !location) {
        reject(new Error("Bunny Stream did not start the upload. Check the file and try again."));
        return;
      }
      resolve(new URL(location, setup.endpoint).toString());
    };
    request.onerror = () => reject(new Error("Could not connect to Bunny Stream. Check your connection and retry."));
    request.send();
  });
}

function getTusOffset(setup: UploadSetup, location: string) {
  return new Promise<number>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("HEAD", location);
    request.setRequestHeader("Tus-Resumable", "1.0.0");
    request.setRequestHeader("AuthorizationSignature", setup.signature);
    request.setRequestHeader("AuthorizationExpire", String(setup.expires));
    request.setRequestHeader("LibraryId", setup.libraryId);
    request.setRequestHeader("VideoId", setup.videoId);
    request.onload = () => {
      const offset = Number(request.getResponseHeader("Upload-Offset"));
      if (request.status !== 200 || !Number.isFinite(offset)) {
        reject(new Error("This upload can no longer be resumed. Start a new upload."));
        return;
      }
      resolve(offset);
    };
    request.onerror = () => reject(new Error("Could not reconnect to the saved upload. Please retry."));
    request.send();
  });
}

function uploadTusChunks(file: File, setup: UploadSetup, location: string, initialOffset: number, onProgress: (value: number) => void) {
  const chunkSize = 8 * 1024 * 1024;
  return new Promise<void>((resolve, reject) => {
    let offset = initialOffset;

    const sendChunk = (attempt = 0) => {
      if (offset >= file.size) {
        onProgress(100);
        resolve();
        return;
      }
      const start = offset;
      const end = Math.min(file.size, start + chunkSize);
      const request = new XMLHttpRequest();
      request.open("PATCH", location);
      request.setRequestHeader("Tus-Resumable", "1.0.0");
      request.setRequestHeader("Upload-Offset", String(start));
      request.setRequestHeader("Content-Type", "application/offset+octet-stream");
      request.setRequestHeader("AuthorizationSignature", setup.signature);
      request.setRequestHeader("AuthorizationExpire", String(setup.expires));
      request.setRequestHeader("LibraryId", setup.libraryId);
      request.setRequestHeader("VideoId", setup.videoId);
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(Math.floor(((start + event.loaded) / file.size) * 100));
      };
      const recoverChunk = () => {
        if (attempt >= 3) {
          reject(new Error("The upload connection was interrupted. Please try uploading again."));
          return;
        }
        void getTusOffset(setup, location)
          .then((serverOffset) => {
            offset = serverOffset;
            sendChunk(attempt + 1);
          })
          .catch(() => reject(new Error("The upload connection was interrupted. Please try uploading again.")));
      };
      request.onload = () => {
        if (request.status !== 204) {
          if (request.status === 409 || request.status >= 500) recoverChunk();
          else reject(new Error("Bunny Stream could not accept a video chunk. Please retry the upload."));
          return;
        }
        offset = Number(request.getResponseHeader("Upload-Offset") ?? end);
        sendChunk();
      };
      request.onerror = recoverChunk;
      request.send(file.slice(start, end));
    };

    sendChunk();
  });
}

export function BunnyVideoUpload({
  courseId,
  lessonTitle,
  onUploaded,
}: {
  courseId: string;
  lessonTitle: string;
  onUploaded: (videoId: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload() {
    if (!file || busy) return;
    const fileType = inferVideoType(file);
    if (!fileType) {
      setMessage("Choose an MP4, MOV, WebM, or MKV video.");
      return;
    }
    setBusy(true);
    setProgress(0);
    setMessage("Preparing secure upload…");
    try {
      const storageKey = `punjabskillup:bunny-upload:${courseId}:${file.name}:${file.size}:${file.lastModified}`;
      const savedValue = localStorage.getItem(storageKey);
      let savedUpload: SavedUpload | null = null;
      if (savedValue) {
        try {
          const parsed: unknown = JSON.parse(savedValue);
          if (typeof parsed === "object" && parsed !== null && "videoId" in parsed && "location" in parsed && "fileName" in parsed && "fileSize" in parsed && "lastModified" in parsed && typeof parsed.videoId === "string" && typeof parsed.location === "string" && parsed.fileName === file.name && parsed.fileSize === file.size && parsed.lastModified === file.lastModified) {
            savedUpload = parsed as SavedUpload;
          }
        } catch {
          localStorage.removeItem(storageKey);
        }
      }
      const response = await fetch(`/api/courses/${encodeURIComponent(courseId)}/videos/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: lessonTitle.trim() || file.name,
          fileName: file.name,
          fileSize: file.size,
          fileType,
          ...(savedUpload ? { resumeVideoId: savedUpload.videoId } : {}),
        }),
      });
      const setup: unknown = await response.json();
      if (!response.ok || typeof setup !== "object" || setup === null || !("videoId" in setup)) {
        const errorMessage = typeof setup === "object" && setup !== null && "message" in setup && typeof setup.message === "string"
          ? setup.message
          : "Could not prepare the Bunny Stream upload.";
        throw new Error(errorMessage);
      }
      const uploadSetup = setup as UploadSetup;
      setMessage(savedUpload ? "Resuming upload to Bunny Stream…" : "Uploading directly to Bunny Stream…");
      const location = savedUpload?.location ?? await createTusResource(file, uploadSetup);
      const saved: SavedUpload = {
        videoId: uploadSetup.videoId,
        location,
        fileName: file.name,
        fileSize: file.size,
        lastModified: file.lastModified,
      };
      localStorage.setItem(storageKey, JSON.stringify(saved));
      const offset = savedUpload ? await getTusOffset(uploadSetup, location) : 0;
      if (offset > file.size) throw new Error("The saved upload does not match this file. Start a new upload.");
      setProgress(Math.floor((offset / file.size) * 100));
      await uploadTusChunks(file, uploadSetup, location, offset, setProgress);
      localStorage.removeItem(storageKey);
      onUploaded(uploadSetup.videoId);
      setMessage("Upload complete. Bunny is processing the video; save this lesson to attach it.");
      setFile(null);
    } catch (error) {
      if (error instanceof Error && error.message.includes("can no longer be resumed")) {
        const storageKey = `punjabskillup:bunny-upload:${courseId}:${file.name}:${file.size}:${file.lastModified}`;
        localStorage.removeItem(storageKey);
      }
      setMessage(error instanceof Error ? error.message : "The video could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bunny-video-upload">
      <label>
        Upload a video file
        <input
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/x-matroska,.m4v,.mkv,.mov,.mp4,.webm"
          disabled={busy}
          onChange={(event) => {
            setFile(event.currentTarget.files?.[0] ?? null);
            setMessage("");
          }}
        />
      </label>
      {file && <p className="bunny-video-upload-file">{file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB</p>}
      <button type="button" className="bunny-video-upload-button" disabled={!file || busy} onClick={() => void upload()}>
        <CloudUpload aria-hidden="true" />
        {busy ? `Uploading ${progress}%` : "Upload video"}
      </button>
      {busy && <progress className="bunny-video-upload-progress" max={100} value={progress} aria-label={`Upload progress: ${progress}%`} />}
      {message && <p className="bunny-video-upload-message" role="status">{message}</p>}
    </div>
  );
}
