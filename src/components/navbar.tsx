"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { ChevronDown, Menu, X } from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { createClient } from "@/lib/supabase/client";

type SignInTriggerProps = {
  children: React.ReactNode;
  className?: string;
  mode?: "login" | "signup";
};

export function SignInTrigger({
  children,
  className = "",
  mode = "login",
}: SignInTriggerProps) {
  return (
    <Link
      className={className}
      href={`/auth?mode=${mode}`}
    >
      {children}
    </Link>
  );
}

function getUserName(user: User) {
  const name = user.user_metadata.full_name ?? user.user_metadata.name;
  return typeof name === "string" && name.trim()
    ? name.trim()
    : user.email ?? "Account";
}

function getAvatarUrl(user: User) {
  const avatar = user.user_metadata.avatar_url ?? user.user_metadata.picture;
  return typeof avatar === "string" && avatar.trim() ? avatar : null;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const hasSupabaseConfig = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!hasSupabaseConfig);
  const [menuOpen, setMenuOpen] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (!hasSupabaseConfig) return;

    const supabase = createClient();
    let receivedAuthEvent = false;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      receivedAuthEvent = true;
      setUser(session?.user ?? null);
      setAuthReady(true);
      setAuthError("");

      if (session && pathname === "/") {
        router.replace("/dashboard");
      }
    });

    void supabase.auth.getUser().then(({ data, error }) => {
      if (error) {
        if (error.name === "AuthSessionMissingError") {
          if (!receivedAuthEvent) {
            setUser(null);
            setAuthReady(true);
          }
          return;
        }

        console.error("Unable to load the navbar user.", error);
        setAuthReady(true);
        setAuthError("We couldn’t load your account. Please refresh the page.");
        return;
      }

      if (!receivedAuthEvent) {
        setUser(data.user);
        setAuthReady(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [hasSupabaseConfig, pathname, router]);

  const avatarUrl = user ? getAvatarUrl(user) : null;
  const userName = user ? getUserName(user) : "";

  return (
    <>
      <header className="site-header navbar">
        <div className="navbar-inner">
          <Link className={pathname === "/" ? "navbar-brand" : "navbar-brand navbar-brand-secondary"} href="/" aria-label="PunjabSkillUp home">
            {pathname !== "/" ? (
              <>
                <Image className="navbar-brand-logo" src="/punjabskillup_logo.png" alt="" width={34} height={34} priority />
                <span className="navbar-brand-wordmark">Punjab<span>Skill</span>Up</span>
              </>
            ) : (
              <>Punjab<span>Skill</span>Up</>
            )}
          </Link>

          {user ? (
            <div className="navbar-signed-in">
              <Link className="navbar-teach-link" href="/teach">
                Teach with us
              </Link>
              <Link
                className="navbar-join-button navbar-mobile-join-button"
                href="/dashboard"
              >
                Dashboard
              </Link>
              <div className="navbar-account" id="profile">
                <button
                  className="navbar-avatar-button"
                  type="button"
                  aria-label={`Open ${userName} account menu`}
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  {avatarUrl ? (
                    <Image
                      className="navbar-avatar"
                      src={avatarUrl}
                      alt=""
                      width={40}
                      height={40}
                      unoptimized
                    />
                  ) : (
                    <span className="navbar-avatar navbar-avatar-fallback">
                      {userName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <ChevronDown className="navbar-chevron" aria-hidden="true" />
                </button>
                {menuOpen && (
                  <div className="navbar-menu" aria-label="Account">
                    <Link href="/dashboard" onClick={() => setMenuOpen(false)}>
                      Dashboard
                    </Link>
                    <SignOutButton />
                  </div>
                )}
              </div>
            </div>
          ) : authReady ? (
            <nav className="navbar-actions" aria-label="Main navigation">
              <div className="navbar-navigation">
                <button
                  className="navbar-menu-trigger"
                  type="button"
                  aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
                  aria-expanded={menuOpen}
                  aria-controls="navbar-navigation-menu"
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
                </button>
                {menuOpen && (
                  <div className="navbar-menu navbar-navigation-menu" id="navbar-navigation-menu" aria-label="Main navigation">
                    <Link href="/auth?mode=login" onClick={() => setMenuOpen(false)}>Sign in</Link>
                    <Link href="/explore" onClick={() => setMenuOpen(false)}>Explore courses</Link>
                    <Link href="/how-it-works" onClick={() => setMenuOpen(false)}>How it works</Link>
                    <Link href="/teach" onClick={() => setMenuOpen(false)}>Teach with us</Link>
                    <Link href="/free-lectures" onClick={() => setMenuOpen(false)}>Free lessons</Link>
                    <Link href="/blog" onClick={() => setMenuOpen(false)}>Blog</Link>
                  </div>
                )}
              </div>
              <Link
                className="navbar-join-button"
                href="/auth?mode=signup"
              >
                Join free
              </Link>
            </nav>
          ) : (
            <nav className="navbar-actions" aria-label="Main navigation">
              <div className="navbar-navigation">
                <button className="navbar-menu-trigger" type="button" aria-label="Open navigation menu" disabled>
                  <Menu aria-hidden="true" />
                </button>
              </div>
              <Link
                className="navbar-join-button"
                href="/auth?mode=signup"
              >
                Join free
              </Link>
            </nav>
          )}
        </div>
      </header>

      {authError && <p className="navbar-auth-error" role="alert">{authError}</p>}
    </>
  );
}
