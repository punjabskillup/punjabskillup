"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type InstructorApplicationFormProps = {
  applicantId: string | null;
  initialEmail: string;
  initialName: string;
};

export function InstructorApplicationForm({
  applicantId,
  initialEmail,
  initialName,
}: InstructorApplicationFormProps) {
  const [education, setEducation] = useState("");
  const [isStudent, setIsStudent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      const supabase = createClient();
      const { error } = await supabase.from("instructor_applications").insert({
        applicant_id: applicantId,
        full_name: String(formData.get("full_name") ?? "").trim(),
        email: String(formData.get("email") ?? "").trim(),
        phone: String(formData.get("phone") ?? "").trim(),
        city: String(formData.get("city") ?? "").trim(),
        is_graduate: education === "yes",
        is_student: education === "no" ? isStudent === "yes" : null,
        college_name: education === "yes" || (education === "no" && isStudent === "yes")
          ? String(formData.get("college_name") ?? "").trim()
          : null,
        subjects: String(formData.get("subjects") ?? "").trim(),
        experience: String(formData.get("experience") ?? "").trim(),
        statement: String(formData.get("statement") ?? "").trim(),
      });

      if (error) {
        console.error("Instructor application submission failed.", {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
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
      <div className="lms-application-section">
        <h2>Personal details</h2>
        <div className="lms-application-fields">
          <label><span>Full name</span><input autoComplete="name" maxLength={120} name="full_name" required defaultValue={initialName} /></label>
          <label><span>Email address</span><input autoComplete="email" type="email" maxLength={254} name="email" required defaultValue={initialEmail} /></label>
          <label><span>Phone number</span><input autoComplete="tel" type="tel" inputMode="tel" pattern="[+]?[0-9\s()-]{10,16}" maxLength={16} name="phone" placeholder="+91 98765 43210" required /></label>
          <label><span>City</span><input autoComplete="address-level2" maxLength={100} name="city" required /></label>
        </div>
      </div>

      <div className="lms-application-section">
        <h2>Education</h2>
        <fieldset className="lms-application-choice">
          <legend>Have you graduated?</legend>
          <label><input type="radio" name="education" value="yes" required checked={education === "yes"} onChange={() => { setEducation("yes"); setIsStudent(""); }} /> Yes</label>
          <label><input type="radio" name="education" value="no" required checked={education === "no"} onChange={() => setEducation("no")} /> No</label>
        </fieldset>
        {education === "no" && (
          <>
            <fieldset className="lms-application-choice">
              <legend>Are you currently a student?</legend>
              <label><input type="radio" name="is_student" value="yes" required checked={isStudent === "yes"} onChange={() => setIsStudent("yes")} /> Yes</label>
              <label><input type="radio" name="is_student" value="no" required checked={isStudent === "no"} onChange={() => setIsStudent("no")} /> No</label>
            </fieldset>
          </>
        )}
        {(education === "yes" || (education === "no" && isStudent === "yes")) && (
          <label>
            <span>{education === "yes" ? "College or institution attended" : "Current college or institution"}</span>
            <input autoComplete="organization" maxLength={180} name="college_name" required />
          </label>
        )}
      </div>

      <div className="lms-application-section">
        <h2>Teaching fit</h2>
        <label><span>What subjects would you like to teach?</span><input maxLength={160} name="subjects" required /></label>
        <label><span>Relevant teaching or professional experience</span><textarea maxLength={2000} name="experience" required rows={4} /></label>
        <label><span>Why would you like to teach on PunjabSkillUp?</span><textarea maxLength={4000} name="statement" required rows={4} /></label>
      </div>
      {errorMessage && <p className="lms-auth-message is-error" role="alert">{errorMessage}</p>}
      <button className="lms-auth-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Submitting..." : "Submit application"}
      </button>
    </form>
  );
}
