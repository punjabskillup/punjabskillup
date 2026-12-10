"use client";

import { ImagePlus, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  removeCourseThumbnailAction,
  uploadCourseThumbnailAction,
} from "@/app/manage/courses/actions";
import {
  MAX_THUMBNAIL_BYTES,
} from "@/lib/admin/thumbnail-constants";

export function CourseThumbnailMediaField({
  courseId,
  initialPreviewUrl,
  onThumbnailChanged,
}: {
  courseId: string;
  initialPreviewUrl: string | null;
  onThumbnailChanged?: (path: string | null) => void;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [previewUrl, setPreviewUrl] = useState(initialPreviewUrl);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [error, setError] = useState(false);

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const nextFile = event.currentTarget.files?.[0] ?? null;
    setNotice("");
    setNoticeIsError(false);
    setSelectedFile(nextFile);
    if (!nextFile) return;
    if (!(["image/jpeg", "image/png", "image/webp"] as string[]).includes(nextFile.type)) {
      setNotice("Choose a JPEG, PNG, or WebP image.");
      setNoticeIsError(true);
      setSelectedFile(null);
      event.currentTarget.value = "";
      return;
    }
    if (nextFile.size > MAX_THUMBNAIL_BYTES) {
      setNotice("Choose an image up to 8 MB.");
      setNoticeIsError(true);
      setSelectedFile(null);
      event.currentTarget.value = "";
    }
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!selectedFile || busy) return;
    setBusy(true);
    setNotice("");
    setNoticeIsError(false);
    const formData = new FormData();
    formData.set("course_id", courseId);
    try {
      formData.set("file", selectedFile);
      const result = await uploadCourseThumbnailAction(formData);
      if (!result.success) throw new Error(result.message);
      setPreviewUrl(result.previewUrl ?? null);
      setSelectedFile(null);
      setNotice(result.message);
      onThumbnailChanged?.(result.thumbnailPath ?? null);
      form.reset();
      router.refresh();
    } catch (uploadError) {
      setNotice(uploadError instanceof Error ? uploadError.message : "Thumbnail upload failed.");
      setNoticeIsError(true);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setNoticeIsError(false);
    try {
      const result = await removeCourseThumbnailAction(courseId);
      if (!result.success) throw new Error(result.message);
      setPreviewUrl(null);
      setSelectedFile(null);
      setNotice(result.message);
      onThumbnailChanged?.(null);
      formRef.current?.reset();
      router.refresh();
    } catch (removeError) {
      setNotice(removeError instanceof Error ? removeError.message : "Thumbnail removal failed.");
      setNoticeIsError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="manage-thumbnail-card" aria-labelledby={`thumbnail-heading-${courseId}`}>
      <h2 id={`thumbnail-heading-${courseId}`}>Course thumbnail</h2>
      <div className="manage-thumbnail-preview">
        {previewUrl && !error ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={previewUrl}
            src={previewUrl}
            alt="Course thumbnail preview"
            onError={() => setError(true)}
          />
        ) : (
          <span><ImagePlus aria-hidden="true" />{error ? "Thumbnail preview unavailable" : "No thumbnail uploaded yet"}</span>
        )}
      </div>
      <form ref={formRef} className="manage-thumbnail-upload" onSubmit={upload}>
        <label className="manage-field">
          Upload image media
          <input
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={chooseFile}
          />
          <span className="manage-field-hint">
            JPEG, PNG, or WebP. Maximum file size: 8 MB. The original image is uploaded without conversion.
          </span>
        </label>
        {selectedFile && <p className="manage-thumbnail-file">Selected: {selectedFile.name}</p>}
        <div className="manage-thumbnail-actions">
          <button className="manage-primary-button" type="submit" disabled={busy || !selectedFile}>
            <Upload aria-hidden="true" />{busy ? "Uploading…" : "Upload thumbnail"}
          </button>
          {previewUrl && (
            <button className="manage-secondary-button" type="button" disabled={busy} onClick={remove}>
              <Trash2 aria-hidden="true" />Remove thumbnail
            </button>
          )}
        </div>
      </form>
      {notice && <p className={`manage-thumbnail-notice${noticeIsError ? " is-error" : ""}`} role={noticeIsError ? "alert" : "status"}>{notice}</p>}
    </section>
  );
}
