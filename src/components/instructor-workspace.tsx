"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { NotesUploader } from "@/components/notes-uploader";

export type InstructorCourse = {
  id: string;
  title: string;
  price_inr: number;
  is_published: boolean;
  workflow_status: "draft" | "pending_review" | "published";
  role: "owner" | "instructor" | "assistant" | "admin";
};

export type InstructorEnrollmentRequest = {
  id: string;
  course_id: string;
  course_title: string;
  learner_name: string;
  phone: string;
  status: "pending" | "approved" | "enrolled";
  created_at: string;
};

type InstructorWorkspaceProps = {
  courses: InstructorCourse[];
  enrollmentRequests: InstructorEnrollmentRequest[];
  enrollmentRequestsUnavailable: boolean;
  canCreateCourse: boolean;
  canUploadNotes: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function InstructorWorkspace({
  courses,
  enrollmentRequests,
  enrollmentRequestsUnavailable,
  canCreateCourse,
  canUploadNotes,
}: InstructorWorkspaceProps) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  async function createCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setMessage("");
    setIsCreating(true);

    try {
      const response = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: String(formData.get("title") ?? "").trim(),
          description: String(formData.get("description") ?? "").trim(),
          price_inr: Number(formData.get("price_inr") ?? 0),
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const errorMessage =
          isRecord(result) && typeof result.message === "string"
            ? result.message
            : "Unable to create the course.";
        throw new Error(errorMessage);
      }
      if (!isRecord(result) || typeof result.id !== "string") {
        throw new Error("The server returned invalid course details.");
      }
      router.push(`/instructor/courses/${encodeURIComponent(result.id)}`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to create the course.");
      setIsCreating(false);
    }
  }

  return (
    <div className="instructor-workspace">
      {canCreateCourse && (
        <section className="instructor-form-card" aria-labelledby="create-course-heading">
          <div className="instructor-form-heading">
            <span className="step-number">01</span>
            <div>
              <h2 id="create-course-heading">Create a course</h2>
              <p>Start a draft, then add chapters and lessons in the course editor.</p>
            </div>
          </div>
          <form className="instructor-form" onSubmit={createCourse}>
            <label>
              Course title
              <input name="title" type="text" required maxLength={120} />
            </label>
            <label>
              Description
              <textarea name="description" rows={3} maxLength={2000} />
            </label>
            <label>
              Price (INR)
              <input name="price_inr" type="number" min={0} step={1} defaultValue={0} required />
            </label>
            <div className="form-submit-row">
              <button className="primary-action" type="submit" disabled={isCreating}>
                <Plus aria-hidden="true" />
                {isCreating ? "Creating..." : "Create draft"}
              </button>
              {message && <p className="form-feedback form-feedback-error" role="alert">{message}</p>}
            </div>
          </form>
        </section>
      )}

      <section className="instructor-course-list" aria-labelledby="your-courses-heading">
        <div className="section-title-row">
          <h2 id="your-courses-heading">My courses</h2>
          <Link className="text-action" href="/explore">View course library</Link>
        </div>
        {courses.length ? (
          <ul>
            {courses.map((course) => (
              <li key={course.id}>
                <span className="instructor-course-title">{course.title}</span>
                <span>{course.role}</span>
                <span>{course.workflow_status.replace("_", " ")}</span>
                <span>{course.price_inr === 0 ? "Free" : `₹${course.price_inr.toLocaleString("en-IN")}`}</span>
                <Link href={`/instructor/courses/${course.id}`}>
                  {course.role === "assistant" ? "View" : "Edit"}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="instructor-empty">
            {canCreateCourse
              ? "Your courses will appear here after you create one."
              : "You have not been added to a course yet."}
          </p>
        )}
      </section>

      <section className="instructor-enrollment-requests" aria-labelledby="instructor-enrollment-requests-heading">
        <header>
          <div>
            <span className="eyebrow">LEARNER INTEREST</span>
            <h2 id="instructor-enrollment-requests-heading">Enrollment requests</h2>
            <p>Review the course and contact details learners shared. An admin matches their account email to grant access.</p>
          </div>
        </header>
        {enrollmentRequestsUnavailable ? (
          <p className="instructor-empty" role="alert">Enrollment requests are unavailable. Apply the course enrollment request migration, then refresh.</p>
        ) : enrollmentRequests.length ? (
          <ul>
            {enrollmentRequests.map((request) => (
              <li key={request.id}>
                <div className="instructor-request-student">
                  <strong>{request.learner_name}</strong>
                  <a href={`tel:${request.phone}`}>{request.phone}</a>
                </div>
                <div className="instructor-request-course">
                  <span>APPLIED FOR</span>
                  <strong>{request.course_title}</strong>
                </div>
                <span className={`instructor-request-status is-${request.status}`}>
                  {request.status === "pending"
                    ? "Needs review"
                    : request.status === "approved"
                      ? "Email added · awaiting account"
                      : "Enrolled"}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="instructor-empty">No learners have requested enrollment in your courses yet.</p>
        )}
      </section>

      {canUploadNotes && (
        <NotesUploader courses={courses.map(({ id, title }) => ({ id, title }))} />
      )}
    </div>
  );
}
