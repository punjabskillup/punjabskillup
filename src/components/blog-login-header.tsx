import Link from "next/link";

export function BlogLoginHeader() {
  return (
    <header className="blog-login-header">
      <Link className="blog-login-link" href="/auth?mode=login">
        Sign in
      </Link>
    </header>
  );
}
