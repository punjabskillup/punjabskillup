import Image from "next/image";
import Link from "next/link";

export function BlogLoginHeader() {
  return (
    <header className="blog-login-header">
      <Link className="blog-login-brand" href="/" aria-label="PunjabSkillUp home">
        <Image src="/punjabskillup_logo.png" alt="" width={34} height={34} priority />
        <span>Punjab<span>Skill</span>Up</span>
      </Link>
      <Link className="blog-login-link" href="/auth?mode=login">
        Sign in
      </Link>
    </header>
  );
}
