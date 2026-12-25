import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/json-ld";
import { PublicPageShell } from "@/components/public-page-shell";
import { publicMetadata } from "@/lib/seo";

const title = "Privacy Policy | PunjabSkillUp";
const description = "Learn what information PunjabSkillUp uses for accounts, learning features and contact requests, and how to ask about your data.";

export const metadata: Metadata = publicMetadata(title, description, "/privacy");

export default function PrivacyPage() {
  return (
    <PublicPageShell>
      <BreadcrumbJsonLd items={[{ name: "Home", path: "/" }, { name: title, path: "/privacy" }]} />
      <article className="public-content">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>Privacy</span></nav>
        <header className="public-heading"><span className="eyebrow">POLICIES</span><h1>Privacy Policy</h1><p>How information is used to provide PunjabSkillUp.</p></header>
        <div className="public-prose">
          <p>PunjabSkillUp uses account information, such as your email and profile details, to provide sign-in and learning features. Course enrollment and progress information, notes, and certificate details may be used to provide your learning space and requested course services.</p>
          <p>Instructors who connect Google Calendar authorize PunjabSkillUp to create and cancel class events and generate Google Meet links. Calendar refresh tokens are encrypted and stored server-side. Scheduled class details and meeting links are shown to enrolled learners and course members.</p>
          <h2>Learning and contact information</h2>
          <p>When you use AI study features, your question and relevant lesson information are processed to provide that feature. Teaching applications and course enrollment requests include the details shown on their forms. Contact messages are stored so authorized PunjabSkillUp administrators can review them and respond; they include the name, email address and message you provide.</p>
          <h2>Service providers and choices</h2>
          <p>Service providers help operate authentication, storage and learning features. They process information as needed to provide those services. You can contact the PunjabSkillUp team to ask about your account or information.</p>
          <h2>Questions about your information</h2>
          <p>For questions about information associated with your account or a message you sent, use the <Link href="/contact">contact form</Link> and include enough detail for the team to locate your request.</p>
        </div>
      </article>
    </PublicPageShell>
  );
}
