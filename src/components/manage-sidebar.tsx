"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, BookOpen, ClipboardList, ExternalLink } from "lucide-react";

const sections = [
  { href: "/manage/courses", label: "Courses", icon: BookOpen },
  { href: "/manage/enrollment-requests", label: "Enrollment requests", icon: ClipboardList },
  { href: "/manage/certificates", label: "Certificates", icon: Award },
];

export function ManageSidebar() {
  const pathname = usePathname();

  return (
    <aside className="manage-sidebar">
      <Link className="manage-sidebar-brand" href="/manage/courses" aria-label="PunjabSkillUp admin home">
        <Image src="/punjabskillup_logo.png" alt="" width={38} height={38} priority />
        <span><strong>PunjabSkillUp</strong><small>ADMIN WORKSPACE</small></span>
      </Link>
      <div className="manage-sidebar-caption">WORKSPACE</div>
      <nav className="manage-sidebar-nav" aria-label="Admin workspace">
        {sections.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href === "/manage/courses" && pathname.startsWith("/manage/courses/"));
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`manage-sidebar-link${active ? " is-active" : ""}`}
              href={href}
              key={href}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <a className="manage-sidebar-site-link" href="/" target="_blank" rel="noreferrer">
        <ExternalLink aria-hidden="true" />
        <span>View website</span>
      </a>
    </aside>
  );
}
