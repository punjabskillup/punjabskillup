"use client";

import { X } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";

type CourseEnrollmentRequestButtonProps = {
  courseId: string;
  courseTitle: string;
  initialName?: string;
  initialPhone?: string;
  label?: string;
};

export function CourseEnrollmentRequestButton({
  courseId,
  courseTitle,
  initialName = "",
  initialPhone = "",
  label = "Request enrollment",
}: CourseEnrollmentRequestButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formId = useId();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function openDialog() {
    setError("");
    setSubmitted(false);
    dialogRef.current?.showModal();
  }

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/enrollment-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course_id: courseId,
          learner_name: String(formData.get("learner_name") ?? "").trim(),
          phone: String(formData.get("phone") ?? "").trim(),
          website: String(formData.get("website") ?? ""),
        }),
      });
      const result: { error?: string; submitted?: boolean } = await response.json();
      if (!response.ok || !result.submitted) {
        throw new Error(result.error ?? "We couldn’t send your request. Please try again.");
      }
      setSubmitted(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We couldn’t send your request. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <button className="course-public-primary" type="button" onClick={openDialog}>
        {label}
      </button>
      <dialog
        className="course-enrollment-dialog"
        ref={dialogRef}
        onClose={() => {
          setSubmitted(false);
          setError("");
        }}
        aria-labelledby={`${formId}-title`}
        aria-describedby={`${formId}-description`}
      >
        <button
          className="course-enrollment-dialog-close"
          type="button"
          aria-label="Close enrollment request form"
          onClick={() => dialogRef.current?.close()}
        >
          <X aria-hidden="true" />
        </button>
        <span className="course-enrollment-dialog-eyebrow">COURSE ENROLLMENT</span>
        <h2 id={`${formId}-title`}>{submitted ? "Request received" : "Let’s get you started."}</h2>
        <p id={`${formId}-description`} className="course-enrollment-dialog-description">
          {submitted
            ? `Thanks for your interest in ${courseTitle}. Our team will contact you soon to help with the next steps.`
            : `Share your details for ${courseTitle}. Our team will contact you about enrollment.`}
        </p>
        {submitted ? (
          <button
            className="course-enrollment-dialog-submit"
            type="button"
            onClick={() => dialogRef.current?.close()}
          >
            Close
          </button>
        ) : (
          <form className="course-enrollment-request-form" onSubmit={submitRequest}>
            <label htmlFor={`${formId}-name`}>Your name</label>
            <input
              id={`${formId}-name`}
              name="learner_name"
              type="text"
              autoComplete="name"
              minLength={2}
              maxLength={120}
              defaultValue={initialName}
              required
            />
            <label htmlFor={`${formId}-phone`}>Phone number</label>
            <input
              id={`${formId}-phone`}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              pattern="\+?[0-9][0-9 ()-]{7,18}"
              maxLength={20}
              defaultValue={initialPhone}
              required
            />
            <label className="course-enrollment-honeypot" aria-hidden="true">
              Website
              <input name="website" type="text" tabIndex={-1} autoComplete="off" />
            </label>
            {error && <p className="course-enrollment-error" role="alert">{error}</p>}
            <button className="course-enrollment-dialog-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Sending request…" : "Send enrollment request"}
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
