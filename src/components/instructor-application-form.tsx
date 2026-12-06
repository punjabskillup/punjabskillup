"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type InstructorApplicationFormProps = {
  applicantId: string;
};

export function InstructorApplicationForm({
  applicantId,
}: InstructorApplicationFormProps) {
  const [subjects, setSubjects] = useState("");
  const [experience, setExperience] = useState("");
  const [statement, setStatement] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.from("instructor_applications").insert({
        applicant_id: applicantId,
        subjects: subjects.trim(),
        experience: experience.trim(),
        statement: statement.trim(),
      });

      if (error) {
        console.error("Instructor application submission failed.", {
          code: error.code,
        });
        setErrorMessage(
          error.code === "23505"
            ? "An application is already being reviewed for this account."
            : "We couldn’t submit your application. Please try again.",
        );
        return;
      }

      setSubmitted(true);
    } catch (error) {
      console.error("Instructor application submission failed.", error);
      setErrorMessage("We couldn’t submit your application. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="lms-application-status" role="status">
        <h2>Application submitted</h2>
        <p>Your instructor request is in the review queue. We’ll update your account when it’s reviewed.</p>
      </div>
    );
  }

  return (
    <form className="lms-application-form" onSubmit={handleSubmit}>
      <label>
        <span>What subjects would you like to teach?</span>
        <input
          maxLength={160}
          onChange={(event) => setSubjects(event.target.value)}
          required
          value={subjects}
        />
      </label>
      <label>
        <span>Relevant teaching or professional experience</span>
        <textarea
          maxLength={2000}
          onChange={(event) => setExperience(event.target.value)}
          required
          rows={4}
          value={experience}
        />
      </label>
      <label>
        <span>Why would you like to teach on PunjabSkillUp?</span>
        <textarea
          maxLength={4000}
          onChange={(event) => setStatement(event.target.value)}
          required
          rows={5}
          value={statement}
        />
      </label>
      {errorMessage && <p className="lms-auth-message is-error" role="alert">{errorMessage}</p>}
      <button className="lms-auth-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Submitting..." : "Submit application"}
      </button>
    </form>
  );
}
