"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export type LiveClassItem = {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  time_zone: string;
  meet_url: string;
  google_calendar_email: string;
  status: "scheduled" | "cancelled";
  created_by: string;
};

type LiveClassManagerProps = {
  courseId: string;
  classes: LiveClassItem[];
  googleEmail: string | null;
  userId: string;
  calendarResult?: string;
  calendarReason?: string;
  connectionError?: string;
};

function classTime(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(value));
}

function parseLiveClass(value: unknown): LiveClassItem {
  if (
    typeof value !== "object" ||
    value === null ||
    !("id" in value) ||
    typeof value.id !== "string" ||
    !("title" in value) ||
    typeof value.title !== "string" ||
    !("description" in value) ||
    typeof value.description !== "string" ||
    !("starts_at" in value) ||
    typeof value.starts_at !== "string" ||
    !("ends_at" in value) ||
    typeof value.ends_at !== "string" ||
    !("time_zone" in value) ||
    typeof value.time_zone !== "string" ||
    !("meet_url" in value) ||
    typeof value.meet_url !== "string" ||
    !("google_calendar_email" in value) ||
    typeof value.google_calendar_email !== "string" ||
    !("created_by" in value) ||
    typeof value.created_by !== "string" ||
    !("status" in value) ||
    (value.status !== "scheduled" && value.status !== "cancelled")
  ) {
    throw new Error("The server returned invalid live class details.");
  }
  return {
    id: value.id,
    title: value.title,
    description: value.description,
    starts_at: value.starts_at,
    ends_at: value.ends_at,
    time_zone: value.time_zone,
    meet_url: value.meet_url,
    google_calendar_email: value.google_calendar_email,
    created_by: value.created_by,
    status: value.status,
  };
}

function getCalendarNotice(result?: string, reason?: string) {
  if (result === "connected") return "Google Calendar connected. You can schedule Meet classes.";
  if (result !== "error") return "";
  if (reason === "denied") return "Google Calendar access was not approved.";
  if (reason === "state") return "The Google authorization expired or could not be verified. Please reconnect.";
  if (reason === "configuration") return "Google Calendar is not configured yet. Ask an administrator to finish setup.";
  return "Google Calendar could not be connected. Please try again.";
}

export function LiveClassManager({
  courseId,
  classes: initialClasses,
  googleEmail,
  userId,
  calendarResult,
  calendarReason,
  connectionError,
}: LiveClassManagerProps) {
  const [classes, setClasses] = useState(initialClasses);
  const [isSaving, setIsSaving] = useState(false);
  const [busyClassId, setBusyClassId] = useState<string | null>(null);
  const [message, setMessage] = useState(
    getCalendarNotice(calendarResult, calendarReason),
  );
  const [errorMessage, setErrorMessage] = useState("");

  async function scheduleClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const startsAt = new Date(String(formData.get("starts_at") ?? ""));
    const endsAt = new Date(String(formData.get("ends_at") ?? ""));
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      setErrorMessage("Enter a valid start and end time.");
      return;
    }

    setIsSaving(true);
    setMessage("");
    setErrorMessage("");
    try {
      const response = await fetch(`/api/courses/${courseId}/live-classes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: String(formData.get("title") ?? ""),
          description: String(formData.get("description") ?? ""),
          starts_at: startsAt.toISOString(),
          ends_at: endsAt.toISOString(),
          time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const detail =
          typeof result === "object" &&
          result !== null &&
          "message" in result &&
          typeof result.message === "string"
            ? result.message
            : "The live class could not be scheduled.";
        throw new Error(detail);
      }
      const liveClass = parseLiveClass(result);
      setClasses((current) => [
        liveClass,
        ...current,
      ].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)));
      form.reset();
      setMessage("Live class scheduled. Enrolled learners can join from the course page.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The live class could not be scheduled.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function cancelClass(liveClass: LiveClassItem) {
    if (!window.confirm(`Cancel “${liveClass.title}” in Google Calendar?`)) return;
    setBusyClassId(liveClass.id);
    setMessage("");
    setErrorMessage("");
    try {
      const response = await fetch(
        `/api/courses/${courseId}/live-classes/${liveClass.id}`,
        { method: "DELETE" },
      );
      const result: unknown = await response.json();
      if (!response.ok) {
        const detail =
          typeof result === "object" &&
          result !== null &&
          "message" in result &&
          typeof result.message === "string"
            ? result.message
            : "The live class could not be cancelled.";
        throw new Error(detail);
      }
      setClasses((current) =>
        current.map((item) =>
          item.id === liveClass.id ? { ...item, status: "cancelled" } : item,
        ),
      );
      setMessage("Live class cancelled.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The live class could not be cancelled.",
      );
    } finally {
      setBusyClassId(null);
    }
  }

  return (
    <div className="live-class-manager">
      <header className="live-class-manager-heading">
        <div>
          <Link href={`/instructor/courses/${courseId}`} className="live-class-back">
            Back to course editor
          </Link>
          <h1>Live classes</h1>
          <p>Schedule Google Meet classes for enrolled learners. They can join from the course page; email invitations are not sent.</p>
        </div>
        <Link className="live-class-preview-link" href={`/courses/${courseId}`}>
          View course
        </Link>
      </header>

      <section className="live-class-calendar-connection" aria-labelledby="calendar-connection-heading">
        <div>
          <h2 id="calendar-connection-heading">Google Calendar</h2>
          <p>
            {googleEmail
              ? `Connected as ${googleEmail}. New meetings will be created on this account’s calendar.`
              : "Connect your Google account to create Calendar events with Meet links."}
          </p>
        </div>
        <Link
          className="course-editor-secondary"
          href={`/api/google/calendar/connect?courseId=${encodeURIComponent(courseId)}`}
        >
          {googleEmail ? "Reconnect account" : "Connect Google Calendar"}
        </Link>
      </section>

      {message && <p className="live-class-message" role="status">{message}</p>}
      {errorMessage && <p className="live-class-error" role="alert">{errorMessage}</p>}
      {connectionError && <p className="live-class-error" role="alert">{connectionError}</p>}

      {googleEmail && (
        <form className="live-class-form" onSubmit={scheduleClass}>
          <h2>Schedule a class</h2>
          <label>
            Class title
            <input name="title" required maxLength={120} placeholder="Weekly live Q&A" />
          </label>
          <label>
            Description <span>(optional)</span>
            <textarea name="description" rows={3} maxLength={2000} />
          </label>
          <div className="live-class-time-fields">
            <label>
              Starts
              <input name="starts_at" type="datetime-local" required />
            </label>
            <label>
              Ends
              <input name="ends_at" type="datetime-local" required />
            </label>
          </div>
          <p className="live-class-timezone">
            Times use your current device time zone.
          </p>
          <button type="submit" className="course-editor-submit" disabled={isSaving}>
            {isSaving ? "Scheduling..." : "Schedule Google Meet"}
          </button>
        </form>
      )}

      <section className="live-class-list" aria-labelledby="live-class-list-heading">
        <h2 id="live-class-list-heading">Scheduled classes</h2>
        {classes.length === 0 ? (
          <p className="live-class-empty">No live classes have been scheduled for this course yet.</p>
        ) : (
          <ul>
            {classes.map((liveClass) => (
              <li
                className={`live-class-item${liveClass.status === "cancelled" ? " is-cancelled" : ""}`}
                key={liveClass.id}
              >
                <div>
                  <span className="live-class-status">
                    {liveClass.status === "cancelled" ? "Cancelled" : "Scheduled"}
                  </span>
                  <h3>{liveClass.title}</h3>
                  <p>
                    {classTime(liveClass.starts_at, liveClass.time_zone)}
                    {" – "}
                    {classTime(liveClass.ends_at, liveClass.time_zone)}
                  </p>
                  <small>Organizer: {liveClass.google_calendar_email}</small>
                  {liveClass.description && <p>{liveClass.description}</p>}
                </div>
                {liveClass.status === "scheduled" && (
                  <div className="live-class-item-actions">
                    <a href={liveClass.meet_url} target="_blank" rel="noreferrer">
                      Open Meet
                    </a>
                    {liveClass.created_by === userId && (
                      <button
                        type="button"
                        disabled={busyClassId === liveClass.id}
                        onClick={() => void cancelClass(liveClass)}
                      >
                        {busyClassId === liveClass.id ? "Cancelling..." : "Cancel"}
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
