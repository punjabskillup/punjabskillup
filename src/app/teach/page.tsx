import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Clock3, Languages, List, MapPin, Radio, Wallet } from "lucide-react";
import { PublicFooter } from "@/components/public-footer";
import { PublicCourseHeader } from "@/components/course-public-experience";
import { publicMetadata } from "@/lib/seo";

const title = "Teach on PunjabSkillUp";
const description =
  "Upload your lectures and reach learners across Punjab. Learn how to become an instructor on PunjabSkillUp.";

export const metadata: Metadata = {
  ...publicMetadata(title, description, "/teach"),
  robots: { index: true, follow: true },
};

export default function TeachPage() {
  return (
    <main className="teach-public-page">
      <PublicCourseHeader returnTo="/teach/apply" joinFree />
      <article className="teach-public-content">
        <header className="teach-public-hero">
          <span className="teach-public-badge">FOR INSTRUCTORS</span>
          <h1>Your knowledge deserves a bigger classroom.</h1>
          <p>Upload your lectures, teach live and reach learners across Punjab.</p>
          <ul className="teach-public-benefits" aria-label="Instructor features">
            <li><span><Wallet aria-hidden="true" /></span><strong>₹5,000 stipend</strong></li>
            <li><span><Clock3 aria-hidden="true" /></span><strong>Flexible part-time work, from home</strong></li>
            <li><span><Languages aria-hidden="true" /></span><strong>Teach in Hindi or English</strong></li>
            <li><span><BookOpen aria-hidden="true" /></span><strong>Bring your subject expertise to learners</strong></li>
            <li><span><Radio aria-hidden="true" /></span><strong>Teach live online and share recordings</strong></li>
            <li><span><List aria-hidden="true" /></span><strong>Build chapters, lessons, quizzes and assignments</strong></li>
            <li><span><MapPin aria-hidden="true" /></span><strong>Reach learners across Punjab</strong></li>
          </ul>
          <Link className="teach-public-cta" href="/teach/apply">Apply to teach</Link>
        </header>
      </article>
      <PublicFooter />
    </main>
  );
}
